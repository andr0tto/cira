// Çıra — Bugün
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, dkey, addDays, fmtDay, fmtMin, greet, weekStart, num, rich, GUN_KISA, parseKey } from '../util.js';
import { fire, bar, sectionTitle } from '../ui.js';
import { articleOfDay, LEVELS } from '../content.js';
import { taskRow, taskSheet, checkinSheet } from './common.js';
import { addSheet } from './add.js';
import { dayPlanCard } from './day.js';
import { go, rerender } from '../nav.js';
import { isIOS, isStandalone, canPromptInstall, promptInstall } from '../platform.js';

// Tarayıcıda açıksa bir kez "uygulama olarak kur" önerisi (kapatılabilir)
function installCard() {
  if (S.local.installHintOff || isStandalone() || !(isIOS() || canPromptInstall())) return null;
  return h('div', { class: 'card soft stack-s' },
    h('div', { class: 'row-between' }, h('b', null, 'Uygulama olarak kur'),
      h('button', { class: 'icon-btn', 'aria-label': 'Kapat', onclick: () => { S.setLocal({ installHintOff: true }); rerender(); } }, icon('x'))),
    h('p', { class: 'small muted' }, isIOS() ? 'Paylaş düğmesi › "Ana Ekrana Ekle". Ana ekrandan açınca tam ekran ve internetsiz çalışır.' : 'Ana ekrana eklenir; tam ekran ve internetsiz açılır.'),
    canPromptInstall()
      ? h('button', { class: 'btn small primary', onclick: async () => { await promptInstall(); rerender(); } }, icon('down'), 'Yükle')
      : h('a', { href: '#/ayarlar', class: 'more-link' }, 'Ayrıntı →'));
}

// Bugün ekranında hangi bölümler görünsün (Ayarlar › Bugün ekranı)
export const TODAY_PARTS = [
  ['why', 'Pusula\'daki nedenim'],
  ['dayplan', 'Gün planı'],
  ['checkin', 'Günlük check-in'],
  ['reviews', 'Tekrar zamanı gelenler'],
  ['projects', 'Devam eden projeler'],
  ['done', 'Bugün yapılanlar'],
  ['article', 'Günün bilgisi'],
];
export const showPart = k => !(S.local.todayHide || {})[k];

// Haftanın özeti: odak süresi, soru sayısı, gün gün dağılım.
// Ateş yalnızca Ayarlar'da "haftalık odakla büyüsün" açıksa burada büyür.
export function weekCard() {
  const prof = D.profile();
  const ws = weekStart(), we = addDays(ws, 7), today = dkey();
  const min = D.weekMinutes(ws);
  const q = D.qStats(l => l.day >= ws && l.day < we).total;
  const frac = Math.min(1, min / prof.weeklyTarget);
  const days = Array.from({ length: 7 }, (_, i) => { const k = addDays(ws, i); return { k, min: D.dayMinutes(k) }; });
  const mx = Math.max(60, ...days.map(d => d.min));
  return h('a', { href: '#/gidisat', class: 'card week-card' + (S.local.fireGrow ? ' with-fire' : '') },
    S.local.fireGrow ? fire(frac, 'md') : null,
    h('div', { class: 'wk-main' },
      h('div', { class: 'eyebrow' }, 'Bu hafta'),
      h('div', { class: 'wk-nums' },
        h('div', null, h('span', { class: 'big-num' }, fmtMin(min)), h('span', { class: 'wk-unit' }, 'odak')),
        q || prof.weeklyQ ? h('div', null, h('span', { class: 'big-num' }, String(q)), h('span', { class: 'wk-unit' }, 'soru')) : null),
      h('div', { class: 'wk-bars' },
        h('div', { class: 'wk-bar' }, bar(frac), h('span', null, `${Math.round(frac * 100)}% · hedef ${fmtMin(prof.weeklyTarget)}`)),
        prof.weeklyQ ? h('div', { class: 'wk-bar' }, bar(Math.min(1, q / prof.weeklyQ), 'var(--info)'), h('span', null, `${Math.round(Math.min(1, q / prof.weeklyQ) * 100)}% · hedef ${prof.weeklyQ} soru`)) : null),
      h('div', { class: 'wk-days', 'aria-hidden': 'true' }, days.map(d => h('div', { class: 'wk-day' + (d.k === today ? ' today' : '') + (d.k > today ? ' future' : '') },
        h('div', { class: 'wk-col' }, h('i', { style: { height: (d.min ? Math.max(8, (d.min / mx) * 100) : 0) + '%' } })),
        h('span', null, GUN_KISA[parseKey(d.k).getDay()]))))));
}

