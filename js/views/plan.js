// Çıra — Plan: alanlar, konular, sorular, hatalar, görevler, hedefler, tekrar
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, addDays, relDay, fmtDay, fmtMin, num, str, uid, isKey, diffDays, fmtNum, pct } from '../util.js';
import { sheet, field, input, textarea, chips, toast, bar, sectionTitle, empty, dot, confirmBox, burstFrom, stepper } from '../ui.js';
import { taskRow, taskSheet, qlogSheet, mistakeSheet, topicSheet, areaSheet, bulkTopicsSheet, reviewButtons, rateTopic, rateMistake, addWin } from './common.js';
import { examsList } from './exams.js';
import { go, goBack, rerender } from '../nav.js';

// Sayfa içi sekmeler: geçmişe eklenmez, geri tuşu bir üst sayfaya döner
export function seg(items, active, base) {
  return h('div', { class: 'seg', role: 'tablist' }, items.map(([id, label]) =>
    h('a', { href: base + id, class: 'seg-btn' + (id === active ? ' on' : ''), role: 'tab', 'aria-selected': String(id === active), onclick: e => { e.preventDefault(); go(base + id, { replace: true }); } }, label)));
}

// ================================================================ PLAN
export function renderPlan(ctx) {
  const tab = ctx.args[0] || 'alanlar';
  const body = tab === 'hedefler' ? goalsList() : tab === 'gorevler' ? tasksList() : tab === 'denemeler' ? examsList() : areasList();
  return h('div', null, seg([['alanlar', 'Alanlar'], ['hedefler', 'Hedefler'], ['gorevler', 'Görevler'], ['denemeler', 'Denemeler']], tab, '#/plan/'), body);
}

function statusBar(topics) {
  const n = topics.length || 1;
  const cnt = k => topics.filter(t => t.status === k).length;
  return h('div', { class: 'stack-bar' },
    ['tamam', 'tekrar', 'calisiliyor'].map(k => h('i', { class: 'sb-' + k, style: { width: (cnt(k) / n) * 100 + '%' } })));
}

function areasList() {
  const list = D.areas();
  const archived = D.areas(true).filter(a => a.archived);
  if (!list.length) return h('div', null, empty('plan', 'Henüz alan yok', 'Ders, proje, kişisel gelişim: üzerinde çalıştığın her şey bir alan. Konular, sorular ve görevler alanların içinde durur.', h('button', { class: 'btn primary', onclick: () => areaSheet() }, icon('plus'), 'Alan ekle')));
  const byKind = {}, sections = [];
  for (const a of list) {
    const g = D.cleanGroup(a.group);
    const key = g ? 'g:' + g.toLocaleLowerCase('tr') : a.kind;
    if (!byKind[key]) byKind[key] = [];
    byKind[key].push(a);
  }
  for (const [k, info] of Object.entries(D.AREA_KINDS)) if (byKind[k]) sections.push([k, info.label]);
  for (const g of D.areaGroups()) { const k = 'g:' + g.label.toLocaleLowerCase('tr'); if (byKind[k]) sections.push([k, g.label]); }
  const weak = D.weakTopics().length, low = D.lowAccTopics().length, todos = D.openTopicTodos().length;
  const gapsCard = S.all('topics').length ? h('a', { href: '#/eksikler', class: 'card gaps-card' },
    h('div', { class: 'rv-ic' }, icon('target')),
    h('div', { class: 'grow' }, h('b', null, 'Eksikler'),
      h('div', { class: 'muted small' }, weak || low || todos ? [weak ? `${weak} eksik konu` : null, low ? `${low} düşük isabet` : null, todos ? `${todos} yapılacak` : null].filter(Boolean).join(' · ') : 'Eksik işaretli konu yok')),
    icon('right')) : null;
  return h('div', null, gapsCard,
    sections.map(([k, label]) => h('section', null,
      sectionTitle(label),
      h('div', { class: 'area-grid' }, byKind[k].map(a => {
        const topics = D.topicsOf(a.id);
        const done = topics.filter(t => t.status === 'tamam').length;
        const wk = D.minutesBetween(addDays(dkey(), -6), addDays(dkey(), 1), a.id);
        return h('a', { href: '#/alan/' + a.id, class: 'card area-card', style: { '--ac': D.safeColor(a.color) } },
          h('div', { class: 'area-top' }, h('h3', null, a.name)),
          a.kind === 'proje' && (a.now || a.pstatus) ? h('div', { class: 'area-now' }, a.pstatus && a.pstatus !== 'aktif' ? h('span', { class: 'pill small' }, D.PROJECT_STATUS[a.pstatus]) : null, a.now || null) : null,
          topics.length ? statusBar(topics) : null,
          h('div', { class: 'area-meta' },
            topics.length ? h('span', null, `${done}/${topics.length} konu oturdu`) : h('span', { class: 'muted' }, 'Konu yok'),
            wk ? h('span', null, `7 gün: ${fmtMin(wk)}`) : null));
      })))),
    h('button', { class: 'btn ghost wide', onclick: () => areaSheet() }, icon('plus'), 'Alan ekle'),
    archived.length ? h('details', { class: 'archived' }, h('summary', null, `Arşiv (${archived.length})`), archived.map(a => h('a', { href: '#/alan/' + a.id, class: 'arch-item' }, dot(D.safeColor(a.color)), a.name))) : null);
}

