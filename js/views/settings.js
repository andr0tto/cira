// Çıra — Ayarlar, ilk açılış ve kilit ekranı
import * as S from '../store.js';
import * as D from '../data.js';
import { h, icon, clear, str, num, ago, rich, uid } from '../util.js';
import { sheet, toast, toggle, input, textarea, field, chips, multiChips, stepper, sectionTitle, confirmBox, promptPass, fire, burstFrom } from '../ui.js';
import { go, rerender, lockApp, applyTheme, updateHearth, VERSION } from '../nav.js';
import * as Sync from '../sync.js';
import { THEMES, resolveTheme } from '../themes.js';
import { TODAY_PARTS, showPart } from './today.js';
import { isNativeApp, nativeVersion, isIOS, isStandalone, canPromptInstall, promptInstall } from '../platform.js';

const setProfile = fields => S.setSingle('profile', { ...S.single('profile'), ...fields });

// ================================================================ AYARLAR
export function renderSettings(ctx) {
  const prof = D.profile();
  const name = input({ value: prof.name, maxLength: 40, placeholder: 'İsmin (isteğe bağlı)' });
  name.addEventListener('change', () => setProfile({ name: str(name.value, 40).trim() }));
  const dev = input({ value: S.local.deviceName, maxLength: 40 });
  dev.addEventListener('change', () => { S.setLocal({ deviceName: str(dev.value, 40).trim() || 'Cihaz' }); toast('Cihaz adı kaydedildi'); });
  const medName = input({ value: prof.medName, maxLength: 40, placeholder: 'İlacın adı (isteğe bağlı)' });
  medName.addEventListener('change', () => setProfile({ medName: str(medName.value, 40).trim() }));
  const medRow = h('div', { class: 'stack-s', hidden: !prof.medTrack }, medName,
    h('p', { class: 'fine' }, 'Check-in\'de ilacı aldığın saati de girersin. Gidişat\'ta oturumlarının ilaç saatine göre dağılımını görürsün. Bu tıbbi tavsiye değildir; doz ve zamanlama kararlarını doktorunla ver.'));

  const storeNote = h('p', { class: 'fine' });
  if (navigator.storage && navigator.storage.persisted) {
    navigator.storage.persisted().then(p => {
      storeNote.textContent = p ? 'Kalıcı depolama: açık. Tarayıcı yer açmak için verilerini silmez.' : 'Kalıcı depolama: açık değil. Uygulamayı ana ekrana eklemek ve düzenli yedek almak en güvenlisi.';
    }).catch(() => {});
  }

  return h('div', { class: 'settings' },
    h('section', { class: 'card stack' }, sectionTitle('Sen'),
      field('İsim', name),
      field('Haftalık odak hedefi', stepper(Math.round(prof.weeklyTarget / 60), { min: 1, max: 80, step: 1, suffix: 'saat' }, v => { setProfile({ weeklyTarget: v * 60 }); updateHearth(); }),
        'Bugün ve Gidişat\'taki haftalık çubuk bu hedefe göre dolar. Tutturabileceğin bir sayıyla başlayıp sonra artırmak daha kolay.'),
      field('Haftalık soru hedefi', stepper(prof.weeklyQ || 0, { min: 0, max: 5000, step: 50, format: v => (v ? v + ' soru' : 'Yok') }, v => setProfile({ weeklyQ: v })), 'İsteğe bağlı. Girersen Bugün\'de ikinci bir çubuk görünür.'),
      field('Yanlış götürme', h('div', { class: 'stack-s' },
        chips([[0, 'Yok'], [3, '3 yanlış = 1 doğru'], [4, '4 yanlış = 1 doğru']], prof.netDiv, v => setProfile({ netDiv: v })),
        D.areas().some(a => a.kind === 'ders') ? h('button', { class: 'btn small ghost', onclick: () => {
          const p = D.profile().netDiv, list = D.areas(true).filter(a => a.kind === 'ders' && num(a.netDiv) !== p);
          for (const a of list) S.patch('areas', a.id, { netDiv: p });
          toast(list.length ? `${list.length} derse uygulandı` : 'Bütün dersler zaten böyle', 'ok');
        } }, 'Var olan bütün derslere uygula') : null),
        'Yeni derslerde bu kullanılır; her dersi ayrıca kendi ayarından değiştirebilirsin. Netler ve deneme sonuçları buna göre hesaplanır. (YKS\'de 4, LGS\'de 3.)'),
      toggle(prof.medTrack, v => { setProfile({ medTrack: v }); medRow.hidden = !v; }, 'İlaç takibi (check-in\'de)'),
      medRow),
    h('section', { class: 'card stack' }, sectionTitle('Bu cihaz'),
      field('Cihaz adı', dev, 'Eşitlerken diğer cihazda bu isim görünür.'),
      toggle(S.local.sound !== false, v => S.setLocal({ sound: v }), 'Süre dolunca ses çal')),
    themeSection(),
    h('section', { class: 'card stack' }, sectionTitle('Bugün ekranı'),
      h('p', { class: 'fine' }, 'Kapattığın bölümler Bugün\'de görünmez; veriler silinmez.'),
      TODAY_PARTS.map(([k, label]) => toggle(showPart(k), v => S.setLocal({ todayHide: { ...(S.local.todayHide || {}), [k]: !v } }), label))),
    installSection(),
    lockSection(),
    h('section', { class: 'card stack' }, sectionTitle('Veriler'),
      h('p', { class: 'small muted' }, `Bu cihazda ${S.count()} kayıt var. Hepsi yalnızca bu cihazda duruyor.`),
      storeNote,
      h('div', { class: 'btn-row' },
        h('a', { href: '#/esitle', class: 'btn' }, icon('lock'), 'Yedek al / eşitle'),
        h('button', { class: 'btn danger ghost', onclick: wipeFlow }, icon('trash'), 'Tüm verileri sil'))),
    h('section', { class: 'card stack about' }, sectionTitle('Hakkında'),
      h('p', { class: 'small' }, rich(`**Çıra** ${VERSION}. Çevrimdışı çalışır, hiçbir sunucuya bağlanmaz, reklam ve takip yok.`)),
      h('p', { class: 'small muted' }, 'Bilgi bölümündeki yazılar araştırmalara dayanır ve her birinde kanıtın ne kadar güçlü olduğu yazar. Bu uygulama bir tedavi ya da tıbbi tavsiye değildir.'),
      h('p', { class: 'fine' }, 'Açık kaynak bileşenler: qrcode-generator (Kazuhiko Arase, MIT), jsQR (Cosmo Wolfe, Apache-2.0).'),
      h('button', { class: 'btn ghost small', onclick: () => { S.setLocal({ onboarded: false }); location.reload(); } }, 'Tanıtımı yeniden göster')));
}

