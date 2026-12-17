// Çıra — giriş noktası: açılış, kilit, kabuk, yönlendirme
import * as S from './store.js';
import * as Sync from './sync.js';
import { h, icon, clear, $ } from './util.js';
import { toast, closeAllSheets, fire } from './ui.js';
import { register } from './nav.js';
import { resolveTheme, setAmbient } from './themes.js';
import { isNativeApp, nativeBars } from './platform.js';
import * as D from './data.js';

import { renderToday } from './views/today.js';
import { renderPlan, renderArea, renderGoal, renderReviews, renderGaps } from './views/plan.js';
import { renderFocus } from './views/focus.js';
import { renderNotebook, renderNote } from './views/notebook.js';
import { renderLibrary, renderArticle } from './views/library.js';
import { renderCompass, renderHard } from './views/compass.js';
import { renderStats, renderWeekly } from './views/stats.js';
import { renderShare, renderClaude } from './views/share.js';
import { renderDay } from './views/day.js';
import { renderSettings, renderOnboarding, renderLock } from './views/settings.js';

import { VERSION } from './nav.js';

const TABS = [
  ['bugun', 'Bugün', 'home'],
  ['plan', 'Plan', 'plan'],
  ['odak', 'Odak', 'timer'],
  ['defter', 'Defter', 'book'],
  ['bilgi', 'Bilgi', 'bulb'],
];

const ROUTES = {
  bugun: { tab: 'bugun', title: null, render: renderToday },
  plan: { tab: 'plan', title: 'Plan', render: renderPlan },
  alan: { tab: 'plan', title: null, back: '#/plan', render: renderArea },
  hedef: { tab: 'plan', title: 'Hedef', back: '#/plan/hedefler', render: renderGoal },
  gun: { tab: 'bugun', title: 'Gün planı', back: '#/bugun', render: renderDay },
  tekrar: { tab: 'plan', title: 'Tekrar ve hatalar', back: '#/bugun', render: renderReviews },
  eksikler: { tab: 'plan', title: 'Eksikler', back: '#/plan', render: renderGaps },
  odak: { tab: 'odak', title: 'Odak', render: renderFocus },
  defter: { tab: 'defter', title: 'Defter', render: renderNotebook },
  not: { tab: 'defter', title: null, back: '#/defter', render: renderNote },
  bilgi: { tab: 'bilgi', title: 'Bilgi', render: renderLibrary },
  yazi: { tab: 'bilgi', title: null, back: '#/bilgi', render: renderArticle },
  pusula: { tab: null, title: 'Pusula', back: '#/bugun', render: renderCompass },
  zor: { tab: null, title: 'Zor an', back: '#/bugun', render: renderHard, calm: true },
  gidisat: { tab: null, title: 'Gidişat', back: '#/bugun', render: renderStats },
  haftalik: { tab: null, title: 'Haftalık bakış', back: '#/gidisat', render: renderWeekly },
  esitle: { tab: null, title: 'Eşitle ve paylaş', back: '#/bugun', render: renderShare },
  ozet: { tab: null, title: 'Özet ve yapay zekâ', back: '#/bugun', render: renderClaude },
  claude: { tab: null, title: 'Özet ve yapay zekâ', back: '#/bugun', render: renderClaude },
  ayarlar: { tab: null, title: 'Ayarlar', back: '#/bugun', render: renderSettings },
};

const root = document.getElementById('app');
let viewEl, headEl, navEl, current = null, pendingRefresh = false, cleanup = null;
let leftSlot, brandText, titleEl, rightSlot, hearthFire, sideFire;

