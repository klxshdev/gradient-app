// Gradely Pass: предметы для профиля, дорожки наград сезонов и кристаллы. Только данные и чистые функции.
//
// Предмет открывается одним из способов: уровнем сезона, достижением или за кристаллы.
// Открытое остаётся навсегда: в профиле хранится, до какого уровня дошёл в каждом сезоне (profile.lv)
// и что куплено (profile.bought). Кристаллы не хранятся числом, а считаются из этого же, поэтому
// телефон и компьютер не могут разойтись.

const PMG_KINDS = {
  frame: { one: 'Рамка', many: 'Рамки', none: 'Без рамки' },
  nick: { one: 'Ник', many: 'Ник', none: 'Обычный' },
  cover: { one: 'Обложка', many: 'Обложка', none: 'Простая' },
  badge: { one: 'Значок', many: 'Значок', none: 'Без значка' },
  title: { one: 'Титул', many: 'Титул', none: 'Без титула' },
  avbg: { one: 'Фон аватара', many: 'Фон', none: 'Обычный' },
  fx: { one: 'Эффект галочки', many: 'Галочка', none: '' },
  flame: { one: 'Огонёк', many: 'Огонёк', none: '' },
  theme: { one: 'Цвет Gradely', many: 'Цвет', none: 'Синий' }
};
// Что надето, если ничего не выбирал. Стандартные эффект и огонёк — тоже предметы, просто бесплатные.
const PMG_LOOK_DEFAULT = { frame: 'none', nick: 'none', cover: 'none', badge: 'none', title: 'none', avbg: 'none', fx: 'confetti', flame: 'classic', theme: 'default' };

