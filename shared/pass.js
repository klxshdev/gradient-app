// Gradely Pass: вкладки «Pass» и «Друзья», окна нового уровня и огонька, полёт очков.

const PMG_KIND_NAMES = {
  mark: 'Оценки', rush: 'Рывки', comeback: 'Камбэки', up: 'Рост прогноза', final: 'Итоговые', hw: 'Домашка', hwok: 'Домашка с оценкой',
  nodebt: 'Без долгов', present: 'Без пропусков', login: 'Заходы в Gradely', report: 'Отчёт родителям', quest: 'Задания дня',
  wquest: 'Задания недели', ach: 'Достижения', streak5: 'Серии пятёрок', goal: 'Общая цель'
};
const PMG_PRIVACY = [
  ['core', 'Уровень, XP, огонёк, достижения', 'без этого нет игры', true],
  ['photo', 'Моё фото', 'иначе будет зверёк'],
  ['shelf', 'Кубки и значки прошлых сезонов', 'в карточке профиля'],
  ['study', 'Домашка и пропуски в рейтинге', 'только сколько сделано вовремя и дней без пропусков'],
  ['avg', 'Средний балл за четверть', 'в рейтинге и профиле'],
  ['finals', 'Прогноз итоговых', 'только сколько выходит 5, 4 и 3'],
  ['cheer', 'Уведомления «Подбодрить»', '']
];
const PMG_PRIVACY_DEFAULT = { photo: true, shelf: true, avg: false, finals: false, cheer: true, study: true };

function pmgGameMsg(op, extra) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ ...(extra || {}), kind: 'pmg-game', op }, (r) => {
        if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
        else resolve(r || { ok: false, error: 'no_reply' });
      });
    } catch (e) { resolve({ ok: false, error: String(e.message || e) }); }
  });
}

