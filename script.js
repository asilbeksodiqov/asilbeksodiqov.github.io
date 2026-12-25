/* =====================================================================
   040.uz — soya

   Cheksiz shaxmat taxtasi. Hamma narsa bloklardan yig‘ilgan, lekin
   narsalarning soyasi o‘ziniki emas: har buyum ortida ko‘rinmas qolip
   turadi va soyani o‘sha tashlaydi.

   3D kutubxona yo‘q: kamera to‘g‘ridan qaragani uchun har blokning tepasi
   va oldi oddiy to‘rtburchak, soyasi esa qiyshaytirilgan qolip. Hammasi
   2D canvas'da chiziladi va WebGL’siz brauzerda ham ishlaydi.
   Tugma yoki klaviatura bilan o‘tish ataylab yo‘q.
   ===================================================================== */
(async () => {
  'use strict';

  const root = document.documentElement;
  const page = document.getElementById('page');
  const view = document.getElementById('view');
  const soat = document.getElementById('soat');
  const modda = document.getElementById('modda');
  const parts = [...document.querySelectorAll('.part')];
  const N = parts.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  if (soat) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tick = () => { soat.textContent = f.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }

  await Promise.race([
    Promise.all(['27px "Jersey 15"', '500 18px Piazzolla', '700 18px Piazzolla'].map((x) => document.fonts.load(x, 'Aa‘'))),
    new Promise((r) => setTimeout(r, 4000)),
  ]).catch(() => {});

  /* -------------------------------------------------------------------
     RANGLAR
  ------------------------------------------------------------------- */
  const SAHNA = {
    salom:  { a: '#3f9678', b: '#338469', harf: '#fff3d9' },
    ishlar: { a: '#cf5a3c', b: '#bd4d31', harf: '#ffe7bf' },
    haqida: { a: '#dfe5cd', b: '#cfd7ba', harf: '#31265e' },
    aloqa:  { a: '#3f5fa8', b: '#355297', harf: '#ffd069' },
    xato:   { a: '#7a5a9e', b: '#6c4e8f', harf: '#fff3d9' },
  };
  const SARIQ = '#e6b04a', QIZIL = '#c8413b', YONGOQ = '#7b4a33', OCHIQ = '#f0dcb0', KOK = '#4668b8';

  /* -------------------------------------------------------------------
     QOLIPLAR: soya shakllari. Har biri "x,y" kataklar to‘plami
  ------------------------------------------------------------------- */
  const shape = (draw) => {
    const s = new Set();
    draw((x, y, w = 1, h = 1) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) s.add((x + i) + ',' + (y + j)); },
         (x, y, w = 1, h = 1) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) s.delete((x + i) + ',' + (y + j)); });
    return s;
  };


  /* Tokarlik: [balandlik, radius] nuqtalaridan silliq profil */
  const turn = (pts, balls = []) => {
    const out = [];
    for (let y = 0; y < pts[pts.length - 1][0]; y++) {
      const k = pts.findIndex((q) => q[0] > y + .5), [y0, r0] = pts[k - 1], [y1, r1] = pts[k];
      let w = r0 + (r1 - r0) * (y + .5 - y0) / (y1 - y0);
      for (const [cy, cr] of balls) if (Math.abs(y + .5 - cy) < cr) w = Math.max(w, Math.sqrt(cr * cr - (y + .5 - cy) ** 2));
      out.push(w);
    }
    return out;
  };
  const TAG = [[0, 10], [3, 10], [3.1, 8.6], [5, 9.2], [7, 9], [8, 6.6]];
  const PIYODA = turn([...TAG, [12, 4.6], [19, 3.2], [21, 3.6], [21.1, 6.8], [23.4, 6.8], [23.5, 3.4], [26, 2], [36, .5]], [[29.5, 6]]);
  const RUX = turn([...TAG, [12, 6.2], [25, 5.2], [27, 5.6], [27.1, 8], [34, 8.2]]);
  const FIL = turn([...TAG, [13, 4.6], [25, 3], [27, 3.4], [27.1, 6.6], [29, 6.6], [29.1, 3.2], [31, 4.4], [34, 6], [37, 5.8], [42, 3], [44, 1.2], [47, .5]], [[45.5, 1.8]]);
  const FARZIN = turn([[0, 11.5], [3.5, 11.5], [3.6, 10], [6, 10.6], [8, 10], [9.5, 7], [15, 5], [30, 3.4], [33, 3.8], [33.1, 7.4], [35, 7.4], [35.1, 4.2], [37, 4.6], [48, 9.4], [49, 9.4]]);
  const SHOH = turn([[0, 11.5], [3.5, 11.5], [3.6, 10], [6, 10.6], [8, 10], [9.5, 7], [15, 5], [32, 3.6], [35, 4], [35.1, 7.6], [37, 7.6], [37.1, 4.4], [39, 5], [50, 8.6], [51, 8.6], [54, 3]]);

  /* Ot: yon ko‘rinishi ko‘pburchak bilan kesiladi */
  const OT_YON = [[21, 7], [22.5, 14], [22, 22], [19.5, 29], [16, 34], [14.5, 40], [11.5, 35.5], [7, 33], [3.5, 28.5], [.5, 24], [.5, 20.5], [3, 18.5], [6, 20], [9, 22], [12.5, 22], [10.5, 18], [6.5, 13], [5, 7]];
  const inside = (x, y, poly) => {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [x1, y1] = poly[a], [x2, y2] = poly[b];
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) c = !c;
    }
    return c;
  };
  const otYon = [];
  for (let y = 7; y < 41; y++) for (let x = 0; x < 25; x++) if (inside(x + .5, y + .5, OT_YON)) otYon.push([x - 13, y]);

  const turned = (list) => shape((put) => list.forEach((w, y) => { const k = Math.floor(w); put(-k, y, k * 2 + 1); }));
  const otShape = (flip) => shape((put) => {
    TAG.length && PIYODA.slice(0, 8).forEach((w, y) => { const k = Math.floor(w); put(-k, y, k * 2 + 1); });
    otYon.forEach(([x, y]) => put(flip ? -x : x, y));
  });
  const join = (...list) => { const out = new Set(); list.forEach(([set, dx]) => set.forEach((k) => { const [x, y] = k.split(','); out.add((+x + dx) + ',' + y); })); return out; };
  const big = (set) => Object.assign(set, { k: 2 });          // yirik katakli qolip

  const SOYA = {
    farzin: join([turned(FARZIN), 0], [shape((put) => { for (const x of [-9, -5, 0, 5, 9]) { put(x - 1, 49, 3, 3); put(x, 52, 1, 2); } put(-2, 50, 5, 4); put(-1, 54, 3, 3); }), 0]),
    shoh: join([turned(SHOH), 0], [shape((put) => { put(-1, 53, 3, 11); put(-4, 57, 9, 3); }), 0]),
    qala: big(shape((put, cut) => {
      put(-26, 0, 53, 12); for (let x = -26; x < 26; x += 6) put(x, 12, 3, 3);
      const minor = (x, w, h) => { put(x, 0, w, h); for (let i = 0; i < w; i += 4) put(x + i, h, 3, 3); };
      minor(-28, 11, 24); minor(18, 11, 20); minor(-9, 19, 30); put(-5, 33, 11, 11); for (let i = 0; i < 11; i += 4) put(-5 + i, 44, 3, 3);
      put(0, 47, 1, 9); put(1, 51, 8, 5);
      cut(-3, 0, 7, 9); cut(-2, 9, 5, 2); cut(-24, 14, 3, 5); cut(22, 12, 3, 5); cut(-5, 19, 3, 5); cut(3, 19, 3, 5); cut(-1, 37, 3, 4);
    })),
    tarozi: big(shape((put) => {
      put(-9, 0, 19, 3); put(-6, 3, 13, 2); put(-1, 5, 3, 34); put(-2, 12, 5, 2); put(-2, 39, 5, 4); put(-1, 43, 3, 2);
      put(-21, 35, 43, 2); put(-21, 37, 3, 1); put(19, 37, 3, 1);
      for (const c of [-19, 19]) {
        for (let i = 0; i <= 16; i++) { const d = Math.round(i * .5); put(c - d, 34 - i); put(c + d, 34 - i); }
        put(c - 10, 16, 21, 2); put(c - 8, 14, 17, 2); put(c - 5, 12, 11, 2);
      }
    })),
    ikkiOt: join([otShape(true), -15], [otShape(false), 15]),
    daraxt: big(shape((put) => { put(-2, 0, 4, 9); put(-10, 9, 20, 6); put(-8, 15, 16, 5); put(-5, 20, 10, 5); put(-2, 25, 4, 3); })),
    kalit: big(shape((put, cut) => { put(-1, 0, 3, 20); put(2, 1, 5, 3); put(2, 6, 3, 3); put(-6, 18, 13, 12); cut(-2, 22, 5, 4); })),
    piyoda: turned(PIYODA), fil: turned(FIL),
    rux: join([turned(RUX), 0], [shape((put) => { put(-8, 34, 4, 4); put(-2, 34, 5, 4); put(5, 34, 4, 4); }), 0]),
    savol: big(shape((put) => { put(-2, 0, 5, 4); put(-2, 7, 5, 6); put(-2, 13, 8, 3); put(3, 14, 5, 4); put(5, 17, 5, 8); put(-6, 24, 14, 5); put(-9, 18, 5, 8); })),
  };

  /* -------------------------------------------------------------------
     BUYUMLAR: ko‘zga ko‘rinadigan bloklar. Map "x,y,z" → rang
  ------------------------------------------------------------------- */
  const solid = (fill) => { const m = new Map(); fill((x, y, z, c) => m.set(x + ',' + y + ',' + z, c)); return m; };
  /* belbog‘lar: tag, bo‘yin va halqa boshqa yog‘ochdan */
  const lathe = (list, wood, inlay, bands, extra) => solid((put) => {
    list.forEach((w, y) => {
      const c = bands.some(([a, b]) => y >= a && y < b) ? inlay : wood, q = Math.ceil(w);
      for (let x = -q; x <= q; x++) for (let z = -q; z <= q; z++) if (x * x + z * z < w * w - .4) put(x, y, z, c);
    });
    if (extra) extra(put);
  });
  const box = (put, x, y, z, w, h, d, c) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) put(x + i, y + j, z + k, c); };
  const BUYUM = {
    piyoda: (a = SARIQ, b = YONGOQ) => lathe(PIYODA, a, b, [[0, 3], [21, 24]]),
    fil: (a = OCHIQ, b = QIZIL) => lathe(FIL, a, b, [[0, 3], [27, 29], [44, 47]]),
    rux: (a = YONGOQ, b = SARIQ) => lathe(RUX, a, b, [[3, 5], [27, 29]], (put) => {
      for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
        const d = x * x + z * z, t = mod(Math.atan2(z, x) / Math.PI * 4 + .25, 1.333);
        if (d <= 68 && d > 26 && t < .85) for (let y = 34; y < 38; y++) put(x, y, z, a);
      }
    }),
    ot: (a = QIZIL, b = OCHIQ) => lathe(PIYODA.slice(0, 8), a, b, [[0, 3]], (put) => {
      const has = new Set(otYon.map((q) => q.join()));
      for (const [x, y] of otYon) {
        let e = 0; while (e < 6 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => has.has((x + i * (e + 1)) + ',' + (y + j * (e + 1))))) e++;
        const t = Math.min(y < 14 ? 6 : 4, 1 + Math.round(e * .95)), mane = x > -13 + 13 && !has.has((x + 2) + ',' + y);
        for (let z = -t; z <= t; z++) put(x, y, z, mane ? b : a);
        if (y > 28 && y < 31 && x > -6 && x < -3) { put(x, y, t, '#24182c'); put(x, y, -t, '#24182c'); }
      }
    }),
    uyum: () => solid((put) => {                       // tartibsiz bloklar
      box(put, -20, 0, -8, 17, 9, 15, YONGOQ); box(put, 1, 0, -9, 20, 7, 15, KOK); box(put, -13, 9, -6, 25, 7, 11, SARIQ);
      box(put, 9, 7, -5, 8, 13, 9, OCHIQ); box(put, -18, 9, -4, 5, 5, 7, QIZIL); box(put, -8, 16, -5, 11, 11, 9, QIZIL);
      box(put, -10, 27, -4, 17, 4, 8, YONGOQ); box(put, -3, 31, -3, 6, 7, 6, KOK); box(put, 24, 0, 1, 7, 7, 7, SARIQ); box(put, -27, 0, 2, 5, 5, 5, OCHIQ);
    }),
    yoq: () => new Map(),
  };
  const JUFT = { salom: ['piyoda', 'farzin'], ishlar: ['yoq', 'qala'], haqida: ['uyum', 'tarozi'], aloqa: ['ot', 'ikkiOt'], xato: ['yoq', 'savol'] };
  const YOLDA = [['rux', 'daraxt'], ['fil', 'kalit'], ['piyoda', 'shoh'], ['ot', 'piyoda'], ['rux', 'farzin'], ['fil', 'rux'], ['piyoda', 'daraxt'], ['fil', 'shoh']];

  /* -------------------------------------------------------------------
     CHIZISH. Birlik: 1 blok. Yer (z) ekranda SIN, balandlik (y) COS marta qisqaradi
  ------------------------------------------------------------------- */
  const TILE = 8, SIN = Math.SQRT1_2, COS = Math.SQRT1_2, VOID = '#0f1428', DEEP = 12;
  const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tone = (c, k) => `rgb(${c.map((v) => Math.round(clamp(v * k, 0, 255))).join()})`;

  const pen2d = view.getContext('2d', { alpha: false });
  let W = 0, H = 0, dpr = 1, unit = 8, pitch = 1, rows = 2, cols = 1, rag = .28;
  let chunks = [];
  const sunAt = { az: -.24, el: .86, taz: -.24, tel: .86 };
  const toZ = (py) => (py - H / 2) / (unit * SIN);

  /* Chekkalari butun pikselga tushadigan to‘rtburchak: bloklar orasida tirqish qolmaydi */
  const rect = (g, x, y, w, h) => { const a = Math.round(x), b = Math.round(y); g.fillRect(a, b, Math.round(x + w) - a, Math.round(y + h) - b); };
  /* bitta blok yuzi: tepa va chap qirrasi yorug‘, past va o‘ng qirrasi to‘q */
  function face(g, x, y, w, h, c, k) {
    g.fillStyle = tone(c, k); rect(g, x, y, w, h);
    if (w < 4 || h < 3) return;
    const e = Math.max(1, w * .14);
    g.fillStyle = tone(c, k * 1.07); rect(g, x, y, w, e); rect(g, x, y, e, h);
    g.fillStyle = tone(c, k * .9); rect(g, x, y + h - e, w, e); rect(g, x + w - e, y, e, h);
  }

  /* Sarlavhani bloklarga aylantirish: Jersey 15 harfi 27px da aynan piksel to‘riga tushadi */
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const FONT = '27px "Jersey 15"', LINE = 20;
  function wrapWords(words, max) {
    const out = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (line && pen.measureText(t).width > max) { out.push(line); line = w; } else line = t; }
    return out.concat(line);
  }
  function headline(part) {
    const h = part.querySelector('h1, h2'), words = h.textContent.trim().split(/\s+/);
    pen.font = FONT;
    const room = h.parentElement.clientWidth, tall = parseFloat(getComputedStyle(h).getPropertyValue('--tall')) / 100 * H;
    let best = { m: 0 };
    for (let max = 40; max < 420; max += 6) {
      const lines = wrapWords(words, max), w = Math.max(...lines.map((l) => pen.measureText(l).width));
      const m = Math.min(room / w, tall / (lines.length * LINE), W < 760 ? 4 : 9);
      if (m > best.m - .01) best = { m, lines };
    }
    h.style.height = best.lines.length * LINE * best.m + 'px';
    return best;
  }
  function raster(text) {
    pen.font = FONT;
    const w = Math.ceil(pen.measureText(text).width) + 2;
    pen.canvas.width = w; pen.canvas.height = 24;
    pen.font = FONT; pen.fillText(text, 0, 17);
    const d = pen.getImageData(0, 0, w, 24).data, out = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) out.push([x, y]);
    return out;
  }

  function fit(part) {
    const text = part.querySelector('.text');
    let head;
    for (let k = 1; k > .5; k -= .04) {
      text.style.setProperty('--fit', k.toFixed(2));
      head = headline(part);
      if (text.offsetHeight <= text.parentElement.clientHeight * (W < 760 ? .74 : 1)) break;
    }
    return head;
  }

  /* Buyum rasmi. s: bitta blok, qurilma pikselida */
  function sprite(map, s) {
    const cells = [...map].map(([key, color]) => [...key.split(',').map(Number), rgb(color)]);
    if (!cells.length) return null;
    cells.sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    const has = (x, y, z) => map.has(x + ',' + y + ',' + z);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const up = s * COS, dn = s * SIN;
    for (const [x, y, z] of cells) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, (z - .5) * dn - (y + 1) * up); y1 = Math.max(y1, (z + .5) * dn - y * up); }
    const c = newCanvas((x1 - x0 + 1) * s + 2, y1 - y0 + 2), g = c.getContext('2d');
    const ox = (.5 - x0) * s, oy = -y0, AO = [1, .96, .91, .85, .8];
    for (const [x, y, z, col] of cells) {
      const px = ox + (x - .5) * s, wood = .95 + hash(x * 3.1 + z * 7.7, Math.floor(y / 3)) * .08 + hash(x + y * 5, z) * .03;
      const k = wood * (1.04 - .2 * (x - x0) / (x1 - x0 + 1));        // yorug‘lik chapdan
      if (!has(x, y, z + 1)) {
        const n = has(x - 1, y, z + 1) + has(x + 1, y, z + 1) + has(x, y - 1, z + 1) + has(x, y + 1, z + 1);
        face(g, px, oy + (z + .5) * dn - (y + 1) * up, s, up, col, k * .84 * AO[n]);
      }
      if (!has(x, y + 1, z)) {
        const n = has(x - 1, y + 1, z) + has(x + 1, y + 1, z) + has(x, y + 1, z - 1) + has(x, y + 1, z + 1);
        face(g, px, oy + (z - .5) * dn - (y + 1) * up, s, dn, col, k * 1.03 * AO[n]);
      }
    }
    return { c, ox, oy };
  }

  /* Soya qolipi: bir marta chiziladi, har kadrda quyoshga qarab qiyshaytiriladi */
  const SHADE = 'rgb(118,138,178)';
  function stencil(set, s) {
    const cells = [...set].map((q) => q.split(',').map(Number)), q = Math.max(1, Math.round(s));
    const x0 = Math.min(...cells.map((c) => c[0])), x1 = Math.max(...cells.map((c) => c[0])), top = Math.max(...cells.map((c) => c[1])) + 1;
    const c = newCanvas((x1 - x0 + 1) * q + 2, top * q + 2), g = c.getContext('2d');
    g.fillStyle = SHADE;
    for (const [x, y] of cells) g.fillRect((x - x0) * q + 1, (top - 1 - y) * q + 1, q, q);
    return { c, ox: (.5 - x0) * q + 1, oy: top * q + 1, k: s / q };
  }

  /* x, z: blok birligida, bo‘lim markazidan. so, ss: buyum va soya o‘lchami */
  function prop(name, soya, x, z, so, ss) {
    const u = unit * dpr, set = SOYA[soya];
    return {
      x, z, c: Math.floor(x / TILE), r: Math.floor(z / TILE) + rows / 2,
      body: sprite(BUYUM[name](), so * u), dark: stencil(set, ss * (set.k || 1) * u),
    };
  }

  function buildPart(part, i) {
    const pal = SAHNA[part.id] || SAHNA.xato, next = SAHNA[parts[(i + 1) % N].id] || pal, prev = SAHNA[parts[mod(i - 1, N)].id] || pal;
    const head = fit(part), o = page.getBoundingClientRect(), q = part.querySelector('.text').getBoundingClientRect();
    const flat = [(q.left - o.left - W / 2) / unit - TILE, toZ(q.top - o.top) - TILE, (q.right - o.left - W / 2) / unit, toZ(q.bottom - o.top) + TILE];
    const u = unit * dpr, tw = TILE * u, th = TILE * SIN * u;
    const map = newCanvas(W * dpr, rows * th), g = map.getContext('2d', { alpha: false });
    const color = [], X = (x) => map.width / 2 + x * u, Y = (z) => (z + rows * TILE / 2) * SIN * u;

    // kataklar: yog‘och tomirlari qo‘shni kataklarda yo‘nalishini almashtiradi
    for (let r = 0; r < rows; r++) for (let c = -cols; c < cols; c++) {
      const row = r - rows / 2, mixIn = hash(c + 9, r + i * 31);           // qo‘shni bo‘lim rangi sachrab o‘tadi
      const who = r > rows - 4 && mixIn < (r - rows + 5) * .13 ? next : r < 3 && mixIn < (4 - r) * .13 ? prev : pal;
      const odd = mod(c + row, 2), col = rgb(odd ? who.a : who.b), x = X(c * TILE), y = Y(row * TILE);
      color[r * cols * 2 + c + cols] = col;
      const zx = c * TILE, zz = row * TILE, under = zx > flat[0] && zx < flat[2] && zz > flat[1] && zz < flat[3];
      const sink = under ? 0 : hash(c + 40, r + i * 50) * .5 * COS * u;    // matn ostida taxta tekis
      if (sink > .6) { g.fillStyle = tone(col, .66); rect(g, x, y, tw, sink + 1); }
      for (let a = 0; a < 8; a++) for (let b = 0; b < 2; b++) {
        g.fillStyle = tone(col, .965 + hash(a + c * 9.7, b + row * 5.3) * .07);
        if (odd) rect(g, x + b * tw / 2, y + sink + a * th / 8, tw / 2, th / 8); else rect(g, x + a * tw / 8, y + sink + b * th / 2, tw / 8, th / 2);
      }
      g.fillStyle = tone(col, .9);
      const e = Math.max(1, u * .16);
      rect(g, x, y + sink, tw, e); rect(g, x, y + sink, e, th); rect(g, x + tw - e, y + sink, e, th); rect(g, x, y + sink + th - e, tw, e);
    }

    // sarlavha: har harf bloklardan
    const h = part.querySelector('h1, h2').getBoundingClientRect(), m = head.m * dpr, rise = m * 1.27, ink = rgb(pal.harf);
    const lx = (h.left - o.left) * dpr, ly = (h.top - o.top - H / 2) * dpr + map.height / 2;
    const cells = new Map();
    head.lines.forEach((line, n) => raster(line).forEach(([x, y]) => cells.set(x + ',' + (y + n * LINE), [x, y + n * LINE])));
    g.globalCompositeOperation = 'multiply'; g.fillStyle = SHADE;
    const cast = newCanvas(head.m * dpr * 260, head.lines.length * LINE * m + rise * 3), cg = cast.getContext('2d');
    cg.fillStyle = SHADE;
    for (let t = 0; t <= 4; t++) for (const [x, y] of cells.values()) rect(cg, x * m + t / 4 * rise * .34, y * m + rise * 2 - t / 4 * rise * .86, m, m);
    g.drawImage(cast, Math.round(lx), Math.round(ly - rise * 2));
    g.globalCompositeOperation = 'source-over';
    for (const [x, y] of cells.values()) if (!cells.has(x + ',' + (y + 1))) face(g, lx + x * m, ly + (y + 1) * m - rise, m, rise, ink, .8);
    for (const [x, y] of cells.values()) face(g, lx + x * m, ly + y * m - rise, m, m, ink, .97 + hash(x, y) * .04);

    // buyum va uning begona soyasi
    const slot = part.querySelector('.stage').getBoundingClientRect(), props = [];
    const [buyum, soya] = JUFT[part.id] || JUFT.xato, sil = [...SOYA[soya]].map((k) => k.split(',').map(Number));
    const sw = Math.max(...sil.map((k) => Math.abs(k[0]))) * 2 + 1, sh = Math.max(...sil.map((k) => k[1])) + 1;
    const k = SOYA[soya].k || 1, ss = Math.min(slot.width * .94 / (sw * unit), slot.height * (N > 1 ? .84 : .6) / (sh * unit)) / k;
    const bodies = [...BUYUM[buyum]().keys()].map((b) => b.split(',').map(Number));
    const bh = bodies.reduce((a, b) => Math.max(a, b[1]), 1) + 1, bw = bodies.reduce((a, b) => Math.max(a, Math.abs(b[0])), 1) * 2 + 1;
    const so = Math.min(slot.height * .31 / (bh * COS * unit), slot.width * .5 / (bw * unit));
    props.push(prop(buyum, soya, (slot.left + slot.width * .4 - o.left - W / 2) / unit, toZ(slot.bottom - o.top - slot.height * .1), so, ss));

    const half = rows * TILE / 2, free = half - toZ(H), wide = W / unit, ps = clamp(wide / 260, .36, .58);   // bo‘limlar orasidagi yo‘l
    if (N > 1) [[-.3, .55], [.27, 1.0], [-.02, 1.5]].forEach(([fx, fz], n) => {
      const [a, b] = YOLDA[(i * 3 + n) % YOLDA.length], at = (v) => (Math.floor(v / TILE) + .5) * TILE, z = at(toZ(H) + free * fz);
      props.push(prop(a, b, at(fx * wide), z > half ? z - rows * TILE : z, ps, ps));
    });
    props.sort((a, b) => a.z - b.z);
    return { map, color, props };
  }

  function build() {
    W = page.clientWidth; H = page.clientHeight;
    if (!W || !H) return false;
    dpr = clamp(Math.sqrt(3.4e6 / (W * H)), 1, Math.min(2, devicePixelRatio || 1));
    unit = W < 760 ? W / 84 : Math.max(W / 160, H / 96);
    // katak balandligi butun pikselga tushsin
    unit = Math.round(TILE * unit * SIN * dpr) / (TILE * SIN * dpr);
    const rowPx = TILE * unit * SIN;
    rows = 2 * Math.ceil(H * (W < 760 ? 1.38 : 1.6) / rowPx / 2);
    cols = Math.ceil(W / unit / TILE / 2) + 1;
    pitch = rows * rowPx;
    rag = W < 760 ? .06 : H < 460 ? .03 : .28;                             // chetlar matnga yetib kelmasin
    view.width = Math.round(W * dpr); view.height = Math.round(H * dpr);
    parts.forEach((p) => { p.style.transform = 'none'; });
    chunks = parts.map(buildPart);
    if (N === 1) chunks.push(chunks[0]);
    return true;
  }

  /* -------------------------------------------------------------------
     HARAKAT
  ------------------------------------------------------------------- */
  let pos = 0, vel = 0, goal = null, dir = 1, start = 0;
  let edge = calm ? 1 : -.7, fast = 0;           // taxta qayergacha yig‘ilgan; tezlik
  let held = false, idleAt = 0, here = null, near = -1, raf = 0, last = 0, seen = 0;

  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const pull = (d) => { pos += d; if (d) dir = Math.sign(d); };

  /* Yangi bo‘limdan sal o‘tib ketilsa qaytaradi, turgan bo‘limdan chiqishga esa xalal bermaydi */
  function settle() {
    const n = Math.round(pos / pitch), r = n * pitch - pos;
    if (Math.abs(r) < pitch * (Math.sign(r) === dir ? .3 : n === start ? .05 : .45)) { goal = n * pitch; start = n; }
  }
  function goTo(part) {
    const i = parts.indexOf(part);
    if (i < 0) return;
    const len = N * pitch;
    goal = pos + mod(i * pitch - pos + len / 2, len) - len / 2;
    start = Math.round(goal / pitch); vel = 0; wake();
  }

  function frame(now) {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0, .5), was = seen; last = now;
    if (!held) {
      if (goal !== null) {
        pos += (goal - pos) * (calm ? 1 : 1 - Math.exp(-7.5 * dt));
        if (Math.abs(goal - pos) < .3) { pos = goal; goal = null; }
      } else if (Math.abs(vel) > 70) {
        const keep = Math.exp(-dt / .2);
        pull(vel * .2 * (1 - keep)); vel *= keep;
      } else if (vel || (idleAt && now > idleAt)) { vel = 0; idleAt = 0; settle(); }
    }
    const still = !held && goal === null && vel === 0 && idleAt === 0;
    let busy = !still;
    seen = pos;

    // tez tortilsa, taxta yig‘ilib ulgurmaydi
    const speed = calm ? 0 : clamp(Math.abs(pos - was) / Math.max(dt, .004) / (H * 2.6), 0, .62);
    fast += (speed - fast) * (1 - Math.exp(-dt * (speed > fast ? 9 : 3)));
    if (fast > .002) busy = true; else fast = 0;
    if (edge < .999) { edge += (1.0 - edge) * (1 - Math.exp(-1.9 * dt)); busy = true; } else edge = 1;

    const kl = 1 - Math.exp(-5 * dt);
    sunAt.az += (sunAt.taz - sunAt.az) * kl; sunAt.el += (sunAt.tel - sunAt.el) * kl;
    if (Math.abs(sunAt.taz - sunAt.az) + Math.abs(sunAt.tel - sunAt.el) > .001) busy = true;

    draw();
    if (busy) raf = requestAnimationFrame(frame);
    const k = Math.round(pos / pitch), at = still && Math.abs(pos / pitch - k) < 1e-4 ? parts[mod(k, N)] : null;
    if (at !== here) {
      if (here) here.classList.remove('is-here');
      if ((here = at)) { at.classList.add('is-here'); document.title = at.dataset.title; }
    }
  }

  /* Katak chetga yaqin bo‘lsa, bo‘shliqqa tushadi: 0 — joyida, 1 — ko‘rinmaydi */
  function drop(y, c, r) {
    const h = hash(c * 1.7 + 3, r * 2.3), k = clamp((Math.abs(y / H - .5) * 2 - (edge - h * rag - fast * (.2 + h * .55))) / .4, 0, 1);
    const d = k * k * (3 - 2 * k);
    return d ? { fade: smooth(d / .95), y: d * (34 + h * 26) * COS * unit * dpr } : null;
  }

  function draw() {
    const g = pen2d, len = chunks.length * pitch, u = unit * dpr, th = Math.round(TILE * SIN * u), tw = TILE * u, deep = DEEP * COS * u;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = VOID; g.fillRect(0, 0, view.width, view.height);

    const shown = chunks.map((ch, i) => {
      const off = mod(i * pitch - pos + len / 2, len) - len / 2;
      const p = parts[i], away = Math.abs(off) / H;
      if (p) {
        p.style.transform = `translate3d(0, ${off.toFixed(2)}px, 0)`;
        p.style.opacity = smooth((.8 - away) / .4) * smooth((edge - .72) / .25);
        p.style.visibility = away < .85 ? 'visible' : 'hidden';
      }
      return { ch, top: Math.round((off + H / 2 - pitch / 2) * dpr) };
    }).filter((a) => a.top < view.height && a.top + rows * th > 0).sort((a, b) => a.top - b.top);

    // taxta: tinch qatorlar bir bo‘lak bo‘lib, qulayotganlari kataklab chiziladi
    for (const { ch, top } of shown) {
      for (let r = 0; r < rows; r++) {
        const y = top + r * th, mid = (y + th / 2) / dpr;
        if (y > view.height || y + th < -60 * u) continue;
        const nearEdge = Math.abs(mid / H - .5) * 2 > edge - rag - fast * .75;
        if (!nearEdge) {
          let e = r + 1;
          while (e < rows && Math.abs((top + (e + .5) * th) / dpr / H - .5) * 2 <= edge - rag - fast * .75) e++;
          g.drawImage(ch.map, 0, r * th, ch.map.width, (e - r) * th, 0, y, ch.map.width, (e - r) * th);
          for (let c = -cols; c < cols; c++) { g.fillStyle = tone(ch.color[(e - 1) * cols * 2 + c + cols], .5); rect(g, view.width / 2 + c * tw, top + e * th, tw, deep); }
          r = e - 1; continue;
        }
        for (let c = -cols; c < cols; c++) {
          const d = drop(mid, c, r), x = Math.round(view.width / 2 + c * tw), w = Math.round(view.width / 2 + (c + 1) * tw) - x;
          if (d && d.fade > .985) continue;
          const yy = Math.round(y + (d ? d.y : 0)), sx = Math.max(0, x), sr = Math.min(ch.map.width, x + w);
          if (sr <= sx || yy > view.height) continue;
          g.drawImage(ch.map, sx, r * th, sr - sx, th, sx, yy, sr - sx, th);
          g.fillStyle = tone(ch.color[r * cols * 2 + c + cols], .5); g.fillRect(x, yy + th, w, Math.ceil(deep));
          if (d) { g.globalAlpha = d.fade; g.fillStyle = VOID; g.fillRect(x, yy, w, th + Math.ceil(deep)); g.globalAlpha = 1; }
        }
      }
    }

    // soyalar, keyin buyumlar
    const stretch = Math.tan(.86) / SIN / Math.tan(sunAt.el), lean = stretch * Math.sin(-sunAt.az), long = stretch * SIN * Math.cos(sunAt.az);
    const put = [];
    for (const { ch, top } of shown) for (const p of ch.props) {
      const y = top + (p.z + rows * TILE / 2) * SIN * u, d = drop((top + (p.r + .5) * th) / dpr, p.c, p.r);
      if (y < -80 * u || y > view.height + 90 * u || (d && d.fade > .985)) continue;
      put.push({ p, x: view.width / 2 + p.x * u, y: y + (d ? d.y : 0), a: d ? 1 - d.fade : 1 });
    }
    g.globalCompositeOperation = 'multiply';
    for (const { p, x, y, a } of put) {
      const k = p.dark.k;
      g.globalAlpha = a;
      g.setTransform(k, 0, -k * lean, k * long, x, y);
      g.drawImage(p.dark.c, -p.dark.ox, -p.dark.oy);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    for (const { p, x, y, a } of put) if (p.body) { g.globalAlpha = a; g.drawImage(p.body.c, Math.round(x - p.body.ox), Math.round(y - p.body.oy)); }
    g.globalAlpha = 1;

    const n = mod(Math.round(pos / pitch), N);
    if (n !== near) { near = n; page.dataset.at = parts[n].id; if (modda) modda.textContent = n + 1; }
  }

  /* ---------- qo‘l: tortish va yorug‘lik ---------- */
  let hand = null;
  const light = (e) => {
    const x = clamp(e.clientX / innerWidth, 0, 1) - .5, y = clamp(e.clientY / innerHeight, 0, 1) - .5;
    sunAt.taz = -.24 + x * .72; sunAt.tel = .86 + y * .26;
  };
  page.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, sum: 0, log: [], axis: null };
    held = true; vel = 0; goal = null; idleAt = 0; wake();
  });
  addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    light(e); wake();
    if (!hand || e.pointerId !== hand.id) return;
    const dx = hand.x - e.clientX, dy = hand.y - e.clientY;
    if (!hand.axis) {
      if (Math.hypot(dx, dy) < 5) return;
      hand.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';       // yonga surganlar ham adashmasin
      page.classList.add('is-held');
      try { page.setPointerCapture(hand.id); } catch (_) { /* ko‘rsatkich ketib qolgan */ }
    }
    const d = hand.axis === 'y' ? dy : dx;
    pull(d);
    hand.x = e.clientX; hand.y = e.clientY; hand.sum += d;
    hand.log.push([e.timeStamp, hand.sum]);
    while (hand.log.length > 2 && e.timeStamp - hand.log[0][0] > 90) hand.log.shift();
  });
  const letGo = (e) => {
    if (!hand || e.pointerId !== hand.id) return;
    const a = hand.log[0], b = hand.log[hand.log.length - 1], most = Math.min(1700, H * 1.4);
    if (a && b && b[0] > a[0] && e.timeStamp - b[0] < 70) vel = clamp((b[1] - a[1]) / (b[0] - a[0]) * 1000, -most, most);
    const dragged = hand.axis;
    hand = null; held = false;
    page.classList.remove('is-held');
    if (dragged) {
      const stop = (c) => { c.preventDefault(); c.stopPropagation(); };
      addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', stop, true), 0);
    }
    idleAt = performance.now();
    wake();
  };
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  page.addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? H : 1;
    goal = null; vel = 0;
    pull((Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * u);
    idleAt = performance.now() + 160;
    wake();
  }, { passive: false });

  // Havolaga Tab bilan kelinsa, u turgan bo‘lim ko‘rinishi shart
  page.addEventListener('focusin', (e) => { const p = e.target.closest('.part'); if (p && p !== here && !held) goTo(p); });
  addEventListener('hashchange', () => goTo(parts.find((p) => '#' + p.id === location.hash)));

  /* ---------- boshlanish va o‘lcham o‘zgarishi ---------- */
  let timer = 0;
  while (!build()) await new Promise((r) => setTimeout(r, 100));      // oyna hali yashirin
  start = Math.max(0, parts.findIndex((p) => '#' + p.id === location.hash));
  pos = seen = start * pitch;
  page.classList.add('is-ready');
  wake();
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (page.clientWidth === W && page.clientHeight === H) return;
      const at = pos / pitch;
      if (!build()) return;
      pos = seen = at * pitch; goal = null; vel = 0; wake();
    }, 140);
  }).observe(page);
})();
