// 小島的立體場景。每款遊戲是一個地標，寫在 BUILD 裡；位置寫在 SPOTS。
const World = (() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);

/* ---------- 島的形狀：海、沙灘、草地都用同一條輪廓 ---------- */
const RX = 31, RZ = 22;
const wob = a => 1 + .045 * Math.sin(3 * a + 1) + .03 * Math.sin(5 * a + 2.2) + .02 * Math.sin(8 * a);
const edge = (a, k = 1, add = 0) => { const w = wob(a); return [Math.cos(a) * (RX * k * w + add), Math.sin(a) * (RZ * k * w + add)]; };
const HILL = { x: .4, z: -10.6, rx: 18.4, rz: 7.4, h: 2.6 }, PEAK = { x: 1, z: -14.2, rx: 10.4, rz: 3.4, h: 9 };

/* ---------- 地標位置：x, 高度, z, 轉向, 縮放 ---------- */
const SPOTS = {
  space: [-12.6, 2.6, -9.6, .3, 1.2], art: [13.2, 2.6, -9.6, -.25, 1.15],
  bonus: [-21, 0, -2.2, .45, 1.15], cake: [-9.4, 0, 1, .1, 1.3], quiz: [4.4, 0, .6, -.05, 1.32], race: [18.6, 0, .2, -.2, 1.42],
  beer: [-17.6, 0, 9.2, .35, 1.32], cat: [-4.4, 0, 11, .1, 1.32], bingo: [7.9, 0, 10.9, -.1, 1.25], soon: [19.4, 0, 10, -.35, 1.12],
  jelly: [-30, -.75, 15.5, .3, 1.3], hanabi: [32, -.75, 11.5, -.3, 1.25], gold: [1.7, 2.6, -5.4, 0, .86],
};

/* ---------- 積木 ---------- */
const mats = {
  clay: new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }),
  gloss: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .08 }),
  glow: new T.MeshBasicMaterial({ vertexColors: true }),
  sign: new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, emissive: '#000' }),
};
const cache = {};
const keep = (k, f) => cache[k] || (cache[k] = toFlat(f()));
function toFlat(g) { return g.index ? g.toNonIndexed() : g; }
function rbox(w, h, d, r) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const x = w / 2 - r, y = h / 2 - r, s = new T.Shape(), b = Math.max(.001, .02);
  s.moveTo(-x, -y - r + b); s.lineTo(x, -y - r + b); s.absarc(x, -y, r - b, -PI / 2, 0); s.absarc(x, y, r - b, 0, PI / 2); s.absarc(-x, y, r - b, PI / 2, PI); s.absarc(-x, -y, r - b, PI, PI * 1.5);
  const bev = Math.min(r, .12), g = new T.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * bev) / 2); return g;
}
const col = new T.Color();
class Part {                                   // 同一種材質的積木最後會併成一顆，畫起來才快
  constructor(parent, x = 0, y = 0, z = 0, ry = 0) { this.o = new T.Group(); this.o.position.set(x, y, z); this.o.rotation.y = ry; parent && parent.add(this.o); this.q = { clay: [], gloss: [], glow: [], sign: [] }; }
  put(g, c, x, y, z, o = {}) {
    const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), V(o.sx || 1, o.sy || 1, o.sz || 1));
    this.q[o.m || 'clay'].push([g, m, c, o.c2]); return this;
  }
  box(w, h, d, c, x, y, z, o = {}) { return this.put(keep(['b', w, h, d, o.r ?? .08].join(), () => rbox(w, h, d, o.r ?? .08)), c, x, y + h / 2, z, o); }
  cyl(a, b, h, c, x, y, z, o = {}) { return this.put(keep(['c', a, b, h, o.n || 24].join(), () => new T.CylinderGeometry(a, b, h, o.n || 24)), c, x, y + (o.mid ? 0 : h / 2), z, o); }
  sph(r, c, x, y, z, o = {}) { return this.put(keep(['s', r, o.n || 18, o.half || 0].join(), () => new T.SphereGeometry(r, o.n || 18, Math.ceil((o.n || 18) * .7), 0, PI * 2, 0, o.half ? PI / 2 : PI)), c, x, y, z, o); }
  cone(r, h, c, x, y, z, o = {}) { return this.cyl(0.001, r, h, c, x, y, z, o); }
  tor(r, t, c, x, y, z, o = {}) { return this.put(keep(['t', r, t, o.arc || 0, o.n || 28].join(), () => new T.TorusGeometry(r, t, 8, o.n || 28, o.arc || PI * 2)), c, x, y, z, o); }
  geo(g, c, x, y, z, o = {}) { return this.put(toFlat(g), c, x, y, z, o); }
  pic(tex, w, h, x, y, z, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new (o.lit ? T.MeshStandardMaterial : T.MeshBasicMaterial)({ map: tex, transparent: !!o.alpha })); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); m.userData.pic = !o.lit; this.o.add(m); return m; }
  done(shadow = true) {
    for (const k in this.q) {
      const list = this.q[k]; if (!list.length) continue;
      let n = 0; for (const [g] of list) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), v = new T.Vector3(), nm = new T.Matrix3(); let i = 0;
      for (const [g, m, c, c2] of list) {
        nm.getNormalMatrix(m); col.set(c); const a = [col.r, col.g, col.b]; col.set(c2 || c); const b = [col.r, col.g, col.b];
        const p = g.attributes.position, q = g.attributes.normal; if (!g.boundingBox) g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(.001, g.boundingBox.max.y - y0);
        for (let j = 0; j < p.count; j++, i += 3) {
          const t = (p.getY(j) - y0) / yh, s = k === 'glow' ? 1 : .86 + .14 * t;
          v.fromBufferAttribute(p, j).applyMatrix4(m); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z;
          v.fromBufferAttribute(q, j).applyMatrix3(nm).normalize(); N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z;
          for (let h = 0; h < 3; h++) C[i + h] = (b[h] + (a[h] - b[h]) * t) * s;
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3));
      const mesh = new T.Mesh(g, mats[k]); mesh.castShadow = shadow && k !== 'glow'; mesh.receiveShadow = k !== 'glow'; this.o.add(mesh);
    }
    this.q = { clay: [], gloss: [], glow: [], sign: [] }; return this;
  }
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const FONT = '"Chiron GoRound TC","PingFang TC","Microsoft JhengHei",sans-serif';
const sign = (txt, bg, fg, w = 512, h = 160, size = 96) => canvas(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + size * .04); });
const dot = canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

