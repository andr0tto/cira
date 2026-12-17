// Çıra — Odak: süreli çalışma ya da soru sayaçlı çözüm
// Durum cihaza kaydedilir: uygulama kapansa ya da arka plana geçse de süre ve sayılar korunur.
import * as S from '../store.js';
import * as D from '../data.js';
import * as N from '../noise.js';
import { isNativeApp, nativeKeepAwake } from '../platform.js';
import { h, icon, clear, dkey, fmtClock, fmtMin, num, str, vibrate } from '../util.js';
import { sheet, field, chips, rating, stepper, toggle, toast, ring, sectionTitle, input } from '../ui.js';
import { areaTopicPicker, addTaskQuestions, mistakeSheet } from './common.js';
import { go, rerender } from '../nav.js';

const MODES = {
  m5: { label: 'Sadece 5 dk', work: 5, brk: 0, hint: 'Başlamak zor geliyorsa. 5 dakika sonra devam edip etmeyeceğine sen karar verirsin.' },
  p25: { label: '25 + 5', work: 25, brk: 5, hint: 'Kısa bloklar, düzenli mola.' },
  p50: { label: '50 + 10', work: 50, brk: 10, hint: 'Daha uzun bloklar.' },
  free: { label: 'Serbest', work: 0, brk: 0, hint: 'Süre ileri sayar; bitirince sen durdurursun.' },
  custom: { label: 'Özel', work: 40, brk: 8, hint: 'Kendi süreni seç.' },
};
export const NOISES = [['yok', 'Sessiz'], ['somine', 'Şömine'], ['yagmur', 'Yağmur'], ['kahverengi', 'Kahverengi'], ['pembe', 'Pembe'], ['beyaz', 'Beyaz']];

let tickTimer = null, wakeLock = null;

const F = () => (S.local ? S.local.focus : null);
const saveF = f => S.setLocal({ focus: f });
const elapsedMs = f => num(f.acc) + (f.paused ? 0 : Date.now() - num(f.start));
const qTotal = f => num(f.qc && f.qc.c) + num(f.qc && f.qc.w) + num(f.qc && f.qc.e);

async function keepAwake(on) {
  if (isNativeApp) { nativeKeepAwake(on); return; }
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* desteklenmiyor */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && F() && !F().paused) keepAwake(true); });

function startSession(opts) {
  const p = S.local.focusPrefs || {};
  let f;
  if (opts.kind === 'soru') {
    f = { kind: 'soru', start: Date.now(), acc: 0, paused: false, phase: 'work', mode: 'soru', planned: num(opts.limit), brk: 0, areaId: opts.areaId || null, topicId: opts.topicId || null, taskId: opts.taskId || null, parks: [], alerted: false, qAlerted: false, began: Date.now(), qTarget: num(opts.qTarget), qc: { c: 0, w: 0, e: 0 }, qHist: [] };
    S.setLocal({ focusPrefs: { ...p, kind: 'soru', qTarget: num(opts.qTarget), limit: num(opts.limit) } });
  } else {
    const mode = MODES[opts.mode] ? opts.mode : 'p25';
    const work = mode === 'custom' ? num(opts.custom, 40) : MODES[mode].work;
    f = { kind: 'sure', start: Date.now(), acc: 0, paused: false, phase: 'work', mode, planned: work, brk: mode === 'custom' ? Math.round(work / 5) : MODES[mode].brk, areaId: opts.areaId || null, topicId: opts.topicId || null, taskId: opts.taskId || null, parks: [], alerted: false, began: Date.now() };
    S.setLocal({ focusPrefs: { ...p, kind: 'sure', mode, custom: work } });
  }
  saveF(f);
  if (p.noise && p.noise !== 'yok') N.play(p.noise, num(p.vol, 0.35));
  keepAwake(true);
  vibrate(15);
  rerender();
}

