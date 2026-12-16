// Çıra — Defter: notlar, günlük, zaman kapsülü, park alanı
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, relDay, fmtDay, str, isKey, diffDays, norm, debounce } from '../util.js';
import { chips, input, textarea, toast, empty, confirmBox, sheet, field, sectionTitle } from '../ui.js';
import { taskSheet } from './common.js';
import { go, goBack, rerender, replaceHash } from '../nav.js';

const FILTERS = [['hepsi', 'Hepsi'], ['not', 'Notlar'], ['gunluk', 'Günlük'], ['kapsul', 'Kapsüller'], ['park', 'Park alanı']];

const isLocked = n => n.kind === 'kapsul' && isKey(n.openAt) && n.openAt > dkey();

export function renderNotebook(ctx) {
  if (ctx.q.yeni) { setTimeout(() => newNote(ctx.q.yeni), 0); replaceHash('#/defter'); }
  let filter = sessionStorage.getItem('cira-defter-f') || 'hepsi';
  let query = '';
  const list = h('div', { class: 'list' });
  const draw = () => {
    clear(list);
    let notes = S.all('notes').filter(n => n.kind !== 'kaygi' || filter === 'hepsi');
    if (filter !== 'hepsi') notes = notes.filter(n => n.kind === filter || (filter === 'not' && (n.kind === 'haftalik' || n.kind === 'kaygi')));
    if (query) { const q = norm(query); notes = notes.filter(n => !isLocked(n) && norm((n.title || '') + ' ' + (n.text || '')).includes(q)); }
    notes.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b._u).localeCompare(String(a._u)));
    if (!notes.length) { list.append(empty('book', query ? 'Sonuç yok' : 'Defter boş', query ? '' : 'Not, günlük, kendine gelecekte açılacak bir mektup… Hepsi yalnızca senin cihazlarında.')); return; }
    for (const n of notes) list.append(noteCard(n));
  };
  draw();
  const search = input({ type: 'search', placeholder: 'Defterde ara', oninput: debounce(() => { query = search.value; draw(); }, 150) });
  return h('div', null,
    h('div', { class: 'row gap' }, search),
    chips(FILTERS, filter, v => { filter = v || 'hepsi'; sessionStorage.setItem('cira-defter-f', filter); draw(); }, 'scroll'),
    h('div', { class: 'quick' },
      h('button', { class: 'q-btn', onclick: () => newNote('not') }, icon('pen'), 'Not'),
      h('button', { class: 'q-btn', onclick: () => newNote('gunluk') }, icon('calendar'), 'Günlük'),
      h('button', { class: 'q-btn', onclick: () => newNote('kapsul') }, icon('lock'), 'Kapsül'),
      h('button', { class: 'q-btn', onclick: () => newNote('park') }, icon('pin'), 'Park')),
    list);
}

function noteCard(n) {
  const locked = isLocked(n);
  const kindLabel = D.NOTE_KINDS[n.kind] || 'Not';
  return h('a', { href: '#/not/' + n.id, class: 'card note-card k-' + n.kind + (locked ? ' locked' : '') },
    h('div', { class: 'row-between' }, h('span', { class: 'pill small' }, kindLabel), h('span', { class: 'muted small' }, n.pinned ? '📌 ' : '', relDay(n.day || dkey()))),
    locked ? h('div', { class: 'capsule' }, icon('lock'), h('div', null, h('b', null, n.title || 'Zaman kapsülü'), h('div', { class: 'muted small' }, `${fmtDay(n.openAt, false)} tarihinde açılacak · ${diffDays(dkey(), n.openAt)} gün`)))
      : h('div', null, n.title ? h('h3', null, n.title) : null, h('p', { class: 'note-preview' }, (n.text || '').slice(0, 220))));
}

export function newNote(kind = 'not') {
  if (kind === 'kapsul') return capsuleSheet();
  const n = S.put('notes', { kind, title: kind === 'gunluk' ? fmtDay(dkey()) : '', text: '', day: dkey(), pinned: false });
  go('#/not/' + n.id + '?yeni=1');
}

