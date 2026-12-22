// Gradely Pass: сезоны, уровни, награды, достижения и задания. Только данные и чистые функции.

// id и даты знает сервер — их не меняем. Название, рисунок и награды живут только здесь и в items.js.
const PMG_SEASONS = [
  { id: 's0-test', name: 'Тестовый', theme: 'cosmos', starts: '2026-10-14', ends: '2026-11-03', scale: 1, test: true },
  { id: 's1-cosmos', name: 'Космос', theme: 'cosmos', starts: '2026-11-05', ends: '2026-12-30', scale: 1 },
  { id: 's2-deep', name: 'Глубина', theme: 'deep', starts: '2027-01-11', ends: '2027-03-26', scale: 1.375 },
  { id: 's3-neon', name: 'Неон', theme: 'neon', starts: '2027-04-05', ends: '2027-05-26', scale: 0.94 }
];

function pmgDateOf(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
function pmgIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

// Сезон на дату: идущий; иначе последний закончившийся (фаза «Итоги» / межсезонье); иначе первый.
function pmgSeasonAt(now) {
  const t = pmgIso(now || new Date());
  const cur = PMG_SEASONS.find((s) => t >= s.starts && t <= s.ends);
  if (cur) return { ...cur, phase: pmgSeasonPhase(cur, t) };
  const next = PMG_SEASONS.find((s) => s.starts > t);
  const past = PMG_SEASONS.filter((s) => s.ends < t).pop();
  if (past) return { ...past, phase: 'over', next: next || null };
  return { ...PMG_SEASONS[0], phase: 'soon' };
}

function pmgSeasonPhase(s, t) {
  const start = pmgDateOf(s.starts), end = pmgDateOf(s.ends), d = pmgDateOf(t);
  if ((d - start) / 864e5 < 7) return 'warmup';
  if ((end - d) / 864e5 < 7) return 'final';
  return 'main';
}

function pmgSeasonDaysLeft(s, now) {
  const end = pmgDateOf(s.ends); const d = new Date(now || Date.now()); d.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((end - d) / 864e5));
}

// ---------- Уровни ----------
function pmgLevelCost(level, scale) {
  const base = level <= 10 ? 300 : level <= 25 ? 400 : level <= 40 ? 500 : 600;
  return Math.round(base * scale / 50) * 50;
}
function pmgStarCost(scale) { return Math.max(1, Math.round(1000 * scale / 50) * 50); }

// {level, stars, into, need} — сколько набрано внутри текущего уровня и сколько нужно до следующего.
function pmgLevelInfo(xp, scale) {
  let level = 1, left = xp;
  while (level < 50) {
    const need = pmgLevelCost(level, scale);
    if (left < need) return { level, stars: 0, into: left, need, xp };
    left -= need; level++;
  }
  const sc = pmgStarCost(scale);
  return { level: 50, stars: Math.floor(left / sc), into: left % sc, need: sc, xp };
}

function pmgXpForLevel(level, scale) {
  let s = 0; for (let l = 1; l < level; l++) s += pmgLevelCost(l, scale); return s;
}

// ---------- Достижения ----------
const PMG_ACHIEVEMENTS = [
  { code: 'first', name: 'Старт', desc: 'первая оценка сезона', rarity: 'common', icon: 'flag' },
  { code: 'hattrick', name: 'Хет-трик', desc: '3 пятёрки за один день', rarity: 'common', icon: 'three' },
  { code: 'order', name: 'Порядок', desc: 'вся домашка недели сделана вовремя', rarity: 'common', icon: 'check' },
  { code: 'clean', name: 'Чистый лист', desc: 'неделя без пропусков', rarity: 'common', icon: 'page' },
  { code: 'team', name: 'Командный игрок', desc: 'группа выполнила общую цель, и ты в ней участвовал', rarity: 'common', icon: 'team' },
  { code: 'comeback3', name: 'Камбэк', desc: '3 камбэка за сезон', rarity: 'rare', icon: 'up' },
  { code: 'prepared', name: 'Подготовился', desc: 'задание «К проверочной» сделано, а за проверочную 5', rarity: 'rare', icon: 'book' },
  { code: 'polyglot', name: 'Полиглот', desc: 'оценки по 8 разным предметам за неделю', rarity: 'rare', icon: 'grid' },
  { code: 'iron', name: 'Железная серия', desc: 'огонёк 14 учебных дней', rarity: 'rare', icon: 'flame' },
  { code: 'five5', name: 'Пять из пяти', desc: '5 пятёрок подряд', rarity: 'rare', icon: 'five' },
  { code: 'above', name: 'Выше прошлого', desc: 'итоговая по предмету выше, чем в прошлой четверти', rarity: 'rare', icon: 'stairs' },
  { code: 'early', name: 'Ранняя пташка', desc: 'вся домашка на завтра отмечена до 18:00 пять учебных дней подряд', rarity: 'rare', icon: 'sun', secret: true },
  { code: 'week5', name: 'Неделя пятёрок', desc: 'за неделю только пятёрки, минимум 5 оценок', rarity: 'epic', icon: 'star' },
  { code: 'season_fire', name: 'Огонь сезона', desc: 'огонёк не гас весь сезон', rarity: 'epic', icon: 'flame2' },
  { code: 'no3', name: 'Без троек', desc: 'четверть без троек и двоек, минимум 15 оценок', rarity: 'epic', icon: 'shield' },
  { code: 'legend', name: 'Легенда', desc: '50-й уровень сезона', rarity: 'epic', icon: 'crown' }
];
const PMG_ACH_XP = { common: 50, rare: 150, epic: 300 };
// За что дают кристаллы, кроме уровней Pass. Каждая награда — один раз, поэтому накрутить их нельзя:
// за учебный день не больше 15, за неделю не больше 60 сверху.
const PMG_EARN = { day: 10, hw: 5, week: { easy: 10, mid: 20, hard: 30 }, streak: { 7: 20, 14: 40, 21: 60, 30: 100 }, ach: { common: 20, rare: 60, epic: 120 } };