function labelOf(f) {
  const t = f.taskId ? S.get('tasks', f.taskId) : null;
  const a = D.areaById(f.areaId || (t && t.areaId));
  const tp = S.get('topics', f.topicId || (t && t.topicId));
  return { title: t ? t.title : tp ? tp.name : a ? a.name : f.kind === 'soru' ? 'Soru çözümü' : 'Serbest çalışma', sub: [a && a.name, tp && t ? tp.name : null].filter(Boolean).join(' › ') };
}

export function renderFocus(ctx) {
  clearInterval(tickTimer);
  ctx.onLeave(() => clearInterval(tickTimer));
  const f = F();
  if (f) return f.phase === 'break' ? breakView(ctx, f) : f.kind === 'soru' ? questionView(ctx, f) : runningView(ctx, f);
  return setupView(ctx);
}

// ---------------------------------------------------------------- kurulum
function setupView(ctx) {
  const q = ctx.q || {};
  const prefs = S.local.focusPrefs || {};
  let kind = q.tur === 'soru' ? 'soru' : q.mod || q.tur === 'sure' ? 'sure' : prefs.kind === 'soru' ? 'soru' : 'sure';
  let mode = q.mod && MODES[q.mod] ? q.mod : prefs.mode || 'p25';
  let custom = num(q.dk) >= 5 && num(q.dk) <= 180 ? Math.round(num(q.dk) / 5) * 5 : num(prefs.custom, 40);
  let taskId = q.gorev && S.get('tasks', q.gorev) ? q.gorev : null;
  const task = taskId ? S.get('tasks', taskId) : null;
  const left = task && num(task.qTarget) ? Math.max(5, Math.ceil((num(task.qTarget) - num(task.qDone)) / 5) * 5) : 0;
  let qTarget = left || num(prefs.qTarget, 20) || 20;
  let limit = num(prefs.limit, 0);
  const pick = areaTopicPicker(q.alan || (task && task.areaId) || null, q.konu || (task && task.topicId) || null);
  const todays = D.todayTasks();

  const taskChips = todays.length ? chips([['', 'Görevsiz'], ...todays.slice(0, 6).map(t => [t.id, t.title.length > 28 ? t.title.slice(0, 28) + '…' : t.title])], taskId || '', v => {
    taskId = v || null;
    const t = taskId ? S.get('tasks', taskId) : null;
    if (t && t.areaId) { pick.area.value = t.areaId; pick.area.dispatchEvent(new Event('change')); }
    if (t && num(t.qTarget) && kind === 'soru') { qTarget = Math.max(5, Math.ceil((num(t.qTarget) - num(t.qDone)) / 5) * 5); drawKind(); }
  }, 'wrap') : null;

  // süreli
  const hint = h('p', { class: 'fine' });
  const customRow = h('div');
  const drawCustom = () => { clear(customRow); if (mode === 'custom') customRow.append(stepper(custom, { min: 5, max: 180, step: 5, suffix: 'dk' }, v => { custom = v; })); hint.textContent = MODES[mode].hint; };
  // soru
  const limitRow = h('div');
  const drawLimit = () => { clear(limitRow); if (limit > 0) limitRow.append(stepper(limit, { min: 5, max: 240, step: 5, suffix: 'dk' }, v => { limit = v; })); };

  const kindBox = h('div', { class: 'stack' });
  const drawKind = () => {
    clear(kindBox);
    if (kind === 'sure') {
      drawCustom();
      kindBox.append(field('Süre', h('div', { class: 'stack-s' }, chips(Object.entries(MODES).map(([k, v]) => [k, v.label]), mode, v => { mode = v; drawCustom(); }), customRow, hint)));
    } else {
      drawLimit();
      kindBox.append(
        field('Kaç soru?', stepper(qTarget, { min: 5, max: 300, step: 5, suffix: 'soru' }, v => { qTarget = v; }), task && num(task.qTarget) ? `Görevin hedefi ${num(task.qTarget)}; şu ana kadar ${num(task.qDone)}.` : 'Her soruyu bitirince Doğru / Yanlış / Boş\'a dokun. Kronometre yok; süre arka planda tutulur.'),
        field('Süre sınırı', h('div', { class: 'stack-s' }, chips([[0, 'Yok'], [20, '20 dk'], [40, '40 dk'], [-1, 'Özel']], limit > 0 && ![20, 40].includes(limit) ? -1 : limit, v => { limit = v === -1 ? (limit > 0 ? limit : 30) : num(v); drawLimit(); }), limitRow)));
    }
  };
  drawKind();

  let noise = prefs.noise || 'yok', vol = num(prefs.vol, 0.35);
  const volIn = h('input', { type: 'range', min: 0.05, max: 0.9, step: 0.05, value: vol, class: 'range', 'aria-label': 'Ses düzeyi', oninput: () => { vol = num(volIn.value); N.setVolume(vol); S.setLocal({ focusPrefs: { ...S.local.focusPrefs, vol } }); } });
  const noiseChips = chips(NOISES, noise, v => {
    noise = v; S.setLocal({ focusPrefs: { ...S.local.focusPrefs, noise } });
    if (v === 'yok') N.stop(); else N.play(v, vol);
  });
  ctx.onLeave(() => { clearInterval(tickTimer); if (!F()) N.stop(); });

  const todayMin = D.dayMinutes(dkey());
  const todayQ = D.qStats(l => l.day === dkey()).total;
  const sessions = S.all('sessions').filter(s => s.day === dkey()).sort((a, b) => num(b.start) - num(a.start));

  const startBtn = h('button', {
    class: 'start-btn', onclick: () => startSession({ kind, mode, custom, qTarget, limit, areaId: pick.areaId, topicId: pick.topicId, taskId }),
  }, icon('play'), h('span', null, 'Başla'));

  return h('div', { class: 'focus-setup' },
    h('div', { class: 'focus-hero' }, startBtn, h('p', { class: 'muted' }, [todayMin ? `Bugün ${fmtMin(todayMin)}` : 'Bugün henüz oturum yok', todayQ ? `${todayQ} soru` : null].filter(Boolean).join(' · '))),
    h('div', { class: 'seg' }, [['sure', 'Süreli odak'], ['soru', 'Soru çözümü']].map(([k, l]) => h('button', { class: 'seg-btn' + (k === kind ? ' on' : ''), onclick: e => { kind = k; for (const b of e.currentTarget.parentNode.children) b.classList.toggle('on', b === e.currentTarget); drawKind(); } }, l))),
    taskChips ? field('Görev', taskChips) : null,
    h('div', { class: 'grid2' }, field('Alan', pick.area), field('Konu', pick.topicWrap)),
    kindBox,
    field('Arka plan sesi', h('div', { class: 'stack-s' }, noiseChips, volIn, h('a', { href: '#/yazi/gurultu', class: 'fine link' }, 'Gürültü işe yarar mı? Kanıta bak →'))),
    h('div', { class: 'card soft tip' }, icon('alert'), h('span', null, 'Başlamadan önce telefonun bildirimlerini kapat. Bildirimin kendisi, bakmasan bile dikkati bölüyor.')),
    sessions.length ? h('section', null, sectionTitle('Bugünkü oturumlar'), h('div', { class: 'list' }, sessions.map(s => {
      const l = labelOf(s);
      return h('div', { class: 'log-row' }, h('div', null, h('b', null, s.note && (s.kind === 'kayit' || s.kind === 'deneme') ? s.note : l.title), h('div', { class: 'muted small' }, new Date(num(s.start)).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (s.q ? ` · ${s.q} soru` : '') + (s.focus ? ` · odak ${s.focus}/5` : ''))), h('b', null, fmtMin(s.min)));
    }))) : null);
}

