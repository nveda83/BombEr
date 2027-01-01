/* ===== Oberfläche, Steuerung, Ablauf ===== */
/* Zurzeit ausgeblendet. Auf true stellen und neu bauen, dann ist die Funktion wieder da. */
/* Die Online-Lobby gibt es nur auf der eigenen Webseite, nicht auf der Claude-Seite. Bleibt SERVER leer, verbinden sich die Geräte direkt (direct.js).
   Reserve: Mit der Adresse eines eigenen Cloudflare-Dienstes läuft alles über diesen (room.js, server/worker.js). */
const SERVER = '', VIA_CF = !!SERVER || /\.workers\.dev$/.test(location.hostname);
const FEAT = { local: false, online: /\.github\.io$|\.workers\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname), editor: true };
FEAT.save = FEAT.online && !!(window.crypto && crypto.subtle); /* Spielstand mit Passwort (save.js), braucht dieselben offenen Verbindungen */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const press = (e, v) => e.setAttribute('aria-pressed', !!v);
const store = { char: 0, snd: true, mus: true, left: false, nick: '', maps: [], map: 'zufall', target: 2, time: 120, coms: [2, 2, 2], comc: CREW.map((_, i) => i).slice(1), size: 'n', rev: 0, end: true, shuffle: false, extras: 2, curses: true, gear: { bombs: 1, range: 1, spd: 0, kick: false, kind: '' }, teams: false, who: ['me', 'b2', 'b2', 'b2', 'off'], ctl: ['auto', 'auto', 'auto', 'auto', 'auto'] };
/* Gemerkt werden nur Ton, Knopfseite, Name und eigene Karten. Alles, was man vor dem Spiel einstellt, beginnt immer mit den Anfangswerten */
const START = JSON.stringify(store), KEEP = ['snd', 'mus', 'left', 'nick', 'maps'];
try { const old = JSON.parse(localStorage.getItem('kb.v1') || '{}'); for (const k of KEEP) if (typeof old[k] === typeof store[k] && old[k] !== null) store[k] = old[k]; } catch (e) {}
store.maps = store.maps.filter(m => m && Array.isArray(m.rows)).map(m => { const o = no5(m), g = fixGear(o.gear); if (g) o.gear = g; else delete o.gear; if (o.dry !== true) delete o.dry; return o; });
function freshSetup() { const d = JSON.parse(START); for (const k in d) if (!KEEP.includes(k) && k !== 'char') store[k] = d[k]; store.comc = CREW.map((_, i) => i).filter(c => c !== store.char); store.coms.length = Math.min(3, Math.max(0, 4 - Net.humans())); }
if (!Array.isArray(store.coms) || !store.coms.length) store.coms = [2, 2, 2];
if (!SIZES[store.size]) store.size = 'n';
let saveHook = () => {}, showHook = () => {}; /* save.js */
let lobbyPush = () => {}; /* net.js: neue Einstellungen in die Lobby melden */
const save = () => { try { localStorage.setItem('kb.v1', JSON.stringify(store)); } catch (e) {} lobbyPush(); saveHook(); };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
addEventListener('touchstart', () => { if (!touch) { touch = true; layoutPads(); } }, { passive: true });
addEventListener('pointerdown', () => Snd.init(), true); addEventListener('keydown', () => Snd.init(), true);
document.addEventListener('contextmenu', e => { if (e.target.closest('#game,#edit canvas')) e.preventDefault(); });
Snd.on = store.snd; Snd.music = store.mus;

let screen = 'home', step = 0;
function show(n) {
  if (n === 'edit') setSize(...SIZES[E.tab]); if (n === 'setup' && screen !== 'game') step = 0;
  screen = n; for (const s of document.querySelectorAll('section')) s.classList.toggle('on', s.id === n);
  Snd.playing = n === 'game'; if (n !== 'game') Snd.fast = false;
  ({ home: drawHome, setup: drawSetup, maps: drawNew, edit: () => { sizeEditor(); drawEditor(); }, help: drawHelp }[n] || (() => {}))(); showHook();
}
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => show(b.dataset.go);

/* ---- Karten ---- */
const allMaps = () => FEAT.editor ? [...MAPS, ...store.maps] : MAPS;
const findMap = id => allMaps().find(m => m.id === id) || (id === 'zufall' ? null : MAPS[0]);
const pickMap = id => findMap(id) || MAPS[Math.random() * MAPS.length | 0];
const thumbs = new Map();
function thumb(m) { const k = m.theme + m.rows.join(''); if (!thumbs.has(k)) { if (thumbs.size > 60) thumbs.clear(); thumbs.set(k, mapThumb(m, 160)); } const s = thumbs.get(k), c = el('canvas', { width: s.width, height: s.height }); c.getContext('2d').drawImage(s, 0, 0); return c; }
function dice() { const d = el('span', { className: 'dice' }); d.innerHTML = '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" fill="#fff4dc"/><g fill="#2a1030"><rect x="5.5" y="5.5" width="4" height="4"/><rect x="14.5" y="5.5" width="4" height="4"/><rect x="10.0" y="10.0" width="4" height="4"/><rect x="5.5" y="14.5" width="4" height="4"/><rect x="14.5" y="14.5" width="4" height="4"/></g></svg>'; return d; }
function mapPicker(box, cur, cb, random = true) {
  box.replaceChildren();
  if (random) { const d = dice(); const b = el('button', { onclick: () => cb('zufall') }, d, el('span', { textContent: 'Zufall' }), el('small', { textContent: 'Jede Runde eine andere' })); press(b, cur === 'zufall'); box.append(b); }
  for (const m of random ? allMaps() : MAPS) { const b = el('button', { onclick: () => cb(m.id) }, thumb(m), el('span', { textContent: m.name }), el('small', { textContent: m.hint || 'Eigene Karte' })); press(b, cur === m.id); box.append(b); }
}
function seg(box, list, cur, cb) { box.replaceChildren(...list.map(([v, t]) => { const b = el('button', { textContent: t, onclick: () => cb(v) }); press(b, v === cur); return b; })); }

