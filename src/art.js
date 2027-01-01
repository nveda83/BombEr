/* ===== Grafik im alten Pixel-Stil: 16 x 16 Bildpunkte pro Feld, alles selbst gezeichnet ===== */
/* Figuren heißen nach ihrer Farbe. Die ersten fünf stehen beim Öffnen auf dem Startbildschirm. Anzahl: FIGS in engine.js */
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const CREW = [
  ['Pink', '#f078a8', '#b84078', '#f8c0d8', '#f85898'], ['Gelb', '#f8d030', '#c88810', '#f8f0a0', '#f8a800'], ['Weiß', '#f8f8f8', '#a8a8c0', '#f8f8f8', '#78b8f8'], ['Schwarz', '#34343c', '#1c1c22', '#64646e', '#a858e0'], ['Grün', '#58b840', '#287828', '#b0e070', '#40d848'],
  ['Rot', '#e02c28'], ['Blau', '#2868e8'], ['Orange', '#f88420'], ['Lila', '#8038c0'], ['Hellblau', '#70ccf8'], ['Braun', '#885028'], ['Grau', '#9898a0'], ['Türkis', '#10b0a0'], ['Dunkelgrün', '#186038'], ['Beige', '#e8cca0'],
  ['Dunkelblau', '#20307c'], ['Neongrün', '#b0f828'], ['Weinrot', '#8c1838'], ['Flieder', '#c4a8f4'], ['Magenta', '#d818b0'],
].map(([name, main, dark, light, fx]) => ({ name, main, dark: dark || mixHex(main, '#100818', 0.36), light: light || mixHex(main, '#ffffff', 0.5), fx: fx || mixHex(main, '#ffffff', 0.12),
  face: [1, 3, 5].reduce((n, i, k) => n + parseInt(main.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) < 99 ? '#f8f8f8' : '#181020' })); /* auf dunklen Farben ist das Gesicht hell */
const THEMES = {
  /* Eine Palette für alle Karten: grüner Boden und dunkelgrüner Rand, dazu die Wände der Burg */
  std: { a: '#94d088', b: '#86c47c', d: '#64a660', rim: '#3a7c48', rimd: '#1a4028', bg: '#285838', top: '#a8a8a0', front: '#686860', hi: '#d8d8d0', st: '#b87838', sf: '#784818', sh: '#e0a868' },
  wiese: { a: '#78c048', b: '#68b040', d: '#509030', rim: '#985028', rimd: '#603018', bg: '#285830', top: '#c8b890', front: '#887850', hi: '#f0e8c8', st: '#e0a840', sf: '#a06818', sh: '#f8d878' },
  eis: { a: '#d0e8f0', b: '#c0dce8', d: '#a0c4d8', rim: '#4078a0', rimd: '#284868', bg: '#184870', top: '#78b8e0', front: '#4080b0', hi: '#d8f0f8', st: '#f0f8f8', sf: '#98b8d0', sh: '#ffffff' },
  fabrik: { a: '#b8b0a0', b: '#a8a090', d: '#888070', rim: '#a83820', rimd: '#682010', bg: '#383430', top: '#8890a0', front: '#505868', hi: '#c8d0d8', st: '#d09858', sf: '#906030', sh: '#f0c890' },
  spuk: { a: '#584870', b: '#504068', d: '#403058', rim: '#302048', rimd: '#181028', bg: '#100818', top: '#9088a8', front: '#585070', hi: '#c0b8d0', st: '#a86030', sf: '#683818', sh: '#d89858' },
  vulkan: { a: '#704840', b: '#643e38', d: '#48282a', rim: '#381c18', rimd: '#180c08', bg: '#701808', top: '#504048', front: '#281c24', hi: '#807078', st: '#c06838', sf: '#783818', sh: '#e8a070' },
  strand: { a: '#f0d898', b: '#e8cc88', d: '#c8a860', rim: '#1888a0', rimd: '#085868', bg: '#106878', top: '#e87858', front: '#a84038', hi: '#f8b898', st: '#d8a850', sf: '#a07028', sh: '#f8d890' },
  burg: { a: '#98a088', b: '#8c947c', d: '#707860', rim: '#605848', rimd: '#383028', bg: '#283048', top: '#a8a8a0', front: '#686860', hi: '#d8d8d0', st: '#b87838', sf: '#784818', sh: '#e0a868' },
  bahn: { a: '#b8a898', b: '#ac9c8c', d: '#887868', rim: '#285078', rimd: '#102840', bg: '#203038', top: '#c8c0b0', front: '#807868', hi: '#f0e8d8', st: '#4878a8', sf: '#284868', sh: '#88b0d8' },
  all: { a: '#485078', b: '#40486c', d: '#30385c', rim: '#8088a0', rimd: '#404860', bg: '#080818', top: '#a0a8c0', front: '#586080', hi: '#e0e8f8', st: '#d07830', sf: '#884010', sh: '#f8b870' },
  dschungel: { a: '#a08850', b: '#947c48', d: '#786038', rim: '#285028', rimd: '#103010', bg: '#0c3820', top: '#389848', front: '#186028', hi: '#70d070', st: '#c89050', sf: '#805020', sh: '#f0c080' },
  suess: { a: '#f8c8d8', b: '#f0b8cc', d: '#d898b0', rim: '#a04878', rimd: '#682850', bg: '#803868', top: '#f8f0f0', front: '#c8a0b8', hi: '#ffffff', st: '#a86038', sf: '#683018', sh: '#d89868' },
  moor: { a: '#7c8850', b: '#707c48', d: '#586438', rim: '#4c3c28', rimd: '#2c2014', bg: '#1c3028', top: '#707868', front: '#404838', hi: '#a0a890', st: '#a87848', sf: '#68482c', sh: '#d0a878' },
};
const TAU = Math.PI * 2, INK = '#181020';
function oval(c, x, y, a, b, f, rot = 0) { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } }
function poly(c, pts, f) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } }

/* Kleine Bilder einmal malen und merken. P(farbe, x, y, breite, höhe) setzt Bildpunkte */
const sprites = new Map();
function spr(key, w, h, draw, edge) {
  let v = sprites.get(key); if (v) return v;
  v = document.createElement('canvas'); v.width = w; v.height = h; const g = v.getContext('2d', { willReadFrequently: true });
  draw((f, x, y, a = 1, b = 1) => { g.fillStyle = f; g.fillRect(x, y, a, b); }, g);
  if (edge) { const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200; g.fillStyle = edge; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1); }
  sprites.set(key, v); return v;
}
/* Bild mit harten Kanten; ox/oy = Bildpunkt, der auf (x,y) liegt; s = Feldgröße */
function blit(c, im, x, y, s, ox = im.width / 2, oy = im.height / 2, flip = false) {
  const u = s / 16; c.imageSmoothingEnabled = false; const X = Math.round(x - ox * u), Y = Math.round(y - oy * u), w = Math.round(im.width * u), h = Math.round(im.height * u);
  if (flip) { c.save(); c.translate(X + w, Y); c.scale(-1, 1); c.drawImage(im, 0, 0, w, h); c.restore(); } else c.drawImage(im, X, Y, w, h);
}