// Ana ekrana uygulama olarak kurma (Android APK içinde bilgi gösterir)
function installSection() {
  if (isNativeApp) {
    const v = nativeVersion();
    return h('section', { class: 'card stack' }, sectionTitle('Uygulama'),
      h('p', { class: 'small muted' }, `Android uygulaması${v ? ' · sürüm ' + v : ''}. Uygulamanın dosyaları telefonda; internet gerekmez.`),
      h('p', { class: 'fine' }, 'Yeni sürümü kurarken eskisini silme, üzerine kur: veriler yalnızca uygulama silinince gider.'));
  }
  if (isStandalone()) return null;
  const body = isIOS()
    ? [h('p', { class: 'small' }, 'Safari\'de alttaki Paylaş düğmesine (kare ve yukarı ok) dokun, sonra "Ana Ekrana Ekle"yi seç. Ana ekrandaki simgeden açınca adres çubuğu olmadan, tam ekran ve internetsiz çalışır.'),
      h('p', { class: 'fine' }, 'iOS, Safari\'deki verileri ana ekran uygulamasından ayrı tutar. Burada veri girdiysen önce yedek al (Eşitle › Yedek), sonra ana ekran uygulamasında geri yükle.')]
    : canPromptInstall()
      ? [h('p', { class: 'small' }, 'Ana ekrana uygulama olarak eklenir; adres çubuğu olmadan, tam ekran ve internetsiz açılır. Veriler aynı kalır.'),
        h('button', { class: 'btn primary', onclick: async () => { if (await promptInstall()) toast('Kuruluyor', 'ok'); rerender(); } }, icon('down'), 'Uygulamayı yükle')]
      : [h('p', { class: 'small' }, 'Tarayıcı menüsünden "Uygulamayı yükle" ya da "Ana ekrana ekle"yi seç. Ana ekrandan açınca tam ekran ve internetsiz çalışır.')];
  return h('section', { class: 'card stack' }, sectionTitle('Uygulama olarak kur'), ...body);
}

