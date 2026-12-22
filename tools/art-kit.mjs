// Общие кисти для рисунков Gradely: рамки, значки, обложки, эффекты. Рисуют pass-art.mjs и shop-art.mjs.
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const OUT = process.env.OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../pomogator/img/pass');
mkdirSync(OUT, { recursive: true });
readdirSync(OUT).filter((f) => f.endsWith('.svg')).forEach((f) => unlinkSync(path.join(OUT, f)));

// ---------- Помощники ----------
export const n = (x) => +x.toFixed(2);
export const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
export const at = (c, r, deg) => [n(c + r * Math.cos(rad(deg - 90))), n(c + r * Math.sin(rad(deg - 90)))]; // 0° — вверх, по часовой
export const range = (k) => Array.from({ length: k }, (_, i) => i);
let seed = 1; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const sow = (s) => { seed = s; };
export const lin = (id, stops, dir = '0 0 0 1') => { const [x1, y1, x2, y2] = dir.split(' '); return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(stops)}</linearGradient>`; };
export const radg = (id, stops, o = {}) => `<radialGradient id="${id}" cx="${o.cx ?? .5}" cy="${o.cy ?? .5}" r="${o.r ?? .5}"${o.fx != null ? ` fx="${o.fx}" fy="${o.fy}"` : ''}>${st(stops)}</radialGradient>`;
export const st = (stops) => stops.map((s, i) => { const [c, o, a] = Array.isArray(s) ? s : [s]; return `<stop offset="${o ?? n(i / (stops.length - 1))}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`; }).join('');
export const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
export const save = (name, vb, body, defs = '') => writeFileSync(path.join(OUT, name + '.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`);
export const star4 = (x, y, r, fill = '#fff', o = 1) => `<path d="M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const star5 = (x, y, r, k = .46) => 'M' + range(10).map((i) => { const q = i % 2 ? r * k : r, a = rad(i * 36 - 90); return n(x + q * Math.cos(a)) + ' ' + n(y + q * Math.sin(a)); }).join('L') + 'Z';
export const arc = (c, r, a0, a1) => { const [x0, y0] = at(c, r, a0), [x1, y1] = at(c, r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
export const blob = (pts) => { // гладкая замкнутая линия через точки
  const m = pts.length, P = (i) => pts[(i + m) % m];
  return 'M' + P(0).map(n).join(' ') + pts.map((_, i) => { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; return 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map(n).join(' '); }).join('') + 'Z';
};

// ---------- Рамки: холст 140×140, аватар — круг радиусом 42 в центре ----------
export const C = 70;
export const ring = (r, w, stroke, extra = '') => `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
export const spin = (a, body) => `<g transform="rotate(${n(a)} 70 70)">${body}</g>`;
export const frame = (id, a, b, defs = '', defsB = '') => { save(`fr-${id}-a`, '140 140', a, defs); if (b) save(`fr-${id}-b`, '140 140', b, defsB); };
// Кольцо из дуг разного цвета (у SVG нет кругового градиента)
export const rainbow = (r, w, col, k = 60) => range(k).map((i) => `<path d="${arc(C, r, i * 360 / k - .4, (i + 1) * 360 / k + .4)}" fill="none" stroke="${col(i / k)}" stroke-width="${w}"/>`).join('');
export const wavy = (r, amp, k, phase = 0) => blob(range(k * 4).map((i) => { const t = i / (k * 4) * 360; const [x, y] = [r + amp * Math.sin(rad(t * k + phase)), t]; return at(C, x, y); }));
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const loop = (cols) => (t) => { const x = t * cols.length, i = Math.floor(x) % cols.length; return mix(cols[i], cols[(i + 1) % cols.length], x - Math.floor(x)); };

// Блик, который бежит по кольцу
export const glint = (r, w, len = 70) => [0, 180].map((s) => range(14).map((i) => `<path d="${arc(C, r, s + i * len / 14, s + (i + 1) * len / 14 + .5)}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${n(Math.sin((i + .5) / 14 * Math.PI) * .75)}"/>`).join('')).join('');
export const leaf = (x, y, deg, s, fill) => `<path transform="translate(${x} ${y}) rotate(${n(deg)}) scale(${s})" d="M0 0C-4 -4 -4 -10 0 -15C4 -10 4 -4 0 0Z" fill="${fill}"/>`;
export const laurel = (r, from, to, k, s, f1, f2) => [1, -1].map((side) => range(k).map((i) => {
  const a = side * (from + (to - from) * i / (k - 1)), [x, y] = at(C, r, 180 - a);
  return leaf(x, y, 180 - a + side * -62, s, f1) + leaf(x, y, 180 - a + side * -122, s * .85, f2);
}).join('')).join('');

export function metal(id, cols, orn = '', defs = '') {
  const [hi, mid, lo, deep] = cols;
  frame(id,
    `${ring(47, 7.5, 'url(#m)')}${ring(50.6, .9, hi, 'opacity=".9"')}${ring(43.4, .9, deep, 'opacity=".55"')}${ring(47, 1.1, deep, 'opacity=".35" stroke-dasharray="1.2 3.72"')}${orn}`,
    glint(47, 6), lin('m', [hi, mid, lo, mid, hi, lo, deep], '0 0 1 1') + defs);
}

// ---------- Значки 64×64 ----------
// Рисунок в середине — 24×24. f — заливка, s — обводка.
export const G = {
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
export const glyph = (g, dark) => G[g].replace(/class="f"/g, 'fill="url(#gl)"').replace(/class="s"/g, 'fill="none" stroke="url(#gs)" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"')
  .replace(/class="d"/g, `fill="none" stroke="${dark}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"`).replace(/class="h"/g, `fill="${dark}"`);
export const RIM = { blue: ['#F2FAFF', '#9CC4EA', '#4C7FB8', '#D3E8FB'], bronze: ['#FFE6CC', '#E09A5C', '#8F4B1C', '#FFD2A6'], silver: ['#FFFFFF', '#C8D3E2', '#7888A0', '#F1F6FD'], gold: ['#FFF8CF', '#FFCF45', '#B87400', '#FFEFA0'], holo: ['#FFE3F7', '#B9A2FF', '#4FA8FF', '#A8FFE9'] };
export const poly = (k, r, rot = 0, inner) => { const m = inner ? k * 2 : k; return range(m).map((i) => { const q = inner && i % 2 ? inner : r, a = rad(i * 360 / m + rot - 90); return [32 + q * Math.cos(a), 33 + q * Math.sin(a)]; }); };
export const soft = (pts, t) => { // многоугольник со скруглёнными углами
  const m = pts.length; return pts.map((p, i) => { const a = pts[(i + m - 1) % m], b = pts[(i + 1) % m]; const k = (q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / L * t, p[1] + (q[1] - p[1]) / L * t].map(n).join(' '); }; return (i ? 'L' : 'M') + k(a) + 'Q' + p.map(n).join(' ') + ' ' + k(b); }).join('') + 'Z';
};
export const SHAPE = {
  hex: (d) => soft(poly(6, 25 - d), 5), // простые
  shield: (d) => { const k = (24.5 - d) / 24.5; const q = (x, y) => n(32 + (x - 32) * k) + ' ' + n(33 + (y - 33) * k); return `M${q(32, 7)}C${q(38, 11)} ${q(46, 12.500)} ${q(53, 12)}C${q(55, 32)} ${q(51, 48)} ${q(32, 59)}C${q(13, 48)} ${q(9, 32)} ${q(11, 12)}C${q(18, 12.500)} ${q(26, 11)} ${q(32, 7)}Z`; },
  star: (d) => soft(poly(8, 26.5 - d, 0, 22 - d), 3),
  sun: (d) => soft(poly(12, 25.5 - d, 0, 22 - d), 2.4)
};
export function badge(id, g, shape, rim, [c1, c2, c3], extra = '') {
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
export const K = { blue: ['#5DB8FF', '#1667E8', '#0B3C96'], green: ['#5CE39A', '#0FA968', '#076341'], teal: ['#5FE9DF', '#0E9FB0', '#065566'], orange: ['#FFC04D', '#F5701B', '#99380A'], red: ['#FF8A7A', '#E8364F', '#8E1230'], pink: ['#FFA3CF', '#EC3F92', '#8F1558'], violet: ['#B79BFF', '#6B3FE8', '#381A94'], indigo: ['#8FA2FF', '#3F46D6', '#1D1F80'], gold: ['#FFE066', '#F2A007', '#8F5200'], night: ['#6B62D9', '#2A1F78', '#140C45'], slate: ['#A7B6CF', '#5A6C8C', '#2C3950'] };
export const dots = (s, k, c = '#fff') => { sow(s); return range(k).map(() => `<circle cx="${n(8 + rnd() * 48)}" cy="${n(8 + rnd() * 48)}" r="${n(.4 + rnd() * .8)}" fill="${c}" opacity="${n(.4 + rnd() * .6)}"/>`).join(''); };
export const rays = (c) => range(12).map((i) => `<path d="M32 33L${n(32 + 40 * Math.cos(rad(i * 30)))} ${n(33 + 40 * Math.sin(rad(i * 30)))} ${n(32 + 40 * Math.cos(rad(i * 30 + 13)))} ${n(33 + 40 * Math.sin(rad(i * 30 + 13)))}Z" fill="${c}" opacity=".16"/>`).join('');
export const waves = range(4).map((i) => `<path d="M0 ${38 + i * 7}q8-5 16 0t16 0 16 0 16 0" fill="none" stroke="#fff" stroke-width="1.500" opacity=".22"/>`).join('');
export const gridNeon = range(5).map((i) => `<path d="M0 ${40 + i * i * 1.6 + i * 2}H64" stroke="#29E7FF" stroke-width=".800" opacity=".5"/>`).join('') + range(9).map((i) => `<path d="M32 36L${i * 16 - 32} 64" stroke="#29E7FF" stroke-width=".800" opacity=".4"/>`).join('');

// ---------- Обложки и эффекты ----------
export const cover = (id, body, defs) => save('cv-' + id, '640 240', body, defs);
export const bg = '<path d="M0 0H640V240H0Z" fill="url(#bg)"/>';
export const stars = (s, k, c = '#fff', y1 = 240) => { sow(s); return range(k).map(() => `<circle cx="${n(rnd() * 640)}" cy="${n(rnd() * y1)}" r="${n(.5 + rnd() * rnd() * 1.8)}" fill="${c}" opacity="${n(.35 + rnd() * .65)}"/>`).join(''); };
export const tick = (c = '#0A84FF') => `<circle cx="32" cy="32" r="14" fill="${c}"/><path d="M25.500 32.500l4.500 4.500 9-9.500" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>`;
export const around = (k, r, f) => range(k).map((i) => { const a = i * 360 / k + (i % 2) * 8, q = r + (i % 3) * 3.4; return f(n(32 + q * Math.sin(rad(a))), n(32 - q * Math.cos(rad(a))), a, i); }).join('');
export const HUES = ['#FF5C7A', '#FFB52E', '#3FD07A', '#2F9BFF', '#A56BFF'];
export const fx = (id, c, body) => save('fx-' + id, '64 64', body + tick(c));