function tasksList() {
  const today = D.todayTasks(), up = D.upcomingTasks(), loose = D.looseTasks(), done = D.doneTasks(7);
  const group = (title, items, hint) => items.length ? h('section', null, sectionTitle(title), hint ? h('p', { class: 'fine' }, hint) : null, h('div', { class: 'list' }, items.map(t => taskRow(t)))) : null;
  const pinToday = t => h('button', { class: 'chip small', onclick: e => { e.stopPropagation(); S.patch('tasks', t.id, { due: dkey() }); burstFrom(e.currentTarget); rerender(); } }, 'Bugüne al');
  return h('div', null,
    h('button', { class: 'btn primary wide', onclick: () => taskSheet(null, { due: null }) }, icon('plus'), 'Görev ekle'),
    !today.length && !up.length && !loose.length ? empty('check', 'Liste boş', 'Bir görev ekle ya da Menü › Özet ve yapay zekâ ekranından plan al.') : null,
    group('Bugün', today),
    group('Yaklaşan', up),
    loose.length ? h('section', null, sectionTitle('Tarihsiz'), h('div', { class: 'list' }, loose.map(t => { const r = taskRow(t); r.querySelector('.task-main').append(pinToday(t)); return r; }))) : null,
    group('Son 7 günde bitenler', done));
}

// ================================================================ HEDEFLER
function goalProgress(g) {
  const steps = g.steps || [];
  if (num(g.target) > 0) return Math.min(1, num(g.current) / num(g.target));
  if (steps.length) return steps.filter(s => s.done).length / steps.length;
  return g.done ? 1 : 0;
}

function goalsList() {
  const goals = S.all('goals');
  const active = goals.filter(g => !g.done), done = goals.filter(g => g.done);
  return h('div', null,
    h('button', { class: 'btn primary wide', onclick: () => goalSheet() }, icon('plus'), 'Hedef ekle'),
    !goals.length ? empty('target', 'Henüz hedef yok', 'Sınav, proje, beceri, sağlık… Her hedefe bir neden, olası engel ve eğer–o zaman planı ekleyebilirsin.') : null,
    active.length ? h('div', { class: 'list' }, active.map(goalCard)) : null,
    done.length ? h('details', { class: 'archived' }, h('summary', null, `Tamamlananlar (${done.length})`), h('div', { class: 'list' }, done.map(goalCard))) : null,
    h('a', { href: '#/yazi/woop', class: 'more-link' }, 'Neden WOOP? Kanıta bak →'));
}

function goalCard(g) {
  const p = goalProgress(g);
  const left = g.deadline ? diffDays(dkey(), g.deadline) : null;
  return h('a', { href: '#/hedef/' + g.id, class: 'card goal-card' + (g.done ? ' done' : '') },
    h('div', { class: 'row-between' }, h('h3', null, g.title), h('span', { class: 'pill' }, D.GOAL_KINDS[g.kind] || 'Hedef')),
    bar(p),
    h('div', { class: 'goal-meta' },
      h('span', null, num(g.target) ? `${fmtNum(num(g.current))} / ${fmtNum(num(g.target))} ${g.unit || ''}` : (g.steps || []).length ? `${(g.steps || []).filter(s => s.done).length}/${g.steps.length} adım` : ''),
      left != null && !g.done ? h('span', { class: left < 0 ? 'late' : '' }, left < 0 ? `${-left} gün geçti` : left === 0 ? 'Bugün' : `${left} gün kaldı`) : null));
}