/* ---- Startbild ---- */
const crewBtns = CREW.map((c, i) => { const cv = el('canvas', { width: 120, height: 132, className: 'px' }), b = el('button', { onclick: () => { if (spun) return; pickMe(i); save(); Snd.fx('tap'); if (Net.live && Net.host !== 'me') Net.mine(); drawHome(); } }, cv, el('b', { textContent: c.name })); b.setAttribute('aria-label', c.name); $('crew').append(b); return b; });
/* Die Figuren stehen auf einer Drehscheibe ohne Ende. rot = Figur in der Mitte, rotTo = Ziel; am Anfang stehen die ersten fünf vorn */
let rot = 2, rotTo = 2, spin = null, spun = false, rotT = 0;
const ringOff = i => { const n = CREW.length, d = ((i - rot) % n + n) % n; return d > n / 2 ? d - n : d; }, ringStep = () => $('crew').clientWidth * 0.2 || 1;
const turn = n => { rotTo = Math.round(rotTo) + n; Snd.fx('tap'); };
$('c-prev').onclick = () => turn(-1); $('c-next').onclick = () => turn(1);
$('c-me').onclick = () => { rotTo = rot + ringOff(myChar()); Snd.fx('tap'); };
$('crew').addEventListener('pointerdown', e => { if (spin || e.button > 0) return; spun = false; spin = { id: e.pointerId, x: e.clientX, r: rot, lx: e.clientX, lt: e.timeStamp, v: 0 }; });
addEventListener('pointermove', e => {
  if (!spin || e.pointerId !== spin.id) return; const dx = e.clientX - spin.x; if (!spun && Math.abs(dx) < 8) return; spun = true;
  const dt = e.timeStamp - spin.lt; if (dt > 0) { spin.v = spin.v * 0.5 + (e.clientX - spin.lx) / dt * 0.5; spin.lx = e.clientX; spin.lt = e.timeStamp; } rot = rotTo = spin.r - dx / ringStep();
});
/* Loslassen mit Schwung dreht weiter und rastet auf einer Figur ein. spun bleibt kurz an, damit der Wisch nichts auswählt */
const spinEnd = e => { if (!spin || e.pointerId !== spin.id) return; if (spun) { const v = e.timeStamp - spin.lt > 90 ? 0 : spin.v; rotTo = Math.round(rot - Math.max(-6, Math.min(6, v * 260 / ringStep()))); setTimeout(() => { spun = false; }, 60); } spin = null; };
addEventListener('pointerup', spinEnd); addEventListener('pointercancel', spinEnd);
let wheelSum = 0; $('crew').addEventListener('wheel', e => { e.preventDefault(); wheelSum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(wheelSum) >= 60) { rotTo = Math.round(rotTo) + Math.sign(wheelSum); wheelSum = 0; } }, { passive: false });
function paintRing(t) {
  const dt = Math.min(0.1, Math.max(0, t - rotT)), w = $('crew').clientWidth; rotT = t; if (!spin || !spun) rot = calmMotion || Math.abs(rotTo - rot) < 0.004 ? rotTo : rot + (rotTo - rot) * (1 - Math.exp(-dt * 11));
  const me = myChar(); $('c-me').hidden = Math.abs(ringOff(me)) < 2.4;
  crewBtns.forEach((b, i) => {
    const d = ringOff(i), a = Math.abs(d), on = a < 2.95; if (b.hid !== !on) { b.hid = !on; b.style.visibility = on ? '' : 'hidden'; } if (!on) return;
    const tf = `translate(${(Math.sin(d * 0.3) / Math.sin(0.6) * 0.4 * w).toFixed(1)}px,${((Math.cos(d * 0.3) - 1) * w * 0.05).toFixed(1)}px) scale(${(0.6 + 0.4 * Math.cos(d * 0.3)).toFixed(3)})`; if (b.tf !== tf) { b.tf = tf; b.style.transform = tf; b.style.opacity = a > 2.1 ? Math.max(0, (2.95 - a) / 0.85).toFixed(2) : ''; b.style.zIndex = 5 - Math.round(a); }
    const q = b.firstChild.getContext('2d'), sel = me === i; q.clearRect(0, 0, 120, 132); critter(q, i, 60, 128 - (sel && !calmMotion && (t * 4 | 0) % 2 ? 6 : 0), 80, { t, walk: sel && !calmMotion ? t * 14 : undefined });
  });
}
function icons() {
  const sp = '<path d="M4 9h4l5-4v14l-5-4H4z"/>', no = '<path d="M17 9l5 6M22 9l-5 6"/>';
  $('b-snd').innerHTML = `<svg viewBox="0 0 24 24">${sp}${store.snd ? '<path d="M17 9a4 4 0 010 6M19.500 6.500a8 8 0 010 11"/>' : no}</svg>`;
  $('b-mus').innerHTML = `<svg viewBox="0 0 24 24"><circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6l10-2v12"/>${store.mus ? '' : '<path d="M3 3l18 18"/>'}</svg>`;
  $('b-snd').classList.toggle('off', !store.snd); $('b-mus').classList.toggle('off', !store.mus);
}
$('b-snd').onclick = () => { Snd.on = store.snd = !store.snd; save(); icons(); Snd.fx('tap'); };
$('b-mus').onclick = () => { Snd.music = store.mus = !store.mus; save(); icons(); };
$('b-full').onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p) p.catch(() => {}); } catch (e) {} };
if (!document.documentElement.requestFullscreen) $('b-full').hidden = true;
/* In einer Lobby gilt die Figur, die der Besitzer bestätigt hat; die der anderen sind gesperrt */
const lobbySeats = () => Net.live && Net.lobby ? Net.lobby.seats : [], isMine = s => Net.host === 'me' ? s[0] === '' : s[0] === Net.me();
const myChar = () => { const s = lobbySeats().find(isMine); return s && Net.host !== 'me' ? figOf(s[1]) : store.char; };
function drawCrew() { const c = myChar(), no = lobbySeats().filter(s => !isMine(s)).map(s => s[1]); crewBtns.forEach((q, j) => { press(q, c === j); q.disabled = no.includes(j); }); $('c-me').textContent = 'Du bist ' + CREW[c].name; }
function drawHome() { icons(); drawCrew(); drawLobby(); }
const rockets = Array.from({ length: 7 }, (_, i) => ({ x: [0.1, 0.27, 0.45, 0.62, 0.78, 0.92, 0.35][i], y: [0.36, 0.2, 0.42, 0.24, 0.4, 0.2, 0.5][i], c: ['#fff4dc', '#ff5a8f', '#fff4dc', '#ffe27a', '#7de0d0', '#fff4dc', '#ffe27a'][i], o: i * 0.9, r: [0.17, 0.2, 0.13, 0.19, 0.16, 0.15, 0.1][i] }));
function paintHome(t) {
  const cv = $('sky'), w = cv.clientWidth, h = cv.clientHeight, d = 1 / 4; if (!w) return;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  ['#401848', '#701c50', '#a82848', '#d84038', '#f07038', '#f8a848'].forEach((f, i) => { c.fillStyle = f; c.fillRect(0, Math.floor(h * i * 0.13 / 4) * 4, w, h); });
  oval(c, w * 0.5, h * 0.74, Math.min(w, h) * 0.3, Math.min(w, h) * 0.3, '#ffdf8a');
  for (const r of rockets) {
    const p = calmMotion ? 0.6 : (((t * 10 | 0) / 10 + r.o) % 4.2) / 2.4; if (p > 1) continue; const R = r.r * Math.min(w, h * 1.5) * (1 - Math.pow(1 - Math.min(1, p * 1.3), 3)), X = r.x * w, Y = r.y * h; c.globalAlpha = p < 0.6 ? 1 : (1 - p) / 0.4; c.strokeStyle = c.fillStyle = r.c; c.lineCap = 'round';
    for (const [n, q, lw] of [[14, 1, 4], [10, 0.58, 3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r.o; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(X + Math.cos(a) * R * q * 0.55, Y + Math.sin(a) * R * q * 0.55 + p * p * 8); c.lineTo(X + Math.cos(a) * R * q, Y + Math.sin(a) * R * q + p * p * 14); c.stroke(); oval(c, X + Math.cos(a) * R * q * 1.13, Y + Math.sin(a) * R * q * 1.13 + p * p * 16, 3.4, 3.4, r.c); }
  }
  c.globalAlpha = 1;
  const hill = (y, a, f, ph) => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, y + Math.sin(x / w * 5 + ph) * a); c.lineTo(w, h); c.fillStyle = f; c.fill(); };
  hill(h * 0.68, h * 0.05, '#d1493a', 0.6);
  /* Zelte und Wimpel */
  for (const [x, q] of [[0.08, 0.9], [0.87, 1.1], [0.7, 0.6], [0.24, 0.55]]) { const X = x * w, Y = h * 0.76, z = Math.min(w, h) * 0.2 * q; poly(c, [[X - z * 0.8, Y], [X, Y - z * 0.95], [X + z * 0.8, Y]], '#8a2440'); poly(c, [[X - z * 0.3, Y], [X, Y - z * 0.95], [X + z * 0.3, Y]], '#fff4dc'); c.fillStyle = '#6d1a38'; c.fillRect(X - z * 0.7, Y - 1, z * 1.4, z * 0.8); poly(c, [[X, Y - z * 1.15], [X + z * 0.2, Y - z * 1.07], [X, Y - z]], '#ffd15a'); }
  hill(h * 0.8, h * 0.03, '#5d1c40', 2); hill(h * 0.9, h * 0.015, '#2a1030', 0);
  paintRing(t);
}
$('b-quick').onclick = () => { freshSetup(); show('setup'); };
$('b-setup').hidden = !FEAT.local;
/* Figuren der COM-Gegner: jede Figur gibt es nur einmal, bei Überschneidung wird getauscht */
const guests = () => Net.live && Net.host === 'me' ? Net.seats.map(s => s.c) : [], others = () => store.comc.filter(c => !guests().includes(c)).slice(0, store.coms.length);
/* Höchstens vier Figuren, und allein bleibt mindestens ein COM */
function fixComs() { const n = Net.humans(); store.coms.length = Math.min(store.coms.length, 4 - n); if (n === 1 && !store.coms.length) store.coms.push(2); }
function pickMe(c) { const j = store.comc.indexOf(c); if (j >= 0) store.comc[j] = store.char; store.char = c; }
function pickCom(i, c) { i = store.comc.indexOf(others()[i]); const j = store.comc.indexOf(c); if (j < 0 || i < 0) return; store.comc[j] = store.comc[i]; store.comc[i] = c; }
const four = () => Net.humans() + store.coms.length === 4, teamsOn = () => store.teams && four(), withTeams = l => l.map((s, i) => teamsOn() ? { ...s, team: i < 2 ? 0 : 1 } : s);
const startSolo = () => Net.live ? Net.startMatch() : startLocal(withTeams([{ c: store.char, kind: 'human', ctl: 'auto', name: 'Du' }, ...others().map((c, i) => ({ c, kind: 'bot', lvl: store.coms[i], name: CREW[c].name }))]), store.map, store.target, store.time, 'setup');
$('b-setup').onclick = () => { freshSetup(); store.who = store.who.map((w, i) => i === store.char ? 'me' : w); show('setup'); };
$('b-help').onclick = () => show('help');

