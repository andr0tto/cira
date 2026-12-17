// Çıra — ekranlar arası ortak parçalar (görev satırı, kayıt formları)
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, addDays, relDay, fmtMin, num, str, hhmm, isKey, vibrate, uid } from '../util.js';
import { sheet, field, input, textarea, select, chips, rating, stepper, toggle, toast, burstFrom, confirmBox, dot, closeAllSheets } from '../ui.js';
import { go, goBack, rerender } from '../nav.js';

// Pusula › Kazanımlar listesine bir satır ekle
export function addWin(text) {
  const pu = S.single('pusula');
  S.setSingle('pusula', { ...pu, wins: [...(pu.wins || []), { id: uid(6), text: str(text, 200), day: dkey() }].slice(-300) });
}
// Görevin soru hedefine ilerleme ekle
export function addTaskQuestions(taskId, n) {
  const t = taskId ? S.get('tasks', taskId) : null;
  if (!t || !n) return null;
  return S.patch('tasks', t.id, { qDone: Math.max(0, num(t.qDone) + n) });
}
export const focusLink = t => '#/odak?gorev=' + t.id + (num(t.qTarget) > 0 ? '&tur=soru' : '');

// ---------- seçim listeleri ----------
export function areaOptions(withNone = true, onlyDers = false) {
  const opts = D.areas().filter(a => !onlyDers || a.kind === 'ders').map(a => [a.id, a.name]);
  return withNone ? [['', '— Alan yok —'], ...opts] : opts;
}
export function topicSelect(areaId, value) {
  const opts = areaId ? D.topicsOf(areaId).map(t => [t.id, t.name]) : [];
  return select([['', opts.length ? '— Konu seç (isteğe bağlı) —' : '— Bu alanda konu yok —'], ...opts], value || '');
}
// Alan seçilince konu listesini yenileyen ikili
export function areaTopicPicker(areaId, topicId, { onlyDers = false } = {}) {
  const aSel = select(areaOptions(!onlyDers, onlyDers), areaId || (onlyDers ? (D.areas().find(a => a.kind === 'ders') || {}).id : '') || '');
  const tWrap = h('div');
  let tSel = topicSelect(aSel.value, topicId);
  tWrap.append(tSel);
  aSel.addEventListener('change', () => { tSel = topicSelect(aSel.value, ''); clear(tWrap).append(tSel); });
  return { area: aSel, topicWrap: tWrap, get areaId() { return aSel.value || null; }, get topicId() { return tSel.value || null; } };
}

export function areaLabel(areaId) {
  const a = D.areaById(areaId);
  return a ? h('span', { class: 'meta-area' }, dot(D.safeColor(a.color)), a.name) : null;
}

// ---------- görevler ----------
export function taskRow(t, { showArea = true } = {}) {
  const a = D.areaById(t.areaId);
  const meta = [];
  if (showArea && a) meta.push(areaLabel(a.id));
  if (num(t.qTarget)) meta.push(h('span', { class: 'q-meta' + (num(t.qDone) >= num(t.qTarget) ? ' ok' : '') }, `${num(t.qDone)}/${num(t.qTarget)} soru`));
  if (num(t.est)) meta.push(h('span', null, (num(t.actual) ? fmtMin(t.actual) + ' / ' : '') + fmtMin(t.est)));
  else if (num(t.actual)) meta.push(h('span', null, fmtMin(t.actual)));
  if (t.due && !t.done) meta.push(h('span', { class: t.due < dkey() ? 'late' : '' }, relDay(t.due)));
  const check = h('button', { class: 'check' + (t.done ? ' on' : ''), 'aria-label': t.done ? 'Tamamlanmadı yap' : 'Tamamlandı', onclick: e => { e.stopPropagation(); toggleTask(t, check); } }, icon('check'));
  return h('div', { class: 'task' + (t.done ? ' done' : ''), onclick: () => taskSheet(t) },
    check,
    h('div', { class: 'task-main' },
      h('div', { class: 'task-title' }, t.title),
      t.first && !t.done ? h('div', { class: 'task-first' }, icon('right'), t.first) : null,
      meta.length ? h('div', { class: 'task-meta' }, meta) : null),
    t.done ? null : h('button', { class: 'icon-btn play', 'aria-label': 'Bu görevle odak başlat', onclick: e => { e.stopPropagation(); go(focusLink(t)); } }, icon('play')));
}

