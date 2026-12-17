// Çıra — türetilmiş hesaplar (istatistik, tekrar planı, şablonlar)
import * as S from './store.js';
import { dkey, addDays, weekStart, diffDays, num, sum, median, norm } from './util.js';

export const AREA_KINDS = {
  ders: { label: 'Ders', hint: 'Konu, soru ve hata takibi' },
  proje: { label: 'Proje', hint: 'Bir şey inşa ediyorsun' },
  gelisim: { label: 'Kişisel gelişim', hint: 'Beceri, okuma, dil…' },
  saglik: { label: 'Sağlık ve spor', hint: 'Uyku, hareket, beslenme' },
  diger: { label: 'Diğer', hint: '' },
};
export const COLORS = ['#ff9a3c', '#ffcf6b', '#7bd389', '#5ec2b7', '#7fb2ff', '#a78bfa', '#f472b6', '#ff6b5e', '#c9a27a', '#9aa7b8'];
export const safeColor = c => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : COLORS[0]);

export const TOPIC_STATUS = {
  yeni: { label: 'Başlanmadı', short: 'Yeni' },
  calisiliyor: { label: 'Çalışılıyor', short: 'Çalışılıyor' },
  tekrar: { label: 'Tekrarda', short: 'Tekrar' },
  tamam: { label: 'Oturdu', short: 'Oturdu' },
};
export const CAUSES = {
  bilgi: 'Bilgi eksiği',
  dikkat: 'Dikkat / işlem hatası',
  okuma: 'Soruyu yanlış okudum',
  sure: 'Süre yetmedi',
  yontem: 'Yöntemi bilmiyordum',
  diger: 'Diğer',
};
export const NOTE_KINDS = { not: 'Not', gunluk: 'Günlük', kapsul: 'Zaman kapsülü', park: 'Park alanı', haftalik: 'Haftalık bakış', kaygi: 'Kaygı yazısı' };
export const GOAL_KINDS = { ders: 'Ders / sınav', proje: 'Proje', gelisim: 'Kişisel gelişim', saglik: 'Sağlık', diger: 'Diğer' };
export const PROJECT_STATUS = { aktif: 'Devam ediyor', fikir: 'Fikir', beklemede: 'Beklemede', bitti: 'Bitti' };
export const EXAM_TYPES = ['TYT', 'AYT', 'YDT', 'LGS', 'KPSS', 'Okul', 'Diğer'];

// ---------- profil ----------
export function profile() {
  const p = S.single('profile');
  return { name: p.name || '', weeklyTarget: num(p.weeklyTarget, 600) || 600, weeklyQ: Math.max(0, num(p.weeklyQ, 0)), medTrack: !!p.medTrack, medName: p.medName || '', netDiv: [0, 3, 4].includes(num(p.netDiv, 4)) ? num(p.netDiv, 4) : 4 };
}

// Kullanıcının kendi eklediği alan türleri: ayrı bir liste tutulmaz, alanların "group" adından çıkarılır.
// Böylece eşitlemede çakışma olmaz; türü kullanan alan kalmayınca tür de kaybolur.
export const cleanGroup = g => (typeof g === 'string' ? g.replace(/\s+/g, ' ').trim().slice(0, 40) : '');
export function areaGroups() {
  const seen = new Map();
  for (const a of areas(true)) { const g = cleanGroup(a.group); if (g && !seen.has(g.toLocaleLowerCase('tr'))) seen.set(g.toLocaleLowerCase('tr'), { label: g, kind: a.kind }); }
  return [...seen.values()];
}
export const kindLabel = a => cleanGroup(a.group) || (AREA_KINDS[a.kind] || AREA_KINDS.diger).label;

// ---------- alanlar ----------
export const areas = (withArchived = false) => S.all('areas').filter(a => withArchived || !a.archived).sort((a, b) => num(a.order) - num(b.order) || String(a.name).localeCompare(String(b.name), 'tr'));
export const areaById = id => S.get('areas', id);
export const topicsOf = areaId => S.all('topics').filter(t => t.areaId === areaId).sort((a, b) => num(a.order) - num(b.order));
export function areaByName(name) { const n = norm(name); return areas(true).find(a => norm(a.name) === n); }

