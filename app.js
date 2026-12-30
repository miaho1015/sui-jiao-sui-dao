const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const byId = Object.fromEntries(GAMES.map(g => [g.id, g]));
const PICKS = [['all', '全部', () => 1], ['big', '200 人', g => g.big], ['team', '分組', g => g.team], ['solo', '個人', g => g.solo], ['sheep', '羊年限定', g => g.sheep]];
// 封面圖要露出哪一段：清單用 POS，小卡用 POC
const POS = { cake: '30%', race: '0%', beer: '10%', bonus: '30%', cat: '30%', gold: '30%', quiz: '0%', art: '32%', space: '18%', jelly: '14%', bingo: '10%', hanabi: '16%' }, POC = { cake: '33%', race: '8%', beer: '25%', bonus: '42%', cat: '24%', gold: '24%', quiz: '0%', art: '50%', space: '56%', jelly: '46%', bingo: '32%', hanabi: '30%', soon: '60%' };
const people = g => g.big === 2 ? '200 人以上' : g.big ? '約 200 人' : '多人版準備中';
const mode = g => [g.team && '分組', g.solo && '個人'].filter(Boolean).join('、');
const state = g => g.soon ? '<span class="state wait">即將開放</span>' : g.live ? '<span class="state">有多人版</span>' : '<span class="state wait">先試玩，多人版準備中</span>';
let pick = 'all', open = null, world = null;

/* 篩選：地圖和清單一起變 */
for (const n of document.querySelectorAll('.picks')) { n.innerHTML = PICKS.map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join(''); n.onclick = e => { const b = e.target.closest('button'); if (b) filter(b.dataset.k); }; }
function filter(k) {
  pick = k; const f = PICKS.find(p => p[0] === k)[2]; for (const b of document.querySelectorAll('.picks button')) b.setAttribute('aria-pressed', b.dataset.k === k);
  $('#grid').innerHTML = GAMES.filter(f).map(g => `<button type="button" class="g ${g.soon ? 'soon' : ''}" data-id="${g.id}"><span class="pic" style="background-image:url(img/${g.id}.jpg);--py:${POS[g.id] || '20%'}"></span><b>${g.name}</b><span class="f">${g.soon ? g.line : `${mode(g)}，${g.time}`}</span>${state(g)}</button>`).join('');
  world && world.dim(Object.fromEntries(GAMES.map(g => [g.id, !f(g)])));
}
$('#grid').onclick = e => { const b = e.target.closest('.g'); if (b) show(b.dataset.id, b); };

/* 小卡 */
let back = null;
function show(id, from) {
  const g = byId[id]; if (!g) return hide(); open = id; back = from || null; const c = $('#card');
  c.innerHTML = `<button class="x" type="button" aria-label="關閉"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div class="pic" style="background-image:url(img/${id}.jpg);--py:${POC[id]}"></div><div class="in">${state(g)}<h2>${g.name}</h2><p>${g.line}</p>${g.soon ? '<p class="note">開放之後，這裡就能直接試玩。</p>' : `<dl><div><dt>人數</dt><dd>${people(g)}</dd></div><div><dt>玩法</dt><dd>${mode(g)}</dd></div><div><dt>一場多久</dt><dd>${g.time}</dd></div><div><dt>怎麼操作</dt><dd>${g.how}</dd></div><div style="grid-column:1/-1"><dt>最適合</dt><dd>${g.fit}</dd></div></dl><button class="go" type="button">馬上試玩</button>`}</div>`;
  c.hidden = false; document.body.classList.toggle('zoom', !from); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; c.scrollTop = 0; c.querySelector('.x').onclick = hide; const go = c.querySelector('.go'); if (go) go.onclick = () => play(g);
  if (world && !from) world.focus(id); (go || c.querySelector('.x')).focus({ preventScroll: true }); mark(id);
}
function hide() { if (!open) return; open = null; $('#card').hidden = true; document.body.classList.remove('zoom'); world && world.focus(null); if (back) back.focus({ preventScroll: true }); mark(''); }
const mark = id => { try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch { } };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#play').open) hide(); });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (byId[id] && id !== open) show(id); });
document.addEventListener('pointerdown', e => { if (open && back && !e.target.closest('#card,.g')) hide(); });

/* 試玩：遊戲開著的時候，小島和音樂都停下來，手機才不會燙 */
function play(g) {
  const d = $('#play'); $('#bar b').textContent = g.name; $('#hint').textContent = g.note || ''; const f = document.createElement('iframe'); f.title = g.name; f.allow = 'autoplay; accelerometer; gyroscope; fullscreen'; f.src = g.play; $('#stage').replaceChildren(f); d.showModal(); f.onload = () => f.focus(); Music.pause(true); world && world.run(false);
}
$('#out').onclick = () => $('#play').close();
$('#play').addEventListener('close', () => { $('#stage').replaceChildren(); Music.pause(false); sleepy(); });

/* 控制鈕 */
$('#music').onclick = e => { const on = Music.toggle(); e.currentTarget.setAttribute('aria-pressed', on); };
$('#night').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? '天亮' : '天黑'; b.setAttribute('aria-label', on ? '切回白天' : '切到晚上'); world && world.night(on); };
$('#left').onclick = () => world && world.turn(-.7); $('#right').onclick = () => world && world.turn(.7);
let seen = true; const sleepy = () => world && world.run(seen && !$('#play').open);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; sleepy(); }).observe($('#isle'));

/* 小島 */
async function startIsland() {
  const off = () => { for (const s of ['#night', '#left', '#right']) $(s).hidden = true; for (const s of ['.turn', '#night']) document.querySelectorAll(s).forEach(b => b.style.display = 'none'); };
  if (!window.THREE || typeof World === "undefined") return off();
  try { await Promise.race([document.fonts.load('900 40px "Chiron GoRound TC"', '這題誰會熱炒整修中'), new Promise(r => setTimeout(r, 2500))]); } catch { }
  try { World.still = still; World.init($('#sea')); } catch (e) { console.warn(e); return off(); }
  world = World; const T = {}; $('#tags').innerHTML = GAMES.map(g => `<div class="tag" data-id="${g.id}"><button type="button">${g.name}</button></div>`).join('');
  for (const t of document.querySelectorAll('.tag')) { T[t.dataset.id] = t; t.firstElementChild.onclick = () => show(t.dataset.id); t.onpointerenter = () => world.over(t.dataset.id); t.onpointerleave = () => world.over(null); }
  world.tags(T); world.onpick = id => id ? show(id) : hide(); filter(pick); $('#isle').classList.add('on'); if (open) world.focus(open); sleepy();
}
filter('all'); if (byId[location.hash.slice(1)]) show(location.hash.slice(1));
