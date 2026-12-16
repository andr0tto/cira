// Çıra — "Ekle" menüsü: her türlü kaydı tek yerden ekle
import * as S from '../store.js';
import { h, icon, dkey, str, isKey, parseKey } from '../util.js';
import { sheet, field, input, stepper, toast } from '../ui.js';
import { taskSheet, qlogSheet, mistakeSheet, areaSheet, areaTopicPicker } from './common.js';
import { goalSheet } from './plan.js';
import { examSheet } from './exams.js';
import { newNote } from './notebook.js';
import { rerender } from '../nav.js';

const ITEMS = [
  ['gorev', 'plus', 'Görev', 'Yapılacak bir iş', () => taskSheet(null, { due: dkey() })],
  ['yaptim', 'check', 'Yaptığım bir iş', 'Zamanlayıcısız, sonradan kayıt', () => doneSheet()],
  ['soru', 'question', 'Soru kaydı', 'Doğru / yanlış / boş', () => qlogSheet()],
  ['deneme', 'chart', 'Deneme', 'Ders ders net', () => examSheet()],
  ['hedef', 'target', 'Hedef', 'Ölçülebilir ya da adımlı', () => goalSheet()],
  ['alan', 'plan', 'Ders / proje / alan', 'Yeni bir çalışma alanı', () => areaSheet()],
  ['hata', 'mistake', 'Hata', 'Hata Defteri\'ne', () => mistakeSheet()],
  ['not', 'pen', 'Not', 'Deftere', () => newNote('not')],
];

export function addSheet() {
  sheet({
    title: 'Ekle',
    body: close => h('div', { class: 'add-grid' }, ITEMS.map(([id, ic, label, sub, run]) =>
      h('button', { class: 'add-item', onclick: () => { close(); setTimeout(run, 230); } }, icon(ic), h('b', null, label), h('span', null, sub)))),
  });
}

// Zamanlayıcı kullanmadan yapılan bir işi kaydet: bitmiş görev + (süre verildiyse) oturum
export function doneSheet(defaults = {}) {
  const title = input({ placeholder: 'Ne yaptın? ör. Paragraf kitabından 2 test', maxLength: 160, autofocus: true });
  const pick = areaTopicPicker(defaults.areaId || null, defaults.topicId || null);
  let min = 0;
  const dateIn = h('input', { type: 'date', class: 'input', value: dkey(), max: dkey() });
  sheet({
    title: 'Yaptığım bir iş',
    body: h('div', { class: 'stack' },
      field('Ne yaptın?', title),
      h('div', { class: 'grid2' }, field('Alan', pick.area), field('Konu', pick.topicWrap)),
      h('div', { class: 'grid2' }, field('Süre', stepper(0, { min: 0, max: 600, step: 5, format: v => (v ? v + ' dk' : 'Belirtme') }, v => { min = v; })), field('Tarih', dateIn)),
      h('p', { class: 'fine' }, 'Süre girersen haftalık odak süresine eklenir. Soru çözdüysen "Soru kaydı" daha ayrıntılı tutar.')),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Kaydet', kind: 'primary', run: () => {
        const v = str(title.value, 160).trim();
        if (!v) { title.focus(); return false; }
        const day = isKey(dateIn.value) && dateIn.value <= dkey() ? dateIn.value : dkey();
        const at = day === dkey() ? Date.now() : parseKey(day).getTime() + 18 * 36e5;
        const t = S.put('tasks', { title: v, first: '', areaId: pick.areaId, topicId: pick.topicId, est: 0, actual: min, due: day, today: false, done: true, doneAt: at, logged: true });
        if (min > 0) S.put('sessions', { day, start: at - min * 60000, min, areaId: pick.areaId, topicId: pick.topicId, taskId: t.id, kind: 'kayit', focus: 0, note: v });
        toast('Kaydedildi', 'ok');
        rerender();
      },
    }],
  });
}

