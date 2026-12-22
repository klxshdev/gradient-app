// Вкладка «Магазин»: шесть этажей от мелочи до мифов, наборы и счёт кристаллов.
// Рисуется только открытый этаж, поэтому двести товаров не занимают память. Все суммы считает pmgBag (items.js).

const PMG_SHOP_VIEWS = [['floors', 'Этажи'], ['kinds', 'По виду'], ['sets', 'Наборы'], ['bill', 'Счёт']];
const PMG_SHOP_KINDS = ['frame', 'nick', 'cover', 'badge', 'title', 'avbg', 'fx', 'flame', 'theme'];
const PMG_SHOP_GROUP = { frame: 'Рамки', nick: 'Ники', cover: 'Обложки', badge: 'Значки', title: 'Титулы', avbg: 'Фон аватара', fx: 'Эффекты галочки', flame: 'Огоньки', theme: 'Цвета Gradely' };
const pmgCry = (n) => pmgFmtXp(n) + ' ' + pmgPlural(n, ['кристалл', 'кристалла', 'кристаллов']);
const pmgShopIso = () => pmgIso(new Date());

// Всё, что продаётся сегодня, от дешёвого к дорогому.
const pmgShopGoods = () => pmgOnce('goods', () => {
  const day = pmgShopIso();
  return PMG_SHOP_KINDS.flatMap((kind) => Object.keys(PMG_ITEMS[kind]).map((id) => ({ kind, id, it: PMG_ITEMS[kind][id], price: pmgPrice(kind, id, day) }))).filter((g) => g.price).sort((a, b) => a.price - b.price);
});
const pmgWish = () => { const [kind, id] = String(pmgProfile().wish || '').split(':'); return pmgItem(kind, id) && !pmgBagNow().own.has(kind + ':' + id) && pmgPrice(kind, id, pmgShopIso()) ? { kind, id, price: pmgPrice(kind, id, pmgShopIso()) } : null; };

function pmgShopView() {
  if (!pmgProfile().created) return '<div class="shop">' + pmgStartView() + '</div>';
  const view = PMG_SHOP_VIEWS.some(([k]) => k === pmg.shopView) ? pmg.shopView : 'floors';
  const body = { floors: pmgShopFloors, kinds: pmgShopKinds, sets: pmgShopSets, bill: pmgShopBill }[view]();
  return '<div class="shop">' + pmgShopTop() + pmgSeg('shop-view', view, PMG_SHOP_VIEWS, { tag: 'nav', cls: 'shop-nav', aria: 'Разделы магазина' }) +
    (view === 'bill' ? body : '<div class="shop-main"><div class="shop-body" data-k="sb-' + view + '">' + body + '</div>' + pmgShopMirror() + '</div>') + '</div>';
}

// ---------- Кошелёк и цель ----------
function pmgWhen(left) {
  const rate = pmgDailyIncome(pmgBagNow().rows, pmgShopIso());
  if (left <= 0) return '';
  if (rate < .4) return 'Срок появится, когда начнёшь получать кристаллы.';
  const d = Math.ceil(left / rate);
  if (d > 330) return 'Копить придётся больше года, если продолжать как сейчас.';
  return 'Накопишь примерно за ' + (d < 14 ? pmgDays(d) : d < 60 ? Math.round(d / 7) + ' ' + pmgPlural(Math.round(d / 7), ['неделю', 'недели', 'недель']) : Math.round(d / 30) + ' ' + pmgPlural(Math.round(d / 30), ['месяц', 'месяца', 'месяцев'])) + ', если продолжишь как сейчас.';
}