// ---------- gezinme ----------
// Uygulama içi geçmiş: geri tuşu sekmeler arasında değil, sayfalar arasında gezsin.
// Sekme değişimleri (alt menü, sayfa içi sekmeler) geçmişe eklenmez; yalnızca yeni sayfalar eklenir.
const navStack = [location.hash || '#/bugun'];
function goTo(to, replace = false) {
  if (location.hash === to) { render(); return; }
  if (replace) {
    history.replaceState(history.state, '', to);
    navStack[navStack.length - 1] = to;
    closeAllSheets(); render(); window.scrollTo(0, 0);
  } else location.hash = to;
}
function goBack(fallback) {
  if (navStack.length >= 2) history.back();
  else goTo(fallback || '#/bugun', true);
}
function replaceHash(to) { history.replaceState(history.state, '', to); navStack[navStack.length - 1] = to; }
function onHashChange() {
  const cur = location.hash;
  if (navStack.length >= 2 && navStack[navStack.length - 2] === cur) navStack.pop();
  else { navStack.push(cur); if (navStack.length > 60) navStack.splice(0, navStack.length - 60); }
  closeAllSheets(); render(); window.scrollTo(0, 0);
}

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '') || 'bugun';
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  return { name: parts[0] || 'bugun', args: parts.slice(1), q };
}
export const go = to => goTo(to);

function applyTheme() {
  const t = resolveTheme(S.local);
  document.documentElement.dataset.theme = t.id;
  document.documentElement.classList.toggle('reduce-motion', !!S.local.reduceMotion);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = t.color;
  setAmbient(t, S.local.ambient !== false);
  if (isNativeApp) nativeBars(t.color, !t.dark);
}
export { applyTheme };

// Ocak: her sayfada üst köşede yanan küçük ateş. Varsayılan olarak hep aynı boyda yanar;
// Ayarlar'da "haftalık odakla büyüsün" açıksa bu haftanın odak oranına göre büyür.
function hearthLevel() {
  if (!S.local.fireGrow || !S.isUnlocked()) return 0.62;
  return Math.min(1, D.weekMinutes() / D.profile().weeklyTarget);
}
function updateHearth() {
  const i = hearthLevel();
  for (const f of [hearthFire, sideFire]) {
    if (!f) continue;
    f.style.setProperty('--i', i.toFixed(3));
    f.classList.toggle('kor', i < 0.02);
  }
}

function buildShell() {
  clear(root); root.className = 'shell';
  hearthFire = fire(0.62, 'xs');
  sideFire = fire(0.62, 'sm');
  leftSlot = h('div', { class: 'top-left' });
  brandText = h('span', { class: 'brand-text' }, 'Çıra');
  titleEl = h('h1', { class: 'top-title' });
  rightSlot = h('div', { class: 'top-right' });
  // Ateş düğümü hiç yerinden oynamaz; böylece sayfa değişse de animasyonu kesilmez
  headEl = h('header', { class: 'top' }, leftSlot, h('a', { href: '#/gidisat', class: 'hearth', 'aria-label': 'Gidişat' }, hearthFire), brandText, titleEl, rightSlot);
  viewEl = h('main', { class: 'view', id: 'view', tabIndex: -1 });
  navEl = h('nav', { class: 'tabbar', 'aria-label': 'Ana gezinme' },
    h('div', { class: 'side-brand' }, sideFire, h('span', null, 'Çıra')),
    TABS.map(([id, label, ic]) => h('a', { href: '#/' + id, class: 'tab', dataset: { tab: id }, onclick: e => { e.preventDefault(); goTo('#/' + id, true); } }, icon(ic), h('span', null, label))));
  const side = h('div', { class: 'side-extra' },
    h('a', { href: '#/zor', class: 'side-link calm-link' }, icon('buoy'), 'Zor an'),
    h('a', { href: '#/pusula', class: 'side-link' }, icon('compass'), 'Pusula'),
    h('a', { href: '#/gidisat', class: 'side-link' }, icon('chart'), 'Gidişat'),
    h('a', { href: '#/esitle', class: 'side-link' }, icon('link'), 'Eşitle ve paylaş'),
    h('a', { href: '#/ayarlar', class: 'side-link' }, icon('gear'), 'Ayarlar'));
  navEl.append(side);
  root.append(headEl, viewEl, navEl);
}

