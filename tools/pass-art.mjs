// Рисунки Gradely Pass: рамки, значки, обложки, огоньки и значки эффектов.
//   node tools/pass-art.mjs   →  пишет SVG в ../pomogator/img/pass (на сайт их копирует build.sh)
//
// Всё нарисовано кодом, поэтому файлы крошечные и одинаково чёткие в любом размере.
// Рамка — два слоя: «a» стоит на месте, «b» двигает CSS (поворот или прозрачность — это почти бесплатно).
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = process.env.OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../pomogator/img/pass');
mkdirSync(OUT, { recursive: true });
readdirSync(OUT).filter((f) => f.endsWith('.svg')).forEach((f) => unlinkSync(path.join(OUT, f)));

// ---------- Помощники ----------
const n = (x) => +x.toFixed(2);
const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
const at = (c, r, deg) => [n(c + r * Math.cos(rad(deg - 90))), n(c + r * Math.sin(rad(deg - 90)))]; // 0° — вверх, по часовой
const range = (k) => Array.from({ length: k }, (_, i) => i);
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sow = (s) => { seed = s; };
const lin = (id, stops, dir = '0 0 0 1') => { const [x1, y1, x2, y2] = dir.split(' '); return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(stops)}</linearGradient>`; };
const radg = (id, stops, o = {}) => `<radialGradient id="${id}" cx="${o.cx ?? .5}" cy="${o.cy ?? .5}" r="${o.r ?? .5}"${o.fx != null ? ` fx="${o.fx}" fy="${o.fy}"` : ''}>${st(stops)}</radialGradient>`;
const st = (stops) => stops.map((s, i) => { const [c, o, a] = Array.isArray(s) ? s : [s]; return `<stop offset="${o ?? n(i / (stops.length - 1))}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`; }).join('');
const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const save = (name, vb, body, defs = '') => writeFileSync(path.join(OUT, name + '.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`);
const star4 = (x, y, r, fill = '#fff', o = 1) => `<path d="M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const star5 = (x, y, r, k = .46) => 'M' + range(10).map((i) => { const q = i % 2 ? r * k : r, a = rad(i * 36 - 90); return n(x + q * Math.cos(a)) + ' ' + n(y + q * Math.sin(a)); }).join('L') + 'Z';
const arc = (c, r, a0, a1) => { const [x0, y0] = at(c, r, a0), [x1, y1] = at(c, r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
const blob = (pts) => { // гладкая замкнутая линия через точки
  const m = pts.length, P = (i) => pts[(i + m) % m];
  return 'M' + P(0).map(n).join(' ') + pts.map((_, i) => { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map(n).join(' '); }).join('') + 'Z';
};

// ---------- Рамки: холст 140×140, аватар — круг радиусом 42 в центре ----------
const C = 70;
const ring = (r, w, stroke, extra = '') => `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
const spin = (a, body) => `<g transform="rotate(${n(a)} 70 70)">${body}</g>`;
const frame = (id, a, b, defs = '', defsB = '') => { save(`fr-${id}-a`, '140 140', a, defs); if (b) save(`fr-${id}-b`, '140 140', b, defsB); };
// Кольцо из дуг разного цвета (у SVG нет кругового градиента)
const rainbow = (r, w, col, k = 60) => range(k).map((i) => `<path d="${arc(C, r, i * 360 / k - .4, (i + 1) * 360 / k + .4)}" fill="none" stroke="${col(i / k)}" stroke-width="${w}"/>`).join('');
const wavy = (r, amp, k, phase = 0) => blob(range(k * 4).map((i) => { const t = i / (k * 4) * 360; const [x, y] = [r + amp * Math.sin(rad(t * k + phase)), t]; return at(C, x, y); }));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const loop = (cols) => (t) => { const x = t * cols.length, i = Math.floor(x) % cols.length; return mix(cols[i], cols[(i + 1) % cols.length], x - Math.floor(x)); };

// Блик, который бежит по кольцу
const glint = (r, w, len = 70) => [0, 180].map((s) => range(14).map((i) => `<path d="${arc(C, r, s + i * len / 14, s + (i + 1) * len / 14 + .5)}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${n(Math.sin((i + .5) / 14 * Math.PI) * .75)}"/>`).join('')).join('');
const leaf = (x, y, deg, s, fill) => `<path transform="translate(${x} ${y}) rotate(${n(deg)}) scale(${s})" d="M0 0C-4 -4 -4 -10 0 -15C4 -10 4 -4 0 0Z" fill="${fill}"/>`;
const laurel = (r, from, to, k, s, f1, f2) => [1, -1].map((side) => range(k).map((i) => {
  const a = side * (from + (to - from) * i / (k - 1)), [x, y] = at(C, r, 180 - a);
  return leaf(x, y, 180 - a + side * -62, s, f1) + leaf(x, y, 180 - a + side * -122, s * .85, f2);
}).join('')).join('');

function metal(id, cols, orn = '', defs = '') {
  const [hi, mid, lo, deep] = cols;
  frame(id,
    `${ring(47, 7.5, 'url(#m)')}${ring(50.6, .9, hi, 'opacity=".9"')}${ring(43.4, .9, deep, 'opacity=".55"')}${ring(47, 1.1, deep, 'opacity=".35" stroke-dasharray="1.2 3.72"')}${orn}`,
    glint(47, 6), lin('m', [hi, mid, lo, mid, hi, lo, deep], '0 0 1 1') + defs);
}
frame('novice',
  `${ring(46.5, 5, 'url(#m)')}${ring(49.4, .8, '#BFE4FF')}${ring(43.6, .8, '#0A4FC4', 'opacity=".5"')}`,
  `<circle cx="70" cy="23.5" r="5.4" fill="url(#g)"/><circle cx="68.4" cy="21.6" r="1.5" fill="#fff" opacity=".9"/>${range(10).map((i) => { const [x, y] = at(C, 46.5, -8 - i * 4); return `<circle cx="${x}" cy="${y}" r="${n(2.6 - i * .22)}" fill="#fff" opacity="${n(.75 - i * .07)}"/>`; }).join('')}`,
  lin('m', ['#7CD0FF', '#2F8BFF', '#0A5BE0']), radg('g', ['#fff', '#BFE6FF', '#2F8BFF'], { cx: .38, cy: .32, r: .8 }));
metal('bronze', ['#FFD9B0', '#D98E4F', '#A85A24', '#6B3413'],
  [45, 135, 225, 315].map((a) => { const [x, y] = at(C, 47, a); return `<circle cx="${x}" cy="${y}" r="4.6" fill="#7A3D17"/><circle cx="${x}" cy="${y}" r="3.5" fill="url(#rv)"/>`; }).join(''),
  radg('rv', ['#FFE3C4', '#C97A3C', '#8A471C'], { cx: .35, cy: .3, r: .8 }));
metal('silver', ['#FFFFFF', '#C9D3E0', '#8D9BB0', '#5B687C'],
  laurel(52, 14, 74, 6, .62, 'url(#lf)', '#A9B6C8') + `<circle cx="70" cy="121.5" r="4.6" fill="#7C8AA0"/><circle cx="70" cy="121.5" r="3.4" fill="#F4F8FF"/>`,
  lin('lf', ['#FFFFFF', '#9FAEC2']));
metal('gold', ['#FFF6C2', '#FFD24A', '#E39A0B', '#8C5200'],
  laurel(52, 12, 96, 9, .7, 'url(#lf)', '#E8A317') +
  `<path d="${star5(70, 17, 11.5)}" fill="#A86200"/><path d="${star5(70, 16, 10.5)}" fill="url(#sg)"/><path d="M70 5.5L72.2 12.2 70 16Z" fill="#fff" opacity=".7"/><circle cx="70" cy="121.5" r="5" fill="#A86200"/><circle cx="70" cy="121" r="3.6" fill="#FFE98A"/>`,
  lin('lf', ['#FFF0A0', '#F0B020']) + lin('sg', ['#FFF6C2', '#FFC21F', '#E08E00']));
{ // Платина: двенадцать огранённых камней
  const gem = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0-7L5-2.5 0 7-5-2.5Z" fill="#7FB2D9"/><path d="M0-7L5-2.5H-5Z" fill="#F7FCFF"/><path d="M-5-2.5H0V7Z" fill="#C6E6FA"/><path d="M0-2.5H2.2L0 7Z" fill="#9CCBEC"/><path d="M-1.6-4.6L1-6-1-2.5Z" fill="#fff"/></g>`;
  metal('platinum', ['#FFFFFF', '#E3ECF7', '#AEBFD4', '#6F83A0'],
    range(12).map((i) => { const [x, y] = at(C, 50, i * 30); return gem(x, y, i * 30, i % 3 ? .72 : 1.25); }).join(''));
}
frame('wave',
  `<path d="${wavy(47, 3, 11)}" fill="none" stroke="url(#m)" stroke-width="4.6"/><path d="${wavy(47, 3, 11)}" fill="none" stroke="#DFF6FF" stroke-width="1" opacity=".9"/>`,
  `<path d="${wavy(47.5, 3.6, 11, 180)}" fill="none" stroke="url(#m)" stroke-width="3" opacity=".85"/>${range(11).map((i) => { const [x, y] = at(C, 54.5, i * 360 / 11 + 8); return `<circle cx="${x}" cy="${y}" r="${i % 2 ? 1.4 : 2.1}" fill="#BDEBFF"/>`; }).join('')}`,
  lin('m', ['#8BE3FF', '#1FA8F5', '#0A66E0']), lin('m', ['#E4FAFF', '#6FD3FF']));
frame('gradient',
  `<g filter="url(#b)" opacity=".7">${rainbow(47, 9, loop(['#0A84FF', '#7C5CFF', '#FF5FA8', '#FFB547', '#3FE0B5']), 40)}</g>${ring(42.8, 1.4, '#fff')}`,
  `${rainbow(47, 6.4, loop(['#0A84FF', '#7C5CFF', '#FF5FA8', '#FFB547', '#3FE0B5']), 72)}${range(5).map((i) => { const [x, y] = at(C, 47, i * 72 + 20); return star4(x, y, 5.4); }).join('')}`,
  blur('b', 3.4));

// — Космос —
{
  const ball = (x, y, r, g) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/>`;
  const [x1, y1] = at(C, 54, 40), [x2, y2] = at(C, 54, 165), [x3, y3] = at(C, 54, 275);
  frame('orbit', `${ring(45.4, 3.4, 'url(#m)')}${ring(54, .9, '#8F9BFF', 'stroke-dasharray="2 3.2" opacity=".85"')}${[10, 100, 205, 320].map((a, i) => { const [x, y] = at(C, 61, a); return star4(x, y, 2.6 + i % 2, '#FFE7A8'); }).join('')}`,
    `${ball(x1, y1, 8.2, 'p1')}<ellipse cx="${x1}" cy="${y1}" rx="13" ry="3.6" fill="none" stroke="#FFD58A" stroke-width="2" transform="rotate(-24 ${x1} ${y1})"/><path d="M${x1 - 8} ${y1 - 1}A8.2 8.2 0 0 1 ${x1 + 7.6} ${y1 - 3}" fill="url(#p1)"/>${ball(x2, y2, 5.6, 'p2')}<circle cx="${x2 - 1.6}" cy="${y2 + 1}" r="1.2" fill="#2E7FB8" opacity=".5"/><circle cx="${x2 + 1.8}" cy="${y2 - 1.6}" r=".9" fill="#2E7FB8" opacity=".5"/>${ball(x3, y3, 4.2, 'p3')}`,
    lin('m', ['#B9C0FF', '#6C5CE7', '#3B2FA8']),
    radg('p1', ['#FFE9BF', '#FFB547', '#D9681D'], { cx: .35, cy: .3, r: .8 }) + radg('p2', ['#E8FAFF', '#7FD0FF', '#2F7FD0'], { cx: .35, cy: .3, r: .8 }) + radg('p3', ['#FFD9EE', '#FF7AC6', '#B0348A'], { cx: .35, cy: .3, r: .8 }));
  const tail = (r, len, w, c0, c1) => range(46).map((i) => { const t = i / 46; return `<path d="${arc(C, r, -len * (1 - t), -len * (1 - (i + 1) / 46) + .5)}" fill="none" stroke="${mix(c0, c1, t)}" stroke-width="${n(.6 + w * t * t)}" opacity="${n(Math.pow(t, 1.3))}" ${i === 45 ? 'stroke-linecap="round"' : ''}/>`; }).join('');
  frame('comet', `${ring(45, 2.2, '#3C3F92')}${ring(45, .7, '#A9B4FF', 'opacity=".8"')}${range(9).map((i) => { const [x, y] = at(C, 52 + (i * 7) % 9, i * 40 + 12); return `<circle cx="${x}" cy="${y}" r="${n(.7 + (i % 3) * .4)}" fill="#C9D2FF"/>`; }).join('')}`,
    `${tail(49, 250, 9, '#5B4DFF', '#7FE3FF')}${tail(46.5, 150, 4, '#FF7AC6', '#FFF3C9')}<circle cx="70" cy="21" r="11" fill="#7FE3FF" opacity=".28"/><circle cx="70" cy="21" r="6.6" fill="url(#h)"/>${star4(75, 15, 6)}`,
    '', radg('h', ['#fff', '#E9FBFF', '#59C8FF'], { r: .6 }));
  sow(77);
  const dust = (k, spread, o) => range(k).map(() => { const arm = Math.floor(rnd() * 3), t = rnd(), r = 44 + t * 21, a = arm * 120 + t * 130 + (rnd() - .5) * spread; const [x, y] = at(C, r, a); return `<circle cx="${x}" cy="${y}" r="${n((.5 + rnd() * 1.5) * (1.15 - t * .55))}" fill="${['#FFFFFF', '#FFC9EC', '#B9A8FF', '#8FE0FF', '#FFE0A0'][Math.floor(rnd() * 5)]}" opacity="${n(o * (1 - t * .5))}"/>`; }).join('');
  const arm = (a, c, w) => { const f = (k) => range(13).map((i) => { const t = i / 12; return at(C, 45 + t * 20 + k * w * (1 - t), a + t * 125); }); return `<path d="${blob([...f(1), ...f(-1).reverse()])}" fill="${c}" opacity=".55" filter="url(#b)"/>`; };
  frame('galaxy', `<circle cx="70" cy="70" r="50" fill="none" stroke="#7A3CFF" stroke-width="13" opacity=".5" filter="url(#b)"/>${ring(45.2, 3.6, 'url(#m)')}${ring(47.4, .6, '#FFE9FB')}`,
    `${arm(0, '#B45CFF', 5)}${arm(120, '#FF6FC0', 5)}${arm(240, '#4FA8FF', 5)}${dust(170, 40, 1)}${[30, 150, 270].map((a, i) => { const [x, y] = at(C, 52, a); return star4(x, y, 7 - i); }).join('')}`,
    blur('b', 3) + lin('m', ['#FFD6F5', '#A66BFF', '#3A1C99', '#FF9DDB'], '0 0 1 1'), blur('b', 2.2));
}
// — Глубина —
{
  sow(11);
  const bub = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${n(r)}" fill="url(#bb)" stroke="#E6FDFF" stroke-width=".7" stroke-opacity=".9"/><path d="M${n(x - r * .55)} ${n(y - r * .1)}A${n(r * .6)} ${n(r * .6)} 0 0 1 ${n(x - r * .05)} ${n(y - r * .58)}" fill="none" stroke="#fff" stroke-width="${n(Math.max(.7, r * .2))}" stroke-linecap="round"/>`;
  const list = [[18, 7.5], [42, 4], [60, 6], [95, 3.2], [128, 8], [150, 4.2], [172, 5.5], [205, 3.4], [222, 7], [250, 4.5], [282, 6.4], [305, 3.2], [330, 5]];
  frame('bubbles', `${ring(45.6, 4.6, 'url(#m)')}${ring(47.8, .8, '#D6FFFB')}`, list.map(([a, r], i) => { const [x, y] = at(C, 51 + (i % 3) * 2.4, a); return bub(x, y, r); }).join(''),
    lin('m', ['#A5FFF0', '#17BEBB', '#04667A']), radg('bb', [['#FFFFFF', 0, .1], ['#9BF3FF', .7, .35], ['#4AD9F0', 1, .75]]));
  const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pp)"/><circle cx="${n(x - r * .3)}" cy="${n(y - r * .35)}" r="${n(r * .24)}" fill="#fff"/>`;
  frame('pearl', `${ring(47.5, 1.4, '#7FB8C9')}${range(26).filter((i) => i < 12 || i > 14).map((i) => { const [x, y] = at(C, 47.8, i * 360 / 26); return pearl(x, y, i % 13 === 0 ? 6.4 : 4.6); }).join('')}` +
    `<g transform="translate(70 119)"><path d="M0 9C-16 9-19-3-15-10-10-16-6-14 0-16 6-14 10-16 15-10 19-3 16 9 0 9Z" fill="url(#sh)"/>${[-11, -5.6, 0, 5.6, 11].map((x) => `<path d="M0 8L${x}-12" stroke="#D9577E" stroke-width="1.1" opacity=".55"/>`).join('')}<path d="M-15-10C-10-16-6-14 0-16 6-14 10-16 15-10" fill="none" stroke="#FFE6EE" stroke-width="1.4"/></g>`,
    [25, 90, 150, 235, 300].map((a, i) => { const [x, y] = at(C, 55 + i % 2 * 4, a); return star4(x, y, 5 - i % 3); }).join(''),
    radg('pp', ['#FFFFFF', '#F3EEFF', '#BFD9EE', '#8EA9C9'], { cx: .38, cy: .34, r: .75 }) + lin('sh', ['#FFD3E0', '#FF8FB0', '#E25C88']));
  const coral = (x, y, a, s, c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="none" stroke="${c}" stroke-linecap="round" stroke-width="4.4"><path d="M0 0V-13M0-6C-7-7-8-12-8-16M0-9C6-10 8-14 8-19M0-13C-1-18 1-20 0-24"/><g stroke="#fff" stroke-width="1" opacity=".45"><path d="M-.8-2V-12M7-13.5C8-15 8-16 8-18"/></g></g>`;
  const fish = (a, c1, c2, s) => spin(a, `<g transform="translate(70 14.5) scale(${s})"><path d="M-8 0C-4-6 5-6 9 0 5 6-4 6-8 0Z" fill="${c1}"/><path d="M-7 0L-14-5.5V5.5Z" fill="${c2}"/><path d="M0-4.4C2-1.5 2 1.5 0 4.4" stroke="${c2}" stroke-width="2" fill="none"/><circle cx="5" cy="-1" r="1.2" fill="#0B2B3A"/><circle cx="5.4" cy="-1.4" r=".4" fill="#fff"/></g>`);
  frame('reef', `${ring(45.6, 4.4, 'url(#m)')}${[[118, 1, '#FF7E6B'], [134, .8, '#FFC04D'], [150, 1.1, '#FF5C93'], [206, 1.05, '#FFB03A'], [222, .85, '#FF6F8E'], [238, 1, '#FF8A5C']].map(([a, s, c]) => { const [x, y] = at(C, 46, a); return coral(x, y, a, s * .78, c); }).join('')}<path d="${star5(70, 118, 8.5, .5)}" fill="#FFB547" stroke="#E07A1F" stroke-width="1.4" stroke-linejoin="round"/>${[0, 72, 144, 216, 288].map((a) => { const [x, y] = [70 + 3.4 * Math.sin(rad(a)), 118 - 3.4 * Math.cos(rad(a))]; return `<circle cx="${n(x)}" cy="${n(y)}" r=".8" fill="#fff"/>`; }).join('')}`,
    fish(-18, '#FFC83D', '#FF7E2E', .95) + fish(34, '#5CE1FF', '#1B86D9', .72) + fish(62, '#FF8FB8', '#D43F7E', .58),
    lin('m', ['#8CF5E2', '#14A7B8', '#0A4C78']));
  // Кракен: щупальца растут от кольца, сужаются и закручиваются на конце
  const tent = (a, dir, s, len) => {
    const N = 30; let [x, y] = at(C, 44, a), h = a + dir * 52; const pts = [];
    range(N).forEach((i) => { const t = i / (N - 1); pts.push([x, y]); x += len / N * Math.sin(rad(h)); y -= len / N * Math.cos(rad(h)); h += dir * (t < .3 ? -2.2 : 1.5 + 19 * Math.pow(t, 2.1)); });
    const w = (t) => s * (8.6 * Math.pow(1 - t, .8) + 1.5);
    const side = (k) => pts.map(([px, py], i) => { const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(N - 1, i + 1)], L = Math.hypot(bx - ax, by - ay) || 1; return [px - (by - ay) / L * w(i / N) * k * .5, py + (bx - ax) / L * w(i / N) * k * .5]; });
    const cups = side(dir * .5);
    return `<path d="${blob([...side(1), ...side(-1).reverse()])}" fill="url(#k)" stroke="#2A0F52" stroke-width="1"/>` +
      range(8).map((i) => { const j = 3 + i * 3, [px, py] = cups[j]; return `<circle cx="${n(px)}" cy="${n(py)}" r="${n(s * (1.6 - i * .15))}" fill="#FFC2E4" stroke="#B0428C" stroke-width=".4"/>`; }).join('');
  };
  frame('kraken', `${[0, 90, 180, 270].map((a) => tent(a + 20, 1, .95, 46)).join('')}${ring(45.6, 5, 'url(#m)')}${ring(48, .8, '#B8FFF4', 'opacity=".8"')}${range(12).map((i) => { const [x, y] = at(C, 45.6, i * 30); return `<circle cx="${x}" cy="${y}" r="1.1" fill="#C9FFF6"/>`; }).join('')}`,
    [0, 90, 180, 270].map((a) => tent(a + 62, 1, .72, 38)).join(''),
    lin('m', ['#5EE7E0', '#1C7FA6', '#2B1466']) + lin('k', ['#C77DFF', '#7B2FF7', '#46158F'], '0 0 1 1'), lin('k', ['#F0B6FF', '#A85CFF', '#6425C0'], '1 0 0 1'));
}
// — Неон —
{
  const glow = (d, c, w, s = 3) => `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${c}" stroke-width="${w * 2.6}" opacity=".55" filter="url(#b)"/><path d="${d}" stroke="${c}" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-width="${n(w * .36)}" opacity=".95"/></g>`;
  const full = (r) => `M70 ${70 - r}A${r} ${r} 0 1 1 69.9 ${70 - r}Z`;
  frame('neon', glow(full(45.6), '#FF3D9A', 3.2) + [35, 215].map((a) => glow(arc(C, 53.5, a, a + 34), '#FFE45C', 2)).join(''),
    [80, 200, 320].map((a) => glow(arc(C, 53.5, a, a + 78), '#29E7FF', 2.6)).join(''), blur('b', 2.6), blur('b', 2.6));
  const px = (k, r0, r1, pick) => { let s = ''; const q = 5; for (let gx = 0; gx < 28; gx++) for (let gy = 0; gy < 28; gy++) { const x = gx * q, y = gy * q, d = Math.hypot(x + q / 2 - 70, y + q / 2 - 70); if (d >= r0 && d < r1) { const c = pick(gx, gy, d); if (c) s += `<path d="M${x} ${y}h${q}v${q}h-${q}z" fill="${c}"/>`; } } return s; };
  sow(5);
  frame('pixel', px(1, 43, 50.5, (x, y) => ((x + y) % 2 ? '#7A3CFF' : '#5B21D6')) + px(1, 50.5, 55, () => (rnd() < .5 ? '#29E7FF' : null)),
    px(1, 55, 64, () => (rnd() < .2 ? ['#FF3D9A', '#FFE45C', '#29E7FF'][Math.floor(rnd() * 3)] : null)) + px(1, 45, 50, () => (rnd() < .16 ? '#FFE45C' : null)));
  frame('synth', `<defs><clipPath id="c"><path d="M0 0H140V74H0ZM0 78H140V84H0ZM0 88.5H140V94H0ZM0 99H140V103.5H0ZM0 109H140V112.5H0ZM0 118H140V121H0Z"/></clipPath></defs><circle cx="70" cy="70" r="50" fill="none" stroke="#FF3D9A" stroke-width="12" opacity=".45" filter="url(#b)"/><g clip-path="url(#c)">${ring(48.5, 12, 'url(#m)')}</g>${ring(42.8, 1.2, '#FFE9A8')}`,
    [15, 60, 110, 250, 300, 340].map((a, i) => { const [x, y] = at(C, 60 + i % 2 * 3, a); return star4(x, y, 3 + i % 3 * 1.4, ['#29E7FF', '#FFE45C', '#fff'][i % 3]); }).join(''),
    lin('m', ['#FFE45C', '#FF9A3D', '#FF3D9A', '#8A2BE2']) + blur('b', 3.4));
  sow(21);
  const zig = (r, amp, k) => 'M' + range(k).map((i) => at(C, r + (i % 2 ? 1 : -1) * amp * (.5 + rnd()), i * 360 / k + rnd() * 5).join(' ')).join('L') + 'Z';
  const branch = (a) => { let [x, y] = at(C, 48, a), d = `M${x} ${y}`; range(3).forEach((i) => { const [p, q] = at(C, 53 + i * 5.4, a + (i % 2 ? 9 : -5) + i * 3); d += `L${p} ${q}`; }); return d; };
  frame('bolt', `${glow(full(44.6), '#4B7BFF', 2.4)}${glow(zig(48, 2.6, 34), '#29E7FF', 1.7)}`,
    `${glow(zig(49, 3.6, 26), '#B08CFF', 1.5)}${[20, 95, 160, 245, 310].map((a) => glow(branch(a), '#8FF4FF', 1.3)).join('')}`, blur('b', 2.4), blur('b', 2));
}
// — Лавка —
{
  const petal = (x, y, a, s, c = 'url(#pt)') => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0C-5-3-5-9-1.6-11.5L0-9.8 1.6-11.5C5-9 5-3 0 0Z" fill="${c}"/>`;
  const flower = (x, y, s, r = 0) => range(5).map((i) => petal(x, y, i * 72 + r, s)).join('') + `<circle cx="${x}" cy="${y}" r="${n(2 * s)}" fill="#FFE08A"/>${range(5).map((i) => `<circle cx="${n(x + Math.cos(rad(i * 72 + r - 54)) * 3.6 * s)}" cy="${n(y + Math.sin(rad(i * 72 + r - 54)) * 3.6 * s)}" r="${n(.7 * s)}" fill="#D8457F"/>`).join('')}`;
  const P = (a, r = 49) => at(C, r, a);
  const g1 = lin('pt', ['#FFF1F6', '#FFA9C9']);
  frame('sakura', `${ring(45, 2, '#FFC7DB')}<path d="${arc(C, 48, 188, 352)}" fill="none" stroke="#8A5A4A" stroke-width="3.6" stroke-linecap="round"/><path d="${arc(C, 47.4, 192, 340)}" fill="none" stroke="#B98570" stroke-width="1" stroke-linecap="round"/><path d="M${P(300, 48).join(' ')}L${P(306, 60).join(' ')}M${P(236, 48).join(' ')}L${P(229, 60).join(' ')}" stroke="#8A5A4A" stroke-width="2.2" stroke-linecap="round"/>${[[212, 50, 1.05], [236, 55, .8], [262, 50, 1.2], [290, 49, .85], [308, 58, .95], [336, 49, 1.1]].map(([a, r, s], i) => { const [x, y] = P(a, r); return flower(x, y, s * .95, i * 25); }).join('')}`,
    [15, 52, 88, 120, 158, 200, 250, 318].map((a, i) => { const [x, y] = P(a, 51 + i % 3 * 5); return petal(x, y, a * 2, .62 + i % 3 * .16); }).join(''), g1, g1);
  const cr = (a, h, w) => spin(a, `<path d="M70 ${70 - 46 - h}L${70 + w} ${70 - 46 - h * .35} ${70 + w * .7} 26H${70 - w * .7}L${70 - w} ${70 - 46 - h * .35}Z" fill="url(#ic)"/><path d="M70 ${70 - 46 - h}L${70 + w} ${70 - 46 - h * .35} 70 26Z" fill="#7FC4F2" opacity=".55"/><path d="M${70 - w * .35} ${70 - 46 - h * .45}L${70 - w * .1} ${70 - 46 - h * .8}" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`);
  frame('ice', `${[[0, 21, 5.4], [18, 12, 4], [-18, 12, 4], [40, 16, 4.6], [-40, 16, 4.6], [62, 9, 3.6], [-62, 9, 3.6], [96, 12, 4], [-96, 12, 4], [125, 8, 3.4], [-125, 8, 3.4], [152, 13, 4.2], [-152, 13, 4.2], [180, 9, 4]].map(([a, h, w]) => cr(a, h, w)).join('')}${ring(46, 5.4, 'url(#m)')}${ring(48.4, .8, '#fff')}`,
    [10, 55, 80, 140, 200, 265, 325].map((a, i) => { const [x, y] = P(a, 56 + i % 2 * 5); return star4(x, y, 3 + i % 3 * 1.5); }).join(''),
    lin('ic', ['#FFFFFF', '#BDE8FF', '#5FB4EE']) + lin('m', ['#FFFFFF', '#A9DEFF', '#4E9FE0'], '0 0 1 1'));
  const tongue = (a, h, w, c, lean) => spin(a, `<path d="M${70 - w} 25C${70 - w} ${25 - h * .45} ${70 + lean * .2 - 1} ${25 - h * .5} ${70 + lean} ${25 - h}C${70 + lean + 1.4} ${25 - h * .6} ${70 + w} ${25 - h * .35} ${70 + w} 25Z" fill="${c}"/>`);
  sow(9);
  frame('fire', `<circle cx="70" cy="70" r="49" fill="none" stroke="#FF6A00" stroke-width="12" opacity=".45" filter="url(#b)"/>${range(20).map((i) => tongue(i * 18, 12 + rnd() * 9, 6.4, 'url(#f1)', 5)).join('')}${ring(45.4, 5, 'url(#m)')}`,
    `${range(16).map((i) => tongue(i * 22.5 + 9, 7 + rnd() * 6, 4.4, 'url(#f2)', 4)).join('')}${[30, 110, 190, 285].map((a, i) => { const [x, y] = P(a, 60 + i % 2 * 4); return `<circle cx="${x}" cy="${y}" r="${1.2 + i % 2 * .6}" fill="#FFD23D"/>`; }).join('')}`,
    lin('f1', ['#FF3B1F', '#FF6A00', '#FF9A1F']) + lin('m', ['#FFC93D', '#FF6A00', '#D42A00']) + blur('b', 3), lin('f2', ['#FF9A1F', '#FFD23D', '#FFF3B0']));
  frame('cat', `<path d="M31 47L29 13C29 10 32 9.5 34 11.5L58 31Z" fill="url(#fu)" stroke="#B85F16" stroke-width="1.4" stroke-linejoin="round"/><path d="M35.5 36L35 20 48.5 31Z" fill="#FFC1CF"/><path d="M109 47L111 13C111 10 108 9.5 106 11.5L82 31Z" fill="url(#fu)" stroke="#B85F16" stroke-width="1.4" stroke-linejoin="round"/><path d="M104.500 36L105 20 91.500 31Z" fill="#FFC1CF"/>${ring(46.6, 7, 'url(#fu)')}${ring(50.4, .9, '#B85F16', 'opacity=".7"')}${[-22, 0, 22].map((a) => spin(a, '<path d="M70 21.500V27" stroke="#B85F16" stroke-width="3" stroke-linecap="round"/>')).join('')}${[[52, 0], [88, 0]].map(([x]) => `<ellipse cx="${x}" cy="114" rx="9.4" ry="7.400" fill="#FFF3E2" stroke="#B85F16" stroke-width="1.300"/><path d="M${x - 3} 116V120M${x + 3} 116V120" stroke="#B85F16" stroke-width="1.300" stroke-linecap="round"/>`).join('')}`,
    `<path d="M112 98C128 98 132 84 126 74 122 67 130 62 133 67" fill="none" stroke="#B85F16" stroke-width="9.400" stroke-linecap="round"/><path d="M112 98C128 98 132 84 126 74 122 67 130 62 133 67" fill="none" stroke="#FFA84A" stroke-width="7" stroke-linecap="round"/><path d="M126 73C123 67 130 62 133 67" fill="none" stroke="#FFF3E2" stroke-width="7" stroke-linecap="round"/>`,
    lin('fu', ['#FFC277', '#FF9A33', '#F07F12']));
  const wing = `<path d="M31 88C10 92 1 78 3 60 10 64 11 63 12 60 3 54 1 42 7 31 13 40 17 40 20 39 15 31 17 21 26 15 27 28 33 34 34 48Z" fill="url(#w)" stroke="#9FB6E8" stroke-width="1.300" stroke-linejoin="round"/><path d="M12 60C19 66 25 68 30 68M20 39C22 47 26 52 32 54" fill="none" stroke="#9FB6E8" stroke-width="1.300" stroke-linecap="round"/><path d="M8 68C12 78 20 82 28 80" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>`;
  frame('wings', `<mask id="o"><path d="M0 0H140V140H0Z" fill="#fff"/><circle cx="70" cy="70" r="45" fill="#000"/></mask><g mask="url(#o)">${wing}<g transform="matrix(-1 0 0 1 140 0)">${wing}</g></g>${ring(45.6, 5, 'url(#m)')}${ring(48, .8, '#fff')}`,
    `<ellipse cx="70" cy="12" rx="21" ry="6" fill="none" stroke="#FFC93D" stroke-width="7" opacity=".35" filter="url(#b)"/><ellipse cx="70" cy="12" rx="21" ry="6" fill="none" stroke="#FFC93D" stroke-width="4"/><path d="M50 10.500C54 6 86 6 90 10.500" fill="none" stroke="#FFF6CF" stroke-width="1.400" stroke-linecap="round"/>`,
    lin('w', ['#FFFFFF', '#E6EEFF', '#BCD0FA']) + lin('m', ['#FFFFFF', '#CFDDFF', '#8FA9E8'], '0 0 1 1'), blur('b', 2.4));
  const horn = `<path d="M41 33C28 30 21 18 27 4 32 14 42 16 53 25Z" fill="url(#h)" stroke="#7A5A1E" stroke-width="1.200" stroke-linejoin="round"/><path d="M27.500 14C31 13 33 13 35 14.500M31 22.500C35 20 39 19 42.500 18.800" stroke="#B08A3C" stroke-width="1.200" fill="none" stroke-linecap="round"/>`;
  frame('dragon', `${horn}<g transform="matrix(-1 0 0 1 140 0)">${horn}</g>${ring(46.6, 8, '#0E5B3C')}${range(30).map((i) => spin(i * 12, `<path d="M64.800 27.500C64.800 21 68 18.500 70 17 72 18.500 75.200 21 75.200 27.500Z" fill="url(#sc)" stroke="#0A4A30" stroke-width=".700"/>`)).join('')}${ring(43.4, 2, '#0A4A30')}`,
    `${[-26, 26].map((a) => spin(a, '<ellipse cx="70" cy="21.500" rx="5.600" ry="4" fill="#FFE14D" stroke="#0A4A30" stroke-width="1.300"/><ellipse cx="70" cy="21.500" rx="1.300" ry="3.500" fill="#20140A"/>')).join('')}${[95, 145, 215, 265].map((a, i) => { const [x, y] = P(a, 57 + i % 2 * 5); return `<circle cx="${x}" cy="${y}" r="${1.4 + i % 2}" fill="#FF9A1F"/><circle cx="${x}" cy="${y}" r="${.7 + i % 2 * .5}" fill="#FFE98A"/>`; }).join('')}`,
    lin('sc', ['#B9F78C', '#3CCB6B', '#128A55']) + lin('h', ['#FFF6DA', '#E9CB85', '#B48A3A']));
  const cup = `<rect x="11" y="52" width="17" height="38" rx="8" fill="url(#hp)"/><rect x="21" y="49" width="10" height="44" rx="5" fill="#20243A"/><rect x="13.500" y="58" width="3" height="26" rx="1.500" fill="#fff" opacity=".45"/>`;
  frame('beats', `${ring(45, 3, '#2B3050')}<path d="${arc(C, 51, -76, 76)}" fill="none" stroke="#20243A" stroke-width="10" stroke-linecap="round"/><path d="${arc(C, 52, -72, 72)}" fill="none" stroke="url(#hp)" stroke-width="6" stroke-linecap="round"/><path d="${arc(C, 53.500, -50, 20)}" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round" opacity=".7"/>${cup}<g transform="matrix(-1 0 0 1 140 0)">${cup}</g>`,
    `${range(15).map((i) => { const a = 180 + (i - 7) * 8.4, h = [4, 8, 6, 11, 7, 13, 9, 15, 10, 13, 6, 11, 5, 8, 4][i]; return spin(a, `<path d="M70 ${22 - 1}V${22 - h}" stroke="${['#29E7FF', '#7C5CFF', '#FF5FA8'][i % 3]}" stroke-width="3.200" stroke-linecap="round"/>`); }).join('')}`,
    lin('hp', ['#FF8AC2', '#FF3D7F', '#7C3CFF']));
}

// ---------- Значки: холст 64×64 ----------
// Рисунок в середине — 24×24. f — заливка, s — обводка.
const G = {
  flag: '<path class="f" d="M6 3.500h2V21H6zM8 4.500c4-2 6 1.500 11 0v8.500c-5 1.500-7-2-11 0z"/>',
  three: '<path class="s" d="M8 5h8.500L12 10.300a4.300 4.300 0 1 1-4.300 6.400"/>',
  check: '<path class="s" d="M5 12.800l4.600 4.600L19.500 7"/>',
  page: '<path class="f" d="M6 3h8.500L19 7.500V21H6z"/><path class="d" d="M9 11h7M9 14h7M9 17h4.500"/>',
  team: '<circle class="f" cx="8" cy="8.500" r="3.300"/><circle class="f" cx="16.500" cy="8.500" r="3.300"/><path class="f" d="M2 20c0-5 2.500-7 6-7s4 1.500 4.250 2.500C12.500 14.500 13 13 16.500 13s6 2 6 7z"/>',
  up: '<path class="f" d="M12 3l8 8.500h-4.500V21h-7v-9.500H4z"/>',
  book: '<path class="f" d="M2.500 5.500C6 4 9.500 4.200 11.300 6v14C9.500 18.500 6 18.300 2.500 19.500zM21.500 5.500C18 4 14.500 4.200 12.700 6v14c1.800-1.500 5.300-1.700 8.800-.5z"/>',
  globe: '<circle class="s" cx="12" cy="12" r="8.500"/><path class="s" d="M3.500 12h17M12 3.500c4 4.500 4 12.500 0 17M12 3.500c-4 4.500-4 12.500 0 17"/>',
  flame: '<path class="f" d="M12.500 2c.5 4.500 6 6 6 12a6.500 6.500 0 0 1-13 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C9.500 7.500 10.500 4 12.500 2z"/>',
  five: '<path class="s" d="M16.500 4.500H9l-.8 6.700a4.700 4.700 0 1 1-1 6.500"/>',
  stairs: '<path class="f" d="M3 20.500v-5h5v-4.500h5V6.500h8v14z"/>',
  bird: '<circle class="f" cx="12" cy="13" r="4.600"/><path class="s" d="M12 3.200v2.300M4.800 6.200l1.600 1.600M19.200 6.200l-1.600 1.600M2.500 13.500h2.300M19.200 13.500h2.300M5 20h14"/>',
  star: `<path class="f" d="${star5(12, 12.6, 10)}"/>`,
  twin: '<path class="f" d="M8.800 5c.4 3.200 4 4.600 4 9a4.700 4.700 0 0 1-9.400 0c0-2.200 1-3.400 1.800-4.400.4 1 .8 1.500 1.500 1.800C6.600 9 7.300 6.500 8.800 5zM17 3c.4 2.800 3.800 4.200 3.800 8.200A4.300 4.300 0 0 1 15 15.400c0-3.600-1.600-5.200-2.200-6.800C14.200 7 15.900 5 17 3z"/>',
  shield: '<path class="f" d="M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z"/><path class="d" d="M8.500 12l2.600 2.600 4.600-5"/>',
  crown: '<path class="f" d="M3 18.500L2 7l5.500 4L12 4l4.500 7L22 7l-1 11.500zM4 20h16v1.800H4z"/>',
  planet: '<circle class="f" cx="12" cy="12" r="6"/><ellipse class="s" cx="12" cy="12" rx="11" ry="3.400" transform="rotate(-22 12 12)"/>',
  rocket: '<path class="f" d="M12 1.500c3.500 3 4.500 7.500 3.600 12H8.400C7.500 9 8.500 4.500 12 1.500zM8 11l-3.500 5 4-1zM16 11l3.500 5-4-1zM10.200 15h3.600L12 21.500z"/><circle class="h" cx="12" cy="8.300" r="1.800"/>',
  scope: '<path class="f" d="M3 11.500L17.500 4l3 5.500L6 16.500zM11 14l2-.9 3 8.400h-2.200zM10.500 14.500l1.500 1-3 6H6.800z"/>',
  spiral: '<path class="s" d="M12 12c1-1.500 3.500-.5 3 2s-4.500 3-6.500.5-1-7 3-8 8.500 2 8 7M12 12c-1 1.500-3.500.5-3-2"/><circle class="f" cx="12" cy="12" r="2"/><circle class="f" cx="4.500" cy="6" r="1.200"/><circle class="f" cx="19.500" cy="19" r="1.200"/>',
  shell: '<path class="f" d="M12 21C5 21 2.500 15 4 9.500 6 5.500 9 6 12 4.500c3 1.500 6 1 8 5C21.500 15 19 21 12 21z"/><path class="d" d="M12 20V6.500M12 20L7 8.500M12 20l5-11.500"/>',
  fish: '<path class="f" d="M2.500 12C6 6 13 5.500 17 12c-4 6.500-11 6-14.500 0zM15.500 12L22 6.800v10.400z"/><circle class="h" cx="7" cy="11" r="1.300"/>',
  anchor: '<circle class="s" cx="12" cy="5" r="2.300"/><path class="s" d="M12 7.500V21M8 10.500h8M4 13.500c0 5 4 7.300 8 7.500 4-.2 8-2.500 8-7.500"/>',
  trident: '<path class="s" d="M12 3v18.500M5 4.500c0 6 2 8.500 7 8.500s7-2.500 7-8.500"/><path class="f" d="M12 1l2.300 4h-4.600zM5 2l2.300 3.800H2.700zM19 2l2.300 3.800h-4.600z"/>',
  bolt: '<path class="f" d="M14 1.500L4 13.500h6.500L9 22.500 20 9.800h-6.800z"/>',
  tape: '<path class="f" d="M3 5h18a1.500 1.500 0 0 1 1.500 1.500v11A1.500 1.500 0 0 1 21 19H3a1.500 1.500 0 0 1-1.500-1.500v-11A1.500 1.500 0 0 1 3 5z"/><circle class="h" cx="8" cy="11" r="2.300"/><circle class="h" cx="16" cy="11" r="2.300"/><path class="d" d="M7 16.500h10"/>',
  shades: '<path class="f" d="M1.500 7h21v3c0 4-2 6.500-5 6.500S13 14 12.600 11h-1.200C11 14 9.500 16.500 6.500 16.500S1.500 14 1.500 10z"/><path class="d" d="M5 9.500l2.500 4M15.500 9.500l2.500 4"/>',
  sunset: '<path class="f" d="M12 3a9 9 0 0 1 8.900 8H3.100A9 9 0 0 1 12 3zM3 12.800h18v2.200H3zM4.200 16.600h15.600v1.800H4.200zM7 19.800h10v1.400H7z"/>',
  cat: '<path class="f" d="M4 3.500l4.500 3a9 9 0 0 1 7 0l4.500-3v9.500c0 5-3.500 8-8 8s-8-3-8-8z"/><circle class="h" cx="9" cy="12" r="1.400"/><circle class="h" cx="15" cy="12" r="1.400"/><path class="d" d="M10.300 16c1 .9 2.400.9 3.400 0"/>',
  ghost: '<path class="f" d="M4.500 21V10.500a7.500 7.500 0 0 1 15 0V21l-2.700-2-2.400 2-2.400-2-2.400 2-2.400-2z"/><circle class="h" cx="9.300" cy="10.500" r="1.600"/><circle class="h" cx="14.700" cy="10.500" r="1.600"/>',
  pad: '<path class="f" d="M7 6.500h10c3.500 0 5.500 4 5.500 8.500 0 3-2.800 4-4.500 2l-1.700-2H7.700L6 17c-1.700 2-4.500 1-4.500-2C1.500 10.500 3.500 6.500 7 6.500z"/><path class="d" d="M8 9v4M6 11h4"/><circle class="h" cx="15.500" cy="12.300" r="1.100"/><circle class="h" cx="17.800" cy="9.800" r="1.100"/>',
  ball: `<circle class="f" cx="12" cy="12" r="9.500"/><path class="h" d="M12 7.500l4.300 3.100-1.600 5H9.300l-1.600-5z"/><path class="d" d="M12 7.500V3M16.300 10.600l4.300-1.500M14.700 15.600l2.700 3.700M9.300 15.600l-2.700 3.700M7.700 10.600L3.400 9.100"/>`,
  note: '<path class="f" d="M8.500 4.500L20 2v14.200a3.200 3 0 1 1-2.500-2.900V7.300L11 8.700v9.500a3.200 3 0 1 1-2.500-2.900z"/>',
  bulb: '<path class="f" d="M12 2a7 7 0 0 1 4.300 12.500c-.9.800-1.300 1.500-1.300 2.500H9c0-1-.4-1.700-1.300-2.500A7 7 0 0 1 12 2zM9 18.200h6V20H9zM10.200 21h3.600v1.400h-3.600z"/>'
};
const glyph = (g, dark) => G[g].replace(/class="f"/g, 'fill="url(#gl)"').replace(/class="s"/g, 'fill="none" stroke="url(#gs)" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"')
  .replace(/class="d"/g, `fill="none" stroke="${dark}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"`).replace(/class="h"/g, `fill="${dark}"`);
const RIM = { blue: ['#F2FAFF', '#9CC4EA', '#4C7FB8', '#D3E8FB'], bronze: ['#FFE6CC', '#E09A5C', '#8F4B1C', '#FFD2A6'], silver: ['#FFFFFF', '#C8D3E2', '#7888A0', '#F1F6FD'], gold: ['#FFF8CF', '#FFCF45', '#B87400', '#FFEFA0'], holo: ['#FFE3F7', '#B9A2FF', '#4FA8FF', '#A8FFE9'] };
const poly = (k, r, rot = 0, inner) => { const m = inner ? k * 2 : k; return range(m).map((i) => { const q = inner && i % 2 ? inner : r, a = rad(i * 360 / m + rot - 90); return [32 + q * Math.cos(a), 33 + q * Math.sin(a)]; }); };
const soft = (pts, t) => { // многоугольник со скруглёнными углами
  const m = pts.length; return pts.map((p, i) => { const a = pts[(i + m - 1) % m], b = pts[(i + 1) % m]; const k = (q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / L * t, p[1] + (q[1] - p[1]) / L * t].map(n).join(' '); }; return (i ? 'L' : 'M') + k(a) + 'Q' + p.map(n).join(' ') + ' ' + k(b); }).join('') + 'Z';
};
const SHAPE = {
  hex: (d) => soft(poly(6, 25 - d), 5), // простые
  shield: (d) => { const k = (24.5 - d) / 24.5; const q = (x, y) => n(32 + (x - 32) * k) + ' ' + n(33 + (y - 33) * k); return `M${q(32, 7)}C${q(38, 11)} ${q(46, 12.500)} ${q(53, 12)}C${q(55, 32)} ${q(51, 48)} ${q(32, 59)}C${q(13, 48)} ${q(9, 32)} ${q(11, 12)}C${q(18, 12.500)} ${q(26, 11)} ${q(32, 7)}Z`; },
  star: (d) => soft(poly(8, 26.5 - d, 0, 22 - d), 3),
  sun: (d) => soft(poly(12, 25.5 - d, 0, 22 - d), 2.4)
};
function badge(id, g, shape, rim, [c1, c2, c3], extra = '') {
  const R = RIM[rim];
  const wings = shape === 'star' ? `<path d="M14 22C6 20 2 24 1 31c3-1 4-.500 5 .500C3 33 2.500 37 4 41c2-2 4-2 5-1-1 4 1 7 5 9l4-6zM50 22c8-2 12 2 13 9-3-1-4-.500-5 .500 3 1.500 3.500 5.500 2 9.500-2-2-4-2-5-1 1 4-1 7-5 9l-4-6z" fill="url(#r)" stroke="${R[2]}" stroke-width=".800" stroke-linejoin="round"/>` : '';
  const royal = shape === 'sun' ? [1, -1].map((s) => range(6).map((i) => { const a = 180 - s * (24 + i * 18), x = 32 + 27 * Math.sin(rad(a)), y = 34 - 27 * Math.cos(rad(a)); return `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a + s * -70)}) scale(.55)" d="M0 0C-5-4-5-10 0-15 5-10 5-4 0 0Z" fill="${i % 2 ? '#FFD75E' : '#FFEFA6'}" stroke="#B87400" stroke-width="1"/>`; }).join('')).join('') +
    '<path d="M22 12L20.500 2.500 26.500 6.500 32 0.500 37.500 6.500 43.500 2.500 42 12Z" fill="url(#cr)" stroke="#9A5F00" stroke-width="1" stroke-linejoin="round"/><circle cx="32" cy="8" r="1.500" fill="#FF5C7A"/>' : '';
  const k = shape === 'sun' ? 'translate(4.200 5.500) scale(.87)' : '';
  save('bd-' + id, '64 64',
    `<ellipse cx="32" cy="59.500" rx="17" ry="2.600" fill="#000" opacity=".12"/>${wings}${royal}<g${k ? ` transform="${k}"` : ''}><path d="${SHAPE[shape](0)}" fill="url(#r)" stroke="${R[2]}" stroke-width=".900"/><path d="${SHAPE[shape](3.6)}" fill="${c3}"/><path d="${SHAPE[shape](4.7)}" fill="url(#c)"/>` +
    `<clipPath id="k"><path d="${SHAPE[shape](4.7)}"/></clipPath><g clip-path="url(#k)">${extra}<ellipse cx="32" cy="13" rx="27" ry="16" fill="#fff" opacity=".2"/></g>` +
    `<g transform="translate(18.500 20.500) scale(1.125)" opacity=".32">${G[g].replace(/class="f"/g, `fill="${c3}"`).replace(/class="s"/g, `fill="none" stroke="${c3}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"`).replace(/class="[dh]"/g, 'fill="none"')}</g><g transform="translate(18.500 19) scale(1.125)">${glyph(g, c3)}</g></g>` +
    (rim === 'gold' || rim === 'holo' ? star4(49, 17, 4.6) + star4(14, 45, 3) : star4(47.5, 17.5, 3)),
    lin('r', R, '0 0 1 1') + lin('c', [c1, c2]) + `<linearGradient id="gl" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${mix('#FFFFFF', c1, .32)}"/></linearGradient><linearGradient id="gs" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${mix('#FFFFFF', c1, .3)}"/></linearGradient>` + (shape === 'sun' ? lin('cr', ['#FFF3B0', '#FFC42E']) : ''));
}
const K = { blue: ['#5DB8FF', '#1667E8', '#0B3C96'], green: ['#5CE39A', '#0FA968', '#076341'], teal: ['#5FE9DF', '#0E9FB0', '#065566'], orange: ['#FFC04D', '#F5701B', '#99380A'], red: ['#FF8A7A', '#E8364F', '#8E1230'], pink: ['#FFA3CF', '#EC3F92', '#8F1558'], violet: ['#B79BFF', '#6B3FE8', '#381A94'], indigo: ['#8FA2FF', '#3F46D6', '#1D1F80'], gold: ['#FFE066', '#F2A007', '#8F5200'], night: ['#6B62D9', '#2A1F78', '#140C45'], slate: ['#A7B6CF', '#5A6C8C', '#2C3950'] };
const dots = (s, k, c = '#fff') => { sow(s); return range(k).map(() => `<circle cx="${n(8 + rnd() * 48)}" cy="${n(8 + rnd() * 48)}" r="${n(.4 + rnd() * .8)}" fill="${c}" opacity="${n(.4 + rnd() * .6)}"/>`).join(''); };
const rays = (c) => range(12).map((i) => `<path d="M32 33L${n(32 + 40 * Math.cos(rad(i * 30)))} ${n(33 + 40 * Math.sin(rad(i * 30)))} ${n(32 + 40 * Math.cos(rad(i * 30 + 13)))} ${n(33 + 40 * Math.sin(rad(i * 30 + 13)))}Z" fill="${c}" opacity=".16"/>`).join('');
const waves = range(4).map((i) => `<path d="M0 ${38 + i * 7}q8-5 16 0t16 0 16 0 16 0" fill="none" stroke="#fff" stroke-width="1.500" opacity=".22"/>`).join('');
const gridNeon = range(5).map((i) => `<path d="M0 ${40 + i * i * 1.6 + i * 2}H64" stroke="#29E7FF" stroke-width=".800" opacity=".5"/>`).join('') + range(9).map((i) => `<path d="M32 36L${i * 16 - 32} 64" stroke="#29E7FF" stroke-width=".800" opacity=".4"/>`).join('');
// Достижения
[['first', 'flag', 'hex', 'blue', 'blue'], ['hattrick', 'three', 'hex', 'blue', 'orange'], ['order', 'check', 'hex', 'blue', 'green'], ['clean', 'page', 'hex', 'blue', 'teal'], ['team', 'team', 'hex', 'blue', 'indigo'],
  ['comeback3', 'up', 'shield', 'silver', 'green'], ['prepared', 'book', 'shield', 'silver', 'violet'], ['polyglot', 'globe', 'shield', 'silver', 'blue'], ['iron', 'flame', 'shield', 'silver', 'red'], ['five5', 'five', 'shield', 'silver', 'pink'], ['above', 'stairs', 'shield', 'silver', 'teal'], ['early', 'bird', 'shield', 'silver', 'orange'],
  ['week5', 'star', 'star', 'gold', 'violet'], ['season_fire', 'twin', 'star', 'gold', 'red'], ['no3', 'shield', 'star', 'gold', 'blue'], ['legend', 'crown', 'sun', 'gold', 'indigo']
].forEach(([id, g, s, r, c]) => badge(id, g, s, r, K[c], s === 'star' || s === 'sun' ? rays('#fff') : ''));
// Сезоны
badge('cosmos1', 'planet', 'hex', 'bronze', K.night, dots(3, 26)); badge('cosmos2', 'rocket', 'shield', 'silver', K.night, dots(8, 30)); badge('cosmos3', 'scope', 'star', 'gold', K.night, dots(14, 30)); badge('cosmos4', 'spiral', 'sun', 'holo', ['#C06BFF', '#4B1FB8', '#1C0A57'], dots(19, 34));
badge('deep1', 'shell', 'hex', 'bronze', K.teal, waves); badge('deep2', 'fish', 'shield', 'silver', K.teal, waves); badge('deep3', 'anchor', 'star', 'gold', ['#3FD0E8', '#0B6BB0', '#053463'], waves); badge('deep4', 'trident', 'sun', 'holo', ['#38E0D0', '#0A5C9E', '#04264A'], waves);
badge('neon1', 'tape', 'hex', 'bronze', ['#FF7BC0', '#B3189A', '#4A0850'], gridNeon); badge('neon2', 'shades', 'shield', 'silver', ['#FF7BC0', '#8A1FC9', '#3A0868'], gridNeon); badge('neon3', 'bolt', 'star', 'gold', ['#C95CFF', '#5A1FD0', '#22085E'], gridNeon); badge('neon4', 'sunset', 'sun', 'holo', ['#FF6FA8', '#7A1FD6', '#24075C'], gridNeon);
// Лавка
badge('cat', 'cat', 'hex', 'silver', K.orange); badge('ghost', 'ghost', 'hex', 'silver', K.violet); badge('pad', 'pad', 'hex', 'silver', K.indigo); badge('ball', 'ball', 'hex', 'silver', K.green); badge('note', 'note', 'hex', 'silver', K.pink); badge('bulb', 'bulb', 'hex', 'silver', K.gold);

// ---------- Обложки 640×240: слева место для аватара и ника, рисунок — справа ----------
const cover = (id, body, defs) => save('cv-' + id, '640 240', body, defs);
const bg = '<path d="M0 0H640V240H0Z" fill="url(#bg)"/>';
const stars = (s, k, c = '#fff', y1 = 240) => { sow(s); return range(k).map(() => `<circle cx="${n(rnd() * 640)}" cy="${n(rnd() * y1)}" r="${n(.5 + rnd() * rnd() * 1.8)}" fill="${c}" opacity="${n(.35 + rnd() * .65)}"/>`).join(''); };
cover('space', `${bg}<ellipse cx="470" cy="60" rx="260" ry="90" fill="#5A3FE0" opacity=".4" filter="url(#b)"/><ellipse cx="620" cy="210" rx="180" ry="80" fill="#FF7AC6" opacity=".3" filter="url(#b)"/>${stars(4, 130)}` +
  `<g transform="rotate(-16 505 112)"><ellipse cx="505" cy="112" rx="112" ry="25" fill="none" stroke="#FFD58A" stroke-width="10" opacity=".85"/><ellipse cx="505" cy="112" rx="92" ry="19" fill="none" stroke="#B0762F" stroke-width="3" opacity=".7"/></g><circle cx="505" cy="112" r="58" fill="url(#p)"/><g clip-path="url(#pc)"><path d="M440 92q35-12 70 0t70-4v14q-35 12-70 2t-70 4zM440 126q30-9 66 0t74-3v9q-36 9-72 1t-68 4z" fill="#fff" opacity=".2"/><ellipse cx="545" cy="150" rx="56" ry="58" fill="#7A2E08" opacity=".35"/></g><g transform="rotate(-16 505 112)"><path d="M393 112A112 25 0 0 0 617 112" fill="none" stroke="#FFE3AE" stroke-width="10"/></g>` +
  `<circle cx="366" cy="54" r="15" fill="url(#q)"/><circle cx="600" cy="38" r="8" fill="#FF9DD2"/><path d="M300 196L388 158" stroke="url(#t)" stroke-width="4" stroke-linecap="round"/><circle cx="389" cy="157.500" r="4" fill="#fff"/>${star4(440, 30, 8)}${star4(330, 120, 6, '#FFE7A8')}${star4(590, 196, 7)}`,
  lin('bg', ['#0B0E33', '#1A1660', '#3A2492'], '0 0 1 1') + blur('b', 28) + radg('p', ['#FFE9BF', '#FFB547', '#E8702A'], { cx: .35, cy: .3, r: .85 }) + radg('q', ['#E8FAFF', '#7FD0FF', '#2F6FD0'], { cx: .35, cy: .3, r: .8 }) + lin('t', [['#fff', 0, 0], ['#BFE6FF', 1, 1]], '0 1 1 0') + '<clipPath id="pc"><circle cx="505" cy="112" r="58"/></clipPath>');
cover('nebula', `${bg}<g filter="url(#b)"><ellipse cx="420" cy="90" rx="190" ry="60" fill="#FF5FB8" opacity=".65" transform="rotate(-18 420 90)"/><ellipse cx="540" cy="140" rx="150" ry="70" fill="#7C4DFF" opacity=".8"/><ellipse cx="300" cy="190" rx="200" ry="50" fill="#2F8BFF" opacity=".5"/><ellipse cx="500" cy="80" rx="70" ry="34" fill="#FFD6A0" opacity=".8" transform="rotate(-18 500 80)"/><ellipse cx="80" cy="40" rx="140" ry="50" fill="#5B2FE0" opacity=".5"/></g>${stars(31, 190)}${star4(486, 78, 17)}${star4(560, 160, 10)}${star4(390, 44, 8, '#FFE7F6')}${star4(610, 60, 7)}`,
  lin('bg', ['#120A3A', '#2A1060', '#3D0F5E'], '0 0 1 1') + blur('b', 22));
{
  sow(6);
  const bubs = range(26).map(() => { const r = 2 + rnd() * rnd() * 13; return `<circle cx="${n(280 + rnd() * 350)}" cy="${n(rnd() * 230)}" r="${n(r)}" fill="#BFFBFF" fill-opacity=".12" stroke="#DDFEFF" stroke-opacity=".6"/>`; }).join('');
  const whale = '<g transform="translate(500 128)"><path d="M-92 4C-92-34-48-52-6-46 34-40 50-14 74-12 84-12 88-26 82-36 96-34 104-26 104-16 114-22 124-20 130-12 118-10 112-4 102 2 78 16 60 34 20 40-34 48-92 40-92 4Z" fill="url(#w)"/><path d="M-90 10C-60 22-10 24 26 16 6 40-40 44-66 34-80 28-88 20-90 10Z" fill="#DDF7FF" opacity=".9"/><path d="M-78 20q30 9 62 7M-72 27q26 8 48 6M-62 33q18 5 32 3" stroke="#8CC9DE" stroke-width="1.500" fill="none"/><circle cx="-58" cy="-2" r="4" fill="#04263A"/><circle cx="-59.500" cy="-3.500" r="1.400" fill="#fff"/><path d="M-18 24C-14 44 0 54 12 54 10 42 8 32 4 22Z" fill="#1B6F9E"/></g>';
  cover('rays', `${bg}${[60, 170, 300, 420, 560].map((x, i) => `<path d="M${x} -20L${x + 60 + i * 6} -20 ${x - 60 + i * 24} 260 ${x - 190 + i * 24} 260Z" fill="url(#ry)" opacity="${n(.5 - i * .05)}"/>`).join('')}${bubs}${whale}<path d="M0 240V214q60-22 130-6t150-4 170 8 190-14V240Z" fill="#032233" opacity=".55"/>`,
    lin('bg', ['#1FC4CE', '#0B7FA8', '#053B63']) + lin('ry', [['#fff', 0, .35], ['#fff', 1, 0]]) + lin('w', ['#5FC6EE', '#2280B8', '#145A8C']));
}
{
  const cor = (x, h, c, s = 1) => `<g transform="translate(${x} 240) scale(${s})" fill="none" stroke="${c}" stroke-linecap="round" stroke-width="11"><path d="M0 0V-${h}M0-${n(h * .35)}C-22-${n(h * .4)}-26-${n(h * .6)}-26-${n(h * .78)}M0-${n(h * .5)}C20-${n(h * .55)} 26-${n(h * .75)} 25-${n(h * .95)}"/></g>`;
  const f = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0C-8-13 12-13 20 0 12 13-8 13-16 0Z" fill="${a}"/><path d="M-13 0L-28-11V11Z" fill="${b}"/><path d="M3-10C7-3 7 3 3 10" stroke="#fff" stroke-width="4" fill="none"/><circle cx="12" cy="-2" r="2.400" fill="#04263A"/></g>`;
  cover('reef', `${bg}<path d="M0 0H640V240H0Z" fill="url(#g2)"/>${cor(330, 70, '#0A5C86', 1.3)}${cor(610, 90, '#0A5C86', 1.4)}${cor(400, 88, '#FF7E6B', 1.1)}${cor(462, 62, '#FFC04D')}${cor(520, 104, '#FF5C93', 1.1)}${cor(588, 74, '#FF9A5C', 1.05)}${cor(250, 40, '#19A3A8')}<path d="M0 240V222q80-14 170-4t170 0 150 2 150-6V240Z" fill="#F4D79B"/>${f(440, 70, 1.25, '#FFB02E', '#FF7E2E')}${f(360, 118, .8, '#5CE1FF', '#1B86D9')}${f(560, 50, .7, '#FF8FB8', '#D43F7E')}${f(590, 100, .55, '#FFB02E', '#FF7E2E')}`,
    lin('bg', ['#12B5C9', '#0C7FB0', '#0A4C86']) + radg('g2', [['#BFFFF5', 0, .55], ['#BFFFF5', 1, 0]], { cx: .75, cy: 0, r: .7 }));
}
cover('synth', `${bg}${stars(12, 70, '#fff', 120)}<circle cx="480" cy="118" r="92" fill="#FF3D9A" opacity=".45" filter="url(#b)"/><g clip-path="url(#sc)"><circle cx="480" cy="112" r="78" fill="url(#s)"/></g><path d="M250 152L318 96 356 128 400 84 452 152ZM500 152L560 90 600 126 640 100V152Z" fill="#2A0B57"/><path d="M250 152L318 96 340 114M400 84L452 152M500 152L560 90 600 126 640 100" fill="none" stroke="#FF5FC0" stroke-width="1.500"/><path d="M0 152H640V240H0Z" fill="#170635"/><path d="M0 152H640" stroke="#FFD1F0" stroke-width="2"/>${range(8).map((i) => `<path d="M0 ${n(152 + Math.pow(i + 1, 1.75) * 2.4)}H640" stroke="#29E7FF" stroke-width="1.200" opacity="${n(.35 + i * .07)}"/>`).join('')}${range(27).map((i) => `<path d="M${n(480 + (i - 13) * 17)} 152L${n(480 + (i - 13) * 92)} 240" stroke="#29E7FF" stroke-width="1.200" opacity=".5"/>`).join('')}`,
  lin('bg', ['#1A0640', '#4A0F7A', '#C02A8C', '#FF8A5C']) + blur('b', 22) + lin('s', ['#FFE45C', '#FF8A3D', '#FF3D9A']) + '<clipPath id="sc"><path d="M380 0H600V110H380ZM380 115H600V124H380ZM380 130H600V138H380ZM380 145H600V152H380Z"/></clipPath>');
{
  sow(40); let x = 210, sky = '', back = '';
  const cols = ['#29E7FF', '#FF3D9A', '#FFE45C', '#B08CFF'];
  for (let i = 0; i < 16; i++) { const w = 24 + rnd() * 30, h = 50 + rnd() * 120; back += `<path d="M${n(x)} 240V${n(240 - h - 20)}h${n(w)}V240z" fill="#2B1263"/>`; sky += `<path d="M${n(x + 9)} 240V${n(240 - h * .75)}h${n(w * .8)}V240z" fill="#150634"/>`; for (let a = 0; a < 3; a++) for (let b = 0; b < 7; b++) if (rnd() < .42) sky += `<path d="M${n(x + 13 + a * w * .22)} ${n(240 - h * .75 + 8 + b * 12)}h4v5h-4z" fill="${cols[Math.floor(rnd() * 4)]}" opacity=".9"/>`; x += w * .82; }
  cover('city', `${bg}${stars(18, 90, '#fff', 130)}<circle cx="560" cy="60" r="30" fill="#FFE9FB"/><circle cx="550" cy="54" r="30" fill="#5A1C8E" opacity=".25"/>${back}${sky}<path d="M0 232H640" stroke="#29E7FF" stroke-width="3"/><path d="M0 232H640" stroke="#29E7FF" stroke-width="10" opacity=".35" filter="url(#b)"/>`,
    lin('bg', ['#12052E', '#3B0E6B', '#9A1F8C']) + blur('b', 5));
}
{
  sow(3);
  const pet = (x, y, a, s, o = 1) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(s)})" d="M0 0C-5-3-5-9-1.600-11.500L0-9.800 1.600-11.500C5-9 5-3 0 0Z" fill="#FFF0F6" opacity="${o}"/>`;
  const fl = (x, y, s) => range(5).map((i) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${i * 72 + x}) scale(${n(s)})" d="M0 0C-5-3-5-9-1.600-11.500L0-9.800 1.600-11.500C5-9 5-3 0 0Z" fill="url(#pp)"/>`).join('') + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 1.8)}" fill="#E0518A"/>`;
  cover('sakura', `${bg}<circle cx="430" cy="110" r="62" fill="#fff" opacity=".4"/><path d="M640 20C560 34 500 30 440 62 400 82 372 80 340 96M520 38C500 66 480 74 470 100M590 28C580 60 590 80 570 108" fill="none" stroke="#6E3E46" stroke-width="7" stroke-linecap="round"/><path d="M440 62C400 82 372 80 340 96" fill="none" stroke="#6E3E46" stroke-width="4" stroke-linecap="round"/>${[[342, 95, 1.7], [372, 84, 2.1], [404, 78, 1.8], [438, 60, 2.6], [470, 100, 2.2], [482, 72, 1.7], [512, 40, 2.7], [548, 34, 2], [570, 108, 2.4], [582, 72, 1.8], [606, 24, 2.7], [632, 40, 2], [500, 58, 1.6]].map((q) => fl(...q)).join('')}${range(26).map(() => pet(rnd() * 640, 60 + rnd() * 180, rnd() * 360, .7 + rnd() * .8, .85)).join('')}`,
    lin('bg', ['#E8588F', '#F58FB2', '#B565C9'], '0 0 1 1') + lin('pp', ['#FFFFFF', '#FFB3D0']));
}
cover('aurora', `${bg}${stars(50, 110, '#fff', 170)}<g filter="url(#b)"><path d="M120 150C220 40 300 130 400 60S560 40 660 90V20C560-20 480 20 400 0S240 0 120 60Z" fill="#3DFFB5" opacity=".75"/><path d="M220 150C320 70 380 150 480 90S600 70 660 120V60C560 30 480 60 420 40S300 40 220 100Z" fill="#7C5CFF" opacity=".6"/><path d="M0 130C80 70 160 110 240 70V20C160 40 80 20 0 60Z" fill="#29C5FF" opacity=".5"/></g><path d="M0 240V196L70 158 120 186 190 140 262 192 330 150 398 194 470 136 548 190 640 150V240Z" fill="#071B33"/><path d="M190 140L214 158 196 164 180 154ZM470 136L498 156 478 164 456 150ZM330 150L348 162 332 168 318 158Z" fill="#DDF7FF" opacity=".85"/><path d="M0 240V218q60-10 120 0t130 0 130 0 130 0 130 0V240Z" fill="#04101F"/>`,
  lin('bg', ['#06122E', '#0C2F52', '#136A78']) + blur('b', 15));
{
  const ink = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="#2F5FD0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  cover('notebook', `${bg}${range(32).map((i) => `<path d="M${i * 20 + 10} 0V240" stroke="#8FB4F0" stroke-width="1" opacity=".5"/>`).join('')}${range(12).map((i) => `<path d="M0 ${i * 20 + 10}H640" stroke="#8FB4F0" stroke-width="1" opacity=".5"/>`).join('')}<path d="M612 0V240" stroke="#FF6B7A" stroke-width="2" opacity=".8"/>` +
    ink('M330 60l24-30 24 30M336 54v34h36V54M348 88V70h12v18') + ink('M420 40c-20-22-44 8 0 36 44-28 20-58 0-36z') + ink('M300 130h70M300 146h48M312 118l-14 14 14 14') + ink('M470 100a26 26 0 1 0 52 0 26 26 0 1 0-52 0M486 94v3M506 94v3M484 108c6 9 18 9 24 0') + ink('M540 40l8 17 18 2-13 13 3 19-16-9-16 9 3-19-13-13 18-2z') + ink('M400 170c20-40 40 40 60 0s40 40 60 0', 3) + ink('M560 150l24 24M584 150l-24 24') + ink('M330 190h40v24h-40zM336 190v-8h28v8') +
    '<g transform="translate(548 196) rotate(-28)"><path d="M0-7H62V7H0Z" fill="#FFB547"/><path d="M0-2.300H62V2.300H0Z" fill="#FFD58A"/><path d="M62-7L80 0 62 7Z" fill="#FCE3C0"/><path d="M74-2.300L80 0 74 2.300Z" fill="#333"/><path d="M-12-7H0V7H-12Z" fill="#FF7E8E"/></g>', lin('bg', ['#4C7FE0', '#7FA8F2', '#DCE8FF'], '0 0 1 0'));
}
cover('peaks', `${bg}<circle cx="470" cy="112" r="44" fill="#FFF3CF"/><circle cx="470" cy="112" r="80" fill="#FFF3CF" opacity=".3" filter="url(#b)"/><path d="M0 240V170L90 110 160 158 240 92 330 168 420 100 520 164 600 116 640 140V240Z" fill="#B8568F"/><path d="M240 92L274 121 254 128 238 116 222 126 210 117ZM420 100L450 119 432 128 416 116 400 122Z" fill="#FFE2EC"/><path d="M0 240V204L80 160 180 210 290 150 380 206 480 156 560 200 640 168V240Z" fill="#6A3A8C"/><path d="M0 240V226L120 196 260 230 400 194 540 228 640 206V240Z" fill="#33205E"/>${[[90, 62], [118, 50], [560, 50], [586, 62]].map(([x, y]) => `<path d="M${x} ${y}q7-8 13 0 6-8 13 0" fill="none" stroke="#6A3A8C" stroke-width="2.500" stroke-linecap="round"/>`).join('')}`,
  lin('bg', ['#4A2E8C', '#E0628F', '#FFB070']) + blur('b', 18));