// ---------- oturumlar ----------
export const sessionsBetween = (from, to) => S.all('sessions').filter(x => x.day >= from && x.day < to);
export function minutesBetween(from, to, areaId) {
  return sum(sessionsBetween(from, to).filter(x => !areaId || x.areaId === areaId).map(x => num(x.min)));
}
export const weekMinutes = (ws = weekStart()) => minutesBetween(ws, addDays(ws, 7));
export const dayMinutes = k => minutesBetween(k, addDays(k, 1));

export function dailySeries(days = 14) {
  const out = [];
  const today = dkey();
  for (let i = days - 1; i >= 0; i--) { const k = addDays(today, -i); out.push({ k, min: dayMinutes(k) }); }
  return out;
}

// ---------- sorular ----------
export function netOf(correct, wrong, div) { return div > 0 ? correct - wrong / div : correct; }
export function qStats(filterFn = () => true) {
  const logs = S.all('qlogs').filter(filterFn);
  let total = 0, correct = 0, wrong = 0, empty = 0, net = 0, min = 0;
  for (const l of logs) {
    const c = num(l.correct), w = num(l.wrong), e = num(l.empty);
    const a = areaById(l.areaId);
    total += c + w + e; correct += c; wrong += w; empty += e; min += num(l.min);
    net += netOf(c, w, a ? num(a.netDiv, 0) : 0);
  }
  return { n: logs.length, total, correct, wrong, empty, net, min, acc: total ? correct / (correct + wrong + empty) : 0 };
}

// ---------- tekrar planı (aralıklı tekrar) ----------
// Aralıklar gün cinsinden. Puan: 0 = unuttum, 1 = zor, 2 = iyi, 3 = kolay
export const INTERVALS = [1, 2, 4, 7, 15, 30, 60, 120];
export function nextReview(level, rating) {
  let L = Math.max(0, Math.min(INTERVALS.length - 1, num(level)));
  if (rating === 0) L = 0;
  else if (rating === 2) L = Math.min(INTERVALS.length - 1, L + 1);
  else if (rating === 3) L = Math.min(INTERVALS.length - 1, L + 2);
  const days = rating === 1 ? Math.max(1, Math.round(INTERVALS[L] / 2)) : INTERVALS[L];
  return { level: L, next: addDays(dkey(), days), days };
}
export function dueReviews(k = dkey()) {
  const topics = S.all('topics').filter(t => t.next && t.next <= k && t.status !== 'yeni' && areaById(t.areaId));
  const mistakes = S.all('mistakes').filter(m => m.next && m.next <= k && !m.solved);
  return { topics, mistakes, total: topics.length + mistakes.length };
}

// ---------- görevler ----------
export function todayTasks() {
  const k = dkey();
  return S.all('tasks').filter(t => !t.done && (t.today || (t.due && t.due <= k)))
    .sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
}
export function upcomingTasks() {
  const k = dkey();
  return S.all('tasks').filter(t => !t.done && !t.today && t.due && t.due > k).sort((a, b) => (a.due < b.due ? -1 : 1));
}
export const looseTasks = () => S.all('tasks').filter(t => !t.done && !t.today && !t.due);
export function doneTasks(days = 7) {
  const since = Date.now() - days * 864e5;
  return S.all('tasks').filter(t => t.done && num(t.doneAt) >= since).sort((a, b) => num(b.doneAt) - num(a.doneAt));
}

// ---------- kanıt dosyası (zor anlar için) ----------
export function evidence(days = 7) {
  const today = dkey(), from = addDays(today, -(days - 1)), to = addDays(today, 1);
  const ses = sessionsBetween(from, to);
  const q = qStats(l => l.day >= from && l.day < to);
  const since = Date.now() - days * 864e5;
  const tasksDone = S.all('tasks').filter(t => t.done && num(t.doneAt) >= since).length;
  const activeDays = new Set([...ses.map(x => x.day), ...S.all('qlogs').filter(l => l.day >= from).map(l => l.day)]).size;
  return { min: sum(ses.map(x => num(x.min))), sessions: ses.length, questions: q.total, correct: q.correct, tasksDone, activeDays };
}

