// Плавная перерисовка и общие элементы управления. Общий код расширения и приложения на телефоне.
//
// Раньше каждый клик стирал экран и рисовал его заново: анимации начинались сначала, поля теряли фокус,
// списки — прокрутку. Теперь новый экран сравнивается с тем, что уже на странице, и меняется только отличие.
// Поэтому полоски, кольца и переключатели плавно доезжают до новых значений.
//
// Метки в разметке:
//   data-k="…"             — имя элемента: с другим именем он считается новым и появляется с анимацией;
//   data-keep="style …"    — не трогать то, что поставил код: style, class или отдельный класс (например on).

// Окна и подсказки, которые код добавляет сам, — перерисовка их не касается.
const PMG_FOREIGN = '.report-modal, .lvl-up, .gains-card, .streak-scene, .xp-fly, .pass-toast, .find, .news, .fx-cv, .hw-fin, .hw-chip, .buy-win';
// Эти окна закрываются с анимацией.
const PMG_LEAVE = '.own-sheet, .ph-view, .crop-modal, .upd-bar, .goals-card';
const PMG_JS_ATTRS = new Set(['data-placed', 'data-bound', 'data-counted']);

function pmgNodeKey(n) {
  if (n.nodeType !== 1) return null;
  if (n.dataset.k) return 'k:' + n.dataset.k;
  if (n.id) return '#' + n.id;
  return n.nodeName === 'ARTICLE' && n.dataset.key ? 'a:' + n.dataset.key : null;
}
const pmgForeign = (n) => n.nodeType === 1 && (n.pmgGone || n.matches(PMG_FOREIGN));
function pmgAlike(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  if (a.nodeType !== 1) return true;
  return a.classList[0] === b.classList[0] && a.getAttribute('type') === b.getAttribute('type');
}

function pmgMorphAttrs(a, b) {
  const keep = (b.dataset && b.dataset.keep || '').split(' ');
  for (const at of [...b.attributes]) {
    if (at.name === 'style' && keep.includes('style')) continue;
    if (at.name === 'class') {
      if (keep.includes('class')) continue;
      const extra = keep.filter((c) => c && c !== 'style' && a.classList.contains(c) && !b.classList.contains(c));
      const want = extra.length ? at.value + ' ' + extra.join(' ') : at.value;
      if (a.getAttribute('class') !== want) a.setAttribute('class', want);
      continue;
    }
    if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  for (const at of [...a.attributes]) {
    if (b.hasAttribute(at.name) || PMG_JS_ATTRS.has(at.name)) continue;
    if (at.name === 'style' && keep.includes('style')) continue;
    if (at.name === 'open' && a.nodeName === 'DETAILS') continue; // раскрыл сам человек
    a.removeAttribute(at.name);
  }
}

function pmgMorphNode(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.isEqualNode(b)) return;
  if (a.nodeName === 'INPUT') {
    // Недописанный текст остаётся на месте, пока сам код не дал полю другое значение
    const was = a.getAttribute('value'), now = b.getAttribute('value');
    pmgMorphAttrs(a, b);
    if (was !== now && !/^(checkbox|radio|file)$/.test(a.type)) a.value = now || '';
    return;
  }
  if (a.nodeName === 'TEXTAREA') {
    pmgMorphAttrs(a, b);
    if (a.defaultValue !== b.defaultValue) { a.defaultValue = b.defaultValue; a.value = b.defaultValue; }
    return;
  }
  pmgMorphAttrs(a, b);
  pmgMorphKids(a, b);
}

function pmgDrop(n) {
  if (n.nodeType === 1 && n.matches(PMG_LEAVE) && !pmgReduced()) {
    n.pmgGone = true;
    n.inert = true;
    n.classList.add('out');
    setTimeout(() => n.remove(), 240);
  } else n.remove();
}

function pmgMorphKids(a, b) {
  const want = [...b.childNodes];
  const keys = new Set(want.map(pmgNodeKey).filter(Boolean));
  const keyed = new Map(), used = new Set();
  let free = 0; // сколько старых элементов ещё не разобрано
  for (const n of a.childNodes) {
    if (pmgForeign(n)) continue;
    const k = pmgNodeKey(n);
    if (k && keys.has(k)) keyed.set(k, n); else free++;
  }
  // Следующий живой старый элемент; тех, чьих имён больше нет, убираем по дороге
  const settle = (n) => {
    while (n) {
      const nx = n.nextSibling, k = pmgNodeKey(n);
      if (pmgForeign(n)) { n = nx; continue; }
      if (k && !keys.has(k)) { free--; pmgDrop(n); n = nx; continue; }
      return n;
    }
    return null;
  };
  let cur = settle(a.firstChild);
  want.forEach((nb, i) => {
    const k = pmgNodeKey(nb);
    let m = null;
    if (k) {
      m = keyed.get(k) || null;
      if (m && m.nodeName !== nb.nodeName) { if (m === cur) cur = settle(m.nextSibling); m.remove(); m = null; }
      keyed.delete(k);
    } else {
      let p = cur;
      while (p && (pmgForeign(p) || pmgNodeKey(p) || !pmgAlike(p, nb))) p = p.nextSibling;
      // Новых элементов больше, чем старых, — значит этот вставили, а не заменили
      if (p && (p === cur || want.length - i <= free)) {
        while (cur && cur !== p) {
          const nx = cur.nextSibling;
          if (!pmgForeign(cur) && !pmgNodeKey(cur)) { free--; pmgDrop(cur); }
          cur = nx;
        }
        m = p;
      }
      if (m) free--;
    }
    used.add(m || nb);
    if (!m) { a.insertBefore(nb, cur); return; }
    if (m === cur) cur = settle(m.nextSibling); else a.insertBefore(m, cur);
    pmgMorphNode(m, nb);
  });
  for (const n of [...a.childNodes]) if (!used.has(n) && !pmgForeign(n)) pmgDrop(n);
}