// ---------- Огоньки 64×64: целиком и двумя слоями (внешний и внутренний) ----------
const FL = {
  classic: ['#FF3D2E', '#FF7A1A', '#FFB52E', '#FFE98A', '#FFFBE0'], blue: ['#1244E0', '#1F7BFF', '#4FB8FF', '#A8E8FF', '#F2FDFF'], cosmic: ['#3A17A8', '#7A35F0', '#C065FF', '#FFB0F0', '#FFF3FF'],
  abyss: ['#045A78', '#0A9AA8', '#28D8C8', '#A5FFE6', '#F2FFFB'], neon: ['#7A12D6', '#F0219A', '#FF6FB8', '#7FF4FF', '#F4FFFF'], gold: ['#A85B00', '#E89A08', '#FFCB2E', '#FFEC96', '#FFFDEB'], toxic: ['#0B7A2E', '#2FBF3A', '#8CE83A', '#DFFF8A', '#FCFFE8']
};
Object.entries(FL).forEach(([id, [c0, c1, c2, c3, c4]]) => {
  const outer = `<path d="M33 3C35 13 46 18 51 30 53 24 52 20 50 17 57 24 60 33 59 41 57 54 46 62 32 62S7 54 5 41C4 32 8 25 13 20 13 25 14 28 17 30 17 18 27 13 33 3Z" fill="url(#a)"/><path d="M33 3C35 13 46 18 51 30 53 24 52 20 50 17 57 24 60 33 59 41 57 54 46 62 32 62S7 54 5 41C4 32 8 25 13 20" fill="none" stroke="${c3}" stroke-width="1.200" opacity=".55"/>${id === 'cosmic' ? star4(14, 44, 4) + star4(50, 46, 3) + star4(38, 20, 2.6) : ''}`;
  const inner = `<path d="M32 21C34 29 45 33 46 45 46 55 40 60 32 60S18 55 18 45C18 38 22 35 24 31 25 35 27 36 28 36 28 31 30 26 32 21Z" fill="url(#c)"/><path d="M32 38C33 43 39 45 39 52 39 57 36 59.500 32 59.500S25 57 25 52C25 46 30 44 32 38Z" fill="${c4}"/>`;
  const d1 = lin('a', [[c0, 0], [c1, .45], [c2, 1]]), d2 = lin('c', [[c2, 0], [c3, .6], [c4, 1]]);
  save('fl-' + id, '64 64', outer + inner, d1 + d2); save(`fl-${id}-a`, '64 64', outer, d1); save(`fl-${id}-b`, '64 64', inner, d2);
});

