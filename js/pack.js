// Çıra — yedek, paket (paylaşım / Claude) ve dışa aktarma
//
// İki dosya türü var:
//  1) Yedek   { cira: "yedek", v: 1, coll: {...} }   → tüm veri, birleştirilerek geri yüklenir
//  2) Paket   { cira: "paket", v: 1, ad, icerik: {...} } → isimlerle eşleşen, okunabilir ekleme listesi
// İkisi de isteğe bağlı olarak parola ile mühürlenebilir: { cira: "sifreli", ... }
// İçe aktarılan HER ŞEY güvenilmeyen veri sayılır: alanlar tek tek doğrulanır, uzunluklar kırpılır.
import * as S from './store.js';
import * as C from './crypto.js';
import * as D from './data.js';
import { dkey, addDays, isKey, num, str, norm, uid, weekStart, sum } from './util.js';

export async function parseAny(text, askPass) {
  let obj;
  try { obj = JSON.parse(String(text).trim()); }
  catch { throw new Error('Bu metin geçerli bir Çıra dosyası/paketi değil (JSON okunamadı).'); }
  if (C.isSealed(obj)) {
    const pass = await askPass();
    if (!pass) return null;
    obj = await C.openWithPass(obj, pass);
  }
  if (!obj || typeof obj !== 'object') throw new Error('Tanınmayan içerik');
  if (obj.cira === 'yedek' && obj.coll) return { kind: 'yedek', obj };
  if (obj.cira === 'paket' && obj.icerik) return { kind: 'paket', obj };
  throw new Error('Tanınmayan içerik. Beklenen: Çıra yedeği veya Çıra paketi.');
}

// ---------- yedek ----------
export async function makeBackup(pass) {
  const data = S.exportAll();
  const text = pass ? await C.sealWithPass(data, pass) : JSON.stringify(data);
  S.setLocal({ lastBackup: Date.now() });
  return { text, filename: `cira-yedek-${dkey()}${pass ? '-sifreli' : ''}.cira` };
}
export function restoreBackup(obj) { return S.merge(S.flattenColl(obj.coll), 'import'); }

// ---------- paket doğrulama ----------
const T = (v, max) => str(v, max).trim();
const tryKey = v => (isKey(v) ? v : null);
function cleanArea(a) {
  const name = T(a.ad ?? a.name, 60);
  if (!name) return null;
  const kind = D.AREA_KINDS[a.tur ?? a.kind] ? (a.tur ?? a.kind) : 'ders';
  return { name, kind, group: D.cleanGroup(a.grup ?? a.group), color: D.safeColor(a.renk ?? a.color), netDiv: Math.max(0, Math.min(10, num(a.yanlisOrani ?? a.netDiv, kind === 'ders' ? D.profile().netDiv : 0))) };
}
const STATUS_IN = { baslanmadi: 'yeni', yeni: 'yeni', calisiliyor: 'calisiliyor', tekrar: 'tekrar', tamam: 'tamam', oturdu: 'tamam' };