/* ---- Einrichten ---- */
const CTL = [['auto', 'Automatisch'], ['wasd', 'WASD + Leertaste'], ['arrows', 'Pfeile + Enter'], ['touch1', 'Touch 1'], ['touch2', 'Touch 2'], ['pad1', 'Gamepad 1'], ['pad2', 'Gamepad 2']];
function resolveCtl() {
  const hum = [0, 1, 2, 3, 4].filter(i => store.who[i] === 'me'), out = {};
  if (hum.length === 1 && store.ctl[hum[0]] === 'auto') return { [hum[0]]: 'auto' };
  const pool = (touch ? ['touch1', 'touch2', 'pad1', 'pad2', 'wasd', 'arrows'] : ['wasd', 'arrows', 'pad1', 'pad2', 'touch1', 'touch2']).filter(c => !hum.some(i => store.ctl[i] === c));
  for (const i of hum) out[i] = store.ctl[i] === 'auto' ? pool.shift() : store.ctl[i];
  return out;
}
/* Spielstart in drei Phasen: Spieler, Regeln, Karte */
const STEPS = ['Spieler', 'Regeln', 'Map'];
function drawSetup() {
  fixComs();
  $('steps').replaceChildren(...STEPS.map((t, i) => { const b = el('button', { textContent: (i + 1) + ' ' + t, onclick: () => go(i) }); b.disabled = i > step; if (i === step) b.setAttribute('aria-current', 'step'); return b; }));
  $('s-title').textContent = ['Wer spielt mit?', 'Wie wird gespielt?', 'Wo wird gespielt?'][step];
  STEPS.forEach((_, i) => { $('step' + i).hidden = i !== step; }); $('b-next').hidden = step === 2; $('b-start').hidden = step !== 2; $('b-next').disabled = $('b-start').disabled = false; $('s-err').textContent = '';
  if (step === 0) { $('solo').hidden = FEAT.local; $('slots').hidden = $('ctlhint').hidden = !FEAT.local; FEAT.local ? drawPlayersLocal() : drawPlayers(); }
  if (step === 1) { drawRules(); drawGear(); } if (step === 2) drawMaps();
}
function go(i) { step = i; drawSetup(); $('setup').scrollTop = 0; }
$('b-next').onclick = () => { Snd.fx('tap'); go(step + 1); };
$('b-sback').onclick = () => { if (step) go(step - 1); else show('home'); };
function drawPlayers() {
  $('o-mine').textContent = CREW[store.char].name;
  $('o-char').replaceChildren(...CREW.map((c, i) => { const b = el('button', { onclick: () => { pickMe(i); save(); drawSetup(); } }, portrait(i, 72)); b.title = c.name; b.setAttribute('aria-label', c.name); press(b, store.char === i); b.disabled = guests().includes(i); return b; }));
  const hum = Net.humans(), alone = hum === 1; $('mates').hidden = alone; $('matel').replaceChildren(...(alone ? [] : Net.seats.map(s => el('span', { className: 'mate' }, portrait(s.c, 40), s.n))));
  seg($('o-count'), [0, 1, 2, 3].filter(n => n <= 4 - hum).map(n => [n, n ? String(n) : 'Keine']), store.coms.length, n => { while (store.coms.length < n) store.coms.push(store.coms[store.coms.length - 1] || 2); store.coms.length = n; save(); drawSetup(); });
  $('o-count').firstChild.disabled = alone; $('comhint').textContent = alone ? 'Allein brauchst du mindestens einen COM.' : store.coms.length ? '' : 'Ohne COM: Nur die Spieler aus der Lobby spielen mit.'; $('comhint').hidden = !$('comhint').textContent;
  $('o-com').replaceChildren(...others().map((c, i) => { const g = el('div', { className: 'seg' }); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Stärke von ' + CREW[c].name); seg(g, [[1, 'Leicht'], [2, 'Normal'], [3, 'Hart'], [0, 'Aus']], store.coms[i], v => { if (v) store.coms[i] = v; else { store.comc.splice(store.comc.indexOf(c), 1); store.comc.push(c); store.coms.splice(i, 1); } save(); drawSetup(); }); g.lastChild.disabled = alone && store.coms.length === 1; const pick = el('div', { className: 'pick' }); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Figur für COM ' + (i + 1 + hum));
    pick.append(...CREW.map((w, k) => { const b = el('button', { onclick: () => { Snd.fx('tap'); pickCom(i, k); save(); drawSetup(); } }, portrait(k, 34)); b.setAttribute('aria-label', w.name); b.title = w.name; press(b, k === c); b.disabled = k === store.char || guests().includes(k); return b; }));
    return el('div', { className: 'com' }, portrait(c, 48), el('b', { textContent: 'COM ' + (i + 1 + hum) + ': ' + CREW[c].name }), g, pick); }));
}
function drawRules() {
  const pickd = findMap(store.map), dry = !!(pickd && pickd.dry);
  const is4 = FEAT.local ? store.who.filter(w => w !== 'off').length === 4 : four(), yes = [[true, 'An'], [false, 'Aus']];
  const rules = [
    ['target', 'Rundensiege', 'So viele Runden brauchst du für den Sieg', [1, 2, 3, 4, 5].map(n => [n, String(n)])],
    ['time', 'Zeit pro Runde', '', [[60, '1:00'], [120, '2:00'], [180, '3:00']]],
    ['end', 'Endspurt', store.end ? 'Ist die Zeit um, fallen Blöcke von außen ins Feld' : 'Ist die Zeit um, endet die Runde unentschieden', yes],
    ['rev', 'Rache als Kästchen', ['Wer raus ist, schaut zu', 'Wer raus ist, läuft als Kästchen im Feld weiter und legt Bomben', 'Als Kästchen Bomben legen. Wer jemanden erwischt, kommt zurück'][store.rev], [[0, 'Aus'], [1, 'An'], [2, 'Mit Rückkehr']]],
    ['shuffle', 'Startplätze', store.shuffle ? 'Jede Runde andere Ecken' : 'Du startest oben links, dann geht es im Uhrzeigersinn weiter', [[false, 'Fest'], [true, 'Zufällig']]],
    ['extras', 'Extras in Wänden', dry ? 'Auf der Map „' + pickd.name + '“ kommt nur heraus, was dort festgelegt ist' : '', [[1, 'Wenig'], [2, 'Normal'], [3, 'Viel']]],
    ['curses', 'Schlechte Extras', 'Eine Bombe weniger, weniger Reichweite und langsamer', yes],
  ];
  if (is4) rules.push(['teams', 'Teams', 'Zwei gegen zwei. Eigene Bomben treffen auch Freunde', [[true, '2 gegen 2'], [false, 'Aus']]]);
  $('rules').replaceChildren(...rules.map(([k, t, d, list]) => { const g = el('div', { className: 'seg' }); g.id = 'r-' + k; g.setAttribute('role', 'group'); g.setAttribute('aria-label', t); seg(g, list, store[k], v => { store[k] = v; save(); drawRules(); }); return el('div', { className: 'rule' }, el('div', {}, el('h3', { textContent: t }), d ? el('p', { className: 'muted', textContent: d }) : ''), g); }));
  if (dry) [...$('r-extras').children].forEach(b => { b.disabled = true; press(b, false); });
}
/* Startausrüstung: gilt für alle gleich, auch für die COM. Eine eigene Map kann ihre eigene haben, die geht dann vor */
const gearOf = g => ({ bombs: g.bombs, range: g.range, spd: g.spd, kick: g.kick, pierce: g.kind === 'P', rubber: g.kind === 'G' });
const gearText = g => [g.bombs > 1 && g.bombs + ' Bomben', g.range > 1 && 'Reichweite ' + g.range, g.spd > 0 && 'Tempo ' + (g.spd + 1), g.kick && 'Kicken', g.kind && { P: 'Stachelbomben', G: 'Gummibomben' }[g.kind]].filter(Boolean).join(', ') || 'Normal';
function drawGear() {
  const m = findMap(store.map), own = m && m.gear; $('gsum').textContent = own ? 'von der Map: ' + gearText(own) : gearText(store.gear); $('gown').hidden = !own; $('gear').hidden = !!own;
  $('gown').textContent = own ? 'Die gewählte Map „' + m.name + '“ hat eine eigene Startausrüstung. Ändern kannst du sie dort unter „Bearbeiten“ über das Zahnrad.' : '';
  gearRows($('gear'), store.gear, () => { save(); drawGear(); });
}
/* aufgeklappt nach oben holen, sonst verdeckt der Weiter-Knopf die Regler */
$('gearbox').addEventListener('toggle', () => { if ($('gearbox').open) $('gearbox').scrollIntoView({ block: 'start' }); });
function gearRows(box, g, done) {
  const set = (k, v) => { g[k] = v; done(); }, row = (t, d, c) => el('div', { className: 'rule' }, el('div', {}, el('h3', { textContent: t }), d ? el('p', { className: 'muted', textContent: d }) : ''), c);
  /* Regler zum Ziehen, Plus und Minus für einzelne Schritte */
  const step = (k, t, lo, hi, add = 0) => {
    const v = g[k], num = el('b', { textContent: String(v + add) }), r = el('input', { type: 'range', min: lo + add, max: hi + add, step: 1, value: v + add }), b = (s, n, l) => { const q = btn(s, () => set(k, n)); q.disabled = n < lo || n > hi; q.setAttribute('aria-label', t + ' ' + l); q.dataset.k = k + s; return q; };
    r.setAttribute('aria-label', t); r.dataset.k = k; r.oninput = () => { g[k] = +r.value - add; num.textContent = r.value; }; r.onchange = () => set(k, +r.value - add);
    const w = el('div', { className: 'stepper' }, b('−', v - 1, 'weniger'), r, b('+', v + 1, 'mehr'), num); w.setAttribute('role', 'group'); w.setAttribute('aria-label', t); return w;
  };
  const pick = (t, list, k) => { const s = el('div', { className: 'seg' }); s.setAttribute('role', 'group'); s.setAttribute('aria-label', t); seg(s, list, g[k], v => set(k, v)); return s; }, act = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.k;
  box.replaceChildren(row('Bomben', 'So viele kannst du gleichzeitig legen', step('bombs', 'Bomben', 1, 15)), row('Reichweite', 'So viele Felder weit geht die Explosion', step('range', 'Reichweite', 1, 15)), row('Tempo', '1 ist normal, 20 ist sehr schnell', step('spd', 'Tempo', 0, 19, 1)), row('Bomben kicken', '', pick('Bomben kicken', [[true, 'An'], [false, 'Aus']], 'kick')), row('Bombenart', '', pick('Bombenart', [['', 'Normal'], ['P', 'Stachel'], ['G', 'Gummi']], 'kind')));
  if (act) { const q = box.querySelector('[data-k="' + act + '"]'); if (q) q.focus(); }
}
/* Karten seitlich durchblättern: wischen, Pfeile oder Pfeiltasten */
let mapIdx = 0; const mapList = () => [null, ...allMaps()];
/* Eigene Maps, die es nur in einer Größe gibt, sperren die anderen Größen */
const sizeNames = m => !m.only || m.only.length === 3 ? 'alle Größen' : (m.only.length === 1 ? 'nur ' : '') + [...m.only].map(z => SIZES[z][2]).join(' und ');
const sizeFor = m => { const o = m && m.only; return !o || o.includes(store.size) ? store.size : o.includes('n') ? 'n' : o[0]; };
function drawSizes() { const m = mapList()[mapIdx], only = m && m.only; seg($('o-size'), Object.entries(SIZES).map(([k, v]) => [k, v[2] + ' ' + v[0] + '×' + v[1]]), sizeFor(m), v => { store.size = v; save(); drawMaps(); }); [...$('o-size').children].forEach((b, i) => { b.disabled = !!only && !only.includes(Object.keys(SIZES)[i]); }); }
function drawMaps() {
  const L = mapList(); mapIdx = Math.max(0, L.findIndex(m => m && m.id === store.map));
  $('reel').replaceChildren(...L.map(m => el('div', { className: 'mcard' }, m ? thumb(fitMap(m, store.size)) : dice(), el('h3', { textContent: m ? m.name : 'Zufall' }), el('p', { className: 'muted', textContent: m ? m.hint || 'Eigene Map, ' + sizeNames(m) + (m.gear ? '. Start: ' + gearText(m.gear) : '') + (m.dry ? '. Keine zufälligen Extras' : '') : 'Jede Runde eine andere Map' }))));
  toMap(mapIdx, false);
}
function toMap(i, smooth = true) { const n = mapList().length; i = (i + n) % n; const c = $('reel').children[i]; if (c) $('reel').scrollTo({ left: c.offsetLeft - ($('reel').clientWidth - c.offsetWidth) / 2, behavior: smooth && !calmMotion ? 'smooth' : 'instant' }); markMap(i); }
function markMap(i) { mapIdx = i; const m = mapList()[i]; store.map = m ? m.id : 'zufall'; save(); [...$('reel').children].forEach((c, j) => c.classList.toggle('on', j === i)); $('mpos').textContent = (i + 1) + ' / ' + mapList().length; drawSizes(); }
let fromHome = false; const openMaps = home => () => { Snd.fx('tap'); fromHome = home; picking = false; show('maps'); };
$('ownmaps').hidden = $('b-hmaps').hidden = !FEAT.editor; $('b-own').onclick = openMaps(false); $('b-hmaps').onclick = openMaps(true);
let reelT = 0;
$('reel').addEventListener('scroll', () => { clearTimeout(reelT); reelT = setTimeout(() => { const r = $('reel'); if (!r.clientWidth) return; const mid = r.scrollLeft + r.clientWidth / 2; let b = 0, d = 1e9; [...r.children].forEach((c, i) => { const q = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (q < d) { d = q; b = i; } }); if (b !== mapIdx) markMap(b); }, 120); });
$('reel').addEventListener('click', e => { const c = e.target.closest('.mcard'); if (c) toMap([...$('reel').children].indexOf(c)); });
$('m-prev').onclick = () => toMap(mapIdx - 1); $('m-next').onclick = () => toMap(mapIdx + 1);
new ResizeObserver(() => { if (screen === 'setup' && step === 2) toMap(mapIdx, false); }).observe($('reel'));
function drawPlayersLocal() {
  const rc = resolveCtl(), label = Object.fromEntries(CTL);
  $('slots').replaceChildren(...CREW.slice(0, 5).map((c, i) => {
    const w = store.who[i], sel = el('select', { id: 'who' + i }); for (const [v, t] of [['me', 'Spieler'], ['b1', 'Computer leicht'], ['b2', 'Computer mittel'], ['b3', 'Computer stark'], ['off', 'Nicht dabei']]) sel.append(el('option', { value: v, textContent: t, selected: v === w }));
    sel.setAttribute('aria-label', c.name); sel.onchange = () => { store.who[i] = sel.value; store.ctl[i] = 'auto'; save(); drawSetup(); };
    const wrap = el('div', { className: 'sel' }, sel);
    if (w === 'me') { const k = el('select', { id: 'ctl' + i }); k.setAttribute('aria-label', 'Steuerung für ' + c.name); for (const [v, t] of CTL) k.append(el('option', { value: v, textContent: v === 'auto' && rc[i] !== 'auto' ? 'Auto: ' + label[rc[i]] : t, selected: v === store.ctl[i] })); k.onchange = () => { store.ctl[i] = k.value; save(); drawSetup(); }; wrap.append(k); }
    return el('div', { className: 'slot' + (w === 'off' ? ' none' : '') }, portrait(i, 58), el('b', { textContent: c.name }), wrap);
  }));
  const n = store.who.filter(w => w === 'me').length;
  $('ctlhint').textContent = n > 1 && touch ? 'Zu zweit am Handy: Im Hochformat sitzt ihr euch gegenüber, im Querformat nebeneinander.' : n > 1 ? 'Alle spielen an diesem Computer. Jeder braucht eigene Tasten oder ein Gamepad.' : 'Stell weitere Figuren auf „Spieler“, um zusammen an diesem Gerät zu spielen.';
  const act = store.who.filter(w => w !== 'off').length, dup = Object.values(rc), bad = dup.some((v, i) => dup.indexOf(v) !== i), over = dup.length > 1 && dup.includes('auto');
  $('s-err').textContent = act < 2 ? 'Mindestens zwei Figuren müssen mitspielen.' : bad || over ? 'Zwei Spieler haben dieselbe Steuerung.' : ''; $('b-start').disabled = $('b-next').disabled = act < 2 || bad;
}
$('b-start').onclick = () => {
  if (!FEAT.local) return startSolo();
  const rc = resolveCtl(), n = Object.keys(rc).length;
  const slots = CREW.slice(0, 5).map((c, i) => store.who[i] === 'off' ? null : store.who[i] === 'me' ? { c: i, kind: 'human', ctl: rc[i], name: n === 1 ? 'Du' : c.name } : { c: i, kind: 'bot', lvl: +store.who[i][1], name: c.name }).filter(Boolean);
  startLocal(slots, store.map, store.target, store.time, 'setup');
};

