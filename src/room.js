/* ===== Verbindung zu den anderen Geräten über Cloudflare =====
   Reserve, zurzeit nicht in Gebrauch: Benutzt wird die direkte Verbindung in direct.js. Läuft über den kleinen Vermittlungsdienst in server/worker.js, ohne Anmeldung. Erst beim Öffnen oder Beitreten wird eine Verbindung aufgebaut.
   Die Lobby (net.js) braucht davon: enter, leave, cut, me, peers, presence, onPeers, onState, onDead. */
const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
const Room = {
  ws: null, code: '', role: '', sid: '', self: '', mine: {}, others: new Map(), want: false, heard: 0, up: false, timer: 0, wait: null, onPeers() {}, onState() {}, onDead() {},
  /* bleibt in diesem Browser gleich, damit eine Sperre auch nach dem Neuladen gilt */
  device() { let id = ''; try { id = localStorage.getItem('kb.id') || ''; if (!/^[a-z0-9]{24}$/.test(id)) localStorage.setItem('kb.id', id = rnd(24)); } catch (e) { id = this.dev = this.dev || rnd(24); } return id; },
  /* ergibt '' oder den Grund, warum es nicht geht */
  enter(code, asHost) {
    this.drop(); Object.assign(this, { code, role: asHost ? 'host' : 'guest', sid: rnd(24), self: '', mine: {}, want: true }); this.others.clear();
    return new Promise(res => {
      const done = e => { if (!this.wait) return; clearTimeout(this.lim); this.wait = null; if (e) this.drop(); res(e); };
      this.wait = done; this.lim = setTimeout(() => done('net'), 10000); this.dial();
    });
  },
  dial() {
    const base = SERVER ? SERVER.replace(/^http/, 'ws').replace(/\/$/, '') : location.origin.replace(/^http/, 'ws'); let ws;
    try { ws = new WebSocket(`${base}/lobby/${this.code}?role=${this.role}&id=${this.device()}&sid=${this.sid}`); } catch (e) { ws = null; }
    this.ws = ws; this.heard = performance.now(); if (!ws) return this.lostLine();
    ws.onmessage = ev => { if (ws === this.ws) { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } this.got(m); } };
    ws.onclose = ws.onerror = () => { if (ws === this.ws) { this.ws = null; this.lostLine(); } };
    clearInterval(this.timer); this.timer = setInterval(() => this.beat(), 2000);
  },
  lostLine() { if (this.wait) return this.wait('net'); if (!this.want) return; if (this.up) { this.up = false; this.onState(false); } clearTimeout(this.redial); this.redial = setTimeout(() => { if (this.want && !this.ws) this.dial(); }, 1500); },
  beat() { if (this.ws && performance.now() - this.heard > 9000) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) {} return this.lostLine(); } this.put({ a: 1 }); },
  put(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  got(m) {
    const now = this.heard = performance.now();
    if (m.e) { if (this.wait) return this.wait(m.e); this.drop(); return this.onDead(m.e); }
    if (m.hi) { this.self = m.hi; this.up = true; for (const k of this.others.keys()) if (!m.with.includes(k)) this.others.delete(k); /* in der Zwischenzeit gegangen */ if (this.wait) this.wait(''); else { this.put({ d: this.mine, full: 1 }); this.onState(true); } return; }
    if (m.in) { this.put({ d: this.mine, full: 1 }); return; }
    if (m.out) { this.others.delete(m.out); return this.onPeers(); }
    if (!m.from) return; let o = this.others.get(m.from); if (!o) this.others.set(m.from, o = { by: m.by, p: {} }); const back = now - (o.at || 0) > 7000; o.at = now;
    if (m.d) { if (m.full) o.p = {}; for (const k in m.d) if (m.d[k] === null) delete o.p[k]; else o.p[k] = m.d[k]; this.onPeers(); } else if (back) this.onPeers();
  },
  wake() { if (this.ws) this.beat(); else { clearTimeout(this.redial); this.dial(); } },
  me() { return this.self; },
  peers() { const now = performance.now(), l = [{ peer: this.self, by: '', sameTab: true, presence: this.mine }]; for (const [peer, o] of this.others) if (now - o.at < 7000) l.push({ peer, by: o.by, sameTab: false, presence: o.p }); return l; },
  presence(d) {
    if (!this.want) return; for (const k in d) if (d[k] === null) delete this.mine[k]; else this.mine[k] = d[k];
    if (d.s && this.ws && this.ws.bufferedAmount > 24000) return; /* Leitung ist voll: Dieses Bild auslassen, das nächste ist vollständig */
    this.put({ d });
  },
  cancel() {}, note: '', onSeek() {},
  cut(peer, ban) { this.put({ cut: peer, ban: ban ? 1 : 0 }); },
  leave() { if (this.role === 'host') this.put({ end: 1 }); this.drop(); },
  drop() { this.want = this.up = false; clearInterval(this.timer); clearTimeout(this.redial); const w = this.ws; this.ws = null; if (w) try { w.close(); } catch (e) {} },
};