export function goalSheet(g = null) {
  const cur = g || { title: '', kind: 'ders', why: '', woop: {}, ifs: [], steps: [], unit: '', target: 0, current: 0, deadline: null, areaId: null, done: false, logs: [] };
  const title = input({ value: cur.title, placeholder: 'ör. TYT matematikte 30 net', maxLength: 160, autofocus: !g });
  const why = textarea({ value: cur.why || '', placeholder: 'Bu neden önemli? (isteğe bağlı)', rows: 2, maxLength: 1000 });
  const w = cur.woop || {};
  const wish = input({ value: w.wish || '', placeholder: 'Dilek: kısa ve net', maxLength: 300 });
  const outcome = textarea({ value: w.outcome || '', placeholder: 'Olursa en iyi sonuç ne olur?', rows: 2, maxLength: 500 });
  const obstacle = textarea({ value: w.obstacle || '', placeholder: 'Seni durduracak İÇ engel ne? (ör. yorgun gelince telefona kaçmam)', rows: 2, maxLength: 500 });
  const plan = textarea({ value: w.plan || '', placeholder: 'Eğer [engel], o zaman [ne yapacağım].', rows: 2, maxLength: 500 });
  const ifs = textarea({ value: (cur.ifs || []).join('\n'), placeholder: 'Her satıra bir eğer-o zaman planı', rows: 3, maxLength: 3000 });
  const steps = textarea({ value: (cur.steps || []).map(s => s.text).join('\n'), placeholder: 'Her satıra bir adım (kilometre taşı)', rows: 4, maxLength: 5000 });
  const unit = input({ value: cur.unit || '', placeholder: 'birim (soru, sayfa, km…)', maxLength: 20 });
  const target = h('input', { type: 'number', class: 'input', inputMode: 'decimal', min: 0, value: num(cur.target) || '', placeholder: 'hedef değer' });
  const deadline = h('input', { type: 'date', class: 'input', value: cur.deadline || '' });
  let kind = cur.kind;
  sheet({
    title: g ? 'Hedefi düzenle' : 'Yeni hedef',
    wide: true,
    body: h('div', { class: 'stack' },
      field('Hedef', title),
      field('Tür', chips(Object.entries(D.GOAL_KINDS), kind, v => { kind = v; })),
      field('Neden önemli?', why),
      h('div', { class: 'woop' },
        h('div', { class: 'woop-head' }, h('b', null, 'WOOP'), h('a', { href: '#/yazi/woop', class: 'fine' }, 'Bu ne?')),
        field('W · Dilek', wish), field('O · En iyi sonuç', outcome), field('O · İç engel', obstacle), field('P · Plan', plan)),
      field('Eğer–o zaman planları', ifs),
      field('Adımlar', steps),
      h('div', { class: 'grid3' }, field('Ölçü', target), field('Birim', unit), field('Bitiş', deadline))),
    actions: [
      g ? { label: 'Sil', kind: 'ghost danger-text', run: async () => { if (await confirmBox('Hedef silinsin mi?', g.title, 'Sil', true)) { S.del('goals', g.id); goBack('#/plan/hedefler'); } else return false; } } : { label: 'Vazgeç', kind: 'ghost' },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          const t = str(title.value, 160).trim();
          if (!t) { title.focus(); return false; }
          const oldSteps = cur.steps || [];
          const newSteps = steps.value.split('\n').map(x => str(x, 200).trim()).filter(Boolean).map(text => oldSteps.find(s => s.text === text) || { id: uid(6), text, done: false });
          const rec = S.put('goals', {
            ...cur, title: t, kind, why: str(why.value, 1000),
            woop: { wish: str(wish.value, 300), outcome: str(outcome.value, 500), obstacle: str(obstacle.value, 500), plan: str(plan.value, 500) },
            ifs: ifs.value.split('\n').map(x => str(x, 300).trim()).filter(Boolean),
            steps: newSteps, unit: str(unit.value, 20), target: Math.max(0, num(target.value)), deadline: isKey(deadline.value) ? deadline.value : null,
          });
          if (!g) go('#/hedef/' + rec.id); else rerender();
        },
      }],
  });
}