function toggleTask(t, btn) {
  if (t.done) { S.patch('tasks', t.id, { done: false, doneAt: null }); rerender(); return; }
  btn.classList.add('on');
  burstFrom(btn);
  vibrate([10, 30, 10]);
  S.patch('tasks', t.id, { done: true, doneAt: Date.now() });
  setTimeout(() => {
    rerender();
    if (num(t.est) > 0 && !num(t.actual)) askActual(t);
  }, 420);
}

// Planlama yanılgısını ölçmek için: tahmin vardı ama süre kaydedilmediyse sor
function askActual(t) {
  let v = num(t.est);
  const st = stepper(v, { min: 5, max: 600, step: 5, suffix: 'dk' }, x => { v = x; });
  sheet({
    title: 'Ne kadar sürdü?',
    body: h('div', { class: 'stack' }, h('p', { class: 'muted' }, `Tahminin ${fmtMin(t.est)} idi. Yaklaşık gerçek süreyi girersen Çıra kişisel tahmin çarpanını hesaplar.`), st),
    actions: [{ label: 'Atla', kind: 'ghost' }, { label: 'Kaydet', kind: 'primary', run: () => { S.patch('tasks', t.id, { actual: v }); } }],
  });
}

export function taskSheet(t = null, defaults = {}) {
  const cur = t || { title: defaults.title || '', areaId: defaults.areaId || null, topicId: defaults.topicId || null, goalId: defaults.goalId || null, est: 25, due: defaults.due !== undefined ? defaults.due : dkey(), today: false, first: '', done: false, actual: 0, qTarget: 0, qDone: 0 };
  const title = input({ value: cur.title, placeholder: 'Ne yapılacak?', maxLength: 160, autofocus: !t });
  const first = input({ value: cur.first || '', placeholder: 'ör. Kitabı aç, ilk örneği oku', maxLength: 200 });
  const pick = areaTopicPicker(cur.areaId, cur.topicId);
  let est = num(cur.est, 25);
  const estEl = stepper(est, { min: 0, max: 600, step: 5, format: v => (v ? v + ' dk' : 'Yok') }, v => { est = v; });
  let qTarget = num(cur.qTarget);
  const qEl = stepper(qTarget, { min: 0, max: 1000, step: 5, format: v => (v ? v + ' soru' : 'Yok') }, v => { qTarget = v; });
  let due = cur.due || null;
  const dateIn = h('input', { type: 'date', class: 'input', value: due || '', onchange: () => { due = dateIn.value || null; dueChips.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); } });
  const dueVal = () => (due === dkey() ? 'bugun' : due === addDays(dkey(), 1) ? 'yarin' : due ? 'tarih' : 'yok');
  const dueChips = chips([['bugun', 'Bugün'], ['yarin', 'Yarın'], ['yok', 'Tarihsiz']], dueVal(), v => {
    due = v === 'bugun' ? dkey() : v === 'yarin' ? addDays(dkey(), 1) : null;
    dateIn.value = due || '';
  });
  let pinned = !!cur.today;
  const goals = S.all('goals').filter(g => !g.done);
  const goalSel = goals.length ? select([['', '— Hedefe bağlama —'], ...goals.map(g => [g.id, g.title])], cur.goalId || '') : null;
  sheet({
    title: t ? 'Görevi düzenle' : 'Yeni görev',
    body: h('div', { class: 'stack' },
      field('Görev', title),
      field('İlk adım', first, '2 dakikada yapılabilecek kadar küçük bir başlangıç. İsteğe bağlı.'),
      h('div', { class: 'grid2' }, field('Alan', pick.area), field('Konu', pick.topicWrap)),
      h('div', { class: 'grid2' }, field('Tahmini süre', estEl), field('Soru hedefi', qEl)),
      t && num(t.qTarget) ? h('div', { class: 'row gap' }, h('span', { class: 'muted small grow' }, `Şu ana kadar ${num(t.qDone)} / ${num(t.qTarget)} soru`),
        h('button', { type: 'button', class: 'btn small', onclick: () => { closeAllSheets(); qlogSheet({ areaId: t.areaId, topicId: t.topicId, taskId: t.id }); } }, icon('plus'), 'Soru gir'),
        h('button', { type: 'button', class: 'btn small', onclick: () => { closeAllSheets(); go(focusLink(t)); } }, icon('play'), 'Sayaçla çöz')) : null,
      field('Ne zaman?', h('div', { class: 'stack-s' }, dueChips, dateIn)),
      goalSel ? field('Hedef', goalSel) : null,
      toggle(pinned, v => { pinned = v; }, 'Tarihten bağımsız olarak Bugün listesinde tut')),
    actions: [
      t ? { label: 'Sil', kind: 'ghost danger-text', run: async () => { if (await confirmBox('Görev silinsin mi?', t.title, 'Sil', true)) { S.del('tasks', t.id); rerender(); } else return false; } } : { label: 'Vazgeç', kind: 'ghost' },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          const v = str(title.value, 160).trim();
          if (!v) { title.focus(); title.classList.add('shake'); setTimeout(() => title.classList.remove('shake'), 400); return false; }
          const fresh = t ? S.get('tasks', t.id) || cur : cur;
          S.put('tasks', { ...fresh, title: v, first: str(first.value, 200).trim(), areaId: pick.areaId, topicId: pick.topicId, est, qTarget, qDone: num(fresh.qDone), due: isKey(due) ? due : null, today: pinned, goalId: goalSel ? goalSel.value || null : cur.goalId || null });
          rerender();
        },
      }],
  });
}

