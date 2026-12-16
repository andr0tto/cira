// Çıra — Gidişat (kişisel veriler) ve Haftalık bakış
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, addDays, weekStart, fmtMin, fmtDay, fmtNum, pct, num, str, sum, GUN_KISA, parseKey, rich } from '../util.js';
import { columns, bar, sectionTitle, empty, textarea, toast, chips, burstFrom } from '../ui.js';
import { weekCard } from './today.js';
import { go } from '../nav.js';

const caveat = t => h('p', { class: 'fine' }, icon('alert'), ' ', t);

export function renderStats(ctx) {
  const total = S.all('sessions').length + S.all('qlogs').length;
  if (!total) {
    return h('div', null, empty('chart', 'Henüz veri yok', 'Odak oturumu ya da soru kaydı girdikçe burada kendi örüntülerini göreceksin. Genel tavsiyeler yerine senin verilerin.', h('a', { href: '#/odak', class: 'btn primary' }, icon('play'), 'İlk oturumu başlat')));
  }
  const out = h('div', { class: 'stats' });

  // 14 gün
  const series = D.dailySeries(14).map(x => ({ label: GUN_KISA[parseKey(x.k).getDay()], value: x.min, hl: x.k === dkey() }));
  const s14 = sum(series.map(x => x.value));
  out.append(h('section', { class: 'card' }, sectionTitle('Son 14 gün', h('span', { class: 'muted small' }, fmtMin(s14))), columns(series, { height: 140, fmt: v => v >= 60 ? fmtNum(v / 60) + 's' : v + '' }),
    h('p', { class: 'fine' }, 'Dakika cinsinden odak süresi. Bir gün boş kalırsa sorun değil; eğilim tek günden daha önemli.')));

  out.append(weekCard());

  // bu hafta alanlara göre
  const ws = weekStart();
  const byArea = D.areas().map(a => ({ a, m: D.minutesBetween(ws, addDays(ws, 7), a.id) })).filter(x => x.m > 0).sort((x, y) => y.m - x.m);
  if (byArea.length) {
    const mx = byArea[0].m;
    out.append(h('section', { class: 'card' }, sectionTitle('Bu hafta nereye gitti?'),
      h('div', { class: 'stack-s' }, byArea.map(x => h('div', { class: 'hbar' }, h('div', { class: 'hbar-l' }, x.a.name), bar(x.m / mx, D.safeColor(x.a.color)), h('div', { class: 'hbar-v' }, fmtMin(x.m)))))));
  }

  // sorular
  const q30 = D.qStats(l => l.day >= addDays(dkey(), -29));
  const qAll = D.qStats();
  if (qAll.total) {
    const perArea = D.areas().map(a => ({ a, st: D.qStats(l => l.areaId === a.id && l.day >= addDays(dkey(), -29)) })).filter(x => x.st.total);
    out.append(h('section', { class: 'card' }, sectionTitle('Sorular (30 gün)'),
      h('div', { class: 'kpis' },
        kpi(q30.total, 'soru'), kpi(pct(q30.correct, q30.correct + q30.wrong + q30.empty) + '%', 'doğru'), kpi(fmtNum(q30.net), 'net'), kpi(fmtMin(q30.min), 'süre')),
      perArea.length ? h('div', { class: 'stack-s' }, perArea.map(x => h('div', { class: 'hbar' }, h('div', { class: 'hbar-l' }, x.a.name), bar(x.st.acc, D.safeColor(x.a.color)), h('div', { class: 'hbar-v' }, `${Math.round(x.st.acc * 100)}% · ${x.st.total}`)))) : null,
      h('p', { class: 'fine' }, 'Doğruluk = doğru / (doğru + yanlış + boş). Az soruda yüzdeler çok oynak olur; 50+ soruya kadar yorum yapmak için erken.')));
  }

  // hata nedenleri
  const ms = S.all('mistakes');
  if (ms.length >= 3) {
    const cnt = {};
    for (const m of ms) cnt[m.cause || 'diger'] = (cnt[m.cause || 'diger'] || 0) + 1;
    const rows = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    const top = rows[0][0];
    const tip = { bilgi: 'Çoğu hata bilgi eksiğinden: konuyu tekrar defterine ve aralıklı tekrara al.', dikkat: 'Çoğu hata dikkatten: işlem kontrolü ve soruyu sonuna kadar okumayı bir kural yap.', okuma: 'Çoğu hata soruyu yanlış okumaktan: kökü altını çizerek oku, "değildir"leri işaretle.', sure: 'Çoğu hata süreden: süreli deneme ve turlama (önce emin olduklarını çöz) dene.', yontem: 'Çoğu hata yöntemden: çözümlü örneklere dön, sonra benzer soruyu kendin çöz.', diger: '' }[top];
    out.append(h('section', { class: 'card' }, sectionTitle('Hataların nereden geliyor?', h('a', { href: '#/yazi/hata', class: 'fine' }, 'Neden önemli?')),
      h('div', { class: 'stack-s' }, rows.map(([c, n]) => h('div', { class: 'hbar' }, h('div', { class: 'hbar-l' }, D.CAUSES[c] || c), bar(n / ms.length), h('div', { class: 'hbar-v' }, `${n} · ${pct(n, ms.length)}%`)))),
      tip ? h('p', { class: 'small' }, tip) : null));
  }

  // kişisel örüntüler
  const pats = h('section', null, sectionTitle('Senin örüntülerin'));
  let any = false;
  const bh = D.bestHours();
  if (bh && bh.length) {
    any = true;
    const best = [...bh].sort((a, b) => b.avgFocus - a.avgFocus)[0];
    pats.append(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Saat dilimleri'),
      columns(bh.map(b => ({ label: `${String(b.from).padStart(2, '0')}–${String(b.to).padStart(2, '0')}`, value: Math.round(b.avgFocus * 10) / 10, hl: b === best })), { height: 120, fmt: v => fmtNum(v) }),
      h('p', { class: 'small' }, rich(`Kendi puanladığın odak en yüksek **${String(best.from).padStart(2, '0')}:00–${String(best.to).padStart(2, '0')}:00** arasında (ortalama ${fmtNum(best.avgFocus)}/5, ${best.n} oturum).`)),
      caveat('Bu sadece bir ilişki. O saatlerde zaten daha kolay işleri seçiyor olabilirsin. Deneme yap: zor işi bu dilime koy ve sonucu karşılaştır.')));
  }
  const er = D.estimateRatio();
  if (er.ratio) {
    any = true;
    const r = er.ratio;
    pats.append(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Süre tahminlerin'),
      h('div', { class: 'big-num' }, '×' + fmtNum(r, 2)),
      h('p', { class: 'small' }, r > 1.15 ? rich(`İşler tahmininden genelde **${fmtNum(r, 2)} kat** uzun sürüyor (${er.n} görevin ortancası). Bu çok yaygın ve adı "planlama yanılgısı". Yeni görevlerde tahminini bu sayıyla çarp.`)
        : r < 0.85 ? `İşleri tahmininden hızlı bitiriyorsun (×${fmtNum(r, 2)}, ${er.n} görev). Planlarını biraz daha dolu yapabilirsin.`
          : `Tahminlerin oldukça isabetli (×${fmtNum(r, 2)}, ${er.n} görev).`),
      h('a', { href: '#/yazi/zaman', class: 'more-link' }, 'Zaman algısı ve DEHB →')));
  } else if (er.n > 0) {
    pats.append(h('p', { class: 'fine' }, `Süre tahmini analizi için tahminli ve bitmiş ${3 - er.n} görev daha gerekiyor.`));
  }
  const sv = D.sleepVsFocus();
  if (sv) {
    any = true;
    pats.append(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Uyku ve çalışma'),
      h('div', { class: 'kpis' }, kpi(fmtMin(Math.round(sv.good)), `7+ saat uyunan günler (${sv.nGood})`), kpi(fmtMin(Math.round(sv.low)), `daha az uyunan günler (${sv.nLow})`)),
      caveat('Bu karşılaştırma neden-sonuç göstermez: stresli günler hem uykuyu hem çalışmayı etkileyebilir. Ama uykunun öğrenmeye etkisi deneysel çalışmalarda ayrıca gösterildi.'),
      h('a', { href: '#/yazi/uyku', class: 'more-link' }, 'Uyku ve öğrenme →')));
  }
  if (D.profile().medTrack) {
    const mt = D.medTimingFocus();
    if (mt) {
      any = true;
      const rows = mt.filter(x => x.n);
      pats.append(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'İlaç saatine göre oturumlar'),
        h('div', { class: 'stack-s' }, rows.map(x => h('div', { class: 'hbar' }, h('div', { class: 'hbar-l' }, x.label), bar(x.avgFocus / 5), h('div', { class: 'hbar-v' }, `${fmtNum(x.avgFocus)}/5 · ${fmtMin(x.min)}`)))),
        caveat('Kendi kaydettiğin odak puanına göre. Doz ve zamanlama kararlarını tek başına bu verilere göre değil, doktorunla konuşarak ver. Bu tabloyu kontrol randevusunda göstermek işe yarayabilir.')));
    } else {
      pats.append(h('p', { class: 'fine' }, 'İlaç saati analizi için check-in\'lerde ilaç saatini girdiğin günlerde en az 6 oturum gerekiyor.'));
    }
  }
  if (!any) pats.append(h('p', { class: 'muted small' }, 'Daha fazla oturum ve check-in biriktikçe (genelde 1–2 hafta) burada saat dilimi, süre tahmini ve uyku örüntülerin görünecek.'));
  out.append(pats);

  out.append(h('a', { href: '#/haftalik', class: 'card opt' }, icon('calendar'), h('div', null, h('b', null, 'Haftalık bakış'), h('span', { class: 'muted small' }, 'Haftayı 3 soruyla kapat'))));
  return out;
}