function pmgShopTop() {
  const bag = pmgBagNow(), W = pmgWish(), today = bag.rows.reduce((s, r) => s + (r.n > 0 && r.day === pmgShopIso() ? r.n : 0), 0);
  let goal = '<p class="sw-none">Открой любую вещь и нажми «Хочу это». Здесь будет видно, сколько осталось накопить.</p>';
  if (W) {
    const left = W.price - bag.crystals;
    goal = '<button class="sw-goal" data-act="shop-go"><span class="sw-art">' + pmgItemArt(W.kind, W.id, W.kind === 'cover' || W.kind === 'frame' ? 44 : 58) + '</span><span class="sw-txt"><b>' + (left > 0 ? 'Коплю: ' : 'Можно купить: ') + pmgEsc(PMG_KINDS[W.kind].one.toLowerCase() + ' «' + pmgItemName(W.kind, W.id) + '»') + '</b>' +
      '<span class="sw-bar"><i style="width:' + Math.min(100, bag.crystals / W.price * 100).toFixed(1) + '%"></i></span><small>' + (left > 0 ? 'Осталось ' + pmgFmtXp(left) + '. ' + pmgWhen(left) : 'Кристаллов хватает.') + '</small></span></button>';
  }
  return '<section class="card shop-wallet"><div class="sw-sum"><span class="sw-ic">' + pmgArt('crystal', 46) + '</span><div><b class="sw-n" data-count-int="' + bag.crystals + '">' + pmgFmtXp(bag.crystals) + '</b><small>' + pmgPlural(bag.crystals, ['кристалл', 'кристалла', 'кристаллов']) + (today ? ', сегодня +' + today : '') + '</small></div>' +
    '<button class="link" data-act="shop-view" data-v="bill">Как заработать</button></div>' + goal + '</section>';
}

// ---------- Товар ----------
function pmgShopTile(g) {
  const key = g.kind + ':' + g.id, bag = pmgBagNow(), own = bag.own.has(key), on = pmgLook(pmgProfile())[g.kind] === g.id, P = pmg.shopPick;
  const pick = P && P.kind === g.kind && P.id === g.id, can = g.price <= bag.crystals;
  return '<button class="lk-t sh-t r' + g.it.r + (own ? ' own' : can ? ' can' : '') + (pick ? ' try' : '') + '" data-k="g-' + key + '" data-act="shop-pick" data-kind="' + g.kind + '" data-v="' + g.id + '" aria-pressed="' + !!pick + '">' +
    '<span class="lk-art">' + pmgItemArt(g.kind, g.id, g.kind === 'cover' ? 120 : g.kind === 'frame' ? 86 : 68, pmgMe()) + '</span><b>' + pmgEsc(g.it.n) + '</b><small>' + (on ? 'Надето' : own ? 'Куплено' : pmgArt('crystal', 14) + pmgFmtXp(g.price)) + '</small></button>';
}
const pmgShopGrid = (kind, list) => '<div class="lk-grid k-' + kind + '">' + list.map(pmgShopTile).join('') + '</div>';

function pmgShopFloors() {
  const cur = PMG_FLOORS[pmg.shopFloor] ? pmg.shopFloor : 0, F = PMG_FLOORS[cur], goods = pmgShopGoods(), bag = pmgBagNow();
  const list = goods.filter((g) => pmgFloorOf(g.price) === cur), have = list.filter((g) => bag.own.has(g.kind + ':' + g.id)).length;
  const lift = '<nav class="lift" aria-label="Этажи магазина">' + PMG_FLOORS.map((f, i) => {
    const from = i ? PMG_FLOORS[i - 1].to + 1 : 1;
    return '<button class="' + (i === cur ? 'on' : '') + '" data-act="shop-floor" data-v="' + i + '" aria-pressed="' + (i === cur) + '" aria-label="' + f.n + '"><b>' + (i + 1) + '</b><span>' + (i ? f.to === Infinity ? 'от 2 000' : 'до ' + pmgFmtXp(f.to) : 'до 30') + '</span></button>';
  }).join('') + '</nav>';
  return lift + '<section class="room floor-' + F.id + (cur > 2 ? ' has-cv' : '') + '" data-k="room-' + F.id + '"><header><h2>' + F.n + '</h2><p>' + F.note + ' Куплено ' + have + ' из ' + list.length + '.</p></header>' +
    PMG_SHOP_KINDS.map((k) => { const l = list.filter((g) => g.kind === k); return l.length ? '<h3>' + PMG_SHOP_GROUP[k] + '</h3>' + pmgShopGrid(k, l) : ''; }).join('') +
    (cur < 5 ? '<button class="btn room-up" data-act="shop-floor" data-v="' + (cur + 1) + '">Этажом выше: ' + PMG_FLOORS[cur + 1].n.toLowerCase() + '</button>' : '') + '</section>';
}

