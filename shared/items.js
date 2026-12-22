// Gradely Pass: предметы для профиля, дорожки наград сезонов и кристаллы. Только данные и чистые функции.
//
// Предмет открывается одним из способов: уровнем сезона, достижением или за кристаллы.
// Открытое остаётся навсегда. В профиле хранится, до какого уровня дошёл в каждом сезоне (profile.lv), за что получил
// кристаллы (profile.earn) и что купил (profile.bought и дни покупок profile.boughtAt). Остаток нигде не записан:
// его каждый раз считает pmgBag из этих записей, поэтому телефон и компьютер не могут разойтись.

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

// r — редкость: 1 обычная, 2 редкая, 3 эпическая, 4 легендарная, 5 мифическая. price — продаётся в магазине.
// s у титула — каким стилем ника он написан.
// m — как движется верхний слой рамки (классы fm-* в look.css), u — он под нижним.
const PMG_ITEMS = {
  frame: {
    novice: { n: 'Старт', r: 1, m: 'spin8' }, bronze: { n: 'Бронза', r: 1, m: 'spin6' }, silver: { n: 'Серебро', r: 2, m: 'spin6' }, gold: { n: 'Золото', r: 3, m: 'spin6' },
    platinum: { n: 'Платина', r: 3, m: 'spin5' }, wave: { n: 'Волна', r: 2, m: 'spin20' }, gradient: { n: 'Gradely', r: 4, m: 'spin8' },
    orbit: { n: 'Орбита', r: 2, m: 'spin20' }, comet: { n: 'Комета', r: 3, m: 'spin5' }, galaxy: { n: 'Галактика', r: 4, m: 'spin30' },
    bubbles: { n: 'Пузыри', r: 2, m: 'sway' }, pearl: { n: 'Жемчуг', r: 2, m: 'blink' }, reef: { n: 'Риф', r: 3, m: 'spin20' }, kraken: { n: 'Кракен', r: 4, m: 'sway', u: 1 },
    pixel: { n: 'Пиксель', r: 2, m: 'step' }, neon: { n: 'Неон', r: 2, m: 'spin8' }, synth: { n: 'Закат-84', r: 3, m: 'blink' }, bolt: { n: 'Разряд', r: 4, m: 'zap' },
    beats: { n: 'Наушники', r: 2, m: 'pulse', price: 150 }, cat: { n: 'Котик', r: 2, m: 'tail', price: 150 }, sakura: { n: 'Сакура', r: 2, m: 'spin30', price: 180 }, ice: { n: 'Иней', r: 2, m: 'blink', price: 180 },
    fire: { n: 'Пламя', r: 3, m: 'pulse', price: 250 }, dragon: { n: 'Дракон', r: 3, m: 'blink', price: 250 }, wings: { n: 'Крылья', r: 4, m: 'bob', price: 900 },
    carton: { n: 'Картон', r: 1, price: 10 }, scotch: { n: 'Скотч', r: 1, price: 15 }, pen: { n: 'От руки', r: 1, price: 15 }, rubber: { n: 'Резинки', r: 1, price: 20 }, wire: { n: 'Проволока', r: 1, price: 25 }, clips: { n: 'Скрепки', r: 1, price: 30 },
    ruler: { n: 'Линейка', r: 1, price: 50 }, pencils: { n: 'Карандаши', r: 2, price: 70 }, donut: { n: 'Пончик', r: 2, price: 90 }, leaves: { n: 'Листопад', r: 2, price: 100 }, bricks: { n: 'Кубики', r: 2, price: 120 },
    honey: { n: 'Мёд', r: 2, m: 'spin30', price: 200 }, cane: { n: 'Леденец', r: 2, m: 'spin8', price: 200 }, slime: { n: 'Слизь', r: 3, m: 'bob', price: 240 }, gears: { n: 'Шестерёнки', r: 3, m: 'spin20', price: 300 },
    amethyst: { n: 'Аметист', r: 3, m: 'blink', price: 500 }, roses: { n: 'Розы', r: 3, m: 'sway', price: 500 }, lights: { n: 'Гирлянда', r: 3, m: 'blink', price: 600 }, storm: { n: 'Гроза', r: 3, m: 'zap', price: 700 },
    sun: { n: 'Солнце', r: 4, m: 'spin20', price: 1100 }, aurora: { n: 'Северное сияние', r: 4, m: 'spin20', price: 1300 }, unicorn: { n: 'Единорог', r: 4, m: 'blink', price: 1500 },
    phoenix: { n: 'Феникс', r: 5, m: 'pulse', price: 2200 }, hole: { n: 'Чёрная дыра', r: 5, m: 'spin20', u: 1, price: 2600 }, moon: { n: 'Лунный дракон', r: 5, m: 'blink', price: 3000 }
  },
  nick: {
    comet: { n: 'Комета', r: 2 }, galaxy: { n: 'Галактика', r: 4 }, lagoon: { n: 'Лагуна', r: 2 }, pearl: { n: 'Перламутр', r: 3 }, neon: { n: 'Неон', r: 2 }, glitch: { n: 'Помехи', r: 3 },
    mint: { n: 'Мята', r: 1, price: 60 }, sunset: { n: 'Закат', r: 1, price: 60 }, candy: { n: 'Карамель', r: 2, price: 100 }, lava: { n: 'Лава', r: 2, price: 120 }, gold: { n: 'Чистое золото', r: 3, price: 200 }, holo: { n: 'Радуга', r: 3, price: 220 },
    pencil: { n: 'Карандаш', r: 1, price: 10 }, ink: { n: 'Синяя ручка', r: 1, price: 15 }, marker: { n: 'Маркер', r: 1, price: 20 }, chalk: { n: 'Мел', r: 1, price: 25 }, berry: { n: 'Ягода', r: 1, price: 40 }, moss: { n: 'Мох', r: 1, price: 40 },
    zebra: { n: 'Зебра', r: 2, price: 140 }, ice: { n: 'Лёд', r: 2, price: 160 }, toxic: { n: 'Кислота', r: 3, price: 450 }, amethyst: { n: 'Аметист', r: 3, price: 500 }, storm: { n: 'Гроза', r: 3, price: 700 },
    royal: { n: 'Королевский', r: 4, price: 1100 }, aurora: { n: 'Сияние', r: 4, price: 1400 }, phoenix: { n: 'Феникс', r: 5, price: 2000 }, diamond: { n: 'Бриллиант', r: 5, price: 2500 }
  },
  cover: {
    space: { n: 'Сатурн', r: 2 }, nebula: { n: 'Туманность', r: 3 }, rays: { n: 'Кит', r: 2 }, reef: { n: 'Коралловый риф', r: 3 }, synth: { n: 'Закат-84', r: 2 }, city: { n: 'Ночной город', r: 3 },
    notebook: { n: 'Тетрадь', r: 1, price: 80 }, peaks: { n: 'Горы', r: 2, price: 120 }, sakura: { n: 'Сакура', r: 2, price: 120 }, aurora: { n: 'Северное сияние', r: 3, price: 160 },
    kraft: { n: 'Коробка', r: 1, price: 15 }, doodle: { n: 'Рисунок', r: 1, price: 20 }, board: { n: 'Доска', r: 1, price: 30 }, beach: { n: 'Пляж', r: 2, price: 90 }, forest: { n: 'Лес', r: 2, price: 110 },
    rain: { n: 'Дождь', r: 2, price: 180 }, candy: { n: 'Конфетная страна', r: 3, price: 220 }, castle: { n: 'Замок', r: 3, price: 450 }, volcano: { n: 'Вулкан', r: 3, price: 550 }, cave: { n: 'Хрустальная пещера', r: 3, price: 700 },
    treasure: { n: 'Затонувший клад', r: 4, m: 'blink', price: 1200 }, isles: { n: 'Летающие острова', r: 4, m: 'drift', price: 1400 },
    rebirth: { n: 'Рождение феникса', r: 5, m: 'rise', price: 2100 }, abyss: { n: 'Чёрная дыра', r: 5, m: 'blink', price: 2400 }, moondragon: { n: 'Лунный дракон', r: 5, m: 'blink', price: 2800 }
  },
  badge: {
    cosmos1: { n: 'Сатурн', r: 1 }, cosmos2: { n: 'Ракета', r: 2 }, cosmos3: { n: 'Телескоп', r: 3 }, cosmos4: { n: 'Галактика', r: 4 },
    deep1: { n: 'Ракушка', r: 1 }, deep2: { n: 'Рыбка', r: 2 }, deep3: { n: 'Якорь', r: 3 }, deep4: { n: 'Трезубец', r: 4 },
    neon1: { n: 'Кассета', r: 1 }, neon2: { n: 'Очки', r: 2 }, neon3: { n: 'Молния', r: 3 }, neon4: { n: 'Закат', r: 4 },
    cat: { n: 'Кот', r: 1, price: 50 }, ghost: { n: 'Призрак', r: 1, price: 50 }, pad: { n: 'Геймпад', r: 1, price: 50 }, ball: { n: 'Мяч', r: 1, price: 50 }, note: { n: 'Нота', r: 1, price: 50 }, bulb: { n: 'Идея', r: 1, price: 50 },
    smile: { n: 'Улыбка', r: 1, price: 5 }, sock: { n: 'Носок', r: 1, price: 10 }, toast: { n: 'Тост', r: 1, price: 10 }, leaf: { n: 'Листик', r: 1, price: 10 }, drop: { n: 'Капля', r: 1, price: 15 }, cloud: { n: 'Облако', r: 1, price: 15 }, paw: { n: 'Лапа', r: 1, price: 20 }, duck: { n: 'Уточка', r: 1, price: 25 },
    dice: { n: 'Кубик', r: 2, price: 60 }, cactus: { n: 'Кактус', r: 2, price: 60 }, pizza: { n: 'Пицца', r: 2, price: 60 }, skate: { n: 'Скейт', r: 2, price: 70 }, shroom: { n: 'Мухомор', r: 2, price: 70 }, guitar: { n: 'Гитара', r: 2, price: 80 },
    owl: { n: 'Сова', r: 3, price: 180 }, wolf: { n: 'Волк', r: 3, price: 200 }, sword: { n: 'Меч', r: 3, price: 220 }, gem: { n: 'Самоцвет', r: 3, price: 280 }, moon: { n: 'Луна', r: 3, price: 500 }, key: { n: 'Ключ от сейфа', r: 3, price: 600 },
    jheart: { n: 'Рубиновое сердце', r: 4, price: 1000 }, jmoon: { n: 'Лунный сапфир', r: 4, price: 1300 }, jphoenix: { n: 'Камень феникса', r: 5, price: 2000 }, jinf: { n: 'Бесконечность', r: 5, price: 2500 }
  },
  title: {
    in: { n: 'В деле', r: 1 }, stubborn: { n: 'Упорный', r: 2 }, unstoppable: { n: 'Неудержимый', r: 3 }, legend: { n: 'Легенда космоса', r: 4 },
    diver: { n: 'Ныряльщик', r: 1 }, captain: { n: 'Капитан', r: 2 }, storm: { n: 'Повелитель бурь', r: 3 }, abyss: { n: 'Легенда глубин', r: 4 },
    night: { n: 'Ночной режим', r: 1 }, dj: { n: 'Диджей', r: 2 }, turbo: { n: 'Турбо', r: 3 }, retro: { n: 'Легенда неона', r: 4 },
    sleepy: { n: 'Хочу спать', r: 1, price: 40 }, boss: { n: 'Босс домашки', r: 1, price: 40 }, five: { n: 'Охотник за пятёрками', r: 1, price: 40 }, genius: { n: 'Тихий гений', r: 1, price: 40 }, ninja: { n: 'Ниндзя с последней парты', r: 1, price: 40 },
    just: { n: 'Просто человек', r: 1, price: 5 }, who: { n: 'Кто здесь?', r: 1, price: 5 }, fivemin: { n: 'Ещё пять минут', r: 1, price: 10 }, forgot: { n: 'Тетрадь дома', r: 1, price: 10 }, bell: { n: 'Жду перемену', r: 1, price: 10 }, dog: { n: 'Собака съела', r: 1, price: 15 }, late: { n: 'Почти без опозданий', r: 1, price: 15 }, window: { n: 'Смотрю в окно', r: 1, price: 15 }, monday: { n: 'Против понедельников', r: 1, price: 20 },
    canteen: { n: 'Гроза столовой', r: 2, price: 60 }, brain: { n: 'Мозг класса', r: 2, price: 80 }, calm: { n: 'Спокойствие на контрольной', r: 2, price: 90 }, sleuth: { n: 'Гроза опечаток', r: 2, price: 150 }, owl: { n: 'Ночная сова', r: 2, price: 160 }, collector: { n: 'Коллекционер', r: 3, price: 250 },
    keeper: { n: 'Хранитель сейфа', r: 3, s: 'amethyst', price: 450 }, tamer: { n: 'Укротитель драконов', r: 3, s: 'lava', price: 600 }, king: { n: 'Король перемены', r: 4, s: 'royal', price: 1000 }, north: { n: 'Властелин севера', r: 4, s: 'aurora', price: 1300 },
    immortal: { n: 'Бессмертие', r: 5, s: 'phoenix', price: 2000 }, one: { n: 'Живая легенда', r: 5, s: 'diamond', price: 2600 }
  },
  avbg: {
    sky: { n: 'Небо', r: 1, free: 1 }, peach: { n: 'Персик', r: 1, free: 1 }, lilac: { n: 'Сирень', r: 1, free: 1 }, grass: { n: 'Лужайка', r: 1, free: 1 },
    night: { n: 'Звёздная ночь', r: 2 }, nova: { n: 'Сверхновая', r: 3 }, abyss: { n: 'Бездна', r: 2 }, lagoon: { n: 'Лагуна', r: 3 }, grid: { n: 'Сетка', r: 2 }, laser: { n: 'Лазер', r: 3 },
    sun: { n: 'Солнце', r: 1, price: 30 }, rose: { n: 'Роза', r: 1, price: 30 }, coal: { n: 'Уголь', r: 1, price: 30 }, foil: { n: 'Фольга', r: 2, price: 60 },
    asphalt: { n: 'Асфальт', r: 1, price: 5 }, paper: { n: 'Бумага', r: 1, price: 5 }, clay: { n: 'Глина', r: 1, price: 10 }, swamp: { n: 'Болото', r: 1, price: 10 }, cells: { n: 'В клетку', r: 1, price: 15 }, stripes: { n: 'Полоски', r: 1, price: 20 },
    dusk: { n: 'Сумерки', r: 2, price: 40 }, sea: { n: 'Море', r: 2, price: 50 }, peas: { n: 'Горошек', r: 2, price: 60 }, melon: { n: 'Арбуз', r: 2, price: 80 }, camo: { n: 'Камуфляж', r: 2, price: 140 }, marble: { n: 'Мрамор', r: 2, price: 150 }, oil: { n: 'Мыльный пузырь', r: 3, price: 240 },
    magma: { n: 'Магма', r: 3, price: 420 }, frost: { n: 'Мороз', r: 3, price: 450 }, gold: { n: 'Слиток', r: 4, price: 1000 }, north: { n: 'Полярная ночь', r: 4, price: 1200 }, prism: { n: 'Призма', r: 5, price: 2000 }
  },
  fx: {
    confetti: { n: 'Конфетти', r: 1, free: 1 }, stars: { n: 'Звёзды', r: 2 }, fireworks: { n: 'Салют', r: 3 }, bubbles: { n: 'Пузыри', r: 2 }, pearls: { n: 'Жемчужины', r: 3 }, pixels: { n: 'Пиксели', r: 2 }, bolts: { n: 'Молнии', r: 3 },
    hearts: { n: 'Сердечки', r: 1, price: 80 }, snow: { n: 'Снег', r: 1, price: 80 }, petals: { n: 'Лепестки', r: 2, price: 100 },
    dots: { n: 'Точки', r: 1, price: 15 }, crumbs: { n: 'Крошки', r: 1, price: 20 }, leaves: { n: 'Листопад', r: 2, price: 100 }, coins: { n: 'Монеты', r: 2, price: 150 }, notes: { n: 'Ноты', r: 2, price: 160 }, ghosts: { n: 'Привидения', r: 3, price: 220 }, butterflies: { n: 'Бабочки', r: 3, price: 260 },
    gems: { n: 'Самоцветы', r: 3, price: 500 }, meteors: { n: 'Метеоры', r: 3, price: 700 }, feathers: { n: 'Перья феникса', r: 4, price: 1300 }, galaxy: { n: 'Рождение галактики', r: 5, price: 2200 }
  },
  flame: {
    classic: { n: 'Обычный', r: 1, free: 1 }, cosmic: { n: 'Космический', r: 3 }, abyss: { n: 'Подводный', r: 3 }, neon: { n: 'Неоновый', r: 3 },
    blue: { n: 'Синий', r: 2, price: 100 }, toxic: { n: 'Кислотный', r: 2, price: 100 }, gold: { n: 'Золотой', r: 3, price: 180 },
    match: { n: 'Спичка', r: 1, price: 15 }, candle: { n: 'Свечка', r: 1, price: 30 }, pink: { n: 'Розовый', r: 2, price: 100 }, ice: { n: 'Ледяной', r: 3, price: 260 }, rainbow: { n: 'Радужный', r: 3, price: 500 }, void: { n: 'Тёмный', r: 3, price: 700 }, sun: { n: 'Солнечный', r: 4, price: 1200 }, phoenix: { n: 'Огонь феникса', r: 5, price: 2000 }
  },
  theme: {
    mint: { n: 'Мята', r: 1 }, sunset: { n: 'Закат', r: 1 }, midnight: { n: 'Полночь', r: 2 }, aurora: { n: 'Аврора', r: 2 }, lagoon: { n: 'Лагуна', r: 2 }, coral: { n: 'Коралл', r: 2 }, cyber: { n: 'Кибер', r: 2 }, lime: { n: 'Лайм', r: 1, price: 60 },
    graphite: { n: 'Графит', r: 1, price: 10 }, brick: { n: 'Кирпич', r: 1, price: 20 }, rose: { n: 'Роза', r: 2, price: 70 }, ocean: { n: 'Океан', r: 2, price: 80 }, pine: { n: 'Сосна', r: 2, price: 80 }, cherry: { n: 'Вишня', r: 2, price: 150 }, amber: { n: 'Янтарь', r: 2, price: 180 },
    amethyst: { n: 'Аметист', r: 3, price: 450 }, gold: { n: 'Золото', r: 4, price: 1000 }, phoenix: { n: 'Феникс', r: 5, price: 2000 }
  }
};
// Достижение — это ещё и значок: его можно надеть рядом с ником.
const PMG_ACH_R = { common: 1, rare: 2, epic: 3 };
PMG_ACHIEVEMENTS.forEach((a) => { PMG_ITEMS.badge[a.code] = { n: a.name, r: a.code === 'legend' ? 4 : PMG_ACH_R[a.rarity], ach: a.code }; });