function pmgGV() { return pmg.game && pmg.game.view; }
function pmgProfile() { return pmg.profile || {}; }
function pmgEquipped() { return pmgProfile().equipped || {}; }
// Я сам — в том же виде, в каком приходят игроки группы.
function pmgMe() {
  const p = typeof pmg !== 'undefined' && pmg.profile || {};
  return { id: 'me', me: true, nick: p.nick || 'Ник', avatar: p.avatar || 'planet-1', photoUrl: p.photoLocal || null, equipped: p.equipped || {} };
}
const pmgMyAch = () => (pmg.game && pmg.game.achAll) || (pmgGV() ? pmgGV().achievements : []) || [];
// Что открыто, какие есть реакции и сколько кристаллов.
const pmgBagNow = () => pmgOnce('bag', () => pmgBag(pmgProfile(), pmgGV(), pmgMyAch()));
const pmgMyFx = () => pmgLook(pmgProfile()).fx;
const pmgDays = (n) => n + '\u00a0' + pmgPlural(n, ['день', 'дня', 'дней']);
function pmgAgo(ts) {
  if (!ts) return '';
  const d = pmgToday() - new Date(new Date(ts).setHours(0, 0, 0, 0));
  const n = Math.round(d / 864e5);
  return n <= 0 ? 'сегодня' : n === 1 ? 'вчера' : n + ' ' + pmgPlural(n, ['день', 'дня', 'дней']) + ' назад';
}
function pmgFmtXp(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function pmgErrText(e) {
  return ({
    not_found: 'Такого кода нет. Проверь буквы и цифры.', closed: 'Создатель закрыл вступление в эту группу.', full: 'В группе уже 30 человек.',
    too_many_groups: 'Можно состоять максимум в 3 группах.', student_taken: 'У этого ученика уже есть профиль Gradely. Открой его здесь: возьми код на своём устройстве и введи его во вкладке «Устройства».',
    owner_must_transfer: 'Сначала передай роль создателя другому участнику.', forbidden: 'Это может только создатель группы.', too_many_helpers: 'Помощников может быть не больше двух.',
    signed_out: 'Вход в Gradely потерялся. Возьми код на другом своём устройстве и введи его во вкладке «Устройства».', bad_code: 'Код не подошёл. Он срабатывает один раз и живёт 10 минут. Возьми новый.', off: 'Этот игрок выключил «Подбодрить».'
  })[e] || ('Не получилось: ' + e);
}

// ---------- Полоска XP под шапкой ----------
function pmgXpLine() {
  const G = pmgGV();
  if (!G) return '';
  const f = G.level.need ? G.level.into / G.level.need : 0;
  return '<button class="xpline" data-act="tab" data-tab="pass" data-tip="Уровень ' + G.level.level + ' · ' + pmgFmtXp(G.level.into) + ' из ' + pmgFmtXp(G.level.need) + ' XP">' +
    '<span class="xpl-lv">' + G.level.level + '</span><span class="xpl-bar"><i style="width:' + (f * 100).toFixed(1) + '%"></i></span></button>';
}

// ---------- Вкладка Pass ----------
// Лицо сезона: обложка шапки и главная рамка.
const PMG_SEASON_ART = { cosmos: { cover: 'space', legend: 'galaxy' }, deep: { cover: 'rays', legend: 'kraken' }, neon: { cover: 'synth', legend: 'bolt' } };
const pmgSeasonArt = (theme) => PMG_SEASON_ART[theme] || PMG_SEASON_ART.cosmos;

function pmgPassView() {
  const G = pmgGV();
  if (!G) {
    if (!pmg.gameAsked) { pmg.gameAsked = true; pmgGameMsg('run'); }
    return '<section class="card pass-empty"><div class="loader"><span></span><span></span><span></span></div><p>Считаю очки сезона…</p></section>';
  }
  const S = G.season, st = G.streak;
  let h = pmgPassHero(G);
  if (S.test && S.phase !== 'over') h += '<div class="pass-banner"><b>Тестовый сезон</b> до ' + pmgShortIso(S.ends) + '. Настоящий начнётся ' + (S.next ? pmgShortIso(S.next.starts) : '5 ноября') + ', очки обнулятся.</div>';
  h += pmgTrack(G);
  if (st.restoreOffer) h += '<section class="card restore"><b>Огонёк из ' + st.restoreOffer.value + ' дней погас.</b> Выполни все 3 задания дня сегодня — и серия вернётся. Так можно один раз за сезон.</section>';
  if (!pmgProfile().created) {
    h += '<section class="card start-cta"><div><b>Играй с друзьями</b><p class="muted">Очки уже считаются. Придумай ник, чтобы попасть в рейтинг группы.</p></div>' +
      '<button class="btn primary" data-act="tab" data-tab="friends">Начать</button></section>';
  }
  h += '<div class="ps-day">' + pmgStreakCard(G) + pmgQuestsBlock(G) + '</div>';
  h += pmgMiniBoard();
  h += pmgAchBlock(G);
  h += '<div class="two">' + pmgRecentBlock(G) + pmgBreakdownBlock(G) + '</div>';
  h += pmgSeasonsBlock(G);
  return '<div class="pass sz-' + S.theme + '">' + h + '</div>';
}

function pmgShortIso(iso) { const d = pmgDateOf(iso); return d.getDate() + ' ' + PMG_MONTHS[d.getMonth()]; }

// Счётчик кристаллов. Нажатие ведёт в магазин, где их тратят.
function pmgCrystalChip() {
  return '<button class="cry" data-act="tab" data-tab="shop" data-tip="Открыть магазин" aria-label="Кристаллы: ' + pmgBagNow().crystals + '">' + pmgArt('crystal', 18) + '<b data-count-int="' + pmgBagNow().crystals + '">' + pmgFmtXp(pmgBagNow().crystals) + '</b></button>';
}

// Шапка: картинка сезона, уровень и что откроется дальше.
function pmgPassHero(G) {
  const S = G.season, L = G.level, frac = L.need ? L.into / L.need : 1;
  const when = S.phase === 'soon' ? 'Начнётся ' + pmgShortIso(S.starts) : S.phase === 'over' ? 'Сезон закончился.' + (S.next ? ' «' + pmgEsc(S.next.name) + '» начнётся ' + pmgShortIso(S.next.starts) : '')
    : G.daysLeft === 0 ? 'Последний день сезона' : 'Осталось ' + pmgDays(G.daysLeft);
  const boost = { warmup: 'Разгон: за задания дня очков на четверть больше', final: 'Финиш: за задания недели очков в полтора раза больше' }[S.phase] || '';
  const nl = pmgNextBig(G), next = nl > L.level ? { l: nl, r: pmgMainReward(pmgRewardsAt(nl, S)) } : null;
  return '<section class="ps-hero"><img class="ps-art" src="' + pmgArtUrl('cv-' + pmgSeasonArt(S.theme).cover) + '" alt="" draggable="false"><div class="ps-in">' +
    '<header><div><h1>' + pmgEsc(S.name) + '</h1><p>' + when + '</p></div>' + pmgCrystalChip() + '</header>' +
    '<div class="ps-lv"><b class="ps-num" data-count-int="' + L.level + '">' + L.level + '</b><div class="ps-prog"><div class="ps-cap"><span>' + (L.stars ? 'уровень и ' + L.stars + ' ' + pmgPlural(L.stars, ['звезда', 'звезды', 'звёзд']) : 'уровень') + '</span><span>' + pmgFmtXp(L.into) + ' из ' + pmgFmtXp(L.need || L.into) + ' XP</span></div>' +
    '<div class="ps-bar"><i style="width:' + (frac * 100).toFixed(1) + '%"></i></div>' +
    '<p>' + (next ? 'На ' + next.l + '-м уровне: ' + pmgEsc(next.r.name[0].toLowerCase() + next.r.name.slice(1)) : L.level >= 50 ? 'Каждая новая звезда — ' + PMG_CRYSTALS_STAR + ' кристаллов' : '') + '</p></div></div>' +
    (boost ? '<p class="ps-boost">' + boost + '</p>' : '') + '</div></section>';
}

// Главная награда уровня: самая редкая, при равенстве — та, что заметнее на карточке.
const PMG_KIND_RANK = ['frame', 'cover', 'nick', 'flame', 'badge', 'fx', 'avbg', 'theme', 'reaction', 'title', 'freeze', 'crystal'];
function pmgMainReward(rw) { return rw.slice().sort((a, b) => b.r - a.r || PMG_KIND_RANK.indexOf(a.kind) - PMG_KIND_RANK.indexOf(b.kind))[0]; }

const PMG_LOCK = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3.5 5.500V4a2.500 2.500 0 0 1 5 0v1.500" fill="none" stroke="currentColor" stroke-width="1.500"/><rect x="2" y="5.300" width="8" height="5.200" rx="1.600" fill="currentColor"/></svg>';

// Ближайший уровень с настоящей наградой, а не с кристаллами.
function pmgNextBig(G) {
  for (let l = G.level.level + 1; l <= 50; l++) if (!['crystal', 'freeze'].includes(pmgMainReward(pmgRewardsAt(l, G.season)).kind)) return l;
  return 50;
}

// Дорожка наград
function pmgTrack(G) {
  const L = G.level.level, sel = pmg.passNode || pmgNextBig(G);
  let cards = '';
  for (let l = 1; l <= 50; l++) {
    const rw = pmgRewardsAt(l, G.season), main = pmgMainReward(rw), small = main.kind === 'crystal' || main.kind === 'freeze', got = l <= L;
    cards += '<button class="tk-c r' + main.r + (small ? ' s' : '') + (l === 50 ? ' last' : '') + (got ? ' got' : '') + (l === L ? ' cur' : '') + (l === sel ? ' sel' : '') + '" data-act="pass-node" data-v="' + l + '" aria-pressed="' + (l === sel) + '" aria-label="Уровень ' + l + (got ? ', получено' : '') + ': ' + pmgEsc(rw.map((r) => r.name).join(', ')) + '">' +
      '<span class="tk-box"><span class="tk-art">' + pmgItemArt(main.kind, main.id, l === 50 ? 84 : small ? 40 : 58) + '</span>' + (main.kind === 'crystal' ? '<span class="tk-n">+' + main.n + '</span>' : rw.length > 1 ? '<span class="tk-more">+' + (rw.length - 1) + '</span>' : '') +
      '<i class="tk-st">' + (got ? PMG_TICK : PMG_LOCK) + '</i></span><span class="tk-l">' + l + '</span></button>';
  }
  return '<section class="card track-card"><div class="card-head"><h3>Награды сезона</h3><div class="tk-nav"><button class="icon-btn small" data-act="track-go" data-v="-1" aria-label="Назад по дорожке">' + pmgIcon('left') + '</button><button class="icon-btn small" data-act="track-go" data-v="1" aria-label="Вперёд по дорожке">' + pmgIcon('right') + '</button></div></div>' +
    '<div class="track-scroll"><div class="tk">' + cards + '</div></div>' + pmgNodePreview(G, sel) + '</section>';
}

// Что даёт выбранный уровень: примерка на своей карточке и кнопки.
const PMG_ON_CARD = ['frame', 'nick', 'cover', 'badge', 'title', 'avbg'];
function pmgNodePreview(G, l) {
  const rw = pmgRewardsAt(l, G.season), got = l <= G.level.level, look = pmgLook(pmgProfile()), on = {};
  rw.forEach((r) => { if (PMG_ON_CARD.includes(r.kind) && !on[r.kind]) on[r.kind] = r.id; });
  const main = pmgMainReward(rw), card = Object.keys(on).length;
  return '<div class="tp' + (card ? '' : ' solo') + '" data-k="tp-' + l + '"><div class="tp-view r' + main.r + '">' + (card ? pmgIdCard(pmgMe(), { look: { ...look, ...on }, size: 74, cls: 'mini', have: [] }) : pmgItemArt(main.kind, main.id, 92)) + '</div>' +
    '<div class="tp-list"><b class="tp-lv">' + (got ? 'Уровень ' + l + ', получено' : 'Откроется на ' + l + '-м уровне') + '</b><ul>' + rw.map((r) => {
      const worn = look[r.kind] === r.id;
      return '<li><span class="tp-t"><b>' + pmgEsc(r.name) + '</b><small class="rr r' + r.r + '">' + (PMG_KINDS[r.kind] ? PMG_RARITY[r.r] : pmgRewardHint(r)) + '</small></span>' +
        (r.kind === 'fx' ? '<button class="btn small" data-act="fx-demo" data-v="' + r.id + '">Показать</button>' : '') +
        (got && PMG_KINDS[r.kind] ? '<button class="btn small' + (worn ? ' on' : ' primary') + '" data-act="equip" data-kind="' + r.kind + '" data-v="' + (worn ? '' : r.id) + '">' + (worn ? 'Снять' : 'Надеть') + '</button>' : '') + '</li>';
    }).join('') + '</ul></div></div>';
}

function pmgRewardHint(r) {
  return { reaction: 'Для ленты друзей', freeze: 'Спасёт огонёк в пропущенный день', crystal: 'Потрать в профиле на рамки, ники и другое' }[r.kind] || '';
}

// Огонёк: пламя, неделя и что его бережёт.
function pmgStreakCard(G) {
  const st = G.streak, week = st.week || [], today = pmgIso(new Date());
  return '<section class="card st-card"><div class="st-top">' + pmgFlameSvg(st.days, 64, { live: true }) + '<div><b class="st-n" data-count-int="' + st.days + '">' + st.days + '</b><span>' + pmgPlural(st.days, ['день', 'дня', 'дней']) + ' подряд</span></div></div>' +
    (week.length ? '<ol class="sk-week mini">' + week.map((d, i) => pmgStreakDot(d.iso === today && d.st !== 'on' ? 'today' : d.st, i)).join('') + '</ol>' : '') +
    '<p class="muted small">' + (st.todayCounted ? 'Сегодня огонёк горит.' : 'Отметь домашку или выполни задание, и огонёк загорится.') + (st.mult > 1 ? ' Очков за задания больше в ' + String(st.mult).replace('.', ',') + ' раза.' : '') + '</p>' +
    '<p class="st-fr" data-tip="Выходные и болезнь огонёк не трогают. Один пропущенный учебный день в неделю прощается сам">' + pmgE3d('snowflake', 20) + (st.freezes ? 'Заморозок в запасе: ' + st.freezes : 'Заморозок пока нет') + '</p></section>';
}

// Задания
function pmgQuestsBlock(G) {
  const tab = pmg.questTab || 'day';
  const S = G.season, warm = S.phase === 'warmup', mult = G.streak.mult;
  let body = '';
  if (tab === 'day') {
    const list = G.quests.today;
    if (!G.quests.schoolToday || !list) body = '<p class="muted">Сегодня не учебный день — задания дня появятся в следующий учебный день.</p>';
    else body = list.map((q, i) => pmgQuestRow(q, Math.round(q.xp * (warm ? 1.25 : 1) * mult), ['study', 'hw', 'easy'][i], !G.quests.rerolled && !q.done)).join('') +
      '<p class="muted small">Задания меняются в полночь. Одно в день можно заменить.</p>';
  } else {
    const list = G.quests.week;
    body = list ? list.map((q) => pmgQuestRow(q, q.xp, null, false)).join('') : '<p class="muted">Задания недели появятся в понедельник.</p>';
  }
  const doneN = (G.quests.today || []).filter((q) => q.done).length;
  return '<section class="card quests"><div class="card-head"><h3>Задания</h3>' + pmgSeg('qtab', tab === 'day' ? 'day' : 'week', [['day', 'Дня ' + doneN + '/3'], ['week', 'Недели']], { cls: 'mini' }) + '</div>' + body + '</section>';
}

function pmgQuestRow(q, xp, group, canReroll) {
  const p = q.goal ? Math.min(1, q.progress / q.goal) : 0;
  const label = q.id === 'w_raise' ? (q.progress / 100).toFixed(2).replace('.', ',') + ' из 0,15' : q.goal > 1 ? q.progress + ' из ' + q.goal : '';
  return '<div class="quest' + (q.done ? ' done' : '') + '" data-q="' + q.id + '"><span class="q-check">' + (q.done ? PMG_TICK : '') + '</span>' +
    '<div class="q-main"><div class="q-txt">' + pmgEsc(q.text) + (q.note ? '<small>' + pmgEsc(q.note) + '</small>' : '') + '</div>' +
    '<div class="q-bar"><i style="width:' + (p * 100).toFixed(0) + '%"></i></div>' + (label ? '<small class="q-prog">' + label + '</small>' : '') + '</div>' +
    '<span class="q-xp">+' + xp + '</span>' +
    (canReroll ? '<button class="icon-btn small" data-act="reroll" data-v="' + group + '" data-tip="Заменить задание (раз в день)" aria-label="Заменить задание">' + pmgIcon('refresh') + '</button>' : '') + '</div>';
}

function pmgMiniBoard() {
  const gid = pmgCurGroup();
  if (!gid) return '';
  const b = pmg.boards && pmg.boards[gid];
  if (!b || !b.board || !b.board.players) return '';
  const all = pmgPlayersOf(b).sort((x, y) => (y.week_xp || 0) - (x.week_xp || 0));
  const rk = pmgRanks(all.map((p) => p.week_xp || 0));
  const place = (p) => rk[all.indexOf(p)];
  const pl = all.slice(0, 5);
  const me = all.find((p) => p.me);
  const goal = b.goal && b.goal.ok ? b.goal : null;
  return '<section class="card mini-board"><div class="card-head"><h3>Неделя в группе</h3><button class="link" data-act="tab" data-tab="friends">Вся группа</button></div><ol class="mb-list">' +
    pl.map((p) => '<li class="' + (p.me ? 'me' : '') + '"><span class="mb-pos">' + place(p) + '</span>' + pmgAvatar(p, 28) + '<span class="mb-nick">' + pmgNick(p) + '</span><b>' + pmgFmtXp(p.week_xp) + '</b></li>').join('') +
    (me && !pl.includes(me) ? '<li class="me"><span class="mb-pos">' + place(me) + '</span>' + pmgAvatar(me, 28) + '<span class="mb-nick">' + pmgNick(me) + '</span><b>' + pmgFmtXp(me.week_xp) + '</b></li>' : '') + '</ol>' +
    (goal ? pmgGoalBar(goal, b.board.players) : '') + '</section>';
}

function pmgRecentBlock(G) {
  const list = G.recent.slice(0, 8);
  return '<section class="card recent"><div class="card-head"><h3>Последние очки</h3></div>' +
    (list.length ? '<ul class="xp-list">' + list.map((e) => '<li><span>' + pmgEsc(e.label) + '<small>' + pmgShortIso(e.day) + '</small></span><b>' + (e.xp ? '+' + e.xp : '0') + '</b></li>').join('') + '</ul>'
      : '<p class="muted">Очков пока нет. Они придут за оценки, домашку, задания и огонёк.</p>') + '</section>';
}

function pmgBreakdownBlock(G) {
  const rows = Object.entries(G.byKind).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const max = rows.length ? rows[0][1] : 1;
  return '<section class="card breakdown"><div class="card-head"><h3>Откуда очки</h3></div>' +
    (rows.length ? '<ul class="bd-list">' + rows.map(([k, v], i) => '<li style="--i:' + i + '"><span>' + (PMG_KIND_NAMES[k] || k) + '</span><span class="bd-bar"><i style="width:' + (v / max * 100).toFixed(1) + '%"></i></span><b>' + pmgFmtXp(v) + '</b></li>').join('') + '</ul>' : '<p class="muted">Пока пусто.</p>') +
    '<p class="muted small">Пятёрок за сезон: ' + G.stats.fives + ', лучший огонёк: ' + pmgDays(G.stats.bestStreak) + '</p></section>';
}

function pmgAchBlock() {
  const have = new Set(pmgMyAch());
  return '<section class="card ach-card"><div class="card-head"><h3>Достижения</h3><span class="muted">' + PMG_ACHIEVEMENTS.filter((a) => have.has(a.code)).length + ' из ' + PMG_ACHIEVEMENTS.length + '</span></div><div class="ach-grid">' +
    PMG_ACHIEVEMENTS.map((a) => {
      const got = have.has(a.code), hidden = a.secret && !got;
      return '<div class="ach' + (got ? ' got' : '') + '" data-tip="' + pmgEsc(hidden ? 'Секретное достижение' : a.desc) + '. ' + PMG_ACH_XP[a.rarity] + ' XP">' + pmgMedalSvg(a, 60, !got) +
        '<span>' + pmgEsc(hidden ? 'Секрет' : a.name) + '</span></div>';
    }).join('') + '</div><p class="muted small">Полученный значок можно надеть рядом с ником или поставить на витрину в профиле.</p></section>';
}

// Сезоны года: обложка и главная рамка каждого — на своём аватаре.
function pmgSeasonsBlock(G) {
  const today = pmgIso(new Date());
  return '<section class="card seasons"><div class="card-head"><h3>Сезоны года</h3></div><div class="season-row">' +
    PMG_SEASONS.filter((s) => !s.test).map((s) => {
      const A = pmgSeasonArt(s.theme), cur = s.id === G.season.id, past = s.ends < today;
      return '<div class="season-card' + (past ? ' past' : '') + '"><span class="sc-cv">' + pmgArt('cv-' + A.cover) + '</span>' + pmgAvatar(pmgMe(), 52, { look: { ...pmgLook(pmgProfile()), frame: A.legend } }) +
        '<b>' + pmgEsc(s.name) + '</b><small>' + (cur ? 'идёт до ' + pmgShortIso(s.ends) : past ? 'закончился ' + pmgShortIso(s.ends) : 'с ' + pmgShortIso(s.starts)) + '</small><small>Рамка 50-го уровня: «' + pmgItemName('frame', A.legend) + '»</small></div>';
    }).join('') + '</div></section>';
}

// ---------- Вкладка «Друзья» ----------
function pmgCurGroup() {
  const gs = pmg.groups || [];
  if (!gs.length) return null;
  if (!pmg.gid || !gs.some((g) => g.id === pmg.gid)) pmg.gid = gs[0].id;
  return pmg.gid;
}

// Игроки группы. Себя показываем сразу в новом виде, не дожидаясь сервера.
function pmgPlayersOf(data) {
  return ((data && data.board && data.board.players) || []).map((p) => p.me ? { ...p, equipped: pmgEquipped(), avatar: pmgProfile().avatar || p.avatar, photoUrl: pmgProfile().photoLocal || p.photoUrl } : p);
}

function pmgFriendsView() {
  const prof = pmgProfile();
  if (!prof.created) return pmgStartView();
  const gs = pmg.groups || [];
  if (pmg.joinFlow || !gs.length) return pmgJoinView();
  const gid = pmgCurGroup(), g = gs.find((x) => x.id === gid);
  const live = pmg.groupData && pmg.groupData.gid === gid ? pmg.groupData : null;
  const cached = pmg.boards && pmg.boards[gid];
  const data = live || cached;
  if (!live && !pmg.groupLoading) pmgLoadGroup(gid);
  let h = '<div class="friends">';
  h += '<div class="grp-bar">' + gs.map((x) => '<button class="grp-chip' + (x.id === gid ? ' on' : '') + '" data-act="grp" data-v="' + x.id + '">' + pmgEsc(x.name) + '<small>' + x.members + '</small></button>').join('') +
    (gs.length < 3 ? '<button class="grp-chip add" data-act="join-open" aria-label="Ещё группа">+</button>' : '') + '</div>';
  h += '<section class="grp-head card"><div><h2>' + pmgEsc(g.name) + '</h2><span class="muted">' + g.members + ' ' + pmgPlural(g.members, ['участник', 'участника', 'участников']) + ' · ' + ({ owner: 'ты создатель', helper: 'ты помощник', member: 'ты участник' })[g.role] + '</span></div>' +
    (g.code ? '<div class="code-box"><span class="muted">Код приглашения</span><button class="code" data-act="copy-code" data-v="' + g.code + '" data-tip="Скопировать">' + g.code + '</button></div>' : '') + '</section>';
  if (!data) return h + '<section class="card"><div class="loader"><span></span><span></span><span></span></div><p class="muted">Загружаю группу…</p></section></div>';
  if (pmg.groupError) h += '<p class="err">' + pmgEsc(pmg.groupError) + '</p>';
  const players = pmgPlayersOf(data);
  h += pmgArena(players, data);
  h += pmgPlayerCard(players);
  const fv = pmg.friendsView && pmg.friendsView !== 'me' ? pmg.friendsView : 'board';
  h += pmgSeg('fview', fv, [['board', 'Рейтинг'], ['feed', 'Лента'], ['members', 'Участники']], { tag: 'nav', cls: 'sub-tabs', after: '<button class="link" data-act="tab" data-tab="profile">Мой профиль</button>' });
  if (fv === 'board') h += pmgBoardBlock(players, data);
  if (fv === 'feed') h += pmgFeedBlock(data);
  if (fv === 'members') h += pmgMembersBlock(players, g);
  return h + '</div>';
}

function pmgStartView() {
  const first = pmg.data && pmg.data.student && pmg.data.student.name ? pmg.data.student.name.split(/\s+/)[0] : '';
  return '<section class="card onboard"><div class="ob-art">' + pmgAvatarSvg('planet-1', 72) + pmgAvatarSvg('planet-6', 56) + pmgAvatarSvg('planet-16', 64) + '</div>' +
    '<h2 class="ob-h">Gradely Pass</h2><p>Рейтинг недели, лента достижений и общая цель на всю группу. Друзья видят твой уровень, очки и карточку, <b>но не оценки</b>.</p>' +
    '<ul class="ob-points"><li>Никаких паролей: вход создаётся сам, анонимно.</li><li>На сервер уходят только очки — без предметов, оценок, домашки и ФИО.</li><li>Удалить все свои данные можно одной кнопкой.</li></ul>' +
    '<label class="field"><span>Твой ник в группе</span><input class="in" data-act="nick-in" maxlength="16" placeholder="от 3 до 16 символов" value="' + pmgEsc(pmg.nickDraft != null ? pmg.nickDraft : first) + '"></label>' +
    (pmg.obError ? '<p class="err">' + pmgEsc(pmg.obError) + '</p>' : '') +
    '<button class="btn primary big" data-act="start-season"' + (pmg.busy ? ' disabled' : '') + '>' + (pmg.busy ? 'Создаю профиль…' : 'Начать сезон') + '</button>' +
    (PMG_IS_WEB ? '' : '<button class="link ob-have" data-act="tab" data-tab="devices">Уже есть профиль на другом устройстве? Введи код</button>') + '</section>';
}

function pmgJoinView() {
  const j = pmg.join || (pmg.join = { step: 'choose' });
  const back = (pmg.groups || []).length ? '<button class="link" data-act="join-cancel">← К своей группе</button>' : '';
  if (j.step === 'choose') {
    return '<div class="friends">' + back + '<div class="two"><section class="card join-card"><h3>Вступить по коду</h3><p class="muted">Код выглядит так: KOT-482. Его даёт создатель группы.</p>' +
      '<input class="in code-in" data-act="code-in" maxlength="7" placeholder="ABC-123" value="' + pmgEsc(j.code || '') + '">' +
      '<button class="btn primary" data-act="peek"' + (pmg.busy ? ' disabled' : '') + '>Найти группу</button></section>' +
      '<section class="card join-card"><h3>Создать группу</h3><p class="muted">Получишь код и разошлёшь его друзьям. До 30 человек.</p>' +
      '<input class="in" data-act="gname-in" maxlength="40" placeholder="Например, Космонавты 8Б" value="' + pmgEsc(j.name || '') + '">' +
      '<button class="btn" data-act="create-group"' + (pmg.busy ? ' disabled' : '') + '>Создать</button></section></div>' +
      (j.error ? '<p class="err">' + pmgEsc(j.error) + '</p>' : '') + '</div>';
  }
  // Шаг: группа найдена → лицо и галочки
  const pk = j.peek, prof = pmgProfile(), priv = j.privacy || (j.privacy = pmgPrivacyOf(prof));
  return '<div class="friends">' + '<button class="link" data-act="join-back">← Другой код</button>' +
    '<section class="card join-found"><div class="jf-head"><span class="jf-ic">' + pmgAvatarSvg('planet-9', 48) + '</span><div><h3>' + pmgEsc(pk.name) + '</h3>' +
    '<span class="muted">создатель ' + pmgEsc(pk.owner_nick || '—') + ' · ' + pk.members + ' ' + pmgPlural(pk.members, ['участник', 'участника', 'участников']) + '</span></div></div></section>' +
    '<section class="card"><h3>Что увидят друзья</h3><div class="priv-list">' + pmgPrivacyRows(priv, 'jpriv') + '</div>' +
    '<p class="muted small">Отдельные оценки, пропуски, замечания и домашку не видит никто и никогда. Это и свою карточку можно поменять потом во вкладке «Профиль».</p></section>' +
    (j.error ? '<p class="err">' + pmgEsc(j.error) + '</p>' : '') +
    '<button class="btn primary big" data-act="join"' + (pmg.busy ? ' disabled' : '') + '>' + (pmg.busy ? 'Вступаю…' : 'Вступить') + '</button></div>';
}

function pmgPrivacyRows(priv, act) {
  return PMG_PRIVACY.map(([k, l, note, fixed]) => '<label class="priv' + (fixed ? ' fixed' : '') + '"><input type="checkbox" data-act="' + act + '" data-k="' + k + '"' + (fixed || priv[k] ? ' checked' : '') + (fixed ? ' disabled' : '') + '><span class="sw"></span><span class="pv-t">' + l + (note ? '<small>' + note + '</small>' : '') + '</span></label>').join('');
}

// ---------- Пьедестал группы: тройка лучших недели на ступеньках 2-1-3 ----------
// Места при равных очках одинаковые: 10, 10, 7 → 1, 1, 3. В понедельник у всех 0 — все на первой ступеньке.
function pmgRanks(values) {
  return values.map((v) => 1 + values.filter((x) => x > v).length);
}

// rows: [{ p, v, label, sleep }] — по убыванию. Рисуем пьедестал: 2-е место слева, 1-е в центре, 3-е справа.
// При равных очках игроки стоят рядом на одной ступеньке. Нажатие на аватар открывает карточку игрока.
function pmgStairs(rows, o) {
  o = o || {};
  const awake = rows.filter((r) => !r.sleep);
  const ranks = pmgRanks(awake.map((r) => r.v || 0));
  const top = awake.map((r, i) => ({ r, rank: ranks[i] })).filter((x) => x.rank <= 3 && x.r.v > 0);
  const who = (x) => {
    const p = x.r.p;
    return '<button class="pod-who' + (p.me ? ' me' : '') + (o.sel === p.id ? ' sel' : '') + '" data-act="' + (o.act || 'pl') + '" data-v="' + pmgEsc(p.id) + '" aria-label="' + pmgEsc(p.nick) + ', ' + x.rank + '-е место, ' + pmgEsc(x.r.label || '') + '">' +
      pmgAvatar(p, x.rank === 1 ? 64 : 52) + '<b>' + pmgNick(p) + '</b><small>' + pmgEsc(x.r.label || '') + '</small></button>';
  };
  if (!top.length) {
    // Неделя только началась (у всех 0) — просто показываем, кто в группе
    return '<div class="podium empty"><p class="muted">Неделя только началась — у всех пока 0 XP. Первые очки поднимут на пьедестал.</p><div class="pod-row">' +
      awake.slice(0, 8).map((r) => '<button class="pod-mini" data-act="' + (o.act || 'pl') + '" data-v="' + pmgEsc(r.p.id) + '" aria-label="' + pmgEsc(r.p.nick) + '">' + pmgAvatar(r.p, 36) + '</button>').join('') + '</div></div>';
  }
  const col = (rank, h) => {
    const list = top.filter((x) => x.rank === rank).slice(0, 3);
    if (!list.length) return '<div class="pod-col none"></div>';
    return '<div class="pod-col r' + rank + '"><div class="pod-people">' + list.map(who).join('') + '</div>' +
      '<div class="pod-step" style="--h:' + h + 'px"><b>' + rank + '</b></div></div>';
  };
  return '<div class="podium' + (o.animate ? ' hop' : '') + '">' + col(2, 64) + col(1, 92) + col(3, 44) + '</div>';
}

// Группа в расширении: пьедестал по XP недели (после сезона — по XP за сезон)
function pmgArena(players, data) {
  const over = pmgGV() && pmgGV().season.phase === 'over';
  const key = over ? 'xp' : 'week_xp';
  const now = Date.now();
  const prev = pmg.boards && pmg.boards[data.gid] && pmg.boards[data.gid].prevWeek;
  const awake = players.filter((p) => now - new Date(p.last_seen).getTime() < 14 * 864e5 || p.me);
  const rows = awake.slice().sort((a, b) => (b[key] || 0) - (a[key] || 0)).map((p) => ({ p, v: p[key] || 0, label: pmgFmtXp(p[key] || 0) + ' XP',
    gain: prev && prev[p.id] != null && p.week_xp > prev[p.id] ? p.week_xp - prev[p.id] : 0 }));
  players.filter((p) => !awake.includes(p)).forEach((p) => rows.push({ p, v: 0, label: 'спит', sleep: true }));
  const animate = pmg.stairsSeen !== data.gid;
  pmg.stairsSeen = data.gid;
  return '<section class="arena-wrap card stairs-card"><div class="card-head"><h3>' + (over ? 'Итоги сезона' : 'Лучшие на этой неделе') + '</h3></div>' +
    pmgStairs(rows, { sel: pmg.arenaSel, key: 'g:' + data.gid, animate }) +
    '<p class="muted small arena-note">' + (over ? 'Места по XP за весь сезон.' : 'Считаем XP с понедельника. Нажми на друга, чтобы открыть его карточку.') + '</p></section>';
}

function pmgPlayerCard(players) {
  const p = players.find((x) => x.id === pmg.arenaSel);
  if (!p) return '';
  const top = players.slice().sort((a, b) => (b.week_xp || 0) - (a.week_xp || 0))[0];
  const study = p.avg != null || p.finals ? '<div class="pc-stats">' + (p.avg != null ? '<span>средний балл <b>' + pmgFmtAvg(p.avg) + '</b></span>' : '') + (p.finals ? '<span>прогноз: ' + [5, 4, 3].map((k) => '<span class="mark ' + pmgMarkClass(k) + '">' + k + '</span>×' + (+p.finals[k] || 0)).join(' ') + '</span>' : '') + '</div>' : '';
  return '<div class="player-card" data-k="pl-' + pmgEsc(p.id) + '">' + pmgIdCard(p, {
    have: p.me ? pmgMyAch() : p.achievements || [], lead: top === p && (p.week_xp || 0) > 0, close: 'pl',
    stats: [[p.level + (p.stars ? ' ★' + p.stars : ''), 'уровень'], [pmgFmtXp(p.week_xp), 'XP за неделю'], [p.streak || 0, 'огонёк', pmgFlameSvg(p.streak, 18, { p })]],
    foot: study + (p.me ? '<button class="btn small" data-act="tab" data-tab="profile">Изменить карточку</button>' : p.cheer ? '<button class="btn small" data-act="cheer" data-v="' + pmgEsc(p.id) + '">Подбодрить</button>' : '')
  }) + '</div>';
}

function pmgBoardBlock(players, data) {
  const mode = pmg.boardMode || 'week';
  const key = mode === 'week' ? 'week_xp' : 'xp';
  const list = players.slice().sort((a, b) => (b[key] || 0) - (a[key] || 0));
  const rk = pmgRanks(list.map((p) => p[key] || 0));
  const goal = data.goal && data.goal.ok ? data.goal : null;
  return '<section class="card board"><div class="card-head"><h3>Рейтинг</h3>' + pmgSeg('bmode', mode, [['week', 'Неделя'], ['season', 'Сезон']], { cls: 'mini' }) + '</div>' +
    '<ol class="board-list">' + list.map((p, i) => {
      const r = rk[i], title = pmgItemName('title', pmgLook(p).title);
      return '<li class="' + (p.me ? 'me' : '') + (pmg.arenaSel === p.id ? ' on' : '') + '" style="--i:' + i + '" data-act="pl" data-v="' + pmgEsc(p.id) + '" role="button" tabindex="0"><span class="bl-pos' + (r <= 3 && (p[key] || 0) > 0 ? ' top' + r : '') + '">' + r + '</span>' + pmgAvatar(p, 36) +
        '<span class="bl-name"><b>' + pmgNick(p) + '</b><small><span>' + (pmgLook(p).title !== 'none' ? pmgEsc(title) + ', ' : '') + 'уровень ' + p.level + '</span>' + (p.streak ? '<span class="bl-fl">' + pmgFlameSvg(p.streak, 14, { p }) + p.streak + '</span>' : '') + '</small></span>' +
        '<b class="bl-xp">' + pmgFmtXp(p[key]) + '</b></li>';
    }).join('') + '</ol>' + (mode === 'week' ? '<p class="muted small">Неделя обнуляется в понедельник в 00:00. Трое лучших недели получают кубок.</p>' : '') +
    (goal ? pmgGoalBar(goal, players) : '') + '</section>';
}

function pmgGoalBar(goal, players) {
  const total = Math.max(1, goal.target), prog = goal.progress || 0;
  const by = goal.by_member || {};
  const segs = players.filter((p) => by[p.id]).map((p, i) => '<i style="width:' + Math.min(100, by[p.id] / total * 100).toFixed(2) + '%;--h:' + (230 + i * 37) % 360 + '" data-tip="' + pmgEsc(p.nick) + ': ' + pmgFmtXp(by[p.id]) + ' XP"></i>').join('');
  const done = prog >= total;
  return '<div class="goal' + (done ? ' done' : '') + '"><div class="goal-head"><b>Общая цель недели</b><span>' + pmgFmtXp(prog) + ' / ' + pmgFmtXp(total) + ' XP</span></div><div class="goal-bar">' + segs + '</div>' +
    '<p class="muted small">' + (done ? 'Цель выполнена! Каждый, кто набрал от 500 XP за неделю, получит 300 XP.' : 'Наберите вместе — каждому, кто сам набрал от 500 XP, достанется по 300 XP.') + '</p></div>';
}

function pmgFeedText(f) {
  const n = '<b>' + pmgEsc(f.nick) + '</b>', p = f.payload || {};
  if (f.kind === 'joined') return n + ' теперь в группе';
  if (f.kind === 'level') return n + ' · уровень ' + p.level;
  if (f.kind === 'stars') return n + ' · ' + p.stars + ' ★ после 50-го уровня';
  if (f.kind === 'streak') return n + ' · огонёк ' + p.days + ' ' + pmgPlural(p.days, ['день', 'дня', 'дней']) + ' подряд';
  if (f.kind === 'achievement') { const a = PMG_ACHIEVEMENTS.find((x) => x.code === p.code); return n + ' · достижение «' + pmgEsc(a ? a.name : p.code) + '»'; }
  return n + ' · ' + pmgEsc(f.kind);
}

function pmgFeedBlock(data) {
  const feed = data.feed || [];
  const unlocked = Object.keys(PMG_REACTIONS).filter((k) => pmgBagNow().reactions.has(k));
  return '<section class="card feed"><div class="card-head"><h3>Лента</h3><span class="muted">только события игры, оценок здесь нет</span></div>' +
    (feed.length ? '<ul class="feed-list">' + feed.map((f, i) => {
      const a = f.kind === 'achievement' ? PMG_ACHIEVEMENTS.find((x) => x.code === (f.payload || {}).code) : null;
      const ic = a ? pmgMedalSvg(a, 32) : f.kind === 'streak' ? pmgFlameSvg((f.payload || {}).days || 7, 28) : f.kind === 'level' ? pmgE3d('party', 30) : pmgAvatarSvg('planet-' + (1 + (pmgHash(f.nick) % 24)), 30);
      const rx = f.reactions || {};
      return '<li style="--i:' + i + '"><span class="fd-ic">' + ic + '</span><div class="fd-main"><span>' + pmgFeedText(f) + '</span><small class="muted">' + pmgAgo(f.created_at) + '</small>' +
        '<div class="reacts">' + unlocked.map((k) => '<button class="react' + (f.my_reaction === k ? ' on' : '') + '" data-act="react" data-feed="' + f.id + '" data-v="' + (f.my_reaction === k ? '' : k) + '" data-tip="' + PMG_REACTIONS[k] + '">' + pmgReactionIcon(k, 16) + (rx[k] ? '<span>' + rx[k] + '</span>' : '') + '</button>').join('') + '</div></div></li>';
    }).join('') + '</ul>' : '<p class="muted">Здесь появятся уровни, достижения и огоньки друзей.</p>') + '</section>';
}

function pmgMembersBlock(players, g) {
  const list = players.slice().sort((a, b) => new Date(a.joined_at) - new Date(b.joined_at));
  const owner = g.role === 'owner', helper = g.role === 'helper';
  const now = Date.now();
  let h = '<section class="card members"><div class="card-head"><h3>Участники</h3><span class="muted">в порядке вступления</span></div><ul class="mem-list">';
  list.forEach((p) => {
    const sleep = now - new Date(p.last_seen).getTime() > 14 * 864e5;
    const role = { owner: 'создатель', helper: 'помощник', member: 'участник' }[p.role];
    h += '<li class="' + (sleep ? 'sleep' : '') + (p.me ? ' me' : '') + (pmg.arenaSel === p.id ? ' on' : '') + '"><button class="mem-who" data-act="pl" data-v="' + pmgEsc(p.id) + '" aria-label="Открыть карточку: ' + pmgEsc(p.nick) + '">' + pmgAvatar(p, 36) + '<span class="mem-name"><b>' + pmgNick(p) + '</b><small>' + role + ' · в группе с ' + new Date(p.joined_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + '</small></span></button>' +
      '<span class="mem-lv">ур. ' + p.level + (p.stars ? ' ★' + p.stars : '') + '</span><span class="mem-fl">' + pmgFlameSvg(p.streak, 14, { p }) + p.streak + '</span><span class="mem-seen">' + (sleep ? 'спит' : pmgAgo(p.last_seen)) + '</span>';
    if ((owner || helper) && !p.me && p.role !== 'owner') {
      const acts = [];
      if (owner) acts.push(p.role === 'helper' ? ['member', 'Снять помощника'] : ['helper', 'Сделать помощником']);
      acts.push(['hide_photo', 'Скрыть фото']);
      if (owner) acts.push(['reset_season', 'Обнулить сезон'], ['owner', 'Передать роль создателя'], ['kick', 'Убрать из группы']);
      h += '<details class="mem-menu"><summary aria-label="Действия">⋯</summary><div>' + acts.map(([a, l]) => {
        const key = a + ':' + p.id, armed = pmg.confirm === key;
        return '<button class="' + (armed ? 'danger' : '') + '" data-act="admin" data-v="' + a + '" data-target="' + p.id + '">' + (armed ? 'Точно? Нажми ещё раз' : l) + '</button>';
      }).join('') + '</div></details>';
    }
    h += '</li>';
  });
  h += '</ul>';
  if (owner) {
    h += '<div class="owner-tools"><button class="btn small" data-act="admin" data-v="regen_code">Новый код</button>' +
      '<button class="btn small" data-act="admin" data-v="' + (g.join_open ? 'close' : 'open') + '">' + (g.join_open ? 'Закрыть вступление' : 'Открыть вступление') + '</button>' +
      '<button class="btn small" data-act="rename-open">Переименовать</button>' +
      '<button class="btn small' + (pmg.confirm === 'delete:' + g.id ? ' danger' : '') + '" data-act="admin" data-v="delete">' + (pmg.confirm === 'delete:' + g.id ? 'Удалить группу? Нажми ещё раз' : 'Удалить группу') + '</button></div>' +
      (pmg.renaming ? '<div class="rename"><input class="in" data-act="rename-in" maxlength="40" value="' + pmgEsc(g.name) + '"><button class="btn small primary" data-act="rename-save">Сохранить</button></div>' : '');
  }
  if (helper) h += '<div class="owner-tools"><button class="btn small" data-act="admin" data-v="regen_code">Новый код</button></div>';
  h += '<div class="owner-tools"><button class="btn small' + (pmg.confirm === 'leave:' + g.id ? ' danger' : '') + '" data-act="leave">' + (pmg.confirm === 'leave:' + g.id ? 'Выйти? Нажми ещё раз' : 'Выйти из группы') + '</button></div>';
  return h + '</section>';
}

// ---------- Загрузка группы ----------
async function pmgLoadGroup(gid) {
  pmg.groupLoading = true;
  const r = await pmgGameMsg('group', { gid });
  pmg.groupLoading = false;
  if (r && r.ok) { pmg.groupData = r.data; pmg.groupError = null; }
  else pmg.groupError = pmgErrText((r && r.error) || 'network');
  if (pmg.tab === 'friends' || pmg.tab === 'pass') pmgRender(true, true);
}

let pmgPollTimer = null;
function pmgPassPoll() {
  clearInterval(pmgPollTimer);
  pmgPollTimer = setInterval(() => {
    if (!(pmg.open || pmg.mode === 'page') || document.hidden) return;
    if (pmg.tab === 'friends' && pmgCurGroup() && !pmg.groupLoading && !pmg.crop) pmgLoadGroup(pmgCurGroup());
  }, 60000);
}

// ---------- Действия ----------
// Надеть предмет. Пустой id — снять. Экран меняем сразу, сервер догонит.
async function pmgEquip(kind, id) {
  const eq = { ...pmgEquipped() };
  if (id && id !== PMG_LOOK_DEFAULT[kind]) eq[kind] = id; else delete eq[kind];
  pmg.tryOn = null;
  const saved = pmgSetProfile({ equipped: eq }, { equipped: eq });
  pmgApplyTheme(); pmgRender(true, true);
  await saved;
}

async function pmgSetProfile(p, local) {
  pmg.profile = { ...pmgProfile(), ...local };
  // Пока экран был открыт, фон мог записать новые кристаллы — не затираем их
  const now = (await pmgStorageGet('pmg_profile')).pmg_profile;
  pmg.profile = { ...pmgProfile(), ...pmgLedgerOf(pmgJoinProfile(now, pmgProfile())) };
  await pmgStorageSet({ pmg_profile: pmg.profile });
  if (pmgProfile().created && p) {
    const r = await pmgGameMsg('profile', { p, local: {} });
    if (!r.ok) pmg.groupError = pmgErrText(r.error);
  }
}

async function pmgPassAct(act, t) {
  const v = t.dataset.v;
  switch (act) {
    case 'pass-node': pmg.passNode = +v; pmgRender(true, true); return true;
    case 'qtab': pmg.questTab = v; pmgRender(true, true); return true;
    case 'reroll': { t.disabled = true; const r = await pmgGameMsg('reroll', { group: v }); if (!r.ok) t.disabled = false; return true; }
    case 'track-go': { const x = pmgQ('.track-scroll'); if (x) x.scrollBy({ left: +v * x.clientWidth * .8, behavior: pmgReduced() ? 'auto' : 'smooth' }); return true; }
    case 'fx-demo': pmgFxAt(t, v, 1.3); return true;
    case 'equip': {
      if (t.closest('.lvl-up')) { t.textContent = 'Надето'; t.disabled = true; }
      await pmgEquip(t.dataset.kind, v); return true;
    }
    case 'start-season': {
      const inp = pmgQ('[data-act="nick-in"]'), nick = (inp ? inp.value : '').trim();
      if (nick.length < 3) { pmg.obError = 'Ник — от 3 до 16 символов.'; pmgRender(true, true); return true; }
      pmg.busy = true; pmg.obError = null; pmg.nickDraft = nick; pmgRender(true, true);
      const r = await pmgGameMsg('start', { nick });
      pmg.busy = false;
      if (!r.ok) pmg.obError = pmgErrText(r.error);
      else { pmg.profile = { ...pmgProfile(), nick, created: true }; pmg.join = { step: 'choose' }; }
      pmgRender(true, true); return true;
    }
    case 'join-open': pmg.joinFlow = true; pmg.join = { step: 'choose' }; pmgRender(true, true); return true;
    case 'join-cancel': pmg.joinFlow = false; pmgRender(true, true); return true;
    case 'join-back': pmg.join = { step: 'choose', code: pmg.join.code }; pmgRender(true, true); return true;
    case 'peek': {
      const code = ((pmgQ('[data-act="code-in"]') || {}).value || '').trim().toUpperCase();
      pmg.join.code = code;
      if (!/^[A-Z]{3}-?\d{3}$/.test(code)) { pmg.join.error = 'Код — три буквы и три цифры, например KOT-482.'; pmgRender(true, true); return true; }
      const norm = code.includes('-') ? code : code.slice(0, 3) + '-' + code.slice(3);
      pmg.busy = true; pmgRender(true, true);
      const r = await pmgGameMsg('peek', { code: norm });
      pmg.busy = false;
      if (r && r.ok) { pmg.join = { step: 'found', code: norm, peek: r }; if (!r.open) pmg.join.error = pmgErrText('closed'); }
      else pmg.join.error = pmgErrText((r && r.error) || 'network');
      pmgRender(true, true); return true;
    }
    case 'create-group': {
      const name = ((pmgQ('[data-act="gname-in"]') || {}).value || '').trim();
      pmg.join.name = name;
      if (name.length < 2) { pmg.join.error = 'Название — от 2 до 40 символов.'; pmgRender(true, true); return true; }
      pmg.busy = true; pmgRender(true, true);
      const r = await pmgGameMsg('create-group', { name });
      pmg.busy = false;
      if (r && r.ok) { pmg.joinFlow = false; pmg.join = null; pmg.gid = r.group.id; pmg.groupData = null; pmg.arrive = true; setTimeout(() => { pmg.arrive = false; }, 2000); }
      else pmg.join.error = pmgErrText((r && r.error) || 'network');
      pmgRender(true, true); return true;
    }
    case 'join': {
      pmg.busy = true; pmgRender(true, true);
      const r = await pmgGameMsg('join', { code: pmg.join.code, privacy: pmg.join.privacy });
      pmg.busy = false;
      if (r && r.ok) {
        pmg.profile = { ...pmgProfile(), privacy: { ...pmgProfile().privacy, ...pmg.join.privacy } };
        await pmgStorageSet({ pmg_profile: pmg.profile });
        pmg.joinFlow = false; pmg.gid = r.group.id; pmg.join = null; pmg.groupData = null; pmg.arrive = true;
        setTimeout(() => { pmg.arrive = false; }, 2000);
      } else pmg.join.error = pmgErrText((r && r.error) || 'network');
      pmgRender(true, true); return true;
    }
    case 'grp': pmg.gid = v; pmg.groupData = null; pmg.arenaSel = null; pmgRender(true, true); return true;
    case 'fview': pmg.friendsView = v; pmgRender(true, true); return true;
    case 'bmode': pmg.boardMode = v; pmgRender(true, true); return true;
    case 'pl': {
      pmg.arenaSel = v && v !== pmg.arenaSel ? v : null;
      pmgRender(true, true);
      // Выбрали в списке (не на пьедестале) — показать карточку игрока, она выше списка
      if (pmg.arenaSel && !t.classList.contains('st-col')) { const c = pmgQ('.player-card'); if (c) c.scrollIntoView({ block: 'nearest', behavior: pmgReduced() ? 'auto' : 'smooth' }); }
      return true;
    }
    case 'copy-code': {
      try { await navigator.clipboard.writeText(v); t.dataset.tip = 'Скопировано'; t.classList.add('copied'); setTimeout(() => t.classList.remove('copied'), 1200); } catch (_) { /* нет доступа к буферу */ }
      return true;
    }
    case 'cheer': {
      t.disabled = true;
      const r = await pmgGameMsg('cheer', { to: v });
      t.textContent = r && r.ok ? 'Отправлено' : pmgErrText((r && r.error) || 'network');
      return true;
    }
    case 'react': {
      const r = await pmgGameMsg('react', { feed: +t.dataset.feed, reaction: v });
      if (r && r.ok) pmgLoadGroup(pmgCurGroup());
      return true;
    }
    case 'admin': {
      const gid = pmgCurGroup(), target = t.dataset.target || null;
      const key = target ? v + ':' + target : v + ':' + gid;
      const needConfirm = ['kick', 'reset_season', 'owner', 'delete'].includes(v);
      if (needConfirm && pmg.confirm !== key) { pmg.confirm = key; pmgRender(true, true); return true; }
      pmg.confirm = null;
      const r = await pmgGameMsg('admin', { gid, action: v, target });
      if (!r || !r.ok) pmg.groupError = pmgErrText((r && r.error) || 'network'); else pmg.groupError = null;
      if (v === 'delete') { pmg.gid = null; pmg.groupData = null; }
      else pmgLoadGroup(gid);
      pmgRender(true, true); return true;
    }
    case 'rename-open': pmg.renaming = !pmg.renaming; pmgRender(true, true); return true;
    case 'rename-save': {
      const name = ((pmgQ('[data-act="rename-in"]') || {}).value || '').trim();
      pmg.renaming = false;
      await pmgGameMsg('admin', { gid: pmgCurGroup(), action: 'rename', value: name });
      pmgRender(true, true); return true;
    }
    case 'leave': {
      const gid = pmgCurGroup(), key = 'leave:' + gid;
      if (pmg.confirm !== key) { pmg.confirm = key; pmgRender(true, true); return true; }
      pmg.confirm = null;
      const r = await pmgGameMsg('leave', { gid });
      if (!r || !r.ok) pmg.groupError = pmgErrText((r && r.error) || 'network'); else { pmg.gid = null; pmg.groupData = null; }
      pmgRender(true, true); return true;
    }
    case 'delete-me': {
      if (pmg.confirm !== 'delete-me') { pmg.confirm = 'delete-me'; pmgRender(true, true); return true; }
      pmg.confirm = null;
      const r = await pmgGameMsg('delete-me');
      if (r && r.ok) { pmg.profile = { ...pmgProfile(), created: false, photoLocal: null }; await pmgStorageSet({ pmg_profile: pmg.profile }); pmg.groups = []; pmg.groupData = null; }
      else pmg.groupError = pmgErrText((r && r.error) || 'network');
      pmgRender(true, true); return true;
    }
    case 'nick-save': {
      const nick = ((pmgQ('[data-act="nick-edit"]') || {}).value || '').trim();
      if (nick.length < 3) { pmgToast('Ник — от 3 до 16 символов'); return true; }
      pmg.nickEdit = false;
      await pmgSetProfile({ nick }, { nick }); pmgRender(true, true);
      if (pmgCurGroup()) pmgLoadGroup(pmgCurGroup());
      return true;
    }
    case 'avatar': {
      const saved = pmgSetProfile({ avatar: v }, { avatar: v });
      pmgRender(true, true); await saved; return true;
    }
    case 'photo-delete': {
      pmg.profile = { ...pmgProfile(), photoLocal: null }; await pmgStorageSet({ pmg_profile: pmg.profile });
      if (pmgProfile().created) await pmgGameMsg('photo-delete');
      pmgRender(true, true); return true;
    }
    case 'crop-save': return pmgCropSave(), true;
    case 'crop-cancel': pmg.crop = null; pmgRender(true, true); return true;
    case 'gain-close': pmgGainsClose(); return true;
    case 'streak-close': pmgStreakClose(); return true;
    case 'lvl-close': pmgLevelClose(); return true;
  }
  return false;
}

async function pmgPassChange(e) {
  const t = e.target, act = t.dataset.act;
  if (act === 'jpriv') { pmg.join.privacy[t.dataset.k] = t.checked; return true; }
  if (act === 'priv') {
    const priv = { ...pmgPrivacyOf(pmgProfile()), [t.dataset.k]: t.checked };
    await pmgSetProfile({ privacy: priv }, { privacy: priv });
    return true;
  }
  if (act === 'photo-file' && t.files && t.files[0]) {
    const f = t.files[0];
    if (!/^image\//.test(f.type)) return true;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { pmg.crop = { img, url, x: 0, y: 0, z: 1 }; pmgRender(true, true); };
    img.src = url;
    return true;
  }
  if (act === 'crop-zoom') { if (pmg.crop) { pmg.crop.z = +t.value; pmgCropApply(); } return true; }
  return false;
}

function pmgPassInput(e) {
  const t = e.target;
  if (t.dataset.act === 'crop-zoom' && pmg.crop) { pmg.crop.z = +t.value; pmgCropApply(); }
  if (t.dataset.act === 'dev-code') { let x = t.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); if (x.length > 4) x = x.slice(0, 4) + '-' + x.slice(4); t.value = x; pmg.joinCode = x; }
  if (t.dataset.act === 'code-in') { const p = t.selectionStart; t.value = t.value.toUpperCase(); t.setSelectionRange(p, p); }
}

// ---------- Обрезка фото ----------
function pmgCropModal() {
  if (!pmg.crop) return '';
  return '<div class="crop-modal" role="dialog" aria-label="Фото профиля"><div class="crop-box card"><h3>Подвинь и приблизь</h3>' +
    '<div class="crop-stage"><img class="crop-img" data-keep="style" src="' + pmg.crop.url + '" alt="" draggable="false"><span class="crop-mask"></span></div>' +
    '<input type="range" min="1" max="3" step="0.01" value="' + pmg.crop.z + '" data-act="crop-zoom" aria-label="Приближение">' +
    '<div class="row-btns"><button class="btn" data-act="crop-cancel">Отмена</button><button class="btn primary" data-act="crop-save"' + (pmg.busy ? ' disabled' : '') + '>' + (pmg.busy ? 'Сохраняю…' : 'Сохранить') + '</button></div>' +
    (pmg.cropError ? '<p class="err">' + pmgEsc(pmg.cropError) + '</p>' : '') + '</div></div>';
}

function pmgCropGeom() {
  const c = pmg.crop, S = 240;
  const base = S / Math.min(c.img.naturalWidth, c.img.naturalHeight);
  const sc = base * c.z;
  const w = c.img.naturalWidth * sc, h = c.img.naturalHeight * sc;
  const maxX = (w - S) / 2, maxY = (h - S) / 2;
  c.x = Math.max(-maxX, Math.min(maxX, c.x)); c.y = Math.max(-maxY, Math.min(maxY, c.y));
  return { S, sc, w, h };
}

function pmgCropApply() {
  const el = pmgQ('.crop-img');
  if (!el || !pmg.crop) return;
  const g = pmgCropGeom();
  el.style.width = g.w + 'px'; el.style.height = g.h + 'px';
  el.style.transform = 'translate(calc(-50% + ' + pmg.crop.x + 'px), calc(-50% + ' + pmg.crop.y + 'px))';
}

function pmgCropBind() {
  const stage = pmgQ('.crop-stage');
  if (!stage || stage.dataset.bound) return;
  stage.dataset.bound = 1;
  pmgCropApply();
  let drag = null;
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: pmg.crop.x, oy: pmg.crop.y }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!drag) return; pmg.crop.x = drag.ox + e.clientX - drag.x; pmg.crop.y = drag.oy + e.clientY - drag.y; pmgCropApply(); });
  stage.addEventListener('pointerup', () => { drag = null; });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); pmg.crop.z = Math.max(1, Math.min(3, pmg.crop.z - e.deltaY * 0.002)); const r = pmgQ('[data-act="crop-zoom"]'); if (r) r.value = pmg.crop.z; pmgCropApply(); }, { passive: false });
}