// r — редкость: 1 обычная, 2 редкая, 3 эпическая, 4 легендарная. price — продаётся за кристаллы.
// m — как движется верхний слой рамки (классы fm-* в look.css), u — он под нижним.
const PMG_ITEMS = {
  frame: {
    novice: { n: 'Старт', r: 1, m: 'spin8' }, bronze: { n: 'Бронза', r: 1, m: 'spin6' }, silver: { n: 'Серебро', r: 2, m: 'spin6' }, gold: { n: 'Золото', r: 3, m: 'spin6' },
    platinum: { n: 'Платина', r: 3, m: 'spin5' }, wave: { n: 'Волна', r: 2, m: 'spin20' }, gradient: { n: 'Gradely', r: 4, m: 'spin8' },
    orbit: { n: 'Орбита', r: 2, m: 'spin20' }, comet: { n: 'Комета', r: 3, m: 'spin5' }, galaxy: { n: 'Галактика', r: 4, m: 'spin30' },
    bubbles: { n: 'Пузыри', r: 2, m: 'sway' }, pearl: { n: 'Жемчуг', r: 2, m: 'blink' }, reef: { n: 'Риф', r: 3, m: 'spin20' }, kraken: { n: 'Кракен', r: 4, m: 'sway', u: 1 },
    pixel: { n: 'Пиксель', r: 2, m: 'step' }, neon: { n: 'Неон', r: 2, m: 'spin8' }, synth: { n: 'Закат-84', r: 3, m: 'blink' }, bolt: { n: 'Разряд', r: 4, m: 'zap' },
    beats: { n: 'Наушники', r: 2, m: 'pulse', price: 150 }, cat: { n: 'Котик', r: 2, m: 'tail', price: 150 }, sakura: { n: 'Сакура', r: 2, m: 'spin30', price: 180 }, ice: { n: 'Иней', r: 2, m: 'blink', price: 180 },
    fire: { n: 'Пламя', r: 3, m: 'pulse', price: 250 }, dragon: { n: 'Дракон', r: 3, m: 'blink', price: 250 }, wings: { n: 'Крылья', r: 4, m: 'bob', price: 350 }
  },
  nick: {
    comet: { n: 'Комета', r: 2 }, galaxy: { n: 'Галактика', r: 4 }, lagoon: { n: 'Лагуна', r: 2 }, pearl: { n: 'Перламутр', r: 3 }, neon: { n: 'Неон', r: 2 }, glitch: { n: 'Помехи', r: 3 },
    mint: { n: 'Мята', r: 1, price: 60 }, sunset: { n: 'Закат', r: 1, price: 60 }, candy: { n: 'Карамель', r: 2, price: 100 }, lava: { n: 'Лава', r: 2, price: 120 }, gold: { n: 'Чистое золото', r: 3, price: 200 }, holo: { n: 'Радуга', r: 3, price: 220 }
  },
  cover: {
    space: { n: 'Сатурн', r: 2 }, nebula: { n: 'Туманность', r: 3 }, rays: { n: 'Кит', r: 2 }, reef: { n: 'Коралловый риф', r: 3 }, synth: { n: 'Закат-84', r: 2 }, city: { n: 'Ночной город', r: 3 },
    notebook: { n: 'Тетрадь', r: 1, price: 80 }, peaks: { n: 'Горы', r: 2, price: 120 }, sakura: { n: 'Сакура', r: 2, price: 120 }, aurora: { n: 'Северное сияние', r: 3, price: 160 }
  },
  badge: {
    cosmos1: { n: 'Сатурн', r: 1 }, cosmos2: { n: 'Ракета', r: 2 }, cosmos3: { n: 'Телескоп', r: 3 }, cosmos4: { n: 'Галактика', r: 4 },
    deep1: { n: 'Ракушка', r: 1 }, deep2: { n: 'Рыбка', r: 2 }, deep3: { n: 'Якорь', r: 3 }, deep4: { n: 'Трезубец', r: 4 },
    neon1: { n: 'Кассета', r: 1 }, neon2: { n: 'Очки', r: 2 }, neon3: { n: 'Молния', r: 3 }, neon4: { n: 'Закат', r: 4 },
    cat: { n: 'Кот', r: 1, price: 50 }, ghost: { n: 'Призрак', r: 1, price: 50 }, pad: { n: 'Геймпад', r: 1, price: 50 }, ball: { n: 'Мяч', r: 1, price: 50 }, note: { n: 'Нота', r: 1, price: 50 }, bulb: { n: 'Идея', r: 1, price: 50 }
  },
  title: {
    in: { n: 'В деле', r: 1 }, stubborn: { n: 'Упорный', r: 2 }, unstoppable: { n: 'Неудержимый', r: 3 }, legend: { n: 'Легенда космоса', r: 4 },
    diver: { n: 'Ныряльщик', r: 1 }, captain: { n: 'Капитан', r: 2 }, storm: { n: 'Повелитель бурь', r: 3 }, abyss: { n: 'Легенда глубин', r: 4 },
    night: { n: 'Ночной режим', r: 1 }, dj: { n: 'Диджей', r: 2 }, turbo: { n: 'Турбо', r: 3 }, retro: { n: 'Легенда неона', r: 4 },
    sleepy: { n: 'Хочу спать', r: 1, price: 40 }, boss: { n: 'Босс домашки', r: 1, price: 40 }, five: { n: 'Охотник за пятёрками', r: 1, price: 40 }, genius: { n: 'Тихий гений', r: 1, price: 40 }, ninja: { n: 'Ниндзя с последней парты', r: 1, price: 40 }
  },
  avbg: {
    sky: { n: 'Небо', r: 1, free: 1 }, peach: { n: 'Персик', r: 1, free: 1 }, lilac: { n: 'Сирень', r: 1, free: 1 }, grass: { n: 'Лужайка', r: 1, free: 1 },
    night: { n: 'Звёздная ночь', r: 2 }, nova: { n: 'Сверхновая', r: 3 }, abyss: { n: 'Бездна', r: 2 }, lagoon: { n: 'Лагуна', r: 3 }, grid: { n: 'Сетка', r: 2 }, laser: { n: 'Лазер', r: 3 },
    sun: { n: 'Солнце', r: 1, price: 30 }, rose: { n: 'Роза', r: 1, price: 30 }, coal: { n: 'Уголь', r: 1, price: 30 }, foil: { n: 'Фольга', r: 2, price: 60 }
  },
  fx: {
    confetti: { n: 'Конфетти', r: 1, free: 1 }, stars: { n: 'Звёзды', r: 2 }, fireworks: { n: 'Салют', r: 3 }, bubbles: { n: 'Пузыри', r: 2 }, pearls: { n: 'Жемчужины', r: 3 }, pixels: { n: 'Пиксели', r: 2 }, bolts: { n: 'Молнии', r: 3 },
    hearts: { n: 'Сердечки', r: 1, price: 80 }, snow: { n: 'Снег', r: 1, price: 80 }, petals: { n: 'Лепестки', r: 2, price: 100 }
  },
  flame: {
    classic: { n: 'Обычный', r: 1, free: 1 }, cosmic: { n: 'Космический', r: 3 }, abyss: { n: 'Подводный', r: 3 }, neon: { n: 'Неоновый', r: 3 },
    blue: { n: 'Синий', r: 2, price: 100 }, toxic: { n: 'Кислотный', r: 2, price: 100 }, gold: { n: 'Золотой', r: 3, price: 180 }
  },
  theme: {
    mint: { n: 'Мята', r: 1 }, sunset: { n: 'Закат', r: 1 }, midnight: { n: 'Полночь', r: 2 }, aurora: { n: 'Аврора', r: 2 }, lagoon: { n: 'Лагуна', r: 2 }, coral: { n: 'Коралл', r: 2 }, cyber: { n: 'Кибер', r: 2 }, lime: { n: 'Лайм', r: 1, price: 60 }
  }
};
// Достижение — это ещё и значок: его можно надеть рядом с ником.
const PMG_ACH_R = { common: 1, rare: 2, epic: 3 };
PMG_ACHIEVEMENTS.forEach((a) => { PMG_ITEMS.badge[a.code] = { n: a.name, r: a.code === 'legend' ? 4 : PMG_ACH_R[a.rarity], ach: a.code }; });

