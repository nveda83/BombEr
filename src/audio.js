/* ===== Musik und Geräusche, live erzeugt ===== */
const Snd = {
  ac: null, on: true, music: true, next: 0, step: 0, playing: false,
  init() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    try { const A = window.AudioContext || window.webkitAudioContext; this.ac = new A(); this.m = this.ac.createGain(); this.m.gain.value = 0.5; const k = this.ac.createDynamicsCompressor(); this.m.connect(k); k.connect(this.ac.destination);
      const n = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n; } catch (e) { this.ac = null; } },
  tone(f, t, l, v, type = 'square', f2) { const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + l); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + l); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + l + 0.02); },
  noise(t, l, v, f, type = 'lowpass') { const s = this.ac.createBufferSource(), g = this.ac.createGain(), q = this.ac.createBiquadFilter(); s.buffer = this.nb; q.type = type; q.frequency.setValueAtTime(f, t); if (type === 'lowpass') q.frequency.exponentialRampToValueAtTime(80, t + l); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + l); s.connect(q); q.connect(g); g.connect(this.m); s.start(t, Math.random() * 0.4, l + 0.05); },
  fx(n) { if (!this.on || !this.ac) return; const t = this.ac.currentTime, T = (...a) => this.tone(...a);
    if (n === 'boom') { this.noise(t, 0.5, 0.8, 1400); T(150, t, 0.35, 0.5, 'sine', 40); this.noise(t + 0.08, 0.25, 0.12, 5000, 'highpass'); }
    if (n === 'put') T(220, t, 0.09, 0.2, 'triangle', 130);
    if (n === 'item') [660, 880, 1320].forEach((f, i) => T(f, t + i * 0.055, 0.1, 0.12));
    if (n === 'itch') [500, 420, 350, 280].forEach((f, i) => T(f, t + i * 0.07, 0.1, 0.12, 'sawtooth'));
    if (n === 'die') { T(700, t, 0.5, 0.22, 'square', 90); }
    if (n === 'kick') T(180, t, 0.12, 0.3, 'triangle', 420);
    if (n === 'shield') T(900, t, 0.3, 0.2, 'triangle', 300);
    if (n === 'train') { T(520, t, 0.35, 0.14); T(660, t, 0.35, 0.12); this.noise(t + 0.1, 0.8, 0.35, 700); }
    if (n === 'vent') this.noise(t, 0.3, 0.15, 4000, 'highpass');
    if (n === 'crate') T(160, t, 0.1, 0.25, 'triangle', 80);
    if (n === 'back') [392, 523, 784].forEach((f, i) => T(f, t + i * 0.08, 0.14, 0.16));
    if (n === 'throw') T(300, t, 0.16, 0.16, 'square', 700);
    if (n === 'jump') T(240, t, 0.4, 0.2, 'square', 900);
    if (n === 'land') T(200, t, 0.1, 0.25, 'triangle', 90);
    if (n === 'bonk') { T(420, t, 0.08, 0.2); T(300, t + 0.09, 0.12, 0.2); }
    if (n === 'clank') { T(1500, t, 0.08, 0.12); T(1100, t + 0.05, 0.12, 0.1); }
    if (n === 'port') T(300, t, 0.3, 0.15, 'sine', 1400);
    if (n === 'fall') this.noise(t, 0.12, 0.3, 500);
    if (n === 'alarm') for (let i = 0; i < 4; i++) T(i % 2 ? 620 : 820, t + i * 0.16, 0.15, 0.18);
    if (n === 'count') T(520, t, 0.13, 0.2); if (n === 'go') T(1040, t, 0.35, 0.22);
    if (n === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T(f, t + i * 0.12, 0.2, 0.16));
    if (n === 'tap') T(740, t, 0.05, 0.08); },
  /* eigene kleine Melodie: Jahrmarkt-Polka in d-Moll, 8 Takte */
  mel: '9.c.e.c.|9.8.9...|7.a.c.a.|7.5.7...|5.9.c.9.|a.9.7.5.|8.b.e.b.|c.b.9.8.',
  tickMusic() { if (!this.ac || !this.playing || !this.music || this.ac.state !== 'running') return;
    const sp = 60 / (this.fast ? 172 : 138) / 2; if (this.next < this.ac.currentTime) this.next = this.ac.currentTime + 0.05;
    const m = this.mel.split('|'), nf = (n, o) => 220 * Math.pow(2, (n - 9) / 12 + o), b = [9, 9, 7, 7, 5, 10, 4, 9];
    while (this.next < this.ac.currentTime + 0.2) { const s = this.step++ % 64, bar = s >> 3, q = s % 8, t = this.next, ch = m[bar][q], rep = Math.floor(this.step / 64) % 2;
      if (ch !== '.') this.tone(nf(parseInt(ch, 16), rep ? 1 : 0), t, sp * 1.5, 0.055, rep ? 'square' : 'sawtooth');
      if (q % 2 === 0) this.tone(nf(b[bar] + (q === 4 ? -5 : 0), -2), t, sp * 1.4, 0.2, 'triangle'); else { for (const k of [0, 3, 7]) this.tone(nf(b[bar] + k, 0), t, sp * 0.5, 0.018, 'square'); this.noise(t, 0.04, 0.06, 6000, 'highpass'); }
      if (q === 4) this.noise(t, 0.09, 0.1, 2200, 'bandpass'); this.next += sp; } },
};
setInterval(() => Snd.tickMusic(), 60);