export function previewPack(pack) {
  const ic = pack.icerik || {};
  const ops = [];
  const arr = (v, max = 500) => (Array.isArray(v) ? v.slice(0, max) : []);
  const areaNames = new Map(); // norm(ad) -> {mevcut veya yeni}

  for (const a of arr(ic.alanlar, 100)) {
    const c = cleanArea(a || {});
    if (!c) continue;
    const ex = D.areaByName(c.name);
    areaNames.set(norm(c.name), true);
    ops.push({ type: 'area', data: c, exists: !!ex, label: c.name, note: ex ? 'zaten var — atlanacak' : (c.group || D.AREA_KINDS[c.kind].label) });
  }
  const areaOk = name => { const n = norm(name); return areaNames.has(n) || !!D.areaByName(name); };

  for (const t of arr(ic.konular, 2000)) {
    const name = T(t && (t.ad ?? t.name), 120), alan = T(t && (t.alan ?? t.area), 60);
    if (!name || !alan || !areaOk(alan)) continue;
    const a = D.areaByName(alan);
    const ex = a ? D.topicsOf(a.id).find(x => norm(x.name) === norm(name)) : null;
    const weak = t.eksik === true;
    const todos = arr(t.yapilacaklar, 50).map(x => T(x, 160)).filter(Boolean);
    // Var olan konuya yalnızca "eksik" işareti ve yeni yapılacaklar eklenebilir; adı, durumu ve notu değişmez
    const newTodos = ex ? todos.filter(x => !(ex.todos || []).some(y => norm(y.text) === norm(x))) : todos;
    const upd = ex && ((weak && !ex.weak) || newTodos.length);
    const what = [weak && !(ex && ex.weak) ? 'eksik' : null, newTodos.length ? `${newTodos.length} yapılacak` : null].filter(Boolean).join(', ');
    ops.push({ type: 'topic', data: { name, alan, status: STATUS_IN[t.durum] || 'yeni', note: T(t.not, 2000), weak, todos: newTodos, update: upd ? ex.id : null }, exists: !!ex && !upd, label: `${alan} › ${name}`, note: ex ? (upd ? 'var olan konu: ' + what + ' eklenecek' : 'zaten var — atlanacak') : 'konu' + (what ? ' · ' + what : '') });
  }
  for (const g of arr(ic.gorevler, 500)) {
    const title = T(g && (g.baslik ?? g.title), 160);
    if (!title) continue;
    const alan = T(g.alan, 60);
    const qTarget = Math.max(0, Math.min(1000, Math.round(num(g.soruHedefi, 0))));
    ops.push({ type: 'task', data: { title, alan: alan && areaOk(alan) ? alan : '', konu: T(g.konu, 120), est: Math.max(0, Math.min(600, num(g.sure ?? g.est, 0))), qTarget, first: T(g.ilkAdim, 200), due: tryKey(g.tarih), today: !!g.bugun }, exists: false, label: title, note: ['görev', qTarget ? qTarget + ' soru' : null, g.tarih && tryKey(g.tarih) ? g.tarih : null].filter(Boolean).join(' · ') });
  }
  for (const g of arr(ic.hedefler, 100)) {
    const title = T(g && (g.baslik ?? g.title), 160);
    if (!title) continue;
    const ex = S.all('goals').some(x => norm(x.title) === norm(title));
    const w = g.woop || {};
    ops.push({
      type: 'goal', exists: ex, label: title, note: ex ? 'zaten var — atlanacak' : 'hedef',
      data: {
        title, kind: D.GOAL_KINDS[g.tur] ? g.tur : 'diger', why: T(g.neden, 1000),
        woop: { wish: T(w.dilek, 500), outcome: T(w.sonuc, 500), obstacle: T(w.engel, 500), plan: T(w.plan, 500) },
        ifs: arr(g.egerIse, 20).map(x => T(x, 300)).filter(Boolean),
        steps: arr(g.adimlar, 50).map(x => T(x, 200)).filter(Boolean),
        unit: T(g.birim, 20), target: Math.max(0, num(g.hedefDeger, 0)), deadline: tryKey(g.bitis), alan: T(g.alan, 60),
      },
    });
  }
  for (const b of arr(ic.gunPlani, 300)) {
    const day = tryKey(b && b.tarih), m = /^(\d{1,2}):(\d{2})$/.exec(T(b && b.baslangic, 5));
    const title = T(b && b.baslik, 80);
    if (!day || !m || +m[1] > 23 || +m[2] > 59 || !title) continue;
    const start = +m[1] * 60 + +m[2], min = Math.max(5, Math.min(24 * 60 - start, Math.round(num(b.sure, 60))));
    const alan = T(b.alan, 60);
    const ex = S.all('blocks').some(x => x.day === day && num(x.start) === start && norm(x.title) === norm(title));
    ops.push({ type: 'block', data: { day, start, min, title, alan: alan && areaOk(alan) ? alan : '' }, exists: ex, label: `${day} ${T(b.baslangic, 5)} · ${title}`, note: ex ? 'zaten var — atlanacak' : 'gün planı · ' + min + ' dk' });
  }
  for (const n of arr(ic.notlar, 200)) {
    const text = T(n && (n.metin ?? n.text), 20000);
    if (!text) continue;
    ops.push({ type: 'note', data: { title: T(n.baslik, 120), text, kind: 'not' }, exists: false, label: T(n.baslik, 60) || text.slice(0, 50), note: 'not' });
  }
  if (ic.pusula && typeof ic.pusula === 'object') {
    const p = ic.pusula;
    const data = { why: T(p.neden, 3000), letter: T(p.mektup, 5000), values: arr(p.degerler, 12).map(x => T(x, 40)).filter(Boolean), rules: arr(p.kurallar, 20).map(x => T(x, 300)).filter(Boolean) };
    if (data.why || data.letter || data.values.length || data.rules.length) ops.push({ type: 'pusula', data, exists: false, label: 'Pusula', note: 'boş alanlar doldurulur, kurallar eklenir' });
  }
  return ops;
}