async function pmgCropSave() {
  const c = pmg.crop; if (!c) return;
  const g = pmgCropGeom(), OUT = 512, k = OUT / g.S;
  const cv = document.createElement('canvas'); cv.width = OUT; cv.height = OUT;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, OUT, OUT);
  // Центр картинки смещён на (x, y) относительно центра круга
  ctx.drawImage(c.img, (OUT - g.w * k) / 2 + c.x * k, (OUT - g.h * k) / 2 + c.y * k, g.w * k, g.h * k);
  let q = 0.85, data = cv.toDataURL('image/jpeg', q);
  while (data.length > 190000 && q > 0.4) { q -= 0.1; data = cv.toDataURL('image/jpeg', q); }
  // Маленькая копия для своего экрана
  const sm = document.createElement('canvas'); sm.width = 160; sm.height = 160; sm.getContext('2d').drawImage(cv, 0, 0, 160, 160);
  const local = sm.toDataURL('image/jpeg', 0.85);
  pmg.busy = true; pmg.cropError = null; pmgRender(true, true);
  let ok = true;
  if (pmgProfile().created) {
    const r = await pmgGameMsg('photo', { dataUrl: data });
    ok = r && r.ok;
    if (!ok) pmg.cropError = pmgErrText((r && r.error) || 'network');
  }
  pmg.busy = false;
  if (ok) {
    URL.revokeObjectURL(c.url); pmg.crop = null;
    pmg.profile = { ...pmgProfile(), photoLocal: local };
    await pmgStorageSet({ pmg_profile: pmg.profile });
    if (pmgCurGroup()) pmgLoadGroup(pmgCurGroup());
  }
  pmgRender(true, true);
}