function pmgShopKinds() {
  const kind = PMG_SHOP_KINDS.includes(pmg.shopKind) ? pmg.shopKind : 'frame', bag = pmgBagNow(), all = pmgShopGoods().filter((g) => g.kind === kind);
  const list = pmg.shopCan ? all.filter((g) => g.price <= bag.crystals && !bag.own.has(g.kind + ':' + g.id)) : all;
  return '<section class="card shop-kinds"><nav class="lk-nav" aria-label="Вид товара">' + PMG_SHOP_KINDS.map((k) => '<button class="' + (k === kind ? 'on' : '') + '" aria-pressed="' + (k === kind) + '" data-act="shop-kind" data-v="' + k + '">' + PMG_SHOP_GROUP[k] + '</button>').join('') + '</nav>' +
    pmgSwitch('shop-can', !!pmg.shopCan, 'Только то, на что хватает', '') + '<div data-k="sk-' + kind + '">' + (list.length ? pmgShopGrid(kind, list) : '<p class="muted">Пока ни на что не хватает. Загляни в «Счёт»: там написано, как быстро заработать.</p>') + '</div></section>';
}

function pmgSetLook(S) { const L = pmgLook(pmgProfile()); S.items.forEach(([k, id]) => { L[k] = id; }); return L; }
function pmgShopSets() {
  const bag = pmgBagNow(), P = pmg.shopPick;
  return '<section class="shop-sets"><p class="muted">Всё в одном стиле. Берёшь сразу три вещи или больше — скидка 15%.</p><div class="kit-grid">' + PMG_SETS.map((S) => {
    const d = pmgSetDeal(S, bag.own, pmgShopIso()), L = pmgSetLook(S), n = S.items.length, have = n - d.items.length - d.wait.length;
    return '<button class="kit-t' + (P && P.set === S.id ? ' sel' : '') + '" data-k="set-' + S.id + '" data-act="shop-set" data-v="' + S.id + '"><span class="kit-cv">' + pmgArt('cv-' + L.cover) + '</span>' + pmgAvatar(pmgMe(), 64, { look: L }) +
      '<span class="kit-txt"><b>' + S.n + '</b><small>' + (have ? 'Есть ' + have + ' из ' + n : n + ' ' + pmgPlural(n, ['вещь', 'вещи', 'вещей'])) + '</small></span><span class="kit-pr">' + (d.items.length ? (d.off ? '<s>' + pmgFmtXp(d.full) + '</s>' : '') + pmgArt('crystal', 15) + pmgFmtXp(d.price) : 'Собран') + '</span></button>';
  }).join('') + '</div></section>';
}

// ---------- Зеркало: своя карточка с выбранной вещью ----------
function pmgShopMirror() {
  const P = pmg.shopPick, S = P && P.set ? PMG_SETS.find((s) => s.id === P.set) : null, G = pmgGV(), look = S ? pmgSetLook(S) : pmgLook(pmgProfile());
  if (P && !S) look[P.kind] = P.id;
  const days = G ? G.streak.days : 0, stats = G ? [[G.level.level + (G.level.stars ? ' ★' + G.level.stars : ''), 'уровень'], [days, 'огонёк', pmgFlameSvg(days || 1, 22, { skin: look.flame, live: !!P })]] : [];
  return '<aside class="mirror' + (P ? ' open' : '') + '" aria-label="Примерка">' + pmgIdCard(pmgMe(), { look, have: pmgMyAch(), stats, size: 84, cls: 'mini', still: !P }) +
    '<div class="mr-in">' + (S ? pmgMirrorSet(S) : P ? pmgMirrorItem(P) : '<p class="muted">Нажми на любую вещь, и она появится на твоей карточке. Примерять можно всё.</p>') + '</div>' + (P ? '<button class="icon-btn mr-x" data-act="shop-off" aria-label="Закрыть примерку">' + pmgIcon('close') + '</button>' : '') + '</aside>';
}
const pmgPriceBtn = (act, data, key, price) => '<button class="btn primary mr-buy" data-act="' + act + '" ' + data + '>' + (pmg.confirm === key ? 'Точно? Нажми ещё раз' : 'Купить за ' + pmgFmtXp(price) + ' ' + pmgArt('crystal', 16)) + '</button>';

