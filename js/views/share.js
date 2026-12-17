// Çıra — Eşitle ve paylaş + özet / yapay zekâ
import * as S from '../store.js';
import * as D from '../data.js';
import * as Sync from '../sync.js';
import * as Pack from '../pack.js';
import { qrSvg, startScanner } from '../qr.js';
import { sealWithPass } from '../crypto.js';
import { h, icon, clear, ago, fmtDay, dkey, str, rich } from '../util.js';
import { isNativeApp, nativeShareText } from '../platform.js';
import { sheet, toast, toggle, textarea, input, field, multiChips, sectionTitle, confirmBox, promptPass, copyText, shareOrDownload, pickFile, burstFrom } from '../ui.js';
import { go, rerender } from '../nav.js';

// ================================================================ EŞİTLE VE PAYLAŞ
export function renderShare(ctx) {
  const live = h('div', { class: 'live-box' });
  let unsub = null;

  const drawToggle = () => toggle(!!S.local.syncEnabled, on => {
    S.setLocal({ syncEnabled: on });
    if (!on) Sync.disableAll();
    drawLive();
  }, 'Canlı eşitlemeye izin ver');

  const drawLive = () => {
    if (unsub) { unsub(); unsub = null; }
    clear(live);
    if (!S.local.syncEnabled) {
      live.append(h('p', { class: 'muted small' }, 'Kapalı. Bu ayar kapalıyken uygulama hiçbir bağlantı kabul etmez ve kurmaz. Eşitlemek istediğinde aç; işin bitince kapatabilirsin.'));
      return;
    }
    const box = h('div');
    live.append(box);
    unsub = Sync.onStatus(st => drawStatus(box, st));
  };
  ctx.onLeave(() => { if (unsub) unsub(); clearInterval(countdownT); });

  const peers = Object.entries(S.local.peers || {}).sort((a, b) => b[1].last - a[1].last);

  const out = h('div', { class: 'share' },
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, icon('wave'), h('h3', null, 'Canlı eşitleme'), h('span', { class: 'badge' }, 'Aynı Wi-Fi')),
      h('p', { class: 'small muted' }, 'Telefonun ve Mac\'in aynı ağdayken doğrudan birbirine bağlanır. Sunucu yok, internet gerekmez; veri ağdan dışarı çıkmaz ve iki cihazda da kalır. Bağlıyken bir cihazda yaptığın her değişiklik anında diğerine geçer.'),
      drawToggle(),
      live),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, icon('lock'), h('h3', null, 'Yedek ve dosyayla aktarım')),
      h('p', { class: 'small muted' }, 'Farklı ağdaysan ya da canlı bağlantı kurulamıyorsa: şifreli bir yedek dosyası oluştur, AirDrop / Dosyalar ile diğer cihaza gönder ve orada içe aktar. İçe aktarma birleştirir; hiçbir şeyi silmez.'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn primary', onclick: () => backupFlow(true) }, icon('lock'), 'Şifreli yedek'),
        h('button', { class: 'btn', onclick: () => backupFlow(false) }, icon('down'), 'Şifresiz yedek')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', onclick: async () => { const t = await pickFile(); if (t) importFlow(t); } }, icon('file'), 'Dosyadan içe aktar'),
        h('button', { class: 'btn ghost', onclick: pasteImport }, icon('copy'), 'Metin yapıştır')),
      S.local.lastBackup ? h('p', { class: 'fine' }, 'Son yedek: ' + ago(S.local.lastBackup)) : h('p', { class: 'fine' }, 'Henüz yedek almadın. Veriler yalnızca bu cihazda; telefon kaybolursa ya da tarayıcı verileri silinirse geri gelmez.')),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' }, icon('share'), h('h3', null, 'Başkasıyla paylaş')),
      h('p', { class: 'small muted' }, 'Ders/konu listelerini, hedef şablonlarını ve görevleri bir arkadaşına paket olarak gönder. Paket yalnızca yapıyı içerir: çalışma süren, soruların, notların ve check-in\'lerin içinde olmaz.'),
      h('button', { class: 'btn', onclick: packBuilder }, icon('plus'), 'Paylaşım paketi oluştur')),
    h('a', { href: '#/ozet', class: 'card opt' }, icon('spark'), h('div', null, h('b', null, 'Özet ve yapay zekâ'), h('span', { class: 'muted small' }, 'Özetini bir yapay zekâya ver, hazırladığı planı geri al'))),
    peers.length ? h('section', null, sectionTitle('Bilinen cihazlar'),
      h('div', { class: 'list' }, peers.map(([id, p]) => h('div', { class: 'row-item' }, icon('link'), h('div', { class: 'grow' }, h('b', null, p.name), h('div', { class: 'fine' }, 'Son eşitleme: ' + ago(p.last))),
        h('button', { class: 'icon-btn', 'aria-label': 'Listeden çıkar', onclick: () => { const pp = { ...S.local.peers }; delete pp[id]; S.setLocal({ peers: pp }); rerender(); } }, icon('x'))))),
      h('p', { class: 'fine' }, 'Bu liste sadece bilgi içindir. Kalıcı bir eşleşme yok: her bağlantı yeni bir QR ile ve senin onayınla kurulur.')) : null,
    securityExplainer());
  drawLive();
  return out;
}

