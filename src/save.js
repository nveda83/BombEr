/* ===== Spielstand mit Passwort: eigene Maps und Name auf allen Geräten =====
   Aus dem Passwort entstehen zwei Schlüssel: einer unterschreibt, einer verschlüsselt. Gespeichert wird ein einziger verschlüsselter Eintrag (Nostr, Art 30078) auf
   mehreren öffentlichen Servern. Ein Konto gibt es nicht. Das Passwort selbst verlässt das Gerät nie und wird auch nicht gemerkt, nur die Schlüssel daraus.
   Jede Map hat eine Zeit (at), Gelöschtes bleibt als Vermerk (d). So lassen sich zwei Stände immer zusammenführen, ohne dass etwas verloren geht. */
const RELAYS = ['wss://relay.primal.net', 'wss://relay.damus.io', 'wss://relay.ditto.pub', 'wss://relay.coinos.io'];
const KIND = 30078, SLOT = 'knallbande', MAXSAVE = 60000;
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), unhex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const utf = s => new TextEncoder().encode(s), sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
/* Gleicher Inhalt ergibt immer denselben Text */
const canon = s => { const o = q => Object.keys(q).sort().map(k => [k, q[k]]); return JSON.stringify([o(s.m), o(s.d), s.n]); };
const normCode = m => { const p = parseMap(mapCode(m)); return p ? mapCode(p) : ''; };
/* Die neuere Fassung gewinnt. Nach einer Löschung zählt eine Map nur, wenn sie danach noch einmal gespeichert wurde */
function joinSaves(a, b) {
  const m = Object.assign(Object.create(null), a.m), d = Object.assign(Object.create(null), a.d), t = v => Number.isFinite(+v) ? +v : 0;
  for (const [k, v] of Object.entries(obj(b.m))) if (Array.isArray(v) && typeof v[1] === 'string') { const w = [t(v[0]), v[1]], o = m[k]; if (!o || w[0] > o[0] || (w[0] === o[0] && w[1] > o[1])) m[k] = w; }
  for (const [k, v] of Object.entries(obj(b.d))) d[k] = Math.max(d[k] || 0, t(v));
  for (const k in m) if (d[k] >= m[k][0]) delete m[k]; else delete d[k];
  const old = Object.keys(d).sort((x, y) => d[y] - d[x] || (x < y ? -1 : 1)).slice(300); for (const k of old) delete d[k];
  let n = a.n; if (Array.isArray(b.n) && typeof b.n[1] === 'string') { const w = [t(b.n[0]), b.n[1].slice(0, 12)]; if (w[0] > n[0] || (w[0] === n[0] && w[1] > n[1])) n = w; }
  return { m, d, n };
}
const emptySave = () => ({ m: {}, d: {}, n: [0, ''] });

