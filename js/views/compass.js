// Çıra — Pusula (neden, mektup, kurallar, kazanımlar) ve Zor an
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, dkey, addDays, fmtMin, fmtDay, str, uid, debounce, rich, vibrate, prefersReducedMotion } from '../util.js';
import { textarea, input, chips, toast, sectionTitle, burstFrom, confirmBox } from '../ui.js';
import { go, rerender } from '../nav.js';

const VALUE_IDEAS = ['Merak', 'Özgürlük', 'Aile', 'Sağlık', 'Bağımsızlık', 'Üretmek', 'Dürüstlük', 'Öğrenmek', 'Cesaret', 'Huzur', 'Arkadaşlık', 'Adalet', 'Ustalık', 'Yardım etmek'];

// ================================================================ PUSULA
export function renderCompass(ctx) {
  const p = S.single('pusula');
  const save = debounce(fields => S.setSingle('pusula', { ...S.single('pusula'), ...fields }), 500);
  const why = textarea({ value: p.why || '', rows: 3, maxLength: 3000, placeholder: 'Ne için çalışıyorsun? Somut yaz: hangi bölüm, hangi iş, neyi yapabilmek istiyorsun.' });
  const letter = textarea({ value: p.letter || '', rows: 5, maxLength: 5000, placeholder: 'Çalışmak istemediğin bir günde okuyacaksın. Kendine ne hatırlatmak istersin? (ör. işe yarayan yöntem, ilk adım ne olmalı)' });
  why.addEventListener('input', () => save({ why: str(why.value, 3000) }));
  letter.addEventListener('input', () => save({ letter: str(letter.value, 5000) }));
  ctx.onLeave(() => S.setSingle('pusula', { ...S.single('pusula'), why: str(why.value, 3000), letter: str(letter.value, 5000) }));

  // değerler
  const valWrap = h('div');
  const drawVals = () => {
    const cur = S.single('pusula').values || [];
    clear(valWrap).append(
      h('div', { class: 'chips' }, cur.map(v => h('button', { class: 'chip on', onclick: () => { S.setSingle('pusula', { ...S.single('pusula'), values: cur.filter(x => x !== v) }); drawVals(); } }, v, ' ×'))),
      h('div', { class: 'chips faint' }, VALUE_IDEAS.filter(v => !cur.includes(v)).map(v => h('button', { class: 'chip', onclick: () => { if (cur.length >= 12) return; S.setSingle('pusula', { ...S.single('pusula'), values: [...cur, v] }); drawVals(); } }, '+ ' + v))));
  };
  drawVals();

  // kurallar (eğer–o zaman)
  const rulesWrap = h('div', { class: 'list' });
  const ruleIn = input({ placeholder: 'Eğer …, o zaman …', maxLength: 300 });
  const drawRules = () => {
    const cur = S.single('pusula').rules || [];
    clear(rulesWrap).append(...cur.map((r, i) => h('div', { class: 'rule' }, icon('right'), h('span', null, r), h('button', { class: 'icon-btn', 'aria-label': 'Sil', onclick: () => { S.setSingle('pusula', { ...S.single('pusula'), rules: cur.filter((_, j) => j !== i) }); drawRules(); } }, icon('x')))));
  };
  drawRules();
  const addRule = () => {
    const v = str(ruleIn.value, 300).trim();
    if (!v) return;
    const cur = S.single('pusula').rules || [];
    S.setSingle('pusula', { ...S.single('pusula'), rules: [...cur, v].slice(0, 30) });
    ruleIn.value = ''; drawRules();
  };
  ruleIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addRule(); } });

  // kazanımlar
  const winsWrap = h('div', { class: 'list' });
  const winIn = input({ placeholder: 'Küçük ya da büyük: başardığın bir şey', maxLength: 200 });
  const drawWins = () => {
    const cur = S.single('pusula').wins || [];
    clear(winsWrap).append(...[...cur].reverse().map(w => h('div', { class: 'win' }, h('span', { class: 'win-day' }, fmtDay(w.day, false)), h('span', null, w.text),
      h('button', { class: 'icon-btn', 'aria-label': 'Sil', onclick: async () => { if (await confirmBox('Kazanım silinsin mi?', w.text, 'Sil', true)) { S.setSingle('pusula', { ...S.single('pusula'), wins: (S.single('pusula').wins || []).filter(x => x.id !== w.id) }); drawWins(); } } }, icon('x')))));
  };
  drawWins();
  const addWin = e => {
    const v = str(winIn.value, 200).trim();
    if (!v) return;
    S.setSingle('pusula', { ...S.single('pusula'), wins: [...(S.single('pusula').wins || []), { id: uid(6), text: v, day: dkey() }].slice(-300) });
    winIn.value = ''; burstFrom(e.currentTarget || winIn); drawWins();
  };

  return h('div', { class: 'compass' },
    h('div', { class: 'compass-head' }, h('div', { class: 'compass-ic' }, icon('compass')), h('p', { class: 'muted' }, 'Buraya yazdıkların Zor an ekranında karşına çıkar. Hepsi isteğe bağlı.')),
    h('section', null, sectionTitle('Nedenim'), why),
    h('section', null, sectionTitle('Zor bir güne not'), letter, h('p', { class: 'fine' }, rich('Kendine sert değil, iyi bir arkadaşın gibi yaz. Başarısızlık sonrası öz-şefkat, sonraki denemeye daha çok çalışmayla ilişkili bulundu (bkz. **Öz-şefkat**).'))),
    h('section', null, sectionTitle('Değerlerim'), valWrap),
    h('section', null, sectionTitle('Kurallarım', h('a', { href: '#/yazi/eger-ise', class: 'fine' }, 'Neden eğer–o zaman?')), rulesWrap, h('div', { class: 'row gap' }, ruleIn, h('button', { class: 'btn small', onclick: addRule }, 'Ekle')),
      !(S.single('pusula').rules || []).length ? h('p', { class: 'fine' }, 'Örnek: "Eğer telefonu elime almak istersem, o zaman önce aklımdakini Park Alanı\'na yazacağım."') : null),
    h('section', null, sectionTitle('Kazanımlar'), h('div', { class: 'row gap' }, winIn, h('button', { class: 'btn small primary', onclick: addWin }, 'Ekle')), winsWrap));
}