const PMG_REACTIONS = { fire: 'Огонь', power: 'Сила', wow: 'Вау', clap: 'Хлопки', rocket: 'Ракета', crown: 'Корона' };
const PMG_REACTIONS_FREE = ['fire', 'power', 'wow'];

// ---------- Дорожки наград ----------
// Уровень → «вид:id» через пробел. Уровни без записи дают кристаллы. Заморозки стоят там же, где их считает engine.js.
const PMG_TRACK_SRC = {
  cosmos: { 1: 'frame:novice', 3: 'reaction:clap', 5: 'theme:mint', 6: 'avbg:night', 8: 'freeze', 10: 'frame:bronze title:in badge:cosmos1', 12: 'fx:stars', 14: 'nick:comet', 15: 'theme:sunset reaction:rocket', 17: 'frame:orbit', 18: 'freeze',
    20: 'frame:silver title:stubborn', 22: 'cover:space', 25: 'frame:wave theme:midnight badge:cosmos2', 28: 'freeze', 30: 'frame:gold title:unstoppable', 32: 'flame:cosmic', 35: 'frame:comet reaction:crown', 38: 'freeze',
    40: 'frame:platinum badge:cosmos3', 42: 'avbg:nova', 43: 'cover:nebula', 45: 'nick:galaxy theme:aurora', 48: 'fx:fireworks', 50: 'frame:galaxy frame:gradient title:legend badge:cosmos4' },
  deep: { 1: 'badge:deep1', 3: 'reaction:clap', 5: 'avbg:abyss', 8: 'freeze', 10: 'frame:bubbles title:diver', 12: 'fx:bubbles', 14: 'theme:lagoon', 15: 'reaction:rocket', 17: 'nick:lagoon', 18: 'freeze',
    20: 'frame:pearl title:captain', 22: 'cover:rays', 25: 'badge:deep2 theme:coral', 28: 'freeze', 30: 'frame:reef title:storm', 32: 'flame:abyss', 35: 'reaction:crown avbg:lagoon', 38: 'freeze',
    40: 'cover:reef badge:deep3', 45: 'nick:pearl', 48: 'fx:pearls', 50: 'frame:kraken title:abyss badge:deep4' },
  neon: { 1: 'badge:neon1', 3: 'reaction:clap', 5: 'avbg:grid', 8: 'freeze', 10: 'frame:pixel title:night', 12: 'fx:pixels', 14: 'theme:cyber', 15: 'reaction:rocket', 17: 'nick:neon', 18: 'freeze',
    20: 'frame:neon title:dj', 22: 'cover:synth', 25: 'badge:neon2', 28: 'freeze', 30: 'frame:synth title:turbo', 32: 'flame:neon', 35: 'reaction:crown avbg:laser', 38: 'freeze',
    40: 'cover:city badge:neon3', 45: 'nick:glitch', 48: 'fx:bolts', 50: 'frame:bolt title:retro badge:neon4' }
};
const PMG_CRYSTALS = 25, PMG_CRYSTALS_START = 60, PMG_CRYSTALS_STAR = 40;
const PMG_ARCHIVE = { 1: 80, 2: 200, 3: 320 }; // награды закончившихся сезонов — за кристаллы; легендарные не продаются

