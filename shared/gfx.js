// Gradely Pass: всё, что рисуется. Предметы профиля — свои SVG из img/pass (их делает gradient-app/tools/pass-art.mjs),
// зверята и мелкие значки — 3D-эмодзи (Microsoft Fluent Emoji, лицензия MIT, файлы в img/3d).
//
// Движется только то, что помечено классом live: карточка профиля и открытая карточка игрока. В списках рамки и ники стоят,
// поэтому длинный рейтинг не грузит компьютер.

// Одна 3D-иконка. off — серая (закрыто, ещё не получено).
function pmgE3d(name, size, opts) {
  opts = opts || {};
  const s = size || 32;
  return '<img class="e3d' + (opts.off ? ' off' : '') + (opts.cls ? ' ' + opts.cls : '') + '" src="' + chrome.runtime.getURL('img/3d/' + name + '.png') + '" width="' + s + '" height="' + s + '" alt="" draggable="false" loading="lazy">';
}
// Рисунок Pass. Имя — только из каталога items.js: чужие данные сюда не попадают (см. pmgLook).
const pmgArtUrl = (name) => chrome.runtime.getURL('img/pass/' + name + '.svg');
function pmgArt(name, size, cls) {
  return '<img class="pa' + (cls ? ' ' + cls : '') + '" src="' + pmgArtUrl(name) + '"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + ' alt="" draggable="false" loading="lazy">';
}

// ---------- Аватары: 16 зверят. id прежние (planet-1…planet-24), чтобы не трогать сервер ----------
const PMG_AV_COUNT = 16;
const PMG_AV_BG = ['#E8F2FF', '#FFF1E0', '#EAF8EE', '#F3EEFF', '#FFEDEF', '#E6F7FB', '#FFF8DB', '#EEF0F4'];
function pmgAvatarIndex(id) {
  const n = Math.max(1, +((/(\d+)/.exec(id || '') || [])[1] || 1)) - 1;
  return n % PMG_AV_COUNT;
}
function pmgAvatarSvg(id, size, bg) {
  const n = pmgAvatarIndex(id), s = size || 64, own = bg && bg !== 'none';
  return '<span class="av-3d' + (own ? ' ab-' + bg : '') + '" style="--s:' + s + 'px' + (own ? '' : ';background:' + PMG_AV_BG[n % PMG_AV_BG.length]) + '">' + pmgE3d('a' + n, Math.round(s * .78)) + '</span>';
}

// Рамка — два слоя: нижний стоит, верхний крутится или мерцает (только в live).
function pmgFrameArt(id) {
  const it = pmgItem('frame', id);
  if (!it) return '';
  const a = '<img class="fr-a" src="' + pmgArtUrl('fr-' + id + '-a') + '" alt="" draggable="false">', b = it.m ? '<img class="fr-b" src="' + pmgArtUrl('fr-' + id + '-b') + '" alt="" draggable="false">' : ''; // дешёвые рамки — в один слой и стоят
  return '<span class="fr' + (it.m ? ' fm-' + it.m : '') + '" aria-hidden="true">' + (it.u ? b + a : a + b) + '</span>';
}

// Аватар игрока: фото или зверёк, фон и рамка. o.look — примерка, o.live — рамка движется.
function pmgAvatar(p, size, o) {
  o = o || {};
  const L = o.look || pmgLook(p), frame = pmgFrameArt(L.frame);
  const face = p.photoUrl ? '<img src="' + pmgEsc(p.photoUrl) + '" alt="" draggable="false">' : pmgAvatarSvg(p.avatar, size, L.avbg);
  return '<span class="av' + (frame ? ' framed' : '') + (o.live ? ' live' : '') + (o.cls ? ' ' + o.cls : '') + '" style="--s:' + size + 'px"><span class="av-face">' + face + '</span>' + frame + '</span>';
}

// Ник со стилем и значком рядом.
function pmgNick(p, o) {
  o = o || {};
  const L = o.look || pmgLook(p);
  return '<span class="nk' + (L.nick !== 'none' ? ' nk-' + L.nick : '') + (o.live ? ' live' : '') + '">' + pmgEsc(p.nick) + '</span>' + (L.badge !== 'none' && o.badge !== false ? pmgArt('bd-' + L.badge, o.b || 16, 'nk-b') : '');
}