/* Figuren nach eigener Zeichnung: großer kantig-runder Kopf, Striche als Augen, breites Lächeln, dicke Hände an dünnen Armen, klobige Füße. Nur die Farbe unterscheidet sie */
function critterSprite(k, view, step, mood) {
  return spr('c' + k + view + step + mood, 24, 24, P => {
    const C = CREW[k], m = C.main, d = C.dark, side = view === 's', back = view === 'u', e = C.face, up = n => step === n ? 1 : 0;
    const hand = (x, y) => { P(m, x + 1, y, 2, 4); P(m, x, y + 1, 4, 2); P(d, x + 1, y + 3, 2, 1); P(d, x + 3, y + 2, 1, 1); };
    const foot = (x, y, left) => { P(m, x, y, 5, 2); P(d, x, y + 1, 5, 1); P(m, left ? x + 3 : x, y - 2, 2, 2); };
    if (side) { const a = step === 1 ? 3 : step === 2 ? -3 : 0; P(m, 15 + (a > 0 ? 1 : 0), 14, 2, 1); hand(15 + a / 3, 14 - (a ? 1 : 0)); P(d, 13, 18, 2, 2); P(d, 13, 20 - up(2), 5, 2); foot(8, 20 - up(1), false); }
    else { foot(6, 20 - up(1), true); foot(13, 20 - up(2), false); P(m, 7, 13); P(m, 6, 14, 1, 2); hand(2, 14 - up(2)); P(m, 16, 13); P(m, 17, 14, 1, 2); hand(18, 14 - up(1)); }
    /* Körper, oben der Schatten vom Kopf */
    P(m, 8, 13, 8, 4); P(d, 9, 12, 6, 1); P(d, 15, 13, 1, 4); P(d, 9, 17, 6, 1);
    /* Kopf: links oben kantig, rechts oben runder */
    P(m, 7, 2, 8, 1); P(m, 6, 3, 11, 1); P(m, 6, 4, 12, 7); P(m, 7, 11, 10, 1); P(C.light, 7, 3, 4, 1); P(C.light, 7, 4, 1, 2); P(d, 17, 5, 1, 6); P(d, 8, 11, 9, 1); P(d, 16, 10, 1, 1);
    if (side) { const x = 9 + (step === 1 ? -1 : step === 2 ? 1 : 0); P(INK, x, 13, 6, 4); P(INK, x + 1, 12, 4, 6); P(m, x + 2, 12, 2, 2); hand(x + 1, 13); }
    if (back) return;
    for (const x of side ? [12, 16] : [9, 14]) {
      if (mood === 'x') { for (const [a, b] of [[-1, 4], [1, 4], [0, 5], [-1, 6], [1, 6]]) P(e, x + a, b); continue; }
      if (mood === 'b') P(e, x, 6); else P(e, x, 4, 1, 3);
    }
    const f = side ? 2 : 0; if (mood === 'x') { P(e, 10 + f, 9, 4, 1); return; } P(e, 8 + f, 8); P(e, 15 + f, 8); P(e, 9 + f, 9, 6, 1);
  }, INK);
}
function critter(c, k, x, y, s, o = {}) {
  const dir = o.dir || 'd', w = o.walk, step = w === undefined ? 0 : [1, 0, 2, 0][((w / 2.2 | 0) % 4 + 4) % 4], blink = ((o.t || 0) + k * 0.7) % 3.4 < 0.12;
  const v = dir === 'l' || dir === 'r' ? 's' : dir; if (!o.noShadow) blit(c, spr('shadow', 14, 4, P => { P('rgba(16,8,24,.35)', 1, 0, 12, 4); P('rgba(16,8,24,.35)', 0, 1, 14, 2); }), x, y, s);
  blit(c, critterSprite(k, v, step, o.dizzy ? 'x' : blink ? 'b' : 'n'), x, y - (step ? s / 16 : 0), s, 12, 22, dir === 'l');
}

/* Bomben: die normale ist schwarz, die Stachelbombe blau mit Zacken, die Gummibombe hell mit Ringen. Wem sie gehört, sieht man ihnen nicht an */
function bombArt(c, x, y, s, own, fuse, z = 0, kind = 0) {
  const f = (fuse * (fuse < 0.8 ? 12 : 4) | 0) % 2;
  blit(c, spr('shadow', 14, 4, P => { P('rgba(16,8,24,.35)', 1, 0, 12, 4); P('rgba(16,8,24,.35)', 0, 1, 14, 2); }), x, y + s * 0.36, s);
  blit(c, spr('b' + f + kind, 18, 20, P => {
    const w = f ? 13 : 12, x0 = f ? 2 : 3, y0 = f ? 7 : 6, h = f ? 11 : 12, ball = (col, d = 0) => { P(col, x0 + 2, y0 + d, w - 4, h - d); P(col, x0, y0 + 2 + d, w, h - 4 - d); P(col, x0 + 1, y0 + 1 + d, w - 2, h - 2 - d); };
    if (kind === 1) { for (const [a, b] of [[2, 7], [14, 7], [2, 15], [14, 15], [1, 11], [15, 11], [5, 17], [11, 17]]) P('#d8e4f8', a, b, 2, 2); P('#d8e4f8', 4, 5, 2, 2); }
    ball(['#000000', '#2050d8', '#58b8f0'][kind]);
    if (kind === 0) { P('#383838', x0 + 4, y0 + 2, 2, 1); P('#383838', x0 + 2, y0 + 4, 1, 2); }
    if (kind === 1) { P('#4880f8', x0 + 2, y0 + 2, 4, 2); for (const [a, b] of [[2, 8], [w - 4, 8], [w - 5, 3]]) P('#d8e4f8', x0 + a, y0 + b, 2, 2); }
    if (kind === 2) { P('#a8e0f8', x0 + 2, y0 + 3, w - 4, 1); P('#a8e0f8', x0 + 2, y0 + 9, w - 4, 1); }
    P('#ffffff', x0 + 2, y0 + 2, 2, 2); P('rgba(10,5,30,.3)', x0 + w - 3, y0 + 3, 2, h - 5);
    P('#806040', 8, 4, 2, 3); P('#806040', 10, 3, 2, 1);
    P(f ? '#f8f8f8' : '#f8d030', 12, 2, 2, 2); P('#f87820', 13 + f, 1, 1, 1); P('#f8d030', 11, f, 1, 1);
  }, kind ? INK : '#000000'), x, y - z * s, s, 9, 12);
}

function flameArt(c, x, y, s, f, t) {
  const life = f.t / FLAME, n = life > 0.85 ? 1 : life > 0.35 ? ((t * 14 | 0) % 2 ? 2 : 3) : life > 0.18 ? 1 : 0, o = CREW[f.o] ? f.o : 9;
  blit(c, spr('f' + f.s + n + o, 16, 16, P => {
    const vert = 'vud'.includes(f.s), Q = (col, x, y, w, h) => vert ? P(col, y, x, h, w) : P(col, x, y, w, h), R = [2, 4, 6, 7][n], end = { l: -1, u: -1, r: 1, d: 1 }[f.s] || 0;
    for (const [q, col] of [[R, o === 9 ? '#f86818' : CREW[o].fx], [R - 2, '#f8d030'], [R - 4, '#f8f8e8']]) { if (q < 1) continue;
      if (f.s === 'c') { P(col, 0, 8 - q, 16, q * 2); P(col, 8 - q, 0, q * 2, 16); continue; }
      if (!end) { Q(col, 0, 8 - q, 16, q * 2); continue; }
      const L = 9 + (q >> 1); for (let i = 0; i < 16; i++) { const over = Math.max(0, i - L + 1), h = q - over * (q > 4 ? 1 : 1); if (h > 0) Q(col, end > 0 ? i : 15 - i, 8 - h, 1, h * 2); }
    }
  }), x, y, s);
}