function themeSection() {
  const box = h('section', { class: 'card stack' });
  const draw = () => {
    const cur = resolveTheme(S.local);
    const auto = !!S.local.themeAuto;
    const grid = h('div', { class: 'theme-grid' }, THEMES.map(t => {
      const on = auto ? t.id === (t.dark ? S.local.themeDark || 'ocak' : S.local.themeLight || 'kagit') : t.id === cur.id;
      return h('button', {
        class: 'theme-card' + (on ? ' on' : ''), 'data-theme': t.id, 'aria-pressed': String(on),
        onclick: () => { S.setLocal(t.dark ? { theme: t.id, themeDark: t.id } : { theme: t.id, themeLight: t.id }); applyTheme(); draw(); },
      },
        h('div', { class: 'tc-prev' }, h('div', { class: 'tc-art' }), h('div', { class: 'tc-card' }, h('i', { class: 'tc-acc' }), h('i', { class: 'tc-line' }), h('i', { class: 'tc-line short' }))),
        h('b', null, t.name),
        h('span', null, t.desc));
    }));
    clear(box).append(...[sectionTitle('Görünüm'), grid,
      toggle(auto, v => { S.setLocal({ themeAuto: v, themeDark: S.local.themeDark || (cur.dark ? cur.id : 'ocak'), themeLight: S.local.themeLight || (cur.dark ? 'kagit' : cur.id) }); applyTheme(); draw(); }, 'Sistemin açık/koyu moduna göre değiştir'),
      auto ? h('p', { class: 'fine' }, 'Açık modda seçili açık tema, koyu modda seçili koyu tema kullanılır. Değiştirmek için bir temaya dokun.') : null,
      toggle(S.local.ambient !== false, v => { S.setLocal({ ambient: v }); applyTheme(); }, 'Arka plan efekti (yıldız, yağmur, kar…)'),
      toggle(!!S.local.fireGrow, v => { S.setLocal({ fireGrow: v }); updateHearth(); }, 'Ateş haftalık odak süresiyle büyüsün'),
      h('p', { class: 'fine' }, 'Kapalıyken ateş hep aynı boyutta yanar. Açıkken haftalık hedefe yaklaştıkça büyür, hafta başında küçülür.'),
      toggle(!!S.local.reduceMotion, v => { S.setLocal({ reduceMotion: v }); applyTheme(); }, 'Animasyonları azalt')].filter(Boolean));
  };
  draw();
  return box;
}

