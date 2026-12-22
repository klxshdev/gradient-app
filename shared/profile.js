// Вкладка «Профиль»: своя карточка, мастерская оформления, что видят друзья и мои данные.
// Одна и та же вкладка в расширении и в приложении на телефоне. Рисуется только открытый раздел мастерской.

const PMG_PROF_SECTIONS = [['look', 'Оформление'], ['privacy', 'Что видят друзья'], ['data', 'Мои данные']];
const PMG_LOOK_PARTS = [['avatar', 'Аватар'], ['frame', 'Рамка'], ['nick', 'Ник'], ['cover', 'Обложка'], ['badge', 'Значок'], ['title', 'Титул'], ['fx', 'Галочка'], ['flame', 'Огонёк'], ['theme', 'Цвет']];
const PMG_PART_NOTE = {
  fx: 'Что вылетает из галочки, когда отмечаешь домашку. Нажми, чтобы посмотреть.',
  flame: 'Твой огонёк в Pass и в рейтинге группы.',
  theme: 'Цвет кнопок и полосок в Gradely. Его видишь только ты.',
  badge: 'Маленький значок рядом с ником. Достижения тоже можно надеть.',
  title: 'Подпись под ником.', frame: 'Обводка аватара в рейтинге и на карточке.', nick: 'Как написан твой ник.', cover: 'Картинка на карточке.'
};

// Друзья видят только то, что включено. Шаги и дуэли из Gradely убраны — всегда выключены.
function pmgPrivacyOf(prof) {
  return { ...PMG_PRIVACY_DEFAULT, ...((prof && prof.privacy) || {}), steps: false, duels: false };
}

function pmgProfileView() {
  const prof = pmgProfile();
  if (!prof.created) return '<div class="prof">' + pmgStartView() + '</div>';
  pmgPrivacyFix();
  const sec = PMG_PROF_SECTIONS.some(([k]) => k === pmg.profSec) ? pmg.profSec : 'look';
  let h = '<div class="prof">' + pmgProfCard() + '<div class="prof-bar">' + pmgSeg('prof-sec', sec, PMG_PROF_SECTIONS, { tag: 'nav', cls: 'prof-nav', aria: 'Разделы профиля' });
  if (sec === 'look') h += '<span class="cry still" data-tip="Кристаллы дают за уровни Pass">' + pmgArt('crystal', 18) + '<b data-count-int="' + pmgBagNow().crystals + '">' + pmgFmtXp(pmgBagNow().crystals) + '</b></span>';
  h += '</div>';
  if (sec === 'look') h += pmgProfLook();
  if (sec === 'privacy') h += pmgProfPrivacy();
  if (sec === 'data') h += pmgProfData();
  return h + '</div>';
}

// ---------- Живая карточка ----------
function pmgProfCard() {
  const G = pmgGV(), me = pmgMe(), T = pmg.tryOn, look = pmgLook(me);
  if (T) look[T.kind] = T.id;
  const nick = pmg.nickEdit
    ? '<div class="prof-nick-edit"><input class="in" data-act="nick-edit" maxlength="16" value="' + pmgEsc(pmgProfile().nick || '') + '" aria-label="Ник"><button class="btn small primary" data-act="nick-save">Сохранить</button><button class="btn small" data-act="nick-cancel">Отмена</button></div>'
    : '<h2 class="idc-nick">' + pmgNick(me, { look, live: true, b: 24 }) + '<button class="link sm" data-act="nick-open">изменить</button></h2>';
  const stats = G ? [[G.level.level + (G.level.stars ? ' ★' + G.level.stars : ''), 'уровень'], [pmgFmtXp(G.xp), 'XP за сезон'], [G.streak.days, 'огонёк', pmgFlameSvg(G.streak.days, 20, { skin: look.flame, live: !!(T && T.kind === 'flame') })]] : [];
  return '<div class="prof-top">' + pmgIdCard(me, { look, have: pmgMyAch(), stats, nick, size: 100, foot: T ? pmgTryBar(T) : '' }) + '</div>';
}

// Примерка: предмет ещё не открыт, но на карточке уже видно, как он сидит. Здесь же написано, как его получить.
function pmgHow(kind, id) { return pmgHowTo(kind, id, pmgBagNow(), pmgGV() ? pmgGV().season : null, pmgIso(new Date())); }

