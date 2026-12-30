// 單人版：整場都在這支手機上跑，不連主機。畫面在 solo3d.js，規則在 duel.js。
const G = DUEL.GOAL, saved = (() => { try { return JSON.parse(store.get('flag-duel')) || {}; } catch { return {}; } })();
let rival = DUEL.RIVALS.find((r) => r.id === saved.pick) || DUEL.RIVALS[0], mode = 'menu', d = null, startAt = 0, p = 0, q = 0, view = null, flat = false, top_ = 0, lamp = 0, asked = false, said = '', endAt = 0, lead = 0;
const clock = () => performance.now(), since = () => (clock() - startAt) / 1000, keep = () => store.set('flag-duel', JSON.stringify(saved));
const sh = new Shaker(() => { if (mode !== 'race' || since() < 0) return; d.hit(since()); if (view) view.kick = 1; });
sh.swipe(document.body);

/* ---------- 選單 ---------- */
$('rivals').append(...DUEL.RIVALS.map((r) => {
  const b = el('button'), L = livery(r.no); b.type = 'button'; b.dataset.id = r.id; b.style.cssText = `--c:${L.main};--on:${L.on};--g:${L.glow}`;
  b.append(el('i', '', r.no), el('b', '', r.name), el('em'), el('span', '', r.line)); b.onclick = () => { rival = r; saved.pick = r.id; keep(); menu(); }; return b;
}));
function menu() {
  mode = 'menu'; document.body.className = 'menu'; $('menu').hidden = false; $('hud').hidden = $('end').hidden = true; p = q = 0;
  for (const b of $('rivals').children) { const r = DUEL.RIVALS.find((x) => x.id === b.dataset.id), best = saved[r.id]?.best; b.setAttribute('aria-pressed', r === rival); b.children[2].textContent = best ? `最快 ${best.toFixed(2)} 秒` : r.level; }
  $('hint').textContent = `先揮滿 ${G} 下的人衝線。${isSecureContext ? '跳出視窗請選「允許」' : ''}`; $('rname').textContent = rival.name; $('race').style.setProperty('--g', livery(rival.no).glow); cars();
}
function cars() { if (view) { view.car('me', 1); view.car('rival', rival.no); view.conf.visible = false; } }
const how = () => (sh.sensor ? '握緊手機，左右狂搖' : '手指左右狂滑');

/* ---------- 比賽 ---------- */
async function start() {
  $('go').disabled = $('again').disabled = true; Sound.wake();
  if (!asked) { asked = true; $('go').textContent = '準備中'; await sh.enable(); }
  $('go').disabled = $('again').disabled = false; $('go').textContent = '開跑';
  try { lock ??= await navigator.wakeLock?.request('screen'); } catch {}
  d = new Duel(rival); mode = 'race'; startAt = clock() + DUEL.LEAD; p = q = 0; top_ = 0; lamp = 0; said = ''; lead = 0; cars(); if (view) { view.cut = true; view.scroll = 0; }
  document.body.className = 'race'; $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('call').className = ''; $('call').textContent = ''; $('gap').textContent = ''; $('gap').className = '';
}
let lock = null;
$('go').onclick = $('again').onclick = start; $('other').onclick = menu;
document.addEventListener('visibilitychange', () => { if (document.hidden) { lock = null; Sound.ctx?.suspend?.(); if (mode === 'race') menu(); } else if (Sound.ctx) Sound.ctx.resume?.(); });   // 比到一半切出去就不算，回來重選
const shout = (t) => { if (said === t) return; said = t; const c = $('call'); c.className = ''; c.textContent = t; void c.offsetWidth; c.className = 'pop'; };

function finish() {
  mode = 'end'; endAt = clock(); const won = d.winner === 'me', rec = saved[rival.id] ??= {}; const old = rec.best, fresh = won && (!old || d.time < old); if (won) { rec.wins = (rec.wins || 0) + 1; if (fresh) rec.best = d.time; keep(); }
  navigator.vibrate?.(won ? [120, 80, 120, 80, 240] : 300); if (won) { Sound.finish(); view?.burst(0, 1.75); } else Sound.cross();
  $('verdict').textContent = won ? (d.n - d.m < 6 ? '驚險奪旗！' : '搶旗成功！') : G - d.n < 8 ? '就差一點！' : '旗子被搶走了';
  $('story').textContent = won ? `${rival.name}還差 ${Math.max(1, Math.ceil(G - d.m))} 下才到。${fresh ? '\n' + (old ? `刷新自己的紀錄，快了 ${(old - d.time).toFixed(2)} 秒。` : '紀錄幫你記下來了。') : ''}` : `${rival.name}先衝線，你還差 ${G - d.n} 下。`;
  $('stats').replaceChildren(...[[won ? '你的秒數' : '對手秒數', d.time.toFixed(2)], ['平均每秒', (d.n / d.time).toFixed(1) + ' 下'], ['最快每秒', top_.toFixed(1) + ' 下']].map(([k, v]) => { const b = el('div'); b.append(el('dt', '', k), el('dd', '', v)); return b; }));
  $('count').textContent = $('gap').textContent = ''; $('how').textContent = won ? '旗子是你的了' : `${rival.name}先到`; shout(won ? '衝線！' : '慢一步');
  document.body.className = won ? 'won' : 'lost'; setTimeout(() => { if (mode === 'end') { $('hud').hidden = true; $('end').hidden = false; } }, 1900);
}