// ---------- Магазин ----------
// Этаж — это цена. Чем выше, тем дороже и красивее.
const PMG_FLOORS = [
  { id: 'box', n: 'Коробка с мелочью', to: 30, note: 'Стоит копейки и выглядит на столько же.' },
  { id: 'shelf', n: 'Полка', to: 120, note: 'Уже симпатично. Накопить можно за неделю.' },
  { id: 'glass', n: 'Витрина', to: 350, note: 'Рамки начинают двигаться, ники — переливаться.' },
  { id: 'safe', n: 'Сейф', to: 900, note: 'Ради такого копят месяц.' },
  { id: 'gold', n: 'Золотая комната', to: 1800, note: 'Легендарные вещи. Копить почти целый сезон.' },
  { id: 'myth', n: 'Зал мифов', to: Infinity, note: 'Самое красивое, что есть в Gradely. Копят не один сезон.' }
];
const pmgFloorOf = (price) => PMG_FLOORS.findIndex((f) => price <= f.to);
// Наборы: всё в одном стиле. Скидка — если берёшь сразу три вещи или больше.
const PMG_SET_OFF = .15, PMG_SET_MIN = 3;
const PMG_SETS = [
  { id: 'start', n: 'Набор новичка', items: 'frame:carton nick:pencil cover:kraft badge:smile title:just avbg:paper fx:dots flame:match theme:graphite' },
  { id: 'autumn', n: 'Осень в лесу', items: 'frame:leaves nick:berry cover:forest badge:shroom avbg:dusk fx:leaves' },
  { id: 'sweet', n: 'Сладкоежка', items: 'frame:donut nick:candy cover:candy badge:pizza avbg:peas flame:pink' },
  { id: 'newyear', n: 'Новый год', items: 'frame:lights nick:ice cover:aurora avbg:frost fx:snow flame:ice' },
  { id: 'crystal', n: 'Аметист', items: 'frame:amethyst nick:amethyst cover:cave badge:gem title:keeper fx:gems theme:amethyst' },
  { id: 'north', n: 'Крайний север', items: 'frame:aurora nick:aurora cover:isles badge:jmoon title:north avbg:north' },
  { id: 'phoenix', n: 'Феникс', items: 'frame:phoenix nick:phoenix cover:rebirth badge:jphoenix title:immortal avbg:magma fx:feathers flame:phoenix theme:phoenix' },
  { id: 'hole', n: 'Чёрная дыра', items: 'frame:hole nick:storm cover:abyss badge:jinf avbg:prism fx:galaxy flame:void' },
  { id: 'moon', n: 'Лунный дракон', items: 'frame:moon nick:diamond cover:moondragon badge:jmoon title:one avbg:north' }
].map((s) => ({ ...s, items: s.items.split(' ').map((x) => x.split(':')) }));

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