function pmgTryBar(T) {
  const how = pmgHow(T.kind, T.id), bag = pmgBagNow(), key = 'buy:' + T.kind + ':' + T.id;
  let text = '', btn = '';
  if (how.type === 'level') text = 'Откроется на ' + how.level + '-м уровне Pass.';
  else if (how.type === 'ach') text = how.ach.secret ? 'Это значок за секретное достижение.' : 'Значок за достижение: ' + how.ach.desc + '.';
  else if (how.type === 'later') text = how.season ? 'Появится в сезоне «' + how.season.name + '» с ' + pmgShortIso(how.season.starts) + ', на ' + how.level + '-м уровне.' : 'Этот предмет был наградой прошлого сезона.';
  else if (how.type === 'price') {
    const need = how.price - bag.crystals;
    if (need > 0) text = 'Стоит ' + pmgFmtXp(how.price) + '. Не хватает ' + pmgFmtXp(need) + ' ' + pmgPlural(need, ['кристалла', 'кристаллов', 'кристаллов']) + ', их дают за уровни Pass.';
    else btn = '<button class="btn small primary" data-act="buy" data-kind="' + T.kind + '" data-v="' + T.id + '">' + (pmg.confirm === key ? 'Точно? Нажми ещё раз' : 'Купить за ' + how.price + ' ' + pmgArt('crystal', 16)) + '</button>';
  }
  return '<div class="try"><span><b>Примерка: ' + pmgEsc(PMG_KINDS[T.kind].one.toLowerCase() + ' «' + pmgItemName(T.kind, T.id) + '»') + '</b>' + (text ? '<small>' + pmgEsc(text) + '</small>' : '') + '</span>' + btn + '<button class="btn small" data-act="try-off">Снять</button></div>';
}

// ---------- Мастерская ----------
function pmgProfLook() {
  const part = PMG_LOOK_PARTS.some(([k]) => k === pmg.lookPart) ? pmg.lookPart : 'frame';
  let h = '<section class="card prof-look"><nav class="lk-nav" aria-label="Что поменять">' + PMG_LOOK_PARTS.map(([k, l]) => '<button class="' + (k === part ? 'on' : '') + '" aria-pressed="' + (k === part) + '" data-act="look-part" data-v="' + k + '">' + l + '</button>').join('') + '</nav>';
  h += '<div class="lk-body" data-k="lk-' + part + '">';
  if (part === 'avatar') h += pmgLookAvatar();
  else h += '<p class="muted small">' + PMG_PART_NOTE[part] + '</p>' + pmgLookTiles(part) + (part === 'badge' ? pmgLookShow() : '');
  return h + '</div></section>';
}

// Порядок плиток: что есть, что можно купить, что откроется уровнем, остальное.
const PMG_HOW_RANK = { own: 0, price: 1, level: 2, ach: 3, later: 4 };
function pmgLookTiles(kind) {
  const cur = pmgLook(pmgProfile())[kind], T = pmg.tryOn, me = pmgMe();
  const ids = Object.keys(PMG_ITEMS[kind]);
  if (!PMG_ITEMS[kind][PMG_LOOK_DEFAULT[kind]]) ids.unshift(PMG_LOOK_DEFAULT[kind]);
  const list = ids.map((id, i) => ({ id, i, it: PMG_ITEMS[kind][id], how: pmgHow(kind, id) }));
  const at = (x) => PMG_HOW_RANK[x.how.type] * 1e4 + (x.how.type === 'level' ? x.how.level * 10 : x.how.type === 'price' ? x.how.price : 0);
  list.sort((a, b) => at(a) - at(b) || a.i - b.i);
  return '<div class="lk-grid k-' + kind + '">' + list.map(({ id, it, how }) => {
    const on = cur === id, trying = T && T.kind === kind && T.id === id, own = how.type === 'own';
    const note = on ? 'Надето' : own ? '' : how.type === 'price' ? pmgArt('crystal', 14) + how.price : how.type === 'level' ? PMG_LOCK + how.level + '-й уровень' : how.type === 'ach' ? PMG_LOCK + 'Достижение' : PMG_LOCK + (how.season ? pmgEsc(how.season.name) : 'Прошлый сезон');
    return '<button class="lk-t r' + (it ? it.r : 1) + (own ? '' : ' lock') + (on ? ' on' : '') + (trying ? ' try' : '') + '" data-k="t-' + id + '" data-act="look-pick" data-kind="' + kind + '" data-v="' + id + '" aria-pressed="' + on + '">' +
      '<span class="lk-art">' + pmgItemArt(kind, id, kind === 'cover' ? 120 : kind === 'frame' ? 86 : 68, me) + '</span><b>' + pmgEsc(it ? it.n : PMG_KINDS[kind].none) + '</b><small>' + note + '</small></button>';
  }).join('') + '</div>';
}

function pmgLookAvatar() {
  const prof = pmgProfile(), me = pmgMe(), n = pmgAvatarIndex(me.avatar), bg = pmgLook(prof).avbg;
  return '<div class="look-photo"><label class="btn primary"><input type="file" accept="image/*" data-act="photo-file" hidden>' + (prof.photoLocal ? 'Выбрать другое фото' : 'Загрузить своё фото') + '</label>' +
      (prof.photoLocal ? '<button class="btn" data-act="photo-delete">Убрать фото</button>' : '') + '</div>' +
    '<p class="muted small">Фото видят только участники твоих групп. Обрежешь его здесь же, оригинал никуда не уходит.</p>' +
    '<h4>' + (prof.photoLocal ? 'Зверёк, если убрать фото' : 'Или выбери зверька') + '</h4><div class="av-grid">' +
    Array.from({ length: PMG_AV_COUNT }, (_, i) => '<button class="av-pick' + (n === i ? ' on' : '') + '" data-act="avatar" data-v="planet-' + (i + 1) + '" aria-label="Зверёк ' + (i + 1) + '" aria-pressed="' + (n === i) + '">' + pmgAvatarSvg('planet-' + (i + 1), 54, bg) + '</button>').join('') + '</div>' +
    '<h4>Фон за зверьком</h4>' + pmgLookTiles('avbg');
}