// ================================================================ ZOR AN
const PATHS = [
  ['istemiyor', 'Canım hiç istemiyor', 'flame'],
  ['sinir', 'Biri / bir şey canımı sıktı', 'alert'],
  ['kaygi', 'Kaygılıyım, gerginim', 'wind'],
  ['yorgun', 'Çok yorgunum', 'moon'],
  ['dagildim', 'Dağıldım, odaklanamıyorum', 'wave'],
  ['kotu', 'Genel olarak kötüyüm', 'heart'],
];
const FEELINGS = ['Öfkeli', 'Kırgın', 'Haksızlığa uğramış', 'Aşağılanmış', 'Hayal kırıklığı', 'Utanmış', 'Gergin', 'Yalnız', 'Çaresiz', 'Yetersiz', 'Bıkkın', 'Korkmuş'];

let stopBreath = null;

export function renderHard(ctx) {
  ctx.onLeave(() => { if (stopBreath) stopBreath(); });
  const path = ctx.q.yol;
  if (path === 'nefes') return h('div', { class: 'hard' }, h('h2', { class: 'hard-q' }, 'Bir dakika, sadece nefes.'), breather(60), nextSteps());
  const p = PATHS.find(x => x[0] === path);
  if (!p) {
    return h('div', { class: 'hard' },
      h('h2', { class: 'hard-q' }, 'Şu an ne oluyor?'),
      h('p', { class: 'muted' }, 'En yakın olanı seç; ona uygun küçük bir adım görürsün.'),
      h('div', { class: 'hard-opts' }, PATHS.map(([id, label, ic]) => h('a', { href: '#/zor?yol=' + id, class: 'hard-opt' }, icon(ic), h('span', null, label)))),
      compassCard(),
      h('a', { href: '#/zor?yol=nefes', class: 'more-link' }, 'Sadece nefes almak istiyorum →'));
  }
  const parts = { istemiyor: pathNotWant, sinir: pathAnger, kaygi: pathAnxious, yorgun: pathTired, dagildim: pathScattered, kotu: pathLow }[path]();
  return h('div', { class: 'hard' }, h('div', { class: 'hard-path' }, icon(p[2]), p[1]), parts);
}