// ---------- günlük check-in ----------
export function checkinSheet() {
  const k = dkey();
  const cur = S.get('checkins', k) || { id: k, sleep: 7, energy: 0, mood: 0, med: null, medAt: '', note: '' };
  const prof = D.profile();
  let sleep = num(cur.sleep, 7), energy = num(cur.energy), mood = num(cur.mood), med = cur.med;
  const medAt = h('input', { type: 'time', class: 'input', value: cur.medAt || hhmm() });
  const note = input({ value: cur.note || '', placeholder: 'İsteğe bağlı kısa not', maxLength: 200 });
  sheet({
    title: 'Bugün nasılsın?',
    body: h('div', { class: 'stack' },
      field('Dün gece kaç saat uyudun?', stepper(sleep, { min: 0, max: 14, step: 0.5, suffix: 'sa' }, v => { sleep = v; })),
      field('Enerji', rating(energy, v => { energy = v; }, ['Çok düşük', 'Düşük', 'Orta', 'İyi', 'Yüksek'])),
      field('Ruh hâli', rating(mood, v => { mood = v; }, ['Çok kötü', 'Kötü', 'Orta', 'İyi', 'Çok iyi'])),
      prof.medTrack ? field(prof.medName ? `${prof.medName} alındı mı?` : 'İlacını aldın mı?', h('div', { class: 'stack-s' },
        chips([[true, 'Evet'], [false, 'Hayır / bugün yok']], med, v => { med = v; }), medAt)) : null,
      field('Not', note),
      h('p', { class: 'fine' }, 'Bu bilgiler yalnızca cihazlarında kalır. Gidişat ekranında örüntüleri görmen için kullanılır.')),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Kaydet', kind: 'primary', run: () => {
        S.put('checkins', { id: k, sleep, energy, mood, med: prof.medTrack ? med : null, medAt: prof.medTrack && med ? medAt.value : '', note: str(note.value, 200) });
        rerender();
      },
    }],
  });
}

