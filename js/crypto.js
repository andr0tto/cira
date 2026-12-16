// Çıra — şifreleme yardımcıları (yalnızca tarayıcının yerleşik WebCrypto'su)
// - Parola → anahtar: PBKDF2-SHA256, 600.000 tur (OWASP 2023 önerisi), 16 bayt rastgele tuz
// - Şifreleme: AES-256-GCM, her mesajda yeni 96-bit IV (veya sayaçtan türetilmiş, tekrar etmeyen nonce)
// - Canlı bağlantı anahtarları: HKDF-SHA256

export const te = new TextEncoder();
export const td = new TextDecoder();
export const rand = n => crypto.getRandomValues(new Uint8Array(n));
export const PBKDF2_ITER = 600000;

export function b64u(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64u(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('Geçersiz kodlama');
  let t = str.replace(/-/g, '+').replace(/_/g, '/');
  while (t.length % 4) t += '=';
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function concat(...arrs) {
  const len = arrs.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}

export async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

export async function passKey(pass, salt, iter = PBKDF2_ITER) {
  const base = await crypto.subtle.importKey('raw', te.encode(String(pass).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function hkdfKey(ikm, salt, info) {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function hkdfBits(ikm, salt, info, bits = 256) {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode(info) }, base, bits));
}

export async function seal(key, bytes, aad) {
  const iv = rand(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, bytes));
  return { iv, ct };
}
export async function unseal(key, iv, ct, aad) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, ct));
}

// ---- sıkıştırma (destek yoksa null döner; çağıran düz veriyle devam eder) ----
export const canZip = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function deflate(bytes) {
  if (!canZip) return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch { return null; }
}
// Sıkıştırma bombasına karşı üst sınırlı açma
export async function inflate(bytes, max = 64 * 1024 * 1024) {
  if (!canZip) throw new Error('Bu tarayıcı sıkıştırılmış veriyi açamıyor');
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { reader.cancel(); throw new Error('Veri beklenenden büyük'); }
    chunks.push(value);
  }
  return concat(...chunks);
}

// ---- parola ile mühürlenmiş dosya / metin ----
const FILE_AAD = te.encode('cira-sifreli-v1');

export async function sealWithPass(obj, pass) {
  if (!pass || String(pass).length < 8) throw new Error('Parola en az 8 karakter olmalı');
  const salt = rand(16);
  const key = await passKey(pass, salt, PBKDF2_ITER);
  let bytes = te.encode(JSON.stringify(obj));
  const z = await deflate(bytes);
  if (z) bytes = z;
  const { iv, ct } = await seal(key, bytes, FILE_AAD);
  return JSON.stringify({ cira: 'sifreli', v: 1, kdf: 'PBKDF2-SHA256', iter: PBKDF2_ITER, salt: b64u(salt), iv: b64u(iv), z: z ? 1 : 0, ct: b64u(ct) });
}

export function isSealed(obj) {
  return obj && obj.cira === 'sifreli' && obj.v === 1 && typeof obj.ct === 'string';
}

export async function openWithPass(obj, pass) {
  if (!isSealed(obj)) throw new Error('Şifreli Çıra dosyası değil');
  const iter = Number(obj.iter);
  // Saldırgan bir dosyanın cihazı kilitlemesini önlemek için tur sayısını sınırla
  if (!Number.isInteger(iter) || iter < 100000 || iter > 5000000) throw new Error('Dosya parametreleri geçersiz');
  const salt = unb64u(obj.salt), iv = unb64u(obj.iv);
  if (salt.length !== 16 || iv.length !== 12) throw new Error('Dosya parametreleri geçersiz');
  const key = await passKey(pass, salt, iter);
  let bytes;
  try { bytes = await unseal(key, iv, unb64u(obj.ct), FILE_AAD); }
  catch { throw new Error('Parola yanlış ya da dosya bozulmuş'); }
  if (obj.z) bytes = await inflate(bytes);
  return JSON.parse(td.decode(bytes));
}

// Parola gücü için kaba ama dürüst tahmin (bit cinsinden)
export function passStrength(p) {
  p = String(p || '');
  if (!p) return { bits: 0, label: '' };
  let pool = 0;
  if (/[a-zçğıöşü]/.test(p)) pool += 32;
  if (/[A-ZÇĞİÖŞÜ]/.test(p)) pool += 32;
  if (/\d/.test(p)) pool += 10;
  if (/[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(p)) pool += 20;
  const uniq = new Set(p).size;
  const bits = Math.round(Math.log2(Math.max(pool, 2)) * Math.min(p.length, uniq * 1.5));
  const label = bits < 40 ? 'Zayıf' : bits < 60 ? 'Orta' : bits < 80 ? 'İyi' : 'Güçlü';
  return { bits, label };
}