// Обновить содержимое root так, чтобы оно совпало с html.
function pmgPatch(root, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  pmgMorphKids(root, tpl.content);
  // Галочки, списки и даты показывают то, что записано в данных
  root.querySelectorAll('input[type="checkbox"]').forEach((x) => { if (x.checked !== x.defaultChecked) x.checked = x.defaultChecked; });
  root.querySelectorAll('select').forEach((s) => { const o = s.querySelector('option[selected]'); if (o && !o.selected) o.selected = true; });
  const active = root.getRootNode().activeElement;
  root.querySelectorAll('input[type="date"]').forEach((x) => { if (x !== active && x.value !== x.defaultValue) x.value = x.defaultValue; });
}

// Кэш на одну перерисовку: домашку за один экран просят 3–4 раза, а считать её достаточно один.
let pmgFrameCache = null;
function pmgFrame(draw) {
  const own = !pmgFrameCache;
  if (own) pmgFrameCache = new Map();
  try { return draw(); } finally { if (own) pmgFrameCache = null; }
}
function pmgOnce(key, make) {
  if (!pmgFrameCache) return make();
  if (!pmgFrameCache.has(key)) pmgFrameCache.set(key, make());
  return pmgFrameCache.get(key);
}

// ---------- Элементы управления ----------

// Переключатель из нескольких вариантов: белая плашка переезжает к выбранному.
// items: [[значение, подпись], …]
function pmgSeg(act, cur, items, o) {
  o = o || {};
  const tag = o.tag || 'div', at = items.findIndex(([v]) => v === cur);
  return '<' + tag + ' class="seg-ctl' + (o.cls ? ' ' + o.cls : '') + '" role="group"' + (o.aria ? ' aria-label="' + pmgEsc(o.aria) + '"' : '') + '>' +
    (o.title ? '<span class="seg-t">' + pmgEsc(o.title) + '</span>' : '') +
    '<div class="seg-b"><i class="seg-thumb" data-keep="style" aria-hidden="true"></i>' +
    items.map(([v, l], i) => '<button type="button" class="' + (i === at ? 'on' : '') + '" aria-pressed="' + (i === at) + '" data-act="' + act + '" data-v="' + pmgEsc(v) + '">' + pmgEsc(l) + '</button>').join('') +
    '</div>' + (o.after || '') + '</' + tag + '>';
}

// Строка настройки с выключателем, как в iPhone. В data-v — значение, которое станет после нажатия.
function pmgSwitch(act, on, title, note) {
  return '<button type="button" class="set-row" role="switch" aria-checked="' + !!on + '" data-act="' + act + '" data-v="' + !on + '"><span class="set-txt"><b>' + pmgEsc(title) + '</b>' +
    (note ? '<small>' + pmgEsc(note) + '</small>' : '') + '</span><span class="tgl" aria-hidden="true"></span></button>';
}

// Ставит плашку под выбранный вариант. Сначала все замеры, потом все изменения — без лишних пересчётов страницы.
function pmgSegPlace(root, still) {
  const jobs = [...root.querySelectorAll('.seg-b')].map((b) => {
    const on = b.querySelector('button.on');
    return { t: b.firstElementChild, r: on && on.offsetWidth ? [on.offsetLeft, on.offsetTop, on.offsetWidth, on.offsetHeight] : null };
  });
  jobs.forEach(({ t, r }) => {
    if (!t || !t.classList.contains('seg-thumb')) return;
    if (!r) { t.style.opacity = 0; t.pmgAt = null; return; }
    const at = r.join();
    if (t.pmgAt === at) return;
    if (!t.pmgAt || still) { t.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { t.style.transition = ''; })); }
    t.pmgAt = at;
    t.style.opacity = 1;
    t.style.width = r[2] + 'px'; t.style.height = r[3] + 'px';
    t.style.transform = 'translate(' + r[0] + 'px,' + r[1] + 'px)';
  });
}

// Числа доезжают от прежнего значения к новому. В новом экране — от нуля (или от data-from).
function pmgCounts(root, fresh) {
  root.querySelectorAll('[data-count-int], [data-to]').forEach((el) => {
    const whole = el.dataset.countInt != null;
    const to = parseFloat(whole ? el.dataset.countInt : el.dataset.to);
    if (!isFinite(to)) { el.pmgVal = null; return; }
    const from = el.pmgVal != null ? el.pmgVal : fresh ? (whole ? 0 : parseFloat(el.dataset.from) || to) : to;
    const was = el.pmgVal;
    el.pmgVal = to;
    const fmt = (n) => whole ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : pmgFmtAvg(n);
    if (was === to && el.pmgRun) return; // уже едет туда же
    if (from === to || pmgReduced()) return;
    const run = el.pmgRun = {}, t0 = performance.now();
    const dur = was != null ? 420 : whole ? Math.min(800, 300 + to * 25) : 1000;
    el.textContent = fmt(from);
    const step = (t) => {
      if (el.pmgRun !== run || !el.isConnected) return;
      const k = Math.max(0, Math.min(1, (t - t0) / dur));
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step); else el.pmgRun = null;
    };
    requestAnimationFrame(step);
  });
}