/* ---------- 共用小物 ---------- */
const anims = [], halos = [], sites = {};
const halo = (p, c, x, y, z, s) => { const m = new T.Sprite(new T.SpriteMaterial({ map: dot, color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, y, z); m.scale.setScalar(s); p.o.add(m); halos.push(m); return m; };
function tree(p, x, y, z, s = 1, c = '#5cae5a') { p.cyl(.11 * s, .17 * s, 1 * s, '#8a5a3c', x, y, z, { n: 8 }); p.sph(.8 * s, c, x, y + 1.6 * s, z, { n: 14, c2: '#2f8558', sy: 1.05 }); p.sph(.55 * s, c, x + .5 * s, y + 1.25 * s, z + .2 * s, { n: 12, c2: '#2f8558' }); p.sph(.5 * s, c, x - .48 * s, y + 1.3 * s, z + .12 * s, { n: 12, c2: '#2f8558' }); }
function palm(p, x, y, z, s = 1, lean = .3) {
  let px = x, py = y; for (let i = 0; i < 7; i++) { p.cyl(.13 * s, .18 * s, .55 * s, i % 2 ? '#b98a5e' : '#a97b51', px, py, z, { n: 9, rz: -lean * (.4 + i * .12) }); px += Math.sin(lean * (.4 + i * .12)) * .5 * s; py += .5 * s; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2; for (let j = 0; j < 4; j++) { const d = (.45 + j * .5) * s; p.sph(.42 * s, j % 2 ? '#43ab6b' : '#4fb974', px + Math.cos(a) * d, py + (.25 - j * j * .11) * s, z + Math.sin(a) * d, { n: 8, sy: .2, sz: .62 - j * .1, ry: -a, rz: -.25 - j * .2 }); } }
  p.sph(.17 * s, '#7a4b2c', px + .2 * s, py - .05, z + .15 * s, { n: 8 }); p.sph(.17 * s, '#7a4b2c', px - .15 * s, py - .08, z + .2 * s, { n: 8 });
}
const lamp = (p, x, y, z, c = '#ffd98a') => { p.cyl(.05, .07, 1.7, '#3f4a63', x, y, z, { n: 8 }); p.sph(.2, c, x, y + 1.85, z, { m: 'glow', n: 12 }); halo(p, c, x, y + 1.85, z, 2.6); };
function man(p, x, y, z, shirt, o = {}) { const s = o.s || 1; p.cyl(.13 * s, .17 * s, .42 * s, shirt, x, y, z, { n: 12 }); p.sph(.17 * s, '#f6c9a4', x, y + .57 * s, z, { n: 12 }); o.hat ? (p.sph(.19 * s, o.hat, x, y + .6 * s, z, { n: 12, half: 1 }), p.cyl(.23 * s, .23 * s, .03 * s, o.hat, x, y + .59 * s, z, { n: 14 })) : p.sph(.18 * s, o.hair || '#33291f', x, y + .61 * s, z - .03 * s, { n: 12, half: 1 }); }
function sheep(P, s, scarf) {
  const w = '#fffaf0'; for (const [x, y, z, r] of [[0, .62, 0, .42], [-.28, .62, .1, .3], [.28, .64, .08, .3], [-.2, .8, -.12, .28], [.18, .82, -.1, .28], [0, .88, .06, .28], [-.42, .6, -.05, .22], [-.1, .5, .24, .24], [.18, .5, .22, .22], [-.1, .52, -.24, .26], [.2, .54, -.22, .24]]) P.sph(r * s, w, x * s, y * s, z * s, { n: 10, c2: '#eadfd2' });
  for (const [x, z] of [[-.26, .16], [.26, .16], [-.26, -.16], [.26, -.16]]) P.cyl(.055 * s, .05 * s, .3 * s, '#3b3140', x * s, 0, z * s, { n: 7 });
  P.sph(.2 * s, '#3b3140', .58 * s, .82 * s, 0, { n: 12, sx: 1.15, sy: 1.1 }); P.sph(.16 * s, w, .5 * s, 1 * s, 0, { n: 9 });
  P.sph(.045 * s, '#fff', .72 * s, .9 * s, .11 * s, { n: 6 }); P.sph(.045 * s, '#fff', .72 * s, .9 * s, -.11 * s, { n: 6 });
  P.sph(.1 * s, '#3b3140', .52 * s, .84 * s, .22 * s, { n: 7, sy: .5, rx: .5 }); P.sph(.1 * s, '#3b3140', .52 * s, .84 * s, -.22 * s, { n: 7, sy: .5, rx: -.5 });
  P.tor(.21 * s, .07 * s, scarf, .4 * s, .68 * s, 0, { ry: PI / 2, rx: 0, n: 14 });
}
function cat(P, c, c2 = c) { P.sph(.42, c, 0, .4, 0, { sy: 1.05, sz: .85, n: 14 }); P.sph(.34, c, 0, 1.02, .06, { n: 14, sx: 1.12 }); for (const s of [-1, 1]) { P.cone(.13, .24, c2, s * .22, 1.24, .04, { n: 4, rz: -s * .25, ry: PI / 4 }); P.sph(.045, '#2c2433', s * .13, 1.06, .37, { n: 7 }); P.sph(.1, '#fff', s * .15, .07, .3, { n: 7 }); } P.sph(.13, '#fff8ee', 0, .94, .32, { n: 8, sy: .7 }); P.sph(.035, '#ef8f86', 0, .99, .44, { n: 6 }); P.tor(.24, .05, '#e4564a', 0, .74, .04, { rx: PI / 2, n: 14 }); P.tor(.24, .07, c2, .42, .32, -.2, { arc: PI * 1.1, n: 10, rz: -1 }); }

/* ---------- 地標 ---------- */
const BUILD = {
  space(s, p) {                                 // 天文台，圓頂上漂著荷包蛋和甜甜圈
    p.cyl(2.6, 2.75, .35, '#e9dfd2', 0, 0, 0, { n: 40 }).cyl(2.05, 2.15, 2, '#fbf6ee', 0, .35, 0, { n: 40 }).cyl(2.2, 2.2, .22, '#f0a53f', 0, 2.3, 0, { n: 40 });
    p.box(.95, 1.35, .3, '#3c4a86', 0, .35, 2, { r: .3 }); p.box(.6, .95, .3, '#ffdc8a', 0, .42, 2.05, { r: .25, m: 'glow' });
    for (const a of [-1.05, 1.05, 2.2, -2.2]) p.sph(.27, '#ffe09a', Math.sin(a) * 2.03, 1.5, Math.cos(a) * 2.03, { m: 'glow', n: 12 });
    const d = new Part(p.o, 0, 2.5, 0); d.sph(2.05, '#5468c4', 0, 0, 0, { half: 1, n: 36, m: 'gloss', c2: '#3b4a9c' }); d.box(.62, .3, 1.9, '#28336e', 0, 1.28, .95, { rx: .72, r: .05 }); d.cyl(.34, .3, 1.9, '#fff4e2', 0, 1.65, 1.35, { rx: .85, n: 20, mid: 1 }).cyl(.4, .4, .22, '#f0a53f', 0, 2.25, 2.05, { rx: .85, n: 20, mid: 1 }).done(); anims.push(t => d.o.rotation.y = Math.sin(t * .25) * .9);
    const e = new Part(p.o, -2.6, 6, .4); e.cyl(.95, .8, .16, '#ffffff', 0, 0, 0, { n: 26 }).cyl(.55, .5, .15, '#fff', .55, 0, .4, { n: 20 }).sph(.42, '#ffb11f', -.05, .14, 0, { m: 'gloss', sy: .75 }).done(false); 
    const n = new Part(p.o, -.1, 5.7, 0); n.tor(.55, .27, '#d99b5c', 0, 0, 0).tor(.55, .275, '#f58fb4', 0, 0, .06); for (let i = 0; i < 14; i++) { const a = i * 2.4; n.box(.05, .15, .05, ['#fff', '#7ad0f0', '#ffe066'][i % 3], Math.cos(a) * rr(.42, .7), Math.sin(a) * rr(.42, .7) - .07, .33, { rz: a, r: .02 }); } n.done(false);
    anims.push(t => { e.o.position.y = 5.9 + Math.sin(t * .9) * .25; e.o.rotation.set(.75, 0, Math.sin(t * .5) * .3); n.o.position.y = 5.5 + Math.sin(t * .8 + 2) * .3; n.o.rotation.y = Math.sin(t * .6) * .7; });
  },
  art(s, p) {                                   // 美術館，蒙娜麗莎戴貓耳喝珍奶
    p.box(7, .3, 4.2, '#e3d6c6', 0, 0, .2).box(6.5, .25, 3.8, '#efe4d6', 0, .3, .1).box(6, 3.5, 3, '#faf3e8', 0, .55, -.3, { r: .06 }).box(6.6, .36, 3.6, '#efe4d6', 0, 4, -.1);
    const tri = new T.Shape(); tri.moveTo(-3.3, 0); tri.lineTo(3.3, 0); tri.lineTo(0, 1.35); p.geo(new T.ExtrudeGeometry(tri, { depth: 3.3, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }), '#a8324a', 0, 4.4, -1.75); const t2 = new T.Shape(); t2.moveTo(-2.6, 0); t2.lineTo(2.6, 0); t2.lineTo(0, 1.05); p.geo(new T.ExtrudeGeometry(t2, { depth: .08, bevelEnabled: false }), '#fff7ea', 0, 4.5, 1.58); p.tor(.26, .07, '#e8b23a', 0, 4.9, 1.7, { m: 'gloss' });
    for (const x of [-2.7, -1.95, 1.95, 2.7]) { p.cyl(.2, .24, 3.1, '#fffaf2', x, .72, 1.45, { n: 16 }).box(.62, .2, .62, '#efe4d6', x, 3.8, 1.45).box(.6, .18, .6, '#efe4d6', x, .55, 1.45); }
    p.box(2.6, 3.1, .12, '#8f2a40', 0, .7, 1.2, { r: .03 }); p.pic(new T.TextureLoader().load('img/mona.jpg', t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (api.need) api.need(); }), 2.28, 2.75, 0, 2.28, 1.36, { lit: 1 });
    for (const x of [-1.5, 1.5]) lamp(p, x * 2.6, 0, 2.4);
    p.box(1.4, .02, 3.4, '#c23a52', 0, .56, 1.6, { r: .01 }).box(1.4, .08, 1.6, '#c23a52', 0, 0, 3, { r: .02 });
  },
  gold(s, p) {                                  // 金錶鐘塔
    p.box(2.3, .35, 2.3, '#e3d6c6', 0, 0, 0).box(1.7, 3.6, 1.7, '#f8e9d0', 0, .3, 0, { r: .1 }).box(2, .25, 2, '#d99a35', 0, 3.8, 0).cyl(1.15, 1.15, .7, '#e9b13c', 0, 4.9, 0, { rx: PI / 2, n: 40, m: 'gloss', mid: 1 }).tor(1.12, .13, '#ffd66b', 0, 4.9, .36, { m: 'gloss' }).cyl(.94, .94, .06, '#fffaf0', 0, 4.9, .38, { rx: PI / 2, n: 36, m: 'glow', mid: 1 }).cyl(.16, .16, .3, '#ffd66b', 1.3, 4.9, 0, { rz: PI / 2, n: 12, m: 'gloss', mid: 1 });
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; p.box(.07, i % 3 ? .1 : .2, .04, '#6a4a22', Math.sin(a) * .76, 4.9 + Math.cos(a) * .76 - (i % 3 ? .05 : .1), .43, { rz: -a, r: .01 }); }
    for (const y of [.75, 6.25]) p.box(.9, y < 1 ? 1.1 : .5, .5, y < 1 ? '#7d5530' : '#e9b13c', 0, y < 1 ? .32 : 5.95, y < 1 ? .68 : 0, { r: .12 }); p.cone(.5, .8, '#c9483d', 0, 6.4, 0, { n: 20 }); p.box(.5, .75, .08, '#ffe2a0', 0, 2.2, .85, { m: 'glow', r: .2 });
    const h = new Part(p.o, 0, 4.9, .47), m = new Part(p.o, 0, 4.9, .5); h.box(.09, .5, .04, '#3f2d1a', 0, -.05, 0, { r: .02 }).done(false); m.box(.06, .74, .04, '#3f2d1a', 0, -.05, 0, { r: .02 }).done(false); anims.push(t => { m.o.rotation.z = -t * .5; h.o.rotation.z = -t * .5 / 12 - 1; });
  },
  bonus(s, p) {                                 // 辦公大樓，手機、准假單、珍奶從天上掉下來
    p.box(5.2, .25, 4, '#dfe3ee', 0, 0, 0).box(3, 7, 2.6, '#4e78e0', -.7, .25, -.3, { r: .14, m: 'gloss', c2: '#3a5cc4' }).box(2, 4.4, 2.3, '#fff', 1.5, .25, 0, { r: .12 }).box(3.2, .25, 2.8, '#ffd53e', -.7, 7.2, -.3);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) p.box(.6, .62, .06, (x * 7 + y * 5) % 4 ? '#ffe9a8' : '#a9c8ff', -1.55 + x * .85, 1 + y * 1, 1.02, { m: 'glow', r: .06 });
    for (let y = 0; y < 4; y++) p.box(1.5, .5, .06, y % 2 ? '#ffe9a8' : '#a9d8f4', 1.5, .9 + y * .95, 1.17, { m: 'glow', r: .06 });
    p.cyl(.75, .85, .2, '#2c3a70', -.7, 7.45, -.3).sph(.66, '#f6c9a4', -.7, 8.3, -.3).sph(.7, '#20243c', -.7, 8.42, -.38, { half: 1 }); for (const x of [-1, 1]) { p.box(.46, .28, .12, '#15182a', -.7 + x * .27, 8.2, .3, { r: .1, m: 'gloss' }); p.cyl(.26, .26, .2, '#ffd53e', -.7 + x * .7, 8.3, -.3, { rz: PI / 2, mid: 1 }); } p.tor(.7, .09, '#ffd53e', -.7, 8.35, -.3, { arc: PI }).tor(.2, .05, '#fff', -.7, 8.02, .28, { arc: PI, rz: PI, n: 10 });
    const fall = []; for (let i = 0; i < 9; i++) { const g = new Part(p.o, rr(-3.2, 3.2), 0, rr(1.6, 2.8)), k = i % 3; if (k === 0) g.box(.5, .9, .1, '#23314f', 0, -.45, 0, { r: .1 }).box(.4, .72, .04, '#4fdc9a', 0, -.36, .06, { r: .05, m: 'glow' }); else if (k === 1) g.box(.95, .55, .06, '#ffffff', 0, -.27, 0, { r: .05 }).box(.6, .16, .04, '#ff6b5e', 0, -.05, .04, { r: .03 }); else { g.cyl(.3, .22, .62, '#d8a06c', 0, -.3, 0, { n: 16 }).cyl(.31, .31, .07, '#fff', 0, .3, 0, { n: 16 }).cyl(.05, .05, .5, '#ff6b9a', .06, .3, 0, { n: 8, rz: -.15 }); for (let j = 0; j < 6; j++) g.sph(.07, '#3a2418', Math.cos(j) * .17, -.22, Math.sin(j) * .17, { n: 6 }); } g.done(false); fall.push([g.o, rr(0, 9), rr(.5, 1)]); }
    anims.push(t => { for (const [o, a, v] of fall) { const y = (t * v + a) % 9; o.position.y = 9 - y; o.rotation.set(Math.sin(t + a) * .3, Math.sin(t * .7 + a) * .7, Math.sin(t * 1.1 + a) * .5); o.scale.setScalar(1.25 * Math.min(1, (9 - y) * 1.6, y * 2)); } });
  },
  cake(s, p) {                                  // 蛋糕工地，吊車永遠慢半拍
    p.cyl(2.3, 2.3, .2, '#c99a63', .3, 0, 0, { n: 36 });
    const c = new Part(p.o, .3, .2, 0), pack = (P, n, R, f) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; f(Math.cos(a) * R, Math.sin(a) * R, a, i); } };
    c.cyl(1.5, 1.3, 1, '#e9c792', 0, 0, 0, { n: 40 }); pack(c, 26, 1.42, (x, z, a) => c.cyl(.07, .06, .98, '#d9ad72', x, .02, z, { n: 6 }));
    c.cyl(1.55, 1.55, 1.15, '#a24b2a', .05, 1, 0, { n: 40 }).cyl(1.6, 1.6, .16, '#fff6e6', .05, 1.28, 0, { n: 40 }).cyl(1.6, 1.6, .16, '#fff6e6', .05, 1.72, 0, { n: 40 }); pack(c, 16, 1.4, (x, z) => c.sph(.17, '#d3213f', .05 + x, 2.22, z, { n: 9, m: 'gloss' }));
    c.cyl(1.5, 1.5, .95, '#3c2016', -.08, 2.3, 0, { n: 40, m: 'gloss' }); pack(c, 14, 1.47, (x, z, a, i) => c.cyl(.13, .1, .4 + (i % 3) * .14, '#26120b', -.08 + x, 2.98 - (i % 3) * .14, z, { n: 8, m: 'gloss' })); pack(c, 20, .8, (x, z) => c.sph(.06, '#ffd66b', x, 3.27, z, { n: 6 }));
    c.cyl(1.38, 1.38, .95, '#ffe9e2', .1, 3.25, 0, { n: 40 }).cyl(1.42, 1.42, .16, '#f4899c', .1, 3.25, 0, { n: 40 }).cyl(1.42, 1.42, .16, '#f4899c', .1, 4.05, 0, { n: 40 }); pack(c, 15, 1.37, (x, z, a) => c.cone(.18, .44, '#e33a4e', .1 + x, 3.48, z, { n: 10, m: 'gloss' }));
    c.cyl(1.28, 1.28, .85, '#a9c06a', -.05, 4.2, 0, { n: 40 }).cyl(1.34, 1.3, .22, '#fffaf0', -.05, 4.98, 0, { n: 40 }); pack(c, 12, 1.22, (x, z, a, i) => { c.sph(.2, '#fffaf0', -.05 + x, 4.98 - (i % 2) * .14, z, { n: 10, sy: 1.25 }); c.sph(.21, '#fffaf0', -.05 + x * .75, 5.28, z * .75, { n: 10 }); }); pack(c, 4, .35, (x, z) => c.cone(.24, -.46, '#e33a4e', x, 5.7, z, { n: 12, m: 'gloss' })); c.done();
    c.o.rotation.order = 'ZXY'; anims.push(t => { c.o.rotation.z = Math.sin(t * .8) * .045 - .02; });
    const lat = (P, x, y, z, len, vert) => { for (let i = 0; i < len; i++) for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) vert ? P.box(.09, 1.02, .09, '#f4b81f', x + a, y + i, z + b, { r: .02 }) : P.box(1.02, .09, .09, '#f4b81f', x + i, y + a, z + b, { r: .02 }); for (let i = 0; i < len; i++) vert ? (P.box(.07, 1.1, .05, '#d99a10', x, y + i, z + .2, { rz: i % 2 ? .38 : -.38, r: .02 }), P.box(.05, 1.1, .07, '#d99a10', x + .2, y + i, z, { rx: i % 2 ? .38 : -.38, r: .02 })) : P.box(1.05, .07, .05, '#d99a10', x + i, y, z + .2, { rz: i % 2 ? .38 : -.38, r: .02 }); };
    p.box(1.1, .3, 1.1, '#8d93a3', -2.9, 0, -1.3); lat(p, -2.9, .3, -1.3, 8, 1); p.box(.8, .7, .8, '#e8582f', -2.9, 8.2, -1.3, { r: .1 }).box(.5, .35, .06, '#bfe6ff', -2.9, 8.4, -.88, { m: 'glow', r: .04 });
    const j = new Part(p.o, -2.9, 9, -1.3); lat(j, -1.4, .2, 0, 7, 0); j.box(.7, .6, .7, '#8d93a3', -1.6, -.4, 0).cyl(.03, .03, 1.5, '#555', 3.7, -1.4, 0, { n: 6 }).cyl(.55, .55, .5, '#fff1d6', 3.7, -1.9, 0, { n: 24 }).cyl(.57, .57, .14, '#f4899c', 3.7, -1.45, 0, { n: 24 }).sph(.15, '#d3213f', 3.7, -1.2, 0, { n: 10, m: 'gloss' }).done(false); anims.push(t => j.o.rotation.y = -.35 + Math.sin(t * .35) * .4);
    man(p, 2.3, 0, 1.7, '#ff8a2b', { hat: '#ffd53e' }); man(p, -1.6, 0, 2.2, '#ff8a2b', { hat: '#fff' }); man(p, 3, 0, .2, '#8ccf3f', { hat: '#ffd53e' });
    for (const [x, z] of [[1.4, 2.6], [3.2, 1.3], [-2.4, 1.6]]) { p.cone(.2, .5, '#ff6b2b', x, 0, z, { n: 12 }).cyl(.115, .15, .1, '#fff', x, .16, z, { n: 12 }).box(.42, .05, .42, '#ff6b2b', x, 0, z, { r: .02 }); }
  },
  quiz(s, p) {                                  // 答題攝影棚
    p.cyl(3, 3.1, .35, '#1d5f7a', 0, 0, .2, { n: 48 }).cyl(2.7, 2.7, .12, '#2b86a6', 0, .35, .2, { n: 48 }).tor(2.85, .07, '#ffe08a', 0, .4, .2, { rx: PI / 2, m: 'glow', n: 48 });
    p.box(5.2, 3.1, .35, '#123a4e', 0, .9, -1.5, { r: .2 }); for (const x of [-2.2, 2.2]) p.box(.3, 1.2, .3, '#123a4e', x, .3, -1.5);
    p.pic(canvas(512, 288, g => { g.fillStyle = '#0d5a78'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#fff'; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('這題誰會？', 256, 58);[['A', '#ef5350'], ['B', '#ffb822'], ['C', '#39b980'], ['D', '#5b8def']].forEach(([a, c], i) => { const x = 24 + (i % 2) * 238, y = 114 + (i >> 1) * 84; g.fillStyle = c; g.beginPath(); g.roundRect(x, y, 226, 72, 16); g.fill(); g.fillStyle = '#fff'; g.font = `900 40px ${FONT}`; g.fillText(a, x + 113, y + 38); }); }), 4.8, 2.7, 0, 2.45, -1.31);
    for (let i = 0; i < 13; i++) for (const y of [.86, 4.05]) p.sph(.09, i % 2 ? '#ffe08a' : '#ff9f6b', -2.52 + i * .42, y, -1.32, { m: 'glow', n: 8 });
    p.cyl(1, 1.15, .7, '#ffd15c', 0, .45, .9, { n: 36, c2: '#e59a2b' }).cyl(.8, .85, .14, '#fff3d6', 0, 1.15, .9, { n: 36 }); const b = new Part(p.o, 0, 1.25, .9); b.sph(.66, '#e8283c', 0, 0, 0, { half: 1, n: 30, m: 'gloss', sy: .85 }).done(); anims.push(t => { const k = Math.max(0, Math.sin(t * 1.4)) ** 24; b.o.scale.y = 1 - k * .5; });
    for (const x of [-1, 1]) { p.box(.7, .85, .5, '#fff', x * 1.9, .45, .6, { r: .08 }).box(.5, .2, .04, x < 0 ? '#ef5350' : '#5b8def', x * 1.9, .85, .88, { m: 'glow', r: .04 }); man(p, x * 1.9, .85, .2, x < 0 ? '#ef7b6a' : '#5b8def', { s: 1.25, hair: x < 0 ? '#5b3520' : '#222' }); }
    const beams = []; for (const x of [-2.1, 2.1]) { const m = new T.Mesh(new T.ConeGeometry(1, 5, 24, 1, true).translate(0, -2.5, 0), new T.MeshBasicMaterial({ color: '#ffeab0', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, 4.4, -1.2); p.o.add(m); beams.push(m); p.box(.4, .4, .5, '#33475a', x, 4.15, -1.25, { r: .08 }); } anims.push((t, n) => beams.forEach((m, i) => { m.material.opacity = .16 * n; m.rotation.set(-.5, 0, (i ? -1 : 1) * (.25 + .25 * Math.sin(t * .8 + i))); }));
  },
  race(s, p) {                                  // 霓虹賽道
    const R = 3.2, r = 1.7, ring = (a, b, c, y, m) => { const q = new T.Shape(); q.absellipse(0, 0, R * a, r * a * b, 0, PI * 2); return q; };
    const tr = (o, i, c, y, h, m) => { const q = new T.Shape(); q.absellipse(0, 0, o[0], o[1], 0, PI * 2); const w = new T.Path(); w.absellipse(0, 0, i[0], i[1], 0, PI * 2, true); q.holes.push(w); p.geo(new T.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 40 }), c, 0, y, 0, { rx: -PI / 2, m }); };
    tr([4.4, 3], [2, .95], '#33305c', 0, .22); tr([4.42, 3.02], [4.3, 2.9], '#ff4fa8', .2, .12, 'glow'); tr([2.08, 1.03], [1.98, .93], '#3fd8ff', .2, .12, 'glow');
    p.geo(new T.CylinderGeometry(1, 1, .24, 48).scale(1.98, 1, .93), '#4d4a86', 0, .12, 0); for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2; p.box(.4, .02, .06, '#fff', Math.cos(a) * R, .22, Math.sin(a) * 1.98, { ry: -Math.atan2(Math.cos(a) * 1.98, -Math.sin(a) * R), r: .01 }); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) p.box(.18, .02, .3, (i + j) % 2 ? '#fff' : '#15182a', -.1 + i * .18, .23, 1.05 + j * .31, { r: .005 });
    for (const x of [1, 2.95]) p.box(.16, 2.3, .16, '#2b2850', .02, .2, x, { r: .04 }); p.box(.35, .7, 2.3, '#2b2850', .02, 2.3, 1.97, { r: .08 }).box(.4, .08, 2.34, '#ff4fa8', .02, 2.28, 1.97, { m: 'glow', r: .02 }).box(.4, .08, 2.34, '#3fd8ff', .02, 2.96, 1.97, { m: 'glow', r: .02 });
    for (const [x, z, c] of [[-1, .1, '#ff4fa8'], [0, -.2, '#ffd53e'], [1, .1, '#3fd8ff']]) { p.cyl(.05, .05, 2.4, '#e8e6ff', x, .2, z, { n: 8 }); const f = new Part(p.o, x, 2.05, z); f.box(1, .62, .05, c, .52, 0, 0, { r: .04 }).done(false); anims.push(t => { f.o.rotation.y = Math.sin(t * 3 + x * 2) * .35; f.o.rotation.z = Math.sin(t * 4 + x) * .06; }); }
    const car = (c, off, lane, v) => { const g = new Part(p.o); g.box(1.15, .2, .42, c, 0, .14, 0, { r: .1, m: 'gloss' }).box(.5, .22, .34, c, -.08, .28, 0, { r: .1, m: 'gloss' }).sph(.12, '#fff', -.02, .5, 0, { n: 10 }).box(.12, .06, .62, c, -.56, .42, 0, { r: .02 }).box(.16, .05, .66, c, .56, .12, 0, { r: .02 }); for (const x of [-.36, .38]) for (const z of [-.28, .28]) g.cyl(.16, .16, .14, '#1a1a26', x, .16, z, { rx: PI / 2, n: 14, mid: 1 }); g.done(false); anims.push(t => { const a = -(t * v + off), x = Math.cos(a) * (R + lane), z = Math.sin(a) * (1.98 + lane); g.o.position.set(x, .22, z); g.o.rotation.y = -Math.atan2(-Math.cos(a) * (1.98 + lane), Math.sin(a) * (R + lane)); }); };
    car('#ff3f6c', 0, .38, .9); car('#3f8dff', .6, -.42, .97); car('#ffc52e', 2.6, .1, .86);
  },
  beer(s, p) {                                  // 熱炒店，屋頂一大杯啤酒
    p.box(5, .25, 4, '#c9a27a', 0, 0, .2).box(4.2, 2.7, 2.6, '#2f8a6d', 0, .25, -.5, { r: .06 }).box(3.4, 1.5, .1, '#ffd98a', 0, 1.2, .8, { m: 'glow', r: .04 }).box(4.2, .9, .5, '#a5603a', 0, .25, .95, { r: .05 }).box(4.5, .12, .75, '#d08a55', 0, 1.12, 1, { r: .04 });
    for (let i = 0; i < 9; i++) p.box(.56, .12, 1.4, i % 2 ? '#fff4e2' : '#d8362f', -2.24 + i * .56, 2.75, 1.3, { rx: .42, r: .03 }); p.box(4.7, .22, 3.1, '#1f6852', 0, 2.95, -.5);
    man(p, 0, 1.0, .55, '#fff', { s: 1.5, hair: '#2a211c' }); p.box(.34, .05, .06, '#2a211c', 0, 1.77, .8, { r: .02 });
    for (const x of [-1.2, 1.1]) mug(p, x, 1.24, 1.05, .32);
    const L = []; for (const x of [-1.9, -.65, .65, 1.9]) { const g = new Part(p.o, x, 2.55, 2); g.sph(.27, '#ff5a3c', 0, -.3, 0, { m: 'glow', n: 14, sy: .9 }).cyl(.1, .1, .06, '#ffd66b', 0, -.09, 0, { n: 10 }).cyl(.1, .1, .06, '#ffd66b', 0, -.58, 0, { n: 10 }).done(false); halo(g, '#ff7a4a', 0, -.3, .1, 2); L.push(g.o); } anims.push(t => L.forEach((o, i) => o.rotation.z = Math.sin(t * 1.3 + i) * .1));
    const m = new Part(p.o, 0, 3.15, -.5); mug(m, 0, 0, 0, 1.25); m.done(); anims.push(t => m.o.rotation.z = Math.sin(t * .9) * .05);
    p.pic(sign('熱炒', '#d8362f', '#fff4d6', 256, 128, 84), 1.3, .65, 1.75, 3.55, .95);p.box(1.42, .77, .1, '#8f1f1b', 1.75, 3.16, .88, { r: .05 });
    for (const [x, z] of [[-1.6, 2.4], [1.7, 2.5]]) { p.cyl(.55, .55, .08, '#d0483c', x, .62, z, { n: 22 }).cyl(.06, .09, .6, '#8f8f98', x, .05, z, { n: 8 }); for (const a of [0, 2.1, 4.2]) p.cyl(.18, .22, .35, '#e84a3e', x + Math.cos(a) * .85, 0, z + Math.sin(a) * .75, { n: 12 }); }
  },
  cat(s, p) {                                   // 下貓雨的遮陽棚
    p.box(5, .2, 3.6, '#ead2b4', 0, 0, .1).box(4.2, 2.4, 1.8, '#fff3df', 0, .2, -.6, { r: .1 }).box(1, 1.6, .1, '#b8543f', -1.1, .2, .34, { r: .1 }).box(1.7, 1, .1, '#bfe4ea', .8, .9, .34, { m: 'glow', r: .1 }).box(4.5, .25, 2.1, '#8d6e60', 0, 2.55, -.6);
    for (let i = 0; i < 9; i++) p.box(.52, .1, 1.3, i % 2 ? '#fff7ec' : '#a98a7c', -2.08 + i * .52, 2.1, .75, { rx: .4, r: .05 });
    for (const x of [-1.2, 1.2]) p.cone(.55, .95, '#8d6e60', x, 2.75, -.6, { n: 4, ry: PI / 4 }); p.box(1.9, .7, .12, '#fff7ec', 0, 2.8, .3, { r: .15 }); for (const [x, y, r] of [[0, 3.08, .17], [-.24, 3.26, .08], [-.08, 3.34, .08], [.08, 3.34, .08], [.24, 3.26, .08]]) p.sph(r, '#d86f5c', x, y, .36, { n: 10, sz: .4 });
    const fur = [['#f39a3e', '#e27f22'], ['#33303c', '#23212b'], ['#fff4e6', '#e58a3a'], ['#f3b26a', '#e58a3a']], C = [];
    fur.forEach(([a, b], i) => { const g = new Part(p.o, -1.9 + i * 1.25, 0, 1.6 + (i % 2) * .5); cat(g, a, b); g.done(false); C.push([g.o, i * 1.7]); }); for (let i = 0; i < 2; i++) { const g = new Part(p.o); g.cyl(.13, .13, .7, '#4d9a48', 0, 0, 0, { n: 12, mid: 1 }).sph(.13, '#4d9a48', 0, .35, 0, { n: 10 }).sph(.13, '#7cbf5c', 0, -.35, 0, { n: 10 }).done(false); C.push([g.o, i * 3 + 1, 1]); }
    anims.push(t => C.forEach(([o, a, k], i) => { const q = ((t * .45 + a) % 5), y = q < 1.3 ? 6.2 * (1 - (q / 1.3) ** 2) : 0, x = k ? (i % 2 ? 2 : -.6) : -1.9 + i * 1.25; o.position.y = (k ? .5 : .1) + y + (q > 1.3 && q < 1.8 ? Math.sin((q - 1.3) * 6.28) * .3 : 0); if (k) { o.position.x = x; o.position.z = 2.4; o.rotation.z = t * 2 * (q < 1.3 ? 1 : 0) + 1.2; o.scale.setScalar(q > 2.2 ? Math.max(.001, 1 - (q - 2.2) * 3) : 1); } else { o.rotation.z = q < 1.3 ? Math.sin(t * 6) * .25 : 0; o.rotation.y = q > 2 ? Math.sin(t + a) * .4 : 0; o.scale.setScalar(q > 4.6 ? Math.max(.001, (5 - q) * 2.5) : q < .2 ? Math.max(.001, q * 5) : 1); } }));
  },
  bingo(s, p) {                                 // 年貨桌賽羊
    p.box(6.6, .3, 4, '#d8332c', 0, 0, .2, { r: .15 }).box(6.7, .1, 4.1, '#f3b63f', 0, .08, .2, { r: .05 }); for (let i = 0; i < 4; i++) p.box(6.1, .02, .05, '#ffd98a', 0, .3, -.85 + i * .95, { r: .01 });
    for (const [x, y, z] of [[-2.5, .85, -1.1], [-1.55, .8, -1.3], [-2.05, 1.65, -1.2]]) { p.sph(.58, '#ff9a2b', x, y, z, { m: 'gloss', sy: .9 }).cyl(.04, .05, .16, '#5b7a35', x, y + .48, z, { n: 6 }); p.sph(.18, '#4fa64a', x + .15, y + .56, z, { n: 8, sy: .25 }); }
    p.box(2.9, 2.6, .25, '#b3231f', 1.6, .3, -1.35, { r: .15 }).box(2.6, 2.3, .08, '#fff6e4', 1.6, .45, -1.2, { r: .08 }); const hit = [0, 6, 12, 18, 24, 3, 9, 16]; for (let i = 0; i < 25; i++) p.box(.42, .36, .06, hit.includes(i) ? '#e4392f' : '#ffd98a', .6 + (i % 5) * .5, 2.25 - (i / 5 | 0) * .43, -1.14, { r: .06 });
    const S = [['#2fae7a', 0], ['#ff5f9e', 1.7], ['#3f7fff', 3.1], ['#ffc52e', 4.6]].map(([c, a], i) => { const g = new Part(p.o, 0, .3, -.35 + i * .72); sheep(g, .72, c); g.done(false); return [g.o, a]; });
    anims.push(t => S.forEach(([o, a], i) => { o.position.x = Math.sin(t * .35 + a) * 1.9 + .1; o.position.y = .3 + Math.abs(Math.sin(t * 5 + a)) * .16; o.rotation.z = Math.sin(t * 5 + a) * .07; o.rotation.y = 0; }));
    for (const x of [-3.05, 3.05]) { p.cyl(.05, .05, 2.4, '#8f1f1b', x, .2, 1.9, { n: 8 }).sph(.3, '#ff5a3c', x, 2.5, 1.9, { m: 'glow', n: 14, sy: .85 }); halo(p, '#ff7a4a', x, 2.5, 1.95, 2.4); }
  },
  jelly(s, p) {                                 // 水母礁
    for (let i = 0; i < 9; i++) { const a = i * .75, R = rr(2.4, 3.4); p.sph(rr(.35, .75), i % 2 ? '#8b7fb0' : '#a48fc0', Math.cos(a) * R, .1, Math.sin(a) * R * .8, { n: 9, sy: .7, c2: '#5e5690' }); }
    for (const [x, z, c] of [[-2.6, 1.2, '#ff7f8e'], [2.5, 1.4, '#ffa24f'], [2.9, -1, '#ff7f8e'], [-2.9, -1, '#c67cff']]) for (let i = 0; i < 6; i++) { const a = i * 1.05; p.cyl(.06, .1, rr(.6, 1.2), c, x + Math.cos(a) * .22, .2, z + Math.sin(a) * .22, { n: 7, rx: Math.sin(a) * .45, rz: -Math.cos(a) * .45 }).sph(.1, c, x + Math.cos(a) * .5, rr(.9, 1.3), z + Math.sin(a) * .5, { n: 7 }); }
    const J = []; for (const [x, z, y, k, c, c2] of [[0, 0, 2.4, 1.5, '#ff8fe0', '#a04dff'], [-1.9, .8, 1.3, .7, '#8fe6ff', '#4a7dff'], [1.9, .6, 1.7, .8, '#ffc08f', '#ff5fa8'], [.9, -1.6, 3.6, .6, '#b7a4ff', '#6a4dff']]) {
      const g = new Part(p.o, x, y, z), m = new T.MeshStandardMaterial({ color: c, emissive: c2, emissiveIntensity: .55, transparent: true, opacity: .74, roughness: .15, side: T.DoubleSide, depthWrite: false });
      const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * .62; pts.push(new T.Vector2(Math.sin(a) * k, Math.cos(a) * k * .85)); } g.o.add(new T.Mesh(new T.LatheGeometry(pts, 32), m)); g.sph(k * .42, '#fff0ff', 0, k * .35, 0, { m: 'glow', n: 14, c2: c });
      const legs = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, q = new T.CatmullRomCurve3([0, 1, 2, 3, 4].map(j => V(Math.cos(a) * k * (.72 - j * .06) + Math.sin(j * 1.7 + i) * .12 * k, -.2 * k - j * k * .36, Math.sin(a) * k * (.72 - j * .06) + Math.cos(j * 1.7 + i) * .12 * k))); g.geo(new T.TubeGeometry(q, 10, .028 * k, 5), c, 0, 0, 0, { m: 'glow', c2 }); } g.done(false); halo(g, c2, 0, 0, 0, k * 6); J.push([g.o, y, k, m]); }
    anims.push((t, n) => J.forEach(([o, y, k, m], i) => { const b = Math.sin(t * 1.6 + i * 1.9); o.position.y = y + b * .22 + .4; o.scale.set(1 - b * .06, 1 + b * .08, 1 - b * .06); m.emissiveIntensity = .5 + n * .7; }));
  },
  hanabi(s, p) {                                // 碼頭放煙火
    for (let i = 0; i < 9; i++) p.box(.62, .16, 3, i % 2 ? '#c08f60' : '#b28052', -3.4 + i * .68, .75, 0, { r: .04 }); for (const x of [-3.2, -.8, 1.9]) for (const z of [-1.3, 1.3]) p.cyl(.15, .15, 1.7, '#7d5636', x, -.4, z, { n: 10 });
    for (const [x, z, c] of [[-.5, -.5, '#e8443a'], [.5, .4, '#3f7fff'], [1.4, -.5, '#ffbe3d'], [-1.4, .5, '#35c98c']]) p.cyl(.27, .3, 1.1, c, x, .9, z, { n: 16, rz: x * -.08 }).tor(.28, .05, '#fff3d6', x * 1.0, 1.95, z, { rx: PI / 2, n: 16 });
    lamp(p, -3, .9, 1.2); lamp(p, 2.1, .9, -1.2);
    // 煙火：每顆火星後面拖一小段尾巴，往下垂
    const N = 5, M = 110, K = 6, S = N * M * K, pos = new Float32Array(S * 3), co = new Float32Array(S * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(co, 3));
    const pt = new T.Points(g, new T.PointsMaterial({ size: .62, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pt.frustumCulled = false; p.o.add(pt);
    const flash = Array.from({ length: N }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: dot, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); p.o.add(m); return m; });
    const dirs = Array.from({ length: M }, (_, i) => { const y = 1 - 2 * (i + .5) / M, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r, .86 + .14 * Math.sin(i * 7)]; }), pal = ['#ffc24d', '#ff5fa8', '#4fd2ff', '#ffb02e', '#ff7a3d', '#b98aff'].map(c => new T.Color(c));
    anims.push((t, n) => { const G = .35 + n * .85; for (let i = 0; i < N; i++) { const L = 4.4, u = t / L + i / N, k = Math.floor(u), q = (u - k) * L, h = Math.sin(k * 12.9 + i * 78.2), h2 = Math.sin(k * 39.3 + i * 11.1), X = h * 6 + 1, Y = 9.5 + h2 * 1.8, Z = h * h2 * 3, c = pal[Math.abs(k * 3 + i) % 6], R = 4 + h2 * .8, up = q < .9, F = flash[i], fl = up ? 0 : Math.exp(-(q - .9) * 3.2); F.position.set(X, Y, Z); F.scale.setScalar(9 + 5 * (1 - fl)); F.material.color.copy(c); F.material.opacity = fl * G * .8;
      for (let j = 0; j < M; j++) { const d = dirs[j]; for (let e = 0; e < K; e++) { const o = ((i * M + j) * K + e) * 3; let b = 0; if (up) { if (j < 4) { const w = Math.max(0, q / .9 - (j * K + e) * .012); pos[o] = X * w; pos[o + 1] = 1.9 + (Y - 1.9) * (1 - (1 - w) ** 2); pos[o + 2] = Z * w; b = .9 - (j * K + e) * .036; } } else { const a = Math.max(0, q - .9 - e * .075 * (1 + (q - .9) * .5)), v = (1 - Math.exp(-a * 2.1)) * R * d[3]; pos[o] = X + d[0] * v; pos[o + 1] = Y + d[1] * v - a * a * .36; pos[o + 2] = Z + d[2] * v; b = Math.max(0, 1 - (q - .9) / 3.3) ** 1.3 * (1 - e / K) * (q > 2.6 ? .55 + .45 * Math.sin(t * 26 + j * 5) : 1); }
        b *= G; const w = up ? .5 : Math.max(0, .75 - (q - .9) * 1.6) * (1 - e / K); co[o] = (c.r + (1 - c.r) * w) * b; co[o + 1] = (c.g + (1 - c.g) * w) * b; co[o + 2] = (c.b + (1 - c.b) * w) * b; } } } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; });
  },
  soon(s, p) {                                  // 羊年牧場，還在蓋
    p.box(6.2, .12, 4.4, '#8fcf62', 0, 0, .1, { r: .06 }); for (let i = 0; i < 8; i++) for (const z of [-2, 2.2]) if (!(z > 0 && (i === 3 || i === 4))) p.box(.14, .8, .14, '#fff8ea', -3 + i * .86, .05, z, { r: .04 }); for (const z of [-2]) for (const y of [.35, .62]) p.box(6.1, .09, .07, '#fff8ea', 0, y, z, { r: .02 }); for (const x of [-1.95, 2.02]) for (const y of [.35, .62]) p.box(2.1, .09, .07, '#fff8ea', x, y, 2.2, { r: .02 }); for (const x of [-3, 3.02]) for (const y of [.35, .62]) p.box(.07, .09, 4.2, '#fff8ea', x, y, .1, { r: .02 });
    p.box(2.4, 1.6, 1.8, '#c9473c', -1.3, .1, -.7, { r: .05 }).box(.9, 1.1, .06, '#fff3df', -1.3, .1, .24, { r: .04 }); const q = new T.Shape(); q.moveTo(-1.45, 0); q.lineTo(1.45, 0); q.lineTo(.95, .75); q.lineTo(0, 1.1); q.lineTo(-.95, .75); p.geo(new T.ExtrudeGeometry(q, { depth: 2, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 }), '#7a5b4d', -1.3, 1.7, -1.7);
    p.box(.12, 1.5, .12, '#8a5a3c', 1.2, .1, 1.2).box(.12, 1.5, .12, '#8a5a3c', 2.6, .1, 1.2); p.box(2.3, .95, .1, '#ffc52e', 1.9, .95, 1.2, { r: .1 }); p.pic(sign('整修中', '#ffc52e', '#2c2a35', 256, 100, 72), 2.05, .8, 1.9, 1.43, 1.27);
    for (const [x, z, c] of [[.3, .2, '#ff5f9e'], [1.7, -.8, '#3f7fff'], [-1, 1.2, '#ffc52e']]) { const g = new Part(p.o, x, .12, z, x * 2); sheep(g, .8, c); g.done(false); anims.push(t => { g.o.rotation.z = Math.sin(t * 1.2 + x * 4) * .04; g.o.rotation.y = x * 2 + Math.sin(t * .4 + x) * .5; }); }
  },
};
function mug(p, x, y, z, s) { p.cyl(.62 * s, .56 * s, 1.35 * s, '#ffb52e', x, y, z, { n: 28, m: 'gloss', c2: '#e88a12' }).tor(.36 * s, .1 * s, '#fff3dc', x + .78 * s, y + .68 * s, z, { m: 'gloss', n: 20 }).cyl(.66 * s, .66 * s, .12 * s, '#fff3dc', x, y - .02 * s, z, { n: 28, m: 'gloss' }); for (let i = 0; i < 9; i++) { const a = i * .7; p.sph(.24 * s, '#fffdf6', x + Math.cos(a) * .42 * s, y + 1.4 * s + (i % 3) * .05 * s, z + Math.sin(a) * .42 * s, { n: 10 }); } p.sph(.4 * s, '#fffdf6', x, y + 1.52 * s, z, { n: 12 }); }