function pmgMirrorItem(P) {
  const it = pmgItem(P.kind, P.id), key = P.kind + ':' + P.id, bag = pmgBagNow(), price = pmgPrice(P.kind, P.id, pmgShopIso()), data = 'data-kind="' + P.kind + '" data-v="' + P.id + '"', wish = pmgProfile().wish === key;
  let act;
  if (bag.own.has(key)) act = pmgLook(pmgProfile())[P.kind] === P.id ? '<button class="btn" data-act="shop-wear" data-kind="' + P.kind + '" data-v="">Снять</button>' : '<button class="btn primary" data-act="shop-wear" ' + data + '>Надеть</button>';
  else {
    const left = price - bag.crystals;
    act = (left > 0 ? '<p>Не хватает ' + pmgCry(left) + '. ' + pmgWhen(left) + '</p>' : pmgPriceBtn('shop-buy', data, 'buy:' + key, price)) + '<button class="btn" data-act="shop-wish" ' + data + ' aria-pressed="' + wish + '">' + (wish ? 'Больше не хочу' : 'Хочу это') + '</button>';
  }
  return '<div class="mr-head"><span class="mr-art">' + pmgItemArt(P.kind, P.id, P.kind === 'cover' || P.kind === 'frame' ? 40 : 52) + '</span><span><b>' + pmgEsc(it.n) + '</b><small>' + PMG_KINDS[P.kind].one + ', <span class="rr r' + it.r + '">' + PMG_RARITY[it.r].toLowerCase() + '</span></small></span>' + (bag.own.has(key) ? '' : '<span class="mr-pr">' + pmgArt('crystal', 18) + pmgFmtXp(price) + '</span>') + '</div>' +
    (P.kind === 'theme' ? '<p>Перекрасит кнопки и полоски в Gradely. Это видишь только ты.</p>' : '') + '<div class="mr-btns">' + act + (P.kind === 'fx' ? '<button class="btn" data-act="fx-demo" data-v="' + P.id + '">Показать ещё раз</button>' : '') + '</div>';
}

function pmgMirrorSet(S) {
  const bag = pmgBagNow(), d = pmgSetDeal(S, bag.own, pmgShopIso()), left = d.price - bag.crystals, pay = new Map(d.items.map((x) => [x.kind + ':' + x.id, x.pay]));
  return '<div class="mr-head"><span><b>' + S.n + '</b><small>' + (d.off ? 'Скидка 15%, без неё ' + pmgFmtXp(d.full) : 'Без скидки: она от трёх вещей') + '</small></span></div><ul class="mr-list">' + S.items.map(([k, id]) => '<li><span>' + PMG_KINDS[k].one + ' «' + pmgEsc(pmgItemName(k, id)) + '»</span><b>' + (pay.has(k + ':' + id) ? pmgFmtXp(pay.get(k + ':' + id)) : 'есть') + '</b></li>').join('') + '</ul><div class="mr-btns">' +
    (!d.items.length ? '<button class="btn primary" data-act="shop-wearset" data-v="' + S.id + '">Надеть всё</button>' : left > 0 ? '<p>Не хватает ' + pmgCry(left) + '. ' + pmgWhen(left) + '</p>' : pmgPriceBtn('shop-buyset', 'data-v="' + S.id + '"', 'set:' + S.id, d.price)) + '</div>';
}

// ---------- Счёт ----------
const PMG_BILL_KIND = { level: 'Уровни Pass', season: 'Прошлые сезоны', day: 'Задания дня', hw: 'Домашка вовремя', week: 'Задания недели', streak: 'Огонёк', ach: 'Достижения' };
function pmgRowText(type, key) {
  const p = String(key).split(':');
  if (type === 'level') return key > 50 ? 'Звезда после 50-го уровня' : 'Уровень ' + key;
  if (type === 'season') return 'Уровни сезона «' + ((PMG_SEASONS.find((s) => s.id === key) || {}).name || '') + '»';
  if (type === 'day') return 'Все задания дня';
  if (type === 'hw') return 'Домашка на ' + (/^\d{4}-\d\d-\d\d$/.test(p[1]) ? pmgShortIso(p[1]) : 'день') + ' готова';
  if (type === 'week') return 'Задание недели: ' + ((PMG_QUEST_BY_ID[p[2]] || {}).text || '').replace(/^./, (c) => c.toLowerCase());
  if (type === 'streak') return 'Огонёк ' + pmgDays(+p[2] || 0);
  if (type === 'ach') return 'Достижение «' + ((PMG_ACHIEVEMENTS.find((a) => a.code === p[1]) || {}).name || '') + '»';
  return (PMG_KINDS[p[0]] || {}).one + ' «' + pmgItemName(p[0], p[1]) + '»' + (type === 'back' ? ' открылась сама, кристаллы вернулись' : '');
}