function compassCard() {
  const pu = S.single('pusula');
  if (!pu.why && !pu.letter) return h('a', { href: '#/pusula', class: 'card soft' }, h('b', null, 'Pusula\'n boş'), h('p', { class: 'muted small' }, 'Pusula\'ya ne için çalıştığını ya da zor bir güne kısa bir not yazarsan burada görünür.'));
  return h('div', { class: 'card letter' },
    pu.why ? h('div', null, h('div', { class: 'eyebrow' }, 'Nedenin'), h('p', { class: 'pre' }, pu.why)) : null,
    pu.letter ? h('div', null, h('div', { class: 'eyebrow' }, 'Geçmiş senden'), h('p', { class: 'pre letter-text' }, pu.letter)) : null);
}

function smallestStep() {
  const t = D.todayTasks()[0] || D.looseTasks()[0] || D.upcomingTasks()[0];
  return h('div', { class: 'card step-card' },
    h('div', { class: 'eyebrow' }, 'En küçük adım'),
    t ? h('div', null, h('h3', null, t.first || ('Sadece başla: ' + t.title)), t.first ? h('p', { class: 'muted small' }, t.title) : null)
      : h('h3', null, 'Masaya otur, kitabı aç, bir soruya bak. Bu kadar.'),
    h('p', { class: 'fine' }, '5 dakika sonra bırakabilirsin; o 5 dakika yine kaydedilir.'),
    h('a', { href: '#/odak?mod=m5' + (t ? '&gorev=' + t.id : ''), class: 'btn primary wide' }, icon('play'), '5 dakika başlat'));
}

function evidenceCard() {
  const e7 = D.evidence(7), e30 = D.evidence(30);
  const wins = (S.single('pusula').wins || []).slice(-3).reverse();
  if (!e30.min && !e30.questions && !wins.length) return null;
  return h('div', { class: 'card evidence' },
    h('div', { class: 'eyebrow' }, 'Kanıt dosyası'),
    h('p', { class: 'small muted' }, '"Hiçbir şey yapmıyorum" düşüncesi gelirse, verilere bak:'),
    h('ul', null,
      e7.min ? h('li', null, `Son 7 günde ${fmtMin(e7.min)} odaklandın.`) : null,
      e30.min ? h('li', null, `Son 30 günde ${fmtMin(e30.min)}, ${e30.activeDays} farklı günde çalıştın.`) : null,
      e30.questions ? h('li', null, `Son 30 günde ${e30.questions} soru çözdün.`) : null,
      e30.tasksDone ? h('li', null, `Son 30 günde ${e30.tasksDone} görev bitirdin.`) : null,
      wins.map(w => h('li', null, w.text))));
}

function nextSteps() {
  return h('section', { class: 'next-steps' },
    sectionTitle('Şimdi ne yapalım?'),
    h('div', { class: 'list' },
      h('a', { href: '#/odak?mod=m5', class: 'card opt' }, icon('play'), h('div', null, h('b', null, '5 dakika başla'), h('span', { class: 'muted small' }, 'Bırakmak serbest'))),
      h('button', { class: 'card opt', onclick: lightenDay }, icon('calendar'), h('div', null, h('b', null, 'Bugünü hafiflet'), h('span', { class: 'muted small' }, 'İlk görev kalsın, gerisi yarına'))),
      h('button', { class: 'card opt', onclick: () => restTimer(20) }, icon('moon'), h('div', null, h('b', null, 'Planlı mola: 20 dk'), h('span', { class: 'muted small' }, 'Suçluluk duymadan, zamanlı dinlen'))),
      h('a', { href: '#/bugun', class: 'card opt' }, icon('home'), h('div', null, h('b', null, 'Bugün ekranına dön'), null))));
}