export function renderGoal(ctx) {
  const g = S.get('goals', ctx.args[0]);
  if (!g) return empty('target', 'Hedef bulunamadı', '', h('a', { href: '#/plan/hedefler', class: 'btn' }, 'Hedeflere dön'));
  ctx.setTitle(g.title);
  const p = goalProgress(g);
  const w = g.woop || {};
  const tasks = S.all('tasks').filter(t => t.goalId === g.id);
  const logVal = () => {
    let v = 1;
    sheet({
      title: 'İlerleme ekle',
      body: h('div', { class: 'stack' }, h('p', { class: 'muted' }, `Şu an: ${fmtNum(num(g.current))} / ${fmtNum(num(g.target))} ${g.unit || ''}`), stepper(v, { min: -999, max: 9999, step: 1, suffix: g.unit || '' }, x => { v = x; })),
      actions: [{ label: 'Vazgeç', kind: 'ghost' }, { label: 'Ekle', kind: 'primary', run: () => { S.patch('goals', g.id, { current: num(g.current) + v, logs: [...(g.logs || []).slice(-200), { d: dkey(), v }] }); rerender(); } }],
    });
  };
  return h('div', { class: 'goal-detail' },
    h('div', { class: 'card' },
      h('div', { class: 'row-between' }, h('span', { class: 'pill' }, D.GOAL_KINDS[g.kind] || 'Hedef'), g.deadline ? h('span', { class: 'muted small' }, 'Bitiş: ' + fmtDay(g.deadline, false)) : null),
      h('div', { class: 'big-pct' }, '%' + Math.round(p * 100)),
      bar(p),
      num(g.target) ? h('div', { class: 'row-between mt' }, h('span', null, `${fmtNum(num(g.current))} / ${fmtNum(num(g.target))} ${g.unit || ''}`), h('button', { class: 'btn small primary', onclick: logVal }, icon('plus'), 'İlerleme')) : null),
    g.why ? h('div', { class: 'card quote' }, h('div', { class: 'eyebrow' }, 'Neden'), h('p', { class: 'pre' }, g.why)) : null,
    w.wish || w.obstacle || w.plan ? h('div', { class: 'card woop-view' },
      h('div', { class: 'eyebrow' }, 'WOOP'),
      w.wish ? h('p', null, h('b', null, 'Dilek: '), w.wish) : null,
      w.outcome ? h('p', null, h('b', null, 'En iyi sonuç: '), w.outcome) : null,
      w.obstacle ? h('p', null, h('b', null, 'İç engel: '), w.obstacle) : null,
      w.plan ? h('p', null, h('b', null, 'Plan: '), w.plan) : null) : null,
    (g.ifs || []).length ? h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Eğer–o zaman'), h('ul', { class: 'ifs' }, g.ifs.map(x => h('li', null, x)))) : null,
    (g.steps || []).length ? h('section', null, sectionTitle('Adımlar'), h('div', { class: 'list' }, g.steps.map(st => h('div', { class: 'task' + (st.done ? ' done' : '') },
      h('button', {
        class: 'check' + (st.done ? ' on' : ''), 'aria-label': 'Adımı işaretle', onclick: e => {
          if (!st.done) burstFrom(e.currentTarget);
          S.patch('goals', g.id, { steps: g.steps.map(x => (x.id === st.id ? { ...x, done: !x.done } : x)) });
          setTimeout(rerender, st.done ? 0 : 350);
        },
      }, icon('check')),
      h('div', { class: 'task-main' }, h('div', { class: 'task-title' }, st.text)))))) : null,
    h('section', null, sectionTitle('Bağlı görevler', h('button', { class: 'icon-btn accent', 'aria-label': 'Görev ekle', onclick: () => taskSheet(null, { goalId: g.id, areaId: g.areaId, due: null }) }, icon('plus'))),
      tasks.length ? h('div', { class: 'list' }, tasks.map(t => taskRow(t))) : h('p', { class: 'fine' }, 'Bu hedefe bağlı görev yok. Görev eklerken "Hedef" alanından bağlayabilirsin.')),
    h('div', { class: 'row gap mt' },
      h('button', { class: 'btn', onclick: () => goalSheet(g) }, icon('edit'), 'Düzenle'),
      h('button', { class: 'btn', onclick: () => { S.patch('goals', g.id, { done: !g.done, doneAt: g.done ? null : Date.now() }); if (!g.done) addWin('Hedef tamamlandı: ' + g.title); toast(g.done ? 'Hedef yeniden açıldı' : 'Hedef tamamlandı. Pusula › Kazanımlar\'a eklendi.', 'ok'); rerender(); } }, icon('check'), g.done ? 'Yeniden aç' : 'Tamamlandı')));
}