function pmgEarnNow() {
  const G = pmgGV(), out = [], earn = pmgProfile().earn || {};
  if (!G) return out;
  const add = (text, note, at, goal, n, done) => out.push({ text, note, f: goal ? Math.min(1, at / goal) : 0, n, done });
  const q = G.quests.today || [], qd = q.filter((x) => x.done).length;
  if (G.quests.schoolToday && q.length) add('Все задания дня', qd + ' из ' + q.length, qd, q.length, PMG_EARN.day, !!earn['d:' + pmgShopIso()]);
  if (G.nextHw) add('Вся домашка на ' + pmgShortIso(G.nextHw.day), G.nextHw.done + ' из ' + G.nextHw.total, G.nextHw.done, G.nextHw.total, PMG_EARN.hw, !!earn['h:' + G.nextHw.day]);
  (G.quests.week || []).forEach((w) => add(w.text, 'Задание недели', w.progress, w.goal, pmgWeekPay(w.id), w.done));
  for (let l = G.level.level + 1; l <= 50; l++) { const c = pmgRewardsAt(l, G.season).find((r) => r.kind === 'crystal'); if (c) { add('Уровень ' + l, 'Сейчас ' + G.level.level + '-й', G.level.level, l, c.n, false); break; } }
  const st = Object.keys(PMG_EARN.streak).map(Number).find((k) => !earn['s:' + G.season.id + ':' + k]);
  if (st) add('Огонёк ' + pmgDays(st), 'Сейчас ' + pmgDays(G.streak.days), G.streak.days, st, PMG_EARN.streak[st], false);
  return out.sort((a, b) => a.done - b.done);
}

function pmgShopBill() {
  const bag = pmgBagNow(), by = {}, today = pmgShopIso();
  bag.rows.forEach((r) => { if (r.n > 0) by[r.type] = (by[r.type] || 0) + r.n; });
  const src = Object.entries(by).sort((a, b) => b[1] - a[1]), max = src.length ? src[0][1] : 1;
  const rows = bag.rows.filter((r) => r.n || r.back).slice().sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)), show = pmg.shopAll ? rows : rows.slice(0, 24);
  let last = null, hist = '';
  show.forEach((r) => {
    if (r.day !== last) { hist += (last === null ? '' : '</ul>') + '<h4>' + (r.day ? r.day === today ? 'Сегодня' : pmgShortIso(r.day) : 'Раньше') + '</h4><ul class="bill-list">'; last = r.day; }
    hist += '<li class="' + (r.n > 0 ? 'plus' : r.n < 0 ? 'minus' : '') + '"><span>' + pmgEsc(pmgRowText(r.type, r.key)) + '</span><b>' + (r.n > 0 ? '+' + pmgFmtXp(r.n) : r.n < 0 ? '−' + pmgFmtXp(-r.n) : pmgFmtXp(r.back)) + '</b></li>';
  });
  return '<div class="bill"><section class="card bill-sum"><dl><div><dt>Заработано</dt><dd>' + pmgFmtXp(bag.earned) + '</dd></div><div><dt>Потрачено</dt><dd>−' + pmgFmtXp(bag.spent) + '</dd></div><div class="tot"><dt>Осталось</dt><dd>' + pmgFmtXp(bag.crystals) + '</dd></div></dl>' +
    (bag.debt ? '<p>Ты купил вещи на двух устройствах сразу и потратил на ' + pmgCry(bag.debt) + ' больше, чем было. Следующие награды сначала закроют эту разницу.</p>' : '') + '</section>' +
    '<section class="card"><h3>Как заработать</h3><ul class="earn-list">' + pmgEarnNow().map((e) => '<li class="' + (e.done ? 'done' : '') + '"><span class="ea-t"><b>' + pmgEsc(e.text) + '</b><small>' + (e.done ? 'Уже получено' : pmgEsc(e.note)) + '</small><span class="sw-bar"><i style="width:' + (e.done ? 100 : e.f * 100).toFixed(0) + '%"></i></span></span><span class="ea-n">+' + e.n + pmgArt('crystal', 15) + '</span></li>').join('') +
    '</ul><p class="muted small">За новое достижение дают ' + PMG_EARN.ach.common + ', ' + PMG_EARN.ach.rare + ' или ' + PMG_EARN.ach.epic + '. Каждая награда приходит один раз, и её никто не отберёт. За деньги кристаллы не продаются.</p></section>' +
    (src.length ? '<section class="card"><h3>Откуда кристаллы</h3><ul class="bd-list">' + src.map(([k, n], i) => '<li style="--i:' + i + '"><span>' + PMG_BILL_KIND[k] + '</span><span class="bd-bar"><i style="width:' + (n / max * 100).toFixed(1) + '%"></i></span><b>' + pmgFmtXp(n) + '</b></li>').join('') + '</ul></section>' : '') +
    '<section class="card bill-hist"><h3>История</h3>' + (hist ? hist + '</ul>' : '<p class="muted">Здесь появится каждый заработанный и потраченный кристалл.</p>') + (rows.length > show.length ? '<button class="btn" data-act="shop-all">Показать всю историю</button>' : '') + '</section></div>';
}

