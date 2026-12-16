// Çıra — sunucusuz, uçtan uca şifreli canlı eşitleme (aynı yerel ağ)
//
// Nasıl çalışır:
// 1) A cihazı bir davet kodu üretir (QR). İçinde: WebRTC bağlantı bilgisi (yerel adresler,
//    tek kullanımlık ICE kimlikleri, DTLS sertifika parmak izi) + 32 baytlık rastgele gizli anahtar.
// 2) B cihazı daveti kamerayla okur, yanıt kodu üretir (QR). İçinde: B'nin bağlantı bilgisi + rastgele tuz.
// 3) A yanıtı okur. Cihazlar doğrudan (eşler arası) bağlanır. Hiçbir sunucu yok: STUN/TURN de
//    kullanılmaz, yani yalnızca aynı yerel ağdaki cihazlar bağlanabilir ve veri ağdan dışarı çıkmaz.
//
// Güvenlik katmanları:
// - WebRTC veri kanalı zaten DTLS ile şifrelidir. Parmak izleri QR ile (fiziksel olarak) taşındığı
//   için araya giren biri sahte sertifika koyamaz.
// - Ek olarak her mesaj, davetteki gizli anahtardan HKDF ile türetilen, yöne özel AES-256-GCM
//   anahtarlarıyla şifrelenir. Nonce = sıra sayacı; sıra dışı/tekrar eden paket bağlantıyı keser.
// - Davet 5 dakika geçerlidir ve tek kullanımlıktır. Paylaşım ayarı kapalıyken hiçbir şey çalışmaz.
// - İki ekranda aynı 4 sembol (doğrulama kodu) görünür; istersen gözle karşılaştırırsın.
import * as C from './crypto.js';
import * as S from './store.js';

export const PREFIX = 'CIRA1.';
const OFFER_TTL = 5 * 60 * 1000;
const AAD = C.te.encode('cira-canli-v1');
const CHUNK = 15000;
const SAS_SYMBOLS = ['🔥', '🌙', '⭐', '🍀', '🌊', '🍋', '🎈', '🐢', '🦊', '🐝', '🌵', '🍉', '⚓', '🎲', '🔔', '🧭', '🪁', '🍄', '🐳', '🦉', '🌻', '🍒', '🚲', '🎧', '🧩', '🪐', '🐙', '🌈', '🍩', '🦋', '🔑', '🏔️'];

let pc = null, dc = null, role = null, secret = null, myPack = null, offerAt = 0;
let keys = null, sendCtr = 0n, recvCtr = 0n, msgSeq = 1;
let sendQ = Promise.resolve(), recvQ = Promise.resolve();
let parts = new Map(), timers = [], unsubStore = null;
let status = { phase: 'idle' };
const subs = new Set();

function set(p) { status = { ...status, ...p }; for (const f of subs) f(status); }
export function onStatus(f) { subs.add(f); f(status); return () => subs.delete(f); }
export const getStatus = () => status;

function enabled() { return !!(S.local && S.local.syncEnabled); }
function myName() { return String(S.local.deviceName || 'Cihaz').slice(0, 40); }

// ---------- kod biçimi ----------
async function encodeCode(obj) {
  const raw = C.te.encode(JSON.stringify(obj));
  const z = await C.deflate(raw);
  return z && z.length < raw.length ? PREFIX + 'z' + C.b64u(z) : PREFIX + 'j' + C.b64u(raw);
}
async function decodeCode(code) {
  code = String(code || '').trim().replace(/\s+/g, '');
  if (!code.startsWith(PREFIX) || code.length > 4000) throw new Error('Bu bir Çıra bağlantı kodu değil');
  const kind = code[PREFIX.length], body = C.unb64u(code.slice(PREFIX.length + 1));
  const bytes = kind === 'z' ? await C.inflate(body, 64 * 1024) : kind === 'j' ? body : null;
  if (!bytes) throw new Error('Kod okunamadı');
  return JSON.parse(C.td.decode(bytes));
}