// ---------------------------------------------------------------- ortak parçalar
function parkCard(f) {
  const parkIn = input({ placeholder: 'Aklına gelen başka bir şey? Buraya yaz, sonra bak.', maxLength: 200 });
  const parkList = h('ul', { class: 'park-list' }, (f.parks || []).map(p => h('li', null, p)));
  const addPark = () => {
    const v = str(parkIn.value, 200).trim();
    if (!v) return;
    const cur = F(); cur.parks = [...(cur.parks || []), v]; saveF(cur);
    parkList.append(h('li', { class: 'pop' }, v)); parkIn.value = ''; vibrate(6);
  };
  parkIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addPark(); } });
  return h('div', { class: 'park card' },
    h('div', { class: 'row-between' }, h('b', null, 'Park alanı'), h('a', { href: '#/yazi/bdt', class: 'fine' }, 'Neden?')),
    h('div', { class: 'row gap' }, parkIn, h('button', { class: 'btn small', onclick: addPark }, 'Park et')),
    parkList);
}
function pauseButton(f) {
  return h('button', {
    class: 'btn round', 'aria-label': f.paused ? 'Devam et' : 'Duraklat', onclick: () => {
      const cur = F();
      if (cur.paused) { cur.paused = false; cur.start = Date.now(); keepAwake(true); }
      else { cur.acc = elapsedMs(cur); cur.paused = true; keepAwake(false); }
      saveF(cur); rerender();
    },
  }, icon(f.paused ? 'play' : 'pause'));
}