const GLYPH = { B: '06083c7e7e7e3c00', F: '10183c5e7e7e3c00', M: '5a3c7eff7e3c5a00', S: '0e1c387e1c386040', K: '707070787e7f7f00', X: '3c7e7f7f7e3c3c00', W: '3c428101150e0400', R: '1010107c547c547c', L: '00dbdb00007eff00', P: '080cfeff0c080000', C: 'ff81a59999a581ff', D: '3c42849f84423c00', H: '7e7e7e7e3c3c1800', J: '3c7edbff7e3c2a00' };
const FLAMEPIX = ['0000010000', '0000110000', '0100111000', '0110111100', '1110121101', '1111221111', '1112222211', '1122233211', '1122333221', '1122333221', '0112333210', '0011111100'];
const ITEMCOL = { B: '#c83028', F: '#e87818', M: '#f0a800', S: '#2888d8', K: '#906030', X: '#c02870', W: '#3858c8', R: '#188890', L: '#b84820', P: '#9038b8', C: '#a07020', D: '#507888', H: '#189070', J: '#483850' };
function itemArt(c, type, x, y, s) {
  blit(c, spr('i' + type, 16, 16, P => {
    P('#f8f0d8', 1, 1, 14, 14); P('#b8a078', 1, 14, 14, 1); P('#b8a078', 14, 1, 1, 14); P({ s: '#707838', b: '#a04048', f: '#281838', F: '#281838', G: '#48b070' }[type] || ITEMCOL[type] || '#888', 2, 2, 12, 12);
    if (type === 'P') { P('#2050d8', 5, 5, 6, 6); for (const [a, b] of [[7, 3], [7, 11], [3, 7], [11, 7], [4, 4], [10, 4], [4, 10], [10, 10]]) P('#ffffff', a, b, 2, 2); P('#88b0ff', 6, 6, 2, 2); return; }
    if (type === 'G') { P('#1868a8', 5, 3, 6, 10); P('#1868a8', 3, 5, 10, 6); P('#a8e0f8', 5, 4, 6, 8); P('#a8e0f8', 4, 5, 8, 6); P('#ffffff', 5, 5, 2, 2); P('#1868a8', 4, 8, 8, 1); return; }
    if (type === 'F' || type === 'f') { /* gleiche Flamme: warm für mehr, blau für weniger Reichweite */
      const pal = type === 'F' ? ['', '#f05818', '#f8b820', '#fff8d0'] : ['', '#2868e0', '#58b8f8', '#e8f8ff'];
      FLAMEPIX.forEach((r, y) => [...r].forEach((k, x) => { if (+k) P(pal[k], x + 3, y + 2, 1, 1); })); return;
    }
    if (type === 's') { /* Schnecke: langsamer */
      P('#f8f0d8', 3, 11, 10, 2); P('#f8f0d8', 11, 7, 2, 5); P('#f8f0d8', 10, 5); P('#f8f0d8', 13, 5); P('#f8f0d8', 11, 6); P('#f8f0d8', 12, 6); P(INK, 12, 8);
      P('#a05828', 4, 5, 5, 6); P('#a05828', 3, 6, 7, 4); P('#e8a050', 5, 6, 3, 1); P('#e8a050', 4, 7, 1, 2); P('#e8a050', 5, 9, 3, 1); P('#e8a050', 8, 7, 1, 2); P('#e8a050', 6, 8); return;
    }
    if (type === 'b') { /* Bombe wie beim guten Extra, dazu ein Minus */
      for (let r = 0; r < 8; r++) { const b = parseInt(GLYPH.B.slice(r * 2, r * 2 + 2), 16) || 0; for (let q = 0; q < 8; q++) if (b >> (7 - q) & 1) P(r < 2 ? '#f8d030' : '#000000', q + 3, r + 3); } P('#ffffff', 5, 7, 1, 1);
      P(INK, 7, 9, 7, 4); P('#ffd15a', 8, 10, 5, 2); return;
    }
    const g = GLYPH[type] || ''; for (let r = 0; r < 8; r++) { const b = parseInt(g.slice(r * 2, r * 2 + 2), 16) || 0; for (let q = 0; q < 8; q++) if (b >> (7 - q) & 1) { P('rgba(0,0,0,.35)', q + 5, r + 5); } for (let q = 0; q < 8; q++) if (b >> (7 - q) & 1) P(type !== 'B' ? '#ffffff' : r < 2 ? '#f8d030' : '#000000', q + 4, r + 4); } if (type === 'B') P('#ffffff', 6, 8, 1, 1);
  }, INK), x, y, s);
}