function header(route, params, title) {
  clear(leftSlot);
  if (route.back) leftSlot.append(h('a', { href: route.back, class: 'icon-btn back', 'aria-label': 'Geri', onclick: e => { e.preventDefault(); goBack(route.back); } }, icon('left')));
  headEl.classList.toggle('sub', !!route.back);
  titleEl.textContent = title || '';
  const live = Sync.getStatus().phase === 'connected' ? h('a', { href: '#/esitle', class: 'live-dot', title: 'Canlı eşitleme açık' }, h('i'), 'Canlı') : null;
  clear(rightSlot).append(...[live,
    route.calm ? null : h('a', { href: '#/zor', class: 'hard-btn', 'aria-label': 'Zor an' }, icon('buoy'), h('span', null, 'Zor an')),
    h('button', { class: 'icon-btn', 'aria-label': 'Menü', onclick: openMenu }, icon('dots'))].filter(Boolean));
}

function openMenu() {
  import('./ui.js').then(({ sheet }) => {
    const item = (href, ic, label, sub) => h('a', { href, class: 'menu-item', onclick: () => closeAllSheets() }, icon(ic), h('div', null, h('b', null, label), sub ? h('small', null, sub) : null));
    sheet({
      title: 'Menü',
      body: h('div', { class: 'menu' },
        item('#/gun', 'calendar', 'Gün planı', 'Günü saat saat planla'),
        item('#/pusula', 'compass', 'Pusula', 'Nedenin, kendine mektubun, kuralların'),
        item('#/gidisat', 'chart', 'Gidişat', 'Haftalar, sorular, kişisel örüntüler'),
        item('#/haftalik', 'calendar', 'Haftalık bakış', '10 dakikalık değerlendirme'),
        item('#/tekrar', 'repeat', 'Tekrar ve hatalar', 'Aralıklı tekrar listesi'),
        item('#/esitle', 'link', 'Eşitle ve paylaş', 'Mac ile canlı eşitleme, yedek, paket'),
        item('#/ozet', 'spark', 'Özet ve yapay zekâ', 'Durumunu özetle, bir yapay zekâya plan hazırlat'),
        item('#/ayarlar', 'gear', 'Ayarlar', 'Kilit, tema, ilaç takibi'),
      ),
    });
  });
}

export async function render() {
  if (!S.isUnlocked()) return;
  const { name, args, q } = parseHash();
  const route = ROUTES[name] || ROUTES.bugun;
  if (cleanup) { try { cleanup(); } catch { /* */ } cleanup = null; }
  current = { name, args, q };
  pendingRefresh = false;
  const ctx = { args, q, setTitle: t => { titleEl.textContent = t; }, onLeave: fn => { const prev = cleanup; cleanup = prev ? () => { try { prev(); } finally { fn(); } } : fn; } };
  header(route, args, route.title);
  for (const a of navEl.querySelectorAll('.tab')) a.classList.toggle('on', a.dataset.tab === route.tab);
  document.body.classList.toggle('calm', !!route.calm);
  let node;
  try { node = await route.render(ctx); }
  catch (e) { console.error(e); node = h('div', { class: 'card' }, h('h3', null, 'Bir şeyler ters gitti'), h('p', { class: 'muted' }, String(e && e.message || e))); }
  clear(viewEl);
  node.classList && node.classList.add('page');
  viewEl.append(node);
  updateHearth();
}

// Uzaktan gelen değişikliklerde ekranı tazele (yazarken bölme)
function softRefresh() {
  const a = document.activeElement;
  const typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable) && viewEl.contains(a);
  if (typing || document.querySelector('.sheet-back')) { pendingRefresh = true; return; }
  const y = viewEl.scrollTop, wy = scrollY;
  render().then(() => { viewEl.scrollTop = y; scrollTo(0, wy); });
}
document.addEventListener('focusout', () => setTimeout(() => { if (pendingRefresh && !document.querySelector('.sheet-back')) softRefresh(); }, 50));
export const refresh = softRefresh;