/* ---------- 地面貼圖：草地、步道、地標底下的陰影 ---------- */
const TW = 74, TH = 54, uv = (x, z, W, H) => [(x / TW + .5) * W, (z / TH + .5) * H];
const PATHS = [[[-29, 12], [-24, 12], [-17.5, 13.6], [-10, 14.4], [-4, 15.2], [4, 15], [12, 15], [19, 14.2], [26, 11.4], [33, 9.5]], [[-20, 2.6], [-14, 5.2], [-8, 5.8], [-1, 5.4], [4.2, 5], [11, 5.6], [18.6, 6.2]], [[-14, 5.2], [-12.4, 9], [-10, 14.4]], [[1.4, 15], [1.9, 9], [-.6, 5.4]], [[11, 5.6], [13.4, 9.6], [13, 15]], [[-.6, 5.4], [-1.8, 1], [-1.2, -4.8]], [[18.6, 6.2], [23.5, 7.6], [26, 11.4]]];
const ground = canvas(2048, 1494, (g, W, H) => {
  g.fillStyle = '#86cb63'; g.fillRect(0, 0, W, H); const q = W / TW;
  for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() * H, r = rr(12, 90); const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, i % 2 ? 'rgba(168,222,112,.16)' : 'rgba(70,168,92,.13)'); k.addColorStop(1, 'rgba(120,200,90,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const way = (w, c, dy = 0) => { g.strokeStyle = c; g.lineWidth = w * q; g.lineCap = g.lineJoin = 'round'; for (const P of PATHS) { g.beginPath(); P.forEach(([x, z], i) => { const [a, b] = uv(x, z, W, H); if (!i) g.moveTo(a, b + dy); else { const [c1, d1] = uv(...P[i - 1], W, H), [e, f] = P[i + 1] ? uv(...P[i + 1], W, H) : [a, b]; i < P.length - 1 ? g.quadraticCurveTo(a, b + dy, (a + e) / 2, (b + f) / 2 + dy) : g.lineTo(a, b + dy); } }); g.stroke(); } };
  way(2.15, 'rgba(60,130,70,.35)', 4); way(1.95, '#f0d9ae'); way(1.5, '#f9e9c8');
  for (const k in SPOTS) { const [x, y, z] = SPOTS[k]; if (y !== 0) continue; const [a, b] = uv(x, z, W, H), r = 4.4 * q, e = g.createRadialGradient(a, b, r * .45, a, b, r); e.addColorStop(0, 'rgba(38,92,66,.42)'); e.addColorStop(1, 'rgba(38,92,66,0)'); g.fillStyle = e; g.save(); g.translate(a, b); g.scale(1, .8); g.translate(-a, -b); g.fillRect(a - r, b - r, r * 2, r * 2); g.restore(); }
  for (let i = 0; i < 1500; i++) { const x = rnd() * W, y = rnd() * H; g.fillStyle = ['#fff', '#ffe27a', '#ff9fb8', 'rgba(60,150,80,.6)', 'rgba(60,150,80,.6)'][i % 5]; g.beginPath(); g.arc(x, y, rr(1.5, 3), 0, 7); g.fill(); }
});
const slab = (f, y0, h, bev, mat, bs = bev * 1.1) => { const s = new T.Shape(), n = 120; for (let i = 0; i < n; i++) { const [x, z] = f(i / n * PI * 2); i ? s.lineTo(x, -z) : s.moveTo(x, -z); } const g = new T.ExtrudeGeometry(s, { depth: h - bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bs, bevelOffset: -bs, bevelSegments: 6, curveSegments: 1 }); g.rotateX(-PI / 2); g.translate(0, y0, 0); const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / TW + .5; u[i * 2 + 1] = .5 - p.getZ(i) / TH; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); smooth(g); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; return m; };
function smooth(g) { const p = g.attributes.position, map = new Map(); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`, a = map.get(k) || map.set(k, [0, 0, 0]).get(k); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const a = map.get(`${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } }

/* ---------- 海 ---------- */
const seaMat = new T.ShaderMaterial({
  uniforms: { t: { value: 0 }, night: { value: 0 } },
  vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;varying vec2 p;uniform float t,night;
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float r=h(i+g);vec2 o=g+.5+.38*sin(t*.55+6.28*vec2(r,h(i+g+7.)))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){float a=atan(p.y,p.x*${(RZ / RX).toFixed(4)}*1.);vec2 e=vec2(${RX}.,${RZ}.);a=atan(p.y/e.y,p.x/e.x);float w=1.+.045*sin(3.*a+1.)+.03*sin(5.*a+2.2)+.02*sin(8.*a);
float d=(length(p/e)/w-1.)*24.;d-=3.7;
vec3 c=mix(vec3(.50,.93,.86),vec3(.13,.74,.80),smoothstep(0.,7.,d));c=mix(c,vec3(.05,.55,.74),smoothstep(5.,26.,d));c=mix(c,vec3(.03,.42,.66),smoothstep(24.,70.,d));
float k=cell(p*.27+vec2(t*.05,0.));float br=.5+.5*sin(p.x*.13+t*.1)*sin(p.y*.17-t*.08);float ca=smoothstep(.16,.0,k)*br;c+=ca*mix(.13,.035,smoothstep(0.,26.,d));
float n=sin(a*17.+t*.3)*.25+sin(a*31.-t*.4)*.16;float r1=d-(.15+.35*sin(t*.7)+n);float r2=d-(2.+.5*sin(t*.7-1.2)+n*1.6);
float f=smoothstep(.42,.25,abs(r1))+.55*smoothstep(.22,.1,abs(r2));c=mix(c,vec3(1.),clamp(f,0.,1.)*.9);
vec3 q=c*vec3(.13,.26,.46)+vec3(.02,.02,.09);q+=f*.10;c=mix(c,q,night);gl_FragColor=vec4(pow(c,vec3(1.)),1.);}`
});

/* ---------- 組起來 ---------- */
let R, scene, cam, sun, hemi, canvasEl, night = 0, nightTo = 0, az = 0, azTo = 0, vel = 0, focus = null, mix = 0, W = 1, H = 1, clouds = [], hits = [], over = null, running = true, touched = false, last = 0, clock = 0, dim = {}, shot = false;
const api = {};
function init(cv) {
  canvasEl = cv; R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 5, 400);
  hemi = new T.HemisphereLight('#dff1ff', '#c9b48c', 1.75); scene.add(hemi); sun = new T.DirectionalLight('#fff0d2', 2.5); sun.position.set(-30, 46, 30); sun.castShadow = true; const sc = sun.shadow; sc.mapSize.set(2048, 2048); Object.assign(sc.camera, { left: -40, right: 40, top: 34, bottom: -34, near: 1, far: 130 }); sc.bias = -.0006; sc.normalBias = .06; sc.radius = 4; scene.add(sun);
  const sea = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-PI / 2), seaMat); sea.position.y = -.95; scene.add(sea);
  const sand = new T.MeshStandardMaterial({ color: '#f7dfae', roughness: .95 }), grass = new T.MeshStandardMaterial({ map: ground, roughness: .95 }), rock = new T.MeshStandardMaterial({ color: '#6fb95a', roughness: .95 });
  scene.add(slab(a => edge(a, 1, 2.9), -1.7, 1.35, .5, sand), slab(a => edge(a, .985, 0), -.9, .9, .35, grass));
  const E = (h, x) => slab(a => [h.x + Math.cos(a) * h.rx * (1 + .05 * Math.sin(3 * a + 2)), h.z + Math.sin(a) * h.rz * (1 + .05 * Math.sin(4 * a))], -.2, h.h + .2, 1.6, x, 1.7); scene.add(E(HILL, grass), E(PEAK, rock));
  const p = new Part(scene);                    // 樹、椰子樹、石頭、招牌字
  const word = [...(api.word || ISLAND)].filter(c => GLYPHS[c]), size = c => (/[A-Z]/.test(c) ? 4.9 : 5.3) * (word.length > 3 ? .95 : 1); let x = -word.reduce((a, c) => a + GLYPHS[c].w * size(c) + .15, 0) / 2; for (const ch of word) { const J = ch === '島', G = GLYPHS[ch], S = size(ch), Z = !/[A-Z]/.test(ch), sh = G.c.map(k => { const q = new T.Shape(); for (const [o, ...a] of k) { const b = a.map(v => v * S); o === 'M' ? q.moveTo(...b) : o === 'L' ? q.lineTo(...b) : o === 'Q' ? q.quadraticCurveTo(...b) : q.bezierCurveTo(...b); } return q; });
    const outer = [], holes = [], ar = q => T.ShapeUtils.area(q.getPoints()), sgn = ar([...sh].sort((a, b) => Math.abs(ar(b)) - Math.abs(ar(a)))[0]) > 0; for (const q of sh) (T.ShapeUtils.area(q.getPoints()) > 0) === sgn ? outer.push(q) : holes.push(q); for (const h of holes) { const pt = h.getPoints()[0]; const o = outer.find(o => inside(pt, o.getPoints())) || outer[0]; o.holes.push(h); }
     p.geo(new T.ExtrudeGeometry(outer, { depth: .7, bevelEnabled: true, bevelSize: Z ? .015 : .06, bevelThickness: Z ? .03 : .08, bevelSegments: 2, curveSegments: 6 }), J ? '#ff5d4d' : '#ffffff', x + PEAK.x, PEAK.h + (Z ? .75 : .4), PEAK.z + .6, { m: 'sign', c2: J ? '#f0452f' : '#ffeeda' }); x += G.w * S + .15; }
  for (const i of [-6.5, -2.5, 1.5, 5.8]) p.cyl(.1, .1, 1.4, '#8a5a3c', PEAK.x + i - .5, PEAK.h - .3, PEAK.z + .4, { n: 8 });
  const clear = (x, z, k) => Object.values(SPOTS).every(([a, , b]) => Math.hypot(x - a, (z - b) * 1.15) > k) && PATHS.every(P => P.every((q, i) => !i || seg(x, z, ...P[i - 1], ...q) > 1.7));
  let put = 0; for (let i = 0; i < 900 && put < 46; i++) { const a = rnd() * PI * 2, k = Math.sqrt(rnd()) * .9, [x, z] = edge(a, k); const h = Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz), pk = Math.hypot((x - PEAK.x) / PEAK.rx, (z - PEAK.z) / PEAK.rz); if ((h > .86 && h < 1.12) || pk < 1.25 || !clear(x, z, 5.8)) continue; tree(p, x, h < .9 ? 2.55 : 0, z, rr(.75, 1.25), ['#63b85c', '#7cc65a', '#4fa866'][i % 3]); put++; }
  for (const [a, s, l] of [[2.95, 1.2, -.35], [2.1, 1.1, -.2], [1.2, 1.15, .3], [.95, .95, .35], [.2, 1.2, .3], [-.2, 1, .35], [3.5, 1.15, -.35], [1.75, 1, .15]]) { const [x, z] = edge(a, 1, .9); palm(p, x, -.4, z, s, l); }
  for (let i = 0; i < 26; i++) { const [x, z] = edge(i * .77, 1, rr(2.4, 3.6)); p.sph(rr(.2, .55), i % 3 ? '#c9bfae' : '#b3a893', x, -.75, z, { n: 7, sy: .7 }); }
  for (const [x, z, c] of [[-10.5, 22.9, '#ff6f5e'], [-6.6, 23.6, '#3fb6d8'], [14, 22, '#ffc52e']]) { p.cyl(.05, .05, 1.7, '#fff', x, -.4, z, { n: 6, rz: .15 }).cone(1.1, .5, c, x - .15, 1.05, z, { n: 10, rz: .15 }).box(.7, .1, 1.5, '#fff', x + .9, -.38, z, { r: .04 }).box(.7, .1, .5, c, x + .9, -.22, z - .6, { r: .04, rx: -.4 }); }
  p.done();
  for (const id in SPOTS) { const [x, y, z, ry, s] = SPOTS[id], root = new Part(scene, x, y, z, ry); root.o.scale.setScalar(s); BUILD[id](null, root); root.done(); const h = { space: 7, art: 6, gold: 7.2, bonus: 9.2, cake: 9.6, quiz: 4.8, race: 3.4, beer: 5.6, cat: 4.2, bingo: 3.4, jelly: 4.8, hanabi: 3.4, soon: 3 }[id]; const m = new T.Mesh(new T.CylinderGeometry(3.4, 3.6, h, 10), new T.MeshBasicMaterial({ visible: false })); m.position.y = h / 2; m.userData.id = id; root.o.add(m); hits.push(m); sites[id] = { o: root.o, s, h, pop: 0, x, y, z }; }
  // 船、鯨魚尾巴、雲
  const boat = new Part(scene); boat.box(2.6, .55, 1.1, '#ff6f5e', 0, 0, 0, { r: .25 }).box(2.3, .12, .9, '#fff3df', 0, .5, 0).cyl(.05, .05, 2.6, '#8a5a3c', .1, .5, 0, { n: 7 }); const sl = new T.Shape(); sl.moveTo(0, 0); sl.lineTo(1.35, 0); sl.quadraticCurveTo(.9, 1.2, 0, 2.1); boat.geo(new T.ExtrudeGeometry(sl, { depth: .05, bevelEnabled: false }), '#ffffff', .2, .85, 0); boat.done(false); anims.push(t => { const a = t * .045 + 1.1; boat.o.position.set(Math.cos(a) * 45, -.85 + Math.sin(t * 1.4) * .08, Math.sin(a) * 33); boat.o.rotation.set(Math.sin(t) * .05, -a - PI / 2, Math.sin(t * 1.2) * .05); });
  const duck = new Part(scene); duck.sph(.9, '#ffd53e', 0, .5, 0, { sx: 1.25, sy: .8, m: 'gloss' }).sph(.56, '#ffd53e', .7, 1.4, 0, { m: 'gloss' }).cone(.2, .45, '#ff8a2b', 1.3, 1.1, 0, { rz: -PI / 2, n: 10 }).sph(.08, '#222', 1.08, 1.55, .3, { n: 7 }).sph(.08, '#222', 1.08, 1.55, -.3, { n: 7 }).cone(.4, .7, '#ffd53e', -1.05, .55, 0, { rz: .9, n: 10 }); duck.done(false); anims.push(t => { duck.o.position.set(-3 + Math.sin(t * .12) * 5, -1 + Math.sin(t * 1.7) * .12, 28); duck.o.rotation.set(0, Math.cos(t * .12) > 0 ? .3 : PI - .3, Math.sin(t * 1.7) * .08); });
  const cm = new T.MeshStandardMaterial({ color: '#fff', emissive: '#bcd6ea', emissiveIntensity: .35, roughness: 1 }); for (const [x, y, z, s] of [[-9, 12, -34, 1.35], [36, 15, -20, 1.7], [-44, 10, 6, 1.1]]) { const g = new T.Group(); for (const [a, b, c, r] of [[0, 0, 0, 1.6], [1.7, -.2, .2, 1.2], [-1.7, -.25, 0, 1.15], [.7, .8, -.2, 1.15], [2.8, -.5, 0, .75], [-2.8, -.5, .1, .7]]) { const m = new T.Mesh(new T.SphereGeometry(r, 18, 14), cm); m.position.set(a, b, c); m.scale.y = .82; g.add(m); } g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); clouds.push([g, x]); } api.cm = cm;
  R.shadowMap.needsUpdate = true; resize(); input(); requestAnimationFrame(loop);
}
const seg = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(x - a - u * t, y - b - v * t); };
const inside = (p, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > p.y) !== (P[j].y > p.y) && p.x < (P[j].x - P[i].x) * (p.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) r = !r; return r; };
function resize() { const b = canvasEl.getBoundingClientRect(); if (!b.width) return; W = b.width; H = b.height; R.setPixelRatio(Math.min(devicePixelRatio || 1, api.low ? 1.25 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
const look = V(0, 0, 0), eye = V(0, 0, 0), a1 = V(0, 0, 0), b1 = V(0, 0, 0);
function place() {
  const half = cam.fov * PI / 360, narrow = W / H < 1, el = narrow ? .74 : .6, fitW = (narrow ? 20.5 : 38) / (Math.tan(half) * cam.aspect), fitH = 21 / Math.tan(half), D = Math.max(fitW, fitH);
  a1.set(0, narrow ? 0 : 1.2, narrow ? 1 : .5); b1.set(Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D).add(a1);
  if (narrow) { const px = Math.sin(az), pz = Math.cos(az); a1.x += px * 4; a1.z += pz * 2; }
  if (focus && mix > .001) { const s = sites[focus.id], e = mix * mix * (3 - 2 * mix), d = (narrow ? 44 : 40) * (focus.id === 'hanabi' ? 1.5 : 1), sa = az * .4 + SPOTS[focus.id][3] * .8, T1 = V(s.x, s.y + s.h * (focus.id === 'hanabi' ? 1.7 : .42), s.z); const right = V(Math.cos(sa), 0, -Math.sin(sa)); if (!narrow) T1.addScaledVector(right, 5.2 * Math.min(1, cam.aspect / 1.7)); else T1.y -= 4.6; const E1 = V(Math.sin(sa) * .86 * d, .5 * d, Math.cos(sa) * .86 * d).add(T1); a1.lerp(T1, e); b1.lerp(E1, e); }
  cam.position.copy(b1); cam.lookAt(a1); cam.updateMatrixWorld();
}
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!running || document.hidden) return; clock += api.still ? 0 : dt; perf(dt);
  night += (nightTo - night) * Math.min(1, dt * 2.2); if (!touched && !focus && !api.still) azTo = Math.sin(clock * .12) * .16; azTo += vel * dt; vel *= Math.exp(-dt * 3.5); az += (azTo - az) * Math.min(1, dt * 7); mix += ((focus && focus.on ? 1 : 0) - mix) * Math.min(1, dt * 4.2); if (focus && !focus.on && mix < .002) focus = null;
  paint();
}
function paint() {
  const t = clock, n = night; for (const f of anims) f(t, n);
  for (const id in sites) { const s = sites[id]; s.pop += ((over === id && !focus ? 1 : 0) - s.pop) * .18; const q = s.s * (1 + s.pop * .07); s.dim = (s.dim ?? 0) + ((dim[id] ? 1 : 0) - (s.dim ?? 0)) * .15; s.o.scale.set(q * (1 - s.dim * .18), q * (1 - s.dim * .62), q * (1 - s.dim * .18)); }
  clouds.forEach(([g, x], i) => { g.visible = W / H > 1; }); clouds.forEach(([g, x], i) => g.position.x = x + Math.sin(t * .05 + i * 2) * 4);
  seaMat.uniforms.t.value = t; seaMat.uniforms.night.value = n; hemi.intensity = 1.75 - n * .55; hemi.color.setRGB(.74 - n * .36, .88 - n * .42, 1); hemi.groundColor.setRGB(.58 - n * .3, .45 - n * .2, .27 + n * .2); sun.intensity = 2.5 - n * 1.6; mats.sign.emissive.setRGB(n * .5, n * .3, n * .16); sun.color.setRGB(1 - n * .42, .87 - n * .27, .64 + n * .36); mats.glow.color.setScalar(.94 + n * .3); api.cm.emissiveIntensity = .35 - n * .25;
  for (const h of halos) h.material.opacity = n * .62; place(); R.render(scene, cam); labels();
}
/* 太慢就自動降畫質 */
let acc = 0, cnt = 0; function perf(dt) { acc += dt; if (++cnt === 50) { if (acc / 50 > .036 && !api.low) { api.low = true; resize(); } acc = cnt = 0; } }

/* ---------- 名牌：跟著地標走，擠到就縮成圓點 ---------- */
let tags = {}; const v0 = V(0, 0, 0);
function labels() {
  const done = [], L = []; for (const id in tags) { const s = sites[id]; v0.set(s.x, s.y + ({ cake: 6.3, space: 5.4, art: 5.2 }[id] || s.h) * s.s + .5, s.z).project(cam); L.push([id, (v0.x * .5 + .5) * W, (-v0.y * .5 + .5) * H, v0.z]); }
  L.sort((a, b) => a[3] - b[3]); const hide = focus && focus.on;
  for (const [id, x, y] of L) { const e = tags[id], w = e._w || (e._w = e.firstElementChild.offsetWidth + 6), h = 34, b = [x - w / 2, y - h, x + w / 2, y]; const off = x < 8 || x > W - 8 || y < 70; const hit = done.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]); const small = hit || b[0] < 4 || b[2] > W - 4; if (!small && !off) done.push(b); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const k = (hide || off ? 'gone' : small ? 'dot' : '') + (dim[id] ? ' dim' : ''); if (e.dataset.k !== k) { e.dataset.k = k; e.className = 'tag ' + k; } }
}
/* ---------- 拖曳轉島、點地標 ---------- */
function input() {
  const ray = new T.Raycaster(), m = new T.Vector2(); const pick = e => { const b = canvasEl.getBoundingClientRect(); m.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(m, cam); const h = ray.intersectObjects(hits)[0]; return h && !dim[h.object.userData.id] ? h.object.userData.id : null; };
  let d = null; canvasEl.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, l: e.clientX, m: 0, t: e.timeStamp }; vel = 0; });
  addEventListener('pointermove', e => { if (!d) { if (e.target === canvasEl && e.pointerType === 'mouse') { over = pick(e); canvasEl.style.cursor = over ? 'pointer' : 'grab'; } else over = null; return; } const k = e.clientX - d.l; d.l = e.clientX; d.m = Math.max(d.m, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (d.m > 6 && !(focus && focus.on)) { touched = true; const q = k / W * -3.2; azTo += q; vel = q / Math.max(.008, (e.timeStamp - d.t) / 1000) * .6; vel = Math.max(-3, Math.min(3, vel)); } d.t = e.timeStamp; });
  const up = e => { if (d && d.m <= 6 && e.type === 'pointerup' && e.target === canvasEl) { const id = pick(e); api.onpick && api.onpick(id); } d = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('resize', resize); new ResizeObserver(resize).observe(canvasEl);
}
return Object.assign(api, { init, resize, focus(id) { if (id) { focus = { id, on: true }; over = null; } else if (focus) focus.on = false; }, turn(d) { touched = true; vel = 0; azTo += d; }, night(v) { nightTo = v ? 1 : 0; }, run(v) { running = v; }, tags(o) { tags = o; }, dim(o) { dim = o; }, over(id) { over = id; },
  debug(o) { if ('t' in o) clock = o.t; if ('n' in o) night = nightTo = o.n; if ('az' in o) { az = azTo = o.az; touched = true; } if ('f' in o) { focus = o.f ? { id: o.f, on: true } : null; mix = o.f ? 1 : 0; } paint(); }, info: () => R.info.render });
})();