function lightenDay() {
  const tasks = D.todayTasks();
  if (tasks.length <= 1) { toast('Bugün zaten hafif. Tek bir şey yeter.'); return; }
  const tomorrow = addDays(dkey(), 1);
  for (const t of tasks.slice(1)) S.patch('tasks', t.id, { due: tomorrow, today: false });
  toast(`${tasks.length - 1} görev yarına taşındı. Bugün sadece: ${tasks[0].title}`, 'ok');
  go('#/bugun');
}
function restTimer(min) {
  S.setLocal({ focus: { phase: 'break', start: Date.now(), acc: 0, paused: false, planned: min, alerted: false } });
  go('#/odak');
}

// ---------- yollar ----------
function pathNotWant() {
  return [
    h('div', { class: 'card soft' }, h('p', null, rich('Bu his çok yaygın ve bir karakter kusuru değil. Erteleme çoğu zaman **kötü hissettiren bir görevden kaçıp o an rahatlamanın** bir yolu. Çözüm kendine kızmak değil; görevi itici olmayacak kadar küçültmek.')), h('a', { href: '#/yazi/erteleme', class: 'more-link' }, 'Erteleme hakkında →')),
    compassCard(),
    smallestStep(),
    evidenceCard(),
    nextSteps(),
  ];
}

function pathAnger() {
  const named = h('p', { class: 'fine' });
  const parkIn = input({ placeholder: 'Ne oldu? Kısaca yaz, sonra bak.', maxLength: 300 });
  return [
    h('section', null, sectionTitle('Önce adını koy'),
      chips(FEELINGS.map(f => [f, f]), null, v => { named.textContent = v ? `"${v}." Adını koymak bile yoğunluğu biraz azaltabilir (Lieberman ve ark., 2007).` : ''; }, 'wrap toggle'),
      named),
    h('section', null, sectionTitle('Sonra bedeni yavaşlat'), h('p', { class: 'fine' }, rich('Öfkeyi "boşaltmak" (vurmak, bağırmak) işe yaramıyor; **yavaş nefes** gibi sakinleştiren şeyler yarıyor (Kjærvik ve Bushman, 2024).')), breather(60)),
    h('section', null, sectionTitle('Şimdi çözmen gerekiyor mu?'),
      h('div', { class: 'card soft' }, h('p', { class: 'small' }, 'Çoğu zaman hayır. Cevap yazman gerekiyorsa yaz ama gönderme; bir saat sonra tekrar bak. Gerekmiyorsa park et ve sonra düşün.'),
        h('div', { class: 'row gap' }, parkIn, h('button', { class: 'btn small', onclick: e => { const v = str(parkIn.value, 300).trim(); if (!v) return; S.put('notes', { kind: 'park', title: 'Sonra düşün', text: v, day: dkey(), pinned: false }); parkIn.value = ''; burstFrom(e.currentTarget); toast('Park edildi. Defter › Park alanı', 'ok'); } }, 'Park et')))),
    compassCard(),
    nextSteps(),
  ];
}