// ---------------------------------------------------------------- süreli çalışma
function runningView(ctx, f) {
  const lab = labelOf(f);
  const clock = h('div', { class: 'clock' });
  const sub = h('div', { class: 'clock-sub' });
  const r = ring(0, 260, 12, h('div', null, clock, sub));
  const wrap = h('div', { class: 'focus-run' + (f.paused ? ' paused' : '') });

  const update = () => {
    const cur = F();
    if (!cur) return;
    const el = elapsedMs(cur) / 1000;
    if (cur.planned) {
      const left = cur.planned * 60 - el;
      clock.textContent = left >= 0 ? fmtClock(left) : '+' + fmtClock(-left);
      r.set(Math.min(1, el / (cur.planned * 60)));
      sub.textContent = cur.paused ? 'Duraklatıldı' : left >= 0 ? `${cur.planned} dk blok` : 'Süre doldu';
      if (left <= 0 && !cur.alerted) { cur.alerted = true; saveF(cur); timeUp(cur); }
    } else {
      clock.textContent = fmtClock(el);
      r.set((el % 3600) / 3600);
      sub.textContent = cur.paused ? 'Duraklatıldı' : 'Serbest';
    }
  };
  update();
  tickTimer = setInterval(update, 1000);

  wrap.append(
    h('div', { class: 'run-label' }, h('b', null, lab.title), lab.sub ? h('span', { class: 'muted small' }, lab.sub) : null),
    h('div', { class: 'ring-stage' }, h('div', { class: 'ember-bg' }), r),
    h('div', { class: 'run-ctrl' },
      pauseButton(f),
      h('button', { class: 'btn primary', onclick: () => finishSheet() }, icon('stop'), 'Bitir'),
      h('button', { class: 'btn round ghost', 'aria-label': 'Ses', onclick: () => soundSheet() }, icon('wave'))),
    parkCard(f));
  return wrap;
}