export function applyPack(ops) {
  let n = 0;
  const areaId = name => { const a = D.areaByName(name); return a ? a.id : null; };
  for (const op of ops.filter(o => o.type === 'area' && !o.exists)) { D.addArea(op.data); n++; }
  const orderBase = {};
  const mkTodos = list => list.map(text => ({ id: uid(6), text, done: false }));
  for (const op of ops.filter(o => o.type === 'topic' && !o.exists)) {
    const d = op.data;
    if (d.update) {
      const cur = S.get('topics', d.update);
      if (!cur) continue;
      S.patch('topics', cur.id, { weak: cur.weak || d.weak, todos: [...(cur.todos || []), ...mkTodos(d.todos)].slice(0, 50) });
      n++;
      continue;
    }
    const aid = areaId(d.alan);
    if (!aid) continue;
    orderBase[aid] = orderBase[aid] ?? D.topicsOf(aid).length;
    S.put('topics', { areaId: aid, name: d.name, status: d.status, conf: 0, note: d.note, level: 0, next: d.status === 'yeni' ? null : addDays(dkey(), 1), order: orderBase[aid]++, weak: d.weak, todos: mkTodos(d.todos) });
    n++;
  }
  for (const op of ops.filter(o => o.type === 'task')) {
    const d = op.data, aid = d.alan ? areaId(d.alan) : null;
    const topic = aid && d.konu ? D.topicsOf(aid).find(t => norm(t.name) === norm(d.konu)) : null;
    S.put('tasks', { title: d.title, areaId: aid, topicId: topic ? topic.id : null, est: d.est, qTarget: d.qTarget, qDone: 0, first: d.first, due: d.due, today: d.today, done: false, actual: 0 });
    n++;
  }
  for (const op of ops.filter(o => o.type === 'goal' && !o.exists)) {
    const d = op.data;
    S.put('goals', { title: d.title, kind: d.kind, why: d.why, woop: d.woop, ifs: d.ifs, steps: d.steps.map(t => ({ id: uid(6), text: t, done: false })), unit: d.unit, target: d.target, current: 0, deadline: d.deadline, areaId: d.alan ? areaId(d.alan) : null, done: false, logs: [] });
    n++;
  }
  for (const op of ops.filter(o => o.type === 'block' && !o.exists)) {
    const d = op.data;
    S.put('blocks', { day: d.day, start: d.start, min: d.min, title: d.title, areaId: d.alan ? areaId(d.alan) || '' : '', taskId: '', done: false });
    n++;
  }
  for (const op of ops.filter(o => o.type === 'note')) { S.put('notes', { ...op.data, day: dkey(), pinned: false }); n++; }
  const pu = ops.find(o => o.type === 'pusula');
  if (pu) {
    const cur = S.single('pusula');
    S.setSingle('pusula', {
      why: cur.why || pu.data.why, letter: cur.letter || pu.data.letter,
      values: Array.from(new Set([...(cur.values || []), ...pu.data.values])).slice(0, 12),
      rules: [...(cur.rules || []), ...pu.data.rules.filter(r => !(cur.rules || []).includes(r))].slice(0, 30),
      wins: cur.wins || [],
    });
    n++;
  }
  return n;
}

