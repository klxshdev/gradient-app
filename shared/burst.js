// Эффекты на галочку домашки: частицы на временном холсте. Холст живёт меньше секунды и удаляется,
// поэтому пока ничего не отмечаешь, эффекты не занимают ни памяти, ни процессора.
// Файл ни от чего не зависит: его же подключает маленькое окно расширения.

const PMG_PARTY = ['#FF5C7A', '#FFB52E', '#3FD07A', '#2F9BFF', '#A56BFF', '#FF8AD0'];
const pmgFxStar = (c, r, k, n) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r, a = i * Math.PI / n - Math.PI / 2; c.lineTo(q * Math.cos(a), q * Math.sin(a)); } c.closePath(); c.fill(); };

// n — сколько частиц, v — скорость от и до, g — тяжесть (минус — летят вверх), drag — торможение, life — жизнь в кадрах,
// s — размер, sway — покачивание, up — праздник поднимается снизу, а не сыплется сверху.
const PMG_FX = {
  confetti: { n: 30, v: [3, 8], g: .15, drag: .95, life: [46, 70], s: [3.4, 5.6], spin: .3, cols: PMG_PARTY,
    draw: (c, p) => { c.scale(1, Math.cos(p.t * .28 + p.w)); if (p.i % 4) c.fillRect(-p.s * .55, -p.s, p.s * 1.1, p.s * 2); else { c.beginPath(); c.arc(0, 0, p.s * .8, 0, 7); c.fill(); } } },
  stars: { n: 20, v: [2.2, 6.4], g: .12, drag: .95, life: [40, 60], s: [4, 8], spin: .16, cols: ['#FFD23D', '#FFB52E', '#FFE98A', '#A58BFF'],
    draw: (c, p) => pmgFxStar(c, p.s, .46, 5) },
  fireworks: { n: 34, v: [5.5, 7.5], g: .05, drag: .915, life: [32, 50], s: [2.6, 3.8], even: true, cols: PMG_PARTY, free: true,
    draw: (c, p) => { c.lineWidth = p.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); c.stroke(); if (p.i % 3 === 0 && p.t % 6 < 3) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.s * .8, 0, 7); c.fill(); } } },
  bubbles: { n: 17, v: [1.4, 4.6], g: -.055, drag: .95, life: [46, 74], s: [3, 10], sway: .5, up: true, cols: ['#7FE9FF', '#A5F3FF', '#5EEAD4'],
    draw: (c, p, k) => { const r = p.s * (k > .88 ? 1 + (k - .88) * 4 : 1); c.lineWidth = 1.3; c.globalAlpha *= .28; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.globalAlpha /= .28; c.strokeStyle = '#2CC4DC'; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * .35, -r * .38, r * .2, 0, 7); c.fill(); } },
  pearls: { n: 20, v: [2.4, 6.6], g: .24, drag: .965, life: [40, 58], s: [3, 6], cols: ['#E9DDFF', '#FFC9DC', '#BFE8FF', '#FFE9B0'],
    draw: (c, p) => { c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fill(); c.lineWidth = .8; c.strokeStyle = '#8CA2C6'; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-p.s * .32, -p.s * .35, p.s * .3, 0, 7); c.fill(); } },
  pixels: { n: 30, v: [2.4, 6.8], g: .1, drag: .945, life: [34, 54], s: [4, 8], free: true, cols: ['#FF3D9A', '#29E7FF', '#FFD23D', '#7A3CFF'],
    draw: (c, p, k) => { const q = 4, s = k > .7 ? 4 : p.s > 6 ? 8 : 4; c.fillRect(Math.round(p.x / q) * q, Math.round(p.y / q) * q, s, s); } },
  bolts: { n: 13, v: [.6, 1.4], g: 0, drag: .9, life: [18, 34], s: [16, 34], even: true, free: true, cols: ['#29E7FF', '#8F7BFF', '#19C8F0', '#FFE45C'],
    draw: (c, p, k) => { if (p.t % 5 > 3.4) return; const a = p.a, r0 = 16 + k * 26, L = p.s * (1 - k * .4), nx = -Math.sin(a), ny = Math.cos(a); c.lineWidth = 2.4 * (1 - k) + .8; c.lineJoin = 'round'; c.beginPath();
      for (let i = 0; i <= 4; i++) { const r = r0 + L * i / 4, z = i % 4 ? (i % 2 ? 5 : -5) * (p.i % 2 ? 1 : -1) : 0; c.lineTo(p.x0 + Math.cos(a) * r + nx * z, p.y0 + Math.sin(a) * r + ny * z); } c.stroke(); } },
  hearts: { n: 15, v: [1.6, 4.8], g: -.06, drag: .95, life: [46, 70], s: [4, 9], sway: .45, up: true, cols: ['#FF5C93', '#FF9BC0', '#EC3F72', '#FFC1D8'],
    draw: (c, p) => { const s = p.s / 9; c.scale(s, s); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-14, -1, -9, -10, -4, -9); c.bezierCurveTo(-1.5, -9, 0, -6.5, 0, -5); c.bezierCurveTo(0, -6.5, 1.5, -9, 4, -9); c.bezierCurveTo(9, -10, 14, -1, 0, 9); c.fill(); } },
  petals: { n: 22, v: [1.8, 5.4], g: .05, drag: .94, life: [52, 80], s: [5, 9], sway: .7, spin: .09, cols: ['#FFB3D0', '#FF8FB8', '#FFD9E8', '#F56FA1'],
    draw: (c, p) => { const s = p.s / 9; c.scale(s, s * (.55 + .45 * Math.abs(Math.cos(p.t * .09 + p.w)))); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-9, 3, -8, -7, -2, -9); c.lineTo(0, -6.5); c.lineTo(2, -9); c.bezierCurveTo(8, -7, 9, 3, 0, 9); c.fill(); } },
  dots: { n: 10, v: [2, 4.4], g: .1, drag: .94, life: [24, 38], s: [2, 3], cols: ['#9AA3B2', '#B5BDCA'],
    draw: (c, p) => { c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fill(); } },
  crumbs: { n: 14, v: [1.8, 4.6], g: .26, drag: .96, life: [26, 40], s: [2, 4], spin: .2, cols: ['#B98248', '#D9A566', '#9A6A36'],
    draw: (c, p) => { c.beginPath(); c.moveTo(-p.s, 0); c.lineTo(0, -p.s * .8); c.lineTo(p.s, -p.s * .1); c.lineTo(p.s * .4, p.s * .8); c.closePath(); c.fill(); } },
  leaves: { n: 20, v: [1.8, 5.2], g: .06, drag: .94, life: [52, 80], s: [6, 10], sway: .8, spin: .1, cols: ['#F08A24', '#D9402E', '#F5BE3A', '#B8642A'],
    draw: (c, p) => { const s = p.s / 9; c.scale(s, s * (.5 + .5 * Math.abs(Math.cos(p.t * .08 + p.w)))); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-9, 5, -8, -4, 0, -10); c.bezierCurveTo(8, -4, 9, 5, 0, 9); c.fill(); c.strokeStyle = '#7A3B1055'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 13); c.lineTo(0, -6); c.stroke(); } },
  coins: { n: 20, v: [3, 7.4], g: .26, drag: .965, life: [42, 60], s: [4.5, 7], cols: ['#FFCF45', '#FFC02A', '#FFE07A'],
    draw: (c, p) => { const w = Math.max(.12, Math.abs(Math.cos(p.t * .2 + p.w))); c.scale(w, 1); c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fill(); c.strokeStyle = '#B87400'; c.lineWidth = 1.1; c.stroke(); c.beginPath(); c.moveTo(0, -p.s * .5); c.lineTo(0, p.s * .5); c.stroke(); } },
  notes: { n: 15, v: [1.6, 4.6], g: -.05, drag: .95, life: [46, 70], s: [6, 9], sway: .6, up: true, cols: PMG_PARTY,
    draw: (c, p) => { const s = p.s / 9; c.rotate(Math.sin(p.t * .1 + p.w) * .3); c.scale(s, s); c.beginPath(); c.ellipse(-4, 7, 4, 3, -.3, 0, 7); c.fill(); c.fillRect(-1.6, -9, 2, 16); c.beginPath(); c.moveTo(-1.6, -9); c.quadraticCurveTo(7, -6, 5, 2); c.quadraticCurveTo(4, -3, -1.6, -4); c.fill(); } },
  ghosts: { n: 11, v: [1.3, 3.8], g: -.05, drag: .95, life: [50, 76], s: [7, 12], sway: .8, up: true, cols: ['#EDEBFF', '#D9D4FF', '#FFFFFF'],
    draw: (c, p, k) => { const s = p.s / 10; c.scale(s, s); c.globalAlpha *= .92; c.beginPath(); c.moveTo(-8, 10); c.lineTo(-8, -1); c.arc(0, -1, 8, Math.PI, 0); c.lineTo(8, 10); c.lineTo(5.3, 7.500); c.lineTo(2.700, 10); c.lineTo(0, 7.500); c.lineTo(-2.700, 10); c.lineTo(-5.300, 7.500); c.closePath(); c.fill(); c.strokeStyle = '#8F86E8'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#3A2F9E'; c.beginPath(); c.arc(-3, -1, 1.7, 0, 7); c.arc(3, -1, 1.7, 0, 7); c.fill(); if (k < .35) { c.beginPath(); c.arc(0, 3.4, 1.6, 0, 7); c.fill(); } } },
  butterflies: { n: 13, v: [1.6, 4.4], g: -.035, drag: .955, life: [60, 92], s: [6, 10], sway: 1.1, up: true, cols: ['#FF7AC8', '#6CC3FF', '#FFC24A', '#A98BFF', '#5EE0B0'],
    draw: (c, p) => { const s = p.s / 10, f = .25 + .75 * Math.abs(Math.sin(p.t * .32 + p.w)); c.rotate(Math.sin(p.t * .06 + p.w) * .5); c.scale(s, s); for (const d of [-1, 1]) { c.save(); c.scale(d * f, 1); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(3, -10, 13, -11, 12, -4); c.bezierCurveTo(12, 1, 6, 2, 0, 1); c.bezierCurveTo(7, 3, 8, 10, 4, 10); c.bezierCurveTo(1, 10, 0, 5, 0, 0); c.fill(); c.globalAlpha *= .5; c.fillStyle = '#fff'; c.beginPath(); c.arc(7, -4, 2, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#3A2350'; c.fillRect(-.8, -5, 1.6, 11); } },
  gems: { n: 22, v: [3, 7.6], g: .2, drag: .96, life: [46, 68], s: [5, 9], spin: .14, cols: ['#FF5C86', '#3FE0B8', '#5C93FF', '#B76BFF', '#FFC93D'],
    draw: (c, p) => { const s = p.s / 9; c.scale(s, s); c.beginPath(); c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(11, -2); c.lineTo(0, 10); c.lineTo(-11, -2); c.closePath(); c.fill(); c.fillStyle = '#ffffff8c'; c.beginPath(); c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(4, -2); c.lineTo(-4, -2); c.closePath(); c.fill(); c.fillStyle = '#00000026'; c.beginPath(); c.moveTo(11, -2); c.lineTo(0, 10); c.lineTo(4, -2); c.closePath(); c.fill(); if ((p.t * .14 + p.w) % 6.28 < .9) { c.fillStyle = '#fff'; pmgFxStar(c, 7, .16, 4); } } },
  meteors: { n: 18, v: [6, 9.5], g: .1, drag: .93, life: [34, 54], s: [3.4, 5.6], even: true, free: true, cols: ['#FFB52E', '#FF7A1A', '#FF4D2E'],
    draw: (c, p, k) => { const a = c.globalAlpha; for (let i = 7; i > 0; i--) { c.globalAlpha = a * (1 - i / 8) * .6; c.beginPath(); c.arc(p.x - p.vx * i * 1.1, p.y - p.vy * i * 1.1, p.s * (1 - i / 10), 0, 7); c.fill(); } c.globalAlpha = a; c.fillStyle = k < .5 ? '#FFF6D0' : '#FFD98A'; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill(); } },
  feathers: { n: 24, v: [2.4, 6.4], g: .03, drag: .94, life: [64, 98], s: [9, 15], sway: 1, spin: .06, cols: ['#FF9A1F', '#E8284F', '#FFD23D', '#FF5A1F'],
    draw: (c, p) => { const s = p.s / 13; c.scale(s * (.45 + .55 * Math.abs(Math.cos(p.t * .06 + p.w))), s); c.beginPath(); c.moveTo(0, 11); c.bezierCurveTo(-7, 4, -6, -7, 0, -13); c.bezierCurveTo(6, -7, 7, 4, 0, 11); c.fill(); c.strokeStyle = '#FFF3B8'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -9); c.stroke(); if (p.i % 3 === 0) { c.globalAlpha *= .5 + .5 * Math.sin(p.t * .3 + p.w); c.fillStyle = '#FFF3B8'; c.translate(9, -8); pmgFxStar(c, 6, .18, 4); } } },
  // Частицы раскручиваются по спирали вокруг места, откуда вылетели
  galaxy: { n: 58, v: [1, 1], g: 0, drag: 1, life: [58, 96], s: [1.2, 3.6], even: true, free: true, cols: ['#FF8AE0', '#8FD0FF', '#FFE29A', '#C9A6FF', '#FFFFFF'],
    draw: (c, p, k) => { const e = 1 - Math.pow(1 - k, 2.2), arm = (p.i % 3) * 2.094, r = 8 + e * (46 + p.s * 26), a = arm + e * 4.4 + (p.w - 3.14) * .13 + p.t * .012, x = p.x0 + Math.cos(a) * r, y = p.y0 + Math.sin(a) * r * .72, q = p.s * (1.15 - k * .6); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); if (p.i % 9 === 0) { c.translate(x, y); c.fillStyle = '#fff'; pmgFxStar(c, q * 3.4, .16, 4); } } },
  snow: { n: 20, v: [1.5, 4.8], g: .025, drag: .945, life: [50, 78], s: [3.5, 7.5], sway: .5, spin: .05, cols: ['#7CC6FF', '#A9DCFF', '#5FB4EE', '#D3EEFF'],
    draw: (c, p) => { c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * p.s, y = Math.sin(a) * p.s; c.moveTo(0, 0); c.lineTo(x, y); c.moveTo(x * .6, y * .6); c.lineTo(x * .6 + Math.cos(a + .8) * p.s * .35, y * .6 + Math.sin(a + .8) * p.s * .35); } c.stroke(); } }
};

const pmgFxCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pmgFxOf = (kind) => Object.hasOwn(PMG_FX, kind) ? PMG_FX[kind] : PMG_FX.confetti;
const pmgFxBetween = (r) => r[0] + Math.random() * (r[1] - r[0]);
let pmgFxLive = [];

function pmgFxPart(F, i, x, y, a, v, wait) {
  return { i, x, y, x0: x, y0: y, a, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: pmgFxBetween(F.s), col: F.cols[i % F.cols.length], life: pmgFxBetween(F.life), r: Math.random() * 6.28, w: Math.random() * 6.28, sp: (Math.random() - .5) * 2 * (F.spin || 0), t: 0, wait: wait || 0 };
}

// Холст поверх host. box — место на экране {left, top, w, h}. Скорость не зависит от частоты кадров.
function pmgFxRun(host, box, F, parts, ring) {
  const cv = document.createElement('canvas'), k = Math.min(box.w > 400 ? 1.25 : 2, window.devicePixelRatio || 1);
  cv.className = 'fx-cv';
  cv.setAttribute('aria-hidden', 'true');
  cv.width = Math.round(box.w * k); cv.height = Math.round(box.h * k);
  cv.style.cssText = 'position:fixed;left:0;top:0;width:' + box.w + 'px;height:' + box.h + 'px;pointer-events:none;z-index:2147483000';
  host.appendChild(cv);
  // Внутри панели «fixed» может считаться от самой панели — меряем, куда холст встал, и сдвигаем
  const at = cv.getBoundingClientRect();
  cv.style.left = box.left - at.left + 'px'; cv.style.top = box.top - at.top + 'px';
  const c = cv.getContext('2d'), me = { stop: false };
  pmgFxLive.push(me);
  if (pmgFxLive.length > 3) pmgFxLive[0].stop = true;
  let last = performance.now(), age = 0;
  const end = () => { cv.width = cv.height = 0; cv.remove(); pmgFxLive = pmgFxLive.filter((x) => x !== me); };
  const step = (now) => {
    const dt = Math.min(3, Math.max(.2, (now - last) / 16.67)); last = now; age += dt;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, box.w, box.h);
    let alive = 0;
    if (ring && age < 22) {
      const q = age / 22, e = 1 - Math.pow(1 - q, 3);
      c.globalAlpha = (1 - q) * .8; c.strokeStyle = ring.col; c.lineWidth = 5 * (1 - q) + .5;
      c.beginPath(); c.arc(ring.x, ring.y, 11 + e * ring.r, 0, 7); c.stroke(); alive++;
    }
    for (const p of parts) {
      if (p.wait > 0) { p.wait -= dt; alive++; continue; }
      p.t += dt;
      const q = p.t / p.life;
      if (q >= 1) continue;
      alive++;
      const d = Math.pow(F.drag, dt);
      p.vx *= d; p.vy = p.vy * d + F.g * dt;
      p.x += p.vx * dt + (F.sway ? Math.sin(p.t * .1 + p.w) * F.sway * dt : 0); p.y += p.vy * dt; p.r += p.sp * dt;
      c.save();
      c.globalAlpha = q > .7 ? (1 - q) / .3 : 1;
      c.fillStyle = c.strokeStyle = p.col;
      if (!F.free) { c.translate(p.x, p.y); c.rotate(F.spin ? p.r : 0); }
      F.draw(c, p, q);
      c.restore();
    }
    if (alive && !me.stop && !document.hidden && cv.isConnected) requestAnimationFrame(step); else end();
  };
  requestAnimationFrame(step);
}

// Небольшой взрыв в точке экрана (x, y). power 1 — обычный, до 2 — мощнее.
function pmgBurst(host, x, y, kind, power) {
  if (!host || pmgFxCalm()) return;
  const F = pmgFxOf(kind), S = 300, w = Math.min(2, power || 1), n = Math.round(F.n * w), parts = [];
  for (let i = 0; i < n; i++) {
    const a = F.even ? i / n * 6.283 + (i % 2) * .08 : -Math.PI / 2 + (Math.random() - .5) * (F.g < 0 ? 5 : 5.4);
    parts.push(pmgFxPart(F, i, S / 2, S / 2, a, pmgFxBetween(F.v) * (.85 + w * .15), 0));
  }
  pmgFxRun(host, { left: x - S / 2, top: y - S / 2, w: S, h: S }, F, parts, { x: S / 2, y: S / 2, r: 26 + 14 * w, col: F.cols[0] });
}

// Праздник на всю панель: вся домашка готова или новый уровень.
function pmgCelebrate(host, kind) {
  if (!host || pmgFxCalm()) return;
  const F = pmgFxOf(kind), r = host.getBoundingClientRect(), W = Math.min(r.width, innerWidth - Math.max(0, r.left)), top = Math.max(0, r.top), H = Math.min(innerHeight, r.bottom) - top, parts = [];
  if (W < 40 || H < 40) return;
  const k = Math.sqrt(H / 700);
  if (F.even) { // салют и молнии: несколько вспышек подряд
    for (let b = 0; b < 6; b++) {
      const x = W * (.15 + .7 * ((b * .37 + .2) % 1)), y = H * (.16 + .34 * ((b * .53) % 1)), m = F.n;
      for (let i = 0; i < m; i++) { const p = pmgFxPart(F, i, x, y, i / m * 6.283, pmgFxBetween(F.v) * 1.25, b * 13); p.life *= 1.35; parts.push(p); }
    }
  } else if (F.up) { // пузыри и сердечки поднимаются снизу
    for (let i = 0; i < 74; i++) { const p = pmgFxPart(F, i, Math.random() * W, H + 14, -Math.PI / 2 + (Math.random() - .5) * .5, (7 + Math.random() * 10) * k, Math.random() * 46); p.s *= 1.35; p.life *= 1.9; parts.push(p); }
  } else { // хлопушки из двух нижних углов и дождь сверху
    for (let i = 0; i < 96; i++) {
      const side = i % 2, p = pmgFxPart(F, i, side ? W + 6 : -6, H * .82, side ? -Math.PI * (.6 + Math.random() * .14) : -Math.PI * (.4 - Math.random() * .14), (11 + Math.random() * 17) * k, Math.random() * 9);
      p.life *= 2.1; p.s *= 1.25; parts.push(p);
    }
    for (let i = 0; i < 44; i++) { const p = pmgFxPart(F, i, Math.random() * W, -12, Math.PI / 2, 1 + Math.random() * 3, 14 + Math.random() * 44); p.life *= 2.4; p.s *= 1.2; parts.push(p); }
  }
  pmgFxRun(host, { left: Math.max(0, r.left), top, w: W, h: H }, F, parts, null);
}

// Галочка: пружинка на самом кружке.
function pmgTickPop(el) {
  if (!el || pmgFxCalm() || !el.animate) return;
  el.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.35)', offset: .45 }, { transform: 'scale(.93)', offset: .72 }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
