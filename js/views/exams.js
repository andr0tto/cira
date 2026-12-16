// Çıra — Denemeler: deneme sınavı sonuçları, ders ders net ve gidişat
// Her deneme satırı aynı zamanda bir soru kaydı (qlog) olarak da yazılır; böylece ders isabetleri,
// haftalık soru sayısı ve konu analizleri denemeleri de kapsar. Deneme silinince bunlar da silinir.
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, relDay, fmtMin, fmtNum, num, str, isKey, norm, parseKey } from '../util.js';
import { sheet, field, input, textarea, chips, multiChips, toast, empty, sectionTitle, columns, confirmBox } from '../ui.js';
import { go, rerender } from '../nav.js';

// "TYT Matematik" → "Matematik" (tür önekini kısalt)
const shortName = (name, tur) => {
  const n = String(name || '');
  return tur && norm(n).startsWith(norm(tur) + ' ') ? n.slice(tur.length + 1) : n;
};
const dersAreas = () => D.areas().filter(a => a.kind === 'ders');
const preselect = tur => (tur && tur !== 'Diğer' ? dersAreas().filter(a => norm(a.name).split(' ').includes(norm(tur))).map(a => a.id) : []);

let trendTur = null;

export function examsList() {
  const all = D.exams();
  const addBtn = h('button', { class: 'btn primary wide', onclick: () => examSheet() }, icon('plus'), 'Deneme ekle');
  if (!all.length) {
    return h('div', null, addBtn, empty('chart', 'Henüz deneme yok', 'Deneme sonucunu ders ders gir; Çıra neti hesaplar, denemeler arasındaki değişimi gösterir. Denemedeki sorular ders isabetlerine ve haftalık soru sayına da eklenir.'));
  }
  const turs = [...new Set(all.map(e => e.tur || 'Diğer'))];
  if (!trendTur || !turs.includes(trendTur)) trendTur = all[0].tur || 'Diğer';
  const trendBox = h('div');
  const drawTrend = () => {
    const xs = all.filter(e => (e.tur || 'Diğer') === trendTur).slice(0, 12).reverse();
    clear(trendBox).append(
      xs.length >= 2
        ? columns(xs.map((e, i) => ({ label: fmtDayShort(e.day), value: Math.round(D.examNet(e) * 100) / 100, hl: i === xs.length - 1 })), { height: 150, fmt: v => fmtNum(v, 1) })
        : h('p', { class: 'fine' }, 'Gidişat grafiği için bu türde en az 2 deneme gerekiyor.'),
      ...(xs.length >= 2 ? [deltaLine(xs)] : []));
  };
  drawTrend();
  return h('div', { class: 'exams' },
    addBtn,
    h('section', { class: 'card' },
      sectionTitle('Toplam net'),
      turs.length > 1 ? chips(turs.map(t => [t, t]), trendTur, v => { trendTur = v || trendTur; drawTrend(); }, 'scroll') : null,
      trendBox),
    h('section', null, sectionTitle('Denemeler'), h('div', { class: 'list' }, all.map(examCard))));
}

function fmtDayShort(k) { const d = parseKey(k); return `${d.getDate()}.${d.getMonth() + 1}`; }

function deltaLine(xs) {
  const last = D.examNet(xs[xs.length - 1]), prev = D.examNet(xs[xs.length - 2]);
  const avg3 = xs.slice(-3).reduce((s, e) => s + D.examNet(e), 0) / Math.min(3, xs.length);
  const d = last - prev;
  return h('p', { class: 'small' },
    `Son deneme: ${fmtNum(last, 2)} net (öncekine göre ${d >= 0 ? '+' : ''}${fmtNum(d, 2)}). Son ${Math.min(3, xs.length)} denemenin ortalaması: ${fmtNum(avg3, 2)}.`,
    h('span', { class: 'fine' }, ' Tek bir deneme gürültülüdür; birkaç denemenin ortalamasına bakmak daha güvenilir.'));
}