let countdownT = 0;
function drawStatus(box, st) {
  clearInterval(countdownT);
  clear(box);
  const msg = st.message ? h('p', { class: 'small ' + (st.error ? 'err' : 'muted') }, st.message) : null;
  const sas = st.sas ? h('div', { class: 'sas' }, h('div', { class: 'fine' }, 'Doğrulama sembolleri: iki ekranda da aynı olmalı'), h('div', { class: 'sas-row' }, st.sas.map(x => h('span', null, x)))) : null;
  const cancel = h('button', { class: 'btn ghost small', onclick: () => Sync.end('İptal edildi.') }, 'İptal');

  if (st.phase === 'idle') {
    box.append(msg || h('span'),
      h('div', { class: 'pair-steps' },
        h('button', { class: 'pair-btn', onclick: async e => { try { await Sync.host(); } catch (err) { toast(err.message, 'bad'); } } },
          h('span', { class: 'pair-n' }, '1'), h('div', null, h('b', null, 'Bu cihazda davet oluştur'), h('span', { class: 'fine' }, 'QR kodu gösterir'))),
        h('button', { class: 'pair-btn', onclick: () => scanSheet('Davet kodunu okut', code => joinWith(code)) },
          h('span', { class: 'pair-n' }, '2'), h('div', null, h('b', null, 'Diğer cihazın davetini okut'), h('span', { class: 'fine' }, 'Kamera ya da yapıştır')))));
    return;
  }
  if (st.phase === 'preparing') { box.append(h('div', { class: 'busy' }, h('i', { class: 'spin' }), 'Hazırlanıyor…')); return; }

  if (st.phase === 'offering') {
    const left = h('span');
    const tick = () => { const s2 = Math.max(0, Math.round((st.expires - Date.now()) / 1000)); left.textContent = `${Math.floor(s2 / 60)}:${String(s2 % 60).padStart(2, '0')}`; };
    tick(); countdownT = setInterval(tick, 1000);
    box.append(
      h('p', { class: 'small' }, rich('**Adım 1/2:** Diğer cihazda Çıra › Eşitle › "Diğer cihazın davetini okut" ile bu kodu okut.')),
      h('div', { class: 'qr-box' }, qrSvg(st.code)),
      h('p', { class: 'fine center' }, 'Kalan süre ', left, ' · tek kullanımlık'),
      st.noCandidates ? h('p', { class: 'err small' }, 'Bu cihaz yerel ağ adresi bulamadı. Wi-Fi\'a bağlı olduğundan emin ol.') : null,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn small', onclick: () => copyText(st.code, 'Davet kopyalandı') }, icon('copy'), 'Kopyala'),
        h('button', { class: 'btn small', onclick: () => shareCode(st.code) }, icon('share'), 'Gönder')),
      h('p', { class: 'fine' }, 'Kodu yalnızca kendi cihazına gönder. Kodu ele geçiren biri tek başına bağlanamaz: bağlantı, ancak sen onun yanıt kodunu bu cihaza okutursan kurulur. Bu yüzden yalnızca kendi cihazının ekranındaki yanıtı okut.'),
      h('hr'),
      h('p', { class: 'small' }, rich('**Adım 2/2:** Diğer cihaz bir yanıt kodu gösterecek. Onu buradan okut:')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn primary', onclick: () => scanSheet('Yanıt kodunu okut', code => completeWith(code)) }, icon('camera'), 'Yanıtı okut')),
      cancel);
    return;
  }
  if (st.phase === 'answering') {
    box.append(
      h('p', { class: 'small' }, rich(`**${st.peerName || 'Diğer cihaz'}** davetini okudun. Şimdi bu yanıt kodunu o cihaza okut (ya da kopyalayıp orada yapıştır):`)),
      h('div', { class: 'qr-box' }, qrSvg(st.code)),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn small', onclick: () => copyText(st.code, 'Yanıt kopyalandı') }, icon('copy'), 'Kopyala'),
        h('button', { class: 'btn small', onclick: () => shareCode(st.code) }, icon('share'), 'Gönder')),
      sas, cancel);
    return;
  }
  if (st.phase === 'connecting') {
    box.append(h('div', { class: 'busy' }, h('i', { class: 'spin' }), 'Bağlanıyor…'), sas, cancel);
    return;
  }
  if (st.phase === 'connected') {
    const info = h('p', { class: 'small' });
    const draw = () => { info.textContent = st.synced ? `Son eşitleme ${ago(st.lastSync)} · bu bağlantıda ${st.received || 0} kayıt alındı` : 'İlk eşitleme yapılıyor…'; };
    draw(); countdownT = setInterval(draw, 15000);
    box.append(
      h('div', { class: 'connected' }, h('span', { class: 'live-dot' }, h('i')), h('b', null, `${st.peerName || 'Cihaz'} ile bağlı`)),
      info, sas,
      h('p', { class: 'fine' }, 'Bu ekran açık kalmak zorunda değil; uygulama açık kaldıkça bağlantı sürer. Uygulama kapanınca ya da telefon kilitlenince bağlantı biter; sonra yeniden bağlanırsın ve aradaki her şey eşitlenir.'),
      h('button', { class: 'btn', onclick: () => Sync.end('Bağlantıyı kestin.') }, icon('x'), 'Bağlantıyı kes'));
  }
}