// Титул. Дорогие написаны тем же переливом, что и ники.
function pmgTitle(id, live) {
  const it = pmgItem('title', id);
  return it && it.s ? '<span class="nk nk-' + it.s + (live ? ' live' : '') + '">' + pmgEsc(it.n) + '</span>' : pmgEsc(pmgItemName('title', id));
}

// ---------- Огонёк ----------
// Серый — только когда серии нет. skin — вид огонька игрока, live — пламя колышется.
function pmgFlameSvg(days, size, o) {
  o = o || {};
  const s = size || 28, skin = pmgItem('flame', o.skin) ? o.skin : o.p ? pmgLook(o.p).flame : pmgLook(typeof pmg !== 'undefined' ? pmg.profile : null).flame;
  if (!(days > 0)) return pmgArt('fl-' + skin, s, 'flame off');
  if (!o.live) return pmgArt('fl-' + skin, s, 'flame');
  return '<span class="flame live' + (days >= 7 ? ' hot' : '') + (days >= 21 ? ' max' : '') + '" style="--s:' + s + 'px"><img class="fl-a" src="' + pmgArtUrl('fl-' + skin + '-a') + '" alt=""><img class="fl-b" src="' + pmgArtUrl('fl-' + skin + '-b') + '" alt="">' +
    (days >= 7 ? '<i></i><i></i><i></i>' : '') + '</span>';
}

// ---------- Награды и предметы ----------
const PMG_RARITY = { 1: 'Обычная', 2: 'Редкая', 3: 'Эпическая', 4: 'Легендарная', 5: 'Мифическая' };

// Картинка предмета для плитки, дорожки и окна нового уровня. me — чей аватар и ник показать.
function pmgItemArt(kind, id, size, me) {
  const s = size || 48, p = me || pmgMe();
  if (kind === 'frame') return pmgAvatar(p, Math.round(s * .82), { look: { ...pmgLook(p), frame: id } });
  if (kind === 'nick') return '<span class="ia-nick" style="--s:' + s + 'px">' + pmgNick({ nick: Array.from(p.nick || 'Ник').slice(0, 8).join('') }, { look: { nick: id, badge: 'none' } }) + '</span>';
  if (kind === 'cover') return '<span class="ia-cover" style="--s:' + s + 'px">' + (id === 'none' ? '' : pmgArt('cv-' + id)) + '</span>';
  if (kind === 'badge') return id === 'none' ? '<span class="ia-none" style="--s:' + s + 'px"></span>' : pmgArt('bd-' + id, s);
  if (kind === 'title') return '<span class="ia-title">' + pmgTitle(id) + '</span>';
  if (kind === 'avbg') return pmgAvatarSvg(p.avatar, Math.round(s * .9), id);
  if (kind === 'fx') return pmgArt('fx-' + id, s);
  if (kind === 'flame') return pmgArt('fl-' + id, s, 'flame');
  if (kind === 'theme') return '<span class="ia-theme t-' + id + '" style="--s:' + Math.round(s * .72) + 'px"></span>';
  if (kind === 'reaction') return pmgReactionIcon(id, Math.round(s * .84));
  if (kind === 'freeze') return pmgE3d('snowflake', Math.round(s * .84));
  if (kind === 'crystal') return pmgArt('crystal', Math.round(s * .74));
  return pmgE3d('gift', s);
}
const pmgRewardIcon = (r, size) => pmgItemArt(r.kind, r.id, size);

// ---------- Реакции ----------
const PMG_REACTION_3D = { fire: 'fire', power: 'muscle', wow: 'wow', clap: 'clap', rocket: 'rocket', crown: 'crown' };
function pmgReactionIcon(id, size) {
  return pmgE3d(PMG_REACTION_3D[id] || 'heart', size || 18);
}