/* ---- Eingaben ---- */
const keys = [], taps = { wasd: 0, arrows: 0, touch1: 0, touch2: 0, pad1: 0, pad2: 0 }, sticks = { touch1: null, touch2: null };
const KD = { KeyW: ['wasd', 'u'], KeyS: ['wasd', 'd'], KeyA: ['wasd', 'l'], KeyD: ['wasd', 'r'], ArrowUp: ['arrows', 'u'], ArrowDown: ['arrows', 'd'], ArrowLeft: ['arrows', 'l'], ArrowRight: ['arrows', 'r'] };
const KB = { Space: 'wasd', Enter: 'arrows', Numpad0: 'arrows' };
addEventListener('keydown', e => {
  if (screen !== 'edit' || !(e.ctrlKey || e.metaKey) || e.altKey || e.target === $('ename') || !$('eset').hidden) return; const k = e.key.toLowerCase(), b = k === 'y' || (k === 'z' && e.shiftKey) ? 'b-redo' : k === 'z' ? 'b-undo' : ''; if (!b) return; e.preventDefault(); if (!drawing) $(b).click();
});
addEventListener('keydown', e => {
  if (screen !== 'game') { if (e.key === 'Escape' && screen !== 'home' && screen !== 'edit') { if (screen === 'setup') $('b-sback').onclick(); else show('home'); } if (screen === 'setup' && step === 2 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); toMap(mapIdx + (e.key === 'ArrowLeft' ? -1 : 1)); } return; }
  if (e.key === 'Escape' && !e.repeat) { togglePause(); return; }
  if ($('ovl').classList.contains('on')) return;
  if (KD[e.code]) { e.preventDefault(); if (!keys.includes(e.code)) keys.push(e.code); }
  if (KB[e.code]) { e.preventDefault(); if (!e.repeat) taps[KB[e.code]]++; }
});
addEventListener('keyup', e => { const i = keys.indexOf(e.code); if (i >= 0) keys.splice(i, 1); });
addEventListener('blur', () => { keys.length = 0; });
function keyDir(set) { for (let i = keys.length - 1; i >= 0; i--) { const k = KD[keys[i]]; if (!set || k[0] === set) return k[1]; } return null; }
const padWas = [false, false];
function padDir(n) {
  let g = null; try { g = [...navigator.getGamepads()].filter(Boolean)[n]; } catch (e) {} if (!g) return null;
  const dn = i => g.buttons[i] && g.buttons[i].pressed, b = dn(0) || dn(3); if (b && !padWas[n]) taps['pad' + (n + 1)]++; padWas[n] = b;
  for (const [i, d] of [[12, 'u'], [13, 'd'], [14, 'l'], [15, 'r']]) if (g.buttons[i] && g.buttons[i].pressed) return d;
  const [x, y] = g.axes; if (Math.hypot(x, y) < 0.4) return null; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : (y < 0 ? 'u' : 'd');
}
const tapSeen = {};
function readCtl(ctl, who) {
  let d, n;
  if (ctl === 'auto') { d = keyDir() || sticks.touch1 || padDir(0); n = taps.wasd + taps.arrows + taps.touch1 + taps.pad1; }
  else { d = ctl === 'wasd' || ctl === 'arrows' ? keyDir(ctl) : ctl === 'pad1' ? padDir(0) : ctl === 'pad2' ? padDir(1) : sticks[ctl]; n = taps[ctl]; }
  const o = tapSeen[who], b = !!o && n > o[0]; tapSeen[who] = [n]; return { d, b };
}
for (const [id, name] of [['p1', 'touch1'], ['p2', 'touch2']]) {
  const s = $(id).querySelector('.stick'), ring = s.querySelector('i'), knob = s.querySelector('u'), bomb = $(id).querySelector('.bomb'); let pid = null, ox = 0, oy = 0;
  const cv = el('canvas', { width: 180, height: 180 }); bombArt(cv.getContext('2d'), 88, 100, 160, 1, 2); bomb.append(cv);
  const flip = () => id === 'p2' && innerHeight > innerWidth ? -1 : 1;
  const place = (x, y, kx, ky) => { const r = s.getBoundingClientRect(), f = flip(), X = (x - r.left - r.width / 2) * f, Y = (y - r.top - r.height / 2) * f; ring.style.transform = `translate(${X}px,${Y}px)`; knob.style.transform = `translate(${X + kx * f}px,${Y + ky * f}px)`; };
  s.addEventListener('pointerdown', e => { if (pid !== null) return; pid = e.pointerId; try { s.setPointerCapture(pid); } catch (q) {} ox = e.clientX; oy = e.clientY; place(ox, oy, 0, 0); e.preventDefault(); });
  s.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), max = 42;
    if (l > max) { ox += dx * (1 - max / l); oy += dy * (1 - max / l); dx *= max / l; dy *= max / l; }
    place(ox, oy, dx, dy); const f = flip(), ax = Math.abs(dx), ay = Math.abs(dy), cur = sticks[name], horiz = cur === 'l' || cur === 'r';
    if (l < 11) sticks[name] = null; else sticks[name] = (cur ? (horiz ? ax * 1.25 > ay : ax > ay * 1.25) : ax > ay) ? (dx * f < 0 ? 'l' : 'r') : (dy * f < 0 ? 'u' : 'd');
  });
  const end = e => { if (e.pointerId !== pid) return; pid = null; sticks[name] = null; ring.style.transform = knob.style.transform = ''; };
  s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); s.addEventListener('lostpointercapture', end);
  bomb.addEventListener('pointerdown', e => { e.preventDefault(); taps[name]++; bomb.classList.add('dn'); });
  for (const q of ['pointerup', 'pointercancel', 'pointerleave']) bomb.addEventListener(q, () => bomb.classList.remove('dn'));
}