// ================================================================ ALAN
export function renderArea(ctx) {
  const a = D.areaById(ctx.args[0]);
  if (!a) return empty('plan', 'Alan bulunamadı', '', h('a', { href: '#/plan', class: 'btn' }, 'Plan\'a dön'));
  ctx.setTitle(a.name);
  const isDers = a.kind === 'ders';
  const tabs = isDers ? [['konular', 'Konular'], ['sorular', 'Sorular'], ['hatalar', 'Hatalar'], ['gorevler', 'Görevler']] : [['konular', 'Başlıklar'], ['gorevler', 'Görevler']];
  const tab = tabs.some(t => t[0] === ctx.args[1]) ? ctx.args[1] : 'konular';
  const today = dkey();
  const wk = D.minutesBetween(addDays(today, -6), addDays(today, 1), a.id);
  const total = D.minutesBetween('0000-00-00', '9999-12-31', a.id);
  const q = isDers ? D.qStats(l => l.areaId === a.id && l.day >= addDays(today, -29)) : null;

  const isProje = a.kind === 'proje';
  let nowIn = null;
  if (isProje) {
    nowIn = input({ value: a.now || '', placeholder: 'Şu an ne üzerinde çalışıyorsun?', maxLength: 200 });
    nowIn.addEventListener('change', () => S.patch('areas', a.id, { now: str(nowIn.value, 200).trim() }));
  }
  const head = h('div', { class: 'card area-head', style: { '--ac': D.safeColor(a.color) } },
    h('div', { class: 'row-between' },
      h('span', { class: 'pill' }, D.kindLabel(a)),
      h('button', { class: 'icon-btn', 'aria-label': 'Alanı düzenle', onclick: () => areaSheet(a) }, icon('edit'))),
    isProje ? h('div', { class: 'stack-s' },
      chips(Object.entries(D.PROJECT_STATUS), a.pstatus || 'aktif', v => S.patch('areas', a.id, { pstatus: v })),
      field('Şu an', nowIn)) : null,
    h('div', { class: 'stats-row' },
      h('div', { class: 'stat' }, h('b', null, fmtMin(wk)), h('span', null, 'son 7 gün')),
      h('div', { class: 'stat' }, h('b', null, fmtMin(total)), h('span', null, 'toplam')),
      q ? h('div', { class: 'stat' }, h('b', null, q.total), h('span', null, '30 gün soru')) : null,
      q && q.total ? h('div', { class: 'stat' }, h('b', null, '%' + Math.round(q.acc * 100)), h('span', null, 'isabet')) : null),
    h('div', { class: 'row gap' },
      h('a', { href: `#/odak?alan=${a.id}`, class: 'btn small primary' }, icon('play'), 'Odak'),
      isDers ? h('button', { class: 'btn small', onclick: () => qlogSheet({ areaId: a.id }) }, icon('question'), 'Soru gir') : null,
      isDers ? h('button', { class: 'btn small', onclick: () => mistakeSheet(null, { areaId: a.id }) }, icon('mistake'), 'Hata ekle') : null));

  let body;
  if (tab === 'konular') body = topicsTab(a);
  else if (tab === 'sorular') body = questionsTab(a);
  else if (tab === 'hatalar') body = mistakesTab(a);
  else body = h('div', null,
    h('button', { class: 'btn ghost wide', onclick: () => taskSheet(null, { areaId: a.id, due: null }) }, icon('plus'), 'Görev ekle'),
    h('div', { class: 'list' }, S.all('tasks').filter(t => t.areaId === a.id && !t.done).map(t => taskRow(t, { showArea: false }))));

  return h('div', null, head, seg(tabs, tab, `#/alan/${a.id}/`), body);
}

export function topicRow(t, { showArea = false } = {}) {
  const todos = (t.todos || []).filter(x => !x.done).length;
  const ar = showArea ? D.areaById(t.areaId) : null;
  return h('button', { class: 'topic st-' + t.status, onclick: () => topicSheet(t) },
    h('span', { class: 'topic-dot' }),
    h('span', { class: 'topic-name' }, ar ? h('small', { class: 'topic-area' }, ar.name) : null, t.name),
    t.weak ? h('span', { class: 'weak-tag' }, 'eksik') : null,
    todos ? h('span', { class: 'todo-tag' }, `${todos} iş`) : null,
    t.next && t.status !== 'yeni' ? h('span', { class: 'topic-next' + (t.next <= dkey() ? ' due' : '') }, t.next <= dkey() ? 'tekrar zamanı' : relDay(t.next)) : null,
    num(t.conf) ? h('span', { class: 'conf' }, '●'.repeat(num(t.conf))) : null);
}