// ---------- Достижения ----------
function pmgMedalSvg(a, size, locked) {
  if (locked && a.secret) return pmgE3d('locked', size || 44, { off: true });
  return pmgArt('bd-' + a.code, size || 44, locked ? 'off' : '');
}
// Витрина на карточке: что выбрал сам, иначе самые редкие. Показываем только то, что правда получено.
const PMG_SHOW_MAX = 3;
function pmgShowcase(p, have) {
  const own = PMG_ACHIEVEMENTS.filter((a) => (have || []).includes(a.code));
  const pick = p.equipped && Array.isArray(p.equipped.show) ? p.equipped.show.map((c) => own.find((a) => a.code === c)).filter(Boolean) : [];
  return (pick.length ? pick : own.slice().sort((a, b) => PMG_ACH_XP[b.rarity] - PMG_ACH_XP[a.rarity])).slice(0, PMG_SHOW_MAX);
}

// ---------- Карточка игрока ----------
// p — игрок; o: look — примерка, stats — [[число, подпись]], have — коды достижений, foot — кнопки, nick — своя разметка ника,
// close — действие кнопки «закрыть», lead — корона лидера, still — без движения.
function pmgIdCard(p, o) {
  o = o || {};
  const L = o.look || pmgLook(p), live = !o.still, cv = L.cover !== 'none', show = pmgShowcase(p, o.have);
  return '<section class="idc' + (cv ? ' has-cv' : '') + (o.cls ? ' ' + o.cls : '') + '"><div class="idc-in">' +
    (cv ? '<img class="idc-cv" data-k="cv-' + L.cover + '" src="' + pmgArtUrl('cv-' + L.cover) + '" alt="" draggable="false">' + (live && pmgItem('cover', L.cover).m ? '<img class="idc-cv cv-b cm-' + pmgItem('cover', L.cover).m + '" data-k="cb-' + L.cover + '" src="' + pmgArtUrl('cv-' + L.cover + '-b') + '" alt="" draggable="false">' : '') : '') + '<div class="idc-av" data-k="av-' + L.frame + '">' + pmgAvatar(p, o.size || 92, { look: L, live }) + (o.lead ? '<span class="idc-crown">' + pmgE3d('crown', 34) + '</span>' : '') + '</div>' +
    '<div class="idc-main">' + (o.nick || '<div class="idc-nick">' + pmgNick(p, { look: L, live, b: 24 }) + '</div>') +
    (L.title !== 'none' ? '<div class="idc-title r' + pmgItem('title', L.title).r + '">' + pmgTitle(L.title, live) + '</div>' : '') +
    (o.stats && o.stats.length ? '<dl class="idc-stats">' + o.stats.map(([n, l, ic]) => '<div><dt>' + l + '</dt><dd>' + (ic || '') + n + '</dd></div>').join('') + '</dl>' : '') + '</div>' +
    (show.length ? '<ul class="idc-show">' + show.map((a) => '<li data-tip="' + pmgEsc(a.name + ': ' + a.desc) + '">' + pmgArt('bd-' + a.code, 44) + '</li>').join('') + '</ul>' : '') + '</div>' +
    (o.foot ? '<div class="idc-foot">' + o.foot + '</div>' : '') +
    (o.close ? '<button class="icon-btn idc-x" data-act="' + o.close + '" data-v="" aria-label="Закрыть">' + pmgIcon('close') + '</button>' : '') + '</section>';
}

// ---------- Кольца недели, как в «Фитнесе»: XP, задания дня, домашка на завтра ----------
// rings: [{ frac, color }] — снаружи внутрь.
function pmgRings(rings, size) {
  const s = size || 132, w = Math.max(8, Math.round(s * .1)), gap = 2;
  let h = '';
  rings.forEach((r, i) => {
    const rad = s / 2 - w / 2 - i * (w + gap), c = 2 * Math.PI * rad, f = Math.max(0, Math.min(1, r.frac || 0));
    // Цвет через style: атрибуты SVG не понимают CSS-переменные вроде var(--ring-1)
    h += '<circle cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + rad.toFixed(1) + '" fill="none" style="stroke:' + r.color + ';stroke-opacity:.18" stroke-width="' + w + '"/>' +
      '<circle class="fit-arc" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + rad.toFixed(1) + '" fill="none" stroke-width="' + w + '" stroke-linecap="round" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"' +
      ' stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(1) + '" style="stroke:' + r.color + ';--c:' + c.toFixed(1) + '"/>';
  });
  return '<svg class="rings" viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s + '" aria-hidden="true">' + h + '</svg>';
}