function lockSection() {
  const box = h('section', { class: 'card stack' });
  const draw = () => {
    clear(box).append(sectionTitle('Uygulama kilidi'));
    if (!S.local.lock) {
      box.append(
        h('p', { class: 'small muted' }, 'Kilit kurarsan bütün verilerin bu cihazda parolanla şifrelenir (AES-256). Uygulama arka planda kalınca kendini kilitler. Telefonunu başkası kullanıyorsa ya da günlük tutuyorsan önerilir.'),
        h('p', { class: 'fine' }, 'Parolanı unutursan veriler açılamaz; kurtarma yolu yok. Önce bir yedek almanı öneririz.'),
        h('button', { class: 'btn primary', onclick: async () => {
          const p = await promptPass('Kilit parolası', 'En az 8 karakter. Birkaç kelimeden oluşan bir cümle hem güçlü hem akılda kalıcıdır.', { confirm: true, okLabel: 'Kilidi kur' });
          if (!p) return;
          toast('Şifreleniyor…');
          await S.setPassword(p);
          toast('Kilit kuruldu', 'ok'); draw();
        } }, icon('lock'), 'Kilit kur'));
      return;
    }
    box.append(
      h('p', { class: 'small muted' }, 'Açık. Veriler bu cihazda şifreli duruyor.' + (S.local.lock.at ? ` (${ago(S.local.lock.at)} kuruldu)` : '')),
      field('Arka planda kaldıktan sonra kilitle', chips([[1, '1 dk'], [5, '5 dk'], [15, '15 dk'], [60, '1 saat']], S.local.autoLockMin || 5, v => S.setLocal({ autoLockMin: v || 5 }))),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', onclick: () => lockApp() }, icon('lock'), 'Şimdi kilitle'),
        h('button', { class: 'btn ghost', onclick: async () => {
          if (!(await verifyCurrent())) return;
          const p = await promptPass('Yeni parola', null, { confirm: true, okLabel: 'Değiştir' });
          if (!p) return;
          await S.setPassword(p); toast('Parola değişti', 'ok');
        } }, 'Parolayı değiştir'),
        h('button', { class: 'btn ghost danger', onclick: async () => {
          if (!(await verifyCurrent())) return;
          if (!(await confirmBox('Kilit kaldırılsın mı?', 'Veriler bu cihazda şifresiz saklanacak.', 'Kaldır', true))) return;
          await S.removePassword(); toast('Kilit kaldırıldı'); draw();
        } }, 'Kilidi kaldır')));
  };
  draw();
  return box;
}
async function verifyCurrent() {
  const p = await promptPass('Mevcut parola', null, { okLabel: 'Doğrula' });
  if (!p) return false;
  const ok = await S.checkPassword(p);
  if (!ok) toast('Parola yanlış', 'bad');
  return ok;
}

function wipeFlow() {
  const inp = input({ placeholder: 'SİL', autocomplete: 'off', autocapitalize: 'characters' });
  sheet({
    title: 'Tüm verileri sil',
    body: h('div', { class: 'stack' },
      h('p', null, 'Bu cihazdaki bütün alanlar, konular, görevler, oturumlar, notlar ve ayarlar kalıcı olarak silinir. Geri alınamaz. Diğer cihazlardaki veriler ve aldığın yedekler etkilenmez.'),
      field('Onaylamak için SİL yaz', inp)),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Kalıcı olarak sil', kind: 'danger', run: async () => {
        if (inp.value.trim().toLocaleUpperCase('tr') !== 'SİL') { toast('Onay metni eşleşmedi'); return false; }
        Sync.end('');
        await S.wipeAll();
        location.hash = '#/bugun';
        location.reload();
      },
    }],
  });
}

