// Çıra — veri deposu
// Her kayıt: { id, ...alanlar, _u: HLC damgası, _del?: 1 }
// Birleştirme: kayıt başına "son yazan kazanır" (HLC ile), silme = mezar taşı.
// Bu sayede cihazlar arası eşitleme sırası önemsiz ve tekrar uygulanabilir (idempotent).
import * as C from './crypto.js';
import { uid } from './util.js';

export const COLLS = ['areas', 'topics', 'tasks', 'goals', 'sessions', 'qlogs', 'mistakes', 'notes', 'checkins', 'singles', 'exams', 'blocks'];
const DB = 'cira', OS = 'kv';
const STATE_AAD = C.te.encode('cira-kasa-v1');
const LOCK_AAD = C.te.encode('cira-kilit-dogrulama-v1');
const ID_RE = /^[A-Za-z0-9_:.-]{1,64}$/;
const STAMP_RE = /^[0-9a-z]{9}:[0-9a-z]{4}:[A-Za-z0-9_-]{1,32}$/;
const PEER_RE = /^[A-Za-z0-9_-]{1,32}$/;
const MAX_REC = 256 * 1024;

let db = null;
export let local = null;     // yalnızca bu cihaza ait ayarlar (eşitlenmez)
let state = null;            // { coll: { areas: {id: rec}, ... } }
let key = null;              // kasa kilidi açıkken bellekteki AES anahtarı
const listeners = new Set();
let saveTimer = null;

