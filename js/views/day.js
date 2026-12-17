// Çıra — Gün planı: günü saat saat bloklara böl.
// Kayıt: blocks { day, start (gece yarısından dakika), min, title, areaId, taskId, done }
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, dkey, addDays, fmtDay, fmtMin, relDay, num, str, clear, isKey, parseKey, weekStart, GUN_KISA, GUN } from '../util.js';
import { sheet, field, input, select, stepper, toggle, toast, sectionTitle, confirmBox } from '../ui.js';
import { areaOptions } from './common.js';
import { go, rerender } from '../nav.js';

const HOUR_PX = 64;                 // bir saatin yüksekliği
const PPM = HOUR_PX / 60;           // dakika başına piksel
const pad = n => String(n).padStart(2, '0');
export const clock = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const parseClock = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

export const blocksOn = day => S.all('blocks').filter(b => b.day === day).sort((a, b) => num(a.start) - num(b.start) || num(a.min) - num(b.min));
const blockTitle = b => {
  const t = b.taskId ? S.get('tasks', b.taskId) : null, a = D.areaById(b.areaId);
  return b.title || (t && t.title) || (a && a.name) || 'Blok';
};
const blockColor = b => { const a = D.areaById(b.areaId); return a ? D.safeColor(a.color) : 'var(--accent)'; };

// Bugün ekranı için: şu anki ve sıradaki bloklar
export function dayPlanCard() {
  const k = dkey(), list = blocksOn(k), now = nowMin();
  const rest = list.filter(b => num(b.start) + num(b.min) > now && !b.done);
  return h('a', { href: '#/gun', class: 'card dayplan-card' },
    h('div', { class: 'row-between' }, h('b', null, 'Gün planı'), h('span', { class: 'muted small' }, list.length ? `${list.filter(b => b.done).length}/${list.length} blok` : '')),
    list.length
      ? (rest.length
        ? h('div', { class: 'dp-mini' }, rest.slice(0, 3).map(b => h('div', { class: 'dp-row' + (num(b.start) <= now ? ' now' : ''), style: { '--bc': blockColor(b) } },
          h('span', { class: 'dp-time' }, clock(num(b.start))), h('span', { class: 'grow' }, blockTitle(b)), num(b.start) <= now ? h('span', { class: 'pill small' }, 'şimdi') : null)))
        : h('p', { class: 'muted small' }, 'Bugünkü planın bitti.'))
      : h('p', { class: 'muted small' }, 'Gününü saat saat planlamak için dokun.'));
}

// ---------- blok penceresi ----------
export function blockSheet(b = null, preset = {}) {
  const cur = b || { day: preset.day || dkey(), start: preset.start ?? Math.min(23 * 60, Math.ceil(nowMin() / 30) * 30), min: preset.min || 60, title: preset.title || '', areaId: preset.areaId || '', taskId: preset.taskId || '' };
  const title = input({ value: cur.title || '', placeholder: cur.taskId ? blockTitle(cur) : 'ör. Matematik soru, Okuma, Mola', maxLength: 80, autofocus: !b && !cur.taskId });
  const start = input({ type: 'time', value: clock(num(cur.start)), step: 300 });
  let min = num(cur.min, 60);
  const aSel = select(areaOptions(true), cur.areaId || '');
  const openTasks = S.all('tasks').filter(t => !t.done || t.id === cur.taskId).sort((x, y) => String(x.title).localeCompare(String(y.title), 'tr'));
  const tSel = select([['', '— Görev yok —'], ...openTasks.map(t => [t.id, t.title])], cur.taskId || '');
  tSel.addEventListener('change', () => { const t = S.get('tasks', tSel.value); if (t && t.areaId && !aSel.value) aSel.value = t.areaId; if (t && num(t.est) && !b) { min = num(t.est); } });
  let done = !!cur.done;
  const extra = b ? h('div', { class: 'btn-row' },
    h('button', { class: 'btn small', type: 'button', onclick: () => { close(); go(`#/odak?mod=custom&dk=${Math.min(180, Math.max(5, Math.round(num(b.min) / 5) * 5))}${b.taskId ? '&gorev=' + b.taskId : ''}${b.areaId ? '&alan=' + b.areaId : ''}`); } }, icon('play'), 'Odakla başla')) : null;
  let sh = null;
  const close = () => sh && sh.close();
  const save = () => {
    const st = parseClock(start.value);
    if (st == null) { start.focus(); toast('Başlangıç saatini gir'); return false; }
    const rec = { day: cur.day, start: st, min: Math.max(5, Math.min(24 * 60 - st, min)), title: str(title.value, 80).trim(), areaId: aSel.value || '', taskId: tSel.value || '', done };
    if (!rec.title && !rec.taskId && !rec.areaId) { title.focus(); toast('Bir ad yaz ya da alan/görev seç'); return false; }
    if (b) S.patch('blocks', b.id, rec); else S.put('blocks', rec);
    rerender();
  };
  sh = sheet({
    title: b ? 'Bloğu düzenle' : 'Yeni blok · ' + fmtDay(cur.day, false),
    body: h('div', { class: 'stack' },
      field('Ne yapacaksın?', title),
      h('div', { class: 'grid2' }, field('Başlangıç', start), field('Süre', stepper(min, { min: 5, max: 720, step: 5, format: v => fmtMin(v) }, v => { min = v; }))),
      field('Alan', aSel),
      field('Görev', tSel, 'İsteğe bağlı. Seçersen bloğun adı görevden gelir.'),
      b ? toggle(done, v => { done = v; }, 'Yapıldı') : null,
      extra),
    actions: [
      b ? { label: 'Sil', kind: 'ghost danger-text', run: () => { S.del('blocks', b.id); rerender(); } } : { label: 'Vazgeç', kind: 'ghost' },
      { label: 'Kaydet', kind: 'primary', run: save }],
  });
}