function examCard(e) {
  const net = D.examNet(e), total = D.examTotal(e);
  return h('button', { class: 'card exam-card', onclick: () => examSheet(e) },
    h('div', { class: 'row-between' },
      h('div', { class: 'grow' }, h('b', null, e.name || 'Deneme'), h('div', { class: 'muted small' }, [relDay(e.day), e.min ? fmtMin(e.min) : null, `${total} soru`].filter(Boolean).join(' · '))),
      h('span', { class: 'pill' }, e.tur || 'Deneme'),
      h('div', { class: 'exam-net' }, h('b', null, fmtNum(net, 2)), h('span', null, 'net'))),
    (e.rows || []).length ? h('div', { class: 'exam-rows' }, e.rows.map(r => {
      const a = D.areaById(r.areaId);
      const n = D.netOf(num(r.c), num(r.w), a ? num(a.netDiv) : num(r.div, 4));
      return h('span', null, shortName(a ? a.name : r.label, e.tur), ' ', h('b', null, fmtNum(n, 2)));
    })) : null);
}

export function examSheet(ex = null) {
  const ders = dersAreas();
  if (!ders.length) { toast('Önce "Ders" türünde bir alan ekle'); go('#/plan'); return; }
  const last = D.exams()[0];
  const cur = ex || { name: '', tur: last ? last.tur : 'TYT', day: dkey(), min: 0, rows: [], note: '' };
  const vals = new Map((cur.rows || []).map(r => [r.areaId, { c: num(r.c), w: num(r.w), e: num(r.e) }]));
  let tur = cur.tur || 'TYT';
  let sel = (cur.rows || []).length ? cur.rows.map(r => r.areaId).filter(id => D.areaById(id)) : preselect(tur);
  const name = input({ value: cur.name || '', placeholder: 'ör. 3D Yayınları TYT-4', maxLength: 80, autofocus: !ex });
  const dateIn = h('input', { type: 'date', class: 'input', value: cur.day || dkey() });
  const minIn = h('input', { type: 'number', class: 'input', inputMode: 'numeric', min: 0, max: 600, placeholder: 'dk', value: num(cur.min) || '' });
  const note = textarea({ value: cur.note || '', rows: 2, maxLength: 2000, placeholder: 'Not: süre yetti mi, hangi bölümde takıldın? (isteğe bağlı)' });
  const rowsBox = h('div', { class: 'exam-input' });
  const totalOut = h('div', { class: 'net-out' });
  const chipsBox = h('div');

  const calc = () => {
    let net = 0, t = 0;
    for (const id of sel) { const v = vals.get(id) || { c: 0, w: 0, e: 0 }; const a = D.areaById(id); net += D.netOf(v.c, v.w, a ? num(a.netDiv) : 0); t += v.c + v.w + v.e; }
    totalOut.textContent = t ? `Toplam: ${t} soru · ${fmtNum(net, 2)} net` : 'Derslerin doğru / yanlış / boş sayılarını gir';
  };
  const drawRows = () => {
    clear(rowsBox);
    if (!sel.length) { rowsBox.append(h('p', { class: 'fine' }, 'Yukarıdan bu denemedeki dersleri seç.')); calc(); return; }
    rowsBox.append(h('div', { class: 'ex-row ex-head' }, h('span', null, 'Ders'), h('span', null, 'D'), h('span', null, 'Y'), h('span', null, 'B'), h('span', null, 'Net')));
    for (const id of sel) {
      const a = D.areaById(id);
      if (!a) continue;
      const v = vals.get(id) || { c: 0, w: 0, e: 0 };
      vals.set(id, v);
      const out = h('span', { class: 'ex-net' });
      const upd = () => { out.textContent = v.c + v.w + v.e ? fmtNum(D.netOf(v.c, v.w, num(a.netDiv)), 2) : '–'; calc(); };
      const box = k => { const inp = h('input', { type: 'number', class: 'input', inputMode: 'numeric', min: 0, max: 200, value: v[k] || '', 'aria-label': a.name + ' ' + { c: 'doğru', w: 'yanlış', e: 'boş' }[k] }); inp.addEventListener('input', () => { v[k] = Math.max(0, Math.min(200, Math.round(num(inp.value)))); upd(); }); return inp; };
      rowsBox.append(h('div', { class: 'ex-row' }, h('span', { class: 'ex-name' }, shortName(a.name, tur)), box('c'), box('w'), box('e'), out));
      upd();
    }
  };
  const drawChips = () => clear(chipsBox).append(multiChips(ders.map(a => [a.id, a.name]), sel, v => { sel = ders.map(a => a.id).filter(id => v.includes(id)); drawRows(); }));
  const anyValue = () => [...vals.values()].some(v => v.c + v.w + v.e);
  drawChips(); drawRows();

  sheet({
    title: ex ? 'Deneme' : 'Deneme ekle',
    wide: true,
    body: h('div', { class: 'stack' },
      field('Ad', name),
      field('Tür', chips(D.EXAM_TYPES.map(t => [t, t]), tur, v => { tur = v || tur; if (!anyValue()) { sel = preselect(tur); drawChips(); } drawRows(); })),
      h('div', { class: 'grid2' }, field('Tarih', dateIn), field('Süre (dk)', minIn)),
      field('Dersler', chipsBox),
      rowsBox, totalOut,
      field('Not', note),
      h('p', { class: 'fine' }, 'Net, her dersin kendi "yanlış götürme" ayarıyla hesaplanır (Alan › düzenle).')),
    actions: [
      ex ? { label: 'Sil', kind: 'ghost danger-text', run: async () => { if (await confirmBox('Deneme silinsin mi?', (ex.name || 'Deneme') + ' ve ona bağlı soru kayıtları silinecek.', 'Sil', true)) { removeExam(ex.id); rerender(); } else return false; } } : { label: 'Vazgeç', kind: 'ghost' },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          const rows = sel.map(id => { const a = D.areaById(id), v = vals.get(id) || { c: 0, w: 0, e: 0 }; return { areaId: id, label: a ? a.name : '', div: a ? num(a.netDiv) : 0, c: v.c, w: v.w, e: v.e }; }).filter(r => r.c + r.w + r.e > 0);
          if (!rows.length) { toast('En az bir derste sayı gir'); return false; }
          const day = isKey(dateIn.value) ? dateIn.value : dkey();
          const rec = S.put('exams', { ...(ex || {}), name: str(name.value, 80).trim(), tur, day, min: Math.max(0, Math.min(600, Math.round(num(minIn.value)))), rows, note: str(note.value, 2000), at: ex ? ex.at || Date.now() : Date.now() });
          syncExamRecords(rec);
          toast(`Kaydedildi: ${fmtNum(D.examNet(rec), 2)} net`, 'ok');
          rerender();
        },
      }],
  });
}

// Denemeye bağlı soru kayıtlarını ve oturumu yeniden yaz
function syncExamRecords(ex) {
  for (const l of S.all('qlogs').filter(x => x.examId === ex.id)) S.del('qlogs', l.id);
  for (const x of S.all('sessions').filter(x => x.examId === ex.id)) S.del('sessions', x.id);
  const src = 'Deneme' + (ex.name ? ': ' + ex.name : '');
  for (const r of ex.rows) S.put('qlogs', { day: ex.day, areaId: r.areaId, topicId: null, correct: r.c, wrong: r.w, empty: r.e, min: 0, source: str(src, 80), examId: ex.id });
  if (ex.min) S.put('sessions', { day: ex.day, start: parseKey(ex.day).getTime() + 12 * 36e5, min: ex.min, areaId: null, topicId: null, kind: 'deneme', focus: 0, note: src, examId: ex.id });
}
function removeExam(id) {
  for (const l of S.all('qlogs').filter(x => x.examId === id)) S.del('qlogs', l.id);
  for (const x of S.all('sessions').filter(x => x.examId === id)) S.del('sessions', x.id);
  S.del('exams', id);
}
