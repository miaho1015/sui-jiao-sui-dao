// 大螢幕的聲音：音效和電音都是現場合成，沒有外部音檔，旋律是這個遊戲自己的。
// 四段音樂：組隊（輕）→ 倒數（往上推）→ 比賽（燈滅就 drop，最後衝刺升 key 加速）→ 頒獎（派對）。
const Sound = {
  on: true, tunes: true, vol: .5, ctx: null, mode: '', at: 0, step: 0, key: 0, rose: null,
  wake() { if (!this.ctx) this.build(new AudioContext()); this.ctx.resume?.(); },
  build(c) {
    this.ctx = c; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.out = c.createGain(); this.out.gain.value = this.level();
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; const soft = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x) * 1.0; cv[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)); } soft.curve = cv; this.out.connect(lim).connect(soft).connect(c.destination);
    const b = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 殘響：衰減的雜訊；回聲：附點八分
    const n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.bus = G(1, this.out); this.tune = G(this.tunes ? 1 : 0, this.bus);                       // 音樂總開關
    const rev = c.createConvolver(); rev.buffer = ir; rev.connect(G(.3, this.tune)); this.rev = G(1, rev);
    const sr = c.createDelay(1); sr.delayTime.value = .17; sr.connect(G(.45, sr)); sr.connect(G(.35, this.out)); this.sfxRev = sr;
    const dl = this.dl = c.createDelay(1); dl.delayTime.value = .33; const cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 500; dl.connect(cut); cut.connect(G(.38, dl)); cut.connect(G(.5, this.tune)); this.echo = G(1, dl);
    this.kit = G(1, this.tune);
    this.pump = G(1, G(1.55, this.tune)); this.pump.connect(G(.22, this.rev));   // 大鼓每下都把合成器壓下去再彈回來
  },
  /** 音量拉桿 0 到 1，預設一半；耳朵對音量的感覺是平方關係 */
  level() { return this.on ? this.vol ** 2 * 1.5 : 0; },
  setVol(v) { this.vol = v; this.out?.gain.setTargetAtTime(this.level(), this.ctx.currentTime, .03); },
  toggle() { this.on = !this.on; this.out?.gain.setTargetAtTime(this.level(), this.ctx.currentTime, .02); return this.on; },
  toggleTunes() { this.tunes = !this.tunes; if (this.tune) this.tune.gain.setTargetAtTime(this.tunes ? 1 : 0, this.ctx.currentTime, .08); return this.tunes; },

  /* ---------- 音色 ---------- */
  tone(f, at, len, { type = 'triangle', vol = .3, to = f, out = this.out } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len); return g;
  },
  hiss(at, len, freq, vol, type = 'highpass', out = this.out, q = .7) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + len); return g;
  },
  /** 好幾支微微走音的鋸齒波疊在一起，再用濾波器掃一下，就是電音主奏的厚度 */
  saw(notes, at, len, { vol = .1, cut = 5000, from = cut * 1.8, spread = 11, voices = 2, type = 'sawtooth', q = 1, echo = 0 } = {}) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(Math.min(16000, from), at); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .5), at + len);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.setValueAtTime(vol, at + len * .55); g.gain.exponentialRampToValueAtTime(.001, at + len);
    for (const n of [].concat(notes)) for (let i = 0; i < voices; i++) { const o = c.createOscillator(); o.type = type; o.frequency.value = this.hz(n); o.detune.value = voices > 1 ? (i / (voices - 1) - .5) * 2 * spread : 0; o.connect(f); o.start(at); o.stop(at + len + .01); }
    f.connect(g).connect(this.pump); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); }
  },
  hz(n) { return 440 * 2 ** ((n + this.key - 69) / 12); },
  kick(at, v = 1, len = .34) {
    this.tone(165, at, len, { type: 'sine', vol: .95 * v, to: 44, out: this.kit }); this.hiss(at, .012, 3000, .25 * v, 'highpass', this.kit);
    const p = this.pump.gain; p.setValueAtTime(1 - .78 * v, at); p.linearRampToValueAtTime(1, at + .2);
  },
  clap(at, v = 1) { for (const d of [0, .011, .023]) this.hiss(at + d, .05, 1700, .5 * v, 'bandpass', this.kit, .8); const g = this.hiss(at + .03, .2, 2300, .5 * v, 'bandpass', this.kit, .8); g.connect(this.rev); },
  hat(at, v, open) { this.hiss(at, open ? .17 : .045, open ? 7000 : 8500, v * 2.1, 'highpass', this.kit); },
  crash(at, v = .3) { const g = this.hiss(at, 1.9, 5200, v, 'highpass', this.kit); g.connect(this.rev); },
  /** 鑼：幾個不成比例的泛音，台味來源 */
  gong(at, v = .16) { for (const [m, a] of [[1, 1], [1.48, .7], [2.13, .55], [2.91, .4], [3.77, .3]]) this.tone(196 * m * 1.03, at, 1.5 / Math.sqrt(m), { type: 'sine', vol: v * a, to: 196 * m * .97, out: this.kit }).connect(this.rev); },

  /* ---------- 樂譜：Am F C G，主旋律用五聲音階 ---------- */
  CH: [[57, 60, 64, 69], [53, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67]], ROOT: [33, 29, 36, 31],
  HOOK: [
    { 0: 76, 3: 79, 6: 81, 8: 79, 10: 76, 12: 74, 14: 76 }, { 0: 72, 3: 74, 6: 76, 8: 74, 10: 72, 12: 69, 14: 72 },
    { 0: 76, 3: 79, 6: 81, 8: 84, 10: 81, 12: 79, 14: 76 }, { 0: 74, 3: 76, 6: 79, 8: 76, 11: 74, 13: 71, 14: 74 },
    { 0: 81, 2: 81, 3: 84, 6: 81, 8: 79, 10: 76, 12: 79, 14: 81 }, { 0: 81, 3: 79, 6: 76, 8: 74, 10: 72, 12: 74, 14: 76 },
    { 0: 79, 2: 79, 3: 81, 6: 84, 8: 86, 10: 84, 12: 81, 14: 79 }, { 0: 74, 2: 76, 4: 79, 6: 81, 8: 83, 10: 86, 12: 88, 14: 86 },
  ],
  /** 每個畫格呼叫：把接下來四分之一秒內的音排進去。換段落時從第一拍重來 */
  play(mode, bpm, voice) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (this.mode !== mode) { this.mode = mode; this.step = 0; this.at = t + .03; this.key = 0; }
    if (this.at < t - .3) { this.step = (this.step + 15) & ~15; this.at = t + .03; }   // 分頁睡著回來，從小節頭接上
    while (this.at < t + .25) { const s = 60 / bpm / 4, at = Math.max(t, this.at), i = this.step++, k = i % 16, bar = i >> 4; if (!k) this.dl.delayTime.setValueAtTime(s * 3, at); voice.call(this, at, k, bar, s, i); this.at += s; }
  },
  /** 組隊：不搶主持人的聲音，隊伍越多層次越多 */
  lobby(teams) {
    if (this.mode !== 'lobby') this.bus?.gain.setTargetAtTime(1, this.ctx.currentTime, .05);
    this.play('lobby', 122, (at, k, bar, s) => {
      const c = bar % 4, n = this.ROOT[c];
      if (k % 4 === 0) this.kick(at, .42); if (k % 4 === 2) this.hat(at, .05, true);
      if (k % 4 === 2 || k % 8 === 7) this.saw(n + 12, at, s * 1.6, { vol: .13, cut: 420, from: 900, voices: 2, spread: 6 });
      if ([0, 3, 6, 10, 13].includes(k)) this.saw(this.CH[c], at, s * 1.8, { vol: .026, cut: 2600, from: 4200, echo: .5 });
      if (teams > 2 && k % 8 === 4) this.clap(at, .3); if (teams > 4 && k % 2) this.hat(at, .03);
      if (teams > 5 && bar % 8 > 3 && this.HOOK[bar % 4][k]) this.saw(this.HOOK[bar % 4][k], at, s * 1.4, { vol: .03, cut: 2600, type: 'square', voices: 1, echo: .7 });
    });
  },
  /** 倒數：雜訊和鋸齒波一路往上推、小鼓越打越密，燈滅前留一口氣 */
  rise(ms, round) {
    if (!this.ctx || this.rose === round || ms > 5200 || ms < 900) return; this.rose = round; this.mode = 'rise'; this.key = 0;
    const c = this.ctx, t = c.currentTime + .02, end = t + ms / 1000 - .22, L = end - t;
    const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(8500, end); g.gain.setValueAtTime(.01, t); g.gain.exponentialRampToValueAtTime(.34, end - .02); g.gain.linearRampToValueAtTime(0, end); n.connect(f).connect(g).connect(this.tune); g.connect(this.rev); n.start(t); n.stop(end + .02);
    for (const [m, d] of [[45, -9], [45, 9], [52, 4], [57, -5]]) { const o = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(this.hz(m), t); o.frequency.exponentialRampToValueAtTime(this.hz(m + 12), end); l.type = 'lowpass'; l.frequency.setValueAtTime(250, t); l.frequency.exponentialRampToValueAtTime(6000, end); a.gain.setValueAtTime(.008, t); a.gain.exponentialRampToValueAtTime(.06, end - .02); a.gain.linearRampToValueAtTime(0, end); o.connect(l).connect(a).connect(this.tune); o.start(t); o.stop(end + .02); }
    for (let x = 0; x < L - .02;) { const p = x / L; this.hiss(t + x, .09, 1500 + p * 1500, .05 + .2 * p * p, 'bandpass', this.kit, .8); if (p < .55 && !(Math.round(x / .43) % 1)) this.tone(150, t + x, .2, { type: 'sine', vol: .4, to: 50, out: this.kit }); x += p < .5 ? .43 : p < .75 ? .215 : .107; }
  },
  /** 比賽：p 是領先隊進度。一開始就 drop，過半加琶音，剩四分之一升兩個半音 */
  drums(p) {
    if (this.mode !== 'race') this.bus?.gain.setTargetAtTime(.74, this.ctx.currentTime, .01);
    const hot = p > .75, mid = p > .4;
    this.play('race', 138 + 14 * Math.min(1, p) ** 2, (at, k, bar, s, i) => {
      if (k === 0 && hot && !this.key) { this.key = 2; this.crash(at, .3); this.gong(at, .14); }
      const c = bar % 4, n = this.ROOT[c], fill = bar % 4 === 3 && k >= 12;
      if (k % 4 === 0) this.kick(at); else if (fill && k % 2 === 0) this.kick(at, .6, .2);
      if (k % 8 === 4) this.clap(at); if (fill) this.hiss(at, .08, 2200, .12 + (k - 12) * .05, 'bandpass', this.kit, .8);
      if (k % 4 === 2) this.hat(at, .15, true); this.hat(at, k % 2 ? .05 : .08); if (hot && k % 4 === 3) this.hat(at, .1);
      if (k === 0 && bar && bar % 8 === 0) { this.crash(at, .24); this.gong(at, .1); }
      // 滾動低音：避開大鼓，八度跳
      if (k % 4) this.saw(n + (k % 4 === 3 ? 24 : 12), at, s * .95, { vol: .14, cut: hot ? 1300 : 850, from: hot ? 3200 : 2100, voices: 2, spread: 7, q: 5 });
      this.saw(n, at, s * .9, { vol: k % 4 ? .16 : .05, cut: 240, from: 300, voices: 1, type: 'triangle' });
      if ([0, 3, 6, 8, 11, 14].includes(k)) this.saw(this.CH[c], at, s * 1.7, { vol: hot ? .042 : .034, cut: 6500, from: 12000, spread: 16 });
      const h = this.HOOK[bar % 8][k]; if (h) { this.saw(h, at, s * 2, { vol: .085, cut: 7500, from: 14000, spread: 14, voices: 3, echo: .35 }); if (hot) this.saw(h + 12, at, s * 1.6, { vol: .03, cut: 7000, voices: 1, type: 'square' }); }
      if (mid) this.saw(this.CH[c][[0, 2, 1, 3][i % 4]] + 24, at, s * .8, { vol: .022, cut: 5000, voices: 1, type: 'square', echo: .5 });
    });
  },
  /** 頒獎：同一段主旋律換成開心的大調和弦 */
  party() {
    if (this.mode !== 'party') this.bus?.gain.setTargetAtTime(.9, this.ctx.currentTime, .05);
    this.play('party', 128, (at, k, bar, s) => {
      if (bar < 1) return; const c = [1, 3, 2, 0][bar % 4], n = this.ROOT[c];
      if (k % 4 === 0) this.kick(at, .75); if (k % 8 === 4) this.clap(at, .7); if (k % 4 === 2) this.hat(at, .1, true); if (k % 2) this.hat(at, .04); if (!k && bar % 8 === 1) this.crash(at, .2);
      if (k % 4 === 2 || k % 8 === 7) this.saw(n + 12, at, s * 1.5, { vol: .2, cut: 800, from: 2000, voices: 2, q: 3 });
      if ([0, 3, 6, 10, 12].includes(k)) this.saw(this.CH[c], at, s * 1.9, { vol: .034, cut: 4200, from: 8500, spread: 15, echo: .2 });
      const h = this.HOOK[[2, 3, 6, 4][bar % 4]][k]; if (h) this.saw(h, at, s * 1.8, { vol: .07, cut: 4800, from: 10000, spread: 13, voices: 3, echo: .4 });
    });
  },

  /* ---------- 音效 ---------- */
  light() { if (this.ctx) { const t = this.ctx.currentTime; this.tone(440, t, .24, { type: 'square', vol: .17 }); this.tone(110, t, .3, { type: 'sine', vol: .5, to: 55 }); } },
  go() {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.mode = ''; this.key = 0; this.tone(880, t, .6, { type: 'square', vol: .16 }).connect(this.sfxRev); this.tone(95, t, 1.3, { type: 'sine', vol: .45, to: 28 });
    this.hiss(t, 1.8, 4200, .3).connect(this.sfxRev); if (this.tunes) this.gong(t, .2);
  },
  finish() {
    if (!this.ctx) return; const t = this.ctx.currentTime; [69, 72, 76, 81, 84, 88].forEach((n, i) => this.tone(this.hz(n), t + i * .07, i === 5 ? 1.2 : .2, { type: 'square', vol: .13 }).connect(this.sfxRev)); this.hiss(t, 2.2, 3800, .32).connect(this.sfxRev); this.tone(90, t, 1, { type: 'sine', vol: .6, to: 30 });
  },
  cross() { if (this.ctx) { const t = this.ctx.currentTime; this.tone(this.hz(81), t, .28, { type: 'square', vol: .1, to: this.hz(88) }).connect(this.sfxRev); } },
  fanfare() { if (!this.ctx) return; this.key = 0; this.mode = ''; const t = this.ctx.currentTime; [[60, 0], [64, .15], [67, .3], [72, .45], [71, .7], [72, .88]].forEach(([n, d], i) => { for (const k of i > 3 ? [0, 4, 7, 12] : [0, 4, 7]) this.tone(this.hz(n + k), t + d, i === 5 ? 1.1 : .2, { type: 'sawtooth', vol: .085 }).connect(this.sfxRev); }); this.hiss(t + .88, 2, 4000, .25).connect(this.sfxRev); },
};