/* Blöcke: Deckfläche mit Lichtkante, unten die dunkle Front */
function blockTile(th, ch) {
  if (th === 'std') th = 'burg';
  return spr('t' + th + ch, 16, 16, P => {
    const T = THEMES[th], hard = ch === '#';
    if (ch === 'k') { P('#b02818', 3, 1, 10, 14); P('#b02818', 2, 3, 12, 10); P('#e05838', 4, 2, 6, 2); P('#701008', 11, 4, 2, 9); P('#302028', 2, 5, 12, 1); P('#302028', 2, 11, 12, 1); P('#f8d030', 6, 7, 4, 3); P(INK, 7, 7, 1, 1); P(INK, 8, 9, 1, 1); return; }
    if (ch === 'X') { P('#404858', 0, 0, 16, 16); P('#8898a8', 1, 1, 14, 9); P('#c8d8e0', 1, 1, 14, 1); P('#586878', 1, 11, 14, 4); for (const x of [2, 13]) for (const y of [3, 8, 13]) P('#f8f8f8', x, y); P('#d8a030', 6, 4, 4, 4); P('#785010', 7, 5, 2, 2); return; }
    const top = hard ? T.top : T.st, fr = hard ? T.front : T.sf, hi = hard ? T.hi : T.sh;
    P(INK, 0, 0, 16, 16); P(top, 0, 0, 16, 11); P(fr, 0, 11, 16, 4); P(hi, 0, 0, 16, 1); P(hi, 0, 0, 1, 11); P(fr, 15, 0, 1, 11); P(INK, 0, 15, 16, 1);
    if (hard) {
      if (th === 'wiese') { P('#604020', 2, 2, 12, 8); P('#409038', 3, 3, 10, 6); P('#f85848', 4, 4, 2, 2); P('#f8f8f8', 9, 3, 2, 2); P('#f8d030', 7, 6, 2, 2); P('#f898c0', 11, 6, 2, 2); P(hi, 5, 12, 1, 3); P(hi, 11, 12, 1, 3); }
      if (th === 'eis') { P(hi, 2, 7, 1); P(hi, 3, 6); P(hi, 4, 5); P(hi, 5, 4); P(hi, 6, 3); P(hi, 9, 8); P(hi, 10, 7); P(hi, 11, 6); P(hi, 3, 13, 3); P(hi, 10, 12, 2); }
      if (th === 'fabrik') { P(fr, 3, 3, 10, 6); P(hi, 4, 4, 8, 4); for (const x of [1, 14]) for (const y of [2, 9]) P(INK, x, y); for (let x = 0; x < 16; x += 4) P('#f8c020', x, 12, 2, 2); }
      if (th === 'spuk') { P(fr, 0, 5, 16, 1); P(fr, 7, 1, 1, 4); P(fr, 3, 6, 1, 5); P(fr, 11, 6, 1, 5); P(INK, 5, 13, 6, 1); }
      if (th === 'vulkan') { P(hi, 2, 2, 4, 2); P('#f86818', 9, 3, 1, 4); P('#f86818', 7, 7, 3, 1); P('#f8c030', 7, 8, 1, 3); P('#f86818', 7, 11, 1, 4); P('#f86818', 11, 5, 3, 1); }
      if (th === 'strand') { for (const [x, y] of [[2, 2], [8, 2], [5, 6], [11, 6]]) { P(hi, x, y, 3, 3); P(fr, x + 1, y + 1); } P(hi, 3, 12, 1, 2); P(hi, 8, 12, 1, 2); P(hi, 12, 12, 1, 2); }
      if (th === 'burg') { P(fr, 0, 4, 16, 1); P(fr, 0, 8, 16, 1); P(fr, 5, 1, 1, 3); P(fr, 11, 1, 1, 3); P(fr, 8, 5, 1, 3); P(fr, 3, 5, 1, 3); P(fr, 13, 5, 1, 3); P(fr, 6, 9, 1, 2); }
      if (th === 'moor') { P('#789048', 1, 1, 6, 2); P('#789048', 10, 1, 4, 3); P(fr, 4, 6, 5, 1); P(fr, 9, 7, 3, 1); P('#789048', 2, 11, 2, 2); }
      if (th === 'bahn') { P(fr, 2, 2, 12, 7); P(top, 3, 3, 10, 5); P('#c83028', 5, 4, 6, 3); P('#f8f8f8', 6, 5, 4, 1); P(hi, 4, 12, 1, 3); P(hi, 11, 12, 1, 3); }
      if (th === 'all') { P(fr, 7, 1, 2, 10); P(fr, 1, 5, 14, 1); P('#48e8f8', 3, 2, 3, 2); P('#f85848', 11, 7, 2, 2); P('#48e8f8', 2, 12, 12, 1); }
      if (th === 'dschungel') { P(fr, 2, 3, 4, 1); P(fr, 5, 4, 1, 3); P(fr, 9, 2, 1, 4); P(fr, 10, 5, 4, 1); P(hi, 3, 7, 3, 1); P(hi, 11, 2, 2, 1); P(hi, 8, 8, 4, 1); P('#f868a0', 7, 6, 2, 2); }
      if (th === 'suess') { P('#f05878', 2, 2, 12, 8); P('#f8f0f0', 3, 3, 10, 6); P('#f05878', 5, 4, 6, 4); P('#f8f0f0', 7, 5, 2, 2); P('#58c8b8', 1, 12, 3, 2); P('#f8d030', 6, 12, 3, 2); P('#a868d8', 11, 12, 3, 2); }
    } else {
      if (th === 'bahn') { P(fr, 1, 3, 13, 1); P(fr, 1, 8, 13, 1); P('#f8d030', 6, 0, 4, 2); P('#e8e0d0', 5, 5, 6, 2); P(INK, 3, 12, 2, 2); P(INK, 11, 12, 2, 2); }
      if (th === 'all') { P(fr, 1, 1, 3, 3); P(fr, 11, 1, 3, 3); P('#f8e060', 6, 2, 3, 7); P(INK, 6, 4, 3, 1); P(INK, 6, 7, 3, 1); P(hi, 2, 12, 11, 1); }
      if (th === 'dschungel') { for (const x of [3, 7, 11]) P(fr, x, 1, 1, 10); P('#389848', 0, 0, 6, 2); P('#389848', 11, 7, 4, 3); P(hi, 5, 4, 1, 3); }
      if (th === 'suess') { P(fr, 5, 1, 1, 10); P(fr, 10, 1, 1, 10); P(fr, 1, 5, 14, 1); P(hi, 2, 2, 2, 1); P(hi, 7, 2, 2, 1); P(hi, 12, 2, 2, 1); P('#f8f0f0', 0, 11, 15, 1); }
      if (th === 'wiese') { for (let y = 2; y < 11; y += 3) P(fr, 2, y, 12, 1); P('#c83020', 4, 0, 1, 15); P('#c83020', 11, 0, 1, 15); }
      if (th === 'eis') { P(fr, 3, 6, 3, 1); P(fr, 9, 3, 4, 1); P(fr, 8, 8, 3, 1); P(hi, 1, 11, 3, 1); P(hi, 7, 11, 4, 1); }
      if (th === 'fabrik') { P(hi, 6, 0, 4, 12); P(fr, 0, 5, 6, 1); P(fr, 10, 5, 5, 1); P(INK, 11, 12, 1, 2); P(INK, 13, 12, 1, 2); }
      if (th === 'spuk') { P(fr, 0, 4, 16, 1); P(fr, 0, 8, 16, 1); P('#383048', 2, 0, 2, 15); P('#383048', 12, 0, 2, 15); P('#e8b840', 7, 9, 2, 3); }
      if (th === 'vulkan') { P(fr, 3, 3, 1, 4); P(fr, 4, 6, 4, 1); P(fr, 10, 2, 1, 4); P(fr, 9, 8, 4, 1); }
      if (th === 'strand') { for (const x of [1, 6, 11]) P(hi, x, 1, 3, 3); P(fr, 0, 5, 15, 1); P(INK, 6, 11, 4, 4); }
      if (th === 'burg') { P(fr, 2, 2, 12, 1); P(fr, 2, 9, 12, 1); P(fr, 2, 2, 1, 8); P(fr, 13, 2, 1, 8); for (let i = 0; i < 6; i++) P(fr, 4 + i, 3 + i, 2, 1); }
      if (th === 'moor') { P(fr, 1, 3, 13, 1); P(fr, 1, 7, 13, 1); P('#789048', 1, 0, 5, 2); P(hi, 5, 5, 3, 1); P('#789048', 10, 9, 3, 3); }
    }
  });
}
function block(c, th, ch, s) { blit(c, blockTile(th, ch), 0, 0, s); }
function blockSprite(th, ch) { return blockTile(th, ch); }