async function shareCode(code) {
  if (isNativeApp && nativeShareText(code)) return;
  try { if (navigator.share) { await navigator.share({ text: code }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  copyText(code);
}
async function joinWith(code) {
  try { await Sync.join(code); }
  catch (e) { toast(e.message || 'Bağlanılamadı', 'bad'); Sync.end(e.message || '', true); }
}
async function completeWith(code) {
  try { await Sync.complete(code); }
  catch (e) { toast(e.message || 'Bağlanılamadı', 'bad'); }
}

// QR okuyucu (kamera) + yapıştırma yedeği
function scanSheet(title, onCode) {
  const video = h('video', { class: 'scan-video', playsinline: '', muted: '' });
  const note = h('p', { class: 'fine center' }, 'Kamera açılıyor…');
  const paste = textarea({ rows: 2, placeholder: Sync.PREFIX + '…', spellcheck: false, autocapitalize: 'off', autocomplete: 'off' });
  let stop = null, done = false;
  const finish = (code, close) => { if (done) return; done = true; if (stop) stop(); close(); onCode(code); };
  const sh = sheet({
    title,
    body: close => h('div', { class: 'stack' },
      h('div', { class: 'scan-frame' }, video, h('div', { class: 'scan-corners' })),
      note,
      field('Ya da kodu yapıştır', paste),
      h('button', { class: 'btn primary', onclick: async () => {
        let v = paste.value.trim();
        if (!v && navigator.clipboard && navigator.clipboard.readText) { try { v = (await navigator.clipboard.readText()).trim(); } catch { /* izin yok */ } }
        if (!v.startsWith(Sync.PREFIX)) { toast('Bu bir Çıra bağlantı kodu değil', 'bad'); return; }
        finish(v, close);
      } }, 'Devam')),
    onClose: () => { if (stop) stop(); },
  });
  startScanner(video, Sync.PREFIX, code => { S.local && finish(code, sh.close); })
    .then(st => { stop = st; note.textContent = 'Kodu çerçevenin içine tut.'; if (done) st(); })
    .catch(e => { note.textContent = (e && e.name === 'NotAllowedError') ? 'Kamera izni verilmedi. Kodu kopyalayıp aşağıya yapıştırabilirsin.' : 'Kamera kullanılamıyor. Kodu yapıştırabilirsin.'; (video.closest('.scan-frame') || video).remove(); });
}

// ---------- yedek ----------
async function backupFlow(encrypted) {
  let pass = null;
  if (encrypted) {
    pass = await promptPass('Yedek parolası', 'Bu parolayı unutursan yedek açılamaz; kimse (biz de) kurtaramaz. Diğer cihazda içe aktarırken soracak.', { confirm: true, okLabel: 'Yedeği oluştur' });
    if (!pass) return;
  } else {
    const ok = await confirmBox('Şifresiz yedek', 'Bu dosyayı ele geçiren herkes içindekileri (notların, günlüğün dahil) okuyabilir. Yalnızca kendi cihazında tutacaksan seç.', 'Yine de oluştur');
    if (!ok) return;
  }
  toast('Yedek hazırlanıyor…');
  try {
    const { text, filename } = await Pack.makeBackup(pass);
    const r = await shareOrDownload(filename, text, 'application/octet-stream');
    if (r !== 'aborted') toast(r === 'shared' ? 'Yedek paylaşıldı' : 'Yedek indirildi', 'ok');
  } catch (e) { toast('Yedek oluşturulamadı: ' + e.message, 'bad'); }
}

function pasteImport() {
  const t = textarea({ rows: 6, placeholder: 'Çıra paketi ya da yedek metnini yapıştır', spellcheck: false });
  sheet({ title: 'Metin yapıştır', body: t, actions: [{ label: 'Vazgeç', kind: 'ghost' }, { label: 'Önizle', kind: 'primary', run: () => { if (!t.value.trim()) return false; importFlow(Pack.extractJson(t.value)); } }] });
}

export async function importFlow(text) {
  let parsed;
  try { parsed = await Pack.parseAny(text, () => promptPass('Şifreli dosya', 'Bu dosya parolayla korunuyor.')); }
  catch (e) { toast(e.message || 'Okunamadı', 'bad'); return; }
  if (!parsed) return;
  if (parsed.kind === 'yedek') {
    const recs = S.flattenColl(parsed.obj.coll);
    const live = recs.filter(x => x.r && !x.r._del).length;
    const ok = await confirmBox('Yedeği birleştir',
      `${parsed.obj.cihaz ? `"${str(parsed.obj.cihaz, 40)}" cihazından, ` : ''}${parsed.obj.at ? ago(parsed.obj.at) + ' alınmış ' : ''}yedekte ${live} kayıt var. Bu cihazdakilerle birleştirilecek: her kaydın en yeni hali kalır, hiçbir şey kopyalanmaz ya da silinmez.`, 'Birleştir');
    if (!ok) return;
    const n = Pack.restoreBackup(parsed.obj);
    toast(n ? `${n} kayıt güncellendi` : 'Her şey zaten güncel', 'ok');
    rerender();
    return;
  }
  previewSheet(parsed.obj);
}

export function previewSheet(pack) {
  const ops = Pack.previewPack(pack);
  if (!ops.length) { toast('Pakette eklenecek bir şey yok', 'bad'); return; }
  const chosen = new Set(ops.map((o, i) => (o.exists ? -1 : i)).filter(i => i >= 0));
  const TYPE = { block: 'Plan',  area: 'Alan', topic: 'Konu', task: 'Görev', goal: 'Hedef', note: 'Not', pusula: 'Pusula' };
  const list = h('div', { class: 'preview-list' }, ops.map((o, i) => {
    const cb = h('input', { type: 'checkbox', checked: chosen.has(i), disabled: o.exists, onchange: () => { cb.checked ? chosen.add(i) : chosen.delete(i); count.textContent = chosen.size; } });
    return h('label', { class: 'preview-row' + (o.exists ? ' exists' : '') }, cb, h('span', { class: 'badge' }, TYPE[o.type] || o.type), h('span', { class: 'grow' }, o.label), h('span', { class: 'fine' }, o.note));
  }));
  const count = h('b', null, String(chosen.size));
  sheet({
    title: str(pack.ad, 80) || 'Paket', wide: true,
    body: h('div', { class: 'stack' },
      pack.aciklama ? h('p', { class: 'muted' }, str(pack.aciklama, 600)) : null,
      h('p', { class: 'small' }, 'Eklenecekleri seç. ', count, ' öğe seçili. Var olan alan/konu/hedefler atlanır.'),
      list),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Ekle', kind: 'primary', run: () => {
        const sel = ops.filter((_, i) => chosen.has(i));
        // Seçilmemiş bir alana bağlı konular eklenemez: alanı yoksa applyPack zaten atlar
        const n = Pack.applyPack(sel);
        toast(`${n} öğe eklendi`, 'ok');
        rerender();
      },
    }],
  });
}