/* ---------- 每一格 ---------- */
$('lights').append(...Array.from({ length: LIGHTS }, () => el('i')));
function hud(t) {
  const ms = -t * 1000, on = t < .7; $('lights').hidden = !on; const k = lit(ms); if (k > lamp && ms > 0) Sound.light(); lamp = ms > 0 ? k : lamp;
  [...$('lights').children].forEach((x, i) => { x.className = ms <= 0 ? 'go' : i < k ? 'on' : ''; });
  $('mbar').style.transform = `scaleX(${Math.min(1, d.n / G)})`; $('rbar').style.transform = `scaleX(${Math.min(1, d.m / G)})`;
  $('count').textContent = t < 0 ? '' : Math.max(0, G - d.n); $('how').textContent = t < 0 ? `綠燈就開搖。${how()}` : t < 4 ? how() : '還差這麼多下';
  if (t < 0) return; const g = Math.round(d.n - d.m), G_ = $('gap'); G_.className = g > 0 ? 'up' : g < 0 ? 'down' : ''; G_.textContent = g > 0 ? `你領先 ${g} 下` : g < 0 ? `落後 ${-g} 下` : '並駕齊驅';
  const s = g > 1 ? 1 : g < -1 ? -1 : 0, m = Math.max(d.n, d.m) / G; if (t < .9) shout('衝！'); else if (m > .8 && said !== '最後衝刺') shout('最後衝刺'); else if (m <= .8 && s && lead && s !== lead) { said = ''; shout(s > 0 ? '超車！' : '被超車'); } if (s) lead = s;
}
let was = 0;
function frame(now) {
  const real = now - (was || now), dt = Math.min(.05, real / 1000); was = now; let pm = 0, pr = 0;
  if (mode === 'race') {
    const t = since(), hz = sh.hz(now); if (t > 0) { d.tick(t); top_ = Math.max(top_, t > 1.5 ? hz : 0); } pm = Math.min(1, hz / 8); pr = t > 0 ? Math.min(1, d.hz() / 8) : .25;
    const k = 1 - Math.exp(-dt * 6); p += (d.n / G - p) * k; q += (d.m / G - q) * k; hud(t);
    if (t < 0) Sound.rise(-t * 1000, startAt); else { if (!frame.go) { Sound.go(); navigator.vibrate?.(250); } Sound.drums(Math.max(d.n, d.m) / G); } frame.go = t >= 0; if (d.winner) finish();
  } else if (mode === 'end') {   // 贏家繼續滑過終點，輸家慢下來
    const t = (now - endAt) / 1000, me = d.winner === 'me', go = Math.exp(-t * .8) * .06; const push = (x, win, n) => (win ? Math.max(x, x + (1.004 - x) * (1 - Math.exp(-dt * 9)) * (x < 1 ? 1 : 0)) + go * dt * (x > .99 ? 1 : 0) : x + (Math.min(.988, n / G) - x) * (1 - Math.exp(-dt * 4)));
    p = push(p, me, d.n); q = push(q, !me, d.m); pm = me ? .9 : .1; pr = me ? .1 : .9; if (t > .8) Sound.party();
  } else { pm = .3; pr = .3; if (Sound.ctx) Sound.lobby(3); }
  const v = { mode, p, q, powMe: pm, powRival: pr, winner: d?.winner };
  if (view) { try { view.frame(dt, v); if (!view.pace(real)) drop(); } catch (e) { console.error(e); drop(); } } else if (flat) paint(v, now / 1000);
  requestAnimationFrame(frame);
}
/** 平面版：手機不支援立體畫面時用，兩條車道由左往右 */
function paint(v, t) {
  const [c, w, h] = fit($('cv')), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b0d26'); g.addColorStop(.42, '#4a1650'); g.addColorStop(.43, '#12152c'); g.addColorStop(1, '#0a0a1c'); c.fillStyle = g; c.fillRect(0, 0, w, h); const s = Math.min(150, w * .34), run = w - s - 30;
  for (const [k, x, no, pw] of [[.52, v.q, rival.no, v.powRival], [.66, v.p, 1, v.powMe]]) { const y = h * k; c.fillStyle = '#ffffff22'; c.fillRect(0, y + 3, w, 2); c.fillStyle = '#ffd23f'; c.fillRect(w - 16, y - s * .7, 4, s * .72); drawCar(c, 10 + s + run * Math.min(1.05, x), y, s, no, t, { power: pw, roll: x * 90 }); }
}
function drop() { view = null; flat = true; $('gl').hidden = true; }
function build() { try { $('gl').hidden = false; view = new Solo3D($('gl')); cars(); } catch (e) { console.warn(e); drop(); } }
/* ---------- 開場 ---------- */
Sound.vol = Number(store.get('flag-vol') ?? .5); const label = () => { $('snd').textContent = Sound.on ? '聲音開' : '聲音關'; };
$('snd').onclick = () => { Sound.wake(); Sound.toggle(); label(); }; addEventListener('pointerdown', () => Sound.wake(), { once: true });
menu(); (async () => { await Promise.race([document.fonts.load('900 40px Race', '搖'), pause(4000)]).catch(() => {}); if (window.Solo3D && !/2d/.test(location.search)) return build(); if (document.readyState !== 'complete') await Promise.race([new Promise((r) => addEventListener('load', r, { once: true })), pause(15000)]); window.Solo3D && !/2d/.test(location.search) ? build() : drop(); })();
requestAnimationFrame(frame);
