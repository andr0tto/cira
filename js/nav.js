// Çıra — ekranlar ile kabuk arasındaki köprü (döngüsel içe aktarmayı önler)
export const VERSION = '1.1.0';
const handlers = { render: () => {}, refresh: () => {}, lock: () => {}, theme: () => {}, go: () => {}, back: () => {}, replaceHash: () => {}, hearth: () => {} };
export function register(h) { Object.assign(handlers, h); }
// go(to): yeni sayfa (geçmişe eklenir). go(to, { replace: true }): sekme değişimi gibi, geçmişe eklenmez.
export function go(to, opts = {}) { handlers.go(to, !!opts.replace); }
// Bir önceki sayfaya dön; uygulama içinde önceki sayfa yoksa fallback'e git (geçmişe eklemeden)
export const goBack = fallback => handlers.back(fallback);
// Adres çubuğunu ekranı yeniden çizmeden değiştir
export const replaceHash = to => handlers.replaceHash(to);
export const refresh = () => handlers.refresh();
export const rerender = () => handlers.render();
export const lockApp = () => handlers.lock();
export const applyTheme = () => handlers.theme();
export const updateHearth = () => handlers.hearth();