const Save = {
  k: null, st: emptySave(), known: new Set(), nk: '', socks: new Map(), last: null, lastC: '', on: false, probe: null, run: 0, stored: false, full: false, timer: 0, pushed: 0, readyAt: 0,
  lib() { return this.libp = this.libp || import('./lib/noble-secp256k1.js').catch(e => { this.libp = null; throw e; }); },
  async keys(pw) {
    const base = await crypto.subtle.importKey('raw', utf(pw.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveBits']);
    const root = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf('knallbande/spielstand/1'), iterations: 600000 }, base, 256));
    const sub = async t => hex(await sha(new Uint8Array([...root, ...utf(t)]))), s = await sub('sign'), { schnorr } = await this.lib();
    return { s, a: await sub('aes'), p: hex(schnorr.getPublicKey(unhex(s))) };
  },
  aes() { return crypto.subtle.importKey('raw', unhex(this.k.a), 'AES-GCM', false, ['encrypt', 'decrypt']); },
  async seal(text) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.aes(), utf(text))); return b64(new Uint8Array([...iv, ...c])); },
  async open(text) { const b = unb64(text); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await this.aes(), b.slice(12)))); },

  /* ---- Verbindungen ---- */
  connect() { if (this.k) for (const u of RELAYS) { const s = this.socks.get(u); if (!s || (s.ws.readyState > 1 && Date.now() >= s.next)) this.dial(u, s ? s.fails : 0); } },
  dial(u, fails) {
    let ws; try { ws = new WebSocket(u); } catch (e) { return; }
    const s = { ws, fails, next: 0, eose: false, id: '', at: 0 }, mine = () => this.socks.get(u) === s, run = this.run; this.socks.set(u, s);
    const slow = setTimeout(() => { if (!s.eose) ws.close(); }, 9000);
    ws.onopen = () => ws.send(JSON.stringify(['REQ', 'kb', { kinds: [KIND], authors: [this.k.p], '#d': [SLOT], limit: 1 }]));
    ws.onclose = () => { clearTimeout(slow); if (!mine()) return; s.eose = false; s.fails++; s.next = Date.now() + Math.min(60000, 2000 * 2 ** s.fails); drawSave(); };
    let chain = Promise.resolve(); /* nacheinander, damit das Ende der Liste erst nach dem Entschlüsseln zählt */
    ws.onmessage = e => { chain = chain.then(async () => { if (!mine() || run !== this.run) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (!Array.isArray(d)) return;
      if (d[0] === 'EVENT') await this.take(s, d[2], run); else if (d[0] === 'EOSE') { s.eose = true; s.fails = 0; clearTimeout(slow); if (this.on) this.settle(); }
      else if (d[0] === 'OK' && this.last && d[1] === this.last.id) { if (d[2]) { s.id = d[1]; this.stored = true; } else s.no = String(d[3]); drawSave(); } }).catch(() => {}); };
  },
  hang() { for (const s of this.socks.values()) try { s.ws.close(); } catch (e) {} this.socks.clear(); },
  async take(s, ev, run) {
    if (!ev || ev.kind !== KIND || ev.pubkey !== this.k.p || typeof ev.content !== 'string' || ev.content.length > 2e6) return;
    let r; try { r = await this.open(ev.content); } catch (e) { return; } if (run !== this.run) return; /* fremde oder kaputte Einträge lassen sich nicht entschlüsseln */
    s.id = ev.id; r = joinSaves(emptySave(), obj(r));
    if (!this.last || ev.created_at > this.last.created_at || (ev.created_at === this.last.created_at && ev.id < this.last.id)) { this.last = ev; this.lastC = canon(r); this.stored = true; }
    if (this.probe) { this.probe.push(r); return; }
    this.st = joinSaves(this.st, r); this.keep(); this.apply(); this.settle();
  },
  live() { return [...this.socks.values()].filter(s => s.eose && s.ws.readyState === 1); },
  /* Fehlt irgendwo etwas, neu hochladen. Server mit altem Stand bekommen den neuesten */
  settle() {
    if (!this.on || this.probe) return; const up = this.live(); if (!up.length) return drawSave();
    /* erst alle Server anhören, sonst überschreibt ein alter Stand den neuen */
    const all = [...this.socks.values()].every(s => s.eose || s.ws.readyState > 1); if (!this.readyAt) this.readyAt = Date.now(); if (!all && Date.now() - this.readyAt < 2500) { clearTimeout(this.timer); this.timer = setTimeout(() => this.settle(), 2600); return; }
    if (canon(this.st) !== this.lastC) { clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), Math.max(700, this.pushed + 3000 - Date.now())); }
    else if (this.last) for (const s of up) if (s.id !== this.last.id && s.sent !== this.last.id) { s.sent = this.last.id; s.ws.send(JSON.stringify(['EVENT', this.last])); }
    drawSave();
  },
  async push() {
    clearTimeout(this.timer); if (!this.on || !this.live().length || !this.readyAt) return; const run = this.run, c = canon(this.st); if (c === this.lastC) return;
    const { schnorr } = await this.lib(), content = await this.seal(JSON.stringify(this.st)); if (run !== this.run) return;
    this.full = content.length > MAXSAVE; if (this.full) return drawSave();
    const tags = [['d', SLOT]], created_at = Math.max(Math.floor(Date.now() / 1000), this.last ? this.last.created_at + 1 : 0), id = await sha(utf(JSON.stringify([0, this.k.p, created_at, KIND, tags, content])));
    const sig = hex(await schnorr.signAsync(id, unhex(this.k.s))); if (run !== this.run) return;
    if (this.last && this.last.created_at >= created_at) return this.settle(); /* inzwischen kam etwas Neueres */
    this.last = { id: hex(id), pubkey: this.k.p, created_at, kind: KIND, tags, content, sig }; this.lastC = c; this.stored = false; this.pushed = Date.now(); this.settle();
    if (canon(this.st) !== c) this.settle();
  },

  /* ---- Abgleich mit dem Gerät ---- */
  keep() { if (this.on) try { localStorage.setItem('kb.save', JSON.stringify({ k: this.k, st: this.st })); } catch (e) {} },
  scan() {
    const now = Date.now(), { m, d } = this.st, ids = new Set(store.maps.map(q => q.id));
    for (const q of store.maps) { const at = +q.at || 1; if ((!m[q.id] || at > m[q.id][0]) && !(d[q.id] >= at)) { const c = normCode(q); if (c) { m[q.id] = [at, c]; delete d[q.id]; } } }
    for (const id of this.known) if (!ids.has(id) && m[id]) { d[id] = Math.max(now, m[id][0]); delete m[id]; }
    this.known = ids; if (store.nick !== this.nk) { this.nk = store.nick; this.st.n = [now, store.nick.slice(0, 12)]; }
  },
  /* Nicht mitten in einer Runde, beim Einstellen oder im Editor. Dann wartet es bis zum nächsten Bildschirm */
  apply() {
    if (!this.on || !/^(home|maps|help)$/.test(screen)) return; const had = new Map(store.maps.map(q => [q.id, q])), out = []; let diff = false;
    const ids = [...new Set([...had.keys(), ...Object.keys(this.st.m).sort((a, b) => this.st.m[a][0] - this.st.m[b][0])])];
    for (const id of ids) { const q = had.get(id), r = this.st.m[id]; if (!r) { if (this.st.d[id] >= (+q.at || 1)) diff = true; else out.push(q); continue; } if (q && (+q.at || 1) >= r[0]) { out.push(q); continue; } const p = parseMap(r[1]); if (p && !checkAll(p)) { out.push({ ...p, id, at: r[0] }); diff = true; } else if (q) out.push(q); }
    if (this.st.n[0] && store.nick !== this.st.n[1]) { store.nick = this.st.n[1]; diff = true; } this.nk = store.nick;
    this.known = new Set(out.map(q => q.id)); if (!diff) return; store.maps = out; if (store.map !== 'zufall' && !findMap(store.map)) store.map = 'zufall';
    save(); if (screen === 'maps' && !picking) drawNew(); if (screen === 'home') drawLobby();
  },
  changed() { if (!this.on) return; const c = canon(this.st); this.scan(); if (canon(this.st) === c) return; this.keep(); this.settle(); },

  /* ---- Anlegen und Laden ---- */
  async enter(pw, make) {
    this.leave(); const run = this.run, off = t => { if (run === this.run) this.leave(); return t; }, wait = async (f, ms) => { const t = Date.now(); while (!f() && Date.now() - t < ms && run === this.run) await new Promise(r => setTimeout(r, 100)); };
    let k; try { k = await this.keys(pw); } catch (e) { return off('Das hat nicht geklappt. Prüf dein Internet und versuch es noch mal.'); } if (run !== this.run) return '';
    this.k = k; this.probe = []; this.connect(); const done = () => [...this.socks.values()].every(s => s.eose || s.ws.readyState > 1);
    const t0 = Date.now(); await wait(() => done() || this.probe.length || (this.live().length >= 3 && Date.now() - t0 > 4000), 9500); await wait(done, 2000); if (run !== this.run) return '';
    const got = this.probe, heard = this.live().length;
    if (!got.length && heard < 2) return off('Die Server für den Spielstand antworten gerade nicht. Prüf dein Internet und versuch es gleich noch mal.');
    if (make && got.length) return off('Dieses Passwort gibt es schon. Ist es deins, dann tipp auf „Spielstand laden“. Sonst nimm ein anderes.');
    if (!make && !got.length) return off('Zu diesem Passwort gibt es keinen Spielstand. Hast du dich vertippt? Groß und klein zählt.');
    this.st = got.reduce(joinSaves, emptySave()); this.probe = null; this.on = true; this.known = new Set();
    /* Was schon auf dem Gerät war, bleibt beim ersten Verbinden immer erhalten */
    for (const q of store.maps) if (this.st.d[q.id] >= (+q.at || 1)) q.at = Date.now();
    this.nk = store.nick; if (!this.st.n[1] && store.nick) this.st.n = [Date.now(), store.nick]; this.scan(); this.keep(); this.apply(); this.settle();
    if (make) { await wait(() => this.stored, 9000); if (run === this.run && !this.stored) return off('Der Spielstand ließ sich gerade nicht speichern. Versuch es gleich noch mal.'); }
    return '';
  },
  leave() { this.run++; clearTimeout(this.timer); this.hang(); Object.assign(this, { k: null, st: emptySave(), known: new Set(), last: null, lastC: '', on: false, probe: null, stored: false, full: false, readyAt: 0 }); try { localStorage.removeItem('kb.save'); } catch (e) {} },
  start() {
    let o; try { o = JSON.parse(localStorage.getItem('kb.save') || 'null'); } catch (e) {} const ok = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
    if (o && o.k && ok(o.k.s) && ok(o.k.a) && ok(o.k.p)) { this.k = o.k; this.st = joinSaves(emptySave(), obj(o.st)); this.on = true; this.known = new Set(store.maps.map(q => q.id)); this.nk = this.st.n[0] ? this.st.n[1] : store.nick; this.scan(); this.apply(); this.connect(); }
    setInterval(() => { if (this.on && !document.hidden) this.connect(); }, 2000);
    document.addEventListener('visibilitychange', () => { if (!this.on) return; if (document.hidden) this.push(); else { for (const s of this.socks.values()) s.next = 0; this.connect(); } });
    addEventListener('online', () => { for (const s of this.socks.values()) s.next = 0; this.connect(); });
  },
};
saveHook = () => Save.changed(); showHook = () => Save.apply();