const topicFilter = {}; // alan başına seçili süzgeç (oturum boyunca)
function topicsTab(a) {
  const topics = D.topicsOf(a.id);
  const label = a.kind === 'ders' ? 'Konu' : 'Başlık';
  if (!topics.length) return empty('plan', label + ' yok', a.kind === 'ders' ? 'Konuları tek tek ya da toplu ekle. Uzun listeler için bir yapay zekâya "bu dersin konu listesini Çıra paketi olarak hazırla" diyebilirsin.' : 'Projenin parçalarını, bölümlerini ya da aşamalarını başlık olarak ekleyebilirsin.', h('button', { class: 'btn primary', onclick: () => bulkTopicsSheet(a.id) }, icon('plus'), label + ' ekle'));
  const cnt = k => (k === 'hepsi' ? topics.length : k === 'eksik' ? topics.filter(t => t.weak).length : topics.filter(t => t.status === k).length);
  const opts = [['hepsi', 'Tümü'], ['eksik', 'Eksik'], ...Object.entries(D.TOPIC_STATUS).map(([k, v]) => [k, v.short])].filter(([k]) => k === 'hepsi' || cnt(k)).map(([k, l]) => [k, `${l} ${cnt(k)}`]);
  let f = topicFilter[a.id] && cnt(topicFilter[a.id]) ? topicFilter[a.id] : 'hepsi';
  const list = h('div', { class: 'list' });
  const draw = () => clear(list).append(...topics.filter(t => f === 'hepsi' || (f === 'eksik' ? t.weak : t.status === f)).map(t => topicRow(t)));
  draw();
  return h('div', null,
    chips(opts, f, v => { f = v || 'hepsi'; topicFilter[a.id] = f; draw(); }, 'scroll'),
    list,
    h('button', { class: 'btn ghost wide', onclick: () => bulkTopicsSheet(a.id) }, icon('plus'), label + ' ekle'));
}

// ================================================================ EKSİKLER
export function renderGaps() {
  const weak = D.weakTopics(), low = D.lowAccTopics(), todos = D.openTopicTodos();
  const byArea = items => {
    const m = new Map();
    for (const t of items) { if (!m.has(t.areaId)) m.set(t.areaId, []); m.get(t.areaId).push(t); }
    return [...m.entries()].map(([aid, ts]) => { const a = D.areaById(aid); return h('div', { class: 'stack-s' }, h('div', { class: 'gap-area' }, dot(D.safeColor(a.color)), a.name), h('div', { class: 'list' }, ts.map(t => topicRow(t)))); });
  };
  const notStarted = D.areas().filter(a => a.kind === 'ders').map(a => ({ a, n: D.topicsOf(a.id).filter(t => t.status === 'yeni').length, total: D.topicsOf(a.id).length })).filter(x => x.n);
  if (!weak.length && !low.length && !todos.length && !notStarted.length) {
    return empty('target', 'Eksik listesi boş', 'Bir konuya dokunup "Bu konuda eksiğim var"ı açtığında ya da konuya yapılacak eklediğinde burada görünür. 10\'dan fazla soru çözdüğün konularda isabet %60\'ın altındaysa onlar da otomatik listelenir.', h('a', { href: '#/plan', class: 'btn' }, 'Plan\'a dön'));
  }
  return h('div', { class: 'gaps' },
    weak.length ? h('section', { class: 'stack' }, sectionTitle(`İşaretlediğin eksikler (${weak.length})`), byArea(weak)) : null,
    low.length ? h('section', null, sectionTitle('İsabeti düşük konular'), h('p', { class: 'fine' }, 'En az 10 soru çözülmüş ve isabeti %60\'ın altında kalan konular, en düşükten başlayarak.'),
      h('div', { class: 'list' }, low.map(x => { const r = topicRow(x.topic, { showArea: true }); r.append(h('span', { class: 'acc-tag' }, `%${Math.round(x.acc * 100)} · ${x.total}`)); return r; }))) : null,
    todos.length ? h('section', null, sectionTitle(`Yapılacaklar (${todos.length})`),
      h('div', { class: 'list' }, todos.map(({ topic, todo }) => {
        const a = D.areaById(topic.areaId);
        const check = h('button', { class: 'check', 'aria-label': 'Yapıldı', onclick: e => { e.stopPropagation(); burstFrom(check); check.classList.add('on'); const cur = S.get('topics', topic.id); if (cur) S.patch('topics', topic.id, { todos: (cur.todos || []).map(x => (x.id === todo.id ? { ...x, done: true } : x)) }); setTimeout(rerender, 350); } }, icon('check'));
        return h('div', { class: 'task', onclick: () => topicSheet(topic) }, check, h('div', { class: 'task-main' }, h('div', { class: 'task-title' }, todo.text), h('div', { class: 'task-meta' }, h('span', { class: 'meta-area' }, dot(D.safeColor(a.color)), a.name), h('span', null, topic.name))));
      }))) : null,
    notStarted.length ? h('section', null, sectionTitle('Başlanmamış konular'), h('div', { class: 'list' }, notStarted.map(x => h('a', { href: '#/alan/' + x.a.id, class: 'log-row' }, h('span', { class: 'meta-area' }, dot(D.safeColor(x.a.color)), x.a.name), h('span', { class: 'muted small' }, `${x.n} / ${x.total}`))))) : null);
}

