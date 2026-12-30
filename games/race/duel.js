// 單人對決的規則：誰先揮滿 GOAL 下誰贏。跟畫面無關，可以單獨測試。
const DUEL = {
  GOAL: 120,       // 手速每秒 6 下，大約 20 秒衝線
  LEAD: 5400,      // 起跑燈倒數（毫秒），跟多人版一樣五顆燈
  RIVALS: [
    { id: 'zen', name: '佛系阿宏', no: 2, level: '暖身', line: '慢慢來，比較快。', rate: 4.2, swing: .12, every: 6, sprint: 0 },
    { id: 'ace', name: '業績王小美', no: 6, level: '有點拚', line: '衝一波，喘一下，再衝一波。', rate: 5.6, swing: .38, every: 4.5, sprint: .05 },
    { id: 'max', name: '油門狂人老K', no: 3, level: '手會痠', line: '前面讓你，最後一段是我的。', rate: 6.6, swing: .1, every: 5, sprint: .45 },
  ],
};
class Duel {
  constructor(rival, rnd = Math.random) { this.r = rival; this.n = 0; this.m = 0; this.t = 0; this.phase = rnd() * Math.PI * 2; this.luck = 1 + (rnd() - .5) * .08; this.winner = null; this.time = null; }
  /** 電腦現在每秒幾下：忽快忽慢，最後三成路會衝刺 */
  hz() { const k = Math.max(0, (this.m / DUEL.GOAL - .7) / .3); return this.r.rate * this.luck * (1 + this.r.swing * Math.sin(this.t / this.r.every * Math.PI * 2 + this.phase) + this.r.sprint * Math.min(1, k * 2)); }
  /** 玩家揮一下，at 是起跑後幾秒 */
  hit(at) { if (this.winner || at < 0) return; this.tick(at); if (this.winner) return; if (++this.n >= DUEL.GOAL) this.end('me', at); }
  tick(at) {
    while (!this.winner && this.t < at) { const dt = Math.min(.02, at - this.t), v = this.hz(); if (this.m + v * dt >= DUEL.GOAL) { const x = this.t + (DUEL.GOAL - this.m) / v; this.m = DUEL.GOAL; this.end('rival', x); } else { this.m += v * dt; this.t += dt; } }
  }
  end(who, at) { this.winner = who; this.time = at; }
}
if (typeof module !== 'undefined') module.exports = { Duel, DUEL };