// ---------- SDP sıkıştırma (yalnızca gerekli alanlar, sıkı doğrulamayla) ----------
const SETUP = { actpass: 'x', active: 'a', passive: 'p' }, SETUP_R = { x: 'actpass', a: 'active', p: 'passive' };
function packSdp(sdp) {
  const g = re => (sdp.match(re) || [])[1];
  const u = g(/a=ice-ufrag:(\S+)/), p = g(/a=ice-pwd:(\S+)/), f = g(/a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/), st = g(/a=setup:(\w+)/);
  if (!u || !p || !f || !st || !SETUP[st]) throw new Error('Bağlantı bilgisi oluşturulamadı');
  const fb = new Uint8Array(f.split(':').map(x => parseInt(x, 16)));
  const c = [];
  for (const m of sdp.matchAll(/a=candidate:\S+ (\d+) (\w+) \d+ (\S+) (\d+) typ (\w+)/g)) {
    if (m[1] !== '1' || m[2].toLowerCase() !== 'udp' || m[5] !== 'host') continue;
    if (!c.some(x => x[0] === m[3] && x[1] === +m[4])) c.push([m[3], +m[4]]);
  }
  return { u, p, f: C.b64u(fb), s: SETUP[st], c: c.slice(0, 6) };
}
const ICE_RE = /^[A-Za-z0-9+/]{4,256}$/;
const ADDR_RE = /^(?:\d{1,3}(?:\.\d{1,3}){3}|[0-9a-fA-F:]{2,39}|[A-Za-z0-9-]{1,63}\.local)$/;
function checkPack(d) {
  if (!d || typeof d !== 'object') throw new Error('Kod bozuk');
  if (!ICE_RE.test(d.u) || !ICE_RE.test(d.p) || !SETUP_R[d.s]) throw new Error('Kod bozuk');
  if (C.unb64u(d.f).length !== 32) throw new Error('Kod bozuk');
  if (!Array.isArray(d.c) || d.c.length > 6) throw new Error('Kod bozuk');
  for (const x of d.c) if (!Array.isArray(x) || !ADDR_RE.test(String(x[0])) || !(Number.isInteger(x[1]) && x[1] > 0 && x[1] < 65536)) throw new Error('Kod bozuk');
}
function unpackSdp(d) {
  const fp = [...C.unb64u(d.f)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
  const L = ['v=0', `o=- ${Math.floor(Math.random() * 1e15)} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'];
  d.c.forEach(([addr, port], i) => L.push(`a=candidate:${i + 1} 1 udp ${2122260223 - i} ${addr} ${port} typ host generation 0`));
  L.push(`a=ice-ufrag:${d.u}`, `a=ice-pwd:${d.p}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${fp}`,
    `a=setup:${SETUP_R[d.s]}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144');
  return L.join('\r\n') + '\r\n';
}

// ---------- bağlantı kurulumu ----------
function newPeer() {
  const p = new RTCPeerConnection({ iceServers: [] }); // bilerek boş: dış sunucu yok, yalnızca yerel ağ
  const ch = p.createDataChannel('cira', { negotiated: true, id: 0, ordered: true });
  ch.binaryType = 'arraybuffer';
  p.onconnectionstatechange = () => {
    const st = p.connectionState;
    if ((st === 'failed' || st === 'closed') && p === pc && status.phase !== 'idle') end(status.phase === 'connected' ? 'Bağlantı koptu.' : 'Bağlantı kurulamadı. Aynı Wi-Fi ağında mısınız? Misafir ağları cihazları birbirinden yalıtabilir.', status.phase !== 'connected');
  };
  ch.onopen = () => { if (p === pc) opened(); };
  ch.onmessage = e => { const data = e.data; recvQ = recvQ.then(() => onFrame(data)).catch(err => fail('Gelen veri doğrulanamadı: ' + err.message)); };
  ch.onclose = () => { if (p === pc && status.phase === 'connected') end('Bağlantı kapandı.'); };
  return [p, ch];
}
function waitIce(p, ms = 3000) {
  return new Promise(res => {
    if (p.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, ms);
    p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}
function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

function reset() {
  clearTimers();
  if (unsubStore) { unsubStore(); unsubStore = null; }
  try { dc && dc.close(); } catch { /* */ }
  try { pc && pc.close(); } catch { /* */ }
  if (secret) secret.fill(0);
  pc = dc = role = secret = myPack = keys = null;
  sendCtr = 0n; recvCtr = 0n; msgSeq = 1; parts = new Map();
  sendQ = Promise.resolve(); recvQ = Promise.resolve();
}

async function deriveKeys(fOffer, fAnswer, r) {
  const salt = await C.sha256(C.concat(C.unb64u(fOffer), C.unb64u(fAnswer), r));
  const kOA = await C.hkdfKey(secret, salt, 'cira/canli/v1/o>a');
  const kAO = await C.hkdfKey(secret, salt, 'cira/canli/v1/a>o');
  const sasBits = await C.hkdfBits(secret, salt, 'cira/canli/v1/sas', 32);
  keys = role === 'o' ? { tx: kOA, rx: kAO } : { tx: kAO, rx: kOA };
  const sas = [0, 1, 2, 3].map(i => SAS_SYMBOLS[sasBits[i] % SAS_SYMBOLS.length]);
  set({ sas });
}

export async function host() {
  if (!enabled()) throw new Error('Önce paylaşımı aç');
  if (!window.RTCPeerConnection) throw new Error('Bu tarayıcı eşler arası bağlantıyı desteklemiyor');
  reset();
  role = 'o';
  secret = C.rand(32);
  [pc, dc] = newPeer();
  set({ phase: 'preparing', message: '', code: null, sas: null, peerName: null });
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  myPack = packSdp(pc.localDescription.sdp);
  offerAt = Date.now();
  const code = await encodeCode({ k: 'o', v: 1, d: myPack, s: C.b64u(secret), n: myName() });
  set({ phase: 'offering', code, expires: offerAt + OFFER_TTL, noCandidates: myPack.c.length === 0 });
  later(() => { if (status.phase === 'offering') end('Davetin süresi doldu. Yeniden başlatabilirsin.', true); }, OFFER_TTL);
  return code;
}

export async function join(code) {
  if (!enabled()) throw new Error('Önce paylaşımı aç');
  const o = await decodeCode(code);
  if (o.k !== 'o' || o.v !== 1) throw new Error('Bu bir davet kodu değil (yanıt kodunu davet eden cihaza okut).');
  checkPack(o.d);
  const sec = C.unb64u(o.s);
  if (sec.length !== 32) throw new Error('Kod bozuk');
  reset();
  role = 'a';
  secret = sec;
  [pc, dc] = newPeer();
  set({ phase: 'preparing', message: '', code: null, sas: null, peerName: String(o.n || '').slice(0, 40) });
  await pc.setRemoteDescription({ type: 'offer', sdp: unpackSdp(o.d) });
  await pc.setLocalDescription(await pc.createAnswer());
  await waitIce(pc);
  myPack = packSdp(pc.localDescription.sdp);
  const r = C.rand(16);
  await deriveKeys(o.d.f, myPack.f, r);
  const ans = await encodeCode({ k: 'a', v: 1, d: myPack, r: C.b64u(r), n: myName() });
  set({ phase: 'answering', code: ans });
  later(() => { if (status.phase === 'answering') end('Karşı cihaz yanıtı okutmadı. Yeniden deneyebilirsin.', true); }, OFFER_TTL);
  return ans;
}

export async function complete(code) {
  if (role !== 'o' || status.phase !== 'offering') throw new Error('Önce bu cihazda bir davet başlat');
  if (Date.now() - offerAt > OFFER_TTL) throw new Error('Davetin süresi doldu');
  const a = await decodeCode(code);
  if (a.k !== 'a' || a.v !== 1) throw new Error('Bu bir yanıt kodu değil');
  checkPack(a.d);
  const r = C.unb64u(a.r);
  if (r.length !== 16) throw new Error('Kod bozuk');
  await deriveKeys(myPack.f, a.d.f, r);
  set({ phase: 'connecting', code: null, peerName: String(a.n || '').slice(0, 40) });
  await pc.setRemoteDescription({ type: 'answer', sdp: unpackSdp(a.d) });
  later(() => { if (status.phase === 'connecting') end('Bağlantı kurulamadı. İki cihaz da aynı Wi-Fi ağında olmalı.', true); }, 30000);
}

function fail(msg) { end(msg, true); }
export function end(message = '', isError = false, sayBye = true) {
  if (sayBye && status.phase === 'connected' && dc && dc.readyState === 'open' && keys) { try { sendObj({ t: 'bye' }); } catch { /* */ } }
  const p = pc;
  setTimeout(() => { if (p === pc || !pc) reset(); }, 150);
  set({ phase: 'idle', code: null, message, error: isError, sas: status.sas });
}

// ---------- çerçeveleme + şifreleme ----------
function nonce(ctr) { const n = new Uint8Array(12); new DataView(n.buffer).setBigUint64(4, ctr); return n; }

function sendObj(obj) {
  const myDc = dc, myKeys = keys;
  sendQ = sendQ.then(async () => {
    if (!myDc || myDc.readyState !== 'open') return;
    let bytes = C.te.encode(JSON.stringify(obj));
    const z = await C.deflate(bytes);
    const flag = z ? 1 : 0;
    if (z) bytes = z;
    const id = msgSeq++ >>> 0;
    const total = Math.max(1, Math.ceil(bytes.length / CHUNK));
    if (total > 65535) throw new Error('Veri çok büyük');
    for (let i = 0; i < total; i++) {
      const chunk = bytes.subarray(i * CHUNK, (i + 1) * CHUNK);
      const pt = new Uint8Array(9 + chunk.length);
      const dv = new DataView(pt.buffer);
      dv.setUint8(0, flag); dv.setUint32(1, id); dv.setUint16(5, i); dv.setUint16(7, total);
      pt.set(chunk, 9);
      sendCtr += 1n;
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce(sendCtr), additionalData: AAD }, myKeys.tx, pt));
      const frame = new Uint8Array(8 + ct.length);
      new DataView(frame.buffer).setBigUint64(0, sendCtr);
      frame.set(ct, 8);
      while (myDc.readyState === 'open' && myDc.bufferedAmount > 2e6) await new Promise(r => setTimeout(r, 25));
      if (myDc.readyState !== 'open') return;
      myDc.send(frame);
    }
  }).catch(err => fail('Gönderilemedi: ' + err.message));
  return sendQ;
}

async function onFrame(data) {
  if (!keys) return;
  const u8 = new Uint8Array(data);
  if (u8.length < 8 + 16 + 9) throw new Error('kısa paket');
  const ctr = new DataView(u8.buffer, u8.byteOffset, 8).getBigUint64(0);
  if (ctr !== recvCtr + 1n) throw new Error('sıra dışı paket');
  recvCtr = ctr;
  let pt;
  try { pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce(ctr), additionalData: AAD }, keys.rx, u8.subarray(8))); }
  catch { throw new Error('şifre doğrulanamadı'); }
  const dv = new DataView(pt.buffer);
  const flag = pt[0], id = dv.getUint32(1), idx = dv.getUint16(5), total = dv.getUint16(7);
  let e = parts.get(id);
  if (!e) {
    if (parts.size > 16 || total === 0) throw new Error('çok fazla parça');
    e = { total, got: 0, size: 0, chunks: new Array(total) };
    parts.set(id, e);
  }
  if (idx >= e.total || e.chunks[idx]) throw new Error('geçersiz parça');
  e.chunks[idx] = pt.slice(9); e.got++; e.size += pt.length;
  if (e.size > 64 * 1024 * 1024) throw new Error('veri çok büyük');
  if (e.got < e.total) return;
  parts.delete(id);
  let bytes = C.concat(...e.chunks);
  if (flag) bytes = await C.inflate(bytes, 256 * 1024 * 1024);
  await onMessage(JSON.parse(C.td.decode(bytes)));
}