// ---------- soru kaydı ----------
export function qlogSheet(defaults = {}) {
  const dersAreas = D.areas().filter(a => a.kind === 'ders');
  if (!dersAreas.length) { toast('Önce "Ders" türünde bir alan ekle'); go('#/plan'); return; }
  const pick = areaTopicPicker(defaults.areaId, defaults.topicId, { onlyDers: true });
  const numIn = (v, label) => h('label', { class: 'num-field' }, h('span', null, label), h('input', { type: 'number', inputMode: 'numeric', min: 0, max: 999, class: 'input', value: v }));
  const fC = numIn('', 'Doğru'), fW = numIn('', 'Yanlış'), fE = numIn('', 'Boş');
  const [c, w, e] = [fC, fW, fE].map(f => f.querySelector('input'));
  const minIn = h('input', { type: 'number', inputMode: 'numeric', min: 0, max: 600, class: 'input', placeholder: 'dk' });
  const src = input({ placeholder: 'Kaynak (ör. 3D TYT deneme 4)', maxLength: 80 });
  const dateIn = h('input', { type: 'date', class: 'input', value: dkey() });
  const out = h('div', { class: 'net-out' });
  const calc = () => {
    const a = D.areaById(pick.areaId), div = a ? num(a.netDiv) : 0;
    const C = num(c.value), W = num(w.value), E = num(e.value), T = C + W + E;
    clear(out).append(T ? `${T} soru · Net ${D.netOf(C, W, div).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}${div ? ` (${div} yanlış 1 doğruyu götürür)` : ''} · İsabet %${Math.round((C / T) * 100)}` : 'Doğru / yanlış / boş sayılarını gir');
  };
  [c, w, e].forEach(x => x.addEventListener('input', calc));
  pick.area.addEventListener('change', calc);
  calc();
  sheet({
    title: 'Soru kaydı',
    body: h('div', { class: 'stack' },
      h('div', { class: 'grid2' }, field('Ders', pick.area), field('Konu', pick.topicWrap)),
      h('div', { class: 'grid3' }, fC, fW, fE),
      out,
      h('div', { class: 'grid2' }, field('Süre', minIn), field('Tarih', dateIn)),
      field('Kaynak', src)),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Kaydet', kind: 'primary', run: () => {
        const C = Math.max(0, num(c.value)), W = Math.max(0, num(w.value)), E = Math.max(0, num(e.value));
        if (!pick.areaId || C + W + E === 0) { toast('Ders ve en az bir sayı gir'); return false; }
        const day = isKey(dateIn.value) ? dateIn.value : dkey();
        S.put('qlogs', { day, areaId: pick.areaId, topicId: pick.topicId, correct: C, wrong: W, empty: E, min: Math.max(0, num(minIn.value)), source: str(src.value, 80), taskId: defaults.taskId || null, at: Date.now() });
        if (num(minIn.value) > 0) S.put('sessions', { day, start: Date.now() - num(minIn.value) * 60000, min: num(minIn.value), areaId: pick.areaId, topicId: pick.topicId, kind: 'soru', focus: 0, note: 'Soru kaydından', taskId: defaults.taskId || null });
        if (defaults.taskId) { const tk = addTaskQuestions(defaults.taskId, C + W + E); if (tk && num(minIn.value) > 0) S.patch('tasks', tk.id, { actual: num(tk.actual) + num(minIn.value) }); }
        toast(W ? `Kaydedildi. ${W} yanlışı Hata Defteri'ne ekleyebilirsin.` : 'Kaydedildi', 'ok');
        rerender();
      },
    }],
  });
}