function kpi(v, l) { return h('div', { class: 'kpi' }, h('div', { class: 'kpi-v' }, String(v)), h('div', { class: 'kpi-l' }, l)); }

// ================================================================ HAFTALIK BAKIŞ
export function renderWeekly(ctx) {
  const today = dkey();
  const thisWs = weekStart();
  // Pazartesi ise geçen haftayı göster
  const ws = parseKey(today).getDay() === 1 && !ctx.q.bu ? addDays(thisWs, -7) : thisWs;
  const we = addDays(ws, 7);
  const min = D.minutesBetween(ws, we);
  const prevMin = D.minutesBetween(addDays(ws, -7), ws);
  const q = D.qStats(l => l.day >= ws && l.day < we);
  const done = S.all('tasks').filter(t => t.done && t.doneAt && dkey(new Date(num(t.doneAt))) >= ws && dkey(new Date(num(t.doneAt))) < we);
  const days = new Set(D.sessionsBetween(ws, we).map(x => x.day)).size;
  const target = D.profile().weeklyTarget;
  const existing = S.all('notes').find(n => n.kind === 'haftalik' && n.week === ws);

  const qs = [
    ['iyi', 'Bu hafta ne iyi gitti?', 'Küçük şeyler de sayılır.'],
    ['zor', 'Ne zorladı? Neden olmuş olabilir?', 'Kişiyi değil koşulu düşün: saat, ortam, uyku, görevin büyüklüğü…'],
    ['degis', 'Gelecek hafta tek bir şeyi değiştirecek olsan ne olurdu?', 'Mümkünse eğer–o zaman şeklinde yaz.'],
  ];
  const ans = existing && existing.answers ? existing.answers : {};
  const fields = qs.map(([k, title, hint]) => {
    const t = textarea({ rows: 2, maxLength: 2000, value: ans[k] || '' });
    t.dataset.k = k;
    return { k, title, hint, t };
  });

  const save = e => {
    const answers = {};
    for (const f of fields) answers[f.k] = str(f.t.value, 2000).trim();
    if (!Object.values(answers).some(Boolean)) { toast('En az bir soruyu cevapla'); return; }
    const text = qs.map(([k, title]) => answers[k] ? `${title}\n${answers[k]}` : '').filter(Boolean).join('\n\n');
    const stats = `${fmtMin(min)} odak · ${days} gün · ${q.total} soru · ${done.length} görev`;
    if (existing) S.patch('notes', existing.id, { text, answers, stats });
    else S.put('notes', { kind: 'haftalik', title: `Hafta: ${fmtDay(ws, false)}`, text, answers, stats, week: ws, day: today, pinned: false });
    if (answers.degis && /eğer|ise|olursa/i.test(answers.degis)) {
      const pu = S.single('pusula');
      const rules = pu.rules || [];
      if (!rules.includes(answers.degis) && rules.length < 30) S.setSingle('pusula', { ...pu, rules: [...rules, answers.degis.slice(0, 300)] });
    }
    burstFrom(e.currentTarget);
    toast('Hafta kaydedildi', 'ok');
    go('#/gidisat');
  };

  return h('div', { class: 'weekly' },
    h('p', { class: 'muted' }, `${fmtDay(ws, false)} – ${fmtDay(addDays(we, -1), false)}`),
    h('div', { class: 'card' }, h('div', { class: 'kpis' },
      kpi(fmtMin(min), 'odak'), kpi(days + '/7', 'gün'), kpi(q.total, 'soru'), kpi(done.length, 'görev')),
      target ? h('div', { class: 'stack-s' }, bar(min / target), h('p', { class: 'fine' }, `Haftalık hedef: ${fmtMin(target)} (${pct(min, target)}%)`)) : null,
      prevMin ? h('p', { class: 'fine' }, min >= prevMin ? `Önceki haftadan ${fmtMin(min - prevMin)} fazla.` : `Önceki haftadan ${fmtMin(prevMin - min)} az.`) : null),
    done.length ? h('section', null, sectionTitle('Bitenler'), h('ul', { class: 'done-list' }, done.slice(0, 12).map(t => h('li', null, icon('check'), t.title)))) : null,
    h('section', { class: 'stack' }, sectionTitle('Üç soru'), fields.map(f => h('label', { class: 'field' }, h('span', { class: 'field-label' }, f.title), f.t, h('span', { class: 'field-hint' }, f.hint)))),
    h('p', { class: 'fine' }, 'İlerlemeyi izlemek hedefe ulaşmayı artırıyor; etki, ilerleme kaydedildiğinde ve gözden geçirildiğinde daha büyük (Harkin ve ark., 2016 meta-analizi).'),
    h('button', { class: 'btn primary wide', onclick: save }, icon('check'), existing ? 'Güncelle' : 'Haftayı kapat'));
}