function questionsTab(a) {
  const logs = S.all('qlogs').filter(l => l.areaId === a.id).sort((x, y) => (x.day < y.day ? 1 : -1));
  const all = D.qStats(l => l.areaId === a.id);
  const byTopic = {};
  for (const l of logs) { const k = l.topicId || '_'; (byTopic[k] = byTopic[k] || []).push(l); }
  const topicRows = Object.entries(byTopic).map(([tid, ls]) => {
    const c = ls.reduce((s, l) => s + num(l.correct), 0), t = ls.reduce((s, l) => s + num(l.correct) + num(l.wrong) + num(l.empty), 0);
    const tp = S.get('topics', tid);
    return { name: tp ? tp.name : 'Konusuz', acc: t ? c / t : 0, total: t };
  }).sort((x, y) => x.acc - y.acc);
  return h('div', null,
    h('button', { class: 'btn primary wide', onclick: () => qlogSheet({ areaId: a.id }) }, icon('plus'), 'Soru kaydı'),
    !logs.length ? empty('question', 'Henüz soru kaydı yok', 'Doğru, yanlış ve boşları gir; Çıra neti hesaplar ve en zayıf konularını gösterir.') : h('div', null,
      h('div', { class: 'stats-row' },
        h('div', { class: 'stat' }, h('b', null, all.total), h('span', null, 'toplam soru')),
        h('div', { class: 'stat' }, h('b', null, fmtNum(all.net, 2)), h('span', null, 'toplam net')),
        h('div', { class: 'stat' }, h('b', null, '%' + Math.round(all.acc * 100)), h('span', null, 'isabet'))),
      topicRows.length > 1 ? h('section', null, sectionTitle('Konulara göre isabet'), h('p', { class: 'fine' }, 'En düşükten yükseğe. Üsttekiler önceliğin olabilir.'),
        h('div', { class: 'list' }, topicRows.map(r => h('div', { class: 'acc-row' }, h('span', null, r.name), bar(r.acc, r.acc < 0.5 ? 'var(--bad)' : r.acc < 0.75 ? 'var(--warn)' : 'var(--ok)'), h('span', { class: 'muted small' }, `%${Math.round(r.acc * 100)} · ${r.total}`))))) : null,
      h('section', null, sectionTitle('Kayıtlar'), h('div', { class: 'list' }, logs.slice(0, 60).map(l => {
        const tp = S.get('topics', l.topicId);
        const c = num(l.correct), w = num(l.wrong), e = num(l.empty);
        return h('div', { class: 'log-row' },
          h('div', null, h('b', null, tp ? tp.name : 'Genel'), h('div', { class: 'muted small' }, [relDay(l.day), l.source, num(l.min) ? fmtMin(l.min) : null].filter(Boolean).join(' · '))),
          h('div', { class: 'log-nums' }, h('span', { class: 'ok' }, c), h('span', { class: 'bad' }, w), h('span', { class: 'muted' }, e), h('b', null, fmtNum(D.netOf(c, w, num(a.netDiv)), 2))),
          h('button', { class: 'icon-btn', 'aria-label': 'Kaydı sil', onclick: async () => { if (await confirmBox('Kayıt silinsin mi?', '', 'Sil', true)) { S.del('qlogs', l.id); rerender(); } } }, icon('trash')));
      })))));
}

