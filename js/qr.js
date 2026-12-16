// Çıra — QR üretme (qrcode-generator, MIT) ve kamera ile okuma (jsQR, Apache-2.0)
// Her iki kütüphane de uygulamayla birlikte gelir; dışarıdan hiçbir şey yüklenmez.
import qrcode from '../vendor/qrcode.mjs';
import { s } from './util.js';

export function qrSvg(text, ecl = 'M') {
  const q = qrcode(0, ecl);
  q.addData(text, 'Byte');
  q.make();
  const n = q.getModuleCount(), m = 4, size = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return s('svg', { viewBox: `0 0 ${size} ${size}`, class: 'qr', 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': 'QR kod' },
    s('rect', { width: size, height: size, fill: '#fff' }),
    s('path', { d, fill: '#000' }));
}

let jsqrLoading = null;
function loadJsQR() {
  if (self.jsQR) return Promise.resolve(self.jsQR);
  if (!jsqrLoading) jsqrLoading = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = new URL('../vendor/jsQR.js', import.meta.url).href;
    sc.onload = () => res(self.jsQR);
    sc.onerror = () => { jsqrLoading = null; rej(new Error('QR okuyucu yüklenemedi')); };
    document.head.append(sc);
  });
  return jsqrLoading;
}

// video öğesine kamerayı bağlar; prefix ile başlayan bir kod bulunca onFound(metin) çağırır.
export async function startScanner(video, prefix, onFound) {
  const jsQR = await loadJsQR();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Bu cihazda kameraya erişilemiyor');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  video.srcObject = stream;
  video.setAttribute('playsinline', '');
  video.muted = true;
  await video.play().catch(() => {});
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let stopped = false, timer = 0;
  const loop = () => {
    if (stopped) return;
    if (video.readyState >= 2 && video.videoWidth) {
      const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      const w = Math.round(video.videoWidth * scale), hgt = Math.round(video.videoHeight * scale);
      canvas.width = w; canvas.height = hgt;
      ctx.drawImage(video, 0, 0, w, hgt);
      const img = ctx.getImageData(0, 0, w, hgt);
      const res = jsQR(img.data, w, hgt, { inversionAttempts: 'attemptBoth' });
      if (res && res.data && res.data.startsWith(prefix)) { stop(); onFound(res.data); return; }
    }
    timer = setTimeout(loop, 160);
  };
  const stop = () => {
    stopped = true; clearTimeout(timer);
    for (const t of stream.getTracks()) t.stop();
    video.srcObject = null;
  };
  loop();
  return stop;
}