function pmgItem(kind, id) { return Object.hasOwn(PMG_ITEMS, kind) && Object.hasOwn(PMG_ITEMS[kind], id) ? PMG_ITEMS[kind][id] : null; }
function pmgItemName(kind, id) { const it = pmgItem(kind, id); return it ? it.n : (PMG_KINDS[kind] || {}).none || ''; }

const PMG_TRACK = {}, PMG_TRACK_AT = {}; // дорожка: тема → уровень → награды; обратно: «вид:id» → [{theme, level}]
Object.entries(PMG_TRACK_SRC).forEach(([theme, src]) => {
  const t = PMG_TRACK[theme] = {};
  for (let l = 1; l <= 50; l++) {
    t[l] = (src[l] || '').split(' ').filter(Boolean).map((x) => {
      const [kind, id] = x.split(':');
      if (kind === 'freeze') return { kind, id: 'freeze', name: 'Заморозка огонька', r: 1 };
      if (kind === 'reaction') return { kind, id, name: 'Реакция «' + PMG_REACTIONS[id] + '»', r: 1 };
      (PMG_TRACK_AT[x] = PMG_TRACK_AT[x] || []).push({ theme, level: l });
      const it = PMG_ITEMS[kind][id];
      return { kind, id, name: PMG_KINDS[kind].one + ' «' + it.n + '»', r: it.r };
    });
    if (l === 1) t[l].push({ kind: 'crystal', id: 'c', n: PMG_CRYSTALS_START, name: PMG_CRYSTALS_START + ' кристаллов', r: 1 });
    else if (!t[l].length) t[l].push({ kind: 'crystal', id: 'c', n: PMG_CRYSTALS, name: PMG_CRYSTALS + ' кристаллов', r: 1 });
  }
});
function pmgTrackOf(season) { return PMG_TRACK[season && season.theme] || PMG_TRACK.cosmos; }
function pmgRewardsAt(level, season) { return pmgTrackOf(season)[Math.max(1, Math.min(50, level))]; }

// ---------- Что уже открыто ----------
// Уровень хранится одним числом: после 50-го каждая звезда добавляет единицу.
function pmgLevelMark(level, stars) { return level + (level >= 50 ? stars || 0 : 0); }

// profile.lv + текущий сезон (он всегда свежее). view — pmg_game.view.
function pmgSeasonLevels(profile, view) {
  const lv = { ...((profile && profile.lv) || {}) };
  if (view && view.season && view.level && view.season.phase !== 'soon') lv[view.season.id] = Math.max(lv[view.season.id] || 0, pmgLevelMark(view.level.level, view.level.stars));
  return lv;
}