function doneToday() {
  const d = D.doneOn(dkey());
  const rows = [];
  for (const x of d.sessions) {
    if (x.examId || x.kind === 'kayit' || x.kind === 'soru') continue; // bunlar aşağıda kendi satırlarında (deneme, görev, soru kaydı)
    const t = x.taskId ? S.get('tasks', x.taskId) : null, a = D.areaById(x.areaId), tp = S.get('topics', x.topicId);
    rows.push({ at: num(x.start), ic: 'timer', text: (t && t.title) || (tp && tp.name) || (a && a.name) || x.note || 'Odak', meta: fmtMin(x.min) });
  }
  for (const l of d.qlogs) {
    if (l.examId) continue;
    const a = D.areaById(l.areaId), tp = S.get('topics', l.topicId), t = l.taskId ? S.get('tasks', l.taskId) : null;
    rows.push({ at: num(l.at), ic: 'question', text: (t && t.title) || (tp && tp.name) || (a && a.name) || 'Soru', meta: `${num(l.correct) + num(l.wrong) + num(l.empty)} soru${num(l.min) ? ' · ' + fmtMin(l.min) : ''}` });
  }
  for (const t of d.tasks) rows.push({ at: num(t.doneAt), ic: 'check', text: t.title, meta: t.logged && num(t.actual) ? fmtMin(t.actual) : 'bitti' });
  for (const e of d.exams) rows.push({ at: num(e.at), ic: 'chart', text: e.name || 'Deneme', meta: `${(Math.round(D.examNet(e) * 100) / 100).toLocaleString('tr-TR')} net` });
  if (!rows.length) return null;
  rows.sort((a, b) => a.at - b.at);
  return h('section', null, sectionTitle('Bugün yapılanlar'),
    h('div', { class: 'done-log' }, rows.map(r => h('div', { class: 'dl-row' }, icon(r.ic), h('span', { class: 'grow' }, r.text), h('span', { class: 'muted small' }, r.meta)))));
}

function projectsCard() {
  const ps = D.projects().filter(a => !a.pstatus || a.pstatus === 'aktif');
  if (!ps.length) return null;
  return h('section', null, sectionTitle('Projeler'),
    h('div', { class: 'list' }, ps.map(a => h('a', { href: '#/alan/' + a.id, class: 'proj-row', style: { '--ac': D.safeColor(a.color) } },
      h('b', null, a.name),
      h('span', { class: a.now ? 'small' : 'fine' }, a.now || 'Şu an ne üzerinde çalıştığını yazabilirsin'),
      icon('right')))));
}

