// Çıra — ortak arayüz parçaları
import { isNativeApp, nativeSave, nativeCopy } from './platform.js';
import { h, s, icon, clear, vibrate, prefersReducedMotion, num } from './util.js';

// ---------- bildirim baloncuğu ----------
let toastWrap;
export function toast(msg, kind = '') {
  if (!toastWrap) { toastWrap = h('div', { class: 'toasts', role: 'status' }); document.body.append(toastWrap); }
  const t = h('div', { class: 'toast ' + kind }, msg);
  toastWrap.append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}

// ---------- alt sayfa (sheet) ----------
let sheetStack = [];
export function sheet({ title, body, actions = [], onClose, wide = false, cls = '' }) {
  const panel = h('div', { class: 'sheet-panel' + (wide ? ' wide' : '') + (cls ? ' ' + cls : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '' });
  const back = h('div', { class: 'sheet-back' }, panel);
  let closed = false;
  const close = (v) => {
    if (closed) return; closed = true;
    back.classList.add('out');
    setTimeout(() => back.remove(), 220);
    sheetStack = sheetStack.filter(x => x !== close);
    onClose && onClose(v);
  };
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  const head = h('div', { class: 'sheet-head' },
    h('div', { class: 'sheet-grip' }),
    title ? h('h2', null, title) : null,
    h('button', { class: 'icon-btn sheet-x', 'aria-label': 'Kapat', onclick: () => close() }, icon('x')));
  const content = h('div', { class: 'sheet-body' });
  panel.append(head, content);
  const render = (b) => { clear(content); content.append(typeof b === 'function' ? b(close) : b); };
  render(body);
  if (actions.length) {
    panel.append(h('div', { class: 'sheet-actions' }, actions.map(a =>
      h('button', { class: 'btn ' + (a.kind || ''), onclick: async () => { const r = a.run ? await a.run() : true; if (r !== false) close(r); } }, a.label))));
  }
  document.body.append(back);
  sheetStack.push(close);
  requestAnimationFrame(() => back.classList.add('in'));
  setTimeout(() => { const f = panel.querySelector('[autofocus]'); if (f) f.focus(); }, 260);
  return { close, render, panel };
}
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetStack.length) sheetStack[sheetStack.length - 1](); });
export const closeAllSheets = () => [...sheetStack].forEach(c => c());

export function confirmBox(title, text, okLabel = 'Evet', danger = false) {
  return new Promise(res => {
    let v = false;
    sheet({
      title, body: h('p', { class: 'muted' }, text),
      actions: [{ label: 'Vazgeç', kind: 'ghost' }, { label: okLabel, kind: danger ? 'danger' : 'primary', run: () => { v = true; } }],
      onClose: () => res(v),
    });
  });
}
export function promptPass(title, text, { confirm = false, okLabel = 'Tamam' } = {}) {
  return new Promise(res => {
    let val = null;
    const p1 = h('input', { type: 'password', class: 'input', autocomplete: 'new-password', placeholder: 'Parola', autofocus: true });
    const p2 = confirm ? h('input', { type: 'password', class: 'input', autocomplete: 'new-password', placeholder: 'Parola (tekrar)' }) : null;
    const err = h('p', { class: 'err' });
    sheet({
      title,
      body: h('div', { class: 'stack' }, text ? h('p', { class: 'muted' }, text) : null, p1, p2, err),
      actions: [{ label: 'Vazgeç', kind: 'ghost' }, {
        label: okLabel, kind: 'primary', run: () => {
          if (!p1.value) { err.textContent = 'Parola boş olamaz.'; return false; }
          if (confirm && p1.value.length < 8) { err.textContent = 'En az 8 karakter kullan. Kelimelerden oluşan bir cümle iyi bir seçim.'; return false; }
          if (confirm && p1.value !== p2.value) { err.textContent = 'İki parola aynı değil.'; return false; }
          val = p1.value;
        },
      }],
      onClose: () => res(val),
    });
  });
}