// ---------- Покупка ----------
// list — [{kind, id, pay}]. Перед списанием перечитываем профиль: вдруг вещь уже купили в другой вкладке или с телефона.
async function pmgBuyItems(list, el) {
  const fresh = (await pmgStorageGet('pmg_profile')).pmg_profile || {};
  pmg.profile = { ...pmgProfile(), ...pmgLedgerOf(pmgJoinProfile(fresh, pmgProfile())) };
  const bag = pmgBag(pmg.profile, pmgGV(), pmgMyAch()), need = list.filter((x) => !bag.own.has(x.kind + ':' + x.id)), sum = need.reduce((s, x) => s + x.pay, 0);
  if (!need.length || sum > bag.crystals) { pmgToast(need.length ? 'Кристаллов уже не хватает' : 'Это у тебя уже есть'); pmgRender(true, true); return false; }
  const bought = { ...(pmg.profile.bought || {}) }, boughtAt = { ...(pmg.profile.boughtAt || {}) }, equipped = { ...pmgEquipped() }, day = pmgShopIso();
  need.forEach((x) => { const key = x.kind + ':' + x.id; bought[key] = x.pay; boughtAt[key] = day; equipped[x.kind] = x.id; });
  const local = { bought, boughtAt, equipped };
  if (Object.hasOwn(bought, pmg.profile.wish)) local.wish = '';
  pmg.confirm = null; pmg.tryOn = null;
  const best = need.slice().sort((a, b) => pmgItem(b.kind, b.id).r - pmgItem(a.kind, a.id).r || b.pay - a.pay)[0], rich = pmgFloorOf(best.pay) > 2;
  if (el && !rich) pmgFxAt(el, equipped.fx || null, 1.4);
  const saved = pmgSetProfile({ equipped }, local);
  pmgApplyTheme(); pmgRender(true, true);
  const text = need.length > 1 ? 'Куплено и надето: ' + need.length + ' ' + pmgPlural(need.length, ['вещь', 'вещи', 'вещей']) : 'Куплено и надето: ' + PMG_KINDS[best.kind].one.toLowerCase() + ' «' + pmgItemName(best.kind, best.id) + '»';
  if (rich) pmgBuyWindow(best, need); else pmgToast(text);
  await saved;
  return true;
}

// Дорогая покупка — отдельное окно: вещь выезжает из света.
function pmgBuyWindow(best, need) {
  const panel = pmgQ('.panel'); if (!panel || pmgQ('.buy-win')) return;
  const it = pmgItem(best.kind, best.id), el = document.createElement('div'), calm = pmgReduced();
  el.className = 'buy-win r' + it.r + (calm ? ' calm' : '');
  el.innerHTML = '<div class="bw-box" role="dialog" aria-label="Покупка"><span class="bw-ray"></span><span class="bw-art">' + (best.kind === 'frame' ? pmgAvatar(pmgMe(), 132, { live: true }) : pmgItemArt(best.kind, best.id, best.kind === 'cover' ? 170 : 132)) + '</span><b>' + pmgEsc(it.n) + '</b><p>' + PMG_KINDS[best.kind].one + ', ' + PMG_RARITY[it.r].toLowerCase() +
    (need.length > 1 ? '. И ещё ' + (need.length - 1) + ' ' + pmgPlural(need.length - 1, ['вещь', 'вещи', 'вещей']) + ' из набора' : '') + '. Уже на тебе.</p><button class="btn primary" data-act="shop-ok">Отлично</button></div>';
  panel.appendChild(el);
  el.querySelector('.btn').focus({ preventScroll: true });
  setTimeout(() => { if (el.isConnected) pmgCelebrate(panel, pmgMyFx()); }, 350);
}