// ---------- Анимации игры ----------
function pmgPassAfterRender() {
  if (pmg.crop) pmgCropBind();
  const track = pmgQ('.track-scroll');
  if (track && !track.dataset.placed) {
    track.dataset.placed = 1;
    // Сам ещё не выбирал — показываем, где стоишь и что впереди; выбрал — ставим выбранное посередине
    const sel = pmg.passNode && track.querySelector('.tk-c.sel'), cur = track.querySelector('.tk-c.cur');
    if (sel) track.scrollLeft = sel.offsetLeft - track.clientWidth / 2 + sel.offsetWidth / 2;
    else if (cur) track.scrollLeft = cur.offsetLeft - Math.min(210, track.clientWidth * .24);
  }
  pmgPlayGains();
}

// ---------- Огонёк дня: сцена «как в Duolingo» при первом заходе за день ----------
const PMG_STREAK_WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
function pmgStreakCaption(k) {
  const n = k.days;
  const mile = { 1: 'Огонёк зажёгся. Загляни завтра — он подрастёт.', 3: 'Три дня подряд — огонёк разгорается.', 7: 'Целая неделя! От огонька полетели искры.',
    14: 'Две недели без перерыва. Это уже привычка.', 21: 'Три недели! Огонёк разгорелся в полную силу.', 30: 'Месяц подряд. Мало кто так может.', 50: 'Полсотни дней. Легенда класса.', 100: 'Сто дней подряд. Без слов.' };
  if (mile[n]) return mile[n];
  if (n % 10 === 0) return n + ' дней — круглое число. Так держать.';
  if (k.restLeft) return 'Пропустишь один день на неделе — сработает передышка.';
  if (k.freezes) return 'Если пропустишь день, огонёк спасёт заморозка (' + k.freezes + ').';
  return 'Передышку на этой неделе уже потратил — заходи завтра обязательно.';
}
function pmgStreakDot(st, i) {
  const ic = st === 'on' || st === 'today' ? pmgFlameSvg(7, 20) : st === 'frozen' ? '<svg viewBox="0 0 20 20" width="16" height="16"><path d="M10 2v16M3 6l14 8M3 14l14-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' :
    st === 'rest' ? '<b>z</b>' : st === 'miss' ? '<svg viewBox="0 0 20 20" width="12" height="12"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' : '';
  return '<li class="sk-d ' + st + '" style="--i:' + i + '"><span class="sk-dot">' + ic + '</span><small>' + PMG_STREAK_WEEK[i] + '</small></li>';
}
function pmgStreakScene(k, done) {
  const panel = pmgQ('.panel'); if (!panel) return done();
  const n = k.days, from = Math.max(0, n - 1), calm = pmgReduced();
  const week = (k.week || []).map((d) => ({ ...d }));
  const todayIdx = week.findIndex((d) => d.iso === pmgIso(new Date()));
  const el = document.createElement('div');
  el.className = 'streak-scene' + (calm ? ' calm' : '') + (n >= 7 ? ' hot' : '');
  const sparks = Array.from({ length: 14 }, (_, i) => '<i style="--a:' + (i * 360 / 14) + 'deg;--d:' + (60 + (i % 3) * 18) + 'px;--c:' + ['#FF9F0A', '#FFD60A', '#FF6B35', '#FFB340'][i % 4] + '"></i>').join('');
  el.innerHTML = '<div class="sk-box" role="dialog" aria-label="Огонёк: ' + n + ' ' + pmgPlural(n, ['день', 'дня', 'дней']) + ' подряд">' +
    '<div class="sk-flame"><div class="sk-burst">' + sparks + '</div>' + pmgFlameSvg(n, 124, { live: true }) + '</div>' +
    '<div class="sk-num"><span class="sk-roll"><b>' + from + '</b><b>' + n + '</b></span></div>' +
    '<div class="sk-label">' + pmgPlural(n, ['день', 'дня', 'дней']) + ' подряд</div>' +
    (week.length ? '<ol class="sk-week">' + week.map((d, i) => pmgStreakDot(i === todayIdx && !calm ? 'today' : d.st, i)).join('') + '</ol>' : '') +
    '<p class="sk-cap">' + pmgEsc(pmgStreakCaption(k)) + (k.mult > 1 ? '<br><small>Очков за задания больше в ' + String(k.mult).replace('.', ',') + ' раза</small>' : '') + '</p>' +
    '<button class="btn primary" data-act="streak-close">Продолжить</button></div>';
  panel.appendChild(el);
  pmg.streakDone = done;
  if (calm) return;
  setTimeout(() => { el.classList.add('lit'); if ([3, 7, 14, 21, 30, 50, 100].includes(n)) pmgCelebrate(panel, pmgMyFx()); }, 650);
  setTimeout(() => { const d = el.querySelectorAll('.sk-d')[todayIdx]; if (d) { d.className = 'sk-d on pop'; } }, 1150);
}
function pmgStreakClose() {
  const el = pmgQ('.streak-scene');
  if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 300); }
  if (pmg.streakDone) { const d = pmg.streakDone; pmg.streakDone = null; setTimeout(d, 320); }
}
// Показать сцену, если сегодня огонёк уже засчитан, а сцену ещё не видели. true — сцена показана.
function pmgMaybeStreak() {
  const st = pmg.game, k = st && st.view && st.view.streak, today = pmgIso(new Date());
  if (!k || !k.todayCounted || !k.days || pmg.streakSeenDay === today || pmg.streakBusy || pmg.gainBusy || pmgQ('.lvl-up, .gains-card')) return false;
  pmg.streakBusy = true;
  (async () => {
    // Сцену видели на другом устройстве? Отметка общая — сначала сверяемся с сервером (не дольше 5 секунд)
    if ((pmg.settings && pmg.settings.cloud) || PMG_IS_WEB) await Promise.race([pmgGameMsg('cloud-sync'), new Promise((r) => setTimeout(r, 5000))]);
    const { pmg_streak_anim: seen } = await pmgStorageGet('pmg_streak_anim');
    pmg.streakSeenDay = today;
    if (seen === today || !(pmg.open || pmg.mode === 'page')) { pmg.streakBusy = false; pmgPlayGains(); return; }
    pmgStorageSet({ pmg_streak_anim: today });
    pmgStreakScene(k, () => { pmg.streakBusy = false; pmgPlayGains(); });
  })();
  return true;
}