// ---------- kilit ----------
let hiddenAt = 0;
async function onHidden() {
  hiddenAt = Date.now();
  try { await S.flush(); } catch { /* sonra yazılır */ }
}
async function onVisible() {
  if (S.local && S.local.lock && S.isUnlocked() && hiddenAt && Date.now() - hiddenAt > (S.local.autoLockMin || 5) * 60000) {
    Sync.end('Uygulama kilitlendi.');
    await S.lockNow();
    closeAllSheets();
    showLock();
  }
}
document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? onHidden() : onVisible()));

// Android uygulaması: arka plana geçme/dönme ve donanım geri tuşu
if (isNativeApp) {
  window.__ciraPause = onHidden;
  window.__ciraResume = onVisible;
  // true: geri tuşu uygulama içinde karşılandı; false: uygulamadan çık
  window.__ciraBack = () => {
    if (document.querySelector('.sheet-back')) { closeAllSheets(); return true; }
    if (!headEl || !S.isUnlocked()) return false;
    const { name } = parseHash();
    const route = ROUTES[name] || ROUTES.bugun;
    if (route.back) { goBack(route.back); return true; }
    if (name !== 'bugun') { goTo('#/bugun', true); return true; }
    return false;
  };
}
export async function lockApp() { Sync.end('Uygulama kilitlendi.'); await S.lockNow(); closeAllSheets(); showLock(); }

function showLock() {
  clear(root); root.className = '';
  root.append(renderLock(async () => { buildShell(); await render(); }));
}

// ---------- açılış ----------
async function boot() {
  let st;
  try { st = await S.init(); }
  catch (e) {
    clear(root); root.append(h('div', { class: 'boot-err' }, h('h2', null, 'Depolama açılamadı'), h('p', null, 'Tarayıcın bu sayfanın veri saklamasına izin vermiyor olabilir (gizli sekme?).'), h('p', { class: 'muted' }, String(e))));
    return;
  }
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  if (st === 'locked') { showLock(); }
  else if (!S.local.onboarded) { clear(root); root.className = ''; root.append(renderOnboarding(async () => { buildShell(); await render(); })); }
  else { buildShell(); await render(); }

  addEventListener('hashchange', onHashChange);
  S.on(ev => { if (ev.origin !== 'local') softRefresh(); });
  document.addEventListener('cira-installable', () => { if (/^(bugun|ayarlar)$/.test(parseHash().name)) softRefresh(); });
  Sync.onStatus(st2 => {
    if (!headEl || !S.isUnlocked()) return;
    if (st2.phase === 'connected' || st2.phase === 'idle') { const r = ROUTES[parseHash().name] || ROUTES.bugun; header(r, [], r.title === null ? titleEl.textContent : r.title); }
  });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  registerSW();
}

function registerSW() {
  // Android uygulamasında dosyalar zaten uygulamanın içinde; service worker gerekmez
  if (!('serviceWorker' in navigator) || location.protocol === 'file:' || isNativeApp) return;
  // Geliştirirken (localhost) önbellek kafa karıştırmasın: ?sw=1 ile açıkça istenmedikçe kaydetme
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]sw=1/.test(location.search)) {
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
    return;
  }
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = w => {
      const bar = h('div', { class: 'update-bar' }, 'Yeni sürüm hazır.', h('button', { class: 'btn small primary', onclick: () => { w.postMessage('skipWaiting'); } }, 'Yenile'));
      document.body.append(bar);
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', async () => { if (reloaded) return; reloaded = true; await S.flush(); location.reload(); });
}

register({ render: () => render(), refresh: () => softRefresh(), lock: () => lockApp(), theme: () => applyTheme(), go: (to, replace) => goTo(to, replace), back: fb => goBack(fb), replaceHash, hearth: () => updateHearth() });
addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) toast('Hata: ' + e.message, 'bad'); });
boot();