function floorSprite(th, odd, h, ch) {
  return spr('g' + th + odd + h + ch, 16, 16, P => {
    const T = THEMES[th]; P(odd ? T.a : T.b, 0, 0, 16, 16);
    if (th === 'std' && ch === '.') { if (h < 2) { const q = h ? 3 : 8; P(T.d, q, q + 1, 2, 2); P(T.d, q + 3, q + 1, 2, 2); P(T.d, q + 1, q - 1, 3, 1); P(T.d, q + 2, q + 3, 1, 2); } return; }
    if (h === 0) { if (th === 'wiese' || th === 'moor') { P(T.d, 4, 8, 1, 3); P(T.d, 6, 7, 1, 4); P(T.d, 8, 9, 1, 2); } else if (th === 'vulkan') { P('#d04818', 3, 8, 4, 1); P('#d04818', 7, 9, 4, 1); } else { P(T.d, 4, 5, 2, 1); P(T.d, 10, 11, 2, 1); } }
    if (h === 1) { P(T.d, 11, 3, 1, 1); P(T.d, 3, 12, 1, 1); P(T.d, 7, 6, 1, 1); }
    if (th === 'spuk' || th === 'burg' || th === 'fabrik') { P(T.d, 0, 15, 16, 1); P(T.d, 15, 0, 1, 16); if (th !== 'fabrik') { P(T.d, 0, 7, 16, 1); P(T.d, 7, 8, 1, 7); } }
    if (ch === 'i') { P('#90d0f0', 0, 0, 16, 16); for (let i = 0; i < 5; i++) { P('#e8f8f8', 3 + i, 8 - i, 2, 1); P('#e8f8f8', 8 + i, 13 - i, 2, 1); } }
    if (ch === 'm') { P('#604020', 0, 0, 16, 16); P('#805830', 2, 3, 5, 2); P('#805830', 9, 8, 5, 2); P('#402810', 4, 11, 4, 1); P('#402810', 10, 4, 3, 1); P('#a07848', 3, 3, 2, 1); }
    if (ch === 'h') { P(T.d, 1, 1, 14, 14); P(INK, 2, 3, 12, 11); P('#000000', 3, 5, 10, 8); P(T.a, 1, 1, 14, 1); }
    if (ch === 'g') { P(T.d, 0, 5, 16, 6); P(INK, 1, 6, 14, 4); for (let x = 2; x < 15; x += 3) P('#889098', x, 7, 2, 2); }
    if (ch === 'r') { P(T.d, 0, 0, 16, 16); for (const x of [1, 6, 11]) P('#704828', x, 2, 3, 12); P('#a0a8b0', 0, 4, 16, 2); P('#e0e8f0', 0, 4, 16, 1); P('#a0a8b0', 0, 10, 16, 2); P('#e0e8f0', 0, 10, 16, 1); }
    if (ch === 'y') { P('#404040', 2, 2, 12, 12); P('#808890', 3, 3, 10, 10); for (const x of [4, 7, 10]) P(INK, x, 4, 2, 8); }
    if ('LRUD'.includes(ch)) { P(T.d, 1, 1, 14, 14); const A = (col, a, b, w, h) => { const o = 16 - a - w; ch === 'R' ? P(col, a, b, w, h) : ch === 'L' ? P(col, o, b, w, h) : ch === 'D' ? P(col, b, a, h, w) : P(col, b, o, h, w); }; for (const [q, z] of [[INK, 1], ['#f8f8f0', 0]]) { A(q, 3 - z, 6 - z, 6 + z, 4 + 2 * z); for (let i = 0; i < 5; i++) A(q, 8 + i, 3 + i - z, 1 + z, 10 - 2 * i + 2 * z); } }
    if (ch === 'j') { P('rgba(16,8,24,.35)', 1, 13, 14, 2); P(INK, 1, 2, 14, 11); P('#e04880', 2, 3, 12, 9); P('#f898b8', 2, 3, 12, 1); P('#283058', 4, 5, 8, 5); P('#5868a8', 5, 6, 6, 3); P('#90a0d8', 6, 7, 4, 1); for (const x of [2, 7, 12]) P('#a0a8b0', x, 12, 2, 3); }
    if (ch === 's') { P(INK, 2, 3, 12, 11); P('#808890', 3, 4, 10, 9); P('#c0c8d0', 3, 4, 10, 1); P(INK, 5, 5, 6, 6); P('#f8c020', 6, 5, 4, 5); P('#f8f0a0', 6, 5, 4, 1); }
    if (ch === 'd') { P(INK, 0, 6, 16, 5); P('#f8c020', 0, 7, 16, 1); for (let x = 1; x < 16; x += 4) P('#a06810', x, 9, 2, 1); }
    if (ch === 'c') { P(T.d, 0, 0, 16, 16); P(T.a, 1, 1, 6, 5); P(T.a, 8, 1, 7, 7); P(T.a, 1, 7, 6, 8); P(T.a, 8, 9, 7, 6); P(INK, 7, 2, 1, 5); P(INK, 4, 7, 4, 1); P(INK, 8, 8, 3, 1); P(INK, 10, 9, 1, 4); P(INK, 3, 8, 1, 3); }
    if (ch === 'T') { P(T.d, 0, 0, 16, 16); P(INK, 0, 0, 16, 1); }
  });
}
function floorTile(c, th, x, y, s, ch) { const h = (x * 73 + y * 151) % 9; blit(c, floorSprite(th, (x + y) % 2, h > 1 ? 2 : h, 'imhgTryLRUDjsdc'.includes(ch) ? ch : '.'), x * s, y * s, s, 0, 0); }
function gateTile() { return spr('gate', 16, 16, P => { P(INK, 0, 0, 16, 16); P('#606870', 0, 0, 16, 2); P('#606870', 0, 7, 16, 2); P('#404850', 0, 13, 16, 2); for (let x = 1; x < 16; x += 4) { P('#a0a8b0', x, 0, 2, 14); P('#e0e8f0', x, 0, 1, 14); } }); }
/* Tunnel: breites Gewölbe, das auf beiden Seiten übersteht. o = offene Enden mit Eingang, w = Seitenwände */
function roofTile(th, o, w = '') { return spr('r' + o + '-' + w, 24, 24, P => {
  const A = '#2c98a0', B = '#17606c', L = '#7ce0dc', x0 = w.includes('l') ? 0 : 4, x1 = w.includes('r') ? 24 : 20, y0 = w.includes('u') ? 0 : 4, y1 = w.includes('d') ? 24 : 20;
  P(A, x0, y0, x1 - x0, y1 - y0); P('rgba(255,255,255,.12)', 7, y0, 10, y1 - y0); P('rgba(255,255,255,.12)', x0, 7, x1 - x0, 10);
  if (w.includes('l') || w.includes('r')) for (const y of [7, 15]) P(B, x0, y, x1 - x0, 1); if (w.includes('u') || w.includes('d')) for (const x of [7, 15]) P(B, x, y0, 1, y1 - y0);
  if (w.includes('l')) { P(INK, 0, y0, 1, y1 - y0); P(L, 1, y0, 2, y1 - y0); } if (w.includes('r')) { P(INK, 23, y0, 1, y1 - y0); P(B, 20, y0, 3, y1 - y0); }
  if (w.includes('u')) { P(INK, x0, 0, x1 - x0, 1); P(L, x0, 1, x1 - x0, 2); } if (w.includes('d')) { P(B, x0, 18, x1 - x0, 5); P(INK, x0, 23, x1 - x0, 1); for (let x = 5; x < 20; x += 5) P(INK, x, 19, 1, 4); }
  if (o.includes('l')) { P(INK, 4, 4, 4, 14); P('#f8d030', 8, 2, 1, 18); } if (o.includes('r')) { P(INK, 16, 4, 4, 14); P('#f8d030', 15, 2, 1, 18); } if (o.includes('u')) { P(INK, 4, 4, 16, 3); P('#f8d030', 2, 7, 20, 1); }
  if (o.includes('d')) { P('#f8d030', 3, 9, 18, 11); P('#f8d030', 6, 7, 12, 2); P(INK, 5, 11, 14, 9); P(INK, 8, 9, 8, 2); } }); }
function tunnelSides(G, i) { let o = '', w = ''; const X = i % W, Y = i / W | 0; for (const d in DIR) { const x = X + DIR[d][0], y = Y + DIR[d][1]; if (!inside(x, y)) w += d; else if (G.grid[at(x, y)] !== 'T') tunnelWall(G.grid, X, Y, x, y) ? w += d : o += d; } return [o, w]; }
/* Bodenklappe: zwei Holzflügel in farbigem Rahmen, jedes Paar hat seine Farbe. st 0 zu, 1 wackelt, 2 halb offen, 3 offen */
const TRAPCOL = ['#f8c020', '#38c8e8', '#f868a8', '#68d048', '#f88030', '#a878f8'];
function trapArt(c, n, x, y, s, st) { blit(c, spr('trap' + n % 6 + st, 16, 16, P => {
  const L = TRAPCOL[n % 6], D = st === 1 ? '#b08048' : '#8a5a30', E = st === 1 ? '#e0b070' : '#b07840';
  P(INK, 0, 0, 16, 16); P(L, 0, 0, 16, 16); P(INK, 2, 2, 12, 12);
  if (st < 2) { P(E, 2, 2, 12, 5); P(E, 2, 8, 12, 6); P(D, 2, 6, 12, 1); P(D, 2, 13, 12, 1); for (const q of [5, 10]) { P(D, q, 2, 1, 5); P(D, q, 8, 1, 6); } P(INK, 2, 7, 12, 1); P(L, 6, 6, 4, 3); }
  else { const h = st === 2 ? 3 : 1; P('#05030c', 2, 2, 12, 12); P(E, 2, 2, 12, h); P(D, 2, 14 - h, 12, h); if (st === 3) { P('#201838', 3, 4, 10, 1); P('#181028', 4, 6, 8, 1); } }
  }), x, y, s); }
