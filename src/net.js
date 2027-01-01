/* ===== Karten im Konto: gleiche Karten auf Handy und PC ===== */
const use = n => window.claude && window.claude.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null);
const Cloud = {
  ready: false, db: null, base: '',
  async start() {
    const [db, user] = await Promise.all([use('db'), use('user')]); if (!db || !user) return;
    try { const id = await user.id(); if (!id) return; this.db = db; this.base = 'data/users/' + id; db.collection(this.base).onSnapshot(s => this.merge(s), () => { this.ready = false; }); } catch (e) {}
  },
  merge(s) {
    if (s.metadata && s.metadata.fromCache) return;
    const cloud = new Map(); for (const d of s.docs) { const v = d.data(), m = v && v.code && parseMap(v.code); if (m && !checkAll(m)) cloud.set(v.id, { ...m, id: String(v.id), at: +v.at || 0, synced: true }); }
    const out = []; for (const m of store.maps) { const c = cloud.get(m.id); if (c) { out.push(m.synced || c.at >= m.at ? c : m); if (!m.synced && c.at < m.at) this.push(m); cloud.delete(m.id); } else if (!m.synced) { out.push(m); if (!this.ready) this.push(m); } }
    store.maps = [...out, ...cloud.values()]; this.ready = true; save(); if (screen === 'setup' && step === 2) drawMaps();
  },
  async push(m) { if (!this.db) return; try { await this.db.doc(this.base + '/' + m.id).set({ id: m.id, code: mapCode(m), at: m.at }); const q = store.maps.find(x => x.id === m.id); if (q && q.at === m.at) { q.synced = true; save(); } } catch (e) {} },
  async drop(id) { if (this.db) try { await this.db.doc(this.base + '/' + id).delete(); } catch (e) {} },
};

/* ===== Online-Lobby: Der Besitzer rechnet, alle anderen schicken nur ihre Eingaben =====
   Verbunden wird über direct.js (oder room.js mit eigenem Cloudflare-Dienst). Jedes Gerät hat eine Anwesenheit, die die anderen sehen; g ist der Code der Lobby.
   Besitzer: h, lb (Spielerliste, Rausgeworfene), s/sl/mi (laufendes Spiel). Gast: p (Name, Figur, Kennung dieses Beitritts), i (Eingaben). */
const CODE = /^[A-Z0-9]{3,8}$/, cleanCode = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const newCode = () => { const A = 'ABCDEFGHKLMNPRTUVWXYZ'; return Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join(''); };
/* Im Spiel übernimmt bald ein COM. In der Lobby darf man länger weg sein, zum Beispiel um den Code zu verschicken */
const GONE = 8000, AWAY = 170000, gone = () => screen === 'game' ? GONE : AWAY;
const OUT = { k: 'Du wurdest aus der Lobby geworfen.', b: 'Du bist für diese Lobby gesperrt.', f: 'Diese Lobby ist voll.', closed: 'Die Lobby wurde geschlossen.', tab: 'Die Lobby läuft jetzt in einem anderen Tab.',
  none: c => 'Die Lobby ' + c + ' gibt es gerade nicht. Prüf den Code oder frag, ob sie offen ist.', taken: c => 'Den Code ' + c + ' benutzt schon eine andere Lobby. Willst du dort mitspielen? Dann tippe ihn bei „Lobbycode beitreten“ ein.', stop: ' ',
  sleep: c => 'Die Lobby ' + c + ' antwortet nicht. Wer sie geöffnet hat, muss das Spiel auf dem Bildschirm offen haben.', net: 'Der Server für die Lobbys antwortet gerade nicht. Prüf dein Internet und versuch es gleich noch mal.', nat: 'Eure Netze lassen sich nicht direkt verbinden. Geht ins selbe WLAN oder wechselt zwischen WLAN und mobilen Daten, dann versucht es noch mal.' };