function pathAnxious() {
  const worry = textarea({ rows: 5, maxLength: 5000, placeholder: 'Neyden endişeleniyorsun? Sansürlemeden, düzgün cümle kurmaya çalışmadan yaz.' });
  return [
    h('section', null, sectionTitle('Önce nefes'), breather(120)),
    h('section', null, sectionTitle('İstersen yaz'),
      h('p', { class: 'fine' }, rich('Endişeleri yazmanın sınav performansını artırdığı bulgusu **büyük bir tekrar çalışmasında tutmadı**; yani kanıtlanmış değil. Ama zararsız ve bazı insanlar kafanın boşaldığını söylüyor. Dene, sende işe yarıyorsa kullan.')),
      worry,
      h('div', { class: 'row gap' },
        h('button', { class: 'btn small', onclick: () => { if (!worry.value.trim()) return; S.put('notes', { kind: 'kaygi', title: 'Kaygı yazısı', text: str(worry.value, 5000), day: dkey(), pinned: false }); worry.value = ''; toast('Defter\'e kaydedildi', 'ok'); } }, 'Defter\'e kaydet'),
        h('button', { class: 'btn small ghost', onclick: () => { worry.value = ''; toast('Silindi. Bazen yazıp atmak yeter.'); } }, 'Yaz ve sil'))),
    h('div', { class: 'card soft' }, h('p', { class: 'small' }, 'Kaygı geleceğe dair; elindeki şey şimdiki küçük adım. Deneme sınavlarını gerçek süreyle çözmek, sınav koşullarına alışmanın bilinen bir yolu.'), h('a', { href: '#/yazi/kaygi', class: 'more-link' }, 'Sınav kaygısı hakkında ne biliniyor? →')),
    smallestStep(),
    h('div', { class: 'card warn-card' }, icon('alert'), h('div', { class: 'small' }, 'Panik atak, uykuyu ve iştahı bozan yoğun kaygı varsa bir ruh sağlığı uzmanından destek almak en doğru adım.')),
    nextSteps(),
  ];
}

function pathTired() {
  const ck = S.get('checkins', dkey());
  const lowSleep = ck && ck.sleep && ck.sleep < 6;
  const lowEnergy = ck && ck.energy && ck.energy <= 2;
  return [
    ck ? h('div', { class: 'card soft' }, h('p', null, `Bugünkü check-in: ${ck.sleep} saat uyku${ck.energy ? `, enerji ${ck.energy}/5` : ''}.`)) : null,
    lowSleep || lowEnergy
      ? h('div', { class: 'card' }, h('h3', null, 'Bu yorgunluk gerçek olabilir.'), h('p', { class: 'muted' }, rich('Uykusuzluk dikkati ve öğrenmeyi gerçekten bozar. Zorlamak yerine **planlı** dinlen: 20 dakika, sonra 5 dakikalık bir deneme.')), h('button', { class: 'btn primary', onclick: () => restTimer(20) }, icon('moon'), '20 dk dinlen'))
      : h('div', { class: 'card' }, h('h3', null, 'Yorgunluk mu, isteksizlik mi?'), h('p', { class: 'muted' }, rich('İkisi aynı hissettirir ama çözümleri farklı. Uykun ve enerjin yerindeyse belki görev itici geliyordur: **küçült**. "İrade bir pil gibi bitti" fikri büyük tekrar çalışmalarında desteklenmedi.')), h('a', { href: '#/yazi/irade', class: 'more-link' }, 'İrade bir pil mi? →')),
    smallestStep(),
    nextSteps(),
  ];
}

function pathScattered() {
  const items = ['Telefon bildirimlerini kapat (Odak / Rahatsız Etme)', 'Sadece bu iş için gereken sekme ve kitap açık kalsın', 'Su al, tuvalete git: bölünme sebeplerini önceden bitir', 'Aklına gelen her şeyi Park Alanı\'na yaz', 'İstersen arka plan gürültüsü dene'];
  const done = new Set();
  const list = h('div', { class: 'list' }, items.map((t, i) => {
    const row = h('button', { class: 'task' }, h('span', { class: 'check' }, icon('check')), h('div', { class: 'task-main' }, h('div', { class: 'task-title' }, t)));
    row.addEventListener('click', () => { done.has(i) ? done.delete(i) : done.add(i); row.querySelector('.check').classList.toggle('on'); row.classList.toggle('done'); vibrate(6); });
    return row;
  }));
  return [
    h('div', { class: 'card soft' }, h('p', { class: 'small' }, rich('Dağınıklığın çoğu çevreden gelir. **Bildirimin kendisi**, telefona bakmasan bile dikkati böler (Stothart ve ark., 2015). Ortamı bir dakikada düzelt:'))),
    list,
    h('a', { href: '#/odak?mod=custom&dk=10', class: 'btn primary wide' }, icon('play'), '10 dakikalık odak başlat'),
    h('a', { href: '#/yazi/telefon', class: 'more-link' }, 'Telefon ve dikkat: ne kanıtlanmış, ne abartılmış? →'),
    nextSteps(),
  ];
}