// ---------------------------------------------------------------- soru sayacı
function questionView(ctx, f) {
  const lab = labelOf(f);
  const big = h('div', { class: 'q-big' });
  const sub = h('div', { class: 'clock-sub' });
  const r = ring(0, 240, 12, h('div', null, big, sub));
  const counts = h('div', { class: 'q-counts' });
  const timeEl = h('div', { class: 'q-time' });

  const draw = () => {
    const cur = F();
    if (!cur) return;
    const n = qTotal(cur), tgt = num(cur.qTarget);
    clear(big).append(String(n), ...(tgt ? [h('small', null, ' / ' + tgt)] : []));
    r.set(tgt ? Math.min(1, n / tgt) : 0);
    clear(counts).append(
      h('span', { class: 'ok' }, `${num(cur.qc.c)} doğru`), h('span', { class: 'bad' }, `${num(cur.qc.w)} yanlış`), h('span', { class: 'muted' }, `${num(cur.qc.e)} boş`));
    const el = elapsedMs(cur) / 1000;
    const pace = n ? fmtClock(el / n) : '–';
    if (cur.planned) {
      const left = cur.planned * 60 - el;
      timeEl.textContent = (left >= 0 ? `Kalan ${fmtClock(left)}` : `Süre doldu (+${fmtClock(-left)})`) + ` · soru başı ${pace}`;
      if (left <= 0 && !cur.alerted) { cur.alerted = true; saveF(cur); if (S.local.sound !== false) N.chime(); vibrate([200, 100, 200]); toast('Süre sınırı doldu.', 'ok'); }
    } else timeEl.textContent = `${fmtClock(el)} · soru başı ${pace}`;
    sub.textContent = cur.paused ? 'Duraklatıldı' : tgt && n >= tgt ? 'Hedef tamam' : 'soru';
  };
  const tap = k => {
    const cur = F();
    if (!cur || cur.paused) return;
    cur.qc = { ...cur.qc, [k]: num(cur.qc[k]) + 1 };
    cur.qHist = [...(cur.qHist || []), k].slice(-500);
    if (num(cur.qTarget) && qTotal(cur) >= num(cur.qTarget) && !cur.qAlerted) { cur.qAlerted = true; if (S.local.sound !== false) N.chime(); vibrate([80, 60, 80]); toast(`${cur.qTarget} soru tamam. İstersen devam et, istersen bitir.`, 'ok'); }
    saveF(cur); vibrate(8); draw();
  };
  const undo = () => {
    const cur = F();
    const last = (cur.qHist || []).pop();
    if (!last) return;
    cur.qc = { ...cur.qc, [last]: Math.max(0, num(cur.qc[last]) - 1) };
    saveF(cur); draw();
  };
  draw();
  tickTimer = setInterval(draw, 1000);

  return h('div', { class: 'focus-run q-run' + (f.paused ? ' paused' : '') },
    h('div', { class: 'run-label' }, h('b', null, lab.title), lab.sub ? h('span', { class: 'muted small' }, lab.sub) : null),
    h('div', { class: 'ring-stage' }, h('div', { class: 'ember-bg' }), r),
    counts,
    h('div', { class: 'q-pad' },
      h('button', { class: 'q-tap ok', onclick: () => tap('c') }, icon('check'), 'Doğru'),
      h('button', { class: 'q-tap bad', onclick: () => tap('w') }, icon('x'), 'Yanlış'),
      h('button', { class: 'q-tap', onclick: () => tap('e') }, icon('dots'), 'Boş')),
    timeEl,
    h('div', { class: 'run-ctrl' },
      h('button', { class: 'btn round ghost', 'aria-label': 'Son dokunuşu geri al', onclick: undo }, icon('repeat')),
      pauseButton(f),
      h('button', { class: 'btn primary', onclick: () => finishSheet() }, icon('stop'), 'Bitir'),
      h('button', { class: 'btn round ghost', 'aria-label': 'Ses', onclick: () => soundSheet() }, icon('wave'))),
    parkCard(f));
}

function soundSheet() {
  const p = S.local.focusPrefs || {};
  let vol = num(p.vol, 0.35);
  sheet({
    title: 'Arka plan sesi',
    body: h('div', { class: 'stack' },
      chips(NOISES, N.playing(), v => { S.setLocal({ focusPrefs: { ...S.local.focusPrefs, noise: v } }); if (v === 'yok') N.stop(); else N.play(v, vol); }),
      h('input', { type: 'range', min: 0.05, max: 0.9, step: 0.05, value: vol, class: 'range', 'aria-label': 'Ses düzeyi', oninput: e => { vol = num(e.target.value); N.setVolume(vol); S.setLocal({ focusPrefs: { ...S.local.focusPrefs, vol } }); } })),
  });
}