// ---------- hata defteri ----------
export function mistakeSheet(m = null, defaults = {}) {
  const cur = m || { areaId: defaults.areaId, topicId: defaults.topicId, what: '', cause: 'bilgi', sure: 1, lesson: '', source: '', solved: false };
  const pick = areaTopicPicker(cur.areaId, cur.topicId, { onlyDers: true });
  const what = textarea({ value: cur.what, placeholder: 'Soru neydi, ne yaptın, doğrusu ne?', maxLength: 2000, autofocus: !m });
  const lesson = textarea({ value: cur.lesson || '', placeholder: 'Bir dahakine ne yapacağım?', rows: 2, maxLength: 1000 });
  const source = input({ value: cur.source || '', placeholder: 'Kaynak / soru no', maxLength: 80 });
  let cause = cur.cause || 'bilgi', sure = num(cur.sure, 1);
  sheet({
    title: m ? 'Hata kaydı' : 'Hata Defteri\'ne ekle',
    body: h('div', { class: 'stack' },
      h('div', { class: 'grid2' }, field('Ders', pick.area), field('Konu', pick.topicWrap)),
      field('Ne oldu?', what),
      field('Neden oldu?', chips(Object.entries(D.CAUSES), cause, v => { cause = v; })),
      field('Cevabından ne kadar emindin?', chips([[0, 'Emin değildim'], [1, 'Biraz'], [2, 'Çok emindim']], sure, v => { sure = v; }), 'Emin olduğun yanlışlar, doğrusu gösterilince daha kolay düzelir (aşırı düzeltme etkisi).'),
      field('Ders', lesson),
      field('Kaynak', source),
      m && m.next ? h('p', { class: 'fine' }, `Sonraki tekrar: ${relDay(m.next)}`) : h('p', { class: 'fine' }, 'Bu hata yarın tekrar listene gelecek: soruyu çözüme bakmadan yeniden dene.')),
    actions: [
      m ? { label: 'Sil', kind: 'ghost danger-text', run: async () => { if (await confirmBox('Hata kaydı silinsin mi?', '', 'Sil', true)) { S.del('mistakes', m.id); rerender(); } else return false; } } : { label: 'Vazgeç', kind: 'ghost' },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          if (!pick.areaId || !what.value.trim()) { toast('Ders ve "Ne oldu?" gerekli'); return false; }
          S.put('mistakes', { ...cur, areaId: pick.areaId, topicId: pick.topicId, what: str(what.value, 2000), lesson: str(lesson.value, 1000), source: str(source.value, 80), cause, sure, day: cur.day || dkey(), level: num(cur.level), next: cur.next || addDays(dkey(), 1) });
          rerender();
        },
      }],
  });
}

// ---------- tekrar puanlama ----------
export function reviewButtons(onRate) {
  return h('div', { class: 'review-btns' },
    [[0, 'Unuttum'], [1, 'Zor'], [2, 'İyi'], [3, 'Kolay']].map(([r, l]) =>
      h('button', { class: 'btn small r' + r, onclick: e => { burstFrom(e.currentTarget); onRate(r); } }, l)));
}
export function rateTopic(t, r) {
  const nx = D.nextReview(t.level, r);
  const status = r >= 2 && nx.level >= 5 ? 'tamam' : t.status === 'yeni' || t.status === 'calisiliyor' ? 'tekrar' : t.status;
  S.patch('topics', t.id, { level: nx.level, next: nx.next, status, lastReview: dkey(), conf: Math.max(num(t.conf), r + 1) });
  toast(`Sonraki tekrar: ${relDay(nx.next)} (${nx.days} gün)`, 'ok');
}
export function rateMistake(m, r) {
  const nx = D.nextReview(m.level, r);
  const solved = r === 3 && num(m.level) >= 2;
  S.patch('mistakes', m.id, { level: nx.level, next: solved ? null : nx.next, solved, lastReview: dkey() });
  toast(solved ? 'Hata kapandı: üst üste doğru çözdün.' : `Sonraki tekrar: ${relDay(nx.next)}`, 'ok');
}