// ---------- form parçaları ----------
export function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input, hint ? h('span', { class: 'field-hint' }, hint) : null);
}
export function input(props = {}) { return h('input', { class: 'input', type: 'text', ...props }); }
export function textarea(props = {}) {
  const t = h('textarea', { class: 'input', rows: 3, ...props });
  const fit = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 480) + 'px'; };
  t.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return t;
}
export function select(options, value, props = {}) {
  const el = h('select', { class: 'input', ...props }, options.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
  return el;
}
// Tek seçimli çipler
export function chips(options, value, onChange, cls = '') {
  const wrap = h('div', { class: 'chips ' + cls, role: 'radiogroup' });
  let cur = value;
  const draw = () => {
    clear(wrap);
    for (const [v, l] of options) {
      wrap.append(h('button', {
        type: 'button', class: 'chip' + (v === cur ? ' on' : ''), role: 'radio', 'aria-checked': String(v === cur),
        onclick: () => { cur = (cur === v && cls.includes('toggle')) ? null : v; draw(); vibrate(6); onChange && onChange(cur); },
      }, l));
    }
  };
  draw();
  wrap.getValue = () => cur;
  return wrap;
}
// Çok seçimli çipler
export function multiChips(options, values, onChange) {
  const wrap = h('div', { class: 'chips' });
  const set = new Set(values);
  const draw = () => {
    clear(wrap);
    for (const [v, l] of options) wrap.append(h('button', {
      type: 'button', class: 'chip' + (set.has(v) ? ' on' : ''), 'aria-pressed': String(set.has(v)),
      onclick: () => { set.has(v) ? set.delete(v) : set.add(v); draw(); vibrate(6); onChange && onChange([...set]); },
    }, l));
  };
  draw();
  wrap.getValue = () => [...set];
  return wrap;
}
// 1–5 puanlama
export function rating(value, onChange, labels = ['1', '2', '3', '4', '5']) {
  return chips(labels.map((l, i) => [i + 1, l]), value, onChange, 'rating');
}
export function stepper(value, { min = 0, max = 999, step = 1, suffix = '', format = null } = {}, onChange) {
  let v = value;
  const out = h('span', { class: 'stepper-val' });
  const draw = () => { out.textContent = format ? format(v) : v + (suffix ? ' ' + suffix : ''); };
  const set = n => { v = Math.max(min, Math.min(max, n)); draw(); onChange && onChange(v); vibrate(4); };
  draw();
  const wrap = h('div', { class: 'stepper' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Azalt', onclick: () => set(v - step) }, '−'),
    out,
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Artır', onclick: () => set(v + step) }, '+'));
  wrap.getValue = () => v;
  return wrap;
}
export function toggle(checked, onChange, label) {
  const inp = h('input', { type: 'checkbox', checked, role: 'switch', onchange: () => onChange && onChange(inp.checked) });
  return h('label', { class: 'switch' }, inp, h('span', { class: 'switch-ui' }), label ? h('span', null, label) : null);
}

// ---------- görsel parçalar ----------
export function ring(frac, size = 220, stroke = 10, inner) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const fg = s('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-fg', 'stroke-width': stroke, 'stroke-dasharray': c, 'stroke-dashoffset': c * (1 - Math.max(0, Math.min(1, frac))) });
  const svg = s('svg', { viewBox: `0 0 ${size} ${size}`, class: 'ring', width: size, height: size },
    s('circle', { cx: size / 2, cy: size / 2, r, class: 'ring-bg', 'stroke-width': stroke }), fg);
  const el = h('div', { class: 'ring-wrap', style: { width: size + 'px', height: size + 'px' } }, svg, h('div', { class: 'ring-inner' }, inner));
  el.set = f => fg.setAttribute('stroke-dashoffset', c * (1 - Math.max(0, Math.min(1, f))));
  return el;
}

export function bar(frac, color) {
  return h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%', background: color || null } }));
}

// Basit dikey çubuk grafik (erişilebilir: değerler metin olarak da var)
export function columns(series, { height = 120, color, label = x => x.label, value = x => x.value, fmt = v => v } = {}) {
  const max = Math.max(1, ...series.map(value));
  return h('div', { class: 'cols', style: { height: height + 'px' }, role: 'img', 'aria-label': series.map(x => `${label(x)}: ${fmt(value(x))}`).join(', ') },
    series.map(x => h('div', { class: 'col' + (x.hl ? ' hl' : '') },
      h('div', { class: 'col-val' }, value(x) ? fmt(value(x)) : ''),
      h('div', { class: 'col-bar', style: { height: Math.max(value(x) ? 3 : 0, (value(x) / max) * (height - 34)) + 'px', background: x.color || color || null } }),
      h('div', { class: 'col-label' }, label(x)))));
}

export function empty(ic, title, text, action) {
  return h('div', { class: 'empty' }, h('div', { class: 'empty-ic' }, icon(ic)), h('h3', null, title), text ? h('p', { class: 'muted' }, text) : null, action || null);
}

export function sectionTitle(text, right) {
  return h('div', { class: 'sec-title' }, h('h3', null, text), right || null);
}

export function dot(color) { return h('span', { class: 'dot', style: { background: color } }); }

// ---------- ateş ----------
// intensity 0..1 → 0'da yalnızca kor parlar; ateş asla tamamen sönmez.
export function fire(intensity = 0, size = 'md') {
  const i = Math.max(0, Math.min(1, num(intensity)));
  const sparks = size === 'xs' ? 3 : size === 'sm' ? Math.round(i * 6) : Math.round(i * 9);
  const el = h('div', { class: 'fire fire-' + size, style: { '--i': i.toFixed(3) }, 'aria-hidden': 'true' },
    h('div', { class: 'fire-glow' }),
    h('div', { class: 'flames' },
      h('div', { class: 'flame f1' }), h('div', { class: 'flame f2' }), h('div', { class: 'flame f3' }), h('div', { class: 'flame core' })),
    h('div', { class: 'embers' }, [0, 1, 2, 3, 4].map(n => h('i', { style: { '--n': n } }))),
    h('div', { class: 'logs' }, h('i'), h('i')),
    h('div', { class: 'sparks' }, Array.from({ length: sparks }, (_, n) =>
      h('i', { style: { '--x': (Math.sin(n * 7.3) * 34).toFixed(1) + 'px', '--d': (1.6 + (n % 4) * 0.45).toFixed(2) + 's', '--delay': (n * 0.37).toFixed(2) + 's' } }))));
  if (i < 0.02) el.classList.add('kor');
  return el;
}

// Tamamlama kutlaması: küçük kıvılcım patlaması
export function burst(x, y) {
  if (prefersReducedMotion()) return;
  const wrap = h('div', { class: 'burst', style: { left: x + 'px', top: y + 'px' } });
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2, d = 26 + (n % 3) * 10;
    wrap.append(h('i', { style: { '--tx': (Math.cos(a) * d).toFixed(1) + 'px', '--ty': (Math.sin(a) * d).toFixed(1) + 'px' } }));
  }
  document.body.append(wrap);
  setTimeout(() => wrap.remove(), 800);
}
export function burstFrom(el) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2);
}

// Kopyala / paylaş
export async function copyText(text, okMsg = 'Kopyalandı') {
  if (isNativeApp && nativeCopy(text)) { toast(okMsg, 'ok'); return true; }
  try { await navigator.clipboard.writeText(text); toast(okMsg, 'ok'); return true; }
  catch { toast('Kopyalanamadı — metni elle seç', 'bad'); return false; }
}
export async function shareOrDownload(filename, text, mime = 'application/json') {
  if (isNativeApp) {
    const r = await nativeSave(filename, mime, text);
    if (r === 'error') toast('Dosya kaydedilemedi', 'bad');
    return r === 'downloaded' ? 'downloaded' : 'aborted';
  }
  const file = new File([text], filename, { type: mime });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    }
  } catch (e) { if (e && e.name === 'AbortError') return 'aborted'; }
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
export function pickFile(accept = '.cira,.json,application/json,text/plain') {
  return new Promise(res => {
    const inp = h('input', { type: 'file', accept, style: { display: 'none' } });
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return res(null);
      if (f.size > 50 * 1024 * 1024) { toast('Dosya çok büyük', 'bad'); return res(null); }
      res(await f.text());
    });
    document.body.append(inp);
    inp.click();
  });
}