// ---------- protokol ----------
function opened() {
  clearTimers();
  set({ phase: 'connected', message: '', since: Date.now() });
  sendObj({ t: 'hello', app: 'cira', v: 1, id: S.local.deviceId, name: myName() });
  // Bundan sonraki her yerel değişiklik anında karşıya gider
  unsubStore = S.on(ev => {
    if (ev.origin !== 'local' || status.phase !== 'connected' || !S.local.syncEnabled) return;
    sendObj({ t: 'chg', recs: ev.changes });
  });
}

async function onMessage(m) {
  if (!m || typeof m !== 'object' || status.phase !== 'connected') return;
  if (m.t === 'hello') {
    if (m.app !== 'cira' || m.v !== 1) return fail('Uyumsuz uygulama sürümü');
    const peer = { id: String(m.id || '').slice(0, 32), name: String(m.name || 'Cihaz').slice(0, 40) };
    S.notePeer(peer);
    set({ peerName: peer.name, peerId: peer.id });
    sendObj({ t: 'full', coll: S.exportAll().coll });
  } else if (m.t === 'full') {
    const n = S.merge(S.flattenColl(m.coll), 'remote');
    set({ lastSync: Date.now(), received: n, synced: true });
    if (status.peerId) S.notePeer({ id: status.peerId, name: status.peerName });
  } else if (m.t === 'chg') {
    if (!Array.isArray(m.recs)) return;
    const n = S.merge(m.recs, 'remote');
    if (n) set({ lastSync: Date.now(), received: (status.received || 0) + n });
  } else if (m.t === 'bye') {
    end('Karşı cihaz bağlantıyı kapattı.', false, false);
  }
}

// Paylaşım kapatılırsa bağlantıyı hemen kes
export function disableAll() { if (status.phase !== 'idle') end('Paylaşım kapatıldı.'); }