// ---------- konu ----------
export function topicSheet(t) {
  const name = input({ value: t.name, maxLength: 120 });
  const note = textarea({ value: t.note || '', placeholder: 'Açıklayamadığın yerler, formüller, kaynak sayfaları…', maxLength: 5000 });
  let status = t.status || 'yeni', conf = num(t.conf), weak = !!t.weak;
  const todoList = h('div', { class: 'list todo-list' });
  const drawTodos = () => {
    const cur = (S.get('topics', t.id) || t).todos || [];
    clear(todoList).append(...cur.map(td => h('div', { class: 'todo' + (td.done ? ' done' : '') },
      h('button', { type: 'button', class: 'check' + (td.done ? ' on' : ''), 'aria-label': 'İşaretle', onclick: e => { if (!td.done) burstFrom(e.currentTarget); setTodos(cur.map(x => (x.id === td.id ? { ...x, done: !x.done } : x))); } }, icon('check')),
      h('span', { class: 'grow' }, td.text),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Sil', onclick: () => setTodos(cur.filter(x => x.id !== td.id)) }, icon('x')))));
  };
  const setTodos = list => { S.patch('topics', t.id, { todos: list.slice(0, 50) }); drawTodos(); };
  const todoIn = input({ placeholder: 'ör. Fasikül 3\'ü bitir, 20 soru çöz', maxLength: 160 });
  const addTodo = () => { const v = str(todoIn.value, 160).trim(); if (!v) return; setTodos([...((S.get('topics', t.id) || t).todos || []), { id: uid(6), text: v, done: false }]); todoIn.value = ''; todoIn.focus(); };
  todoIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addTodo(); } });
  drawTodos();
  const reviewBox = h('div', { class: 'card inset' },
    h('div', { class: 'row-between' }, h('b', null, 'Tekrar'), h('span', { class: 'muted' }, t.next ? `Sıradaki: ${relDay(t.next)}` : 'Planlanmadı')),
    h('p', { class: 'fine' }, 'Önce kitaba bakmadan hatırlamaya çalış, sonra dürüstçe puanla.'),
    reviewButtons(r => { rateTopic(S.get('topics', t.id) || t, r); ui.close(); rerender(); }));
  const ui = sheet({
    title: 'Konu',
    body: h('div', { class: 'stack' },
      field('Ad', name),
      field('Durum', chips(Object.entries(D.TOPIC_STATUS).map(([k, v]) => [k, v.label]), status, v => { status = v; })),
      toggle(weak, v => { weak = v; }, 'Bu konuda eksiğim var'),
      field('Kendine güvenin', rating(conf, v => { conf = v; })),
      field('Yapılacaklar', h('div', { class: 'stack-s' }, todoList, h('div', { class: 'row gap' }, todoIn, h('button', { type: 'button', class: 'btn small', onclick: addTodo }, 'Ekle')))),
      field('Notlar', note),
      reviewBox,
      h('div', { class: 'row gap' },
        h('button', { class: 'btn small', onclick: () => { ui.close(); go(`#/odak?alan=${t.areaId}&konu=${t.id}`); } }, icon('play'), 'Odak başlat'),
        h('button', { class: 'btn small', onclick: () => { ui.close(); qlogSheet({ areaId: t.areaId, topicId: t.id }); } }, icon('question'), 'Soru gir'),
        h('button', { class: 'btn small', onclick: () => { ui.close(); mistakeSheet(null, { areaId: t.areaId, topicId: t.id }); } }, icon('mistake'), 'Hata ekle'))),
    actions: [
      { label: 'Sil', kind: 'ghost danger-text', run: async () => { if (await confirmBox('Konu silinsin mi?', t.name, 'Sil', true)) { S.del('topics', t.id); rerender(); } else return false; } },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          const fresh = S.get('topics', t.id) || t;
          const patch = { name: str(name.value, 120).trim() || t.name, status, conf, weak, note: str(note.value, 5000) };
          if (status !== 'yeni' && !fresh.next) { patch.next = addDays(dkey(), 1); patch.level = 0; }
          S.patch('topics', t.id, patch);
          rerender();
        },
      }],
  });
}