// Запись о доходе: [сколько, день]. Из облака может прийти что угодно, поэтому число проверяем.
const pmgPaid = (v) => { const n = Array.isArray(v) ? v[0] : v; return Math.max(0, Math.min(500, Math.round(+n) || 0)); };
const PMG_EARN_NAME = { d: 'day', h: 'hw', w: 'week', s: 'streak', a: 'ach' };

// Полный расчёт: что открыто, какие есть реакции, сколько кристаллов и откуда каждый взялся.
// rows — история: { day, n, type, key }. День пустой, если он неизвестен (покупки из старых версий).
function pmgBag(profile, view, achAll) {
  const pr = profile || {}, lv = pmgSeasonLevels(pr, view), own = new Set(), reactions = new Set(PMG_REACTIONS_FREE), rows = [];
  let earned = 0, spent = 0;
  const income = (n, day, type, key) => { if (n > 0) { earned += n; rows.push({ day: day || '', n, type, key }); } };
  Object.entries(PMG_ITEMS).forEach(([kind, list]) => Object.entries(list).forEach(([id, it]) => { if (it.free) own.add(kind + ':' + id); }));
  PMG_SEASONS.forEach((s) => {
    const upTo = lv[s.id] || 0;
    if (!upTo) return;
    const t = pmgTrackOf(s), now = view && view.season && view.season.id === s.id ? view.levelDays || {} : null;
    let old = 0;
    const pay = (l, n) => { if (s.test) return; if (now) income(n, now[l] || s.starts, 'level', l); else old += n; };
    for (let l = 1; l <= Math.min(50, upTo); l++) t[l].forEach((r) => {
      if (r.kind === 'crystal') pay(l, r.n);
      else if (r.kind === 'reaction') reactions.add(r.id);
      else if (r.kind !== 'freeze') own.add(r.kind + ':' + r.id);
    });
    for (let l = 51; l <= upTo; l++) pay(l, PMG_CRYSTALS_STAR);
    income(old, s.ends, 'season', s.id); // прошлый сезон — одной строкой
  });
  Object.entries(pr.earn || {}).forEach(([key, v]) => { const type = PMG_EARN_NAME[key[0]]; if (type) income(pmgPaid(v), Array.isArray(v) ? v[1] : '', type, key); });
  (achAll || (view && view.achievements) || []).forEach((code) => { if (pmgItem('badge', code)) own.add('badge:' + code); });
  Object.entries(pr.bought || {}).forEach(([key, price]) => {
    const [kind, id] = key.split(':'), day = (pr.boughtAt || {})[key] || '', n = Math.max(0, +price || 0);
    if (!pmgItem(kind, id)) return;
    if (own.has(key)) { rows.push({ day, n: 0, back: n, type: 'back', key }); return; } // открылось и так — кристаллы вернулись
    own.add(key); spent += n; rows.push({ day, n: -n, type: 'buy', key });
  });
  // Купил разное на двух устройствах без связи — остаток мог уйти ниже нуля. Долг закроют следующие награды.
  return { own, reactions, lv, rows, earned, spent, crystals: Math.max(0, earned - spent), debt: Math.max(0, spent - earned) };
}

