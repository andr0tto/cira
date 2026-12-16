// Çıra — temalar ve arka plan efektleri (yıldız, yağmur, kar, ateş böceği, kıvılcım)
// Efektler yalnızca CSS animasyonudur; içerik kartların arkasında, boşluklarda görünür.
import { h, clear } from './util.js';

export const THEMES = [
  { id: 'ocak', name: 'Ocak', desc: 'Koyu kömür rengi. Altta kor ışığı, arada kıvılcım.', dark: true, color: '#121110', fx: 'spark' },
  { id: 'kamp', name: 'Kamp gecesi', desc: 'Lacivert gökyüzü, yıldızlar.', dark: true, color: '#0b1020', fx: 'star' },
  { id: 'orman', name: 'Orman', desc: 'Yosun yeşili, ateş böcekleri.', dark: true, color: '#0d1411', fx: 'fly' },
  { id: 'yagmur', name: 'Yağmur', desc: 'Gri-mavi bir oda, camda yağmur.', dark: true, color: '#13171b', fx: 'rain' },
  { id: 'murekkep', name: 'Mürekkep', desc: 'Siyah-beyaz, efektsiz. Sadece iş.', dark: true, color: '#000000', fx: null },
  { id: 'kagit', name: 'Kâğıt', desc: 'Açık renk, noktalı defter sayfası.', dark: false, color: '#f7f6f2', fx: null },
  { id: 'kar', name: 'Kar', desc: 'Açık ve serin; yavaşça kar yağar.', dark: false, color: '#eef2f6', fx: 'snow' },
];
const LEGACY = { gece: 'ocak', gunduz: 'kagit' };
export const themeById = id => THEMES.find(t => t.id === (LEGACY[id] || id)) || THEMES[0];

// Ayarlardan etkin temayı bul. auto açıksa sistemin açık/koyu moduna göre son seçilen açık/koyu tema.
export function resolveTheme(local) {
  if (local.theme === 'sistem' || local.themeAuto) {
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    return dark ? themeById(local.themeDark || 'ocak') : themeById(local.themeLight || 'kagit');
  }
  return themeById(local.theme);
}

// ---------- arka plan efekti ----------
let layer = null, shown = '';
const rnd = (a, b) => a + Math.random() * (b - a);
const px = n => n.toFixed(1) + 'px';
const pc = n => n.toFixed(1) + '%';
const sec = n => n.toFixed(2) + 's';

function particles(fx) {
  const out = [];
  if (fx === 'spark') {
    for (let i = 0; i < 14; i++) out.push(h('i', { class: 'amb-spark', style: { '--x': pc(rnd(4, 96)), '--d': sec(rnd(7, 15)), '--delay': sec(-rnd(0, 15)), '--drift': px(rnd(-60, 60)), '--sz': px(rnd(1.6, 3.2)) } }));
  } else if (fx === 'star') {
    for (let i = 0; i < 60; i++) out.push(h('i', { class: 'amb-star', style: { '--x': pc(rnd(0, 100)), '--y': pc(Math.pow(Math.random(), 1.6) * 75), '--sz': px(rnd(1, 2.4)), '--d': sec(rnd(2.5, 7)), '--delay': sec(-rnd(0, 7)) } }));
    for (let i = 0; i < 6; i++) out.push(h('i', { class: 'amb-spark', style: { '--x': pc(rnd(20, 80)), '--d': sec(rnd(9, 16)), '--delay': sec(-rnd(0, 16)), '--drift': px(rnd(-40, 40)), '--sz': px(rnd(1.6, 2.6)) } }));
  } else if (fx === 'fly') {
    for (let i = 0; i < 18; i++) out.push(h('i', { class: 'amb-fly', style: { '--x': pc(rnd(3, 97)), '--y': pc(rnd(15, 95)), '--dx': px(rnd(-90, 90)), '--dy': px(rnd(-70, 70)), '--d': sec(rnd(9, 18)), '--b': sec(rnd(2.5, 5)), '--delay': sec(-rnd(0, 18)) } }));
  } else if (fx === 'rain') {
    for (let i = 0; i < 46; i++) out.push(h('i', { class: 'amb-drop', style: { '--x': pc(rnd(0, 100)), '--len': px(rnd(36, 90)), '--d': sec(rnd(0.9, 1.7)), '--delay': sec(-rnd(0, 2)), '--o': rnd(0.25, 0.7).toFixed(2) } }));
  } else if (fx === 'snow') {
    for (let i = 0; i < 44; i++) out.push(h('i', { class: 'amb-flake', style: { '--x': pc(rnd(0, 100)), '--sz': px(rnd(2, 5.5)), '--d': sec(rnd(11, 24)), '--delay': sec(-rnd(0, 24)), '--sway': px(rnd(-50, 50)), '--o': rnd(0.45, 0.95).toFixed(2) } }));
  }
  return out;
}

export function setAmbient(theme, on) {
  if (!layer) { layer = h('div', { id: 'ambient', 'aria-hidden': 'true' }); document.body.prepend(layer); }
  const key = theme.id + ':' + (on ? theme.fx || '' : '');
  if (key === shown) return;
  shown = key;
  clear(layer);
  layer.append(h('div', { class: 'amb-art' }));
  if (on && theme.fx) layer.append(...particles(theme.fx));
}