// ---------- paylaşım paketi ----------
function packBuilder() {
  const areas = D.areas();
  const goals = S.all('goals').filter(g => !g.done);
  if (!areas.length && !goals.length) { toast('Paylaşacak alan ya da hedef yok'); return; }
  let areaIds = [], goalIds = [], withTasks = false, encrypt = false;
  const name = input({ value: 'Çıra paketi', maxLength: 80 });
  const desc = textarea({ rows: 2, maxLength: 600, placeholder: 'Kısa açıklama (isteğe bağlı)' });
  sheet({
    title: 'Paylaşım paketi',
    body: h('div', { class: 'stack' },
      areas.length ? field('Alanlar (konularıyla)', multiChips(areas.map(a => [a.id, a.name]), [], v => { areaIds = v; })) : null,
      goals.length ? field('Hedefler', multiChips(goals.map(g => [g.id, g.title]), [], v => { goalIds = v; })) : null,
      toggle(false, v => { withTasks = v; }, 'Bu alanlardaki açık görevleri de ekle'),
      field('Paket adı', name), desc,
      toggle(false, v => { encrypt = v; }, 'Parolayla şifrele'),
      h('p', { class: 'fine' }, 'İçerik: alan adları, konu adları, (istersen) görev başlıkları, hedeflerin WOOP ve adımları. Kişisel istatistik ve notlar eklenmez.')),
    actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
      label: 'Paylaş', kind: 'primary', run: async () => {
        if (!areaIds.length && !goalIds.length) { toast('En az bir alan ya da hedef seç'); return false; }
        const pack = Pack.buildPack({ areaIds, goalIds, withTasks, name: str(name.value, 80).trim() || 'Çıra paketi', desc: str(desc.value, 600) });
        let text = JSON.stringify(pack, null, 1);
        if (encrypt) {
          const pass = await promptPass('Paket parolası', 'Alıcıya parolayı ayrı bir yoldan (yüz yüze, telefonla) söyle.', { confirm: true });
          if (!pass) return false;
          text = await sealWithPass(pack, pass);
        }
        const fn = (str(name.value, 40).trim() || 'cira-paketi').replace(/[^\p{L}\p{N}-]+/gu, '-') + '.json';
        await shareOrDownload(fn, text);
      },
    }],
  });
}