/* Offene Lobby merken: Lädt der Browser die Seite nach einem App-Wechsel neu, geht sie mit demselben Code wieder auf */
const keepLobby = c => { try { c ? sessionStorage.setItem('kb.lobby', c) : sessionStorage.removeItem('kb.lobby'); } catch (e) {} };
const outText = (e, c) => typeof OUT[e] === 'function' ? OUT[e](c) : OUT[e] || OUT.net;
const Net = {
  state: 'ok', busy: false, room: null, off: null, live: false, code: '', host: null, seats: [], lobby: null, inp: {}, cnt: {}, out: {}, banned: new Set(), j: '', sent: 0, mi: 0, bc: 0, lastI: '', lastS: 0, lost: 0, msg: '', pub: '', ask: null,
  start() {
    this.room = Link; const look = () => { if (this.live) (this.host === 'me' ? this.hostPeers(Link.peers()) : this.guestPeers(Link.peers())); };
    Link.onPeers = look; Link.onSeek = drawLobby; Link.onState = up => { this.state = up ? 'ok' : 'off'; drawLobby(); }; Link.onDead = e => { this.state = 'ok'; if (this.live) this.quit(outText(e, this.code)); };
    setInterval(look, 1000); addEventListener('pagehide', () => { if (this.live && this.host !== 'me') this.quit(); });
  },
  say(q) { if (this.room) this.room.presence(q); },
  me() { return Link.me(); },
  nick() { return (store.nick || CREW[myChar()].name).slice(0, 12); },
  humans() { return this.live && this.host === 'me' ? 1 + this.seats.length : 1; },
  async open(code, asHost) {
    if (this.live || this.busy) return; this.busy = true; this.code = code; this.seek = !asHost; Link.note = ''; this.msg = ''; this.state = 'ok'; drawLobby();
    const e = await Link.enter(code, asHost); this.busy = false;
    if (e) { this.msg = outText(e, code).trim(); if (asHost) keepLobby(''); return drawLobby(); } if (screen !== 'home') return Link.leave(); /* inzwischen etwas anderes angefangen */ if (asHost) keepLobby(code);
    Object.assign(this, { live: true, code, msg: '', seats: [], lobby: null, inp: {}, cnt: {}, out: {}, banned: new Set(), bc: 0, lastI: '', lost: 0, pub: '', ask: null, host: asHost ? 'me' : null, since: performance.now() }); mode = asHost ? 'host' : 'guest';
    if (asHost) { this.say({ g: code, h: 1, p: null, i: null, s: null, sl: null, mi: null }); this.publish(); }
    else { this.j = Math.random().toString(36).slice(2, 8).padEnd(6, '0'); this.say({ g: code, h: null, lb: null, i: ['', 0], p: { n: this.nick(), c: store.char, j: this.j } }); }
    drawHome();
  },
  quit(msg = '') { const inGame = screen === 'game'; keepLobby(''); this.live = false; this.host = null; this.lobby = null; this.seats = []; this.msg = msg; mode = 'local'; this.say({ g: null, h: null, p: null, i: null, s: null, sl: null, lb: null, mi: null }); Link.leave(); this.state = 'ok'; if (inGame) M = view = null; if (inGame || screen === 'setup') show('home'); else drawHome(); },
  mine() { this.say({ p: { n: this.nick(), c: store.char, j: this.j } }); },
  /* ---- Besitzer ---- */
  slot(peer) { return M ? M.slots.findIndex(s => s.peer === peer) : -1; },
  toBot(peer, gone) { const i = this.slot(peer); if (i < 0) return; const s = M.slots[i]; if (s.kind !== 'bot') { s.kind = 'bot'; s.lvl = 2; M.G.players[i].bot = 2; M.G.players[i].ai = { t: 0 }; } if (gone) s.peer = null; },
  drop(s, why) { this.seats.splice(this.seats.indexOf(s), 1); this.toBot(s.peer, true); if (why) this.out[s.j] = why; delete this.cnt[s.peer]; delete this.inp[s.peer]; fixComs(); },
  kick(peer, ban) { const s = this.seats.find(s => s.peer === peer); if (!s) return; if (ban) { this.banned.add(s.peer); if (s.by) this.banned.add(s.by); } this.drop(s, ban ? 'b' : 'k'); Link.cut(peer, ban); this.ask = null; this.changed(); },
  changed() { this.publish(); drawLobby(); if (screen === 'setup') drawSetup(); },
  hostPeers(peers) {
    const here = peers.filter(p => !p.sameTab && p.presence.g === this.code), now = performance.now(); let dirty = false;
    const free = c => Number.isInteger(c) && c >= 0 && c < FIGS && c !== store.char && !this.seats.some(s => s.c === c);
    for (const s of [...this.seats]) {
      const p = here.find(p => p.peer === s.peer && p.presence.p && p.presence.p.j === s.j);
      if (p) { if (s.gone) { s.gone = 0; dirty = true; const i = this.slot(s.peer); if (i >= 0) { M.slots[i].kind = 'human'; M.G.players[i].bot = 0; } } }
      else if (peers.some(p => p.peer === s.peer)) { this.drop(s); dirty = true; } /* ist noch da, hat die Lobby aber verlassen */
      else if (!s.gone) { s.gone = now; this.toBot(s.peer); dirty = true; } /* Verbindung weg: der Computer vertritt ihn kurz */
      else if (now - s.gone > gone()) { this.drop(s); dirty = true; }
    }
    for (const p of here) {
      const w = p.presence.p; if (!w || typeof w !== 'object' || !/^[a-z0-9]{6}$/.test(w.j) || this.out[w.j]) continue; const n = String(w.n || 'Gast').slice(0, 12); let s = this.seats.find(s => s.peer === p.peer);
      if (!s) {
        if (this.banned.has(p.peer) || (p.by && this.banned.has(p.by))) { this.out[w.j] = 'b'; dirty = true; continue; }
        const old = this.seats.find(s => s.gone && s.by === p.by) || (this.seats.length >= 3 && screen !== 'game' && this.seats.find(s => s.gone)); if (old) this.drop(old); /* neu geladen oder Platz eines Abwesenden */
        if (this.seats.length >= 3) { this.out[w.j] = 'f'; dirty = true; continue; }
        s = { peer: p.peer, by: p.by || null, j: w.j, c: free(w.c) ? w.c : CREW.findIndex((_, k) => free(k)), w: w.c, n, gone: 0 }; this.seats.push(s); if (this.humans() + store.coms.length > 4 && store.coms.length) store.coms.pop(); dirty = true; if (screen !== 'game') Snd.fx('item');
      } else if (s.w !== w.c) { s.w = w.c; if (free(w.c)) { s.c = w.c; dirty = true; } }
      const m = CREW.some(c => c.name === n) ? CREW[s.c].name : n; if (s.n !== m) { s.n = m; dirty = true; } /* ohne eigenen Namen heißt man wie die Farbe, die man bekommen hat */
      const i = p.presence.i; if (Array.isArray(i)) { this.inp[p.peer] = i; if (this.cnt[p.peer] === undefined) this.cnt[p.peer] = +i[1] || 0; }
    }
    if (dirty) this.changed();
  },
  publish() {
    if (!this.live || this.host !== 'me') return; const m = findMap(store.map), out = Object.entries(this.out).slice(-12);
    this.lobby = { seats: [['', store.char, this.nick()], ...this.seats.map(s => [s.peer, s.c, s.n, s.gone ? 1 : 0])], coms: others().map((c, i) => [c, store.coms[i]]), map: m ? m.name : 'Zufall', tg: store.target, out };
    const k = JSON.stringify(this.lobby); if (k !== this.pub) { this.pub = k; this.say({ lb: this.lobby }); }
  },
  startMatch() {
    fixComs(); const slots = withTeams([{ c: store.char, kind: 'human', ctl: 'auto', name: this.nick() }, ...this.seats.map(s => ({ c: s.c, kind: s.gone ? 'bot' : 'human', lvl: 2, peer: s.peer, name: s.n })), ...others().map((c, i) => ({ c, kind: 'bot', lvl: store.coms[i], name: CREW[c].name }))]);
    for (const s of this.seats) this.cnt[s.peer] = +((this.inp[s.peer] || [])[1]) || 0;
    mode = 'host'; this.mi++; M = view = new Match(slots, store.map, store.target, store.time); meIdx = 0; this.sent = 0; enterGame();
  },
  inputOf(peer) { const i = this.inp[peer] || [], n = +i[1] || 0, b = n > (this.cnt[peer] || 0); if (b) this.cnt[peer] = n; return { d: typeof i[0] === 'string' && Object.hasOwn(DIR, i[0]) ? i[0] : null, b }; },
  hostFrame(ms) { if (ms - this.sent < 45 || !this.live) return; this.sent = ms; this.say({ s: pack(M), sl: M.slots.map(s => s.peer || ''), mi: this.mi }); },
  /* ---- Gast ---- */
  guestPeers(peers) {
    const h = peers.find(p => !p.sameTab && p.presence.h && p.presence.g === this.code && (!this.host || p.peer === this.host)), now = performance.now();
    if (!h) {
      if (!this.host) { if (now - this.since > AWAY) this.quit(outText('none', this.code)); else drawLobby(); return; }
      if (peers.some(p => p.peer === this.host)) return this.quit('Die Lobby wurde geschlossen.');
      if (!this.lost) { this.lost = now; drawLobby(); } else if (now - this.lost > gone()) this.quit('Der Besitzer der Lobby hat die Verbindung verloren. Die Lobby ist zu.'); return;
    }
    if (this.lost) { this.lost = 0; this.lastS = this.since = now; } if (!this.host) this.since = now; this.host = h.peer; const L = h.presence.lb; if (!L || !Array.isArray(L.seats)) return;
    const why = Array.isArray(L.out) && L.out.find(o => Array.isArray(o) && o[0] === this.j); if (why) return this.quit(OUT[why[1]] || OUT.k);
    this.lobby = L; if (!L.seats.some(s => s[0] === this.me())) { if (now - this.since > 6000 && !view) this.quit('Die Lobby antwortet nicht. Versuch es noch einmal.'); return; } this.since = now;
    const s = h.presence.s; if (s) { this.lastS = now; try { if (this.mi !== h.presence.mi) { this.mi = h.presence.mi; view = null; } this.take(s, h.presence.sl || []); } catch (e) {} } else if (view) { view = null; show('home'); }
    drawLobby();
  },
  take(s, sl) {
    const v = unpack(s), old = view; meIdx = sl.indexOf(this.me());
    if (old && old.round === v.round && old.G.players.length === v.G.players.length) { v.goT = old.goT; v.G.players.forEach((p, i) => { const o = old.G.players[i]; p.sx = p.x; p.sy = p.y; if (Math.hypot(o.x - p.x, o.y - p.y) < 1.5) { p.x = o.x; p.y = o.y; } if (i === meIdx) p.dir = o.dir; }); }
    else for (const p of v.G.players) { p.sx = p.x; p.sy = p.y; }
    if (old && old.round !== v.round) ovKey = '';
    view = v; if (!old || screen !== 'game') enterGame();
  },
  guestFrame(dt) {
    if (!view) return; const G = view.G, r = paused ? { d: null } : readCtl('auto', 'net'); if (r.b) this.bc++;
    const k = (r.d || '') + this.bc; if (k !== this.lastI) { this.lastI = k; this.say({ i: [r.d || '', this.bc] }); }
    const e = 1 - Math.exp(-dt * 16);
    G.players.forEach((p, i) => {
      if (i === meIdx && p.alive && !p.z && !p.stun && view.phase === 'play') { /* eigene Figur sofort bewegen, dann sanft an den Gastgeber angleichen */
        let d = r.d; if (d && p.curse && p.ct === 1) d = OPP[d]; if (d) { p.dir = d; const n = Math.ceil(dt * 60); for (let k = 0; k < n; k++) movePlayer(G, p, d, speedOf(p) * dt / n, false); } p.mv = !!d; const q = d ? 1 - Math.exp(-dt * 2.5) : e * 0.6; p.x += (p.sx - p.x) * q; p.y += (p.sy - p.y) * q;
      } else { p.x += (p.sx - p.x) * e; p.y += (p.sy - p.y) * e; }
      if (!p.alive) p.dead += dt;
    });
    for (const i in G.flames) if ((G.flames[i].t -= dt) <= 0) delete G.flames[i]; for (const b of G.bombs) b.fuse = Math.max(0, b.fuse - dt); if (view.phase === 'count') view.pt = Math.max(0.01, view.pt - dt);
    if (performance.now() - this.lastS > 12000) this.quit('Vom Besitzer der Lobby kommt nichts mehr an.');
  },
  leaveMatch() { if (this.host === 'me' && this.live) { mode = 'host'; this.say({ s: null, sl: null, mi: null }); show('home'); } else this.quit(); },
};
lobbyPush = () => Net.publish();
/* Bereich unter den Figuren auf dem Startbildschirm */
let lobbyKey = '';
function drawLobby() {
  if (screen !== 'home') return; $('lobby').hidden = !FEAT.online; const inL = Net.live, isH = Net.host === 'me', L = Net.lobby, ok = !Net.busy;
  $('home').classList.toggle('lob', inL); $('l-out').hidden = inL; $('l-ip').hidden = inL || Link !== Direct; $('l-in').hidden = !inL; $('b-quick').hidden = inL && !isH; for (const id of ['b-open', 'b-join']) $(id).disabled = !ok; if (Net.busy && Net.seek && Link === Direct) $('b-join').disabled = false; $('b-join').textContent = Net.busy && Net.seek && Link === Direct ? 'Abbrechen' : 'Beitreten';
  const st = Net.busy ? (Link.note === 'none' ? 'Die Lobby ' + Net.code + ' ist gerade nicht zu finden. Stimmt der Code? Wer sie geöffnet hat, muss das Spiel auf dem Bildschirm offen haben. Ich suche weiter …' : Link.note === 'sleep' ? outText('sleep', Net.code) + ' Ich versuche es weiter …' : 'Verbinde …') : Net.state === 'off' ? 'Keine Verbindung. Ich versuche es weiter …' : inL && Net.lost ? 'Verbindung zum Besitzer unterbrochen. Ich warte kurz …' : inL && !isH ? (L && L.seats.some(s => s[0] === Net.me()) ? 'Map: ' + String(L.map).slice(0, 24) + ', ' + (L.coms || []).length + ' COM. Der Besitzer startet das Spiel.' : performance.now() - Net.since > 3000 ? 'Der Besitzer ist gerade nicht auf der Seite. Ich warte …' : 'Suche die Lobby …') : inL ? (Net.seats.length ? 'Tippe auf Losspielen, um Regeln und Map einzustellen.' : 'Gib deinen Freunden den Code. Sie öffnen dieselbe Seite und tippen ihn ein. Wenn du den Code in einer anderen App verschickst, komm danach hierher zurück, sonst kann niemand beitreten.') : Net.msg;
  if ($('ostat').textContent !== st) $('ostat').textContent = st; $('ostat').hidden = !st; drawCrew(); if (!inL) return;
  if (document.activeElement !== $('nick')) $('nick').value = Net.nick(); $('b-lleave').textContent = isH ? 'Schließen' : 'Verlassen';
  const seats = L ? L.seats.slice(0, 4) : [], k = JSON.stringify([seats, Net.code, Net.ask, isH]); if (k === lobbyKey) return; lobbyKey = k; $('lcode').textContent = Net.code;
  $('lseats').replaceChildren(...seats.map(s => {
    const mine = isH ? s[0] === '' : s[0] === Net.me(), name = String(s[2]).slice(0, 12), row = el('div', { className: 'pl' + (s[3] ? ' gone' : '') }, portrait(figOf(s[1]), 40), el('b', { textContent: name }), el('span', { className: 'muted', textContent: s[3] ? 'Verbindung weg' : (mine ? 'Du' : '') + (s[0] === '' ? (mine ? ', Besitzer' : 'Besitzer') : '') }));
    if (isH && !mine) { const kb = btn('Kicken', () => Net.kick(s[0], false)), bb = btn(Net.ask === s[0] ? 'Wirklich?' : 'Bannen', () => { if (Net.ask === s[0]) return Net.kick(s[0], true); Net.ask = s[0]; drawLobby(); setTimeout(() => { if (Net.ask === s[0]) { Net.ask = null; drawLobby(); } }, 4000); }, Net.ask === s[0] ? 'hot' : ''); kb.setAttribute('aria-label', name + ' kicken'); bb.setAttribute('aria-label', name + ' bannen'); row.append(kb, bb); }
    return row; }));
}
for (const id of ['mycode', 'ocode']) $(id).onchange = () => { $(id).value = cleanCode($(id).value); }; /* erst am Ende aufräumen: Umschreiben beim Tippen verdoppelt auf manchen Handytastaturen Buchstaben */
$('mycode').value = newCode();
const enterLobby = (id, asHost) => e => { e.preventDefault(); const c = cleanCode($(id).value); $(id).blur(); Snd.fx('tap'); if (CODE.test(c)) Net.open(c, asHost); else { Net.msg = 'Ein Code hat drei bis acht Buchstaben oder Zahlen.'; drawLobby(); } };
$('f-open').onsubmit = enterLobby('mycode', true); $('f-join').onsubmit = e => { if (Net.busy) { e.preventDefault(); return Link.cancel(); } enterLobby('ocode', false)(e); };
$('nick').oninput = () => { store.nick = $('nick').value.trim(); save(); if (Net.live && Net.host !== 'me') Net.mine(); else drawLobby(); };
$('b-lleave').onclick = () => { Snd.fx('tap'); Net.quit(); };

show('home'); requestAnimationFrame(frame); if (FEAT.editor) Cloud.start(); if (FEAT.online) { Net.start(); let c = ''; try { c = sessionStorage.getItem('kb.lobby') || ''; } catch (e) {} if (CODE.test(c)) { $('mycode').value = c; Net.open(c, true); } }