// Записи о кристаллах из профиля.
const pmgLedgerOf = (p) => Object.fromEntries(['lv', 'earn', 'bought', 'boughtAt'].filter((k) => p[k]).map((k) => [k, p[k]]));

// Профиль с двух устройств: побеждает последний изменённый, но уровни, доходы и покупки складываются.
function pmgJoinProfile(theirs, mine) {
  const out = { ...(theirs || {}) }, a = mine || {};
  if (out.lv || a.lv) { out.lv = { ...(out.lv || {}) }; Object.entries(a.lv || {}).forEach(([k, n]) => { out.lv[k] = Math.max(out.lv[k] || 0, n); }); }
  if (out.earn || a.earn) {
    out.earn = { ...(out.earn || {}) };
    // Одна и та же награда: берём ту, что больше, а при равных — более раннюю. Порядок устройств не важен
    Object.entries(a.earn || {}).forEach(([k, v]) => { const b = out.earn[k]; if (!b || pmgPaid(v) > pmgPaid(b) || (pmgPaid(v) === pmgPaid(b) && String(v[1] || '') < String(b[1] || ''))) out.earn[k] = v; });
  }
  if (out.bought || a.bought) out.bought = { ...(a.bought || {}), ...(out.bought || {}) };
  if (out.boughtAt || a.boughtAt) out.boughtAt = { ...(a.boughtAt || {}), ...(out.boughtAt || {}) };
  return out;
}