// ---------- başkasıyla paylaşmak için paket oluştur ----------
export function buildPack({ areaIds = [], goalIds = [], withTasks = false, name = 'Çıra paketi', desc = '' }) {
  const icerik = { alanlar: [], konular: [], gorevler: [], hedefler: [] };
  for (const id of areaIds) {
    const a = D.areaById(id);
    if (!a) continue;
    icerik.alanlar.push({ ad: a.name, tur: a.kind, renk: a.color, yanlisOrani: num(a.netDiv) });
    for (const t of D.topicsOf(id)) icerik.konular.push({ alan: a.name, ad: t.name });
    if (withTasks) for (const t of S.all('tasks').filter(x => x.areaId === id && !x.done)) icerik.gorevler.push({ alan: a.name, baslik: t.title, sure: num(t.est), ilkAdim: t.first || '' });
  }
  for (const id of goalIds) {
    const g = S.get('goals', id);
    if (!g) continue;
    const a = g.areaId ? D.areaById(g.areaId) : null;
    icerik.hedefler.push({ baslik: g.title, tur: g.kind, neden: g.why || '', woop: { dilek: g.woop?.wish || '', sonuc: g.woop?.outcome || '', engel: g.woop?.obstacle || '', plan: g.woop?.plan || '' }, egerIse: g.ifs || [], adimlar: (g.steps || []).map(s => s.text), birim: g.unit || '', hedefDeger: num(g.target), bitis: g.deadline || null, alan: a ? a.name : '' });
  }
  return { cira: 'paket', v: 1, ad: name, aciklama: desc, olusturan: S.local.deviceName, tarih: dkey(), icerik };
}

// ---------- Claude için özet ----------
export function claudeSummary({ topics = true, study = true, questions = true, goals = true, tasks = true, checkins = false, notes = false } = {}) {
  const today = dkey(), from30 = addDays(today, -29);
  const out = { cira: 'ozet', v: 1, tarih: today, not: 'Bu özet Çıra uygulamasından kullanıcının isteğiyle dışa aktarıldı.' };
  const p = D.profile();
  out.profil = { haftalikOdakHedefiDk: p.weeklyTarget, haftalikSoruHedefi: p.weeklyQ || null };
  out.alanlar = D.areas().map(a => {
    const o = { ad: a.name, tur: a.kind, yanlisOrani: num(a.netDiv) };
    if (D.cleanGroup(a.group)) o.grup = D.cleanGroup(a.group);
    if (topics) o.konular = D.topicsOf(a.id).map(t => {
      const k = { ad: t.name, durum: t.status, guven: num(t.conf), sonrakiTekrar: t.next || null };
      if (t.weak) k.eksik = true;
      const td = (t.todos || []).filter(x => !x.done).map(x => x.text);
      if (td.length) k.yapilacaklar = td;
      if (questions) { const q = D.qStats(l => l.topicId === t.id); if (q.total) k.soru = { toplam: q.total, isabet: Math.round((q.correct / q.total) * 100) / 100 }; }
      return k;
    });
    if (a.kind === 'proje') { if (a.now) o.suAn = a.now; o.durum = a.pstatus || 'aktif'; }
    if (study) o.son30GunOdakDk = D.minutesBetween(from30, addDays(today, 1), a.id);
    if (questions) {
      const q = D.qStats(l => l.areaId === a.id && l.day >= from30);
      o.son30GunSoru = { toplam: q.total, dogru: q.correct, yanlis: q.wrong, bos: q.empty, net: Math.round(q.net * 100) / 100 };
      const ms = S.all('mistakes').filter(m => m.areaId === a.id && !m.solved);
      const byCause = {};
      for (const m of ms) byCause[m.cause || 'diger'] = (byCause[m.cause || 'diger'] || 0) + 1;
      o.acikHatalar = { adet: ms.length, nedenler: byCause };
    }
    return o;
  });
  if (questions) {
    const ex = D.exams().slice(0, 10);
    if (ex.length) out.sonDenemeler = ex.map(e => ({ ad: e.name || '', tur: e.tur, gun: e.day, net: Math.round(D.examNet(e) * 100) / 100, dersler: (e.rows || []).map(r => ({ ders: D.areaById(r.areaId)?.name || r.label, d: r.c, y: r.w, b: r.e })) }));
  }
  if (study) {
    out.haftalar = [0, 1, 2, 3].map(i => { const ws = addDays(weekStart(), -7 * i); return { hafta: ws, odakDk: D.weekMinutes(ws) }; });
    const er = D.estimateRatio();
    if (er.ratio) out.sureTahminCarpani = Math.round(er.ratio * 100) / 100;
  }
  if (goals) out.hedefler = S.all('goals').filter(g => !g.done).map(g => ({ baslik: g.title, tur: g.kind, bitis: g.deadline || null, ilerleme: g.target ? `${num(g.current)}/${num(g.target)} ${g.unit || ''}`.trim() : null, adimlar: (g.steps || []).map(s => (s.done ? '[x] ' : '[ ] ') + s.text) }));
  if (tasks) out.acikGorevler = S.all('tasks').filter(t => !t.done).slice(0, 80).map(t => ({ baslik: t.title, alan: D.areaById(t.areaId)?.name || null, tarih: t.due || null, tahminDk: num(t.est) || null, soru: num(t.qTarget) ? `${num(t.qDone)}/${num(t.qTarget)}` : null }));
  if (checkins) out.checkin14Gun = S.all('checkins').filter(c => c.id >= addDays(today, -13)).sort((a, b) => (a.id < b.id ? -1 : 1)).map(c => ({ gun: c.id, uyku: num(c.sleep) || null, enerji: num(c.energy) || null, ruhHali: num(c.mood) || null }));
  if (notes) out.notlar = S.all('notes').filter(n => n.kind === 'not' || n.kind === 'haftalik').slice(0, 30).map(n => ({ baslik: n.title || '', metin: str(n.text, 1500) }));
  return out;
}