function securityExplainer() {
  return h('details', { class: 'card explain' },
    h('summary', null, icon('lock'), ' Güvenlik nasıl sağlanıyor?'),
    h('ul', { class: 'small' },
      h('li', null, rich('**Sunucu yok.** Uygulama hiçbir yere istek atmaz (tarayıcı kuralıyla da engellendi). Verilerin cihazında, tarayıcının yerel veritabanında durur.')),
      h('li', null, rich('**Canlı eşitleme yalnızca yerel ağda.** Bağlantı, cihazlar arasında doğrudan (WebRTC) kurulur. Dış yönlendirme sunucuları (STUN/TURN) bilerek kapalı; bu yüzden veri ağdan dışarı çıkamaz.')),
      h('li', null, rich('**Çift şifreleme.** WebRTC kanalı zaten DTLS ile şifreli. Sertifika parmak izleri QR ile taşındığı için araya giren biri sahte sertifika koyamaz. Bunun üstüne her mesaj, QR\'daki 256 bitlik tek kullanımlık anahtardan türetilen AES-256-GCM ile ayrıca şifrelenir; sıra dışı ya da değiştirilmiş paket bağlantıyı anında keser.')),
      h('li', null, rich('**Davet 5 dakika geçerli ve tek kullanımlık.** Paylaşım ayarı kapalıyken hiçbir bağlantı kurulmaz.')),
      h('li', null, rich('**Yedekler** parolayla şifrelenir: PBKDF2-SHA256 (600.000 tur) ile anahtar türetilir, AES-256-GCM ile şifrelenir.')),
      h('li', null, rich('**İçe aktarılan her şey güvenilmeyen veri sayılır:** alanlar doğrulanır, uzunluklar kırpılır ve hiçbir metin HTML olarak çalıştırılmaz.')),
      h('li', null, rich('**Sınırlar:** Cihazının kendisi ele geçirilirse veriler okunabilir; buna karşı Ayarlar\'daki **uygulama kilidi** veriyi cihazda da şifreler. Şifresiz yedek dosyası, eline geçen herkes tarafından okunabilir.'))));
}

