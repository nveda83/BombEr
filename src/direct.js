/* ===== Direkte Verbindung von Gerät zu Gerät, ohne eigenen Dienst =====
   Gleiche Aufrufe wie Room (room.js). Der öffentliche Vermittlungsserver von PeerJS bringt die Geräte nur zusammen, danach reden sie direkt miteinander.
   Alle Gäste hängen am Gerät des Besitzers. Dieses Gerät übernimmt auch, was sonst der Dienst tut: prüfen, weiterreichen, kicken, sperren.
   Klappt nicht zwischen allen Netzen, denn einen kostenlosen Umleitungsserver (TURN) gibt es dafür nicht. */
const PEER = {}; /* leer: öffentlicher Server von PeerJS */
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const Direct = Object.assign(Object.create(Room), {
  others: new Map(), mine: {}, guests: new Map(), names: new Map(), ban: new Set(), peer: null, conn: null, tries: 0,
  lib() { return this.libp = this.libp || new Promise((ok, no) => { const s = el('script', { src: 'lib/peerjs.min.js', onload: ok, onerror: () => { this.libp = null; s.remove(); no(); } }); document.head.append(s); }); },
  room() { return 'knallbande-lobby-' + this.code; },
  enter(code, asHost) {
    this.drop(); const dev = this.device(); Object.assign(this, { code, role: asHost ? 'host' : 'guest', sid: rnd(24), self: '', mine: {}, want: true, tries: 0 }); this.others.clear(); this.guests.clear(); this.names.clear(); this.ban.clear();
    if (asHost) { this.id = 'h' + dev.slice(0, 8); try { const b = JSON.parse(sessionStorage.getItem('kb.ban') || '{}'); if (b.code === code) for (const x of b.ids) this.ban.add(x); } catch (e) {} } /* Sperren gelten weiter, wenn der Besitzer neu lädt */
    return new Promise(res => {
      this.wait = e => { if (!this.wait) return; clearTimeout(this.lim); this.wait = null; if (e) this.drop(); res(e); }; const mark = this.wait;
      this.limit(12000, 'net'); this.lib().then(() => { if (this.wait === mark) this.dial(); }, () => { if (this.wait === mark) this.wait('net'); });
    });
  },
  limit(ms, e) { clearTimeout(this.lim); this.lim = setTimeout(() => { if (this.wait) this.wait(e); }, ms); },
  kill() { const p = this.peer; this.peer = this.conn = null; if (p) try { p.destroy(); } catch (e) {} },
  dial() {
    this.kill(); this.heard = performance.now(); clearInterval(this.timer); this.timer = setInterval(() => this.beat(), 2000); const host = this.role === 'host', opt = { config: ICE, debug: 0, ...PEER };
    const p = this.peer = host ? new Peer(this.room(), opt) : new Peer('knallbande-gast-' + rnd(20), opt);
    p.on('open', () => { if (p !== this.peer) return; if (!host) return this.call(p); if (this.wait) this.got({ hi: this.id, with: [] }); else if (!this.up) { this.up = true; this.onState(true); } });
    p.on('connection', c => { if (p === this.peer && host) this.guest(c); else c.close(); });
    p.on('disconnected', () => { if (p === this.peer) this.lostLine(); });
    p.on('error', e => {
      if (p !== this.peer) return;
      if (e.type === 'unavailable-id') { this.peer = null; if (this.wait && this.tries++ >= 2) return this.wait('taken'); return this.again(1000); } /* nach dem Neuladen gibt der Server den Code erst kurz darauf frei */
      if (e.type === 'peer-unavailable') { if (this.wait) return this.wait('none'); return this.again(4000); } /* der Server hat vorher schon etwa fünf Sekunden gewartet */
      if (e.type === 'browser-incompatible' || e.type === 'webrtc') { if (this.wait) this.wait('nat'); return; }
      this.lostLine();
    });
  },
  again(ms) { clearTimeout(this.redial); this.redial = setTimeout(() => { if (this.want) this.dial(); }, ms); },
  lostLine() {
    if (this.wait) return this.wait('net'); if (!this.want) return; if (this.up) { this.up = false; this.onState(false); }
    if (this.role === 'host' && this.peer && !this.peer.destroyed) { clearTimeout(this.redial); this.redial = setTimeout(() => this.relink(), 3000); } /* laufende Verbindungen zu den Gästen bleiben bestehen */
    else this.again(3000);
  },
  relink() { const p = this.peer; if (!this.want) return; if (!p || p.destroyed) return this.dial(); if (p.disconnected) try { p.reconnect(); } catch (e) { this.dial(); } },
  wake() { if (this.role === 'host') this.relink(); else this.beat(); },
  /* ---- Gast ---- */
  call(p) {
    const c = this.conn = p.connect(this.room(), { reliable: true, serialization: 'json', metadata: { id: this.device(), sid: this.sid } }); if (this.wait) this.limit(15000, 'nat');
    c.on('data', m => { if (c === this.conn && m && typeof m === 'object') this.got(m); });
    const lost = () => { if (c !== this.conn) return; this.conn = null; if (this.wait) return this.wait('nat'); this.others.clear(); this.onPeers(); this.lostLine(); };
    c.on('close', lost); c.on('error', lost);
  },
  /* ---- Besitzer ---- */
  guest(c) {
    const m = c.metadata || {}, good = v => typeof v === 'string' && /^[a-z0-9]{16,40}$/.test(v); if (!good(m.id) || !good(m.sid)) return c.close();
    let name = this.names.get(m.sid); if (!name) { if (this.names.size > 500) return c.close(); this.names.set(m.sid, name = 'g' + rnd(12)); }
    c.on('open', () => {
      const old = this.guests.get(name), e = !this.want ? 'closed' : this.ban.has(m.id) ? 'b' : !old && this.guests.size >= 8 ? 'f' : ''; if (e) return this.shut(c, e);
      const g = { c, by: m.id, at: performance.now(), s: 0, n: 0 }; this.guests.set(name, g); if (old) old.c.close();
      this.tell(g, { hi: name, with: [this.id] }); this.tell(g, { from: this.id, by: '', d: this.mine, full: 1 });
      c.on('data', d => this.hear(name, g, d));
    });
    const out = () => { const g = this.guests.get(name); if (g && g.c === c) { this.guests.delete(name); this.got({ out: name }); } }; c.on('close', out); c.on('error', out);
  },
  hear(name, g, m) {
    if (this.guests.get(name) !== g || !m || typeof m !== 'object') return; const now = performance.now(), s = now / 1000 | 0; g.at = now; if (g.s !== s) { g.s = s; g.n = 0; } if (++g.n > 120) return;
    if (m.a) return this.got({ a: 1, from: name, by: g.by }); if (!m.d || typeof m.d !== 'object') return;
    const d = {}; for (const k of ['g', 'p', 'i']) if (Object.hasOwn(m.d, k)) d[k] = m.d[k]; this.got({ from: name, by: g.by, d, full: m.full ? 1 : 0 });
  },
  tell(g, o) { if (g.c.open) try { g.c.send(o); } catch (e) {} },
  shut(c, e) { try { c.send({ e }); } catch (x) {} setTimeout(() => c.close(), 500); },
  /* ---- beide ---- */
  put(o) {
    if (this.role === 'guest') { const c = this.conn; if (c && c.open) try { c.send(o); } catch (e) {} return; }
    if (o.cut) return; for (const g of this.guests.values()) {
      if (o.d && o.d.s && g.c.dataChannel && g.c.dataChannel.bufferedAmount > 24000) { const { s, ...d } = o.d; this.tell(g, { ...o, d, from: this.id }); } /* Leitung ist voll: Dieses Bild auslassen, das nächste ist vollständig */
      else this.tell(g, { ...o, from: this.id });
    }
  },
  beat() {
    const now = performance.now(); if (this.role === 'guest') { if (this.conn && this.up && now - this.heard > 9000) { this.conn = null; return this.lostLine(); } }
    else for (const [name, g] of this.guests) if (now - g.at > 60000) { this.guests.delete(name); g.c.close(); this.got({ out: name }); }
    this.put({ a: 1 });
  },
  cut(peer, ban) {
    const g = this.guests.get(peer); if (!g) return; if (ban) { this.ban.add(g.by); try { sessionStorage.setItem('kb.ban', JSON.stringify({ code: this.code, ids: [...this.ban] })); } catch (e) {} }
    this.guests.delete(peer); this.others.delete(peer); this.shut(g.c, ban ? 'b' : 'k');
  },
  leave() { if (this.role === 'host') { for (const g of this.guests.values()) this.tell(g, { e: 'closed' }); this.guests.clear(); try { sessionStorage.removeItem('kb.ban'); } catch (e) {} } this.drop(true); },
  drop(soft) { this.want = this.up = false; clearInterval(this.timer); clearTimeout(this.redial); const p = this.peer; this.peer = this.conn = null; if (p) { if (soft) { p.disconnect(); setTimeout(() => p.destroy(), 500); } else p.destroy(); } }, /* sanft: letzte Nachricht noch hinauslassen */
});
/* Mit eigenem Cloudflare-Dienst läuft es über Room, sonst direkt */
const Link = VIA_CF ? Room : Direct;
document.addEventListener('visibilitychange', () => { if (!document.hidden && Link.want && !Link.wait) Link.wake(); });
/* Seite geht zu oder lädt neu: Die Gäste merken es sofort und warten kurz, statt erst nach Sekunden */
addEventListener('pagehide', () => { if (Link === Direct && Direct.want && Direct.role === 'host') Direct.kill(); });