// Полный расчёт: открытые предметы, реакции и кристаллы.
function pmgBag(profile, view, achAll) {
  const lv = pmgSeasonLevels(profile, view), own = new Set(), reactions = new Set(PMG_REACTIONS_FREE);
  let crystals = 0;
  Object.entries(PMG_ITEMS).forEach(([kind, list]) => Object.entries(list).forEach(([id, it]) => { if (it.free) own.add(kind + ':' + id); }));
  PMG_SEASONS.forEach((s) => {
    const upTo = lv[s.id] || 0;
    if (!upTo) return;
    const t = pmgTrackOf(s);
    for (let l = 1; l <= Math.min(50, upTo); l++) t[l].forEach((r) => {
      if (r.kind === 'crystal') { if (!s.test) crystals += r.n; }
      else if (r.kind === 'reaction') reactions.add(r.id);
      else if (r.kind !== 'freeze') own.add(r.kind + ':' + r.id);
    });
    if (!s.test) crystals += Math.max(0, upTo - 50) * PMG_CRYSTALS_STAR;
  });
  (achAll || (view && view.achievements) || []).forEach((code) => { if (pmgItem('badge', code)) own.add('badge:' + code); });
  Object.entries((profile && profile.bought) || {}).forEach(([key, price]) => {
    const [kind, id] = key.split(':');
    if (!pmgItem(kind, id) || own.has(key)) return; // открылось и так — кристаллы возвращаются сами
    own.add(key); crystals -= +price || 0;
  });
  return { own, reactions, crystals: Math.max(0, crystals), lv };
}

// Цена сейчас: лавка или архив закончившегося сезона. 0 — не продаётся.
function pmgPrice(kind, id, todayIso) {
  const it = pmgItem(kind, id);
  if (!it || it.free || it.ach) return 0;
  if (it.price) return it.price;
  const where = PMG_TRACK_AT[kind + ':' + id] || [];
  const ended = where.length && where.every((w) => PMG_SEASONS.some((s) => !s.test && s.theme === w.theme && s.ends < todayIso));
  return ended ? PMG_ARCHIVE[it.r] || 0 : 0;
}

// Как открыть предмет: { type: 'own' | 'level' | 'price' | 'ach' | 'later', … }
function pmgHowTo(kind, id, bag, season, todayIso) {
  if (id === PMG_LOOK_DEFAULT[kind] || bag.own.has(kind + ':' + id)) return { type: 'own' };
  const it = pmgItem(kind, id);
  if (!it) return { type: 'later' };
  if (it.ach) return { type: 'ach', ach: PMG_ACHIEVEMENTS.find((a) => a.code === it.ach) };
  const price = pmgPrice(kind, id, todayIso);
  if (price) return { type: 'price', price };
  const where = PMG_TRACK_AT[kind + ':' + id] || [];
  const now = where.find((w) => season && w.theme === season.theme && season.phase !== 'over');
  if (now) return { type: 'level', level: now.level };
  const next = where.map((w) => ({ ...w, s: PMG_SEASONS.find((s) => !s.test && s.theme === w.theme && s.starts > todayIso) })).find((w) => w.s);
  return next ? { type: 'later', season: next.s, level: next.level } : { type: 'later' };
}

// Что надето у игрока. Чужие данные приходят с сервера, поэтому незнакомое просто отбрасываем.
function pmgLook(p) {
  const eq = (p && p.equipped) || {}, out = {};
  Object.keys(PMG_LOOK_DEFAULT).forEach((k) => { out[k] = pmgItem(k, eq[k]) ? eq[k] : PMG_LOOK_DEFAULT[k]; });
  return out;
}

if (typeof module !== 'undefined') module.exports = { PMG_ITEMS, PMG_TRACK, PMG_KINDS, pmgRewardsAt, pmgBag, pmgPrice, pmgHowTo, pmgLook, pmgItem, pmgLevelMark };