/* ---- Spielablauf ---- */
class Match {
  constructor(slots, mapId, target, time) { Object.assign(this, { slots, mapId, target, time, wins: slots.map(() => 0), round: 0 }); this.next(); }
  next() { this.round++; const map = typeof this.mapId === 'object' ? this.mapId : pickMap(this.mapId); this.G = newRound(fitMap(map, store.size), this.slots, { time: this.time, rev: store.rev, end: store.end, shuffle: store.shuffle, extras: store.extras, curses: store.curses, gear: gearOf(map.gear || store.gear) }); this.hold = {}; this.phase = 'count'; this.pt = 3; this.winner = -1; }
  update(dt, inputs) {
    const G = this.G;
    if (this.phase === 'count') { const a = Math.ceil(this.pt); this.pt -= dt; if (this.pt <= 0) { this.phase = 'play'; fire(G, 'go', 6, 5); } else if (Math.ceil(this.pt) !== a) fire(G, 'count', 6, 5); }
    else if (this.phase === 'play') { /* in kleinen Schritten, damit auch bei hohem Tempo und wenigen Bildern niemand etwas überspringt */ const n = Math.max(1, Math.ceil(dt * 60 - 0.3)); for (let k = 0; k < n; k++) tick(G, dt / n, k ? inputs.map(i => i && { ...i, b: 0 }) : inputs); if (G.over > 0.7) { const w = G.draw ? null : G.players.find(p => p.alive); this.winner = w ? w.i : -1; if (w) G.players.forEach(p => { if (p.team === w.team) this.wins[p.i]++; }); this.phase = 'over'; this.pt = 2.8; if (w) fire(G, 'win', w.x, w.y); } }
    else if (this.phase === 'over') { this.pt -= dt; for (const i in G.flames) if ((G.flames[i].t -= dt) <= 0) delete G.flames[i]; for (const p of G.players) { p.mv = false; p.inv = 0; if (!p.alive) p.dead += dt; else p.dir = 'd'; } if (this.pt <= 0) { if (this.winner >= 0 && this.wins[this.winner] >= this.target) this.phase = 'final'; else this.next(); } }
  }
}
let M = null, view = null, mode = 'local', backTo = 'home', paused = false, acc = 0, sparks = new Sparks(), evSeen = 0, evRound = 0, ovKey = '', meT = 0, meIdx = -1, again = null;
function layoutPads() {
  const h = mode === 'local' && M ? M.slots.filter(s => s.kind === 'human').map(s => s.ctl) : ['auto'], two = h.includes('touch2');
  $('game').classList.toggle('t2', two); $('game').classList.toggle('t1', !two && (h.includes('touch1') || (h.includes('auto') && touch))); $('game').classList.toggle('lefty', store.left);
}
function enterGame() {
  paused = false; acc = 0; sparks = new Sparks(); evSeen = 0; evRound = 0; ovKey = ''; keys.length = 0; meT = 3.4; for (const k in tapSeen) delete tapSeen[k]; $('ovl').classList.remove('on'); chipKey = ''; ownKey = '-';
  layoutPads(); show('game'); sizeCanvas();
}
function startLocal(slots, mapId, target, time, back) {
  again = () => startLocal(slots, mapId, target, time, back); mode = 'local'; backTo = back; M = view = new Match(slots, mapId, target, time);
  const hum = slots.map((s, i) => s.kind === 'human' ? i : -1).filter(i => i >= 0); meIdx = hum.length === 1 ? hum[0] : -1; enterGame();
}
function leaveGame() { const b = backTo; M = view = null; if (mode !== 'local') { Net.leaveMatch(); return; } show(b); }
function overlay(...kids) { $('ovl').replaceChildren(el('div', { className: 'card' }, ...kids)); $('ovl').classList.add('on'); const b = $('ovl').querySelector('button'); if (b) setTimeout(() => { if (b.isConnected) b.focus({ preventScroll: true }); }, paused ? 0 : 900); /* damit hektisches Tippen nichts auslöst */ }
const btn = (t, f, c = '') => el('button', { textContent: t, className: c, onclick: () => { Snd.fx('tap'); f(); } });
function togglePause() {
  if (!view || view.phase === 'final') return;
  if (paused) { paused = false; $('ovl').classList.remove('on'); ovKey = ''; return; }
  paused = true; keys.length = 0;
  const online = mode !== 'local';
  overlay(el('h2', { textContent: online ? 'Runde läuft weiter' : 'Pause' }), el('div', { className: 'row' }, btn('Weiter', togglePause, 'go'), online ? '' : btn('Neu starten', () => again()), btn(mode === 'host' ? 'Zurück zur Lobby' : online ? 'Lobby verlassen' : 'Beenden', () => { paused = false; leaveGame(); })),
    el('div', { className: 'row' }, btn(store.snd ? 'Geräusche aus' : 'Geräusche an', () => { $('b-snd').onclick(); paused = false; togglePause(); }), btn(store.mus ? 'Musik aus' : 'Musik an', () => { $('b-mus').onclick(); paused = false; togglePause(); })));
}
$('b-pause').onclick = togglePause;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'game' && mode === 'local' && view && view.phase !== 'final' && !paused) togglePause(); });
function scoreRow() { return el('div', { className: 'score' }, ...view.slots.map((s, i) => el('span', {}, portrait(s.c, 38), el('span', { textContent: view.wins[i] + ' / ' + view.target })))); }
const mates = i => { const t = view.slots[i] && view.slots[i].team; return t === undefined ? null : view.slots.map((s, j) => s.team === t ? j : -1).filter(j => j >= 0); };
function phaseOverlay() {
  const k = view.phase + view.round; if (k === ovKey || paused) return; ovKey = k;
  if (view.phase === 'over') { const w = view.slots[view.winner]; const T = w && mates(view.winner); overlay(...(w ? [T ? el('div', { className: 'row' }, ...T.map(i => portrait(view.slots[i].c, 110))) : portrait(w.c, 150), el('h2', { textContent: T ? (T.includes(meIdx) ? 'Runde für dein Team!' : 'Das andere Team holt die Runde') : view.winner === meIdx ? 'Runde für dich!' : w.name + ' holt die Runde' })] : [el('h2', { textContent: view.G.draw ? 'Zeit abgelaufen' : 'Alle in die Luft geflogen' }), el('p', { textContent: 'Unentschieden, niemand bekommt den Punkt.' })]), scoreRow()); }
  else if (view.phase === 'final') {
    const w = view.slots[view.winner] || view.slots[0], T = mates(view.winner), me = view.winner === meIdx; const cv = T ? el('div', { className: 'row' }, ...T.map(i => portrait(view.slots[i].c, 110))) : portrait(w.c, 150);
    const acts = mode === 'local' ? [btn('Noch mal', () => again(), 'go'), btn(backTo === 'edit' ? 'Zum Editor' : 'Zurück', leaveGame)] : mode === 'host' ? [btn('Noch mal', () => Net.startMatch(), 'go'), btn('Zurück zur Lobby', leaveGame)] : [btn('Lobby verlassen', leaveGame)];
    overlay(cv, el('h2', { textContent: T ? (T.includes(meIdx) ? 'Dein Team hat gewonnen!' : 'Das andere Team gewinnt!') : me ? 'Du hast gewonnen!' : w.name + ' gewinnt!' }), scoreRow(), mode === 'guest' ? el('p', { className: 'muted', textContent: 'Der Besitzer der Lobby startet das nächste Spiel.' }) : '', el('div', { className: 'row' }, ...acts));
  } else $('ovl').classList.remove('on');
}
let chipKey = '', ownKey = '-';
function drawHud() {
  const me = view.G.players[meIdx];
  const own = me && me.alive ? ['B' + me.bombs, 'F' + me.range, me.spd < 0 ? 's' + -me.spd : 'S' + (me.spd + 1), ...'KPG'.split('').filter(k => me[ABIL[k]])] : [], ok = own.join(); if (ok !== ownKey) { ownKey = ok; $('own').replaceChildren(...own.map(o => el('span', { title: ITEMS[o[0]] }, iconOf(q => itemArt(q, o[0], 24, 24, 48), 48), o.slice(1)))); }
  const G = view.G, k = JSON.stringify([view.slots.map(s => s.c), view.wins, G.players.map(p => p.alive), meIdx]);
  if (k !== chipKey) { chipKey = k; $('chips').replaceChildren(...view.slots.map((s, i) => el('div', { className: 'chip' + (G.players[i].alive ? '' : ' dead') + (i === meIdx ? ' me' : '') + (s.team === undefined ? '' : ' team' + s.team), title: s.name }, portrait(s.c, 32), el('span', { textContent: view.wins[i] })))); }
  const t = Math.ceil(G.time), s = G.time <= 0 ? 'Endspurt' : (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); if ($('clock').textContent !== s) { $('clock').textContent = s; $('clock').classList.toggle('hurry', t <= 15); }
  Snd.fast = G.time < 15 && view.phase === 'play';
}
const cv = $('cv'), cx = cv.getContext('2d'); let sized4 = ''; let S = 30, OX = 0, OY = 0, DPR = 1;
function sizeCanvas() { const r = $('cvw').getBoundingClientRect(); if (!r.width) return; sized4 = W + 'x' + H; DPR = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR); S = Math.max(12, Math.floor(Math.min(cv.width / (W + 1.7), cv.height / (H + 2.4)))); { const q = Math.floor(S / 16) * 16; if (q > S * 0.92) S = q; } OX = Math.round((cv.width - S * W) / 2); OY = Math.round((cv.height - S * (H - 0.4)) / 2); }
const roGame = new ResizeObserver(sizeCanvas); roGame.observe($('cvw'));

function render(t, dt) {
  if (sized4 !== W + 'x' + H) sizeCanvas();
  const G = view.G, T = THEMES[G.theme] || THEMES.wiese;
  if (evRound !== view.round) { evRound = view.round; evSeen = 0; sparks = new Sparks(); }
  for (const e of G.ev) if (e[0] > evSeen) { evSeen = e[0]; sparks.event(e, G); Snd.fx(e[1]); }
  sparks.step(dt); meT = Math.max(0, meT - dt);
  if ($('game').dataset.th !== G.theme) { $('game').dataset.th = G.theme; $('game').style.background = T.bg; }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = T.bg; cx.fillRect(0, 0, cv.width, cv.height);
  const sh = calmMotion ? 0 : sparks.shake * S * 0.07; cx.translate(OX + (Math.random() - 0.5) * sh * 2, OY + (Math.random() - 0.5) * sh * 2);
  drawFrame(cx, G.theme, S); drawBoard(cx, G, S, t, { me: meIdx, meT: view.phase === 'count' ? 1 : meT - 3 }); sparks.draw(cx, S);
  if (view.phase === 'count' || (view.phase === 'play' && view.goT > 0)) {
    const n = view.phase === 'count' ? String(Math.ceil(view.pt)) : 'Los!', q = view.phase === 'count' ? view.pt % 1 : view.goT; cx.save(); cx.translate(W * S / 2, H * S / 2); const z = q > 0.8 ? 1.25 : 1; cx.scale(z, z); cx.font = `400 ${S * 4.5}px "VT323", monospace`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'miter'; cx.lineWidth = S * 0.35; cx.strokeStyle = '#2a1030'; cx.strokeText(n, 0, 0); cx.fillStyle = '#ffd15a'; cx.fillText(n, 0, 0); cx.restore();
  }
}
let last = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (ms - last) / 1000 || 0), t = ms / 1000; last = ms;
  if (screen === 'home') paintHome(t);
  if (screen !== 'game' || !view) return;
  const wasCount = view.phase === 'count';
  if (mode === 'guest') Net.guestFrame(dt);
  else if (!paused || mode === 'host') {
    const quiet = !M.G.rev && mode === 'local' && view.phase === 'play' && M.slots.some(s => s.kind === 'human') && !M.slots.some((s, i) => s.kind === 'human' && M.G.players[i].alive);
    acc += dt * (quiet ? 3 : 1);
    const inp = M.slots.map((s, i) => s.kind !== 'human' ? null : s.peer ? Net.inputOf(s.peer) : paused ? { d: null } : readCtl(s.ctl, i));
    /* Ein Tipper wartet, bis der nächste Rechenschritt ihn verarbeitet hat (wichtig bei 120-Hz-Displays) */
    inp.forEach((q, i) => { if (!q) return; const o = M.hold[i]; if (o) { q.b = q.b || o.b; } M.hold[i] = q; });
    while (acc >= 1 / 60) { acc -= 1 / 60; M.update(1 / 60, inp); for (const q of inp) if (q) q.b = false; }
    if (mode === 'host') Net.hostFrame(ms);
  }
  if (!view) return;
  if (wasCount && view.phase === 'play') view.goT = 0.7; if (view.goT > 0) view.goT -= dt;
  render(t, dt); drawHud(); phaseOverlay();
}