// ---------- kişisel örüntüler ----------
// En verimli saat dilimleri: oturum dakikası × odak puanı
export function bestHours() {
  const ses = S.all('sessions').filter(x => num(x.min) >= 5 && x.start && num(x.focus) > 0); // yalnızca odak puanı verilmiş oturumlar
  if (ses.length < 8) return null;
  const buckets = new Array(8).fill(0).map(() => ({ min: 0, score: 0, n: 0 })); // 3 saatlik dilimler
  for (const x of ses) {
    const hr = new Date(num(x.start)).getHours();
    const b = buckets[Math.floor(hr / 3)];
    b.min += num(x.min); b.n++; b.score += num(x.focus, 3) * num(x.min);
  }
  return buckets.map((b, i) => ({ from: i * 3, to: i * 3 + 3, min: b.min, n: b.n, avgFocus: b.min ? b.score / b.min : 0 }))
    .filter(b => b.n >= 2);
}

// Planlama yanılgısı: gerçek süre / tahmin
export function estimateRatio() {
  const ratios = S.all('tasks').filter(t => t.done && num(t.est) > 0 && num(t.actual) > 0).map(t => num(t.actual) / num(t.est));
  if (ratios.length < 3) return { n: ratios.length, ratio: null };
  return { n: ratios.length, ratio: median(ratios) };
}

// Uyku ile odak dakikası arasındaki (nedensel olmayan!) ilişki
export function sleepVsFocus() {
  const cks = S.all('checkins').filter(c => num(c.sleep) > 0);
  const good = [], low = [];
  for (const c of cks) {
    const m = dayMinutes(c.id);
    (num(c.sleep) >= 7 ? good : low).push(m);
  }
  if (good.length < 3 || low.length < 3) return null;
  return { good: sum(good) / good.length, low: sum(low) / low.length, nGood: good.length, nLow: low.length };
}

export function medTimingFocus() {
  // İlaç saatine göre oturumların başlangıcı (saat farkı) — yalnızca kullanıcı takip ediyorsa
  const out = [];
  for (const c of S.all('checkins')) {
    if (!c.med || !/^\d{2}:\d{2}$/.test(c.medAt || '')) continue;
    const [hh, mm] = c.medAt.split(':').map(Number);
    const base = new Date(c.id + 'T00:00:00');
    base.setHours(hh, mm, 0, 0);
    for (const x of S.all('sessions').filter(s => s.day === c.id && s.start && num(s.focus) > 0)) {
      out.push({ dh: (num(x.start) - base.getTime()) / 36e5, min: num(x.min), focus: num(x.focus, 3) });
    }
  }
  if (out.length < 6) return null;
  const b = [{ l: 'İlaçtan önce', f: d => d < 0 }, { l: '0–4 saat', f: d => d >= 0 && d < 4 }, { l: '4–8 saat', f: d => d >= 4 && d < 8 }, { l: '8–12 saat', f: d => d >= 8 && d < 12 }, { l: '12+ saat', f: d => d >= 12 }];
  return b.map(x => {
    const g = out.filter(o => x.f(o.dh));
    const min = sum(g.map(o => o.min));
    return { label: x.l, n: g.length, min, avgFocus: min ? sum(g.map(o => o.focus * o.min)) / min : 0 };
  });
}

// ---------- eksikler ----------
export const weakTopics = () => S.all('topics').filter(t => t.weak && areaById(t.areaId) && !areaById(t.areaId).archived);
// En az minQ soru çözülmüş ve isabeti eşiğin altında kalan konular
export function lowAccTopics(minQ = 10, thr = 0.6) {
  const by = {};
  for (const l of S.all('qlogs')) {
    if (!l.topicId) continue;
    const b = by[l.topicId] || (by[l.topicId] = { c: 0, t: 0 });
    b.c += num(l.correct); b.t += num(l.correct) + num(l.wrong) + num(l.empty);
  }
  return Object.entries(by).map(([id, b]) => ({ topic: S.get('topics', id), acc: b.t ? b.c / b.t : 0, total: b.t }))
    .filter(x => x.topic && areaById(x.topic.areaId) && x.total >= minQ && x.acc < thr).sort((a, b) => a.acc - b.acc);
}
export function openTopicTodos() {
  const out = [];
  for (const t of S.all('topics')) for (const td of t.todos || []) if (!td.done && areaById(t.areaId)) out.push({ topic: t, todo: td });
  return out;
}