/* Fenster hinter dem Knopf oben rechts */
let svBusy = '', svErr = '';
const WEAK = /^(.)\1+$|^(0?123456789?0?|12345678\d*|87654321|qwert[zy].*|passwor[td]\d*|abcdefgh.*|knallbande\d*|spielstand\d*)$/i;
/* Regeln nur fürs Anlegen. Beim Laden zählt allein, ob es den Spielstand gibt */
const RULES = [['8 Zeichen oder mehr', p => [...p].length >= 8], ['eine Zahl', p => /[0-9]/.test(p)], ['ein Sonderzeichen, etwa ! ? # -', p => /[^\p{L}\p{N}\s]/u.test(p)]];
const cleanPw = () => $('sv-pw').value.normalize('NFKC').trim();
function drawPwRules() {
  const p = cleanPw(), ul = $('sv-rules').lastElementChild; if (!ul.children.length) ul.append(...RULES.map(r => el('li', { textContent: r[0] })));
  RULES.forEach((r, i) => { const ok = r[1](p), li = ul.children[i]; li.className = ok ? 'ok' : ''; li.setAttribute('aria-label', r[0] + (ok ? ', erfüllt' : ', fehlt noch')); });
  $('sv-make').disabled = !!svBusy || !RULES.every(r => r[1](p)); $('sv-load').disabled = !!svBusy || !p;
}
function drawSave() {
  $('b-save2').classList.toggle('on', Save.on); if ($('sv').hidden) return; const on = Save.on && !svBusy, n = Object.keys(Save.st.m).length;
  $('sv-out').hidden = on; $('sv-in').hidden = !on; $('sv-pw').disabled = !!svBusy; drawPwRules(); $('sv-msg').textContent = svBusy || svErr; $('sv-msg').className = svBusy ? 'muted' : 'err'; if (!on) return;
  const up = Save.live().length, safe = Save.stored && canon(Save.st) === Save.lastC;
  $('sv-n').textContent = (n === 1 ? 'Eine eigene Map' : n ? n + ' eigene Maps' : 'Deine eigenen Maps') + ' und dein Name werden auf allen Geräten mit deinem Passwort von selbst gleich gehalten.';
  $('sv-st').textContent = Save.full ? 'Das sind zu viele Maps auf einmal. Lösch ein paar, dann wird wieder gespeichert.' : !up ? 'Keine Verbindung. Ich versuche es weiter …' : safe ? 'Alles gespeichert.' : 'Wird gespeichert …';
}
async function enterSave(make) {
  const pw = cleanPw(); if (!pw || svBusy || (make && !RULES.every(r => r[1](pw)))) return; Snd.fx('tap'); svErr = make && WEAK.test(pw.replace(/[^\p{L}\p{N}]/gu, '')) ? 'Das errät man zu leicht. Nimm zum Beispiel drei Wörter hintereinander.' : ''; if (svErr) return drawSave();
  svBusy = make ? 'Wird angelegt …' : 'Wird geladen …'; drawSave(); let e; try { e = await Save.enter(pw, make); } catch (x) { Save.leave(); e = 'Das hat nicht geklappt. Versuch es noch mal.'; } svBusy = ''; svErr = e; if (!e) $('sv-pw').value = ''; drawSave();
}
if (FEAT.save) {
  $('b-save2').hidden = false; const shut = () => { if (!svBusy) { $('sv').hidden = true; $('sv-pw').value = ''; svErr = ''; $('b-save2').focus(); } };
  $('b-save2').onclick = () => { Snd.fx('tap'); $('sv').hidden = false; $('sv-off').textContent = 'Abmelden'; drawSave(); if (!Save.on && !touch) $('sv-pw').focus(); };
  $('sv-out').onsubmit = e => { e.preventDefault(); enterSave(false); }; $('sv-make').onclick = () => enterSave(true);
  $('sv-pw').oninput = () => { if (svErr) { svErr = ''; drawSave(); } else drawPwRules(); };
  $('sv-x').onclick = $('sv-ok').onclick = shut; $('sv').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shut(); });
  $('sv-off').onclick = () => { if ($('sv-off').textContent === 'Abmelden') { $('sv-off').textContent = 'Wirklich abmelden?'; return; } Save.leave(); drawSave(); };
  Save.start(); drawSave();
}