// ---------- Задания ----------
const PMG_DAILY = {
  study: [
    { id: 's_any45', text: 'Получи любую оценку 4 или 5', xp: 40 },
    { id: 's_weak', text: 'Получи оценку по слабому предмету', xp: 60 },
    { id: 's_two', text: 'Получи две оценки за день', xp: 50 },
    { id: 's_five_low', text: 'Получи пятёрку там, где средний ниже 4,5', xp: 70 }
  ],
  hw: [
    { id: 'h_tomorrow', text: 'Отметь всю домашку на завтра до 22:00', xp: 50 },
    { id: 'h_overdue', text: 'Закрой одно просроченное задание', xp: 50 },
    { id: 'h_learn', text: 'Сделай задание «Выучить» или «К проверочной»', xp: 50 }
  ],
  easy: [
    { id: 'e_need', text: 'Посмотри, сколько пятёрок нужно по слабому предмету', xp: 40 },
    { id: 'e_cheer', text: 'Подбодри друга реакцией', xp: 40 },
    { id: 'e_sched', text: 'Загляни в домашку на завтра до 21:00', xp: 40 }
  ]
};
const PMG_WEEKLY = {
  easy: [
    { id: 'w_login4', text: 'Заходи в Gradely 4 учебных дня из 5', xp: 200, goal: 4 },
    { id: 'w_8daily', text: 'Выполни 8 заданий дня', xp: 200, goal: 8 }
  ],
  mid: [
    { id: 'w_hw_all', text: 'Сделай всю домашку недели вовремя', xp: 280 },
    { id: 'w_noabs', text: 'Неделя без пропусков', xp: 250 },
    { id: 'w_6subj', text: 'Получи оценки по 6 разным предметам', xp: 280, goal: 6 }
  ],
  hard: [
    { id: 'w_raise', text: 'Подними средний по слабому предмету на 0,15', xp: 350 },
    { id: 'w_5fives', text: 'Собери 5 пятёрок за неделю', xp: 350, goal: 5 },
    { id: 'w_test45', text: 'Напиши проверочную на 4 или 5', xp: 350, goal: 1 }
  ]
};
const pmgWeekPay = (id) => PMG_EARN.week[Object.keys(PMG_WEEKLY).find((g) => PMG_WEEKLY[g].some((q) => q.id === id))] || 0;
const PMG_QUEST_BY_ID = {};
[PMG_DAILY, PMG_WEEKLY].forEach((g) => Object.values(g).forEach((list) => list.forEach((q) => { PMG_QUEST_BY_ID[q.id] = q; })));

function pmgStreakMult(days) { return days >= 21 ? 1.4 : days >= 14 ? 1.3 : days >= 7 ? 1.2 : days >= 3 ? 1.1 : 1; }

if (typeof module !== 'undefined') {
  module.exports = { PMG_EARN, pmgWeekPay, PMG_SEASONS, pmgSeasonAt, pmgLevelInfo, pmgLevelCost, pmgXpForLevel, PMG_ACHIEVEMENTS, PMG_DAILY, PMG_WEEKLY, pmgStreakMult, pmgIso, pmgDateOf };
}
