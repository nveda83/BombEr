/* Vermittlung für die Lobbys von Knallbande (Cloudflare Worker).
   Jede Lobby ist ein eigenes Objekt mit ihrem Code als Namen. Der Dienst rechnet nichts vom Spiel, er reicht nur Nachrichten weiter:
   vom Besitzer an alle Gäste, von einem Gast nur an den Besitzer. Gespeichert werden nur Besitzer und Sperren, bis die Lobby zu ist. */
import { DurableObject } from 'cloudflare:workers';

const CODE = /^[A-Z0-9]{3,8}$/, ID = /^[a-z0-9]{16,40}$/, KEYS = { h: ['g', 'h', 'lb', 's', 'sl', 'mi'], g: ['g', 'p', 'i'] };
const WAIT = 180000, MAXLEN = 12000, MAXRATE = 120, MAXGUESTS = 8;
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/lobby\/([^/]+)$/);
    if (!m) return new Response('Nicht gefunden', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Hier geht es nur mit dem Spiel weiter.', { status: 426 });
    const from = req.headers.get('Origin') || '', ok = [url.origin, ...String(env.ORIGINS || '').split(',').map(s => s.trim())];
    if (!from || !ok.includes(from)) return new Response('Diese Seite darf den Dienst nicht benutzen.', { status: 403 });
    if (!CODE.test(m[1]) || !ID.test(url.searchParams.get('id') || '') || !ID.test(url.searchParams.get('sid') || '')) return new Response('Ungültig', { status: 400 });
    return env.LOBBY.get(env.LOBBY.idFromName(m[1])).fetch(req);
  },
};

export class Lobby extends DurableObject {
  rate = new Map();
  info(ws) { return ws.deserializeAttachment() || {}; }
  open(role) { return this.ctx.getWebSockets(role).filter(w => w.readyState === 1); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  bye(ws, e) { this.send(ws, { e }); this.mark(ws); try { ws.close(4000, e); } catch (x) {} }
  mark(ws) { ws.serializeAttachment({ ...this.info(ws), off: true }); }

  async fetch(req) {
    const q = new URL(req.url), code = q.pathname.split('/')[2], role = q.searchParams.get('role') === 'host' ? 'h' : 'g', id = q.searchParams.get('id'), sid = q.searchParams.get('sid');
    const by = await hash(code + ':' + id), peer = role + (role === 'h' ? by : await hash(code + ':' + sid)), [client, ws] = Object.values(new WebSocketPair());
    /* ab hier ohne Unterbrechung prüfen und eintragen, damit nicht zwei denselben Code bekommen */
    await this.ctx.blockConcurrencyWhile(async () => {
      const host = await this.ctx.storage.get('host'), hostWs = this.open('h').filter(w => !this.info(w).off), alive = host && (hostWs.length || host.until > Date.now());
      let e = '';
      if (role === 'h') { if (alive && host.peer !== peer) e = 'taken'; }
      else if (!alive) e = 'none';
      else if (((await this.ctx.storage.get('ban')) || []).includes(by)) e = 'b';
      const same = this.open(role).filter(w => this.info(w).peer === peer && !this.info(w).off);
      if (!e && role === 'g' && !same.length && this.open('g').filter(w => !this.info(w).off).length >= MAXGUESTS) e = 'f';
      if (e) { ws.accept(); this.send(ws, { e }); ws.close(4000, e); return; }
      for (const w of same) this.info(w).sid === sid ? (this.mark(w), w.close(4000, 'neu')) : this.bye(w, 'tab');
      if (role === 'h') {
        if (!alive) { await this.ctx.storage.deleteAll(); for (const w of this.open('g')) this.bye(w, 'none'); }
        await this.ctx.storage.put('host', { peer, until: Date.now() + WAIT }); await this.ctx.storage.setAlarm(Date.now() + WAIT);
      }
      this.ctx.acceptWebSocket(ws, [role]); ws.serializeAttachment({ role, peer, by, sid });
      this.send(ws, { hi: peer, with: this.open(role === 'h' ? 'g' : 'h').filter(w => !this.info(w).off).map(w => this.info(w).peer) }); for (const w of this.open(role === 'h' ? 'g' : 'h')) this.send(w, { in: peer, by });
    });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const me = this.info(ws); if (me.off) return;
    const s = Math.floor(Date.now() / 1000), r = this.rate.get(me.peer); if (!r || r.s !== s) this.rate.set(me.peer, { s, n: 1 }); else if (++r.n > MAXRATE) return;
    if (typeof raw !== 'string' || raw.length > MAXLEN) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    const others = this.open(me.role === 'h' ? 'g' : 'h').filter(w => !this.info(w).off);
    if (m.a) { this.send(ws, { a: 1 }); for (const w of others) this.send(w, { a: 1, from: me.peer, by: me.by }); return; }
    if (m.d && typeof m.d === 'object') { const d = {}; for (const k of KEYS[me.role]) if (Object.hasOwn(m.d, k)) d[k] = m.d[k]; for (const w of others) this.send(w, { from: me.peer, by: me.by, d, full: m.full ? 1 : 0 }); return; }
    if (me.role !== 'h') return;
    if (typeof m.cut === 'string') for (const w of others) if (this.info(w).peer === m.cut) {
      if (m.ban) { const ban = (await this.ctx.storage.get('ban')) || []; ban.push(this.info(w).by); await this.ctx.storage.put('ban', ban.slice(-200)); }
      this.bye(w, m.ban ? 'b' : 'k');
    }
    if (m.end) { this.mark(ws); for (const w of others) this.bye(w, 'closed'); await this.ctx.storage.deleteAll(); await this.ctx.storage.deleteAlarm(); ws.close(4000, 'end'); }
  }

  async gone(ws) {
    const me = this.info(ws); this.rate.delete(me.peer); if (me.off || !me.role) return; this.mark(ws);
    for (const w of this.open(me.role === 'h' ? 'g' : 'h')) this.send(w, { out: me.peer });
    /* Der Besitzer darf kurz weg sein, zum Beispiel um den Code zu verschicken */
    if (me.role === 'h') { await this.ctx.storage.put('host', { peer: me.peer, until: Date.now() + WAIT }); await this.ctx.storage.setAlarm(Date.now() + WAIT); }
  }
  async webSocketClose(ws) { try { ws.close(1000); } catch (e) {} await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }

  async alarm() {
    const host = await this.ctx.storage.get('host'); if (!host) return;
    if (this.open('h').some(w => !this.info(w).off)) { await this.ctx.storage.setAlarm(Date.now() + 30 * 60000); return; }
    if (host.until > Date.now()) { await this.ctx.storage.setAlarm(host.until); return; }
    for (const w of this.open('g')) this.bye(w, 'none'); await this.ctx.storage.deleteAll();
  }
}
