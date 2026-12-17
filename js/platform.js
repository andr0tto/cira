// Çıra — platform köprüsü: Android uygulaması (APK) ve "ana ekrana ekle" kurulumu.
// Tarayıcıda window.CiraNative yoktur; o zaman her şey normal web yoluyla çalışır.
// APK içinde Java tarafı (android/src/…/MainActivity.java) bu nesneyi sağlar.

const N = typeof window !== 'undefined' && window.CiraNative ? window.CiraNative : null;
export const isNativeApp = !!N;

// ---------- Android köprüsü ----------
const pending = new Map();
let seq = 0;
if (N) window.__ciraNativeDone = (id, result) => { const r = pending.get(id); if (r) { pending.delete(id); r(String(result)); } };

// Dosya kaydet: Android "Farklı kaydet" ekranı açılır. Sonuç: 'downloaded' | 'aborted' | 'error'
export function nativeSave(filename, mime, text) {
  return new Promise(res => {
    const id = 'r' + (++seq);
    pending.set(id, res);
    try { N.saveFile(id, String(filename), String(mime), String(text)); }
    catch { pending.delete(id); res('error'); }
  });
}
export const nativeShareText = text => { try { N.shareText(String(text)); return true; } catch { return false; } };
export const nativeCopy = text => { try { return !!N.copyText(String(text)); } catch { return false; } };
export const nativeBars = (color, light) => { try { N.setBars(String(color), !!light); } catch { /* eski sürüm */ } };
export const nativeKeepAwake = on => { try { N.keepScreenOn(!!on); } catch { /* eski sürüm */ } };
export const nativeVersion = () => { try { return String(N.version()); } catch { return ''; } };

// ---------- ana ekrana ekleme ----------
let deferred = null;
if (typeof window !== 'undefined' && !N) {
  // Chrome/Edge: kendi "Yükle" düğmemizi gösterebilmek için olayı sakla
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; document.dispatchEvent(new Event('cira-installable')); });
  addEventListener('appinstalled', () => { deferred = null; });
}
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => isNativeApp || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
export const canPromptInstall = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  try { await e.prompt(); const r = await e.userChoice; return r && r.outcome === 'accepted'; } catch { return false; }
}