// ---------- IndexedDB ----------
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    // Başka bir sekme veritabanını yükseltmek/silmek isterse bağlantıyı bırak (aksi halde o sekme takılır)
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { flush().finally(() => d.close()); }; res(d); };
    r.onblocked = () => console.warn('Çıra: veritabanı başka bir sekmede açık; o sekme kapanınca devam edecek.');
    r.onerror = () => rej(r.error);
  });
}
function idb(mode, fn) {
  return new Promise((res, rej) => {
    const tx = db.transaction(OS, mode);
    const req = fn(tx.objectStore(OS));
    tx.oncomplete = () => res(req && req.result);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
const idbGet = k => idb('readonly', st => st.get(k));
const idbPut = (k, v) => idb('readwrite', st => st.put(v, k));
const idbDel = k => idb('readwrite', st => st.delete(k));

// ---------- yerel ayarlar ----------
function guessDevice() {
  const ua = navigator.userAgent || '';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return 'Android telefon';
  if (/Macintosh/.test(ua)) return navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac';
  if (/Windows/.test(ua)) return 'Windows PC';
  return 'Cihaz';
}
function defaultLocal() {
  return {
    deviceId: uid(8), deviceName: guessDevice(), hlc: { t: 0, c: 0 },
    onboarded: false, theme: 'ocak', themeAuto: false, ambient: true, fireGrow: false, reduceMotion: false, sound: true,
    syncEnabled: false, peers: {}, lock: null, autoLockMin: 5,
    lastBackup: 0, focus: null, focusPrefs: { mode: 'p25', noise: 'yok', vol: 0.35 },
  };
}
export async function saveLocal() { await idbPut('local', local); }
export function setLocal(patch) { Object.assign(local, patch); saveLocal(); }

// ---------- HLC (hibrit mantıksal saat) ----------
// Damga biçimi: zaman(base36, 9) : sayaç(base36, 4) : cihaz  → metin olarak karşılaştırılabilir
function fmtH(t, c) { return t.toString(36).padStart(9, '0') + ':' + c.toString(36).padStart(4, '0') + ':' + local.deviceId; }
export function tick() {
  const now = Date.now(), H = local.hlc;
  if (now > H.t) { H.t = now; H.c = 0; } else { H.c++; }
  return fmtH(H.t, H.c);
}
function recv(stamp) {
  const [ts, cs] = String(stamp).split(':');
  const t = parseInt(ts, 36), c = parseInt(cs, 36);
  if (!Number.isFinite(t) || !Number.isFinite(c)) return;
  if (t > Date.now() + 864e5) return; // bir günden fazla ileri saatleri saate yansıtma
  const H = local.hlc;
  if (t > H.t) { H.t = t; H.c = c + 1; } else if (t === H.t) { H.c = Math.max(H.c, c) + 1; }
}

// ---------- yaşam döngüsü ----------
function emptyState() { const coll = {}; for (const c of COLLS) coll[c] = Object.create(null); return { coll }; }

function normalize(raw) {
  const st = emptyState();
  if (raw && raw.coll) for (const c of COLLS) {
    const src = raw.coll[c];
    if (!src || typeof src !== 'object') continue;
    for (const id of Object.keys(src)) {
      const r = src[id];
      if (r && typeof r === 'object' && r.id === id && ID_RE.test(id) && typeof r._u === 'string') st.coll[c][id] = r;
    }
  }
  return st;
}

export async function init() {
  db = await openDB();
  const saved = await idbGet('local');
  local = Object.assign(defaultLocal(), saved || {});
  if (!local.since) local.since = Date.now(); // ilk kullanım zamanı (yedek hatırlatması için)
  if (!saved) await saveLocal();
  if (local.lock) return 'locked';
  const raw = await idbGet('state');
  if (raw && raw.enc) { // kilit kaydı kaybolmuş ama veri şifreli: güvenli tarafta kal
    local.lock = local.lock || raw.lockMeta || null;
    return 'locked';
  }
  state = normalize(raw);
  return 'ready';
}

export const isUnlocked = () => !!state;

export async function unlock(pass) {
  const L = local.lock;
  if (!L) return false;
  const k = await C.passKey(pass, C.unb64u(L.salt), L.iter);
  // Parolayı veriden bağımsız doğrula: yanlış parola asla kabul edilip veriyi o parolayla yeniden şifrelemesin
  if (L.v) { try { await C.unseal(k, C.unb64u(L.v.iv), C.unb64u(L.v.ct), LOCK_AAD); } catch { return false; } }
  const raw = await idbGet('state');
  if (!raw || !raw.enc) { key = k; state = normalize(raw); return true; }
  try {
    let bytes = await C.unseal(k, raw.iv, raw.ct, STATE_AAD);
    if (raw.z) bytes = await C.inflate(bytes, 512 * 1024 * 1024);
    state = normalize(JSON.parse(C.td.decode(bytes)));
    key = k;
    return true;
  } catch { return false; }
}

export async function lockNow() {
  if (!local.lock || !state) return;
  await flush();
  state = null; key = null;
}

export async function setPassword(pass) {
  const salt = C.rand(16);
  key = await C.passKey(pass, salt, C.PBKDF2_ITER);
  const v = await C.seal(key, C.te.encode('cira'), LOCK_AAD);
  local.lock = { salt: C.b64u(salt), iter: C.PBKDF2_ITER, at: Date.now(), v: { iv: C.b64u(v.iv), ct: C.b64u(v.ct) } };
  await saveLocal();
  await persist();
}
export async function removePassword() {
  key = null; local.lock = null;
  await saveLocal();
  await persist();
}

async function persist() {
  if (!state) return;
  const json = JSON.stringify(state);
  if (local.lock && key) {
    let bytes = C.te.encode(json);
    const z = await C.deflate(bytes);
    if (z) bytes = z;
    const { iv, ct } = await C.seal(key, bytes, STATE_AAD);
    await idbPut('state', { enc: 1, z: z ? 1 : 0, iv, ct, lockMeta: local.lock });
  } else {
    await idbPut('state', JSON.parse(json));
  }
  await saveLocal(); // HLC durumunu da sakla
}
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveTimer = null; persist(); }, 300); }
export async function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; await persist(); } }

export async function wipeAll() {
  state = emptyState(); key = null;
  await idbDel('state');
  const keepId = local.deviceId;
  local = Object.assign(defaultLocal(), { deviceId: keepId });
  await saveLocal();
}

// ---------- olaylar ----------
export function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(ev) { for (const f of listeners) { try { f(ev); } catch (e) { console.error(e); } } }