export function renderToday() {
  const prof = D.profile();
  const k = dkey();
  const pusula = S.single('pusula');
  const ck = S.get('checkins', k);
  const tasks = D.todayTasks();
  const due = D.dueReviews();
  const art = articleOfDay(k);

  const hero = h('section', { class: 'hero' },
    h('div', { class: 'hero-date' }, fmtDay(k)),
    h('h2', { class: 'hero-hi' }, greet() + (prof.name ? ', ' + prof.name : '') + '.'),
    showPart('why') && pusula.why ? h('a', { href: '#/pusula', class: 'hero-why' }, icon('compass'), h('span', null, pusula.why.length > 140 ? pusula.why.slice(0, 140) + '…' : pusula.why)) : null);

  const checkin = !showPart('checkin') ? null : ck
    ? h('button', { class: 'card checkin done', onclick: checkinSheet },
      h('div', { class: 'ck-items' },
        h('span', null, icon('moon'), `${num(ck.sleep)} sa`),
        ck.energy ? h('span', null, icon('flame'), `Enerji ${ck.energy}/5`) : null,
        ck.mood ? h('span', null, icon('heart'), `Ruh hâli ${ck.mood}/5`) : null,
        prof.medTrack && ck.med ? h('span', null, icon('check'), `İlaç ${ck.medAt || ''}`) : null),
      h('span', { class: 'muted small' }, 'Düzenle'))
    : h('button', { class: 'card checkin', onclick: checkinSheet },
      h('div', null, h('b', null, 'Günlük check-in'), h('div', { class: 'muted small' }, 'Uyku, enerji, ruh hâli')),
      icon('right'));

  const tasksSec = h('section', null,
    sectionTitle('Bugün', h('button', { class: 'icon-btn accent', 'aria-label': 'Görev ekle', onclick: () => taskSheet(null, { due: dkey() }) }, icon('plus'))),
    tasks.length ? h('div', { class: 'list' }, tasks.slice(0, 8).map(t => taskRow(t))) : h('div', { class: 'card soft' },
      h('p', { class: 'muted' }, 'Bugün için görev yok.'),
      h('div', { class: 'row gap' },
        h('button', { class: 'btn small primary', onclick: () => taskSheet(null, { due: dkey() }) }, icon('plus'), 'Görev ekle'),
        D.looseTasks().length || D.upcomingTasks().length ? h('a', { href: '#/plan/gorevler', class: 'btn small' }, 'Listeden seç') : null)),
    tasks.length > 8 ? h('a', { href: '#/plan/gorevler', class: 'more-link' }, `+${tasks.length - 8} görev daha`) : null);

  const reviews = showPart('reviews') && due.total ? h('a', { href: '#/tekrar', class: 'card review-card' },
    h('div', { class: 'rv-ic' }, icon('repeat')),
    h('div', { class: 'grow' }, h('b', null, `${due.total} tekrar`), h('div', { class: 'muted small' }, [due.topics.length ? `${due.topics.length} konu` : null, due.mistakes.length ? `${due.mistakes.length} hata` : null].filter(Boolean).join(' · '))),
    icon('right')) : null;

  const quick = h('div', { class: 'quick' },
    h('button', { class: 'q-btn spark', onclick: addSheet }, icon('plus'), 'Ekle'),
    h('a', { href: '#/odak', class: 'q-btn' }, icon('timer'), 'Odak'),
    h('a', { href: '#/odak?tur=soru', class: 'q-btn' }, icon('question'), 'Soru çöz'),
    h('a', { href: '#/odak?mod=m5', class: 'q-btn' }, icon('flame'), '5 dk'));

  const article = showPart('article') ? h('a', { href: '#/yazi/' + art.id, class: 'card article-teaser' },
    h('div', { class: 'eyebrow' }, 'Günün bilgisi · ', h('span', { class: 'lvl lvl-' + art.level }, LEVELS[art.level].label)),
    h('h3', null, art.title),
    h('p', { class: 'muted' }, rich(art.short))) : null;

  const lastB = S.local.lastBackup;
  // İlk günlerde dürtme: en az 3 gündür kullanılıyorsa ve 7 gündür yedek yoksa hatırlat
  const needBackup = S.count() > 15 && D.daysSince(lastB) >= 7 && D.daysSince(S.local.since || Date.now()) >= 3;
  const backup = needBackup ? h('a', { href: '#/esitle', class: 'card warn-card' }, icon('alert'), h('div', null, h('b', null, lastB ? `Son yedek ${D.daysSince(lastB)} gün önce` : 'Henüz yedek almadın'), h('div', { class: 'small' }, 'Veriler yalnızca cihazlarında. Telefonu kaybedersen ya da uygulamayı silersen yedek kurtarır.')), icon('right')) : null;

  const firstRun = !D.areas().length ? h('div', { class: 'card soft' }, h('b', null, 'Başlamak için bir alan ekle'), h('p', { class: 'muted' }, 'Ders, proje ya da kişisel gelişim; her biri ayrı bir alan.'), h('button', { class: 'btn small primary', onclick: () => go('#/plan') }, 'Plan\'a git')) : null;

  return h('div', { class: 'today' }, hero, backup, installCard(), weekCard(), showPart('dayplan') ? dayPlanCard() : null, checkin, firstRun, reviews, tasksSec, quick,
    showPart('projects') ? projectsCard() : null,
    showPart('done') ? doneToday() : null,
    article);
}