function timeUp(f) {
  if (S.local.sound !== false) N.chime();
  vibrate([200, 100, 200]);
  if (f.mode === 'm5') {
    sheet({
      title: '5 dakika doldu',
      body: h('div', { class: 'stack' }, h('p', null, 'Devam etmek ya da burada bırakmak sana kalmış.'), h('p', { class: 'fine' }, 'Bırakırsan bu 5 dakika yine kaydedilir.')),
      actions: [
        { label: 'Burada bırak', kind: 'ghost', run: () => { setTimeout(finishSheet, 250); } },
        { label: '+20 dk devam', kind: 'primary', run: () => { const c = F(); c.planned = num(c.planned) + 20; c.alerted = false; c.mode = 'custom'; c.brk = 5; saveF(c); rerender(); } },
      ],
    });
  } else {
    toast('Süre doldu. Bitirip mola verebilirsin.', 'ok');
  }
}

export function finishSheet() {
  const f = F();
  if (!f) return;
  const ms = elapsedMs(f);
  let minutes = Math.max(1, Math.round(ms / 60000));
  let focus = 0, taskDone = false;
  const note = input({ placeholder: f.kind === 'soru' ? 'Kaynak / not (ör. Limit TYT Mat. 3. test)' : 'Ne yaptın? (isteğe bağlı)', maxLength: f.kind === 'soru' ? 80 : 300 });
  const task = f.taskId ? S.get('tasks', f.taskId) : null;
  const lab = labelOf(f);
  const isQ = f.kind === 'soru';
  let c = num(f.qc && f.qc.c), w = num(f.qc && f.qc.w), e = num(f.qc && f.qc.e);
  const pick = isQ ? areaTopicPicker(f.areaId || (task && task.areaId) || null, f.topicId || (task && task.topicId) || null) : null;
  if (task && num(task.qTarget) && num(task.qDone) + c + w + e >= num(task.qTarget)) taskDone = true;
  sheet({
    title: 'Oturum bitti',
    body: h('div', { class: 'stack' },
      h('p', null, h('b', null, lab.title)),
      isQ ? h('div', { class: 'grid3' },
        field('Doğru', stepper(c, { min: 0, max: 999 }, v => { c = v; })),
        field('Yanlış', stepper(w, { min: 0, max: 999 }, v => { w = v; })),
        field('Boş', stepper(e, { min: 0, max: 999 }, v => { e = v; }))) : null,
      isQ ? h('div', { class: 'grid2' }, field('Ders', pick.area), field('Konu', pick.topicWrap)) : null,
      field('Süre', stepper(minutes, { min: 1, max: 600, step: 1, suffix: 'dk' }, v => { minutes = v; })),
      field('Odak nasıldı?', rating(0, v => { focus = v; }, ['Dağınık', 'Zor', 'Orta', 'İyi', 'Akış']), 'İsteğe bağlı. Gidişat ekranı en verimli saatlerini bu puanlardan hesaplar.'),
      field(isQ ? 'Kaynak' : 'Not', note),
      task ? toggle(taskDone, v => { taskDone = v; }, 'Görev tamamlandı') : null,
      (f.parks || []).length ? h('p', { class: 'fine' }, `Park alanındaki ${f.parks.length} not Defter'e kaydedilecek.`) : null),
    actions: [
      { label: 'Kaydetme', kind: 'ghost danger-text', run: () => { endSession(null); } },
      {
        label: 'Kaydet', kind: 'primary', run: () => {
          endSession({ minutes, focus, note: str(note.value, 300), taskDone, q: isQ ? { c, w, e, areaId: pick.areaId, topicId: pick.topicId } : null });
        },
      }],
  });
}