export const CLAUDE_PROMPT = `Çıra uygulamamın özeti aşağıda (JSON). Buna bakarak benim için bir "Çıra paketi" hazırla.
Kurallar: Yanıtın sonunda tek bir JSON kod bloğu olsun; biçim:
{"cira":"paket","v":1,"ad":"...","aciklama":"...","icerik":{"alanlar":[{"ad":"","tur":"ders|proje|gelisim|saglik|diger","grup":"(isteğe bağlı kendi tür adı)","yanlisOrani":4}],"konular":[{"alan":"","ad":"","durum":"baslanmadi|calisiliyor|tekrar|tamam","eksik":false,"yapilacaklar":[""]}],"gorevler":[{"baslik":"","alan":"","konu":"","sure":30,"soruHedefi":0,"ilkAdim":"2 dakikalık ilk adım","tarih":"YYYY-AA-GG","bugun":false}],"hedefler":[{"baslik":"","tur":"ders|proje|gelisim|saglik|diger","neden":"","woop":{"dilek":"","sonuc":"","engel":"","plan":""},"egerIse":["Eğer ..., o zaman ..."],"adimlar":[""],"birim":"","hedefDeger":0,"bitis":"YYYY-AA-GG","alan":""}],"gunPlani":[{"tarih":"YYYY-AA-GG","baslangic":"SS:DD","sure":60,"baslik":"","alan":""}],"notlar":[{"baslik":"","metin":""}]}}
Mevcut alan ve konuları tekrar ekleme; yalnızca eksik olanları ve yeni görevleri ekle. Var olan bir konuyu aynı adla yazarsan yalnızca "eksik" işareti ve yeni "yapilacaklar" eklenir. Soru çözme görevlerinde "soruHedefi" ver. Günü saat saat planlamamı istersem "gunPlani" kullan; molaları da blok olarak koy. Görevleri küçük ve gerçekçi tut. Abartılı motivasyon cümleleri yazma.

Benim isteğim: `;

// Claude yanıtından JSON paketini çıkar (kod bloğu içinde ya da düz)
export function extractJson(text) {
  const t = String(text || '');
  const fence = [...t.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1].trim());
  for (const f of fence.reverse()) { if (f.startsWith('{')) return f; }
  const i = t.indexOf('{'), j = t.lastIndexOf('}');
  return i >= 0 && j > i ? t.slice(i, j + 1) : t;
}

export const totalRecords = () => sum(S.COLLS.map(c => S.all(c).length));