// ================================================================ İLK AÇILIŞ
export function renderOnboarding(onDone) {
  const root = h('div', { class: 'onb' });
  const st = { step: 0, name: D.profile().name, tpl: [], custom: [], why: '', letter: '', med: false, target: 10 };
  const dots = () => h('div', { class: 'onb-dots' }, [0, 1, 2, 3].map(i => h('i', { class: i === st.step ? 'on' : '' })));
  const next = () => { st.step++; draw(); };
  const back = () => { st.step--; draw(); };

  const finish = async e => {
    setProfile({ name: st.name, medTrack: st.med, weeklyTarget: st.target * 60 });
    for (const id of st.tpl) { const t = D.TEMPLATES.find(x => x.id === id); if (t) t.areas.forEach(a => D.addArea(a)); }
    for (const n of st.custom) D.addArea({ name: n, kind: 'ders', color: D.COLORS[(D.areas().length) % D.COLORS.length], netDiv: 0 });
    if (st.why || st.letter) S.setSingle('pusula', { ...S.single('pusula'), why: st.why || S.single('pusula').why || '', letter: st.letter || S.single('pusula').letter || '' });
    S.setLocal({ onboarded: true, since: S.local.since || Date.now() });
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* yok */ }
    await S.flush();
    location.hash = '#/bugun';
    onDone();
  };

  const draw = () => {
    clear(root);
    let body;
    if (st.step === 0) {
      body = h('div', { class: 'onb-step center' },
        h('div', { class: 'onb-fire' }, fire(0.55, 'lg')),
        h('h1', { class: 'onb-title' }, 'Çıra'),
        h('p', { class: 'lead' }, 'Dersler, konular, çözdüğün sorular, denemeler, hedefler ve notlar tek yerde.'),
        h('p', { class: 'muted' }, 'Ne kadar çalıştığını, nerede eksik olduğunu ve sırada ne olduğunu görmen için. Zor günler için de küçük adımlar ve ayrı bir ekran var.'),
        h('ul', { class: 'onb-points' },
          h('li', null, icon('lock'), 'Her şey bu cihazda kalır. Hesap yok, sunucu yok, internet gerekmez.'),
          h('li', null, icon('book'), 'Bilgi yazıları araştırmalara dayanır; her birinde kanıtın ne kadar güçlü olduğu yazar.'),
          h('li', null, icon('buoy'), 'Zor anlar için ayrı bir ekran var. Sağ üstteki "Zor an" düğmesi.')),
        h('button', { class: 'btn primary big', onclick: next }, 'Başlayalım'),
        h('button', { class: 'btn ghost', onclick: async () => { S.setLocal({ onboarded: true, since: S.local.since || Date.now() }); location.hash = '#/esitle'; onDone(); } }, 'Başka bir cihazda zaten kullanıyorum'));
    } else if (st.step === 1) {
      const nm = input({ value: st.name, maxLength: 40, placeholder: 'İsmin (isteğe bağlı)' });
      nm.addEventListener('input', () => { st.name = str(nm.value, 40).trim(); });
      const customWrap = h('div', { class: 'chips' });
      const drawCustom = () => clear(customWrap).append(...st.custom.map(c => h('button', { class: 'chip on', onclick: () => { st.custom = st.custom.filter(x => x !== c); drawCustom(); } }, c, ' ×')));
      drawCustom();
      const ci = input({ placeholder: 'Kendi dersin / alanın: örn. "Okul – Matematik"', maxLength: 60 });
      const addC = () => { const v = str(ci.value, 60).trim(); if (v && !st.custom.includes(v) && st.custom.length < 30) { st.custom.push(v); drawCustom(); } ci.value = ''; ci.focus(); };
      ci.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addC(); } });
      body = h('div', { class: 'onb-step' },
        h('h2', null, 'Seni tanıyalım'),
        field('Sana nasıl hitap edelim?', nm),
        field('Ne üzerinde çalışıyorsun?', multiChips(D.TEMPLATES.map(t => [t.id, t.label]), st.tpl, v => { st.tpl = v; }), 'Hazır listeler sadece başlangıç. Konuları sonra kendin ekler, değiştirir, silersin.'),
        h('div', { class: 'row gap' }, ci, h('button', { class: 'btn small', onclick: addC }, 'Ekle')),
        customWrap,
        h('div', { class: 'onb-nav' }, h('button', { class: 'btn ghost', onclick: back }, 'Geri'), h('button', { class: 'btn primary', onclick: next }, 'Devam')));
    } else if (st.step === 2) {
      const why = textarea({ value: st.why, rows: 3, maxLength: 3000, placeholder: 'ör. Mühendislik okumak istiyorum; bunun için bu yıl matematiği oturtmam lazım.' });
      why.addEventListener('input', () => { st.why = str(why.value, 3000); });
      const letter = textarea({ value: st.letter, rows: 4, maxLength: 5000, placeholder: 'Çalışmak istemediğin bir günde okuyacaksın. Kendine ne hatırlatmak istersin?' });
      letter.addEventListener('input', () => { st.letter = str(letter.value, 5000); });
      body = h('div', { class: 'onb-step' },
        h('h2', null, 'Pusula'),
        h('p', { class: 'muted' }, 'İsteğe bağlı. Yazarsan "Zor an" ekranında karşına çıkar.'),
        field('Ne için çalışıyorsun?', why),
        field('Zor bir güne not', letter),
        h('p', { class: 'fine' }, 'İstersen boş bırak; sonra Pusula\'dan yazabilirsin.'),
        h('div', { class: 'onb-nav' }, h('button', { class: 'btn ghost', onclick: back }, 'Geri'), h('button', { class: 'btn primary', onclick: next }, 'Devam')));
    } else {
      body = h('div', { class: 'onb-step' },
        h('h2', null, 'Son iki ayar'),
        field('Haftalık odak hedefi', stepper(st.target, { min: 1, max: 80, suffix: 'saat' }, v => { st.target = v; }), 'Sonra Ayarlar\'dan değiştirebilirsin. Tutturabileceğin bir sayıyla başlamak daha kolay.'),
        toggle(st.med, v => { st.med = v; }, 'İlaç kullanıyorum, check-in\'de takip etmek istiyorum'),
        h('p', { class: 'fine' }, 'İsteğe bağlı. Sadece kendi örüntülerini görmen için (örneğin hangi saatlerde daha rahat odaklandığın). Tıbbi tavsiye değildir.'),
        h('div', { class: 'onb-nav' }, h('button', { class: 'btn ghost', onclick: back }, 'Geri'), h('button', { class: 'btn primary', onclick: finish }, 'Başla')));
    }
    root.append(h('div', { class: 'onb-card' }, st.step ? dots() : null, body));
  };
  draw();
  return root;
}