// ---------- denemeler ----------
export const exams = () => S.all('exams').sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : num(b.at) - num(a.at)));
export function examNet(ex) {
  let net = 0;
  for (const r of ex.rows || []) { const a = areaById(r.areaId); net += netOf(num(r.c), num(r.w), a ? num(a.netDiv) : num(r.div, 4)); }
  return net;
}
export const examTotal = ex => sum((ex.rows || []).map(r => num(r.c) + num(r.w) + num(r.e)));

// ---------- bugün yapılanlar ----------
export function doneOn(k = dkey()) {
  const start = new Date(k + 'T00:00:00').getTime(), end = start + 864e5;
  return {
    sessions: S.all('sessions').filter(x => x.day === k).sort((a, b) => num(a.start) - num(b.start)),
    qlogs: S.all('qlogs').filter(l => l.day === k),
    tasks: S.all('tasks').filter(t => t.done && num(t.doneAt) >= start && num(t.doneAt) < end),
    exams: S.all('exams').filter(e => e.day === k),
  };
}
export const projects = () => areas().filter(a => a.kind === 'proje');

export const daysSince = ms => (ms ? Math.floor((Date.now() - ms) / 864e5) : Infinity);
export const isFuture = k => k && diffDays(dkey(), k) > 0;

// ---------- başlangıç şablonları ----------
const Y = (name, color) => ({ name, kind: 'ders', color, netDiv: 4 });
export const TEMPLATES = [
  { id: 'tyt', label: 'YKS – TYT', areas: [Y('TYT Türkçe', '#ff9a3c'), Y('TYT Matematik', '#7fb2ff'), Y('TYT Geometri', '#5ec2b7'), Y('TYT Fizik', '#a78bfa'), Y('TYT Kimya', '#7bd389'), Y('TYT Biyoloji', '#f472b6'), Y('TYT Tarih', '#c9a27a'), Y('TYT Coğrafya', '#ffcf6b'), Y('TYT Felsefe', '#9aa7b8'), Y('TYT Din Kültürü', '#ff6b5e')] },
  { id: 'say', label: 'AYT – Sayısal', areas: [Y('AYT Matematik', '#7fb2ff'), Y('AYT Geometri', '#5ec2b7'), Y('AYT Fizik', '#a78bfa'), Y('AYT Kimya', '#7bd389'), Y('AYT Biyoloji', '#f472b6')] },
  { id: 'ea', label: 'AYT – Eşit Ağırlık', areas: [Y('AYT Matematik', '#7fb2ff'), Y('AYT Geometri', '#5ec2b7'), Y('AYT Edebiyat', '#ff9a3c'), Y('AYT Tarih-1', '#c9a27a'), Y('AYT Coğrafya-1', '#ffcf6b')] },
  { id: 'soz', label: 'AYT – Sözel', areas: [Y('AYT Edebiyat', '#ff9a3c'), Y('AYT Tarih-1', '#c9a27a'), Y('AYT Coğrafya-1', '#ffcf6b'), Y('AYT Tarih-2', '#ff6b5e'), Y('AYT Coğrafya-2', '#7bd389'), Y('AYT Felsefe Grubu', '#9aa7b8'), Y('AYT Din Kültürü', '#a78bfa')] },
  { id: 'dil', label: 'YDT – Yabancı dil', areas: [Y('YDT İngilizce', '#7fb2ff')] },
  { id: 'proje', label: 'Bir proje', areas: [{ name: 'Projem', kind: 'proje', color: '#a78bfa', netDiv: 0 }] },
  { id: 'gelisim', label: 'Kişisel gelişim', areas: [{ name: 'Okuma', kind: 'gelisim', color: '#5ec2b7', netDiv: 0 }, { name: 'Yeni beceri', kind: 'gelisim', color: '#f472b6', netDiv: 0 }] },
  { id: 'saglik', label: 'Sağlık ve spor', areas: [{ name: 'Hareket', kind: 'saglik', color: '#7bd389', netDiv: 0 }] },
];

export function addArea(fields) {
  const existing = areaByName(fields.name);
  if (existing && !existing.archived) return existing;
  const order = areas(true).length;
  return S.put('areas', { name: fields.name, kind: fields.kind || 'ders', color: safeColor(fields.color), netDiv: num(fields.netDiv, 0), order, archived: false, ...(cleanGroup(fields.group) ? { group: cleanGroup(fields.group) } : {}) });
}