// Очередь начислений: «+60» летит в полоску XP, сводка, новый уровень.
function pmgPlayGains() {
  const st = pmg.game;
  if (!st || !st.view || !(pmg.open || pmg.mode === 'page') || pmg.gainBusy || pmg.streakBusy || pmg.newsDue) return;
  if (pmgMaybeStreak()) return;
  const seen = pmg.gainsSeen || 0;
  const fresh = (st.gains || []).filter((g) => g.t > seen);
  const lv = st.view.level.level;
  const seenLevel = st.seenLevel || 0;
  if (!fresh.length) { if (seenLevel && lv > seenLevel) pmgLevelUp(seenLevel, lv); else if (!seenLevel) pmgGameMsg('ack', { upTo: 0, level: lv }); return; }
  pmg.gainBusy = true;
  const upTo = Math.max(...fresh.map((g) => g.t));
  pmg.gainsSeen = upTo;
  const done = () => {
    pmg.gainBusy = false;
    pmgGameMsg('ack', { upTo, level: seenLevel && lv > seenLevel ? 0 : lv });
    if (seenLevel && lv > seenLevel) pmgLevelUp(seenLevel, lv);
    else setTimeout(pmgMaybeStreak, 500);
  };
  const catchup = fresh.find((g) => g.src === 'catchup');
  const total = fresh.reduce((a, g) => a + g.xp, 0);
  if (pmgReduced()) { pmgToast('+' + total + ' XP'); return done(); }
  if (catchup || fresh.length > 4) return pmgGainsCard(fresh, catchup, done);
  fresh.forEach((g, i) => setTimeout(() => pmgFlyXp(g), i * 160));
  setTimeout(done, fresh.length * 160 + 700);
}