// Сколько кристаллов приходит за день в среднем. Смотрим последние две недели: так видно, как учишься сейчас.
function pmgDailyIncome(rows, todayIso) {
  const from = pmgIso(new Date(pmgDateOf(todayIso).getTime() - 13 * 864e5 + 432e5));
  return rows.reduce((s, r) => s + (r.n > 0 && r.type !== 'ach' && r.day >= from && r.day <= todayIso ? r.n : 0), 0) / 14;
}

// Набор сейчас: чего не хватает, сколько стоит и сколько выходит по отдельности.
function pmgSetDeal(set, own, todayIso) {
  const need = set.items.filter(([k, id]) => !own.has(k + ':' + id)).map(([k, id]) => ({ kind: k, id, price: pmgPrice(k, id, todayIso) }));
  const buy = need.filter((x) => x.price), off = buy.length >= PMG_SET_MIN ? PMG_SET_OFF : 0;
  const items = buy.map((x) => ({ ...x, pay: Math.round(x.price * (1 - off)) }));
  return { items, wait: need.filter((x) => !x.price), full: buy.reduce((s, x) => s + x.price, 0), price: items.reduce((s, x) => s + x.pay, 0), off };
}

// Цена сейчас: магазин или архив закончившегося сезона. 0 — не продаётся.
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

if (typeof module !== 'undefined') module.exports = { PMG_ITEMS, PMG_TRACK, PMG_KINDS, pmgRewardsAt, pmgBag, pmgJoinProfile, pmgSetDeal, pmgDailyIncome, PMG_FLOORS, PMG_SETS, pmgFloorOf, pmgPrice, pmgHowTo, pmgLook, pmgItem, pmgLevelMark };