// Витрина: до трёх полученных достижений на карточке.
function pmgLookShow() {
  const own = PMG_ACHIEVEMENTS.filter((a) => pmgMyAch().includes(a.code)), on = pmgShowcase(pmgMe(), pmgMyAch()).map((a) => a.code);
  return '<h4>Витрина на карточке</h4>' + (own.length ? '<p class="muted small">Выбери до трёх достижений, их увидят друзья.</p><div class="lk-show">' +
    own.map((a) => '<button class="' + (on.includes(a.code) ? 'on' : '') + '" data-act="show-pick" data-v="' + a.code + '" aria-pressed="' + on.includes(a.code) + '" data-tip="' + pmgEsc(a.desc) + '">' + pmgArt('bd-' + a.code, 40) + '<span>' + pmgEsc(a.name) + '</span></button>').join('') + '</div>'
    : '<p class="muted small">Здесь появятся достижения. Первое дают за первый вход в сезон.</p>');
}

function pmgProfPrivacy() {
  return '<section class="card"><p class="muted small">Включено — друзья в группе это видят. Отдельные оценки, пропуски, замечания и домашку не видит никто и никогда.</p>' +
    '<div class="priv-list">' + pmgPrivacyRows(pmgPrivacyOf(pmgProfile()), 'priv') + '</div></section>';
}

function pmgProfData() {
  return '<section class="card danger-zone"><h3>Удалить мои данные</h3><p class="muted">Удалит профиль, очки и достижения на сервере, фото и участие во всех группах. Оценки и домашка на этом устройстве останутся.</p>' +
    '<button class="btn' + (pmg.confirm === 'delete-me' ? ' danger' : '') + '" data-act="delete-me">' + (pmg.confirm === 'delete-me' ? 'Удалить навсегда? Нажми ещё раз' : 'Удалить мои данные') + '</button></section>';
}

// Один раз выключить на сервере шаги и дуэли, если они остались включены с прошлых версий.
function pmgPrivacyFix() {
  const prof = pmgProfile();
  if (pmg.privFixed || !prof.created || !prof.privacy) return;
  pmg.privFixed = true;
  if (prof.privacy.steps === false && prof.privacy.duels === false) return;
  const priv = pmgPrivacyOf(prof);
  setTimeout(() => pmgSetProfile({ privacy: priv }, { privacy: priv }), 0);
}

async function pmgProfileAct(act, t) {
  const v = t.dataset.v, kind = t.dataset.kind, paint = () => { pmgRender(true, true); return true; };
  switch (act) {
    case 'prof-sec': pmg.profSec = v; pmg.confirm = null; pmg.tryOn = null; return paint();
    case 'look-part': pmg.lookPart = v; pmg.tryOn = null; pmg.confirm = null; return paint();
    case 'nick-open': pmg.nickEdit = true; paint(); setTimeout(() => { const x = pmgQ('[data-act="nick-edit"]'); if (x) { x.focus(); x.select(); } }, 30); return true;
    case 'nick-cancel': pmg.nickEdit = false; return paint();
    case 'try-off': pmg.tryOn = null; pmg.confirm = null; return paint();
    // Плитка: открытое надеваем сразу, закрытое примеряем
    case 'look-pick': {
      pmg.confirm = null;
      if (kind === 'fx') pmgFxAt(t.querySelector('.lk-art'), v, 1.3);
      if (pmgHow(kind, v).type === 'own') { await pmgEquip(kind, v); return true; }
      pmg.tryOn = pmg.tryOn && pmg.tryOn.kind === kind && pmg.tryOn.id === v ? null : { kind, id: v };
      return paint();
    }
    case 'buy': {
      const how = pmgHow(kind, v), key = 'buy:' + kind + ':' + v;
      if (how.type !== 'price' || how.price > pmgBagNow().crystals) return paint();
      if (pmg.confirm !== key) { pmg.confirm = key; return paint(); }
      pmg.confirm = null;
      const bought = { ...(pmgProfile().bought || {}), [kind + ':' + v]: how.price };
      pmg.profile = { ...pmgProfile(), bought };
      pmgFxAt(t, null, 1.6);
      await pmgEquip(kind, v);
      pmgToast('Готово: ' + PMG_KINDS[kind].one.toLowerCase() + ' «' + pmgItemName(kind, v) + '»');
      return true;
    }
    case 'show-pick': {
      const on = pmgShowcase(pmgMe(), pmgMyAch()).map((a) => a.code);
      const show = on.includes(v) ? on.filter((c) => c !== v) : on.concat(v).slice(-PMG_SHOW_MAX);
      const eq = { ...pmgEquipped(), show };
      const saved = pmgSetProfile({ equipped: eq }, { equipped: eq });
      paint(); await saved; return true;
    }
  }
  return false;
}