function pmgFlyXp(g) {
  const panel = pmgQ('.panel'), line = pmgQ('.xpline .xpl-bar');
  if (!panel || !line) return;
  let from = null;
  if (g.key) { const inp = pmg.root.querySelector('input[data-act="done"][data-key="' + g.key + '"]'); if (inp) from = (inp.closest('.hwc, .hw') || inp).getBoundingClientRect(); }
  const pr = panel.getBoundingClientRect(), to = line.getBoundingClientRect();
  if (!from) from = { left: pr.left + pr.width / 2 - 30, top: pr.top + pr.height * 0.45, width: 60, height: 20 };
  const el = document.createElement('div');
  el.className = 'xp-fly';
  el.textContent = '+' + g.xp;
  const x0 = from.left + from.width / 2 - pr.left, y0 = from.top + from.height / 2 - pr.top;
  const x1 = to.left + to.width * 0.6 - pr.left, y1 = to.top + to.height / 2 - pr.top;
  el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
  panel.appendChild(el);
  const mx = (x0 + x1) / 2 + 40, my = Math.min(y0, y1) - 60;
  const t0 = performance.now(), dur = 600;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * x1;
    const y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * y1;
    el.style.transform = 'translate(' + (x - x0) + 'px,' + (y - y0) + 'px) scale(' + (1 - e * 0.4) + ')';
    el.style.opacity = k > 0.85 ? (1 - k) / 0.15 : 1;
    if (k < 1) requestAnimationFrame(step);
    else { el.remove(); const xl = pmgQ('.xpline'); if (xl) { xl.classList.remove('bump'); void xl.offsetWidth; xl.classList.add('bump'); } }
  };
  requestAnimationFrame(step);
}