// ================================================================ KİLİT EKRANI
export function renderLock(onUnlock) {
  let fails = 0, busy = false;
  const pass = h('input', { type: 'password', class: 'input', placeholder: 'Parola', autocomplete: 'current-password', autofocus: true });
  const err = h('p', { class: 'err' });
  const btn = h('button', { class: 'btn primary big', type: 'submit' }, 'Aç');
  const form = h('form', { class: 'lock-form', onsubmit: async e => {
    e.preventDefault();
    if (busy || !pass.value) return;
    busy = true; btn.disabled = true; btn.textContent = 'Açılıyor…'; err.textContent = '';
    const ok = await S.unlock(pass.value).catch(() => false);
    if (ok) { pass.value = ''; onUnlock(); return; }
    fails++;
    const wait = fails >= 5 ? Math.min(60, 2 ** (fails - 4)) : 0;
    err.textContent = 'Parola yanlış.' + (wait ? ` ${wait} sn bekle.` : '');
    pass.select();
    setTimeout(() => { busy = false; btn.disabled = false; btn.textContent = 'Aç'; }, wait * 1000);
  } }, pass, err, btn);
  setTimeout(() => pass.focus(), 100);
  return h('div', { class: 'lock-screen' },
    h('div', { class: 'lock-card' },
      fire(0.3, 'md'),
      h('h1', null, 'Çıra kilitli'),
      h('p', { class: 'muted' }, 'Parolanı gir.'),
      form,
      h('button', { class: 'btn ghost small', onclick: forgot }, 'Parolamı unuttum')));
}

function forgot() {
  const inp = input({ placeholder: 'SİL', autocomplete: 'off' });
  sheet({
    title: 'Parolanı mı unuttun?',
    body: h('div', { class: 'stack' },
      h('p', null, 'Veriler parolanla şifrelendiği için parola olmadan açılamaz. Bu bilerek böyle: kimse, biz de dahil, kurtaramaz.'),
      h('p', { class: 'muted' }, 'Seçeneklerin: parolayı hatırlamaya çalışmak, ya da bu cihazdaki verileri silip yeniden başlamak ve varsa bir yedekten ya da diğer cihazından eşitleyerek verilerini geri getirmek.'),
      field('Bu cihazdaki her şeyi silmek için SİL yaz', inp)),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Sil ve yeniden başla', kind: 'danger', run: async () => {
        if (inp.value.trim().toLocaleUpperCase('tr') !== 'SİL') { toast('Onay metni eşleşmedi'); return false; }
        await S.wipeAll();
        location.reload();
      },
    }],
  });
}