// ---------- okuma ----------
export function all(c) {
  const m = state.coll[c];
  const out = [];
  for (const id in m) if (!m[id]._del) out.push(m[id]);
  return out;
}
export function get(c, id) { const r = id != null ? state.coll[c][id] : null; return r && !r._del ? r : null; }
export function single(id) { return get('singles', id) || { id }; }
export function count() { let n = 0; for (const c of COLLS) n += all(c).length; return n; }

// ---------- yazma ----------
export function put(c, rec) {
  if (!COLLS.includes(c)) throw new Error('bilinmeyen koleksiyon ' + c);
  const r = { ...rec };
  if (!r.id) r.id = uid(10);
  r._u = tick();
  delete r._del;
  state.coll[c][r.id] = r;
  scheduleSave();
  emit({ origin: 'local', changes: [{ c, r }] });
  return r;
}
export function patch(c, id, fields) {
  const cur = get(c, id);
  if (!cur) return null;
  return put(c, { ...cur, ...fields });
}
export function del(c, id) {
  const cur = state.coll[c][id];
  if (!cur || cur._del) return;
  const r = { id, _del: 1, _u: tick() };
  state.coll[c][id] = r;
  scheduleSave();
  emit({ origin: 'local', changes: [{ c, r }] });
}
export function setSingle(id, fields) { return put('singles', { ...single(id), ...fields, id }); }

// Uzak (veya yedekten gelen) değişiklikleri uygula
export function merge(changes, origin = 'remote') {
  const applied = [];
  for (const ch of changes) {
    if (!ch || !COLLS.includes(ch.c)) continue;
    const r = ch.r;
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    if (typeof r.id !== 'string' || !ID_RE.test(r.id) || typeof r._u !== 'string' || r._u.length > 80) continue;
    // Geleceğe damgalanmış bir kayıt sonsuza dek "kazanmasın": 1 günden ileri damgaları reddet
    if (!STAMP_RE.test(r._u) || parseInt(r._u.slice(0, 9), 36) > Date.now() + 864e5) continue;
    let size = 0;
    try { size = JSON.stringify(r).length; } catch { continue; }
    if (size > MAX_REC) continue;
    const cur = state.coll[ch.c][r.id];
    if (!cur || r._u > cur._u) {
      state.coll[ch.c][r.id] = r._del ? { id: r.id, _del: 1, _u: r._u } : r;
      applied.push({ c: ch.c, r: state.coll[ch.c][r.id] });
    }
    recv(r._u);
  }
  if (applied.length) { scheduleSave(); emit({ origin, changes: applied }); }
  return applied.length;
}

// Tüm kayıtlar (mezar taşları dahil) — eşitleme ve yedek için
export function exportAll() {
  return { cira: 'yedek', v: 1, at: Date.now(), cihaz: local.deviceName, coll: state.coll };
}
export function flattenColl(coll) {
  const out = [];
  if (!coll || typeof coll !== 'object') return out;
  for (const c of COLLS) {
    const m = coll[c];
    if (!m || typeof m !== 'object') continue;
    for (const id of Object.keys(m)) out.push({ c, r: m[id] });
  }
  return out;
}

export function notePeer(peer) {
  if (!peer || typeof peer.id !== 'string' || !PEER_RE.test(peer.id)) return;
  const known = Object.entries(local.peers || {}).filter(([k, v]) => PEER_RE.test(k) && k !== peer.id && v && typeof v === 'object');
  known.sort((x, y) => (y[1].last || 0) - (x[1].last || 0));
  local.peers = Object.fromEntries(known.slice(0, 19));
  local.peers[peer.id] = { name: String(peer.name || 'Cihaz').slice(0, 40), last: Date.now() };
  saveLocal();
}

// Sekme/uygulama gizlenince bekleyen kaydı hemen yaz
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('pagehide', () => { flush(); });

// Ayarlarda parola değiştirmeden/kaldırmadan önce mevcut parolayı doğrula
export async function checkPassword(pass) {
  const L = local.lock;
  if (!L || !L.v) return false;
  try {
    const k = await C.passKey(pass, C.unb64u(L.salt), L.iter);
    await C.unseal(k, C.unb64u(L.v.iv), C.unb64u(L.v.ct), LOCK_AAD);
    return true;
  } catch { return false; }
}