function pmgBuyClose() { const x = pmgQ('.buy-win'); if (x) { x.classList.add('out'); setTimeout(() => x.remove(), 260); } }

// Пришли новые кристаллы — говорим, за что.
function pmgCrystalNews(was, now) {
  const a = (was && was.earn) || {}, b = (now && now.earn) || {}, keys = Object.keys(b).filter((k) => !a[k] && PMG_EARN_NAME[k[0]]);
  if (!keys.length || !(now && now.created) || !(pmg.open || pmg.mode === 'page')) return;
  const n = keys.reduce((s, k) => s + pmgPaid(b[k]), 0), text = keys.length === 1 ? pmgRowText(PMG_EARN_NAME[keys[0][0]], keys[0]) : 'смотри счёт в магазине';
  setTimeout(() => pmgToast('+' + pmgCry(n) + ': ' + text), 700);
}

async function pmgShopAct(act, t) {
  if (!act.startsWith('shop-')) return false;
  const v = t.dataset.v, kind = t.dataset.kind, paint = (top) => { pmgRender(!top, !top); return true; };
  if (act !== 'shop-buy' && act !== 'shop-buyset') pmg.confirm = null;
  switch (act) {
    case 'shop-view': pmg.shopView = v; pmg.shopPick = null; pmg.shopAll = false; return paint();
    case 'shop-floor': {
      pmg.shopFloor = +v; pmg.shopPick = null; paint();
      if (t.classList.contains('room-up')) requestAnimationFrame(() => { const x = pmgQ('.lift'); if (x) x.scrollIntoView({ block: 'start', behavior: pmgReduced() ? 'auto' : 'smooth' }); });
      return true;
    }
    case 'shop-kind': pmg.shopKind = v; pmg.shopPick = null; return paint();
    case 'shop-can': pmg.shopCan = v === 'true'; return paint();
    case 'shop-all': pmg.shopAll = true; return paint();
    case 'shop-off': pmg.shopPick = null; return paint();
    case 'shop-ok': pmgBuyClose(); return true;
    case 'shop-set': pmg.shopPick = pmg.shopPick && pmg.shopPick.set === v ? null : { set: v }; return paint();
    case 'shop-pick': {
      const P = pmg.shopPick, same = P && P.kind === kind && P.id === v;
      if (kind === 'fx' && !same) pmgFxAt(t.querySelector('.lk-art'), v, 1.3);
      pmg.shopPick = same ? null : { kind, id: v };
      return paint();
    }
    case 'shop-go': { const W = pmgWish(); if (!W) return paint(); pmg.shopView = 'floors'; pmg.shopFloor = pmgFloorOf(W.price); pmg.shopPick = { kind: W.kind, id: W.id }; return paint(); }
    case 'shop-wish': { const key = kind + ':' + v, wish = pmgProfile().wish === key ? '' : key, saved = pmgSetProfile(null, { wish }); paint(); await saved; return true; }
    case 'shop-wear': await pmgEquip(kind, v); return true;
    case 'shop-wearset': { const S = PMG_SETS.find((s) => s.id === v), eq = { ...pmgEquipped() }; S.items.forEach(([k, id]) => { eq[k] = id; }); const saved = pmgSetProfile({ equipped: eq }, { equipped: eq }); pmgApplyTheme(); paint(); await saved; return true; }
    case 'shop-buy': {
      const price = pmgPrice(kind, v, pmgShopIso()), key = 'buy:' + kind + ':' + v;
      if (!price) return paint();
      if (pmg.confirm !== key) { pmg.confirm = key; return paint(); }
      await pmgBuyItems([{ kind, id: v, pay: price }], t); return true;
    }
    case 'shop-buyset': {
      const S = PMG_SETS.find((s) => s.id === v), key = 'set:' + v;
      if (!S) return paint();
      if (pmg.confirm !== key) { pmg.confirm = key; return paint(); }
      await pmgBuyItems(pmgSetDeal(S, pmgBagNow().own, pmgShopIso()).items, t); return true;
    }
  }
  return false;
}