/* Sechs Farben reichen nicht für beliebig viele Paare: dann trägt jedes Paar zusätzlich seine Nummer */
const NOS = {};
function trapNo(c, n, x, y, s) {
  const k = n + '_' + (s = Math.round(s)); let v = NOS[k];
  if (!v) { v = document.createElement('canvas'); v.width = v.height = s; const q = v.getContext('2d'); q.font = `400 ${s * 0.72}px VT323,monospace`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = s * 0.16; q.lineJoin = 'round'; q.strokeStyle = INK; q.fillStyle = '#ffffff'; q.strokeText(n, s / 2, s / 2); q.fillText(n, s / 2, s / 2); if (document.fonts.check('20px VT323')) NOS[k] = v; }
  c.drawImage(v, Math.round(x - s / 2), Math.round(y - s / 2));
}
function doorTile() { return spr('door', 16, 16, P => { P(INK, 0, 0, 16, 16); P('#c07810', 1, 1, 14, 13); P('#f8c020', 1, 1, 14, 2); P('#f8c020', 1, 7, 14, 1); for (const x of [2, 12]) for (const y of [4, 10]) P(INK, x, y, 2, 2); P(INK, 6, 4, 4, 7); P('#f85848', 7, 5, 2, 5); }); }
function beltArt(c, ch, x, y, s, t) {
  const f = (t * 12 | 0) % 8;
  blit(c, spr('v' + ch + f, 16, 16, P => { const vert = ch === '^' || ch === 'v', rev = ch === '<' || ch === '^', Q = (col, a, b) => { a = ((a + f) % 16 + 16) % 16; if (rev) a = 15 - a; vert ? P(col, b, a) : P(col, a, b); };
    P('#302c30', 0, 0, 16, 16); if (vert) { P('#686068', 0, 0, 1, 16); P('#686068', 15, 0, 1, 16); } else { P('#686068', 0, 0, 16, 1); P('#686068', 0, 15, 16, 1); }
    for (const o of [0, 8]) for (let i = 0; i < 5; i++) for (const w of [0, 1]) { Q('#f8c020', o + i + w - 1, 3 + i); Q('#f8c020', o + i + w - 1, 12 - i); } }), x, y, s);
}
function portalArt(c, x, y, s, t) { const f = (t * 6 | 0) % 4; blit(c, spr('o' + f, 16, 16, P => { P('#181030', 3, 1, 10, 14); P('#181030', 1, 3, 14, 10); P('#28b8a8', 4, 2, 8, 12); P('#28b8a8', 2, 4, 12, 8); P('#a0f8e8', 5, 4, 6, 8); P('#a0f8e8', 4, 5, 8, 6); P('#105060', 6, 6, 4, 4); const q = [[4, 3], [11, 4], [10, 11], [3, 10]][f]; P('#ffffff', q[0], q[1], 2, 2); }), x, y, s); }

