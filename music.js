// 小島背景音樂：瀏覽器現場彈的原創烏克麗麗小曲，沒有音樂檔。預設關著，按「音樂」才會響。
const Music = (() => {
  let ctx, out, on = false, held = false, step = 0, next = 0, timer;
  const hz = m => 440 * 2 ** ((m - 69) / 12), BEAT = 60 / 104 / 2;
  const CH = [[60, 64, 67, 72], [57, 64, 69, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 72], [64, 67, 71, 76], [65, 69, 72, 77], [67, 71, 74, 77]];
  const LEAD = [76, 0, 79, 0, 81, 79, 0, 76, 0, 0, 72, 74, 76, 0, 0, 0, 77, 0, 81, 0, 84, 81, 0, 77, 79, 0, 0, 74, 71, 0, 74, 0, 76, 0, 79, 0, 84, 83, 0, 79, 0, 0, 76, 79, 83, 0, 0, 0, 81, 0, 77, 0, 74, 77, 0, 81, 79, 0, 77, 0, 74, 0, 71, 0];
  const pluck = (m, t, v, d = .5) => { const o = ctx.createOscillator(), p = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'triangle'; p.type = 'sine'; o.frequency.value = hz(m); p.frequency.value = hz(m) * 2.003; f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(700, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(f); p.connect(f); f.connect(g); g.connect(out); o.start(t); p.start(t); o.stop(t + d); p.stop(t + d); };
  let nz; const shake = (t, v) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nz; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random(), .08); };
  function tick() { while (next < ctx.currentTime + .25) { const i = step % 64, c = CH[i >> 3], k = i % 8, sw = i % 2 ? BEAT * .18 : 0, t = next + sw; if ([0, 3, 4, 6, 7].includes(k)) c.forEach((m, j) => pluck(m, t + (k % 2 ? 3 - j : j) * .012, k ? .05 : .075, .42)); if (k === 0 || k === 4) pluck(c[0] - 24 + (k && 7), t, .16, .5); if (LEAD[i] && (step >> 6) % 2) pluck(LEAD[i], t, .12, .7); shake(t, k % 4 === 2 ? .07 : .025); step++; next += BEAT; } }
  function start() { if (!ctx) { ctx = new (window.AudioContext || webkitAudioContext)(); out = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = .55; out.connect(g); g.connect(ctx.destination); nz = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } ctx.resume(); next = Math.max(next, ctx.currentTime + .06); clearInterval(timer); timer = setInterval(tick, 80); }
  const stop = () => { clearInterval(timer); ctx && ctx.suspend(); }, sync = () => on && !held && !document.hidden ? start() : stop();
  document.addEventListener('visibilitychange', sync);
  return { toggle() { on = !on; sync(); return on; }, pause(v) { held = v; sync(); } };
})();