function pathLow() {
  return [
    h('div', { class: 'card soft' }, h('p', null, 'Kötü günler olur ve tek bir gün gidişatı belirlemez. Bugün çok küçük bir şey yapmak da, dinlenmek de bir seçenek.')),
    compassCard(),
    evidenceCard(),
    h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Kendine bir arkadaşın gibi davran'), h('p', { class: 'small' }, rich('Aynı durumdaki yakın bir arkadaşına ne söylerdin? Şimdi onu kendine söyle. Kendini eleştirmek motive ediyor gibi hissettirir; ama araştırmalar, başarısızlıktan sonra **öz-şefkatin** daha çok çabayla ilişkili olduğunu gösteriyor.')), h('a', { href: '#/yazi/sefkat', class: 'more-link' }, 'Öz-şefkat hakkında →')),
    h('section', null, sectionTitle('Bir dakika nefes'), breather(60)),
    nextSteps(),
    h('div', { class: 'card danger-card' }, icon('heart'), h('div', null, h('b', null, 'Kendine zarar vermeyi düşünüyorsan'), h('p', { class: 'small' }, 'Yalnız kalma. Hemen 112\'yi ara ya da güvendiğin birine şimdi yaz. Bir ruh sağlığı uzmanıyla konuşmak gerçekten fark yaratır. Bu uygulama böyle anlar için yeterli değil.'))),
  ];
}

// ---------- nefes animasyonu (döngüsel iç çekme) ----------
function breather(totalSec = 60) {
  const label = h('div', { class: 'breath-label' }, 'Hazır olduğunda başla');
  const count = h('div', { class: 'breath-count' }, '');
  const orb = h('div', { class: 'breath-orb' });
  const btn = h('button', { class: 'btn primary' }, icon('play'), 'Başla');
  const wrap = h('div', { class: 'breath' }, h('div', { class: 'breath-stage' }, h('div', { class: 'breath-ring' }), orb, label), count, btn);
  let timers = [], running = false, endAt = 0, countT = 0;
  const reduce = prefersReducedMotion();
  const phases = [['Burundan al', 2000, 0.82], ['Bir yudum daha', 1000, 1], ['Ağızdan yavaşça ver', 6000, 0.45]];
  const stop = () => {
    timers.forEach(clearTimeout); timers = []; clearInterval(countT);
    running = false; orb.style.transitionDuration = '1.2s'; orb.style.transform = 'scale(0.45)';
    label.textContent = 'Bitti. Nasıl hissediyorsun?'; count.textContent = '';
    clear(btn).append(icon('repeat'), 'Tekrar');
    stopBreath = null;
  };
  const cycle = () => {
    if (!running) return;
    let t = 0;
    for (const [txt, ms, sc] of phases) {
      timers.push(setTimeout(() => {
        if (!running) return;
        label.textContent = txt;
        orb.style.transitionDuration = reduce ? '0s' : ms + 'ms';
        orb.style.transform = `scale(${sc})`;
        if (txt === 'Bir yudum daha') vibrate(8);
      }, t));
      t += ms;
    }
    timers.push(setTimeout(() => { if (Date.now() + 9000 > endAt + 1500) stop(); else cycle(); }, t));
  };
  btn.addEventListener('click', () => {
    if (running) { stop(); return; }
    running = true; endAt = Date.now() + totalSec * 1000;
    clear(btn).append(icon('stop'), 'Durdur');
    countT = setInterval(() => { const s = Math.max(0, Math.round((endAt - Date.now()) / 1000)); count.textContent = s ? `${s} sn` : ''; }, 500);
    stopBreath = stop;
    cycle();
  });
  return h('div', null, wrap, h('p', { class: 'fine center' }, 'Burundan al, tepede kısa bir ek nefes, ağızdan uzun ver. Başın dönerse dur. ', h('a', { href: '#/yazi/nefes' }, 'Kanıt →')));
}