/* Spielfeld zeichnen, S = Feldgröße, Ursprung links oben im Feld */
function drawBoard(c, G, S, t, fx) {
  const mid = i => [(i % W + 0.5) * S, ((i / W | 0) + 0.5) * S];
  for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0, ch = G.grid[i]; floorTile(c, G.theme, x, y, S, ch); if (BELT[ch]) beltArt(c, ch, ...mid(i), S, t); if (ch === 'o') portalArt(c, ...mid(i), S, t); }
  for (let i = 0; i < N; i++) { const ch = G.grid[i]; if ('(n'.includes(ch) && sawOther(G.grid, i) >= 0) { const m = mid(ch === '(' ? i + 1 : i + W); sawArt(c, ch, ...m, S, sawTilt(G, i)); } }
  if (G.sd >= 0 && !(G.sdt > 1.5)) for (let k = 0; k < 4; k++) { const q = SPIRAL[G.sd + k]; if (q !== undefined && G.grid[q] !== '#') { const z = Math.round(S * (0.42 - k * 0.09)), m = mid(q); c.fillStyle = 'rgba(16,0,16,.55)'; c.fillRect(m[0] - z, m[1] - z, z * 2, z * 2); } }
  for (const z of G.t === undefined ? [] : trains(G)) if (z.warn && (t * 6 | 0) % 2) { c.fillStyle = 'rgba(248,48,32,.45)'; c.fillRect(0, z.y * S, W * S, S); }
  if (G.t !== undefined) for (let i = 0; i < N; i++) if (G.grid[i] === 'y' && (G.t + ventOff(i)) % 6 > 4.6) { const m = mid(i), u = Math.round(S / 8), k = (t * 10 | 0) % 4; c.fillStyle = '#f8f8f8'; for (const q of [-2, 0, 2]) c.fillRect(m[0] + q * u, m[1] - ((k + q + 2) % 4) * u, u, u); if (k % 2) { c.fillStyle = 'rgba(248,80,32,.5)'; c.fillRect(m[0] - S / 2, m[1] - S / 2, S, S); } }
  const many = G.grid.filter(c => c === 't').length > 12;
  for (let i = 0; i < N; i++) if (G.grid[i] === 't') { const w = G.tr && G.tr[i], q = trapPairs(G)[i] || { n: 0 }; trapArt(c, q.n, ...mid(i), S, w === undefined || w === false ? 0 : w > 0 ? ((t * 9 | 0) % 2 ? 1 : 0) : w < -TOPEN + 0.1 || w > -0.06 ? 2 : 3);  if (many) trapNo(c, q.n + 1, ...mid(i), S); }
  for (const i in G.flames) flameArt(c, ...mid(i), S, G.flames[i], t);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = at(x, y), ch = G.grid[i], [X, Y] = mid(i);
      if (ch === 'b') { if ((t * 20 | 0) % 2) blit(c, blockTile(G.theme, 'x'), X, Y, S); else blit(c, spr('burn', 16, 16, P => { P('#f87820', 1, 1, 14, 14); P('#f8d030', 3, 3, 10, 10); P('#f8f8e8', 6, 6, 4, 4); }), X, Y, S); }
      else if ('#xkX'.includes(ch)) blit(c, blockTile(G.theme, ch), X, Y, S); else if (ch === 'G') blit(c, gateTile(), X, Y, S); else if (ch === 'e') blit(c, doorTile(), X, Y, S);
      if (G.items[i]) itemArt(c, G.items[i], X, Y, S);
    }
    for (const b of G.bombs) if (!b.air && Math.round(b.y) === y) bombArt(c, (b.x + 0.5) * S, (b.y + 0.5) * S, S, G.players[b.o] ? G.players[b.o].c : 0, b.fuse, b.pop > 0 ? b.z : 0, b.pierce ? 1 : b.rub ? 2 : 0);
    for (const p of G.players) if (Math.round(p.y) === y && !p.z) playerArt(c, p, S, t, fx);
  }
  if (G.t !== undefined) for (const z of trains(G)) if (z.run) for (let k = -1; k <= 1; k++) blit(c, trainTile(k === z.dir), (z.x + k + 0.5) * S, (z.y + 0.35) * S, S, 8, 10, z.dir < 0);
  /* Tunneldach verdeckt alles darunter, nur Feuer schlägt durch */
  for (let i = 0; i < N; i++) if (G.grid[i] === 'T') { blit(c, roofTile(G.theme, ...tunnelSides(G, i)), ...mid(i), S); if (G.flames[i]) { c.globalAlpha = 0.65; flameArt(c, ...mid(i), S, G.flames[i], t); c.globalAlpha = 1; } }
  if (fx && fx.me >= 0) { const p = G.players[fx.me]; if (p && (p.alive || p.box) && G.grid[cellOf(p)] === 'T') arrow(c, (p.x + 0.5) * S, (p.y + 0.35) * S, S); }
  for (const p of G.players) if (p.z && (p.alive || p.box)) playerArt(c, p, S, t, fx);
  for (const b of G.bombs) if (b.air) bombArt(c, (b.x + 0.5) * S, (b.y + 0.5) * S, S, G.players[b.o] ? G.players[b.o].c : 0, b.fuse, b.z, b.pierce ? 1 : b.rub ? 2 : 0);
  if (G.dark) darkness(c, G, S, fx);
}
function trainTile(head) { return spr('train' + head, 16, 20, P => { P('#c83028', 0, 2, 16, 14); P('#f06048', 0, 2, 16, 2); P('#801810', 0, 13, 16, 3); P(INK, 0, 16, 16, 1); P('#f8d030', 0, 10, 16, 2); for (const x of [2, 9]) { P('#a0e0f8', x, 5, 5, 4); P('#ffffff', x, 5, 5, 1); } for (const x of [2, 10]) P('#303038', x, 16, 4, 3); if (head) { P(INK, 15, 2, 1, 14); P('#f8f8a0', 13, 11, 2, 2); } }, null); }
/* Dunkle Karte: Licht nur um die eigene Figur, um Feuer und um Bomben, in groben Stufen */
function darkness(c, G, S, fx) {
  const me = fx && G.players[fx.me]; if (me && !me.alive) return; const L = [];
  if (me) L.push([me.x, me.y, 3]); else for (const p of G.players) if (p.alive) L.push([p.x, p.y, 2.2]);
  for (const i in G.flames) L.push([i % W, i / W | 0, 2]); for (const b of G.bombs) L.push([b.x, b.y, 1.1]);
  const h = S / 2; for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) { let m = 0; for (const [a, b, q] of L) m = Math.max(m, q + 0.6 - Math.hypot(x / 2 - 0.25 - a, y / 2 - 0.25 - b)); const k = m <= 0 ? 0.94 : m < 0.6 ? 0.6 : m < 1.1 ? 0.3 : 0; if (k) { c.fillStyle = `rgba(8,4,24,${k})`; const X = Math.floor(x * h), Y = Math.floor(y * h); c.fillRect(X, Y, Math.floor((x + 1) * h) - X, Math.floor((y + 1) * h) - Y); } }
}
function arrow(c, x, y, S) { blit(c, spr('arrow', 9, 7, P => { for (let i = 0; i < 4; i++) P('#ffffff', 1 + i, 1 + i, 7 - i * 2, 1); }, INK), x, y, S); }
/* Ausgeschieden: ein Pappkästchen in der eigenen Farbe, mit Augen im Schlitz und zwei Füßen */
function boxSprite(k, dir, step) {
  return spr('box' + k + dir + step, 18, 18, P => {
    const C = CREW[k], e = '#f8f8f8', f = { l: -2, r: 2 }[dir] || 0;
    P(C.dark, 4, step === 1 ? 14 : 15, 3, 2); P(C.dark, 11, step === 2 ? 14 : 15, 3, 2);
    P(C.main, 2, 3, 14, 12); P(C.light, 2, 3, 14, 2); P(C.dark, 2, 13, 14, 2); P(C.dark, 14, 5, 2, 8); P(C.dark, 8, 3, 2, 2);
    if (dir !== 'u') { P(INK, 4 + f / 2, 7, 10, 4); P(e, 6 + f, 8, 2, 2); P(e, 10 + f, 8, 2, 2); } else P(C.dark, 5, 8, 6, 1);
  }, INK);
}
function boxArt(c, p, S, t, fx) {
  if (p.sink > 0.5) return;
  const x = (p.x + 0.5) * S, step = p.mv ? 1 + (t * 9 | 0) % 2 : 0, y = (p.y + 0.48 - (p.z || 0)) * S - (step === 1 ? S / 16 : 0);
  blit(c, boxSprite(p.c, p.dir, step), x, y, S * 0.84);
  if (fx && fx.me === p.i) arrow(c, x, y - S * 0.7, S);
}
/* Katapult-Wippe über drei Felder: fester Bock in der Mitte, gestreiftes Brett, Tritt an jedem Ende. tilt 1 = linke/obere Seite unten */
function sawArt(c, ch, x, y, s, tilt) {
  const side = ch === '(';
  blit(c, spr('saw' + ch + tilt, side ? 48 : 16, side ? 16 : 48, P => {
    if (side) { const Y = i => 5 + Math.round(tilt * (24 - i) / 6); P('rgba(16,8,24,.3)', 2, 13, 44, 2);
      for (let i = 0; i < 8; i++) { P(INK, 23 - i, 7 + i, 2 + i * 2, 1); if (i > 1) P('#7880a0', 24 - i, 7 + i, i * 2, 1); } P(INK, 15, 15, 18, 1); P('#c0c8d8', 21, 11, 2, 3);
      for (let i = 1; i < 47; i++) { P(INK, i, Y(i) - 1, 1, 6); P(i % 8 < 4 ? '#f8f0d8' : '#28a890', i, Y(i), 1, 3); P('#186858', i, Y(i) + 3, 1, 1); }
      for (const i of [3, 35]) { const h = Y(i + 5) - 4; P(INK, i, h, 10, 4); P('#f8c020', i + 1, h + 1, 8, 2); P('#f8f0a0', i + 1, h + 1, 8, 1); }
      P(INK, 21, 4, 6, 6); P('#f85848', 22, 5, 4, 4); P('#f8a090', 22, 5, 2, 1);
    } else { P('rgba(16,8,24,.3)', 5, 4, 9, 43); P(INK, 0, 18, 16, 13); P('#7880a0', 1, 19, 14, 11); P('#c0c8d8', 1, 19, 14, 2); P('#485070', 1, 28, 14, 2);
      for (let i = 1; i < 47; i++) { const up = tilt * (i - 24) > 8 ? 1 : 0, dn = tilt * (24 - i) > 8 ? 1 : 0, a = 3 + dn - up, w = 10 - 2 * dn + 2 * up; P(INK, a, i, w, 1); if (i > 1 && i < 46) P(i % 8 < 4 ? (dn ? '#c8c0a8' : '#f8f0d8') : (dn ? '#1c8070' : '#28a890'), a + 1, i, w - 2, 1); }
      for (const i of [3, 35]) { P(INK, 3, i, 10, 10); P('#f8c020', 4, i + 1, 8, 8); P('#f8f0a0', 4, i + 1, 8, 1); }
      P(INK, 5, 21, 6, 6); P('#f85848', 6, 22, 4, 4); P('#f8a090', 6, 22, 2, 1); }
  }, null), x, y, s);
}
/* Seite mit Gewicht ist unten, die andere oben */
function sawTilt(G, i) { const on = c => c >= 0 && (G.players.some(p => (p.alive || p.box) && !p.air && !p.z && cellOf(p) === c) || !!bombAt(G, c)), o = sawOther(G.grid, i), a = on(i), b = on(o); return a === b ? (a ? 0 : '(n'.includes(G.grid[i]) ? 1 : -1) : a ? 1 : -1; }
function playerArt(c, p, S, t, fx) {
  const X = (p.x + 0.5) * S, Y = (p.y + 0.9) * S;
  if (!p.alive) { if (p.dead < 1.1) critter(c, p.c, X, Y - Math.sin(Math.min(1, p.dead * 1.4) * Math.PI) * S * 0.8, S, { dizzy: true, t, dir: 'd' }); else if (p.box) boxArt(c, p, S, t, fx); return; }
  if (p.sink) { const k = 1 - p.sink; if (k > 0.1) critter(c, p.c, X, Y - S * (1 - k) * 0.3, S * k, { t, dir: 'd', noShadow: true }); return; }
  if (p.inv && (t * 16 | 0) % 2) return;
  if (p.z) blit(c, sprites.get('shadow') || spr('shadow', 14, 4, P => P('rgba(16,8,24,.35)', 0, 0, 14, 4)), X, Y, S);
  critter(c, p.c, X, Y - p.z * S, S, { dir: p.stun ? 'd' : p.dir, walk: p.mv ? t * 30 : undefined, t, dizzy: p.stun, noShadow: !!p.z });
  if (p.shield) { c.strokeStyle = '#58f8d8'; c.lineWidth = Math.max(2, S / 16); c.strokeRect(Math.round(X - S * 0.5), Math.round(Y - S * 1.15), S, Math.round(S * 1.2)); }
  if (p.curse) for (let i = 0; i < 3; i++) { const a = (t * 8 | 0) * 0.8 + i * 2.1, q = Math.round(S / 8); c.fillStyle = '#c868f8'; c.fillRect(Math.round(X + Math.cos(a) * S * 0.45), Math.round(Y - S * (1.2 - Math.sin(a) * 0.12)), q, q); }
  if (fx && fx.me === p.i && fx.meT > 0) arrow(c, X, Y - S * 1.65 + ((t * 5 | 0) % 2) * S * 0.1, S);
}
function drawFrame(c, th, S) {
  const T = THEMES[th], p = Math.round(S * 0.3), u = Math.max(1, Math.round(S / 16)); c.fillStyle = INK; c.fillRect(-p - u, -p - u, W * S + 2 * (p + u), H * S + 2 * (p + u)); c.fillStyle = T.rim; c.fillRect(-p, -p, W * S + p * 2, H * S + p * 2); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-p, -p, W * S + p * 2, u); c.fillStyle = T.rimd; c.fillRect(-p, H * S + p - 2 * u, W * S + p * 2, 2 * u); c.fillRect(-u, -u, W * S + 2 * u, H * S + 2 * u);
}
function mapThumb(map) { return sized(map, () => drawThumb(map)); }
function drawThumb(map) {
  const cv = document.createElement('canvas'), S = 16; cv.width = S * W; cv.height = S * H; const c = cv.getContext('2d');
  const G = { grid: [], theme: map.theme, items: {}, flames: {}, bombs: [], players: [], sd: -1, rev: false }, s = map.rows.join('');
  for (let i = 0; i < N; i++) { let ch = s[i]; if (ch >= '1' && ch <= '5') ch = '.'; if (ch === '?') ch = (i * 7 + (i / 5 | 0)) % 9 < 7 ? 'x' : '.'; if (ch === 'g' && i % 2) ch = 'G'; if (WI[ch]) ch = 'x'; if (FI[ch]) { G.items[i] = FI[ch]; ch = '.'; } G.grid.push(ch); }
  drawBoard(c, G, S, 0);
  if (map.dark) { c.fillStyle = 'rgba(8,4,24,.62)'; for (let i = 0; i < N; i++) if (Math.hypot(i % W - (W - 1) / 2, (i / W | 0) - (H - 1) / 2) > 2.6) c.fillRect((i % W) * S, (i / W | 0) * S, S, S); }
  return cv;
}
function portrait(k, px, o = {}) {
  const cv = document.createElement('canvas'), m = Math.max(1, Math.ceil(px * 2 / 24)); cv.width = cv.height = 24 * m; cv.className = 'px';
  critter(cv.getContext('2d'), k, 12 * m, 23 * m, 16 * m, { t: 1, noShadow: true, ...o }); return cv;
}