/* ---- Hilfe ---- */
function iconOf(f, z = 100) { const c = el('canvas', { width: z, height: z, className: 'px' }), q = c.getContext('2d'); f(q); return c; }
function drawHelp() {
  $('h-online').hidden = !FEAT.online;
  const li = (c, a, b) => el('div', { className: 'it' }, c, el('div', {}, el('b', { textContent: a }), el('div', { className: 'muted', textContent: b })));
  const txt = { B: 'Eine Bombe mehr gleichzeitig', F: 'Die Explosion reicht genau ein Feld weiter', S: 'Du läufst schneller', K: 'Lauf gegen eine Bombe, dann rutscht sie weg', P: 'Das Feuer sprengt alle Wände auf seinem Weg, so weit deine Reichweite geht. Nur feste Wände halten es auf. Ersetzt Gummibomben', G: 'Kickst du sie, prallt sie überall ab. Zum Wegschieben brauchst du „Bomben kicken“. Ersetzt Stachelbomben', b: 'Schlecht: Du kannst eine Bombe weniger legen, aber immer mindestens eine', f: 'Schlecht: Die Explosion reicht ein Feld weniger weit, aber immer mindestens eins', s: 'Schlecht: Du läufst langsamer, auch schon am Anfang. Stehen bleibst du nie' };
  $('hitems').replaceChildren(...Object.keys(ITEMS).map(k => li(iconOf(q => itemArt(q, k, 50, 52, 118)), ITEMS[k], txt[k])));
  const used = MAPS.map(m => m.rows.join('')).join(''), on = ch => FEAT.editor || used.includes(ch);
  $('htiles').replaceChildren(...[on('T') && li(tileIcon('T'), 'Tunnel', 'Darin sieht dich keiner, auch deine Bomben nicht. Feuer kommt trotzdem durch'), on('(') && li(iconOf(q => sawArt(q, '(', 50, 50, 32, -1)), 'Katapult', 'Leg eine Bombe auf eine Seite, lauf um die Mitte herum und tritt auf die andere, dann fliegt sie weg. Das geht auch mit Figuren'), on('R') && li(tileIcon('R'), 'Pfeil', 'Lenkt gekickte Bomben in seine Richtung'), on('j') && li(tileIcon('j'), 'Trampolin', 'Du springst in Laufrichtung über das nächste Feld'), on('s') && li(tileIcon('s'), 'Schalter', 'Tritt darauf, dann wechseln alle gelben Türen'), on('e') && li(tileIcon('e'), 'Schaltertür', 'Zu hält sie auch Feuer auf'), on('c') && li(tileIcon('c'), 'Bröckelboden', 'Bricht hinter dir weg und wächst nach acht Sekunden nach'), on('t') && li(iconOf(q => { trapArt(q, 1, 50, 50, 88, 0); }), 'Klappe', 'Immer zwei in derselben Farbe gehören zusammen. Bleibst du kurz darauf stehen, fällst du hinein und kommst bei der anderen heraus. Leg eine Bombe darauf und lauf schnell weg, dann fällt nur die Bombe durch'), on('r') && li(tileIcon('r'), 'Gleis', 'Blinkt es rot, kommt gleich ein Zug'), on('g') && li(tileIcon('G'), 'Tor', 'Geht alle fünf Sekunden auf und zu'), on('X') && li(tileIcon('X'), 'Stahlkiste', 'Braucht zwei Treffer'), on('h') && li(tileIcon('h'), 'Loch', 'Kein Durchgang, aber Feuer kommt hinüber'), on('m') && li(tileIcon('m'), 'Schlamm', 'Macht dich langsam'), on('i') && li(tileIcon('i'), 'Eis', 'Lässt du los, rutschst du weiter'), on('>') && li(tileIcon('>'), 'Förderband', 'Schiebt Figuren und Kugeln'), on('o') && li(tileIcon('o'), 'Portal', 'Bringt dich zum gegenüberliegenden Portal'), on('k') && li(tileIcon('k'), 'Pulverfass', 'Explodiert, wenn es getroffen wird')].filter(Boolean));
  $('b-left').textContent = store.left ? 'Knöpfe links, Steuerung rechts' : 'Steuerung links, Knöpfe rechts';
}
$('b-left').onclick = () => { store.left = !store.left; save(); drawHelp(); };
function tileIcon(ch, th = 'fabrik') {
  return iconOf(q => { const s = 88; q.translate(6, 8); floorTile(q, th, 0, 0, s, ch); const m = s / 2;
    if (BELT[ch]) beltArt(q, ch, m, m, s, 0.1); if (ch === 'o') portalArt(q, m, m, s, 0); if ('(=)n|u'.includes(ch)) { sawArt(q, '(=)'.includes(ch) ? '(' : 'n', m, m, s / 3, 0); const k = '(=)n|u'.indexOf(ch) % 3 - 1, v = 'n|u'.includes(ch); q.strokeStyle = '#d6332a'; q.lineWidth = 6; q.strokeRect(m - s / 6 + (v ? 0 : k * s / 3), m - s / 6 + (v ? k * s / 3 : 0), s / 3, s / 3); } if (ch === 'e') blit(q, doorTile(), m, m, s); if (ch === 't') trapArt(q, 0, m, m, s, 0); if (ch === 'T') blit(q, roofTile(th, 'd', 'lr'), m, m, s); if (ch === 'G') blit(q, gateTile(), m, m, s); if ('#xkX'.includes(ch)) { q.translate(m, m); block(q, th, ch, s); }
    if (ch === '?') { q.globalAlpha = 0.6; q.translate(m, m + 4); block(q, th, 'x', s * 0.9); q.globalAlpha = 1; q.fillStyle = '#fff'; q.strokeStyle = '#2a1030'; q.lineWidth = 10; q.font = '800 62px Pixelify Sans,monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.strokeText('?', 0, 0); q.fillText('?', 0, 0); }
    if (ch >= '1' && ch <= '4') spawnMark(q, ch, m, m, s); });
}
function spawnMark(c, n, x, y, s) { c.fillStyle = '#d6332a'; c.fillRect(x - s * 0.42, y - s * 0.42, s * 0.84, s * 0.84); oval(c, x, y, s * 0.28, s * 0.28, '#fff4dc'); c.fillStyle = '#2a1030'; c.font = `400 ${s * 0.62}px VT323,monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + s * 0.02); }

/* ---- Map-Editor ---- */
const PAL = [['#', 'Feste Wand'], ['x', 'Wand'], ['.', 'Wegmachen'], ['>', 'Band rechts'], ['<', 'Band links'], ['^', 'Band hoch'], ['v', 'Band runter'], ['t', 'Klappe'], ['T', 'Tunnel'], ['(', 'Katapult quer'], ['n', 'Katapult hoch'], ['1', 'Start 1'], ['2', 'Start 2'], ['3', 'Start 3'], ['4', 'Start 4']];
const TIPS = { '#': 'Hält jede Explosion auf.', x: 'Lässt sich wegsprengen.', t: 'Immer zwei gehören zusammen.', T: 'Mindestens zwei Felder lang, hinein geht es an den Enden.', '(': 'Drei Felder breit. Tipp auf die Mitte.', n: 'Drei Felder hoch. Tipp auf die Mitte.' };
const blank = z => { const [w, h] = SIZES[z], s = { ['0,0']: 1, [w - 1 + ',0']: 2, [w - 1 + ',' + (h - 1)]: 3, ['0,' + (h - 1)]: 4 }; return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => s[x + ',' + y] || (x % 2 && y % 2 ? '#' : '.')).join('')); };
const ROWS = { k: 'small', n: 'rows', g: 'large' }, rowsOf = (m, z) => m.only && !m.only.includes(z) ? null : m.only && m.only.length === 1 ? m.rows : m[ROWS[z]], inRows = (s, z) => { const w = SIZES[z][0]; return Array.from({ length: SIZES[z][1] }, (_, y) => s.slice(y * w, y * w + w)); };
/* E.on: Größen, für die es die Map gibt. E.v: je Größe eine Fassung. auto = noch nicht selbst bebaut, sie folgt der zuletzt bebauten Größe (E.base) */
let E = null, picking = false, mir = 0;
const isOn = z => E.on.includes(z), ons = () => [...'kng'].filter(isOn);
function openEditor(m) {
  const on = m.only || 'kng', hand = on.length === 1 ? on : m.hand || '', v = {}; for (const z in SIZES) { const r = rowsOf(m, z); v[z] = { s: r ? r.join('') : '', auto: !hand.includes(z), undo: [], redo: [] }; }
  const base = [...'nkg'].find(z => on.includes(z) && hand.includes(z)) || '';
  E = { id: m.id || 'm' + Date.now().toString(36) + (Math.random() * 1e6 | 0).toString(36), name: m.name, theme: m.theme, on, v, base, gear: m.gear ? { ...m.gear } : null, dry: !!m.dry, tab: on.includes('n') ? 'n' : base || on[0], tool: 'x', dirty: !m.id };
  mir = 0; $('eset').hidden = true; $('ename').value = E.name; drawPal(); setTool('x'); emsg(''); setSize(...SIZES[E.tab]); show('edit');
}
/* Neue Map: gilt zuerst nur für „Normal“, die anderen Größen kommen über das Zahnrad dazu */
const bare = () => blank('n').map(r => r.replace(/#/g, '.'));
function newMap(rows) { let n = 1; while (store.maps.some(q => q.name === 'Meine Map ' + n)) n++; openEditor({ name: 'Meine Map ' + n, theme: 'std', only: 'n', rows }); }
/* Automatische Fassung bei Bedarf nachziehen. false: es gibt keine spielbare */
function follow(z) { const q = E.v[z]; if (!q.auto || !E.base || E.base === z) return !!q.s; const r = adaptMap(inRows(E.v[E.base].s, E.base), z); q.undo = []; q.redo = []; if (r) q.s = r.join(''); else q.s = ''; return !!r; }
/* Beim automatischen Verkleinern kann eine Wand mit festgelegtem Extra wegfallen. Das wird immer gesagt */
const lostIn = z => { if (!E.base || z === E.base || !E.v[z].auto) return 0; const b = E.v[E.base].s, r = wiCount(b) && adaptMap(inRows(b, E.base), z); return r ? Math.max(0, wiCount(b) - wiCount(r.join(''))) : 0; };
const lostText = z => { const n = lostIn(z); return n === 1 ? 'Ein Extra passt hier nicht hinein' : n + ' Extras passen hier nicht hinein'; };
let lostArm = '';
function toTab(z) {
  const b = E.base, e = z !== E.tab && b && b !== z && E.v[z].auto && checkMap({ rows: inRows(E.v[b].s, b) }); if (e) { if (b !== E.tab) { E.tab = b; setSize(...SIZES[b]); drawEditor(); } return emsg(SIZES[b][2] + ': ' + e + ' Danach passen sich die anderen Größen an.', true); }
  E.tab = z; if (!follow(z)) { E.v[z].s = blank(z).join(''); emsg('Diese Größe ließ sich nicht automatisch anpassen. Bau sie hier selbst.', true); } else emsg(E.v[z].auto && E.base && E.base !== z ? 'Automatisch angepasst. ' + (lostIn(z) ? lostText(z) + '. Setz es selbst, dann gilt deine Fassung.' : 'Änderst du hier etwas, gilt deine Fassung.') : '', E.v[z].auto && lostIn(z)); setSize(...SIZES[z]); drawEditor(); }
/* Einstellungen im Editor: Größen dazunehmen oder weglassen, spiegeln */
function sizeOn(z, yes) {
  if (yes === isOn(z)) return; if (!E.base) { E.base = E.tab; E.v[E.tab].auto = false; }
  if (yes) E.on = [...'kng'].filter(q => q === z || isOn(q)).join('');
  else {
    const rest = ons().filter(q => q !== z); if (!rest.length) return;
    if (E.base === z) { let b = rest.find(q => !E.v[q].auto); if (!b) { b = rest[0]; if (!follow(b)) E.v[b].s = blank(b).join(''); E.v[b].auto = false; } E.base = b; }
    E.on = rest.join(''); if (E.tab === z) toTab(E.base);
  }
  E.dirty = true; emsg(''); drawForBar();
}
const canAuto = z => isOn(z) && !E.v[z].auto && ons().some(q => q !== z && !E.v[q].auto);
function drawForBar() {
  /* Größen direkt über den Bausteinen: was es noch nicht gibt, steht mit Plus da */
  const ic = (p, t, f) => { const b = el('button', { className: 'ic', title: t, onclick: () => { Snd.fx('tap'); f(); } }); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + p + '"/></svg>'; b.setAttribute('aria-label', t); return b; }, z0 = E.tab, nm = SIZES[z0][2];
  $('etabs').replaceChildren(...Object.entries(SIZES).map(([z, s]) => { const on = isOn(z), b = el('button', { textContent: (on ? '' : '+ ') + s[2], onclick: () => { Snd.fx('tap'); if (!on) sizeOn(z, true); if (z !== E.tab) toTab(z); } }); b.title = on ? s[2] + ' bauen' : s[2] + ' dazunehmen'; b.classList.toggle('add', !on); press(b, on && z === E.tab); return b; }),
    ...(canAuto(z0) ? [ic('M20 5v5h-5M19 10a7.5 7.5 0 10 1 5', nm + ' neu an die andere Größe anpassen', () => { E.v[z0].auto = true; if (E.base === z0) E.base = ons().find(q => q !== z0 && !E.v[q].auto); E.dirty = true; toTab(z0); })] : []),
    ...(E.on.length > 1 ? [ic('M6 6l12 12M18 6L6 18', nm + ' weglassen', () => { sizeOn(z0, false); emsg(nm + ' ist weg. Mit dem Plus kommt sie zurück.'); })] : []));
  seg($('egearon'), [[false, 'Wie in Schritt 2'], [true, 'Eigene']], !!E.gear, v => { E.gear = v ? E.gear || fixGear({}) : null; E.dirty = true; drawForBar(); }); $('egear').hidden = !E.gear; if (E.gear) gearRows($('egear'), E.gear, () => { E.dirty = true; drawForBar(); });
  seg($('edry'), [[false, 'Zufällig'], [true, 'Keine']], E.dry, v => { E.dry = v; E.dirty = true; drawForBar(); });
  seg($('emir'), [[0, 'Aus'], [1, 'Links und rechts'], [2, 'Vierfach']], mir, v => { mir = v; drawForBar(); });
}
$('b-eset').onclick = () => { Snd.fx('tap'); drawForBar(); $('eset').hidden = false; }; $('b-esetok').onclick = () => { $('eset').hidden = true; };
$('eset').addEventListener('click', e => { if (e.target === $('eset')) $('eset').hidden = true; });
/* Mülltonne: solange sie gewählt ist, nimmt jeder Tipp etwas weg */
/* Alle Extras stehen immer offen da, jedes ist ein eigener Baustein */
const XKEYS = Object.keys(WI);
function setTool(ch) { E.tool = ch; $('ecw').classList.toggle('del', ch === '.'); [...$('pal').children].forEach((b, i) => press(b, PAL[i][0] === ch)); [...$('ipal').querySelectorAll('button')].forEach((b, i) => press(b, XKEYS[i] === ch)); drawPalTip(); }
function drawPalTip() { if (E.tool === '.') { $('etip').textContent = 'Wegmachen: Tipp auf das, was weg soll. Bei einer Wand mit Extra geht zuerst das Extra weg.'; return; }
  if (WI[E.tool]) { $('etip').textContent = ITEMS[WI[E.tool]] + ': Tipp auf eine Wand, dann steckt es darin. Auf freiem Boden liegt es offen da.'; return; }
  const p = PAL.find(q => q[0] === E.tool); $('etip').textContent = p[1] + ': ' + (TIPS[E.tool] || (E.tool >= '1' && E.tool <= '4' ? 'Hier startet Spieler ' + E.tool + '. Gibt es genau einmal.' : 'Schiebt Figuren und Bomben weiter.')); }
const binIcon = () => iconOf(q => { const R = (c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); }; R('#181020', 38, 8, 24, 14); R('#c8c8d8', 44, 14, 12, 8); R('#181020', 14, 18, 72, 16); R('#e8e8f4', 20, 24, 60, 6); R('#181020', 20, 34, 60, 58); R('#9090a8', 26, 34, 48, 52); R('#c8c8d8', 26, 34, 10, 52); for (const x of [40, 52, 64]) R('#484860', x, 42, 5, 36); });
function drawPal() { $('pal').replaceChildren(...PAL.map(([ch, n]) => { const b = el('button', { onclick: () => setTool(ch) }, ch === '.' ? binIcon() : tileIcon(ch === '(' ? '=' : ch === 'n' ? '|' : ch, E.theme), el('span', { textContent: n })); b.setAttribute('aria-label', n); b.title = n; b.classList.toggle('bin', ch === '.'); press(b, E.tool === ch); return b; }));
  $('ipal').replaceChildren(el('p', { textContent: 'Extras: in eine Wand oder auf den Boden' }), ...XKEYS.map(k => { const n = ITEMS[WI[k]], b = el('button', { onclick: () => { Snd.fx('tap'); setTool(k); } }, iconOf(q => itemArt(q, WI[k], 50, 52, 118)), el('span', { textContent: n.replace(/(bomben|weite)$/, '\u00ad$1') })); b.title = n; b.setAttribute('aria-label', n); press(b, k === E.tool); return b; })); }
const ec = $('ec'); let es = 20, eox = 0, eoy = 0;
function sizeEditor() { const r = $('ecw').getBoundingClientRect(); if (!r.width) return; const d = Math.min(2, devicePixelRatio || 1); ec.width = Math.round(r.width * d); ec.height = Math.round(r.height * d); es = Math.max(8, Math.floor(Math.min(ec.width / (W + 0.7), ec.height / (H + 1.2)))); eox = (ec.width - es * W) / 2 | 0; eoy = (ec.height - es * H) / 2 | 0; }
const roEd = new ResizeObserver(() => { if (screen === 'edit') { sizeEditor(); paintEditor(); } }); roEd.observe($('ecw'));
function drawEditor() { drawForBar(); drawPal(); sizeEditor(); paintEditor(); }
function paintEditor() {
  if (!E) return; const q = E.v[E.tab], c = ec.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ec.width, ec.height); c.translate(eox, eoy); drawFrame(c, E.theme, es);
  const g = [...q.s].map(ch => (ch >= '1' && ch <= '4') || ch === '?' ? '.' : WI[ch] ? 'x' : FI[ch] ? '.' : ch), lying = {}; [...q.s].forEach((ch, i) => { if (FI[ch]) lying[i] = FI[ch]; }); drawBoard(c, { grid: g, theme: E.theme, items: lying, flames: {}, bombs: [], players: [], sd: -1 }, es, 0.1);
  [...q.s].forEach((ch, i) => { const x = (i % W + 0.5) * es, y = ((i / W | 0) + 0.5) * es; if (WI[ch]) itemArt(c, WI[ch], x, y, es * 0.86); if (ch === '?') { const im = blockSprite(E.theme, 'x', es); c.globalAlpha = 0.6; c.drawImage(im, x - im.width / 2, y - im.width / 2); c.globalAlpha = 1; c.fillStyle = '#fff'; c.strokeStyle = '#2a1030'; c.lineWidth = es * 0.12; c.font = `400 ${es * 0.8}px VT323,monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('?', x, y); c.fillText('?', x, y); } if (ch >= '1' && ch <= '4') spawnMark(c, ch, x, y, es); });
  c.strokeStyle = 'rgba(20,50,30,.25)'; c.lineWidth = 1; for (let x = 1; x < W; x++) { c.beginPath(); c.moveTo(x * es, 0); c.lineTo(x * es, H * es); c.stroke(); } for (let y = 1; y < H; y++) { c.beginPath(); c.moveTo(0, y * es); c.lineTo(W * es, y * es); c.stroke(); }
  $('b-undo').disabled = !q.undo.length; $('b-redo').disabled = !q.redo.length;
}
/* Ein Katapult ist immer ein ganzes Stück: Wer einen Teil überbaut, nimmt es komplett weg */
function putTile(x, y, first = true, t = E.tool) {
  const g = [...E.v[E.tab].s], isS = c => c >= '1' && c <= '4', wipe = i => { const c = g[i], k = '(=)'.indexOf(c), l = 'n|u'.indexOf(c); if (k >= 0) for (let q = 0; q < 3; q++) g[i - k + q] = '.'; else if (l >= 0) for (let q = 0; q < 3; q++) g[i + (q - l) * W] = '.'; else g[i] = '.'; };
  /* Mit der Mülltonne verschwindet bei Klappen auch die zugehörige zweite */
  const pair = t === '.' && (rub || E.tool === '.');
  const set = (x, y, ch) => { const i = at(x, y); if (isS(g[i])) { if (pair && first) emsg('Startplätze bleiben. Du kannst sie nur verschieben.', true); return; } if (t === '.' && WI[g[i]]) { g[i] = 'x'; return; } if (WI[t]) {
      if (g[i] === '.' || FI[g[i]]) { g[i] = floorOf[t]; return; }
      if (!'x?'.includes(g[i]) && !WI[g[i]]) { if (first) emsg('Extras gehen in eine Wand oder auf freien Boden.', true); return; }
      if ([...'1234'].some(n => { const s = g.indexOf(n); return Math.abs(s % W - x) + Math.abs((s / W | 0) - y) === 1; })) { if (first) emsg('Am Startplatz verschwindet die Wand. Leg das Extra dort auf freien Boden.', true); return; }
    }
    if (pair) { const o = trapTo({ grid: g }, i); if (o >= 0) g[o] = '.'; } wipe(i); g[i] = ch; };
  const stamp = (x, y) => { const v = t === 'n', cs = [-1, 0, 1].map(k => [x + (v ? 0 : k), y + (v ? k : 0)]); if (cs.some(([a, b]) => !inside(a, b) || isS(g[at(a, b)]))) return false; cs.forEach(([a, b]) => wipe(at(a, b))); cs.forEach(([a, b], k) => { g[at(a, b)] = (v ? 'n|u' : '(=)')[k]; }); return true; };
  const pts = [[x, y]]; if (mir) pts.push([W - 1 - x, y]); if (mir > 1) pts.push([x, H - 1 - y], [W - 1 - x, H - 1 - y]);
  if (isS(t)) { const i = at(x, y), old = g.indexOf(t), was = g[i]; if (i === old) return; if (!isS(was)) wipe(i); if (old >= 0) g[old] = isS(was) ? was : '.'; g[i] = t; }
  else if (t === '(' || t === 'n') { if (!first) return; for (const [a, b] of pts) if (!stamp(a, b)) emsg('Hier ist kein Platz für ein Katapult. Es braucht drei Felder.', true); }
  else { if (t === 't' && !first) return; const fx = { '<': '>', '>': '<' }[t] || t, fy = c => ({ '^': 'v', v: '^' }[c] || c); pts.forEach(([a, b], k) => set(a, b, k > 1 ? fy(k % 2 ? fx : t) : k ? fx : t)); }
  E.v[E.tab].s = g.join('');
}
let drawing = false, snap0 = '', lastP = null, tapP = null, rub = false;
const sameTile = (c, t) => t === '(' ? c === '=' : t === 'n' ? c === '|' : (c === t || (WI[t] && c === floorOf[t])) && t !== '.' && !(t >= '1' && t <= '4');
const ePos = e => { const r = ec.getBoundingClientRect(), d = ec.width / r.width, x = Math.floor(((e.clientX - r.left) * d - eox) / es), y = Math.floor(((e.clientY - r.top) * d - eoy) / es); return inside(x, y) ? [x, y] : null; };
ec.addEventListener('pointerdown', e => { const p = ePos(e); if (!p || drawing) return; drawing = true; lastP = p; try { ec.setPointerCapture(e.pointerId); } catch (q) {} snap0 = E.v[E.tab].s; tapP = p; rub = e.button === 2; emsg(''); putTile(...p, true, rub ? '.' : E.tool); paintEditor(); e.preventDefault(); });
/* schnelles Ziehen: Felder zwischen zwei Meldungen mitnehmen */
ec.addEventListener('pointermove', e => { if (!drawing) return; const p = ePos(e); if (!p || (p[0] === lastP[0] && p[1] === lastP[1])) return; const n = Math.max(Math.abs(p[0] - lastP[0]), Math.abs(p[1] - lastP[1])); for (let k = 1; k <= n; k++) putTile(Math.round(lastP[0] + (p[0] - lastP[0]) * k / n), Math.round(lastP[1] + (p[1] - lastP[1]) * k / n), false, rub ? '.' : E.tool); lastP = p; tapP = null; paintEditor(); });
/* Ein zweiter Tipp mit demselben Block nimmt ihn wieder weg, die rechte Maustaste auch */
const eEnd = () => { if (!drawing) return; drawing = false; if (tapP && !rub && snap0 === E.v[E.tab].s && sameTile(snap0[at(...tapP)], E.tool)) putTile(...tapP, true, '.'); commit(); }; ec.addEventListener('pointerup', eEnd); ec.addEventListener('pointercancel', eEnd);
function touched() { E.v[E.tab].auto = false; E.base = E.tab; E.dirty = true; drawForBar(); paintEditor(); }
function commit() { const q = E.v[E.tab]; if (snap0 === q.s) return paintEditor(); q.undo.push(snap0); if (q.undo.length > 80) q.undo.shift(); q.redo = []; touched(); }
const unre = (a, b) => () => { const q = E.v[E.tab]; if (!q[a].length) return; q[b].push(q.s); q.s = q[a].pop(); emsg(''); touched(); };
$('b-undo').onclick = unre('undo', 'redo'); $('b-redo').onclick = unre('redo', 'undo');
$('b-clear').onclick = () => { const q = E.v[E.tab]; snap0 = q.s; q.s = q.s.replace(/[^1-4]/g, '.'); commit(); };
$('ename').oninput = () => { E.name = $('ename').value; E.dirty = true; };
function emsg(t, bad) { $('emsg').textContent = t; $('emsg').className = bad ? 'err' : 'muted'; }
function saveMap(m) { const o = { ...m, at: Date.now(), synced: false }, i = store.maps.findIndex(q => q.id === m.id); if (i >= 0) store.maps[i] = o; else store.maps.push(o); save(); Cloud.push(o); }
/* Prüft jede Größe und springt zu der, in der etwas fehlt */
$('b-save').onclick = () => {
  const zs = ons(), name = (E.name || '').trim() || 'Meine Map', bad = (z, t) => { if (z !== E.tab) toTab(z); emsg((zs.length < 2 ? '' : SIZES[z][2] + ': ') + t, true); };
  /* zuerst die selbst gebauten, damit ein Fehler dort gemeldet wird, wo er entstanden ist */
  for (const z of [...zs].sort((a, b) => E.v[a].auto - E.v[b].auto)) { if (!follow(z)) return bad(z, 'Diese Größe ließ sich nicht automatisch anpassen. Bau sie hier selbst.'); const e = checkMap({ rows: inRows(E.v[z].s, z) }); if (e) return bad(z, e); }
  const lost = zs.filter(z => E.v[z].auto && lostIn(z)), key = lost.length ? E.v[E.base].s + lost : ''; if (lost.length && lostArm !== key) { lostArm = key; return emsg(lost.map(z => SIZES[z][2] + ': ' + lostText(z) + '.').join(' ') + ' Noch mal Speichern tippen, wenn das so passt.', true); }
  const m = { id: E.id, name, theme: E.theme, hand: zs.filter(z => !E.v[z].auto).join('') }; if (E.gear) m.gear = { ...E.gear }; if (E.dry) m.dry = true; if (zs.length < 3) m.only = zs.join(''); if (zs.length === 1) m.rows = inRows(E.v[zs[0]].s, zs[0]); else { for (const z of zs) m[ROWS[z]] = inRows(E.v[z].s, z); if (!m.rows) m.rows = m.small; }
  saveMap(m); E.dirty = false; store.map = m.id; save(); Snd.fx('item'); if (fromHome) { picking = false; show('maps'); } else { show('setup'); go(2); }
};
$('b-test').onclick = () => { const rows = inRows(E.v[E.tab].s, E.tab), e = checkMap({ rows }); if (e) return emsg(e, true); startLocal([{ c: store.char, kind: 'human', ctl: 'auto', name: 'Du' }, ...others().slice(0, 3).map((c, i) => ({ c, kind: 'bot', lvl: store.coms[i], name: CREW[c].name }))], { name: E.name, theme: E.theme, rows, gear: E.gear, dry: E.dry }, 1, 120, 'edit'); };
let backArm = 0;
$('b-eback').onclick = () => { if (E.dirty && Date.now() - backArm > 4000) { backArm = Date.now(); emsg('Noch nicht gespeichert. Noch mal tippen, um ohne Speichern zurückzugehen.', true); return; } backArm = 0; picking = false; show('maps'); };
$('b-nback').onclick = () => { if (picking) { picking = false; drawNew(); } else if (fromHome) show('home'); else { show('setup'); go(2); } };
/* Übersicht: eigene Maps und ein Plus. Das Plus fragt nur, womit es losgeht */
function drawNew() {
  $('n-title').textContent = picking ? 'Neue Map' : 'Deine Maps'; $('n-hint').textContent = picking ? 'Womit fängst du an?' : store.maps.length ? 'Tipp auf eine Map, um sie zu bearbeiten, oder auf das Plus für eine neue.' : 'Du hast noch keine eigene Map. Tipp auf das Plus.';
  const card = (pic, name, sub, f) => el('button', { onclick: () => { Snd.fx('tap'); f(); } }, pic, el('span', { textContent: name }), el('small', { textContent: sub }));
  if (picking) return $('tpl').replaceChildren(card(thumb({ theme: 'std', rows: blank('n') }), 'Feste Wände', 'Mit den festen Wänden im Muster', () => newMap(blank('n'))), card(thumb({ theme: 'std', rows: bare() }), 'Ganz leer', 'Innen steht nichts', () => newMap(bare())));
  const plus = el('div', { className: 'plus' }); plus.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg>';
  $('tpl').replaceChildren(...store.maps.map(m => {
    const del = btn('Löschen', () => { if (!del.dataset.arm) { del.dataset.arm = 1; del.textContent = 'Wirklich löschen?'; del.classList.add('hot'); return; } store.maps = store.maps.filter(q => q.id !== m.id); if (store.map === m.id) store.map = 'zufall'; save(); Cloud.drop(m.id); drawNew(); });
    const c = card(thumb(fitMap(m, 'n')), m.name, sizeNames(m).replace(/^./, a => a.toUpperCase()), () => openEditor(m)); c.setAttribute('aria-label', m.name + ' bearbeiten'); return el('div', { className: 'own1' }, c, del);
  }), card(plus, 'Neue Map', 'Selbst bauen', () => { picking = true; drawNew(); }));
}