function pmgToast(text) {
  const panel = pmgQ('.panel'); if (!panel) return;
  const el = document.createElement('div'); el.className = 'pass-toast'; el.textContent = text;
  panel.appendChild(el); setTimeout(() => el.remove(), 2200);
}

function pmgGainsCard(fresh, catchup, done) {
  const panel = pmgQ('.panel'); if (!panel) return done();
  let lines;
  if (catchup) lines = Object.entries(catchup.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => [PMG_KIND_NAMES[k] || k, v]);
  else {
    const by = {}; fresh.forEach((g) => { const k = g.label.replace(/ · .*/, ''); by[k] = (by[k] || 0) + g.xp; });
    lines = Object.entries(by).sort((a, b) => b[1] - a[1]);
  }
  const total = fresh.reduce((a, g) => a + g.xp, 0);
  const el = document.createElement('div');
  el.className = 'gains-card';
  el.innerHTML = '<div class="gc-box"><div class="gc-title">' + (catchup ? 'Сезон уже идёт — вот твои очки' : 'Новые очки') + '</div><ul>' +
    lines.slice(0, 8).map(([l, v], i) => '<li style="--i:' + i + '"><span>' + pmgEsc(l) + '</span><b>+' + pmgFmtXp(v) + '</b></li>').join('') + '</ul>' +
    '<div class="gc-total">+<b class="gc-num">0</b> XP</div><button class="btn small" data-act="gain-close">Отлично</button></div>';
  panel.appendChild(el);
  pmg.gainDone = done;
  const num = el.querySelector('.gc-num');
  const t0 = performance.now() + lines.length * 80, dur = 900;
  const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / dur)); num.textContent = pmgFmtXp(total * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  pmg.gainTimer = setTimeout(pmgGainsClose, catchup ? 4200 : 2600);
}