// ================================================================ ÖZET VE YAPAY ZEKÂ
export function renderClaude(ctx) {
  const opts = { topics: true, study: true, questions: true, goals: true, tasks: true, checkins: false, notes: false };
  const req = textarea({ rows: 3, maxLength: 2000, placeholder: 'Örn: "Önümüzdeki 2 haftalık TYT matematik planı yap, eksik konularıma ağırlık ver." ya da "Fizik dersine AYT konularını ekle."' });
  const reply = textarea({ rows: 5, placeholder: 'Yapay zekânın yanıtını buraya yapıştır (tamamını yapıştırabilirsin; paket otomatik bulunur).', spellcheck: false });
  const preview = h('pre', { class: 'json-preview' });
  const drawPreview = () => { preview.textContent = JSON.stringify(Pack.claudeSummary(opts), null, 1).slice(0, 20000); };
  drawPreview();
  const opt = (k, label) => toggle(opts[k], v => { opts[k] = v; drawPreview(); }, label);

  return h('div', { class: 'claude' },
    h('div', { class: 'card soft' }, h('p', { class: 'small' }, rich('Durumunun bir özetini kopyalayıp Claude, ChatGPT ya da Gemini gibi bir yapay zekâya verebilirsin. **1)** özeti kopyala, **2)** isteğinle birlikte yapıştır, **3)** yapay zekâ bir paket hazırlar, **4)** yanıtı buraya yapıştır, önizle ve onayla. Sen onaylamadan hiçbir şey değişmez. Özeti yalnızca okumak için de kullanabilirsin.'))),
    h('section', { class: 'stack' }, sectionTitle('1. Özete neler girsin?'),
      h('div', { class: 'toggles' }, opt('topics', 'Konular ve durumları'), opt('study', 'Çalışma süreleri'), opt('questions', 'Soru istatistikleri ve hata nedenleri'), opt('goals', 'Hedefler'), opt('tasks', 'Açık görevler'), opt('checkins', 'Uyku / enerji / ruh hali (14 gün)'), opt('notes', 'Notlar (son 30)')),
      h('details', null, h('summary', { class: 'fine' }, 'Gönderilecek içeriği gör'), preview),
      field('2. Ne istiyorsun?', req),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn primary', onclick: () => copyText(Pack.CLAUDE_PROMPT + (str(req.value, 2000).trim() || 'Durumuma bakıp gelecek hafta için bir plan öner.') + '\n\n```json\n' + JSON.stringify(Pack.claudeSummary(opts)) + '\n```', 'Kopyalandı. Şimdi yapay zekâya yapıştır.') }, icon('copy'), 'İstek + özeti kopyala'),
        h('button', { class: 'btn', onclick: () => shareOrDownload(`cira-ozet-${dkey()}.json`, JSON.stringify(Pack.claudeSummary(opts), null, 1)) }, icon('share'), 'Dosya olarak')),
      h('p', { class: 'fine' }, 'Özet, sen yapıştırdığın yapay zekâ hizmetine gider. Paylaşmak istemediğin şeyleri yukarıdan kapat.')),
    h('section', { class: 'stack' }, sectionTitle('3. Gelen paketi uygula'),
      reply,
      h('button', { class: 'btn primary', onclick: () => { if (!reply.value.trim()) { toast('Önce yanıtı yapıştır'); return; } importFlow(Pack.extractJson(reply.value)); } }, icon('check'), 'Önizle')),
    h('div', { class: 'card soft' }, h('p', { class: 'small' }, rich('**Claude Code kullanıyorsan:** uygulamanın klasöründe Claude Code açıksa `paketler/` klasörüne paket dosyası yazabilir. Dosyayı "Eşitle › Dosyadan içe aktar" ile açman yeterli.'))));
}
