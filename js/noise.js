// Çıra — arka plan sesleri. Hepsi cihazda üretilir; dosya ya da internet gerekmez.
//
// Döngü: tampon, sonuna eklenen fazladan bölümle başı arasında eşit güçlü çapraz geçişle birleştirilir.
// Böylece döngü noktasında ne sessizlik ne de tık olur (eski sürüm döngüde sesi sıfıra indiriyordu).
// Şömine: sürekli bir uğultunun üstüne, gerçek zamanlı ve rastgele zamanlanan çıtırtılar (tekrar etmez).
let ctx = null, cur = null, current = 'yok', nextPop = 0, pops = null;
const cache = new Map();

function ac() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Bir kanal için n örnek uzunluğunda bağımsız gürültü
function gen(kind, n) {
  const x = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0, hp = 0, prev = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'beyaz') x[i] = w * 0.35;
    else if (kind === 'pembe' || kind === 'yagmur') { // Paul Kellet'in pembe gürültü filtresi
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      let p = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      if (kind === 'yagmur') { hp = 0.94 * (hp + p - prev); prev = p; lp += 0.55 * (hp - lp); p = lp * 1.6; } // gümbürtüyü al, hışırtı kalsın
      x[i] = p;
    } else { // kahverengi ve şömine uğultusu: sızıntılı tümlev
      last = (last + 0.02 * w) / 1.02;
      x[i] = last * (kind === 'somine' ? 2.4 : 3.5);
    }
  }
  if (kind === 'yagmur') { // tek tük daha belirgin damlalar
    const sr = ctx.sampleRate, drops = Math.floor((n / sr) * 35);
    for (let d = 0; d < drops; d++) {
      const pos = Math.floor(Math.random() * n), len = Math.floor(sr * (0.002 + Math.random() * 0.005)), amp = 0.03 + Math.pow(Math.random(), 3) * 0.18;
      for (let j = 0; j < len && pos + j < n; j++) x[pos + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / (len / 4));
    }
  }
  return x;
}

function loopBuffer(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const sr = ctx.sampleRate, len = Math.floor(sr * 14), fade = Math.floor(sr * 2);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const x = gen(kind, len + fade), d = buf.getChannelData(ch);
    d.set(x.subarray(0, len));
    // d[0] = x[len] olur: döngü x[len-1]'den sonra kaldığı yerden devam eder
    for (let i = 0; i < fade; i++) { const k = (i / fade) * Math.PI / 2; d[i] = x[i] * Math.sin(k) + x[len + i] * Math.cos(k); }
  }
  cache.set(kind, buf);
  return buf;
}

// ---------- şömine çıtırtısı ----------
function makePops() {
  const sr = ctx.sampleRate, out = [];
  for (let n = 0; n < 18; n++) {
    const sharp = Math.random() < 0.7, len = Math.floor(sr * (sharp ? 0.003 + Math.random() * 0.012 : 0.015 + Math.random() * 0.03));
    const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (len * (sharp ? 0.14 : 0.3)));
      const w = Math.random() * 2 - 1;
      lp += 0.22 * (w - lp);
      d[i] = (sharp ? w * 0.9 : lp * 2.6) * env;
    }
    out.push(b);
  }
  return out;
}
function scheduleCrackles() {
  if (!cur || !cur.popGain) return;
  pops = pops || makePops();
  const t0 = ctx.currentTime, horizon = t0 + 1.6;
  if (nextPop < t0) nextPop = t0 + 0.05;
  while (nextPop < horizon) {
    const src = ctx.createBufferSource();
    src.buffer = pops[Math.floor(Math.random() * pops.length)];
    const g = ctx.createGain();
    g.gain.value = 0.12 + Math.pow(Math.random(), 2.2) * 0.9;
    let node = src.connect(g);
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.random() * 1.2 - 0.6; node = node.connect(p); }
    node.connect(cur.popGain);
    src.start(nextPop);
    // çoğunlukla seyrek, ara sıra kısa çıtırtı kümeleri
    nextPop += Math.random() < 0.22 ? 0.015 + Math.random() * 0.06 : -Math.log(1 - Math.random()) / 4;
  }
}

export function play(kind, vol = 0.35) {
  stop();
  if (!kind || kind === 'yok') return;
  ac();
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, t);
  master.gain.linearRampToValueAtTime(vol, t + 1.2);
  master.connect(ctx.destination);
  const src = ctx.createBufferSource();
  src.buffer = loopBuffer(kind);
  src.loop = true;
  const bed = ctx.createGain();
  bed.gain.value = kind === 'somine' ? 0.6 : 1;
  src.connect(bed).connect(master);
  src.start();
  cur = { kind, master, srcs: [src], timer: null, popGain: null };
  if (kind === 'somine') {
    cur.popGain = ctx.createGain();
    cur.popGain.gain.value = 0.5;
    cur.popGain.connect(master);
    nextPop = 0;
    scheduleCrackles();
    cur.timer = setInterval(scheduleCrackles, 400);
  }
  current = kind;
}

export function setVolume(v) {
  if (!cur || !ctx) return;
  const g = cur.master.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + 0.2);
}

export function stop() {
  if (cur) {
    const c = cur; cur = null;
    clearInterval(c.timer);
    const g = c.master.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.15); // tık olmasın diye kısa sönüm
    for (const s of c.srcs) { try { s.stop(t + 0.2); } catch { /* */ } }
    setTimeout(() => { try { c.master.disconnect(); } catch { /* */ } }, 400);
  }
  current = 'yok';
}
export const playing = () => current;

// Kısa, yumuşak bir çan sesi (zamanlayıcı bitince)
export function chime() {
  try {
    ac();
    const t = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.12);
      g.gain.linearRampToValueAtTime(0.18, t + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 1.6);
      o.connect(g).connect(ctx.destination);
      o.start(t + i * 0.12); o.stop(t + i * 0.12 + 1.7);
    });
  } catch { /* ses yok */ }
}