// ---------- alan ----------
export function areaSheet(a = null) {
  const cur = a || { name: '', kind: 'ders', color: D.COLORS[D.areas(true).length % D.COLORS.length], netDiv: D.profile().netDiv };
  const name = input({ value: cur.name, placeholder: 'ör. TYT Matematik, Gitar, Mobil uygulama', maxLength: 60, autofocus: !a });
  let kind = cur.kind, color = D.safeColor(cur.color), netDiv = a && a.kind === 'ders' ? num(cur.netDiv) : num(cur.netDiv, D.profile().netDiv) || D.profile().netDiv;
  let group = D.cleanGroup(cur.group);
  // Tür seçimi: hazır türler + kendi eklediğin türler + "Yeni tür"
  const groups = D.areaGroups();
  const newName = input({ placeholder: 'Türün adı: ör. Okul, Dil, Spor', maxLength: 40 });
  let newTrack = true;
  const newRow = h('div', { class: 'stack-s new-kind' }, newName,
    toggle(true, v => { newTrack = v; kind = v ? 'ders' : 'diger'; drawNet(); }, 'Soru ve net takibi olsun'));
  newRow.hidden = true;
  const kindVal = () => (group ? 'g:' + group.toLocaleLowerCase('tr') : kind);
  const kindChips = chips([
    ...Object.entries(D.AREA_KINDS).map(([k, v]) => [k, v.label]),
    ...groups.map(g => ['g:' + g.label.toLocaleLowerCase('tr'), g.label]),
    ['__new', '+ Yeni tür'],
  ], kindVal(), v => {
    newRow.hidden = v !== '__new';
    if (v === '__new') { group = ''; kind = newTrack ? 'ders' : 'diger'; setTimeout(() => newName.focus(), 50); }
    else if (String(v).startsWith('g:')) { const g = groups.find(x => 'g:' + x.label.toLocaleLowerCase('tr') === v); group = g.label; kind = g.kind; }
    else { group = ''; kind = v; }
    drawNet();
  });
  const sw = h('div', { class: 'swatches' });
  const drawSw = () => { clear(sw); D.COLORS.forEach(c => sw.append(h('button', { type: 'button', class: 'swatch' + (c === color ? ' on' : ''), style: { background: c }, 'aria-label': 'Renk ' + c, onclick: () => { color = c; drawSw(); } }))); };
  drawSw();
  const netRow = h('div');
  const drawNet = () => {
    clear(netRow);
    if (kind === 'ders') netRow.append(field('Yanlış götürme', chips([[0, 'Yok'], [3, '3 yanlış = 1 doğru'], [4, '4 yanlış = 1 doğru']], netDiv, v => { netDiv = v; }), 'Net hesabı için. YKS ve KPSS\'de 4, LGS\'de 3.'));
  };
  drawNet();
  sheet({
    title: a ? 'Alanı düzenle' : 'Yeni alan',
    body: h('div', { class: 'stack' },
      field('Ad', name),
      field('Tür', h('div', { class: 'stack-s' }, kindChips, newRow)),
      field('Renk', sw),
      netRow),
    actions: [
      a ? { label: a.archived ? 'Arşivden çıkar' : 'Arşivle', kind: 'ghost', run: () => { S.patch('areas', a.id, { archived: !a.archived }); if (a.archived) rerender(); else goBack('#/plan'); } } : { label: 'Vazgeç', kind: 'ghost' },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          const v = str(name.value, 60).trim();
          if (!v) { name.focus(); return false; }
          if (!newRow.hidden) { group = D.cleanGroup(newName.value); if (!group) { newName.focus(); toast('Yeni türe bir ad ver'); return false; } }
          const fields = { name: v, kind, color, netDiv: kind === 'ders' ? netDiv : 0, group };
          if (a) S.patch('areas', a.id, fields);
          else { const n = D.addArea(fields); go('#/alan/' + n.id); return; }
          rerender();
        },
      }],
  });
}

// Toplu konu ekleme (her satır bir konu)
export function bulkTopicsSheet(areaId) {
  const ta = textarea({ rows: 8, placeholder: 'Her satıra bir konu yaz:\nSayılar\nBölme-bölünebilme\nRasyonel sayılar', autofocus: true });
  sheet({
    title: 'Konu ekle',
    body: h('div', { class: 'stack' }, ta, h('p', { class: 'fine' }, 'Uzun konu listelerini bir yapay zekâya hazırlatıp Menü › Özet ve yapay zekâ ekranından tek seferde de ekleyebilirsin.')),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Ekle', kind: 'primary', run: () => {
        const existing = new Set(D.topicsOf(areaId).map(t => String(t.name).toLocaleLowerCase('tr')));
        let order = D.topicsOf(areaId).length, n = 0;
        for (const line of ta.value.split('\n')) {
          const name = str(line.replace(/^[-*•\d.)\s]+/, ''), 120).trim();
          if (!name || existing.has(name.toLocaleLowerCase('tr'))) continue;
          existing.add(name.toLocaleLowerCase('tr'));
          S.put('topics', { areaId, name, status: 'yeni', conf: 0, note: '', level: 0, next: null, order: order++ });
          n++;
        }
        toast(n ? `${n} konu eklendi` : 'Eklenecek yeni konu yok', n ? 'ok' : '');
        rerender();
      },
    }],
  });
}