function endSession(res) {
  const f = F();
  if (!f) return;
  let askMistakes = null;
  if (res) {
    const day = dkey(new Date(num(f.began) || Date.now()));
    const q = res.q, n = q ? q.c + q.w + q.e : 0;
    const areaId = q ? q.areaId : f.areaId || (f.taskId && S.get('tasks', f.taskId)?.areaId) || null;
    const topicId = q ? q.topicId : f.topicId || null;
    S.put('sessions', { day, start: num(f.began) || Date.now(), min: res.minutes, areaId, topicId, taskId: f.taskId || null, kind: q ? 'soru' : 'odak', focus: res.focus, note: q ? '' : res.note, mode: f.mode, q: n || 0 });
    if (q && n) {
      S.put('qlogs', { day, areaId, topicId, correct: q.c, wrong: q.w, empty: q.e, min: res.minutes, source: str(res.note, 80), taskId: f.taskId || null, at: Date.now() });
      if (q.w && areaId) askMistakes = { n: q.w, areaId, topicId };
    }
    if (f.taskId) {
      const t = S.get('tasks', f.taskId);
      if (t) {
        S.patch('tasks', t.id, { actual: num(t.actual) + res.minutes, ...(res.taskDone ? { done: true, doneAt: Date.now() } : {}) });
        if (n) addTaskQuestions(t.id, n);
      }
    }
    for (const p of f.parks || []) S.put('notes', { kind: 'park', title: '', text: p, day: dkey(), pinned: false });
    toast(q ? `${n} soru, ${fmtMin(res.minutes)} kaydedildi` : `${fmtMin(res.minutes)} kaydedildi`, 'ok');
  }
  const brk = res && f.brk && f.mode !== 'm5' ? f.brk : 0;
  N.stop();
  if (brk) { saveF({ phase: 'break', start: Date.now(), acc: 0, paused: false, planned: brk, alerted: false }); keepAwake(true); }
  else { saveF(null); keepAwake(false); }
  rerender();
  if (askMistakes) setTimeout(() => sheet({
    title: `${askMistakes.n} yanlış`,
    body: h('p', { class: 'muted' }, 'İstersen şimdi Hata Defteri\'ne ekle. Her biri birkaç gün sonra tekrar listene gelir; çözüme bakmadan yeniden denersin.'),
    actions: [{ label: 'Şimdi değil', kind: 'ghost' }, { label: 'Hata ekle', kind: 'primary', run: () => { setTimeout(() => mistakeSheet(null, { areaId: askMistakes.areaId, topicId: askMistakes.topicId }), 250); } }],
  }), 400);
}

// ---------------------------------------------------------------- mola
function breakView(ctx, f) {
  const clock = h('div', { class: 'clock' });
  const r = ring(0, 220, 10, h('div', null, clock, h('div', { class: 'clock-sub' }, 'Mola')));
  const update = () => {
    const cur = F();
    if (!cur) return;
    const el = elapsedMs(cur) / 1000, left = cur.planned * 60 - el;
    clock.textContent = left >= 0 ? fmtClock(left) : '+' + fmtClock(-left);
    r.set(Math.min(1, el / (cur.planned * 60)));
    if (left <= 0 && !cur.alerted) { cur.alerted = true; saveF(cur); if (S.local.sound !== false) N.chime(); vibrate([200, 100, 200]); toast('Mola bitti.', 'ok'); }
  };
  update();
  tickTimer = setInterval(update, 1000);
  const end = () => { saveF(null); keepAwake(false); rerender(); };
  return h('div', { class: 'focus-run break' },
    h('div', { class: 'run-label' }, h('b', null, 'Mola'), h('span', { class: 'muted small' }, 'Kalk, su iç, uzağa bak. Kendiliğinden biten şeyler seç (telefon akışı bitmez).')),
    h('div', { class: 'ring-stage' }, r),
    h('div', { class: 'run-ctrl' },
      h('button', { class: 'btn', onclick: end }, 'Molayı bitir'),
      h('button', { class: 'btn primary', onclick: () => { end(); go('#/odak'); } }, icon('play'), 'Yeni blok')));
}