// Çakışan blokları yan yana sütunlara yerleştir
function layout(list) {
  const out = [];
  let group = [], groupEnd = -1;
  const flush = () => {
    const cols = [];
    for (const b of group) {
      let c = cols.findIndex(end => end <= num(b.start));
      if (c < 0) { c = cols.length; cols.push(0); }
      cols[c] = num(b.start) + num(b.min);
      out.push({ b, col: c });
    }
    for (const o of out.slice(out.length - group.length)) o.n = cols.length;
    group = []; groupEnd = -1;
  };
  for (const b of list) {
    if (group.length && num(b.start) >= groupEnd) flush();
    group.push(b);
    groupEnd = Math.max(groupEnd, num(b.start) + num(b.min));
  }
  if (group.length) flush();
  return out;
}

// Daha önce plan yapılmış en yakın gün (kopyalamak için)
function lastPlannedBefore(day) {
  let best = null;
  for (const b of S.all('blocks')) if (b.day < day && b.day >= addDays(day, -14) && (!best || b.day > best)) best = b.day;
  return best;
}

export function renderDay(ctx) {
  const day = isKey(ctx.args && ctx.args[0]) ? ctx.args[0] : dkey();
  const today = dkey(), isToday = day === today;
  const list = blocksOn(day);
  const sessions = S.all('sessions').filter(x => x.day === day && num(x.start) && num(x.min) > 0);

  // gün seçici: bir hafta
  const ws = weekStart(day);
  const strip = h('div', { class: 'day-strip' },
    h('button', { class: 'icon-btn', 'aria-label': 'Önceki hafta', onclick: () => go('#/gun/' + addDays(day, -7), { replace: true }) }, icon('left')),
    Array.from({ length: 7 }, (_, i) => {
      const k = addDays(ws, i), n = S.all('blocks').filter(b => b.day === k).length;
      return h('button', { class: 'ds-day' + (k === day ? ' on' : '') + (k === today ? ' today' : ''), onclick: () => go('#/gun/' + k, { replace: true }) },
        h('span', { class: 'ds-wd' }, GUN_KISA[parseKey(k).getDay()]), h('b', null, String(parseKey(k).getDate())), h('i', { class: n ? 'has' : '' }));
    }),
    h('button', { class: 'icon-btn', 'aria-label': 'Sonraki hafta', onclick: () => go('#/gun/' + addDays(day, 7), { replace: true }) }, icon('right')));

  // saat aralığı: 07–24, bloklara göre genişler
  let from = 7, to = 24;
  for (const b of list) { from = Math.min(from, Math.floor(num(b.start) / 60)); to = Math.max(to, Math.ceil((num(b.start) + num(b.min)) / 60)); }
  to = Math.min(24, to);
  const top = m => (m - from * 60) * PPM;

  const grid = h('div', { class: 'tl', style: { height: (to - from) * HOUR_PX + 'px' } });
  for (let hr = from; hr < to; hr++) {
    grid.append(h('button', { class: 'tl-hour', style: { top: (hr - from) * HOUR_PX + 'px', height: HOUR_PX + 'px' }, 'aria-label': `${pad(hr)}:00 için blok ekle`, onclick: () => blockSheet(null, { day, start: hr * 60 }) },
      h('span', { class: 'tl-label' }, pad(hr) + ':00')));
  }
  // yapılan odak oturumları: sol kenarda ince şerit
  for (const x of sessions) {
    const d = new Date(num(x.start)), sm = d.getHours() * 60 + d.getMinutes();
    if (sm + num(x.min) <= from * 60) continue;
    grid.append(h('i', { class: 'tl-done', title: `Yapılan: ${fmtMin(x.min)}`, style: { top: top(Math.max(sm, from * 60)) + 'px', height: Math.max(3, num(x.min) * PPM) + 'px' } }));
  }
  for (const { b, col, n } of layout(list)) {
    const short = num(b.min) < 40;
    grid.append(h('div', {
      class: 'tl-block' + (b.done ? ' done' : '') + (short ? ' short' : ''), role: 'button', tabindex: '0',
      style: { top: top(num(b.start)) + 1 + 'px', height: Math.max(22, num(b.min) * PPM - 2) + 'px', left: `calc(var(--tl-left) + (100% - var(--tl-left)) * ${col / n})`, width: `calc((100% - var(--tl-left)) / ${n} - 4px)`, '--bc': blockColor(b) },
      onclick: e => { if (!e.target.closest('.tl-check')) blockSheet(b); },
      onkeydown: e => { if (e.key === 'Enter') blockSheet(b); },
    },
    h('button', { class: 'tl-check', 'aria-label': b.done ? 'Yapılmadı olarak işaretle' : 'Yapıldı olarak işaretle', onclick: () => { S.patch('blocks', b.id, { done: !b.done }); rerender(); } }, b.done ? icon('check') : null),
    h('div', { class: 'tl-text' }, h('b', null, blockTitle(b)), h('span', null, `${clock(num(b.start))}–${clock(num(b.start) + num(b.min))}`))));
  }
  if (isToday) { const m = nowMin(); if (m >= from * 60 && m <= to * 60) grid.append(h('div', { class: 'tl-now', style: { top: top(m) + 'px' } })); }

  // saate konmamış görevler
  const placed = new Set(list.map(b => b.taskId).filter(Boolean));
  const loose = S.all('tasks').filter(t => !t.done && !placed.has(t.id) && ((isToday && t.today) || t.due === day || (isToday && t.due && t.due < day))).slice(0, 12);
  const prev = !list.length ? lastPlannedBefore(day) : null;
  const total = list.reduce((s2, b) => s2 + num(b.min), 0);

  const copyPrev = () => {
    const src = blocksOn(prev);
    for (const b of src) S.put('blocks', { day, start: num(b.start), min: num(b.min), title: b.title || '', areaId: b.areaId || '', taskId: '', done: false });
    toast(`${src.length} blok kopyalandı`, 'ok');
    rerender();
  };
  const clearDay = () => confirmBox('Bu günün planı silinsin mi?', `${list.length} blok silinecek.`, 'Sil', true).then(ok => { if (!ok) return; for (const b of list) S.del('blocks', b.id); rerender(); });

  const view = h('div', { class: 'day-view' },
    strip,
    h('div', { class: 'row-between day-head' },
      h('div', null, h('h2', { class: 'day-title' }, ['Bugün', 'Yarın', 'Dün'].includes(relDay(day)) ? relDay(day) : GUN[parseKey(day).getDay()]), h('div', { class: 'muted small' }, fmtDay(day, false) + (total ? ` · ${fmtMin(total)} planlı` : ''))),
      h('div', { class: 'row gap' },
        !isToday ? h('button', { class: 'btn small ghost', onclick: () => go('#/gun', { replace: true }) }, 'Bugün') : null,
        h('button', { class: 'btn small primary', onclick: () => blockSheet(null, { day }) }, icon('plus'), 'Blok'))),
    prev ? h('button', { class: 'btn ghost wide', onclick: copyPrev }, icon('copy'), prev === addDays(day, -1) ? (isToday ? 'Dünkü planı kopyala' : 'Önceki günün planını kopyala') : `${fmtDay(prev, false)} planını kopyala`) : null,
    loose.length ? h('section', null, sectionTitle('Saate koy'),
      h('div', { class: 'chips' }, loose.map(t => h('button', { class: 'chip', onclick: () => blockSheet(null, { day, taskId: t.id, areaId: t.areaId || '', min: num(t.est) || 60 }) }, icon('plus'), t.title)))) : null,
    grid,
    h('div', { class: 'row-between fine day-foot' },
      h('span', null, sessions.length ? h('span', null, h('i', { class: 'legend-done' }), ' yaptığın odak') : 'Boş bir saate dokununca blok eklenir.'),
      list.length ? h('button', { class: 'btn small ghost', onclick: clearDay }, 'Günü temizle') : null));

  // bugünse şu ana kaydır
  if (isToday) setTimeout(() => { const n = grid.querySelector('.tl-now'); if (n && n.getBoundingClientRect().top > innerHeight * 0.7) n.scrollIntoView({ block: 'center' }); }, 60);
  return view;
}