function pmgGainsClose() {
  clearTimeout(pmg.gainTimer);
  const el = pmgQ('.gains-card');
  if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 350); }
  const xl = pmgQ('.xpline'); if (xl) { xl.classList.remove('bump'); void xl.offsetWidth; xl.classList.add('bump'); }
  if (pmg.gainDone) { const d = pmg.gainDone; pmg.gainDone = null; d(); }
}

// Окно нового уровня: цифра докручивается на картинке сезона, под ней переворачиваются награды.
function pmgLevelUp(from, to) {
  const panel = pmgQ('.panel'); if (!panel || pmgQ('.lvl-up')) return;
  const G = pmgGV(), calm = pmgReduced();
  let all = [], crystals = 0;
  for (let l = from + 1; l <= to; l++) pmgRewardsAt(l, G.season).forEach((r) => { if (r.kind === 'crystal') crystals += r.n; else all.push(r); });
  all.sort((a, b) => b.r - a.r || PMG_KIND_RANK.indexOf(a.kind) - PMG_KIND_RANK.indexOf(b.kind));
  if (crystals) all.splice(Math.min(all.length, 5), 0, { kind: 'crystal', id: 'c', r: 1, name: crystals + ' ' + pmgPlural(crystals, ['кристалл', 'кристалла', 'кристаллов']) });
  const show = all.slice(0, 6), more = all.length - show.length;
  const el = document.createElement('div');
  el.className = 'lvl-up sz-' + G.season.theme + (calm ? ' calm' : '');
  el.innerHTML = '<div class="lu-box" role="dialog" aria-label="Новый уровень: ' + to + '"><div class="lu-top"><img src="' + pmgArtUrl('cv-' + pmgSeasonArt(G.season.theme).cover) + '" alt=""><span class="lu-ray"></span><b class="lu-num">' + (calm ? to : from) + '</b><span class="lu-title">' + (to - from > 1 ? 'Сразу ' + (to - from) + ' ' + pmgPlural(to - from, ['уровень', 'уровня', 'уровней']) : 'Новый уровень') + '</span></div>' +
    '<div class="lu-cards n' + show.length + '">' + show.map((r, i) => '<div class="lu-card r' + r.r + '" style="--i:' + i + '"><div class="lu-back">' + PMG_LOGO + '</div><div class="lu-front"><span class="lu-art">' + pmgItemArt(r.kind, r.id, 60) + '</span><span class="lu-name">' + pmgEsc(r.name) + '</span>' +
      (PMG_KINDS[r.kind] ? '<button class="btn small" data-act="equip" data-kind="' + r.kind + '" data-v="' + r.id + '">Надеть</button>' : '') + '</div></div>').join('') + '</div>' +
    (more > 0 ? '<p class="muted small">И ещё ' + more + ' ' + pmgPlural(more, ['награда', 'награды', 'наград']) + ' в профиле.</p>' : '') +
    '<button class="btn primary" data-act="lvl-close">Дальше</button></div>';
  panel.appendChild(el);
  pmg.lvlTo = to;
  if (calm) return;
  const num = el.querySelector('.lu-num');
  let cur = from;
  const tick = () => {
    if (cur >= to) return pmgCelebrate(panel, pmgMyFx());
    cur++; num.textContent = cur; num.classList.remove('roll'); void num.offsetWidth; num.classList.add('roll');
    setTimeout(tick, Math.max(90, 500 / (to - from)));
  };
  setTimeout(tick, 600);
}

function pmgLevelClose() {
  const el = pmgQ('.lvl-up');
  if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 300); }
  if (pmg.lvlTo) { pmgGameMsg('ack', { upTo: pmg.gainsSeen || 0, level: pmg.lvlTo }); if (pmg.game) pmg.game.seenLevel = pmg.lvlTo; pmg.lvlTo = 0; }
  setTimeout(pmgMaybeStreak, 500);
}

// ---------- Галочка домашки ----------
// Эффект из середины элемента.
function pmgFxAt(el, kind, power) {
  const r = el.getBoundingClientRect();
  pmgBurst(pmgQ('.panel'), r.left + r.width / 2, r.top + r.height / 2, kind || pmgMyFx(), power);
}

// Отметили задание: частицы из галочки и подпись «Осталось 2». Закрыли весь день — праздник на всю панель.
// Чем больше заданий подряд, тем сильнее вспышка.
function pmgHwCheer(input) {
  const panel = pmgQ('.panel'), box = input.parentElement.querySelector('.check') || input;
  if (!panel) return;
  const now = Date.now(), items = pmgHomework(), it = items.find((i) => i.key === input.dataset.key);
  pmg.hwCombo = now - (pmg.hwComboAt || 0) < 12000 ? (pmg.hwCombo || 0) + 1 : 1;
  pmg.hwComboAt = now;
  const today = pmgToday().getTime(), due = it && it.due ? it.due.getTime() : 0;
  const mates = !it ? [] : due && due < today ? items.filter((i) => i.due && i.due.getTime() < today && i.due.getTime() >= today - 7 * PMG_DAY) : items.filter((i) => (i.due ? i.due.getTime() : 0) === due);
  const left = mates.filter((i) => !i.done).length, at = box.getBoundingClientRect();
  pmgTickPop(box);
  pmgFxAt(box, null, Math.min(2, .85 + pmg.hwCombo * .2));
  if (it && !left) { setTimeout(() => pmgHwFinish(it, mates.length, due && due < today), pmgReduced() ? 0 : 420); return; }
  const chip = document.createElement('div');
  chip.className = 'hw-chip'; chip.setAttribute('role', 'status');
  chip.textContent = (pmg.hwCombo > 2 ? pmg.hwCombo + ' подряд! ' : '') + (left ? 'Осталось ' + left : 'Готово');
  panel.appendChild(chip);
  const pr = panel.getBoundingClientRect(), cr = chip.getBoundingClientRect();
  chip.style.left = Math.min(pr.width - cr.width - 12, at.left - 6 - pr.left) + 'px'; chip.style.top = at.top - cr.height - 12 - pr.top + 'px';
  setTimeout(() => chip.remove(), 1500);
}

function pmgHwFinish(it, n, debts) {
  const panel = pmgQ('.panel'); if (!panel || pmgQ('.hw-fin')) return;
  const all = !pmgHomework().some((i) => !i.done && i.due && i.due >= pmgToday());
  const el = document.createElement('div');
  el.className = 'hw-fin' + (pmgReduced() ? ' calm' : ''); el.setAttribute('role', 'status');
  el.innerHTML = '<div class="hf-box"><span class="hf-ok"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" pathLength="1"/><path d="M20 33.500l8.500 8.500L45 24" pathLength="1"/></svg></span><b>' +
    (debts ? 'Долгов больше нет' : all ? 'Вся домашка сделана' : it.due ? 'Домашка на ' + (it.due.getTime() === pmgToday().getTime() ? 'сегодня' : pmgEsc(pmgDayAcc(it.due))) + ' готова' : 'Готово') + '</b><span>' + n + ' ' + pmgPlural(n, ['задание', 'задания', 'заданий']) + '. Можно отдыхать</span></div>';
  panel.appendChild(el);
  pmgCelebrate(panel, pmgMyFx());
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
}