function capsuleSheet() {
  const title = input({ placeholder: 'Başlık (ör. Sınavdan sonraki bana)', maxLength: 120 });
  const text = textarea({ rows: 6, placeholder: 'Bugün ne hissediyorsun, neyi umuyorsun? Kapsül açılana kadar bu metni sen de göremeyeceksin.', maxLength: 20000 });
  const dateIn = h('input', { type: 'date', class: 'input', min: dkey(), value: '' });
  sheet({
    title: 'Zaman kapsülü',
    body: h('div', { class: 'stack' }, field('Başlık', title), field('Mektup', text), field('Ne zaman açılsın?', dateIn, 'Kapsül, bu tarihe kadar kilitli kalır (içerik cihazda saklanır; bu bir şifreleme değil, sabır kilididir).')),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Kapsülü kapat', kind: 'primary', run: () => {
        if (!text.value.trim() || !isKey(dateIn.value) || dateIn.value <= dkey()) { toast('Mektup ve gelecekte bir tarih gerekli'); return false; }
        S.put('notes', { kind: 'kapsul', title: str(title.value, 120), text: str(text.value, 20000), openAt: dateIn.value, day: dkey(), pinned: false });
        toast('Kapsül kapandı. ' + fmtDay(dateIn.value, false) + ' tarihinde görüşürüz.', 'ok');
        rerender();
      },
    }],
  });
}

export function renderNote(ctx) {
  const n = S.get('notes', ctx.args[0]);
  if (!n) return empty('book', 'Not bulunamadı', '', h('a', { href: '#/defter', class: 'btn' }, 'Deftere dön'));
  ctx.setTitle(D.NOTE_KINDS[n.kind] || 'Not');
  if (isLocked(n)) {
    return h('div', { class: 'card capsule-big' }, icon('lock'), h('h2', null, n.title || 'Zaman kapsülü'), h('p', { class: 'muted' }, `${fmtDay(n.openAt)} tarihinde açılacak.`), h('p', { class: 'fine' }, `Kapatıldığı gün: ${fmtDay(n.day, false)}`),
      h('button', { class: 'btn ghost danger-text', onclick: async () => { if (await confirmBox('Kapsül açılmadan silinsin mi?', 'İçeriğini görmeden silinecek.', 'Sil', true)) { S.del('notes', n.id); goBack('#/defter'); } } }, icon('trash'), 'Sil'));
  }
  const title = input({ value: n.title || '', placeholder: 'Başlık', maxLength: 120, class: 'input title-input' });
  const text = textarea({ value: n.text || '', placeholder: n.kind === 'gunluk' ? 'Bugün nasıl geçti? Ne iyi gitti, ne zorladı?' : 'Yaz…', rows: 12, maxLength: 50000, class: 'input note-text', autofocus: !!ctx.q.yeni });
  const status = h('span', { class: 'fine' }, '');
  const save = debounce(() => {
    const cur = S.get('notes', n.id);
    if (!cur) return;
    if (cur.title === title.value && cur.text === text.value) return;
    S.patch('notes', n.id, { title: str(title.value, 120), text: str(text.value, 50000) });
    status.textContent = 'Kaydedildi';
    setTimeout(() => { status.textContent = ''; }, 1200);
  }, 500);
  title.addEventListener('input', save);
  text.addEventListener('input', save);
  ctx.onLeave(() => {
    const cur = S.get('notes', n.id);
    if (!cur) return;
    if (cur.title !== title.value || cur.text !== text.value) S.patch('notes', n.id, { title: str(title.value, 120), text: str(text.value, 50000) });
    else if (!cur.title && !cur.text && ctx.q.yeni) S.del('notes', n.id); // boş yeni notu bırakma
  });
  if (n.kind === 'kapsul' && n.openAt && !n.openedAt) S.patch('notes', n.id, { openedAt: Date.now() });

  return h('div', { class: 'note-edit' },
    n.kind === 'kapsul' ? h('div', { class: 'card fresh' }, h('b', null, 'Kapsül açıldı.'), h('p', { class: 'muted small' }, `${fmtDay(n.day, false)} tarihinde yazdın.`)) : null,
    title, text,
    h('div', { class: 'row-between' }, status, h('div', { class: 'row gap' },
      h('button', { class: 'btn small', onclick: () => { S.patch('notes', n.id, { pinned: !n.pinned }); rerender(); } }, icon('pin'), n.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'),
      n.kind === 'park' ? h('button', { class: 'btn small', onclick: () => taskSheet(null, { due: null, title: str(text.value, 160) }) }, icon('plus'), 'Göreve çevir') : null,
      h('button', { class: 'btn small ghost danger-text', onclick: async () => { if (await confirmBox('Not silinsin mi?', '', 'Sil', true)) { S.del('notes', n.id); goBack('#/defter'); } } }, icon('trash'), 'Sil'))));
}