/* Funken als kleine Quadrate */
class Sparks {
  constructor() { this.p = []; this.shake = 0; this.flash = []; }
  add(x, y, n, cols, v, life, fall) { if (this.p.length > 220) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.3 + Math.random() * 0.7); this.p.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.3, l: life * (0.6 + Math.random() * 0.4), m: life, c: cols[Math.random() * cols.length | 0], f: fall ? 9 : 2 }); } }
  event(e, G) {
    const [, type, x, y, a] = e, P = G.players[a] || G.players[0], C = CREW[P.c];
    if (type === 'boom') { this.add(x, y, 8, [C.fx, '#f8d030', '#fff'], 5, 0.5); this.shake = Math.min(1, this.shake + 0.35); }
    if (type === 'die') this.add(x, y, 18, [C.main, C.light, '#fff'], 6, 0.9, 1);
    if (type === 'fall') { this.add(x, y + 0.3, 5, ['#c8b8b8', '#f0f0f0'], 2.5, 0.35); this.shake = Math.max(this.shake, 0.3); }
    if (type === 'item' || type === 'itch') { this.add(x, y, 6, ['#fff', '#f8d030'], 3, 0.4); const s = ITEMS[a]; if (s) this.flash.push({ x, y, s, l: 1.2 }); }
    if (type === 'port' || type === 'jump' || type === 'land') this.add(x, y, 8, type === 'port' ? ['#28b8a8', '#a0f8e8'] : ['#f8f0d8', '#c8b898'], 3, 0.4);
    if (type === 'shield') this.add(x, y, 12, ['#58f8d8', '#fff'], 4, 0.5);
    if (type === 'vent') { this.add(x, y, 10, ['#f8f8f8', '#f8a030'], 4, 0.5); }
    if (type === 'train') this.shake = 1;
    if (type === 'crate') this.add(x, y, 8, ['#f8f0d8', '#c8b898'], 3, 0.4);
    if (type === 'back') { this.add(x, y, 16, ['#58f8d8', '#fff', C.main], 5, 0.7); this.flash.push({ x, y, s: 'Zurück!', l: 1.4 }); }
    if (type === 'clank') this.add(x, y, 6, ['#c8d8e0', '#f8d030'], 3.5, 0.4);
    if (type === 'bonk') this.add(x, y - 0.5, 8, ['#f8d030', '#fff'], 3, 0.5);
  }
  step(dt) { this.shake = Math.max(0, this.shake - dt * 3); for (const p of this.p) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy = p.vy * 0.95 + p.f * dt; } this.p = this.p.filter(p => p.l > 0); for (const f of this.flash) { f.l -= dt; f.y -= dt * 0.7; } this.flash = this.flash.filter(f => f.l > 0); }
  draw(c, S) {
    const u = Math.max(1, Math.round(S / 16)); for (const p of this.p) { const q = u * (p.l > p.m * 0.4 ? 2 : 1); c.fillStyle = p.c; c.fillRect(Math.round((p.x + 0.5) * S / u) * u, Math.round((p.y + 0.5) * S / u) * u, q, q); }
    c.textAlign = 'center'; c.font = `400 ${Math.max(16, S * 0.56)}px "VT323", monospace`; c.lineJoin = 'miter';
    for (const f of this.flash) { const X = Math.min(W * S - S * 2, Math.max(S * 2, (f.x + 0.5) * S)); c.lineWidth = S * 0.14; c.strokeStyle = INK; c.strokeText(f.s, X, f.y * S - S * 0.2); c.fillStyle = '#fff'; c.fillText(f.s, X, f.y * S - S * 0.2); }
  }
}