function mistakesTab(a) {
  const ms = S.all('mistakes').filter(m => m.areaId === a.id);
  const open = ms.filter(m => !m.solved).sort((x, y) => (x.next || '9') < (y.next || '9') ? -1 : 1), solved = ms.filter(m => m.solved);
  const causes = {};
  for (const m of open) causes[m.cause || 'diger'] = (causes[m.cause || 'diger'] || 0) + 1;
  return h('div', null,
    h('button', { class: 'btn primary wide', onclick: () => mistakeSheet(null, { areaId: a.id }) }, icon('plus'), 'Hata ekle'),
    !ms.length ? empty('mistake', 'Hata Defteri boş', 'Yanlış yaptığın soruları buraya ekle. Her biri aralıklı tekrara girer; birkaç gün sonra çözüme bakmadan yeniden çözersin.', h('a', { href: '#/yazi/hata', class: 'more-link' }, 'Neden işe yarar? →')) : null,
    open.length ? h('div', { class: 'legend' }, Object.entries(causes).sort((x, y) => y[1] - x[1]).map(([k, n]) => h('span', { class: 'lg' }, `${D.CAUSES[k] || k}: ${n}`))) : null,
    open.length ? h('div', { class: 'list' }, open.map(mistakeRow)) : null,
    solved.length ? h('details', { class: 'archived' }, h('summary', null, `Kapananlar (${solved.length})`), h('div', { class: 'list' }, solved.map(mistakeRow))) : null);
}

function mistakeRow(m) {
  const tp = S.get('topics', m.topicId);
  return h('button', { class: 'mistake' + (m.solved ? ' solved' : ''), onclick: () => mistakeSheet(m) },
    h('div', { class: 'mk-head' }, h('span', { class: 'pill small' }, D.CAUSES[m.cause] || 'Hata'), tp ? h('span', { class: 'muted small' }, tp.name) : null, m.next && !m.solved ? h('span', { class: 'topic-next' + (m.next <= dkey() ? ' due' : '') }, m.next <= dkey() ? 'tekrar zamanı' : relDay(m.next)) : null),
    h('div', { class: 'mk-text' }, m.what.length > 160 ? m.what.slice(0, 160) + '…' : m.what),
    m.lesson ? h('div', { class: 'mk-lesson' }, icon('right'), m.lesson) : null);
}

// ================================================================ TEKRAR
export function renderReviews() {
  const due = D.dueReviews();
  const allOpen = S.all('mistakes').filter(m => !m.solved);
  const reveal = (m, box) => {
    clear(box).append(
      m.lesson ? h('p', { class: 'mk-lesson' }, icon('right'), m.lesson) : h('p', { class: 'fine' }, 'Bu hata için "ders" notu yok.'),
      reviewButtons(r => { rateMistake(m, r); rerender(); }));
  };
  return h('div', null,
    h('div', { class: 'card soft' }, h('p', { class: 'small' }, 'Önce bakmadan hatırlamaya çalış, sonra puanla. Hatırlamaya çalışmak, tekrar okumaktan daha kalıcı öğrenme sağlıyor.'), h('a', { href: '#/yazi/aralikli', class: 'more-link' }, 'Aralıklı tekrar nasıl çalışır? →')),
    !due.total ? empty('repeat', 'Bugün tekrar yok', allOpen.length ? `${allOpen.length} açık hatan var; zamanı gelince burada görünecekler.` : 'Konu durumunu "Çalışılıyor" yaptığında tekrar planı otomatik başlar.') : null,
    due.topics.length ? h('section', null, sectionTitle(`Konular (${due.topics.length})`), h('div', { class: 'list' }, due.topics.map(t => {
      const a = D.areaById(t.areaId);
      return h('div', { class: 'card review-item' },
        h('div', { class: 'row-between' }, h('b', null, t.name), a ? h('span', { class: 'meta-area' }, dot(D.safeColor(a.color)), a.name) : null),
        h('p', { class: 'fine' }, 'Kitabı kapat: Bu konudan hatırladığın 3 şeyi söyle ya da yaz. Sonra kontrol et.'),
        reviewButtons(r => { rateTopic(t, r); rerender(); }));
    }))) : null,
    due.mistakes.length ? h('section', null, sectionTitle(`Hatalar (${due.mistakes.length})`), h('div', { class: 'list' }, due.mistakes.map(m => {
      const a = D.areaById(m.areaId);
      const box = h('div', null, h('button', { class: 'btn small', onclick: () => reveal(m, box) }, 'Yeniden çözdüm, notu göster'));
      return h('div', { class: 'card review-item' },
        h('div', { class: 'row-between' }, h('span', { class: 'pill small' }, D.CAUSES[m.cause] || 'Hata'), a ? h('span', { class: 'meta-area' }, dot(D.safeColor(a.color)), a.name) : null),
        h('p', { class: 'pre' }, m.what), m.source ? h('p', { class: 'fine' }, 'Kaynak: ' + m.source) : null, box);
    }))) : null);
}