// ---------- Значки эффектов: галочка и её частицы ----------
const tick = (c = '#0A84FF') => `<circle cx="32" cy="32" r="14" fill="${c}"/><path d="M25.500 32.500l4.500 4.500 9-9.500" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>`;
const around = (k, r, f) => range(k).map((i) => { const a = i * 360 / k + (i % 2) * 8, q = r + (i % 3) * 3.4; return f(n(32 + q * Math.sin(rad(a))), n(32 - q * Math.cos(rad(a))), a, i); }).join('');
const HUES = ['#FF5C7A', '#FFB52E', '#3FD07A', '#2F9BFF', '#A56BFF'];
const fx = (id, c, body) => save('fx-' + id, '64 64', body + tick(c));
fx('confetti', '#0A84FF', around(14, 21, (x, y, a, i) => i % 3 ? `<rect x="${x - 1.6}" y="${y - 2.8}" width="3.200" height="5.600" rx=".800" fill="${HUES[i % 5]}" transform="rotate(${a * 2} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="2" fill="${HUES[i % 5]}"/>`));
fx('stars', '#6C5CE7', around(9, 21, (x, y, a, i) => `<path d="${star5(x, y, 4.6 - i % 3)}" fill="${i % 2 ? '#FFD23D' : '#FFB52E'}"/>`));
fx('fireworks', '#5B4DFF', around(12, 17, (x, y, a, i) => { const [p, q] = [32 + 28 * Math.sin(rad(a)), 32 - 28 * Math.cos(rad(a))]; return `<path d="M${x} ${y}L${n(p)} ${n(q)}" stroke="${HUES[i % 5]}" stroke-width="2.400" stroke-linecap="round"/><circle cx="${n(p)}" cy="${n(q)}" r="1.700" fill="${HUES[i % 5]}"/>`; }));
fx('bubbles', '#0E9FB0', around(9, 21, (x, y, a, i) => `<circle cx="${x}" cy="${y}" r="${5 - i % 3 * 1.300}" fill="#9BF3FF" fill-opacity=".4" stroke="#2CC4DC" stroke-width="1.200"/><circle cx="${n(x - 1.3)}" cy="${n(y - 1.4)}" r=".9" fill="#fff"/>`));
fx('pearls', '#1B86D9', around(10, 21, (x, y, a, i) => `<circle cx="${x}" cy="${y}" r="${4 - i % 3 * .7}" fill="${['#F3EEFF', '#FFE1EC', '#DDF4FF'][i % 3]}" stroke="#A9BBD6" stroke-width=".800"/><circle cx="${n(x - 1)}" cy="${n(y - 1.200)}" r="1" fill="#fff"/>`));
fx('pixels', '#8A2BE2', around(16, 20, (x, y, a, i) => `<path d="M${Math.round(x / 4) * 4 - 2} ${Math.round(y / 4) * 4 - 2}h4v4h-4z" fill="${['#FF3D9A', '#29E7FF', '#FFD23D', '#7A3CFF'][i % 4]}"/>`));
fx('bolts', '#4B2FE0', around(8, 21, (x, y, a) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(.42)" d="M2-12L-8 2H-1L-3 12 8-3H1Z" fill="#19C8F0" stroke="#0B86C4" stroke-width="1.200"/>`));
fx('hearts', '#EC3F92', around(9, 21, (x, y, a, i) => `<path transform="translate(${x} ${y}) scale(${.5 - i % 3 * .08})" d="M0 9C-14-1-9-10-4-9-1.500-9 0-6.500 0-5 0-6.500 1.500-9 4-9 9-10 14-1 0 9Z" fill="${i % 2 ? '#FF5C93' : '#FF9BC0'}"/>`));
fx('petals', '#D8457F', around(11, 21, (x, y, a, i) => `<path transform="translate(${x} ${y}) rotate(${a * 1.700}) scale(${.75 - i % 3 * .12}) translate(0 6)" d="M0 0C-5-3-5-9-1.600-11.500L0-9.800 1.600-11.500C5-9 5-3 0 0Z" fill="${i % 2 ? '#FFB3D0' : '#FF8FB8'}"/>`));
fx('snow', '#2F9BFF', around(9, 21.5, (x, y, a, i) => { const r = 4.6 - i % 3; return `<path d="${[0, 60, 120].map((q) => `M${n(x - r * Math.cos(rad(q)))} ${n(y - r * Math.sin(rad(q)))}L${n(x + r * Math.cos(rad(q)))} ${n(y + r * Math.sin(rad(q)))}`).join('')}" stroke="#7CC6FF" stroke-width="1.500" stroke-linecap="round"/>`; }));

// Кристалл — игровая монета
save('crystal', '32 32', '<path d="M10 4H22L29 12 16 29 3 12Z" fill="#1C86F2"/><path d="M10 4H22L20.500 12H11.500Z" fill="#D9F3FF"/><path d="M10 4L3 12H11.500Z" fill="#8AD2FF"/><path d="M22 4L29 12H20.500Z" fill="#5BB4FF"/><path d="M11.500 12H20.500L16 29Z" fill="#4FB0FF"/><path d="M3 12H11.500L16 29Z" fill="#2B95F7"/><path d="M12 5.300H16L14 10.500H12.500Z" fill="#fff"/><path d="M10 4H22L29 12 16 29 3 12Z" fill="none" stroke="#0B5FC4" stroke-width="1.200" stroke-linejoin="round"/>');

const files = readdirSync(OUT).filter((f) => f.endsWith('.svg'));
console.log('Нарисовано файлов: ' + files.length);
