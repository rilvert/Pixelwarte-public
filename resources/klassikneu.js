/* Klassisch neu – viertes Design für Pixelwarte.
   Die fünf klassischen Welten, neu gemalt nach den Pinterest-Vorlagen der Nutzerin:
   warmes Abendlicht, Backstein, Hängelampen, Herbstlaub, Kaffee und Katzen.
   Neue Figuren: kleine Menschen mit grossem Kopf und dunkler Kontur (Hoodie mit Rucksack,
   Leinenhemd mit Brille, Pullunder, Bluse, Wanderzauberer …), dazu eigene Katzen.
   Gleiche Schnittstelle wie PixelArt (draw, avatar, thumbnail, appearances).
   art.js bleibt unverändert. */
(() => {
  'use strict';
  const W = 480, FLOOR = 86;
  // Höhere Welten (stretch.js): Jede Welt bleibt in ihren 480×165-Koordinaten gezeichnet, aber um TOP nach unten
  // verschoben. Darüber werden Wand, Decke bzw. Himmel weitergezeichnet (ab y = -TOP), unten der Boden bis y = H.
  // Die vordere Platzreihe rückt um FRONT nach vorne. Bei 165 ist TOP = FRONT = 0, H = 165 und alles wie früher.
  // Wird zu Beginn von draw() gesetzt.
  let H = 165, TOP = 0, FRONT = 0;
  const INK = '#2b1a16', GOLD = '#e8b54a', CREAM = '#f4e6cc';

  // ---------- Grundwerkzeuge ----------
  const mod = (n, m) => ((Number(n) || 0) % m + m) % m;
  // Pausierte Figuren dezent entsättigen (dim.js)
  const dimFigure = (c, agent, x, y, fn) => window.PixelDim ? PixelDim.figure(c, Boolean(agent?.dim), [x - 50, y - 85, 100, 115], fn) : fn(c);
  const noise = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  function R(c, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  const P = (c, x, y, col) => R(c, x, y, 1, 1, col);
  const rgb = col => { const n = parseInt(col.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const alpha = (col, a) => col.slice(0, 7) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
  const tone = col => [col, mix(col, '#20101a', .28), mix(col, '#fff4dc', .28)];
  function ell(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const k = 1 - (dy * dy) / ((ry + .5) * (ry + .5));
      const w = Math.round(rx * Math.sqrt(Math.max(0, k)));
      c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
    }
  }
  function sprite(c, x, y, rows, map) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const col = map[row[i]];
        if (col) { c.fillStyle = col; c.fillRect(x + i, y + j, 1, 1); }
      }
    }
  }
  function line(c, x0, y0, x1, y1, col, size = 1) {
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    c.fillStyle = col;
    for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), size, size);
  }
  function vgrad(c, x, y, w, h, top, bottom) {
    for (let j = 0; j < h; j++) R(c, x, y + j, w, 1, mix(top, bottom, h > 1 ? j / (h - 1) : 0));
  }
  function layer(w = W, h = H) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    return [cv, c];
  }
  function resize(canvas, w, h) { if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; }
  function archRows(x, y, w, h, fn) {
    const r = Math.floor(w / 2), cx = x + w / 2;
    for (let j = 0; j < h; j++) {
      if (j < r) {
        const dy = r - j - .5, half = Math.sqrt(Math.max(0, r * r - dy * dy));
        fn(Math.round(cx - half), y + j, Math.round(half * 2));
      } else fn(x, y + j, w);
    }
  }
  function circleRows(cx, cy, r, fn) {
    for (let dy = -r; dy < r; dy++) {
      const half = Math.sqrt(Math.max(0, r * r - (dy + .5) * (dy + .5)));
      fn(Math.round(cx - half), cy + dy, Math.round(half * 2));
    }
  }
  // Dunkle Kontur um alles, was auf einer kleinen Ebene gemalt ist.
  function outline(c, w, h, col = INK) {
    const img = c.getImageData(0, 0, w, h), d = img.data, n = w * h;
    const on = new Uint8Array(n);
    for (let i = 0; i < n; i++) on[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    const [r, g, b] = rgb(col);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (on[i]) continue;
      if ((x > 0 && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y > 0 && on[i - w]) || (y < h - 1 && on[i + w])) {
        d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }

  // Kleine Pixelschrift für Schilder. Die Umlautpunkte liegen oberhalb der Buchstaben.
  const FONT = {
    A: ['010', '101', '111', '101', '101'], C: ['011', '100', '100', '100', '011'], E: ['111', '100', '110', '100', '111'],
    F: ['111', '100', '110', '100', '100'], M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'],
    O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], U: ['101', '101', '101', '101', '111'],
    Ü: ['101', '101', '101', '101', '111'],
    T: ['111', '010', '010', '010', '010'], L: ['100', '100', '100', '100', '111'], S: ['011', '100', '010', '001', '110'],
    R: ['110', '101', '110', '101', '101'], I: ['1', '1', '1', '1', '1'], K: ['101', '101', '110', '101', '101'], ' ': ['00', '00', '00', '00', '00']
  };
  function text(c, x, y, str, col, scale = 1, gap = 1) {
    for (const ch of str) {
      const rows = FONT[ch] || FONT[' '];
      if (ch === 'Ü') {
        R(c, x, y - 2 * scale, scale, scale, col);
        R(c, x + 2 * scale, y - 2 * scale, scale, scale, col);
      }
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') R(c, x + i * scale, y + j * scale, scale, scale, col); });
      x += (rows[0].length + gap) * scale;
    }
    return x;
  }
  const textWidth = (str, scale = 1, gap = 1) => [...str].reduce((s, ch) => s + ((FONT[ch] || FONT[' '])[0].length + gap) * scale, 0) - gap * scale;

  // ---------- Requisiten ----------
  function bricks(c, x0, y0, w, h, cols, mortar, bw = 11, bh = 5, seed = 1, r0 = 0) {
    // Grössere, tonig verbundene Steine statt eines kontrastreichen Pixelrasters.
    bw = Math.round(bw * 1.4); bh += 2;
    R(c, x0, y0, w, h, mix(mortar, cols[0], .4));
    for (let y = y0, r = r0; y < y0 + h; y += bh, r++) {
      const off = r % 2 ? Math.floor(bw / 2) : 0;
      for (let x = x0 - off, k = 0; x < x0 + w; x += bw, k++) {
        const col = mix(cols[Math.floor(noise(k + r * 53, seed) * cols.length)], cols[0], .45);
        const xa = Math.max(x0, x), xb = Math.min(x0 + w, x + bw - 1), hb = Math.min(bh - 1, y0 + h - y);
        if (xb <= xa || hb <= 0) continue;
        R(c, xa, y, xb - xa, hb, col);
        R(c, xa, y, xb - xa, 1, mix(col, '#ffe8c8', .05));
        if (hb > 2) R(c, xa, y + hb - 1, xb - xa, 1, mix(col, '#1a0a08', .07));
      }
    }
  }
  // Backsteinwand, die bis zur Decke (y = -TOP) weitergemauert ist: ganze Steinreihen darüber,
  // Versatz und Farben der alten Reihen bleiben gleich.
  function wallBricks(c, x0, y0, w, h, cols, mortar, bw, bh, seed) {
    const n = Math.ceil((TOP + y0) / (bh + 2));
    bricks(c, x0, y0 - n * (bh + 2), w, h + n * (bh + 2), cols, mortar, bw, bh, seed, -n);
  }
  // Höhere Wand: der weitergezeichnete Teil über der alten Oberkante wird zur Decke hin sanft dunkler
  // (bei y = 0 ohne Kante, bei 165 gibt es ihn nicht).
  function upperShade(c, a, col = '#140806', x = 0, w = W) {
    for (let y = -TOP; y < 0; y++) R(c, x, y, w, 1, alpha(col, a * -y / TOP));
  }
  // Ebenso der weitergezeichnete Boden unter der alten Unterkante: nach vorne etwas dunkler, damit er ruhig bleibt.
  function lowerShade(c, a, col = '#140806') {
    for (let y = 165; y < H; y++) R(c, 0, y, W, 1, alpha(col, a * (y - 164) / (H - 164)));
  }
  // Runde Wanduhr für hohe Wände (x, cy = Mitte)
  function wallClock(c, x, cy, r = 8, rim = '#3a3430') {
    circleRows(x, cy, r + 1, (rx, ry, w) => R(c, rx, ry, w, 1, INK));
    circleRows(x, cy, r, (rx, ry, w) => R(c, rx, ry, w, 1, rim));
    circleRows(x, cy, r - 1, (rx, ry, w) => R(c, rx, ry, w, 1, '#d8ccb2'));
    R(c, x - r + 1, cy - 1, 2 * r - 2, 1, alpha('#ffffff', .12));
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, d = r - 2.5;
      P(c, x - .5 + Math.sin(a) * d, cy - .5 - Math.cos(a) * d, k % 3 ? '#9a8a74' : '#3a2a22');
    }
    line(c, x - 1, cy - 1, x - 3, cy - 5, INK); line(c, x - 1, cy - 1, x + 3, cy, INK); P(c, x - 1, cy - 1, '#a8432f');
  }
  function planks(c, y0, base, seam, rowH = 6, seed = 1) {
    rowH += 2;
    seam = mix(seam, base, .45);
    R(c, 0, y0, W, H - y0, base);
    for (let y = y0, r = 0; y < H; y += rowH, r++) {
      R(c, 0, y, W, 1, seam);
      R(c, 0, y + 1, W, 1, mix(base, '#ffe8c8', .035));
      for (let x = Math.floor(noise(r, seed) * 60); x < W; x += 52 + Math.floor(noise(x, r) * 30)) R(c, x, y, 1, rowH, seam);
      for (let k = 0; k < 2; k++) R(c, noise(k + r * 9, seed + 2) * W, y + 2 + k, 3 + k, 1, mix(base, seam, .2));
    }
  }
  function lightPool(c, x, y, rx, ry, col, a) {
    for (let k = 4; k >= 1; k--) ell(c, x, y, Math.round(rx * k / 4), Math.round(ry * k / 4), alpha(col, a * .3));
  }
  function cone(c, x, y, len, w0, w1, col, a) {
    for (let j = 0; j < len; j++) {
      const w = w0 + (w1 - w0) * j / len, k = 1 - j / len;
      R(c, x - w / 2, y + j, w, 1, alpha(col, a * k));
    }
  }
  function pendant(c, x, top, y, shade = '#2a2626', inner = '#ffe2a0') { // y = Unterkante Schirm
    R(c, x, top, 1, y - 5 - top, '#1a1210');
    R(c, x - 1, y - 6, 3, 1, shade);
    R(c, x - 3, y - 5, 7, 1, shade); R(c, x - 4, y - 4, 9, 2, shade); R(c, x - 5, y - 2, 11, 2, shade);
    R(c, x - 3, y - 4, 2, 1, mix(shade, '#ffffff', .25)); R(c, x - 4, y - 2, 2, 1, mix(shade, '#ffffff', .18));
    R(c, x - 4, y, 9, 1, inner); R(c, x - 2, y + 1, 5, 1, '#fff6d8');
  }
  function pot(c, x, base, w = 10, h = 7, col = '#b8633a') {
    R(c, x - w / 2, base - h, w, h, col); R(c, x - w / 2 - 1, base - h, w + 2, 2, mix(col, '#ffe8c8', .2));
    R(c, x + w / 2 - 2, base - h + 2, 2, h - 2, mix(col, '#1a0a08', .2));
  }
  function leaf(c, x, y, dir, col, len = 4) {
    for (let i = 0; i < len; i++) { const w = i < len / 2 ? 1 + i : len - i; R(c, x + dir * i, y - Math.floor(w / 2), 1, w, col); }
  }
  function plant(c, x, base, kind, seed = 0) { // kind: bush | snake | trail | monstera
    const g = ['#5f8a4a', '#4a7038', '#7aa45a', '#3a5a2c'];
    if (kind === 'monstera') {
      pot(c, x, base, 14, 10, '#c0703f');
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI * (.12 + .76 * noise(k, seed + 1)), len = 14 + noise(k, seed + 2) * 18;
        const lx = x + Math.cos(a) * len, ly = base - 10 + Math.sin(a) * len;
        line(c, x, base - 10, lx, ly, g[3]);
        ell(c, lx, ly, 5, 3, g[k % 2]); R(c, lx - 4, ly, 9, 1, g[3]); P(c, lx - 2, ly - 2, g[2]); P(c, lx + 2, ly + 1, g[2]);
      }
      return;
    }
    if (kind === 'snake') {
      pot(c, x, base, 8, 6, '#d8c8a8');
      for (let k = -3; k <= 3; k++) { const hh = 8 + Math.floor(noise(k, seed) * 7); R(c, x + k, base - 6 - hh, 1, hh, k % 2 ? g[0] : g[2]); P(c, x + k, base - 6 - hh, '#c8d87a'); }
      return;
    }
    pot(c, x, base, 8, 6, kind === 'trail' ? '#8a5a3a' : '#c0703f');
    for (let k = 0; k < 7; k++) ell(c, x - 4 + noise(k, seed) * 8, base - 8 - noise(k, seed + 1) * 5, 2, 2, g[k % 3]);
    if (kind === 'trail') for (let s = -1; s <= 1; s += 2) for (let j = 0; j < 9; j++) P(c, x + s * (4 + Math.round(Math.sin(j * .7) * 1.5)), base - 4 + j, g[j % 2]);
  }
  function hangingPlant(c, x, top, len, seed = 0, ceil = top) { // ceil: Decke, von der die Schnur herabhängt
    R(c, x, ceil, 1, top + 5 - ceil, '#6a5040');
    pot(c, x, top + 11, 9, 6, '#d8c8a8');
    const g = ['#5f8a4a', '#4a7038', '#7aa45a'];
    for (let s = 0; s < 4; s++) {
      const vx = x - 4 + s * 3, l = len - Math.floor(noise(s, seed) * len * .5);
      for (let j = 0; j < l; j++) {
        const px = vx + Math.round(Math.sin(j * .5 + s) * 1.2);
        P(c, px, top + 11 + j, g[(j + s) % 3]);
        if (j % 3 === 1) P(c, px + (s % 2 ? 1 : -1), top + 11 + j, g[(j + s + 1) % 3]);
      }
    }
    for (let k = 0; k < 6; k++) ell(c, x - 3 + noise(k, seed + 3) * 6, top + 6 + noise(k, seed + 4) * 3, 2, 1, g[k % 3]);
  }
  const BOOKS = ['#a8432f', '#c8813a', '#d8a84a', '#6b7a3a', '#3f6a6a', '#7a3a4a', '#e2cfa4', '#5a3a2a', '#8a5a2a', '#3a4a6a'];
  function books(c, x, y, w, seed) { // y = Regalboden
    let i = x, k = 0;
    while (i < x + w - 2) {
      const bw = 3 + Math.floor(noise(k, seed) * 3), bh = 8 + Math.floor(noise(k, seed + 3) * 5);
      if (i + bw > x + w) break;
      const col = mix(BOOKS[Math.floor(noise(k, seed + 7) * BOOKS.length)], '#675045', .2);
      if (noise(k, seed + 13) < .08 && i + 9 < x + w) { // liegender Stapel
        for (let s = 0; s < 3; s++) R(c, i, y - 2 - s * 2, 9 - s, 2, BOOKS[(k + s) % BOOKS.length]);
        i += 10; k++; continue;
      }
      R(c, i, y - bh, bw, bh, col);
      R(c, i, y - bh, 1, bh, mix(col, '#ffe8c8', .18));
      R(c, i + bw - 1, y - bh, 1, bh, mix(col, '#1a0a08', .3));
      if (bh > 9 && k % 4 === 0) R(c, i, y - bh + 2, bw, 1, mix(col, GOLD, .25));
      i += bw + (k % 3 === 2 ? 6 : 1); k++;
    }
  }
  function cup(c, x, y, col = CREAM, coffee = true) { // x,y = oben links, 5x5
    R(c, x, y, 5, 5, col); R(c, x, y, 5, 1, mix(col, '#ffffff', .4));
    if (coffee) R(c, x + 1, y, 3, 1, '#5a3020');
    R(c, x + 4, y + 1, 1, 4, mix(col, '#2a1a10', .2)); P(c, x + 5, y + 1, col); P(c, x + 6, y + 2, col); P(c, x + 5, y + 3, col);
    R(c, x - 1, y + 5, 7, 1, mix(col, '#2a1a10', .15));
  }
  function steam(c, x, y, t, seed, col = '#ffffff') {
    for (let k = 0; k < 2; k++) {
      const ph = mod(t * .6 + k * .5 + seed, 1);
      P(c, x + k * 2 + Math.round(Math.sin((ph + k) * 7)), y - Math.round(ph * 7), alpha(col, .75 - ph * .7));
    }
  }
  function stringLights(c, x0, y0, x1, y1, sag, t, seed = 0) {
    const n = Math.max(2, Math.round(Math.abs(x1 - x0)));
    let k = 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * sag;
      P(c, x, y, '#2a1e1a');
      if (i % 14 === 5) {
        const on = t == null ? 1 : .8 + .2 * Math.sin(t * .9 + k * 1.7 + seed);
        const col = ['#ffd27a', '#ffb860', '#fff0b8'][k % 3];
        R(c, x, y + 1, 1, 2, col); ell(c, x, y + 2, 2, 2, alpha(col, .18 * on));
        if (on > .8) P(c, x, y + 1, '#fffbe8');
        k++;
      }
    }
  }
  function foliage(c, cx, cy, rx, ry, seed) {
    const cols = ['#8e3a24', '#b4532e', '#cf6a34', '#e08a44', '#a8442a', '#c25a30'];
    for (let k = 0; k < rx * ry / 5; k++) {
      const a = noise(k, seed) * Math.PI * 2, d = Math.sqrt(noise(k, seed + 1));
      const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      ell(c, x, y, 2 + Math.floor(noise(k, seed + 2) * 2), 1 + Math.floor(noise(k, seed + 3) * 2), cols[Math.floor(noise(k, seed + 4) * cols.length)]);
    }
    for (let k = 0; k < rx * ry / 30; k++) {
      const a = noise(k, seed + 5) * Math.PI * 2, d = Math.sqrt(noise(k, seed + 6));
      P(c, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d - 1, noise(k, seed + 7) > .5 ? '#f0a85a' : '#e89048');
    }
  }
  function pumpkin(c, x, base, r = 6, col = '#d8702e') {
    ell(c, x, base - r + 1, r + 2, r - 1, mix(col, '#2a1008', .3));
    ell(c, x - Math.round(r / 2), base - r + 1, Math.round(r / 2) + 1, r - 1, col);
    ell(c, x + Math.round(r / 2), base - r + 1, Math.round(r / 2) + 1, r - 1, col);
    ell(c, x, base - r + 1, Math.round(r / 2), r - 1, mix(col, '#ffe0a0', .2));
    R(c, x, base - 2 * r + 1, 2, 3, '#5a6a2a'); P(c, x + 2, base - 2 * r + 1, '#6a7a3a');
  }
  function frame(c, x, y, w, h, col, inner) {
    R(c, x, y, w, h, INK); R(c, x + 1, y + 1, w - 2, h - 2, col); R(c, x + 3, y + 3, w - 6, h - 6, inner);
    R(c, x + 1, y + 1, w - 2, 1, mix(col, '#ffe8c8', .25));
  }

  // ---------- Figuren ----------
  const SW = 32, SH = 50, CX = 16, HY = 16, T = HY + 14;
  const SKIN = {
    hell: ['#f7d3b0', '#e0a882'], rosig: ['#f0bf9a', '#d39470'], oliv: ['#d9a679', '#b47e56'],
    braun: ['#a9744c', '#855533'], dunkel: ['#7b4d31', '#5d3721']
  };
  const HAIR = {
    braun: ['#7a4a2c', '#55321c', '#9a6a44'], dunkel: ['#3e2a22', '#28190f', '#5a4034'], schwarz: ['#2c2428', '#18131a', '#4a3e46'],
    blond: ['#e2b65a', '#b88a36', '#f2d88a'], rot: ['#c4582e', '#93401f', '#e07a48'], kupfer: ['#b8693a', '#8a4a24', '#d8905a'],
    kastanie: ['#8a4a2e', '#62301b', '#a8684a'], grau: ['#bdb6ae', '#948d85', '#dcd6cf']
  };
  const LEATHER = ['#8a5a34', '#5e3c22', '#a87448'];
  const LOOKS = [
    ['Ben', 'Hoodie in Moosgrün mit Rucksack', 'hoodie', 'messy', 'hell', 'braun', '#55803e', '#2e2a30', ['backpack']],
    ['Juna', 'Hoodie in Senfgelb mit Rucksack', 'hoodie', 'bun', 'rosig', 'dunkel', '#d29a3c', '#5a3a2a', ['backpack']],
    ['Kian', 'Hoodie in Rostrot mit Kopfhörern', 'hoodie', 'messy', 'braun', 'schwarz', '#b5523b', '#3a3a44', ['headphones']],
    ['Sami', 'Hoodie in Taubenblau mit Rucksack', 'hoodie', 'short', 'oliv', 'kastanie', '#5a7a9a', '#2e2a30', ['backpack']],
    ['Theo', 'Leinenhemd, Locken und Brille', 'shirt', 'curly', 'rosig', 'dunkel', '#3a3a44', '#efe2c4', ['glasses']],
    ['Nora', 'Leinenhemd, Bob und runde Brille', 'shirt', 'bob', 'hell', 'rot', '#4a4a54', '#f2e6cc', ['glasses', 'freckles']],
    ['Malik', 'Hemd in Salbei mit Brille', 'shirt', 'curly', 'dunkel', 'schwarz', '#3a3a44', '#a8b88a', ['glasses']],
    ['Ida', 'Hemd in Himmelblau mit Brille', 'shirt', 'ponytail', 'oliv', 'braun', '#3a3a44', '#a8c4d8', ['glasses']],
    ['Paul', 'Pullover in Kornblau', 'sweater', 'messy', 'hell', 'braun', '#3f6aa8', '#2e3a5a', []],
    ['Lotte', 'Pullover in Tannengrün', 'sweater', 'wavy', 'rosig', 'blond', '#3f6a4a', '#2e3a2a', []],
    ['Emre', 'Pullover in Weinrot mit Bart', 'sweater', 'short', 'braun', 'schwarz', '#8a2f3a', '#4a2a2a', ['beard']],
    ['Pia', 'Pullover in Creme mit Sommersprossen', 'sweater', 'bun', 'hell', 'kupfer', '#e8d8b8', '#8a7a5a', ['freckles']],
    ['Elias', 'Pullunder über weissem Hemd', 'vest', 'long', 'hell', 'dunkel', '#8a5a36', '#f2ede4', []],
    ['Matti', 'Pullunder in Senf mit Brille', 'vest', 'messy', 'rosig', 'blond', '#c8963a', '#f2ede4', ['glasses']],
    ['Aria', 'Pullunder in Olive', 'vest', 'bob', 'braun', 'schwarz', '#6b7a3a', '#f2ede4', []],
    ['Vito', 'Pullunder in Grau mit Bart', 'vest', 'short', 'oliv', 'dunkel', '#6a6670', '#f2ede4', ['beard']],
    ['Lena', 'Bluse und brauner Rock', 'blouse', 'bob', 'hell', 'dunkel', '#7a4a2c', '#f2e8d8', []],
    ['Rosa', 'Bluse in Altrosa', 'blouse', 'wavy', 'rosig', 'kastanie', '#5a3a2a', '#e8b8b0', []],
    ['Amina', 'Bluse in Leinen mit Dutt', 'blouse', 'bun', 'dunkel', 'schwarz', '#3a3a44', '#efe2c4', []],
    ['Clara', 'Bluse mit Halstuch', 'blouse', 'ponytail', 'hell', 'blond', '#3a5a7a', '#f6efe2', ['scarf']],
    ['Fenn', 'Wanderzauberer mit braunem Hut', 'robe', 'messy', 'hell', 'braun', '#2f8f8b', '#7b4b2c', ['wizard', 'backpack']],
    ['Ilvy', 'Wanderzauberin mit grünem Hut', 'robe', 'wavy', 'rosig', 'kupfer', '#b4553d', '#4f6b3a', ['wizard', 'backpack']],
    ['Oren', 'Wanderzauberer mit grauem Hut', 'robe', 'short', 'braun', 'schwarz', '#3f6aa0', '#6c6a74', ['wizard']],
    ['Mira', 'Wanderzauberin mit Pflaumenhut', 'robe', 'long', 'oliv', 'dunkel', '#c8963a', '#6b3f6e', ['wizard']],
    ['Mila', 'Latzhose mit Sonnenhut', 'overalls', 'messy', 'hell', 'braun', '#6b7a3a', '#efe2c4', ['straw']],
    ['Jona', 'Latzhose in Jeansblau mit Sonnenhut', 'overalls', 'short', 'rosig', 'rot', '#4a6a8a', '#e8d8b8', ['straw']],
    ['Ayla', 'Latzhose in Rost', 'overalls', 'ponytail', 'braun', 'dunkel', '#a8563a', '#f2e6cc', []],
    ['Tilo', 'Latzhose mit Strickmütze', 'overalls', 'beanie', 'oliv', 'blond', '#5a6a3a', '#d8c8a8', [], '#c8963a'],
    ['Noah', 'Barista mit brauner Schürze', 'apron', 'short', 'hell', 'dunkel', '#7a4a2c', '#f2ede4', []],
    ['Elif', 'Barista mit Dutt', 'apron', 'bun', 'oliv', 'schwarz', '#3a3a44', '#f2ede4', []],
    ['Jasper', 'Barista mit grüner Schürze und Bart', 'apron', 'messy', 'rosig', 'kupfer', '#3f6a4a', '#2e2a30', ['beard']],
    ['Yuki', 'Barista mit Schürze in Rost', 'apron', 'bob', 'hell', 'schwarz', '#a8563a', '#efe2c4', []],
    ['Hanna', 'Strickjacke in Senf mit Schal', 'cardigan', 'wavy', 'hell', 'braun', '#c8963a', '#f2ede4', ['scarf']],
    ['Leo', 'Strickjacke in Moos mit Brille', 'cardigan', 'short', 'braun', 'dunkel', '#5a6a3a', '#e8dcc4', ['glasses']],
    ['Sofie', 'Strickjacke in Pflaume', 'cardigan', 'long', 'rosig', 'blond', '#6b3f5a', '#efe2c4', []],
    ['Arne', 'Strickjacke in Grau mit Brille und Bart', 'cardigan', 'messy', 'hell', 'grau', '#7a7680', '#3a5a7a', ['glasses', 'beard']],
    ['Finn', 'Flanellhemd und Strickmütze', 'flannel', 'beanie', 'hell', 'braun', '#a8362f', '#3a2a2a', [], '#d29a3c'],
    ['Rike', 'Flanellhemd in Grün', 'flannel', 'wavy', 'rosig', 'rot', '#3f6a4a', '#2a3a2a', []],
    ['Ole', 'Flanellhemd in Blau mit Kopfhörern', 'flannel', 'messy', 'oliv', 'dunkel', '#3f5a8a', '#2a2a3a', ['headphones']],
    ['Zoe', 'Flanellhemd mit Mütze in Rost', 'flannel', 'beanie', 'dunkel', 'schwarz', '#7a4a2c', '#3a2a2a', [], '#b5523b']
  ].map(([name, description, outfit, hair, skin, hairCol, main, second, acc, hat], id) =>
    ({ id, name, description, shape: outfit, outfit, hair, skin, hairCol, main, second, acc, hat: hat || (acc.includes('wizard') ? second : null) }));
  const appearances = LOOKS.map(({ name, description, shape }) => ({ name, description, shape }));
  const lookOf = index => LOOKS[mod(index, LOOKS.length)];
  const ageOf = v => Number.isInteger(v) ? Math.min(3, Math.max(0, v)) : 0;
  const AGE_GREY = [0, .3, .62, .9]; // mit dem Alter einer Sitzung werden die Haare grau
  function colorsOf(look, age) {
    const g = AGE_GREY[age], [hb, hs, hl] = HAIR[look.hairCol], [sb, ss] = SKIN[look.skin];
    const grey = (c, to) => g ? mix(c, to, g) : c;
    return {
      skin: sb, skinS: ss,
      hair: grey(hb, '#e6e2dc'), hairS: grey(hs, '#b9b3ab'), hairL: grey(hl, '#f6f3ee'),
      main: tone(look.main), second: tone(look.second)
    };
  }

  const HEAD = [[-4, 8], [-6, 12], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-6, 12], [-5, 10], [-3, 6]];
  const WIZ = [
    '...............hh.....',
    '.............hhh......',
    '............lhhh......',
    '...........lhhs.......',
    '..........lhhhs.......',
    '.........lhhhhs.......',
    '........lhhhhhss......',
    '.......lhhhhhhhs......',
    '......lhhhhhhhhss.....',
    '......bbbbbbbbbbb.....',
    '..BBBBBBBBBBBBBBBBBB..',
    '.dddddddddddddddddddd.'
  ];

  function hairBack(c, st, col) {
    const s = col.hairS;
    if (st === 'long') R(c, CX - 9, HY + 3, 18, 16, s);
    if (st === 'wavy') { R(c, CX - 10, HY + 3, 20, 17, s); }
    if (st === 'bob') R(c, CX - 9, HY + 3, 18, 10, s);
    if (st === 'ponytail') { R(c, CX + 6, HY + 3, 3, 9, s); R(c, CX + 7, HY + 12, 2, 3, s); }
    if (st === 'curly') { ell(c, CX, HY + 4, 10, 6, s); }
  }
  function cap(c, col, flat = false) {
    const h = col.hair, s = col.hairS, l = col.hairL;
    if (!flat) R(c, CX - 5, HY - 1, 10, 1, h);
    R(c, CX - 7, HY, 14, 1, h);
    R(c, CX - 8, HY + 1, 16, 4, h);
    R(c, CX + 4, HY + 1, 4, 4, s); R(c, CX + 3, HY + 3, 1, 2, s);
    R(c, CX - 5, HY, 4, 1, l); R(c, CX - 6, HY + 1, 2, 1, l);
  }
  function hairFront(c, st, col) {
    const h = col.hair, s = col.hairS, l = col.hairL;
    switch (st) {
      case 'messy':
        cap(c, col);
        [[-7, 3], [-3, 4], [2, 3], [5, 2]].forEach(([dx, w]) => R(c, CX + dx, HY + 5, w, 1, dx > 1 ? s : h));
        P(c, CX - 7, HY + 6, h); P(c, CX - 2, HY + 6, h); P(c, CX + 5, HY + 6, s); P(c, CX + 6, HY + 6, s);
        R(c, CX - 8, HY + 5, 1, 4, h); R(c, CX + 7, HY + 5, 1, 4, s);
        P(c, CX - 4, HY - 2, h); P(c, CX - 1, HY - 2, h); P(c, CX, HY - 3, h); P(c, CX + 3, HY - 2, s);
        P(c, CX - 7, HY - 1, h); P(c, CX + 6, HY - 1, s); P(c, CX - 9, HY + 2, h); P(c, CX + 8, HY + 2, s);
        P(c, CX - 3, HY - 1, l); P(c, CX - 1, HY - 1, l);
        break;
      case 'short':
        cap(c, col, true);
        R(c, CX - 7, HY + 5, 9, 1, h); R(c, CX - 7, HY + 6, 2, 1, h); P(c, CX + 2, HY + 5, s);
        R(c, CX - 8, HY + 5, 1, 3, h); R(c, CX + 7, HY + 5, 1, 3, s);
        R(c, CX + 1, HY + 1, 1, 3, s);
        break;
      case 'curly': {
        for (let k = 0; k < 26; k++) {
          const a = Math.PI * (1 + k / 25), x = CX - .5 + Math.cos(a) * 9, y = HY + 4 + Math.sin(a) * 7;
          ell(c, x, y, 2, 2, k % 3 ? h : s);
        }
        R(c, CX - 8, HY - 1, 16, 6, h);
        for (let y = HY - 2; y < HY + 5; y += 2) for (let x = CX - 8 + (y % 4 ? 1 : 0); x < CX + 8; x += 3) P(c, x, y, l);
        R(c, CX + 4, HY, 4, 5, s);
        [[-7, 3], [-2, 3], [3, 3]].forEach(([dx, w]) => { R(c, CX + dx, HY + 5, w, 1, h); P(c, CX + dx + 1, HY + 6, s); });
        R(c, CX - 9, HY + 4, 2, 5, h); R(c, CX + 7, HY + 4, 2, 5, s);
        break;
      }
      case 'long':
        cap(c, col);
        R(c, CX - 7, HY + 5, 5, 1, h); R(c, CX - 7, HY + 6, 3, 1, h); R(c, CX + 2, HY + 5, 5, 1, s); R(c, CX + 4, HY + 6, 3, 1, s);
        P(c, CX - 1, HY, s); P(c, CX - 1, HY + 1, s);
        R(c, CX - 9, HY + 3, 2, 15, h); R(c, CX + 7, HY + 3, 2, 15, s); P(c, CX - 8, HY + 9, l); P(c, CX - 8, HY + 13, l);
        break;
      case 'wavy':
        cap(c, col);
        P(c, CX - 1, HY, s); P(c, CX - 1, HY + 1, s);
        R(c, CX - 7, HY + 5, 4, 1, h); P(c, CX - 7, HY + 6, h); R(c, CX + 3, HY + 5, 4, 1, s); P(c, CX + 6, HY + 6, s);
        for (let j = 3; j < 20; j++) {
          const wv = Math.round(Math.sin(j * .8) * 1);
          R(c, CX - 9 + wv, HY + j, 2, 1, h); R(c, CX + 7 - wv, HY + j, 2, 1, s);
          if (j % 4 === 1) { P(c, CX - 9 + wv, HY + j, l); }
        }
        break;
      case 'bob':
        cap(c, col);
        R(c, CX - 7, HY + 5, 14, 1, h); R(c, CX + 3, HY + 5, 4, 1, s);
        for (const x of [CX - 6, CX - 3, CX + 1, CX + 4]) P(c, x, HY + 6, x > CX ? s : h);
        R(c, CX - 9, HY + 3, 2, 9, h); R(c, CX + 7, HY + 3, 2, 9, s);
        R(c, CX - 8, HY + 12, 2, 1, h); R(c, CX + 6, HY + 12, 2, 1, s);
        P(c, CX - 8, HY + 6, l);
        break;
      case 'bun':
        ell(c, CX - 1, HY - 3, 3, 2, h); P(c, CX - 2, HY - 4, l); P(c, CX + 1, HY - 2, s);
        cap(c, col);
        R(c, CX - 7, HY + 5, 4, 1, h); R(c, CX + 3, HY + 5, 4, 1, s); P(c, CX - 7, HY + 6, h);
        R(c, CX - 8, HY + 5, 1, 4, h); R(c, CX + 7, HY + 5, 1, 4, s);
        break;
      case 'ponytail':
        cap(c, col);
        R(c, CX - 7, HY + 5, 6, 1, h); P(c, CX - 7, HY + 6, h); P(c, CX - 6, HY + 6, h); R(c, CX + 4, HY + 5, 3, 1, s);
        R(c, CX - 8, HY + 5, 1, 3, h); R(c, CX + 7, HY + 5, 1, 3, s);
        R(c, CX + 7, HY + 1, 2, 2, '#c84a3a');
        break;
      case 'beanie':
        R(c, CX - 8, HY + 5, 1, 3, h); R(c, CX + 7, HY + 5, 1, 3, s); P(c, CX - 6, HY + 5, h); P(c, CX - 5, HY + 6, h); P(c, CX + 4, HY + 5, s);
        break;
    }
  }
  function beanieOn(c, colHex) {
    const [b, s, l] = tone(colHex);
    R(c, CX - 5, HY - 4, 10, 1, b); R(c, CX - 7, HY - 3, 14, 1, b); R(c, CX - 8, HY - 2, 16, 5, b);
    R(c, CX + 4, HY - 3, 4, 6, s); R(c, CX - 5, HY - 3, 3, 1, l);
    R(c, CX - 8, HY + 3, 16, 2, l); for (let x = CX - 7; x < CX + 8; x += 2) R(c, x, HY + 3, 1, 2, b);
    ell(c, CX - 1, HY - 6, 2, 2, l); P(c, CX, HY - 5, b);
  }
  function strawOn(c) {
    const st = '#e2b862', ss = '#b88a3e', sl = '#f4d890';
    R(c, CX - 5, HY - 4, 10, 1, st); R(c, CX - 6, HY - 3, 12, 5, st); R(c, CX + 3, HY - 3, 3, 5, ss); R(c, CX - 4, HY - 3, 3, 1, sl);
    R(c, CX - 6, HY + 1, 12, 1, '#b5523b');
    R(c, CX - 11, HY + 2, 22, 2, st); R(c, CX - 12, HY + 3, 1, 1, st); R(c, CX + 11, HY + 3, 1, 1, st);
    R(c, CX - 10, HY + 4, 20, 1, ss);
    for (let x = CX - 10; x < CX + 10; x += 3) P(c, x, HY + 2, sl);
  }
  function wizardOn(c, colHex) {
    const [b, s, l] = tone(colHex);
    sprite(c, CX - 11, HY - 7, WIZ, { h: b, s, l, b: mix(b, INK, .4), B: b, d: s });
    P(c, CX - 3, HY + 2, GOLD);
  }
  function headphonesOn(c, accent) {
    const k = '#3a3640', kl = '#5a5662';
    R(c, CX - 5, HY - 2, 10, 1, k); P(c, CX - 7, HY - 1, k); P(c, CX - 6, HY - 1, k); P(c, CX + 5, HY - 1, k); P(c, CX + 6, HY - 1, k);
    R(c, CX - 8, HY, 1, 4, k); R(c, CX + 7, HY, 1, 4, k);
    R(c, CX - 10, HY + 4, 3, 5, k); R(c, CX + 7, HY + 4, 3, 5, k); P(c, CX - 10, HY + 5, kl); P(c, CX + 9, HY + 5, accent);
  }
  function eyes(c, closed, mood) {
    if (closed) { R(c, CX - 5, HY + 8, 2, 1, INK); R(c, CX + 3, HY + 8, 2, 1, INK); return; }
    R(c, CX - 4, HY + 7, 1, 2, INK); R(c, CX + 3, HY + 7, 1, 2, INK);
    if (mood === 'input') { P(c, CX - 5, HY + 5, INK); P(c, CX + 4, HY + 5, INK); }
  }
  function glassesOn(c) {
    const g = '#3a2620';
    for (const x0 of [CX - 6, CX + 2]) {
      R(c, x0 + 1, HY + 6, 2, 1, g); R(c, x0 + 1, HY + 9, 2, 1, g); R(c, x0, HY + 7, 1, 2, g); R(c, x0 + 3, HY + 7, 1, 2, g);
      P(c, x0 + 1, HY + 7, alpha('#ffffff', .45));
    }
    R(c, CX - 2, HY + 7, 4, 1, g); P(c, CX - 7, HY + 7, g); P(c, CX + 6, HY + 7, g);
  }

  function bodyOn(c, look, col) {
    const [mb, ms, ml] = col.main, [sb, ss, sl] = col.second;
    const core = (f, s, l) => { for (let j = 0; j < 15; j++) { R(c, CX - 6, T + j, 12, 1, f); R(c, CX + 4, T + j, 2, 1, s); P(c, CX - 6, T + j, l); } };
    switch (look.outfit) {
      case 'hoodie':
        core(mb, ms, ml);
        R(c, CX - 5, T - 1, 3, 2, ms); R(c, CX + 2, T - 1, 3, 2, ms); R(c, CX - 2, T, 4, 1, mix(ms, INK, .3));
        R(c, CX - 2, T + 1, 1, 4, '#efe6d6'); R(c, CX + 1, T + 1, 1, 4, '#efe6d6');
        R(c, CX - 4, T + 9, 8, 1, ms); R(c, CX - 4, T + 10, 1, 3, ms); R(c, CX + 3, T + 10, 1, 3, ms);
        return { sl: mb, slS: ms, cuff: ms };
      case 'shirt':
        core(sb, ss, sl);
        R(c, CX - 1, T, 2, 2, col.skinS); P(c, CX, T + 2, col.skinS);
        R(c, CX - 4, T, 3, 1, sl); P(c, CX - 2, T + 1, sl); R(c, CX + 1, T, 3, 1, ss); P(c, CX + 1, T + 1, ss);
        for (const y of [T + 4, T + 7, T + 10]) P(c, CX, y, ss);
        R(c, CX - 5, T + 4, 3, 1, ss);
        return { sl: sb, slS: ss, cuff: sl, rolled: true };
      case 'sweater':
        core(mb, ms, ml);
        R(c, CX - 3, T, 6, 1, ml); R(c, CX - 2, T - 1, 4, 1, ml);
        for (let j = 2; j < 15; j++) { P(c, CX - 3, T + j, j % 2 ? ml : ms); P(c, CX + 2, T + j, j % 2 ? ms : ml); }
        return { sl: mb, slS: ms, cuff: ml };
      case 'vest':
        core(mb, ms, ml);
        R(c, CX - 3, T, 6, 1, sb); R(c, CX - 2, T + 1, 4, 1, sb); R(c, CX - 1, T + 2, 2, 1, sb);
        R(c, CX - 4, T, 1, 1, sl); R(c, CX + 3, T, 1, 1, ss);
        for (let j = 4; j < 14; j += 4) for (const x of [CX - 4, CX + 2]) { P(c, x, T + j, ml); P(c, x + 1, T + j + 1, ml); P(c, x - 1, T + j + 1, ml); P(c, x, T + j + 2, ml); }
        return { sl: sb, slS: ss, cuff: sl };
      case 'blouse':
        core(sb, ss, sl);
        R(c, CX - 4, T, 8, 1, col.skin); R(c, CX - 2, T + 1, 4, 1, col.skin);
        for (let x = CX - 5; x < CX + 5; x += 2) P(c, x, T + 2 - (Math.abs(x - CX) < 3 ? 0 : 1), ss);
        R(c, CX - 6, T + 11, 12, 4, col.main[0]); R(c, CX - 6, T + 11, 12, 1, col.main[2]);
        return { sl: sb, slS: ss, cuff: sl, puff: true };
      case 'robe':
        core(mb, ms, ml);
        R(c, CX - 2, T, 4, 1, ms); R(c, CX - 1, T + 1, 2, 2, ms);
        R(c, CX - 6, T + 9, 12, 1, LEATHER[1]); R(c, CX - 1, T + 9, 2, 1, GOLD);
        return { sl: mb, slS: ms, cuff: ms };
      case 'overalls':
        core(sb, ss, sl);
        R(c, CX - 4, T + 4, 8, 11, mb); R(c, CX + 2, T + 4, 2, 11, ms); R(c, CX - 4, T + 4, 1, 11, ml);
        R(c, CX - 5, T, 2, 5, mb); R(c, CX + 3, T, 2, 5, ms);
        P(c, CX - 4, T + 4, GOLD); P(c, CX + 3, T + 4, GOLD);
        R(c, CX - 2, T + 7, 4, 3, ms); R(c, CX - 2, T + 7, 4, 1, ml);
        return { sl: sb, slS: ss, cuff: sl, rolled: true };
      case 'apron':
        core(sb, ss, sl);
        R(c, CX - 5, T + 3, 10, 12, mb); R(c, CX + 3, T + 3, 2, 12, ms);
        R(c, CX - 4, T, 1, 3, mb); R(c, CX + 3, T, 1, 3, mb);
        R(c, CX - 2, T + 8, 4, 3, ms); R(c, CX - 2, T + 8, 4, 1, ml);
        return { sl: sb, slS: ss, cuff: sl, rolled: true };
      case 'cardigan':
        core(mb, ms, ml);
        R(c, CX - 2, T, 4, 15, sb); R(c, CX + 1, T, 1, 15, ss);
        R(c, CX - 3, T, 1, 15, ms); R(c, CX + 2, T, 1, 15, ml);
        for (const y of [T + 4, T + 8, T + 12]) P(c, CX + 2, y, GOLD);
        return { sl: mb, slS: ms, cuff: ml };
      case 'flannel': {
        core(mb, ms, ml);
        const ck = mix(mb, col.second[0], .55);
        for (let j = 1; j < 15; j += 4) R(c, CX - 6, T + j, 12, 1, ck);
        for (const x of [CX - 4, CX, CX + 4]) R(c, x, T, 1, 15, mix(mb, col.second[0], .4));
        R(c, CX - 4, T, 3, 1, ml); R(c, CX + 1, T, 3, 1, ml); R(c, CX - 1, T, 2, 3, '#e8e0d0');
        return { sl: mb, slS: ms, cuff: ml };
      }
    }
    core(mb, ms, ml);
    return { sl: mb, slS: ms, cuff: ms };
  }
  function scarfOn(c, col) {
    const [b, s, l] = col.main;
    R(c, CX - 6, T - 1, 12, 3, b); R(c, CX + 3, T - 1, 3, 3, s); R(c, CX - 5, T - 1, 3, 1, l);
    R(c, CX + 1, T + 2, 3, 5, b); R(c, CX + 3, T + 2, 1, 5, s); R(c, CX + 1, T + 6, 3, 1, l);
  }
  function backpackOn(c) {
    R(c, CX - 10, T + 1, 20, 11, LEATHER[1]);
    R(c, CX + 5, T - 3, 6, 5, LEATHER[0]); R(c, CX + 5, T - 3, 6, 1, LEATHER[2]); R(c, CX + 7, T - 2, 1, 4, LEATHER[1]);
    R(c, CX + 6, T - 6, 6, 3, '#b5523b'); R(c, CX + 6, T - 6, 6, 1, '#d0705a');
  }

  function arm(c, pose, frame, o, col) {
    const sk = col.skin, ss = col.skinS;
    const fore = o.rolled ? sk : o.sl, foreS = o.rolled ? ss : o.slS;
    P(c, CX - 7, T, o.sl); P(c, CX + 6, T, o.slS);
    if (o.puff) { R(c, CX - 9, T + 1, 3, 3, o.sl); R(c, CX + 6, T + 1, 3, 3, o.slS); }
    const hand = (x, y) => { R(c, x, y, 2, 2, sk); P(c, x + 1, y + 1, ss); };
    if (pose === 'work') {
      R(c, CX - 8, T + 1, 2, 6, o.sl); R(c, CX + 6, T + 1, 2, 6, o.slS);
      R(c, CX - 7, T + 7, 2, 1, fore); R(c, CX - 6, T + 8, 2, 1, fore);
      R(c, CX + 5, T + 7, 2, 1, foreS); R(c, CX + 4, T + 8, 2, 1, foreS);
      hand(CX - 5, T + 8 + frame); hand(CX + 3, T + 9 - frame);
    } else if (pose === 'rest') {
      R(c, CX - 8, T + 1, 2, 5, o.sl); R(c, CX + 6, T + 1, 2, 5, o.slS);
      R(c, CX - 7, T + 6, 3, 2, fore); R(c, CX + 4, T + 6, 3, 2, foreS);
    } else if (pose === 'read') {
      R(c, CX - 8, T + 1, 2, 7, o.sl); R(c, CX + 6, T + 1, 2, 7, o.slS);
    } else {
      R(c, CX - 8, T + 1, 2, 9, o.sl); R(c, CX - 8, T + 6, 2, 4, fore); R(c, CX - 8, T + 9, 2, 1, o.cuff);
      hand(CX - 8, T + 10);
      if (pose !== 'input') { R(c, CX + 6, T + 1, 2, 9, o.slS); R(c, CX + 6, T + 6, 2, 4, foreS); R(c, CX + 6, T + 9, 2, 1, o.cuff); hand(CX + 6, T + 10); }
    }
  }

  const personCache = new Map();
  // pose: work | rest | read | input | idle;  frame: 0/1;  wizard: Zauberhut in der Magierstube
  function person(look, age, pose, frame, closed, wizard) {
    const key = look.id + ':' + age + ':' + pose + ':' + frame + ':' + (closed ? 1 : 0) + ':' + (wizard ? 1 : 0);
    if (personCache.has(key)) return personCache.get(key);
    const [cv, c] = layer(SW, SH);
    const col = colorsOf(look, age), sk = col.skin, ss = col.skinS;
    const acc = look.acc;
    if (acc.includes('backpack')) backpackOn(c);
    hairBack(c, look.hair, col);
    R(c, CX - 2, HY + 12, 4, 2, ss);
    const o = bodyOn(c, look, col);
    if (acc.includes('backpack') && look.outfit !== 'overalls') { R(c, CX - 5, T, 1, 9, LEATHER[0]); R(c, CX + 4, T, 1, 9, LEATHER[1]); }
    arm(c, pose, frame, o, col);
    HEAD.forEach(([dx, w], j) => R(c, CX + dx, HY + j, w, 1, sk));
    R(c, CX + 5, HY + 3, 1, 7, ss); R(c, CX + 4, HY + 10, 2, 1, ss); R(c, CX + 2, HY + 11, 2, 1, ss); R(c, CX - 3, HY + 12, 6, 1, ss);
    P(c, CX - 8, HY + 7, sk); P(c, CX - 8, HY + 8, ss); P(c, CX + 7, HY + 7, ss); P(c, CX + 7, HY + 8, ss);
    const blush = mix(sk, '#ff6a5a', .3);
    R(c, CX - 6, HY + 9, 2, 1, blush); R(c, CX + 4, HY + 9, 2, 1, blush);
    if (acc.includes('freckles')) { const f = mix(sk, '#8a4a2a', .4); P(c, CX - 5, HY + 9, f); P(c, CX - 3, HY + 9, f); P(c, CX + 2, HY + 9, f); P(c, CX + 4, HY + 9, f); }
    const sip = pose === 'rest' && frame === 1;
    eyes(c, closed || sip, pose);
    if (!sip) R(c, CX - 1, HY + 10, 2, 1, mix(ss, '#7a3020', pose === 'input' ? .55 : .35));
    if (pose === 'input') P(c, CX - 1, HY + 11, mix(ss, '#7a3020', .4));
    if (acc.includes('beard')) {
      const h = col.hair, s = col.hairS;
      R(c, CX - 7, HY + 7, 1, 3, h); R(c, CX + 6, HY + 7, 1, 3, s);
      R(c, CX - 6, HY + 10, 4, 1, h); R(c, CX + 1, HY + 10, 5, 1, s); R(c, CX - 5, HY + 11, 10, 1, h); R(c, CX - 3, HY + 12, 6, 1, s);
      R(c, CX - 2, HY + 9, 4, 1, h);
    }
    const hatCol = wizard ? (look.hat || look.main) : look.hat;
    const hatKind = wizard ? 'wizard' : acc.includes('wizard') ? 'wizard' : acc.includes('straw') ? 'straw' : look.hair === 'beanie' ? 'beanie' : null;
    hairFront(c, hatKind === 'beanie' || (wizard && look.hair === 'beanie') ? 'beanie' : look.hair, col);
    if (acc.includes('glasses')) glassesOn(c);
    if (acc.includes('headphones') && hatKind !== 'wizard') headphonesOn(c, look.main);
    if (acc.includes('scarf')) scarfOn(c, col);
    if (hatKind === 'wizard') wizardOn(c, hatCol || '#7b4b2c');
    else if (hatKind === 'straw') strawOn(c);
    else if (hatKind === 'beanie') beanieOn(c, look.hat || look.second);
    // Vordergrund: Tasse, Buch, erhobener Arm
    const hand = (x, y) => { R(c, x, y, 2, 2, sk); P(c, x + 1, y + 1, ss); };
    if (pose === 'rest') {
      const my = sip ? T - 3 : T + 2;
      R(c, CX - 3, my, 6, 6, CREAM); R(c, CX - 3, my, 6, 1, '#fffaf0'); R(c, CX - 2, my, 4, 1, '#6a3a24');
      R(c, CX - 3, my + 3, 6, 1, look.main); R(c, CX + 2, my + 1, 1, 5, '#d8c8a8');
      if (sip) { R(c, CX - 7, T + 1, 3, 3, o.sl); R(c, CX + 4, T + 1, 3, 3, o.slS); hand(CX - 5, my + 2); hand(CX + 3, my + 2); }
      else { hand(CX - 5, my + 2); hand(CX + 3, my + 2); }
    }
    if (pose === 'read') {
      const cover = mix(look.main, '#5a2018', .45);
      R(c, CX - 7, T + 3, 14, 7, cover); R(c, CX - 6, T + 3, 6, 5, '#f6ead0'); R(c, CX, T + 3, 6, 5, '#e6d6b4');
      for (const y of [T + 4, T + 6]) { R(c, CX - 5, y, 4, 1, '#bfae8c'); R(c, CX + 1, y, 4, 1, '#b3a07c'); }
      if (frame) { R(c, CX, T + 1, 4, 3, '#f6ead0'); P(c, CX + 3, T + 2, '#d9cba8'); }
      hand(CX - 8, T + 6); hand(CX + 6, T + 6);
    }
    if (pose === 'input') {
      R(c, CX + 6, T, 2, 2, o.slS); R(c, CX + 7, T - 6, 2, 7, o.sl); R(c, CX + 8, T - 6, 1, 7, o.slS);
      hand(CX + 7 + frame, T - 8);
    }
    outline(c, SW, SH);
    personCache.set(key, cv);
    return cv;
  }

  // ---------- Katzen ----------
  const C = (name, description, f, s, b, e, n, pattern = null, more = {}) => ({ name, description, f, s, b, e, n, pattern, ...more });
  const CATS = [
    C('Mokka', 'schwarze Katze mit Glöckchen', '#2f2a36', '#221e28', '#3d3746', '#f2c14e', '#6a4a5a', null, { acc: 'collar', accCol: '#c8402f' }),
    C('Kürbis', 'rote Tigerkatze', '#e3893c', '#b8622a', '#f8dcb0', '#6aa84f', '#e07a7a', 'tabby'),
    C('Nebel', 'graue Katze', '#8e909c', '#6c6e7a', '#d0d2d8', '#e8b84a', '#d88a96'),
    C('Flocke', 'weisse Katze mit Schleife', '#f3efe8', '#d4cdc2', '#ffffff', '#5f95d6', '#f0a0a8', null, { acc: 'bow', accCol: '#e87a9a' }),
    C('Tupfen', 'Glückskatze', '#f3ece0', '#d4c8b6', '#ffffff', '#7bb35a', '#e89a9a', 'calico'),
    C('Zimt', 'braune Tigerkatze mit Halstuch', '#9a6a44', '#6e4628', '#dcb88e', '#8ab84a', '#d08a7a', 'tabby', { acc: 'bandana', accCol: '#4f7a3a' }),
    C('Chai', 'Siamkatze', '#efe2c8', '#cdb894', '#fbf3e2', '#5fa0e8', '#6a4a3a', 'points', { point: '#5a4032' }),
    C('Frack', 'Katze im Frack', '#2f2a36', '#221e28', '#f3efe8', '#8ac25a', '#e8a0a8'),
    C('Karamell', 'rot-weisse Katze', '#e39a52', '#b86e34', '#f8f2e8', '#c8a03a', '#e88a8a', 'bicolor'),
    C('Schildpatt', 'Schildpattkatze', '#3a2c2c', '#261c1c', '#5a3e34', '#e8a83a', '#8a5a5a', 'tortie'),
    C('Silber', 'silbern getigerte Katze', '#c4c8d0', '#8a909c', '#eef0f4', '#6aa86a', '#e0a0a8', 'tabby', { mark: '#5a606c' }),
    C('Vanille', 'cremefarbene Katze', '#f0d8b0', '#d0b088', '#fbf0dc', '#d8903a', '#e8a0a0'),
    C('Blau', 'Russisch Blau', '#7a8698', '#5c6878', '#9aa6b6', '#5ac87a', '#a07a88'),
    C('Schoko', 'schokobraune Katze', '#6a4232', '#4c2c20', '#8a5a44', '#e8b84a', '#9a6a5a'),
    C('Lavendel', 'fliederfarbene Katze mit Halsband', '#b8a8b8', '#968696', '#d8ccd8', '#e8a83a', '#e0a0b0', null, { acc: 'collar', accCol: '#3f7a7a' }),
    C('Leo', 'Bengalkatze mit Tupfen', '#d8a050', '#b07a34', '#f4dcb0', '#7ab84a', '#c87a6a', 'spots'),
    C('Bär', 'Maine-Coon mit Pinselohren', '#8a6440', '#5e4026', '#d8c0a0', '#d8a83a', '#b07a6a', 'tabby', { fluffy: true, tufts: true }),
    C('Wolke', 'flauschige Perserkatze', '#f4ece0', '#d8c8b4', '#ffffff', '#e8903a', '#e8a0a8', null, { fluffy: true }),
    C('Knopf', 'Faltohrkatze', '#9aa0aa', '#767c88', '#d8dce2', '#e8b84a', '#d890a0', null, { fold: true }),
    C('Pfirsich', 'Nacktkatze', '#e8c0a8', '#c89a84', '#f2d4c0', '#7ab8c8', '#d88a8a', 'sphynx'),
    C('Pünktchen', 'grau-weisse Katze', '#7e808c', '#5e606c', '#f6f2ea', '#e8c04a', '#e0a0a8', 'bicolor'),
    C('Socke', 'schwarze Katze mit Blesse', '#2f2a36', '#221e28', '#f3efe8', '#e8b84a', '#e8a0a8', 'blaze'),
    C('Seide', 'Ragdoll mit weissen Pfoten', '#efe4d0', '#cdbca0', '#fbf6ec', '#4a8ae8', '#c88a7a', 'points', { point: '#7a6250', mitts: true, fluffy: true }),
    C('Stern', 'weisse Katze mit zwei Augenfarben', '#f3efe8', '#d4cdc2', '#ffffff', '#5f95d6', '#f0a0a8', null, { e2: '#e8a83a', acc: 'bow', accCol: '#7a9ad8' })
  ];
  const catAppearances = CATS.map(({ name, description }) => ({ name, description }));
  const CAT_SIT = [
    '..f.........f..',
    '..ff.......ff..',
    '..fpf.....fpf..',
    '..fffffffffff..',
    '.fffffffffffff.',
    '.fffeefffeefff.',
    '.fffeefffeefff.',
    '.fffffbnbfffff.',
    '..fffbbbbbfff..',
    '...fffffffff...',
    '..fffbbbbbfff..',
    '.ffffbbbbbffff.',
    '.ffffbbbbbffff.',
    '.ffffbbbbbffff.',
    '.ffbbfffffbbff.',
    '.fffffffffffff.'
  ];
  const CW = 28, CH = 24, CCX = 13, CBY = 23;
  const catCache = new Map();
  const TORTIE = ['#d8783a', '#e8b070'];
  function catSprite(i, pose, frame, closed) {
    const key = i + ':' + pose + ':' + frame + ':' + (closed ? 1 : 0);
    if (catCache.has(key)) return catCache.get(key);
    const k = CATS[i], [cv, c] = layer(CW, CH);
    const patch = '#e08a3c', dark = '#3a3036', point = k.point || '#5a4032', mark = k.mark || k.s;
    if (pose === 'sleep') {
      const by = CBY - 4, br = frame ? 5 : 4, rx = k.fluffy ? 10 : 9;
      ell(c, CCX + 1, by, rx, br, k.f); ell(c, CCX + 3, by + 1, 6, br - 2, k.b === k.f ? k.s : mix(k.f, k.b, .5));
      ell(c, CCX - 5, by - 1, 4, 3, k.f);
      sprite(c, CCX - 9, by - 6, k.fold ? ['.......', '.......', 'ff...ff'] : ['f.....f', 'ff...ff', 'fp...pf'], { f: k.pattern === 'points' ? point : k.f, p: '#e8a0a0' });
      R(c, CCX - 7, by - 1, 2, 1, INK); R(c, CCX - 4, by - 1, 2, 1, INK); P(c, CCX - 5, by + 1, k.n);
      for (let x = CCX - 6; x <= CCX + 9; x++) P(c, x, by + br - 1 + (x > CCX + 5 ? -(x - CCX - 5) : 0), k.s);
      line(c, CCX + 9, by + 1, CCX - 2, by + br, k.pattern === 'points' ? point : k.s, k.fluffy ? 3 : 2);
      if (k.pattern === 'tabby') for (let x = CCX - 1; x < CCX + 9; x += 3) R(c, x, by - br + 1, 1, 3, mark);
      if (k.pattern === 'spots') for (let x = CCX - 1; x < CCX + 9; x += 3) R(c, x, by - br + 2 + (x % 2), 2, 1, '#6a4220');
      if (k.pattern === 'calico') { ell(c, CCX + 4, by - 2, 3, 2, patch); ell(c, CCX - 5, by - 3, 2, 1, dark); }
      if (k.pattern === 'tortie') { ell(c, CCX + 4, by - 2, 3, 2, TORTIE[0]); ell(c, CCX - 1, by + 1, 2, 1, TORTIE[1]); P(c, CCX - 6, by - 2, TORTIE[0]); }
      if (k.pattern === 'points') { ell(c, CCX - 5, by, 2, 1, point); }
      if (k.pattern === 'bicolor' || k.pattern === 'blaze' || (k.b !== k.f && k.f === '#2f2a36')) ell(c, CCX - 5, by + 2, 2, 1, k.b);
      if (k.acc === 'collar') { R(c, CCX - 2, by - 3, 1, 4, k.accCol); P(c, CCX - 2, by + 1, GOLD); }
      if (k.acc === 'bow') { R(c, CCX - 4, by - 6, 2, 2, k.accCol); R(c, CCX - 1, by - 6, 2, 2, k.accCol); }
    } else {
      const x0 = CCX - 7, y0 = CBY - 15;
      const tip = frame ? -1 : 1, tw = k.fluffy ? 3 : 2, tail = k.pattern === 'points' ? point : k.f;
      line(c, x0 + 13, y0 + 14, x0 + 16, y0 + 13, k.s, tw);
      line(c, x0 + 16, y0 + 13, x0 + 17, y0 + 9, tail, tw);
      line(c, x0 + 17, y0 + 9, x0 + 17 + tip, y0 + 6, tail, tw);
      if (k.pattern === 'tabby' || k.pattern === 'spots') { P(c, x0 + 17, y0 + 11, mark); P(c, x0 + 17 + tip, y0 + 7, mark); }
      sprite(c, x0, y0, CAT_SIT, { f: k.f, b: k.b, p: k.pattern === 'sphynx' ? '#f0a8a0' : '#e8a0a0', n: k.n, e: k.e });
      R(c, x0 + 12, y0 + 4, 1, 12, k.s); R(c, x0 + 13, y0 + 5, 1, 10, k.s);
      if (k.fluffy) {
        R(c, x0, y0 + 7, 1, 3, k.f); R(c, x0 + 14, y0 + 7, 1, 3, k.s); P(c, x0 - 1, y0 + 8, k.f); P(c, x0 + 15, y0 + 8, k.s);
        R(c, x0 - 1, y0 + 11, 1, 4, k.f); R(c, x0 + 15, y0 + 11, 1, 4, k.s);
        R(c, x0 + 3, y0 + 9, 9, 1, k.b); P(c, x0 + 4, y0 + 10, k.b); P(c, x0 + 10, y0 + 10, k.b);
      }
      if (k.pattern === 'tabby') {
        P(c, x0 + 6, y0 + 3, mark); P(c, x0 + 8, y0 + 3, mark); P(c, x0 + 7, y0 + 4, mark);
        for (const y of [y0 + 10, y0 + 12]) { R(c, x0 + 1, y, 2, 1, mark); R(c, x0 + 12, y, 2, 1, mark); }
        P(c, x0 + 2, y0 + 7, mark); P(c, x0 + 12, y0 + 7, mark);
      }
      if (k.pattern === 'spots') {
        P(c, x0 + 6, y0 + 3, '#6a4220'); P(c, x0 + 8, y0 + 3, '#6a4220');
        for (const [sx, sy] of [[2, 10], [3, 12], [12, 10], [11, 12], [2, 4], [11, 4], [1, 13], [13, 13]]) R(c, x0 + sx, y0 + sy, 2, 1, '#6a4220');
      }
      if (k.pattern === 'calico') {
        R(c, x0 + 2, y0 + 3, 4, 2, patch); R(c, x0 + 2, y0, 2, 3, patch);
        R(c, x0 + 10, y0 + 1, 3, 3, dark); R(c, x0 + 11, y0 + 10, 3, 3, dark); R(c, x0 + 1, y0 + 12, 3, 2, patch);
      }
      if (k.pattern === 'tortie') {
        R(c, x0 + 2, y0 + 3, 3, 2, TORTIE[0]); R(c, x0 + 10, y0 + 1, 2, 2, TORTIE[0]); R(c, x0 + 8, y0 + 4, 2, 1, TORTIE[1]);
        R(c, x0 + 1, y0 + 10, 3, 3, TORTIE[0]); R(c, x0 + 11, y0 + 12, 2, 2, TORTIE[1]); R(c, x0 + 6, y0 + 11, 2, 2, TORTIE[0]); P(c, x0 + 4, y0 + 7, TORTIE[0]);
      }
      if (k.pattern === 'points') {
        R(c, x0 + 2, y0, 2, 3, point); R(c, x0 + 11, y0, 2, 3, point);
        R(c, x0 + 5, y0 + 7, 5, 2, mix(point, k.f, .35)); P(c, x0 + 7, y0 + 7, point);
        if (!k.mitts) { R(c, x0 + 3, y0 + 14, 2, 1, point); R(c, x0 + 10, y0 + 14, 2, 1, point); }
      }
      if (k.mitts) { R(c, x0 + 3, y0 + 14, 2, 1, '#ffffff'); R(c, x0 + 10, y0 + 14, 2, 1, '#ffffff'); }
      if (k.pattern === 'bicolor') { R(c, x0 + 7, y0 + 4, 1, 3, k.b); R(c, x0 + 6, y0 + 7, 3, 1, k.b); }
      if (k.pattern === 'blaze') { R(c, x0 + 7, y0 + 2, 1, 5, k.b); R(c, x0 + 6, y0 + 6, 3, 2, k.b); }
      if (k.pattern === 'sphynx') {
        P(c, x0 + 6, y0 + 3, k.s); P(c, x0 + 8, y0 + 3, k.s); R(c, x0 + 6, y0 + 4, 3, 1, alpha(k.s, .7));
        P(c, x0 + 1, y0, k.f); P(c, x0 + 1, y0 + 1, k.f); P(c, x0 + 13, y0, k.f); P(c, x0 + 13, y0 + 1, k.f);
        R(c, x0 + 3, y0 + 1, 1, 2, '#f0a8a0'); R(c, x0 + 11, y0 + 1, 1, 2, '#f0a8a0');
        P(c, x0 + 3, y0 + 11, k.s); P(c, x0 + 11, y0 + 11, k.s);
      }
      if (k.fold) {
        c.clearRect(x0 + 1, y0, 13, 2);
        R(c, x0 + 2, y0 + 2, 3, 1, k.f); R(c, x0 + 10, y0 + 2, 3, 1, k.f); P(c, x0 + 2, y0 + 3, k.s); P(c, x0 + 12, y0 + 3, k.s);
      }
      if (k.tufts || pose === 'alert') { P(c, x0 + 2, y0 - 1, k.tufts ? k.s : k.f); P(c, x0 + 12, y0 - 1, k.tufts ? k.s : k.f); }
      if (k.tufts) { P(c, x0 + 2, y0 - 2, k.s); P(c, x0 + 12, y0 - 2, k.s); }
      if (closed) {
        R(c, x0 + 4, y0 + 5, 2, 2, k.f); R(c, x0 + 9, y0 + 5, 2, 2, k.f);
        R(c, x0 + 4, y0 + 6, 2, 1, INK); R(c, x0 + 9, y0 + 6, 2, 1, INK);
      } else {
        if (k.e2) R(c, x0 + 9, y0 + 5, 2, 2, k.e2);
        P(c, x0 + 4, y0 + 5, '#ffffff'); P(c, x0 + 9, y0 + 5, '#ffffff');
        P(c, x0 + 5, y0 + 6, INK); P(c, x0 + 10, y0 + 6, INK);
      }
      if (k.acc === 'collar') { R(c, x0 + 4, y0 + 9, 7, 1, k.accCol); P(c, x0 + 7, y0 + 10, GOLD); }
      if (k.acc === 'bandana') { const d = mix(k.accCol, '#ffffff', .35); R(c, x0 + 4, y0 + 9, 7, 1, k.accCol); R(c, x0 + 5, y0 + 10, 5, 1, k.accCol); R(c, x0 + 6, y0 + 11, 3, 1, k.accCol); P(c, x0 + 7, y0 + 12, k.accCol); P(c, x0 + 6, y0 + 10, d); P(c, x0 + 8, y0 + 10, d); }
      if (k.acc === 'bow') { const d = mix(k.accCol, INK, .3); R(c, x0 + 9, y0 + 1, 2, 2, k.accCol); R(c, x0 + 12, y0 + 1, 2, 2, k.accCol); R(c, x0 + 11, y0 + 1, 1, 2, d); }
      if (pose === 'paw' && frame) { // rechte Pfote hebt sich zum Wollknäuel
        R(c, x0 + 10, y0 + 14, 2, 1, k.f); R(c, x0 + 13, y0 + 10, 2, 2, k.mitts ? '#ffffff' : k.b); R(c, x0 + 12, y0 + 11, 1, 2, k.f);
      }
    }
    outline(c, CW, CH);
    catCache.set(key, cv);
    return cv;
  }
  function catFigure(c, x, base, i, status, t, seed) {
    const sleep = status === 'rest';
    const pose = sleep ? 'sleep' : status === 'work' ? 'paw' : status === 'input' ? 'alert' : 'sit';
    const frame = sleep ? (mod(t * .5 + seed, 2) < 1 ? 0 : 1) : pose === 'paw' ? Math.floor((t + seed) * 3) % 2 : mod(t * .7 + seed, 3) < .4 ? 1 : 0;
    const closed = sleep || mod(t + seed * 1.7, 4.4) < .16;
    const cv = catSprite(i, pose, frame, closed);
    c.drawImage(cv, Math.round(x - CCX), Math.round(base - CBY));
    if (pose === 'paw') { // Wollknäuel
      const bx = x + 11 + (frame ? 1 : 0), by = base - 3;
      const yarn = ['#c8503a', '#3f7a7a', '#d29a3c', '#7a4f9a'][mod(i, 4)];
      ell(c, bx, by, 3, 3, mix(yarn, INK, .5)); ell(c, bx, by, 2, 2, yarn); P(c, bx - 1, by - 1, mix(yarn, '#ffffff', .4)); line(c, bx - 2, by + 1, bx + 1, by - 2, mix(yarn, INK, .25));
      line(c, bx + 3, by + 2, bx + 8, by + 3, yarn);
    }
    const top = sleep ? base - 12 : base - 17;
    return { x, y: top + 4, top, sleep };
  }

  // ---------- Überlagerungen ----------
  function bubble(c, x, y) {
    sprite(c, x, y, ['.ooooooooo.', 'oyyyyyyyyyo', 'oyyyqqqyyyo', 'oyyqyyyqyyo', 'oyyyyyqqyyo', 'oyyyyqyyyyo', 'oyyyyyyyyyo',
      'oyyyyqyyyyo', '.ooooooooo.', '.oyo.......', '.oo........'], { o: INK, y: '#ffe6a8', q: '#b5523b' });
  }
  function marker(c, x, y, t) {
    sprite(c, x - 3, y + (mod(t * 2, 1) < .5 ? 0 : 1), ['ooooooo', 'oyyyyyo', '.oyyyo.', '..oyo..', '...o...'], { o: INK, y: '#ffd27a' });
  }
  function zzz(c, x, y, t, seed) {
    const ph = mod(t * .35 + seed, 1);
    if (ph > .7) return;
    sprite(c, x + Math.round(ph * 4), y - Math.round(ph * 8), ['zzz', '.z.', 'zzz'], { z: alpha('#fff4dc', .9 - ph) });
  }
  // Unteragenten: kleine schwarze Kätzchen neben dem Kopf (nach den Katzen-Stickern der Vorlage).
  function helperKittens(c, x, y, list, t, step) {
    list.slice(0, 3).forEach((h, i) => {
      const busy = h.status === 'work', ask = h.status === 'input';
      const bob = busy ? Math.round(Math.sin(t * 5 + i * 1.9) * 1.5) : ask ? Math.round(Math.sin(t * 9 + i)) : 1;
      const hx = Math.round(x + step * i), hy = Math.round(y + bob + (i % 2) * 3);
      ell(c, hx + 3, hy + 3, 5, 4, alpha(busy ? '#9ef0b0' : ask ? '#ffd36e' : '#cdbff0', .2));
      const shut = h.status === 'rest' || mod(t * 1.3 + i * .7, 3.5) < .12;
      sprite(c, hx, hy, ['o.....o', 'oo...oo', 'okkkkko', 'okkkkko', 'okkkkko', '.ooooo.'], { o: '#fff4dc', k: '#2a2430' });
      sprite(c, hx, hy, ['.......', '.k...k.', 'kkkkkkk', 'kekkkek', 'kkkkkkk', '.kk.kk.'], { k: '#2a2430', e: shut ? '#2a2430' : busy ? '#ffd65a' : ask ? '#ffb05a' : '#cdbff0' });
      if (shut) { P(c, hx + 1, hy + 3, '#8a7a90'); P(c, hx + 5, hy + 3, '#8a7a90'); }
      if (busy && mod(t * 4 + i, 1) < .5) P(c, hx + 7, hy + 4, '#2a2430');
      if (ask) R(c, hx + 3, hy - 4, 1, 2, '#ffd36e');
    });
    if (list.length > 3) { const px = x + step * 3 + (step < 0 ? 4 : 0); R(c, px, y + 3, 3, 1, CREAM); R(c, px + 1, y + 2, 1, 3, CREAM); }
  }

  // ---------- Welten ----------
  const SEATS = [[232, 110], [142, 110], [322, 110], [187, 148], [277, 148], [52, 110], [412, 110], [97, 148], [367, 148], [457, 148]];
  const SHARED = {
    gpt: [[120, 110], [44, 110], [196, 110], [82, 148], [158, 148]],
    claude: [[360, 110], [284, 110], [436, 110], [322, 148], [398, 148]]
  };
  const NIGHT = { time: 'abend', weather: 'sonne' };
  function shadow(c, x, y, w) { ell(c, x, y, Math.round(w / 2), 1, alpha('#140a08', .3)); }
  const ROOMS = {};

  // Gemeinsame Tische und Stühle
  function laptopBack(c, x, y, on, t, open = true) { // x = linke Kante, y = Tischfläche
    if (!open) { R(c, x - 1, y - 2, 14, 2, INK); R(c, x, y - 2, 12, 1, '#8a8c96'); return; }
    R(c, x - 1, y - 11, 14, 11, INK); R(c, x, y - 10, 12, 9, '#9a9ca6'); R(c, x, y - 10, 12, 1, '#c0c2ca'); R(c, x + 10, y - 9, 2, 8, '#7e808c');
    ell(c, x + 6, y - 6, 1, 1, on ? alpha('#fff6d8', .7 + .3 * Math.sin(t * 3)) : '#b8bac2');
    R(c, x - 1, y - 1, 14, 1, '#5a5c66');
  }
  function deskFront(c, x, y, wood, dark, w = 44) {
    const l = x - w / 2;
    shadow(c, x, y, w + 2);
    R(c, l + 2, y - 12, 3, 12, INK); R(c, l + w - 5, y - 12, 3, 12, INK); R(c, l + 3, y - 12, 1, 11, dark); R(c, l + w - 4, y - 12, 1, 11, dark);
    R(c, l, y - 16, w, 8, INK);
    R(c, l + 1, y - 15, w - 2, 2, mix(wood, '#ffe8c8', .18)); R(c, l + 1, y - 13, w - 2, 4, wood); R(c, l + 1, y - 10, w - 2, 1, dark);
    R(c, l + 1, y - 15, w - 2, 1, mix(wood, '#ffe8c8', .3));
    R(c, l + w / 2 - 4, y - 12, 8, 1, mix(dark, INK, .3)); P(c, l + w / 2, y - 11, GOLD);
  }
  function officeChair(c, x, y, col = '#3f5a52') {
    R(c, x - 11, y - 37, 22, 20, INK); R(c, x - 10, y - 36, 20, 19, col); R(c, x - 10, y - 36, 20, 1, mix(col, '#ffffff', .2));
    R(c, x + 7, y - 35, 3, 18, mix(col, INK, .25)); R(c, x - 10, y - 36, 1, 19, mix(col, '#ffffff', .1));
  }
  function mugOnDesk(c, x, y, t, seed, col = CREAM) { cup(c, x, y - 6, col); steam(c, x + 1, y - 8, t, seed); }

  // Abendbüro (office): Backsteinloft mit Fabrikfenstern, Hängelampen und Pflanzen.
  ROOMS.office = {
    baked: NIGHT, atmo: { top: 10, bottom: 62, sun: [400, 26] },
    windows: [[46, 12, 96, 50], [192, 12, 96, 50], [338, 12, 96, 50]],
    scenery: 'city', sceneryArea: [0, 12, W, 50],
    beams: [[46, 62, 96], [192, 62, 96], [338, 62, 96]],
    lamps: () => [[167, 34, 16, 10], [313, 34, 16, 10], [20, 34, 12, 8], [460, 34, 12, 8]],
    accent: '#ffd27a',
    room(c) {
      wallBricks(c, 0, 0, W, FLOOR, ['#8a4632', '#7e3f2c', '#93503a', '#733a28', '#86442f'], '#4e2a1e', 11, 5, 3);
      upperShade(c, .22, '#1a0c08');
      const top = -TOP; // Decke
      for (let j = 0; j < 14; j++) R(c, 0, top + 5 + j, W, 1, alpha('#1a0c08', .34 - j * .024));
      R(c, 0, top, W, 5, '#2a1812'); R(c, 0, top + 5, W, 1, '#4a2c20');
      for (let x = 20; x < W; x += 60) { P(c, x, top + 2, '#6a4a3a'); }
      // Hohe Wand: Wanduhr über dem mittleren Fenster
      if (TOP >= 24) wallClock(c, 240, Math.round((14 - TOP) / 2), 8);
      // Holzvertäfelung unten und Fensterbank
      R(c, 0, 64, W, FLOOR - 64, '#4a2c1e'); R(c, 0, 64, W, 1, '#2a1812');
      for (let x = 4; x < W; x += 30) { R(c, x, 69, 25, 14, '#55331f'); R(c, x, 69, 25, 1, '#6a4430'); R(c, x + 24, 69, 1, 14, '#3a2216'); }
      R(c, 0, 61, W, 3, '#7a4a30'); R(c, 0, 61, W, 1, '#9a6a48'); R(c, 0, 64, W, 1, '#2a1812');
      // Lichtkegel der Lampen
      for (const lx of [167, 313]) { cone(c, lx, 37, 48, 10, 46, '#ffd890', .16); }
      for (const lx of [20, 460]) cone(c, lx, 33, 26, 8, 30, '#ffd890', .12);
      // Pflanzen in den Ecken
      plant(c, 22, FLOOR - 2, 'monstera', 3); plant(c, 459, FLOOR - 2, 'monstera', 8);
      // Regal links und rechts oben
      R(c, 2, 24, 36, 3, '#5a3622'); R(c, 2, 24, 36, 1, '#7a4a30'); books(c, 5, 24, 18, 4); plant(c, 31, 24, 'bush', 2);
      R(c, 442, 24, 36, 3, '#5a3622'); R(c, 442, 24, 36, 1, '#7a4a30'); cup(c, 446, 18); cup(c, 454, 18, '#c8763a'); books(c, 462, 24, 14, 9);
      // Bilder zwischen den Fenstern
      frame(c, 151, 44, 14, 12, '#6a4430', '#d8a868'); R(c, 154, 50, 8, 3, '#7a8a5a'); ell(c, 159, 48, 1, 1, '#f2e2b0');
      frame(c, 297, 44, 14, 12, '#6a4430', '#3f5a6a'); R(c, 300, 51, 8, 2, '#c8763a'); P(c, 303, 48, '#f2e2b0');
      planks(c, FLOOR, '#6a4030', '#4a2a1e', 6, 4);
      for (const lx of [167, 313]) lightPool(c, lx, 100, 46, 7, '#ffcf7a', .22);
      R(c, 0, FLOOR, W, 1, '#2a1812');
      lowerShade(c, .2);
    },
    holes(c) { for (const [x, y, w, h] of this.windows) c.clearRect(x, y, w, h); },
    frames(c) {
      const st = '#2c2422', hi = '#4a3e3a';
      for (const [x, y, w, h] of this.windows) {
        R(c, x - 3, y - 3, w + 6, 3, st); R(c, x - 3, y + h, w + 6, 1, st); R(c, x - 3, y, 3, h, st); R(c, x + w, y, 3, h, st);
        for (let k = 1; k < 4; k++) R(c, x + Math.round(w * k / 4) - 1, y, 2, h, st);
        for (let k = 1; k < 3; k++) R(c, x, y + Math.round(h * k / 3) - 1, w, 2, st);
        R(c, x - 3, y - 3, w + 6, 1, hi);
      }
      // Dinge auf der Fensterbank (vor dem Glas)
      plant(c, 60, 61, 'bush', 1); books(c, 100, 61, 14, 6);
      R(c, 236, 55, 12, 6, '#3a2a24'); R(c, 237, 56, 10, 4, '#d8c8a8');
      plant(c, 420, 61, 'trail', 6);
      hangingPlant(c, 434, 0, 18, 7, -TOP);
      for (const lx of [167, 313]) pendant(c, lx, -TOP, 36);
      for (const lx of [20, 460]) pendant(c, lx, -TOP, 32, '#5a6a52');
    },
    fx(c, t) {
      for (const lx of [167, 313, 20, 460]) ell(c, lx, lx === 167 || lx === 313 ? 38 : 34, 6, 3, alpha('#ffe2a0', .12 + .04 * Math.sin(t * 3 + lx)));
    },
    chair(c, x, y) { officeChair(c, x, y, '#3f5a52'); },
    desk(c, x, y, occ, status, t, seed) {
      deskFront(c, x, y, '#a8703f', '#6b4428');
      if (!occ) return; // freie Plätze bleiben leer
      const top = y - 15;
      laptopBack(c, x - 17, top, occ && status === 'work', t, occ);
      if (!(occ && status === 'rest')) mugOnDesk(c, x + 9, top, t, seed, seed > 5 ? '#c8763a' : CREAM);
      if (occ && seed % 3 === 0) plant(c, x + 18, top, 'bush', seed);
    }
  };

  // Kleiner Messing-Kronleuchter mit Kerzen (x = Mitte, ceil = Decke, y = Unterkante)
  function chandelier(c, x, ceil, y) {
    R(c, x, ceil, 1, y - 9 - ceil, '#2a1a10');
    for (let j = ceil + 1; j < y - 9; j += 3) P(c, x, j, '#8a6a2e');
    R(c, x - 1, y - 9, 3, 2, '#8a6a2e');
    line(c, x, y - 6, x - 10, y - 3, '#8a6a2e'); line(c, x, y - 6, x + 10, y - 3, '#8a6a2e');
    R(c, x - 11, y - 3, 23, 2, '#a87a36'); R(c, x - 11, y - 3, 23, 1, '#d8a85a');
    R(c, x - 1, y - 7, 3, 7, '#8a6a2e'); P(c, x, y, '#6a4a22');
    for (const dx of [-10, -5, 5, 10]) { R(c, x + dx - 1, y - 4, 3, 1, '#8a6a2e'); R(c, x + dx, y - 8, 1, 4, '#efe2c8'); P(c, x + dx, y - 9, '#ffd65a'); }
  }
  // Unterkante des Kronleuchters: knapp über dem Fensterbogen, in sehr hohen Räumen etwas höher
  const LIB_CHANDELIER = () => Math.round(-4 - Math.max(0, TOP - 30) * .3);
  // Bibliothek (library): dunkles Holz, hohe Regale, Bogenfenster mit Mond, grüne Leselampen.
  ROOMS.library = {
    baked: NIGHT, atmo: { top: 8, bottom: 66, sun: [262, 26] },
    windows: [[196, 8, 88, 58]], scenery: 'hills', sceneryArea: [196, 8, 88, 58],
    beams: [[196, 66, 88]], workPose: 'read',
    // Kronleuchter über dem Fenster gibt es erst, wenn die Wand hoch genug ist (siehe room)
    lamps: () => [[186, 38, 10, 8], [294, 38, 10, 8], ...(TOP >= 22 ? [[240, LIB_CHANDELIER() - 6, 18, 8]] : [])],
    accent: '#ffe2a0',
    room(c) {
      R(c, 0, -TOP, W, FLOOR + TOP, '#3e261a');
      for (let x = 0; x < W; x += 16) R(c, x, -TOP, 1, FLOOR + TOP, '#342015');
      // Die hohen Regale wachsen bis unter die Decke: oben kommen ganze Fächer dazu (gleicher Abstand),
      // darüber ein Abschlussgesims; der Rest bis zur Decke ist Wand.
      const extra = Math.floor((TOP + 2) / 16), s0 = 2 - 16 * extra;
      const shelf = (x0, w, seed) => {
        if (TOP > 0) { R(c, x0 - 1, s0 - 3, w + 2, 3, INK); R(c, x0, s0 - 2, w, 2, '#5a3622'); R(c, x0, s0 - 2, w, 1, '#8a5a38'); }
        R(c, x0, s0, w, FLOOR - s0, INK); R(c, x0 + 1, s0 + 1, w - 2, FLOOR - s0 - 1, '#6a4026'); R(c, x0 + 4, s0 + 5, w - 8, FLOOR - s0 - 7, '#24140c');
        R(c, x0 + 1, s0 + 1, w - 2, 1, '#8a5a38');
        for (let k = -extra, sy = 22 - 16 * extra; sy < FLOOR - 2; sy += 16, k++) { books(c, x0 + 5, sy, w - 10, seed + k); R(c, x0 + 4, sy, w - 8, 3, '#6a4026'); R(c, x0 + 4, sy, w - 8, 1, '#8a5a38'); }
        for (let px = x0 + 58; px < x0 + w - 8; px += 58) R(c, px, s0 + 5, 3, FLOOR - s0 - 7, '#6a4026');
      };
      shelf(0, 178, 1); shelf(302, 178, 11);
      // Leiter: lehnt oben am Regal, bei höheren Regalen entsprechend länger
      const lx0 = 138 + (s0 - 2) * 12 / (FLOOR - 4);
      line(c, lx0, s0 + 2, 150, FLOOR, '#9a6a3a', 2); line(c, lx0 + 14, s0 + 2, 164, FLOOR, '#9a6a3a', 2);
      for (let k = Math.ceil((s0 - 2) / 11); k < 7; k++) { const y = 12 + k * 11, dx = (y - 4) * 12 / (FLOOR - 4); R(c, 140 + dx, y, 13, 1, '#7a4a2a'); }
      // Decke mit dunklem Gesims über den Regalen
      if (TOP > 0) { R(c, 0, -TOP, W, 2, '#1e100a'); R(c, 0, -TOP + 2, W, 1, '#4a2e1e'); upperShade(c, .2); }
      if (TOP >= 22) chandelier(c, 240, -TOP + 2, LIB_CHANDELIER());
      // Fensterlaibung und Lesebank
      R(c, 184, 4, 112, FLOOR - 4, '#4a2e1e');
      archRows(190, 2, 100, 68, (x, y, w) => R(c, x, y, w, 1, '#2e1a10'));
      R(c, 186, 68, 108, 18, '#5a3622'); R(c, 186, 68, 108, 2, '#8a5a38'); R(c, 186, 85, 108, 1, INK);
      R(c, 190, 64, 100, 5, '#b5523b'); R(c, 190, 64, 100, 1, '#d0705a');
      ell(c, 204, 62, 7, 4, '#3f7a7a'); ell(c, 204, 61, 5, 2, '#5a9a9a'); ell(c, 276, 62, 7, 4, '#d29a3c'); ell(c, 276, 61, 5, 2, '#e8b85a');
      for (let s = 0; s < 3; s++) R(c, 226, 61 - s * 2, 12 - s, 2, BOOKS[s * 3]);
      // Wandleuchten
      for (const lx of [186, 294]) {
        R(c, lx - 1, 40, 3, 6, '#b8863e'); R(c, lx - 3, 34, 7, 6, '#f2d890'); R(c, lx - 3, 34, 7, 1, '#fff2c0'); R(c, lx - 4, 33, 9, 1, '#8a6a2e');
        lightPool(c, lx, 37, 14, 14, '#ffd890', .2);
      }
      planks(c, FLOOR, '#5a3424', '#3e2216', 6, 2);
      lowerShade(c, .2);
      // Teppich unter beiden Platzreihen: wird mit der vorderen Reihe tiefer, die Ränder bleiben gleich breit
      const f = Math.round(FRONT / 2), ry = 130 + f;
      ell(c, 240, ry, 200, 26 + f, '#5a1e1e'); ell(c, 240, ry, 196, 24 + f, '#8a2e2a'); ell(c, 240, ry, 186, 20 + f, '#a8432f');
      ell(c, 240, ry, 176, 17 + f, '#8a2e2a'); ell(c, 240, ry, 170, 15 + f, '#9a3a2c');
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P(c, 240 + Math.cos(a) * 181, ry + Math.sin(a) * (18.5 + f), '#a47b43'); }
    },
    holes(c) { archRows(196, 8, 88, 58, (x, y, w) => c.clearRect(x, y, w, 1)); },
    frames(c) {
      const fr = '#2a160c';
      archRows(196, 8, 88, 58, (x, y, w) => { P(c, x, y, fr); P(c, x + w - 1, y, fr); });
      R(c, 239, 8, 2, 58, fr); R(c, 196, 36, 88, 2, fr); R(c, 196, 52, 88, 1, fr);
      R(c, 192, 66, 96, 2, '#7a4a30');
      plant(c, 212, 64, 'trail', 4); plant(c, 268, 64, 'bush', 5);
    },
    fx(c, t) {
      for (const lx of [186, 294]) ell(c, lx, 37, 5, 4, alpha('#fff2c0', .14 + .05 * Math.sin(t * 2.4 + lx)));
      if (TOP >= 22) { const y = LIB_CHANDELIER(); ell(c, 240, y - 8, 15, 6, alpha('#ffd890', .1 + .03 * Math.sin(t * 2.1))); }
    },
    chair(c, x, y) {
      R(c, x - 11, y - 36, 22, 20, INK); R(c, x - 10, y - 35, 20, 19, '#7a3a2a'); R(c, x - 10, y - 35, 20, 1, '#9a5a40');
      for (const bx of [x - 6, x, x + 6]) for (const by of [y - 31, y - 25]) P(c, bx, by, '#5a2a1e');
      R(c, x + 7, y - 34, 3, 18, '#5a2a1e');
    },
    desk(c, x, y, occ, status, t, seed) {
      deskFront(c, x, y, '#7a4a2c', '#4e2c1a');
      if (!occ) return; // freie Plätze bleiben leer
      const top = y - 15;
      // grüne Bankerlampe
      R(c, x + 12, top - 6, 1, 6, '#b8863e'); R(c, x + 9, top - 1, 7, 1, '#8a6a2e');
      R(c, x + 7, top - 10, 11, 4, '#2f6a4a'); R(c, x + 8, top - 11, 9, 1, '#3f8a5a'); R(c, x + 7, top - 6, 11, 1, '#fff2c0');
      lightPool(c, x + 12, top + 1, 12, 3, '#ffe2a0', .3);
      // Bücherstapel
      for (let s = 0; s < 3; s++) R(c, x - 18 + s, top - 2 - s * 2, 10 - s, 2, BOOKS[(seed * 3 + s) % BOOKS.length]);
      if (!occ || status !== 'work') { R(c, x - 6, top - 2, 11, 2, '#f6ead0'); R(c, x - 1, top - 2, 1, 2, '#c8b890'); }
      if (!(occ && status === 'rest')) mugOnDesk(c, x + 1, top, t, seed);
    }
  };

  // Katzencafé (cats): gemütliche Stube hinter einem grossen Schaufenster, draussen ein dunkler Wald.
  const CAR_COLS = ['#3f8a8a', '#d29a3c', '#b5402f', '#5a72a8', '#e8dcc4', '#6b7a3a', '#7a3f5a'];
  // Draussen vor dem Katzencafé: ein dunkler Wald. Weit hinten führt eine Strasse hindurch,
  // auf der ab und zu ein kleines Auto zwischen den Tannen fährt. Oben hängt Herbstlaub ins Bild.
  let catOutsideCv = null;
  function catOutside() {
    if (catOutsideCv) return catOutsideCv;
    const [cv, c] = layer();
    foliage(c, 124, 10, 34, 7, 12); foliage(c, 362, 11, 30, 8, 13); foliage(c, 250, 8, 20, 4, 14);
    catOutsideCv = cv;
    return cv;
  }
  const FOREST = { tag: ['#6e8a7c', '#41604f', '#24392d', '#8a8678'], daemmerung: ['#5c5672', '#38364e', '#1d1d2e', '#4c4858'], abend: ['#283048', '#171c2f', '#0b0e18', '#242838'] };
  const ROAD_Y = 52;
  function pine(c, x, base, h, col, snow) {
    for (let j = 0; j < h; j++) { const half = Math.floor((j + 2) / 2.6); R(c, x - half, base - h + j, half * 2 + 1, 1, col); }
    if (snow) { R(c, x, base - h, 1, 2, '#e8eef6'); for (let j = 5; j < h; j += 4) R(c, x - Math.floor((j + 2) / 2.6), base - h + j, Math.floor((j + 2) / 2.6) + 1, 1, '#e8eef6'); }
  }
  const forestCache = new Map();
  function forestLayers(sky) { // [hinter der Strasse, vor der Strasse]
    const key = sky.time + sky.weather;
    if (forestCache.has(key)) return forestCache.get(key);
    const grey = { regen: .25, unwetter: .38 }[sky.weather] || 0, snow = sky.weather === 'schnee';
    const [far, mid, near, road] = (FOREST[sky.time] || FOREST.abend).map(col => grey ? mix(col, '#4a4e5a', grey) : col);
    const x0 = 92, x1 = 388;
    const [bv, b] = layer(), [fv, f] = layer();
    for (let x = x0; x < x1; x++) { const y = Math.round(38 + Math.sin(x * .05) * 3 + Math.sin(x * .013 + 2) * 2); R(b, x, y, 1, ROAD_Y - y, far); }
    for (let x = x0 - 4, k = 0; x < x1 + 4; x += 4 + Math.floor(noise(k, 51) * 3), k++) pine(b, x, ROAD_Y - 1, 9 + Math.floor(noise(k, 52) * 8), mix(far, mid, .45), snow);
    for (let x = x0 - 6, k = 0; x < x1 + 6; x += 7 + Math.floor(noise(k, 53) * 5), k++) pine(b, x, ROAD_Y, 13 + Math.floor(noise(k, 54) * 9), mid, snow);
    R(b, x0, ROAD_Y, x1 - x0, 2, snow ? '#d8dee8' : road); R(b, x0, ROAD_Y + 2, x1 - x0, 12, near);
    // Vorne einzelne hohe Tannen mit Lücken, durch die man das Auto sieht
    for (let x = x0 + 4, k = 0; x < x1; x += 20 + Math.floor(noise(k, 55) * 26), k++) pine(f, x, 66, 26 + Math.floor(noise(k, 56) * 16), near, snow);
    for (let x = x0; x < x1; x++) { const h = 3 + Math.round(Math.max(0, Math.sin(x * .21) + Math.sin(x * .07 + 1)) * 2); R(f, x, 64 - h, 1, h, near); }
    const out = [bv, fv];
    forestCache.set(key, out);
    return out;
  }
  const miniCarCache = new Map();
  function miniCar(col, dir) { // klein, weit weg; Räder auf Zeile 6
    const key = col + dir;
    if (miniCarCache.has(key)) return miniCarCache.get(key);
    const [cv, c] = layer(14, 8);
    R(c, 1, 3, 12, 3, col); R(c, 3, 1, 7, 2, col); R(c, 4, 2, 2, 1, '#bcd4de'); R(c, 7, 2, 2, 1, '#a8c4d0'); R(c, 1, 5, 12, 1, mix(col, INK, .35));
    R(c, 3, 6, 2, 1, '#1e1a1e'); R(c, 9, 6, 2, 1, '#1e1a1e'); P(c, 12, 3, '#fff2c0'); P(c, 1, 3, '#d84a3a');
    let out = cv;
    if (dir < 0) { const [mv, m] = layer(14, 8); m.scale(-1, 1); m.drawImage(cv, -14, 0); out = mv; }
    miniCarCache.set(key, out);
    return out;
  }
  // Dicker, gepolsterter Sessel (x = Mitte, y = Boden): runde Rückenlehne mit Knöpfen, Rollarmlehnen, Kissen, Karodecke
  function armchair(c, x, y) {
    const v = '#3f6a68', vd = '#2e504e', vl = '#5a8a86';
    archRows(x - 25, y - 56, 50, 34, (rx, ry, w) => R(c, rx - 1, ry - 1, w + 2, 1, INK));
    archRows(x - 25, y - 56, 50, 34, (rx, ry, w) => R(c, rx, ry, w, 1, ry < y - 50 ? vl : v));
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { P(c, x - 12 + k * 12 + j * 6 - 3, y - 46 + j * 8, vd); }
    R(c, x - 22, y - 28, 44, 3, vd);
    for (const s of [-1, 1]) { // Rollarmlehnen
      const ax = x + s * 25;
      R(c, ax - 10, y - 34, 20, 32, INK); R(c, ax - 9, y - 33, 18, 31, v); R(c, ax + (s > 0 ? 5 : -9), y - 33, 4, 31, vd);
      ell(c, ax, y - 34, 10, 5, INK); ell(c, ax, y - 34, 9, 4, vl); ell(c, ax, y - 34, 4, 2, v); P(c, ax, y - 34, vd);
    }
    R(c, x - 16, y - 27, 32, 9, INK); R(c, x - 15, y - 26, 30, 7, vl); R(c, x - 15, y - 26, 30, 1, '#7aa8a2');
    R(c, x - 16, y - 18, 32, 16, INK); R(c, x - 15, y - 17, 30, 15, v); R(c, x - 15, y - 17, 30, 1, vl); R(c, x - 15, y - 4, 30, 2, vd);
    for (const lx of [x - 32, x + 29]) { R(c, lx, y - 2, 4, 3, INK); R(c, lx + 1, y - 2, 2, 2, '#8a5a34'); }
    ell(c, x - 6, y - 32, 8, 6, INK); ell(c, x - 6, y - 32, 7, 5, '#e8d4a8'); ell(c, x - 8, y - 34, 3, 1, '#f6e8c8'); P(c, x - 6, y - 32, '#c8b080');
    // Karodecke locker über die rechte Armlehne gelegt: liegt auf der Rolle und fällt vorne in Falten herab
    const [bv, b] = layer(40, 50), ox = x + 5, oy = y - 46, cx = 20; // Armlehne liegt lokal bei x 20, Rolle bei y 12
    const hem = xx => 37 + Math.round(Math.sin(xx * .9) * 1.2 + (xx - cx) * .12);
    ell(b, cx, 12, 11, 5, '#a8402e');
    for (let xx = cx - 11; xx <= cx + 11; xx++) R(b, xx, 12, 1, hem(xx) - 12, '#a8402e');
    for (let xx = cx - 12; xx <= cx + 12; xx += 24) R(b, xx, 30, 1, hem(xx) - 30, '#a8402e');
    atop(b, () => {
      for (let yy = 4; yy < 50; yy += 10) R(b, 0, yy, 40, 1, '#b06b3c');
      for (let xx = cx - 9; xx < 40; xx += 10) R(b, xx, 0, 1, 50, '#783526');
      for (const fx of [cx - 4, cx + 5]) R(b, fx, 16, 2, 30, alpha('#2a0e0a', .3));
      R(b, cx - 11, 14, 2, 36, alpha('#2a0e0a', .35));
      ell(b, cx - 2, 9, 7, 2, alpha('#fff0d8', .2));
    });
    outline(b, 40, 50);
    for (let xx = cx - 10; xx <= cx + 10; xx += 2) P(b, xx, hem(xx) + 2, '#d8a84a');
    c.drawImage(bv, ox, oy);
  }
  // Kaminfeuer: flackernde Flammen über Holzscheiten, Funken und warmer Schein auf Boden und Wand
  function hearthFire(c, x, base, t) {
    const fl = k => Math.sin(t * (2.2 + k * .3) + k * 1.7) * .6 + Math.sin(t * (1.3 + k * .2) + k) * .4; // langsam und weich
    const glow = .92 + .08 * fl(9);
    ell(c, x, base - 10, 34, 22, alpha('#ff8a30', .06 * glow)); ell(c, x, base - 8, 22, 14, alpha('#ffa040', .08 * glow));
    lightPool(c, x, base + 22, 70, 12, '#ffa850', .26 * glow); lightPool(c, x - 10, base + 40, 90, 14, '#ff9a40', .12 * glow);
    R(c, x - 18, base - 1, 36, 2, '#c8401e');
    for (let k = 0; k < 7; k++) {
      const fx = x - 15 + k * 5, h = 7 + Math.round(2 * fl(k)) + [0, 1, 3, 5, 3, 1, 0][k];
      for (let j = 0; j < h; j++) {
        const w = Math.max(1, Math.round((1 - j / h) * 3.6)), sway = Math.round(Math.sin(t * 2.4 + j * .45 + k) * (j / h));
        R(c, fx - w + sway, base - 2 - j, w * 2, 1, j < h * .35 ? '#ffe6a0' : j < h * .7 ? '#ffa848' : '#dc6430');
      }
    }
    for (let k = 0; k < 2; k++) { const ph = mod(t * .3 + k * .5, 1); P(c, x - 4 + k * 8 + Math.round(Math.sin(ph * 6 + k)), base - 12 - Math.round(ph * 10), alpha('#ffd27a', .8 * (1 - ph))); }
    // Holzscheite vor den Flammen
    R(c, x - 17, base - 1, 34, 4, INK); R(c, x - 16, base, 32, 2, '#6a3e22'); R(c, x - 16, base, 32, 1, '#8a5a34');
    for (const ex of [x - 17, x + 15]) { ell(c, ex, base + 1, 2, 2, INK); ell(c, ex, base + 1, 1, 1, '#c89060'); }
    line(c, x - 12, base - 4, x + 10, base + 1, '#4a2a16', 2); R(c, x - 18, base + 2, 36, 1, alpha('#ff7a2a', .5 * glow));
  }
  ROOMS.cats = {
    baked: { time: 'daemmerung', weather: 'sonne' }, atmo: { top: 10, bottom: 64, sun: [320, 30] },
    windows: [[92, 10, 296, 54]],
    beams: [[92, 64, 296]], cats: true,
    lamps: () => [[440, 72, 32, 18], [410, 27, 6, 5], [470, 27, 6, 5], [240, 12, 70, 6]],
    accent: '#ffd27a',
    outside(c, t, sky) {
      const [back, front] = forestLayers(sky);
      c.drawImage(back, 0, 0);
      // Ab und zu fährt weit hinten ein Auto durch den Wald, mal nach links, mal nach rechts.
      const period = 15, tt = t + 9, k = Math.floor(tt / period), ph = tt - k * period, speed = 26;
      const x0 = 80, span = 320;
      if (ph < span / speed) {
        const dir = noise(k, 3) > .5 ? 1 : -1, haze = (FOREST[sky.time] || FOREST.abend)[0];
        const col = mix(CAR_COLS[Math.floor(noise(k, 4) * CAR_COLS.length)], haze, sky.time === 'abend' ? .45 : sky.time === 'tag' ? .12 : .2);
        const x = Math.round(dir > 0 ? x0 + ph * speed : x0 + span - ph * speed);
        if (sky.time !== 'tag' || sky.weather === 'regen' || sky.weather === 'unwetter') {
          for (let i = 0; i < 20; i++) R(c, x + dir * (7 + i), ROAD_Y - 3 - Math.round(i * .06), 1, 1 + Math.round(i * .15), alpha('#fff2c0', .4 * (1 - i / 20)));
          P(c, x - dir * 7, ROAD_Y - 3, alpha('#ff5a4a', .8));
        }
        c.drawImage(miniCar(col, dir), x - 7, ROAD_Y - 7);
      }
      c.drawImage(front, 0, 0);
      c.drawImage(catOutside(), 0, 0);
    },
    room(c) {
      // Dunkle, warme Wände mit Muster, oben im Schatten
      R(c, 0, -TOP, W, FLOOR + TOP, '#6e3a2e');
      for (let x = 0; x < W; x += 12) R(c, x, -TOP, 1, FLOOR + TOP, '#68372c');
      upperShade(c, .3);
      for (let j = 0; j < 16; j++) R(c, 0, 4 + j - TOP, W, 1, alpha('#140806', .45 - j * .028));
      R(c, 0, -TOP, W, 4, '#1e100c');
      R(c, 0, 66, W, FLOOR - 66, '#3e2216'); R(c, 0, 66, W, 2, '#5e3824');
      for (let x = 4; x < W; x += 26) { R(c, x, 71, 21, 12, '#48291a'); R(c, x, 71, 21, 1, '#5a3622'); R(c, x + 20, 71, 1, 12, '#2a140c'); }
      // Fensterlaibung und Fensterbank
      R(c, 86, 4, 308, 62, '#3a2016');
      R(c, 84, 63, 314, 4, '#7a4a2e'); R(c, 84, 63, 314, 1, '#94603c'); R(c, 84, 67, 314, 1, '#1e100c');
      // Kamin rechts: Backsteinsims, Steineinfassung, Holzbalken als Sims
      wallBricks(c, 404, 0, 74, 86, ['#6e3426', '#642e22', '#78392a', '#5c2a20'], '#2e1610', 10, 5, 21); // bis zur Decke
      upperShade(c, .3, '#140806', 404, 74);
      for (let j = 0; j < 14; j++) R(c, 404, 4 + j - TOP, 74, 1, alpha('#140806', .4 - j * .028));
      R(c, 403, -TOP, 1, 86 + TOP, '#2e1610'); R(c, 478, -TOP, 1, 86 + TOP, '#2e1610');
      bricks(c, 410, 44, 58, 42, ['#7e6e60', '#746456', '#887868', '#6c5e52'], '#40342c', 9, 6, 22);
      R(c, 409, 44, 1, 42, INK); R(c, 468, 44, 1, 42, INK);
      archRows(418, 54, 42, 32, (x, y, w) => R(c, x - 1, y - 1, w + 2, 1, '#40342c'));
      archRows(418, 54, 42, 32, (x, y, w) => R(c, x, y, w, 1, y < 64 ? '#140a08' : '#1e100c'));
      for (let y = 66; y < 84; y += 5) R(c, 420, y, 38, 1, '#2a1610');
      // Sims mit Kerzen, Kürbis und kleiner Girlande
      R(c, 398, 37, 82, 1, INK); R(c, 398, 38, 82, 2, '#8a5634'); R(c, 400, 40, 78, 4, '#5e3620'); R(c, 400, 44, 78, 1, INK);
      for (const kx of [410, 470]) { R(c, kx - 2, 29, 5, 8, INK); R(c, kx - 1, 30, 3, 7, '#efe2c8'); R(c, kx + 1, 30, 1, 7, '#d4c4a4'); P(c, kx, 28, '#2a1a14'); }
      pumpkin(c, 430, 37, 4, '#b66b38');
      // Bilder mit Katzen über dem Sims
      const catPic = (x, y, w, h, bg, cat) => {
        frame(c, x, y, w, h, '#4e3020', bg);
        const cx = x + Math.floor(w / 2), cy = y + h - 5;
        ell(c, cx, cy, 4, 3, cat); R(c, cx - 4, cy - 5, 2, 2, cat); R(c, cx + 3, cy - 5, 2, 2, cat);
        P(c, cx - 2, cy - 1, '#f2c14e'); P(c, cx + 1, cy - 1, '#f2c14e');
      };
      catPic(429, 8, 22, 24, '#b89c7a', '#2f2a36');
      // Hohe Wand: Brett über dem Fenster (Katzensteg) mit Hängepflanze, Büchern und Körbchen, links ein Katzenbild
      if (TOP >= 26) {
        const sy = Math.round(-TOP * .45) + 6; // unter der Decke, über der Fensterlaibung
        R(c, 104, sy, 272, 3, INK); R(c, 105, sy, 270, 2, '#6a4026'); R(c, 105, sy, 270, 1, '#8a5a38');
        for (const bx of [124, 240, 356]) for (let j = 0; j < 5; j++) R(c, bx, sy + 3 + j, 5 - j, 1, j ? '#4a2c1c' : INK);
        plant(c, 140, sy, 'trail', 6); books(c, 168, sy, 34, 31); plant(c, 222, sy, 'bush', 4);
        // Weidenkorb mit Decke
        R(c, 302, sy - 7, 26, 7, INK); R(c, 303, sy - 6, 24, 6, '#9a6a3a'); for (let x = 305; x < 327; x += 3) R(c, x, sy - 6, 1, 6, '#7a4e2a');
        R(c, 303, sy - 6, 24, 1, '#c09058'); ell(c, 312, sy - 8, 6, 2, '#a8402e'); R(c, 308, sy - 9, 6, 1, '#c8603a');
        plant(c, 352, sy, 'bush', 9);
        catPic(22, sy - 10, 24, 20, '#7a8a6a', '#c88a4a');
      }
      // Holzstapel zwischen Fenster und Kamin
      for (const [lx, ly] of [[392, 82], [399, 82], [395, 76], [392, 70], [399, 70]]) { ell(c, lx, ly, 3, 3, INK); ell(c, lx, ly, 2, 2, '#b08050'); P(c, lx, ly, '#8a5a34'); }
      planks(c, FLOOR, '#4e2c20', '#341a12', 6, 5);
      // Kaminplatte auf dem Boden
      R(c, 398, 85, 82, 1, INK); R(c, 398, 86, 82, 5, '#6e6054'); R(c, 398, 86, 82, 1, '#8a7c6e'); R(c, 398, 91, 82, 1, INK);
      // Dicker Sessel links (steht auf dem Boden, deshalb nach den Dielen) und Näpfe daneben
      armchair(c, 42, 90);
      ell(c, 90, 93, 5, 2, INK); ell(c, 90, 92, 4, 1, '#3f7a7a'); ell(c, 90, 92, 2, 1, '#a8643a');
      lightPool(c, 240, 98, 40, 6, '#ffcf7a', .1);
      // Teppich unter beiden Kissenreihen: wird mit der vorderen Reihe tiefer, die Ränder bleiben gleich breit
      const f = Math.round(FRONT / 2), ry = 132 + f;
      ell(c, 240, ry, 200, 24 + f, '#3a1a24'); ell(c, 240, ry, 196, 22 + f, '#5e2c36'); ell(c, 240, ry, 184, 18 + f, '#74404a');
      ell(c, 240, ry, 172, 15 + f, '#5e2c36'); ell(c, 240, ry, 166, 13 + f, '#6a3440');
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P(c, 240 + Math.cos(a) * 178, ry + Math.sin(a) * (16.5 + f), '#997b61'); }
      // Ränder etwas dunkler, damit das Licht von Kamin und Fenster gemütlich wirkt
      for (let x = 0; x < 50; x++) R(c, x, -TOP, 1, H + TOP, alpha('#100604', .3 * (1 - x / 50)));
      for (let y = FLOOR; y < H; y++) R(c, 0, y, W, 1, alpha('#100604', .18 * (y - FLOOR) / (H - FLOOR)));
    },
    holes(c) { const [x, y, w, h] = this.windows[0]; c.clearRect(x, y, w, h); },
    frames(c) {
      const [x, y, w, h] = this.windows[0], fr = '#3a2418';
      R(c, x - 3, y - 3, w + 6, 3, fr); R(c, x - 3, y, 3, h, fr); R(c, x + w, y, 3, h, fr);
      for (let k = 1; k < 4; k++) R(c, x + Math.round(w * k / 4) - 1, y, 2, h, fr);
      R(c, x, y + 13, w, 2, fr);
      plant(c, 104, 63, 'trail', 2); pumpkin(c, 124, 63, 4);
      plant(c, 374, 63, 'bush', 5);
      hangingPlant(c, 70, 0, 18, 3, -TOP);
    },
    fx(c, t) {
      stringLights(c, 92, 8, 240, 8, 5, t, 1); stringLights(c, 240, 8, 388, 8, 5, t, 2);
      hearthFire(c, 439, 82, t);
      for (const kx of [410, 470]) { const f = .8 + .2 * Math.sin(t * 2.5 + kx) * Math.sin(t * 1.4 + kx); P(c, kx, 27, '#ffd65a'); P(c, kx, 26, alpha('#fff2b0', f)); ell(c, kx, 27, 4, 4, alpha('#ffc870', .12 * f)); }
    },
    chair(c, x, y, i) { // Kissen auf dem Boden
      const col = ['#b5402f', '#d09a3a', '#3f7a7a', '#7a3f5a'][mod(i, 4)];
      shadow(c, x, y + 1, 30);
      ell(c, x, y - 3, 14, 5, INK); ell(c, x, y - 3, 13, 4, mix(col, INK, .25)); ell(c, x, y - 4, 12, 3, col); ell(c, x - 3, y - 5, 5, 1, mix(col, '#ffffff', .2));
      P(c, x, y - 4, mix(col, INK, .4));
    }
  };

  // Kaffeebar (cafe): Backstein, COFFEE-Schild, Siebträger, Menütafel, Regen am Fenster.
  ROOMS.cafe = {
    baked: { time: 'abend', weather: 'regen' }, atmo: { top: 8, bottom: 50, sun: [340, 20] }, // Sonne rechts von beiden Fenstern: Licht fällt einheitlich nach links
    // Zwei Fenster: links hinter Siebträger und Mühle, rechts frei unter den Hängelampen (dort fährt der Zug gut sichtbar).
    windows: [[126, 8, 116, 42], [258, 8, 112, 42]], scenery: 'street', sceneryArea: [126, 8, 244, 42],
    beams: [[126, 50, 116], [258, 50, 112]], restPose: 'rest',
    lamps: () => [[276, 30, 14, 10], [316, 30, 14, 10], [356, 30, 14, 10]],
    accent: '#ffd27a',
    room(c) {
      wallBricks(c, 0, 0, W, FLOOR, ['#6e3a2a', '#64342a', '#7a432f', '#5a2f22', '#6a3828'], '#3e2018', 10, 5, 7);
      upperShade(c, .26);
      for (let j = 0; j < 12; j++) R(c, 0, 4 + j - TOP, W, 1, alpha('#140806', .38 - j * .03));
      R(c, 0, -TOP, W, 4, '#22120c');
      // Hohe Wand: Brett über dem COFFEE-Schild mit Kaffeedosen, Gläsern und einer Pflanze
      if (TOP >= 24) {
        const sy = Math.round(-TOP * .3) + 8; // knapp über dem Schild, unter der Lichterkette
        R(c, 12, sy, 96, 3, INK); R(c, 13, sy, 94, 2, '#6a4026'); R(c, 13, sy, 94, 1, '#8a5a38');
        for (const bx of [24, 92]) for (let j = 0; j < 5; j++) R(c, bx, sy + 3 + j, 5 - j, 1, j ? '#3a2014' : INK);
        for (let k = 0; k < 3; k++) { const bx = 20 + k * 11, col = ['#a8432f', '#3f6a5a', '#c8963a'][k]; R(c, bx, sy - 9, 9, 9, INK); R(c, bx + 1, sy - 8, 7, 8, col); R(c, bx + 1, sy - 8, 7, 1, mix(col, '#ffffff', .3)); R(c, bx + 2, sy - 5, 5, 3, '#e8dcc4'); }
        for (let k = 0; k < 2; k++) { const bx = 60 + k * 9; R(c, bx, sy - 8, 7, 8, alpha('#e8f0f0', .3)); R(c, bx + 1, sy - 4, 5, 4, ['#5a3020', '#c8843a'][k]); R(c, bx, sy - 9, 7, 1, '#8a8a90'); }
        plant(c, 94, sy, 'trail', 3);
      }
      // COFFEE-Schild
      frame(c, 14, 8, 92, 40, '#3a2216', '#4a2a1c');
      R(c, 18, 12, 84, 32, '#4e2e1e');
      const cx = 60;
      R(c, cx - 7, 16, 14, 10, '#e8c89a'); R(c, cx - 6, 17, 12, 8, '#4e2e1e'); R(c, cx - 6, 17, 12, 1, '#e8c89a');
      R(c, cx + 7, 18, 3, 1, '#e8c89a'); R(c, cx + 9, 18, 1, 4, '#e8c89a'); R(c, cx + 7, 21, 3, 1, '#e8c89a');
      R(c, cx - 9, 27, 18, 1, '#e8c89a');
      const coffee = t('KAFFEE');
      text(c, cx - Math.floor(textWidth(coffee, 2) / 2), 31, coffee, '#e8c89a', 2);
      // Menütafel
      frame(c, 382, 6, 86, 48, '#5a3622', '#2a2a26');
      const menu = t('MENÜ');
      text(c, 425 - Math.floor(textWidth(menu) / 2), 12, menu, '#e8dcc4');
      R(c, 400, 18, 50, 1, alpha('#e8dcc4', .4));
      for (let k = 0; k < 5; k++) { const y = 22 + k * 5; R(c, 390, y, 22 + (k * 7) % 14, 1, alpha('#e8dcc4', .75)); R(c, 446, y, 9, 1, alpha('#e8dcc4', .75)); for (let x = 414 + (k * 7) % 14; x < 444; x += 3) P(c, x, y, alpha('#e8dcc4', .3)); }
      R(c, 421, 47, 3, 1, '#e8a0a0'); R(c, 425, 47, 3, 1, '#e8a0a0'); R(c, 422, 48, 5, 1, '#e8a0a0'); R(c, 423, 49, 3, 1, '#e8a0a0'); P(c, 424, 50, '#e8a0a0');
      // Theke
      R(c, 0, 54, W, 3, INK); R(c, 0, 55, W, 2, '#8a5a38'); R(c, 0, 55, W, 1, '#a87448');
      R(c, 0, 57, W, FLOOR - 57, '#4a2a1a');
      for (let x = 2; x < W; x += 24) { R(c, x, 61, 20, 21, '#55321f'); R(c, x, 61, 20, 1, '#6a4430'); R(c, x + 19, 61, 1, 21, '#3a2014'); }
      R(c, 0, FLOOR - 2, W, 2, '#2a160c');
      // Kaffeesäcke, Glas mit Gebäck (Siebträger und Mühle stehen vor dem Fenster, siehe machine/frames)
      for (let k = 0; k < 2; k++) { const bx = 26 + k * 18; R(c, bx, 41, 11, 14, INK); R(c, bx + 1, 42, 9, 12, ['#c8a878', '#b8946a', '#d8b888'][k]); R(c, bx + 1, 42, 9, 2, '#8a6a4a'); ell(c, bx + 5, 48, 2, 2, '#5a3a2a'); }
      ell(c, 100, 47, 9, 7, alpha('#e8f0f0', .35)); R(c, 91, 53, 19, 2, '#c8b898'); for (let k = 0; k < 3; k++) ell(c, 95 + k * 5, 51, 2, 1, '#c8843a'); R(c, 99, 39, 2, 2, '#c8c8d0');
      for (let k = 0; k < 2; k++) { const bx = 426 + k * 22; R(c, bx, 40, 6, 14, INK); R(c, bx + 1, 42, 4, 12, ['#5a2a2a', '#3a5a3a', '#7a4a2a', '#4a3a5a'][k]); R(c, bx + 2, 37, 2, 4, INK); R(c, bx + 1, 46, 4, 3, '#e8dcc4'); }
      plant(c, 380, 54, 'snake', 2);
      planks(c, FLOOR, '#5a3424', '#3e2216', 6, 6);
      for (const lx of [276, 316, 356]) lightPool(c, lx, 96, 30, 5, '#ffcf7a', .2);
      lowerShade(c, .2);
    },
    holes(c) { for (const [x, y, w, h] of this.windows) c.clearRect(x, y, w, h); },
    frames(c) {
      const fr = '#2a160c';
      for (const [x, y, w, h] of this.windows) {
        R(c, x - 3, y - 3, w + 6, 3, fr); R(c, x - 3, y + h, w + 6, 2, fr); R(c, x - 3, y, 3, h, fr); R(c, x + w, y, 3, h, fr);
        for (let k = 1; k < 3; k++) R(c, x + Math.round(w * k / 3) - 1, y, 2, h, fr);
      }
      const [ox, oy] = this.windows[0];
      text(c, ox + 6, oy + 4, t('OFFEN'), alpha('#ffb860', .9));
      // Lichtkegel der Hängelampen fallen vor dem rechten Fenster
      for (const lx of [276, 316, 356]) cone(c, lx, 30, 30, 8, 30, '#ffd890', .17);
      hangingPlant(c, 120, 0, 18, 3, -TOP);
      for (const lx of [276, 316, 356]) pendant(c, lx, -TOP, 28, '#2a2626');
      plant(c, 250, 54, 'bush', 3); // zwischen den beiden Fenstern
      this.machine(c);
      // Tassen auf der Theke unter den Lampen (statt des alten Regals)
      for (let k = 0; k < 2; k++) cup(c, 286 + k * 64, 48, '#e8d8b8', true);
    },
    // Zug fährt draussen vorbei (wie im klassischen Regencafé): alle ~24 s, abwechselnd nach rechts und links.
    outside(c, t, sky) {
      const dark = sky.time === 'abend' ? .45 : sky.time === 'daemmerung' ? .22 : 0, lit = sky.time !== 'tag';
      R(c, 120, 47, 256, 1, alpha('#141420', .45)); // Gleis
      const period = 24, tt = t + 8, k = Math.floor(tt / period), ph = tt - k * period, speed = 64;
      const cars = 4, carW = 30, len = cars * carW, from = 120 - len, to = 376;
      if (ph * speed > to - from) return;
      const dir = k % 2 ? -1 : 1;
      const x0 = Math.round(dir > 0 ? from + ph * speed : to - len - ph * speed);
      const body = mix('#3f6a5a', '#141420', dark), roof = mix('#6a967c', '#141420', dark), band = mix('#e8d8b8', '#141420', dark);
      const pane = lit ? '#ffd98a' : mix('#b8c8d4', '#141420', dark);
      for (let i = 0; i < cars; i++) {
        const x = x0 + i * carW;
        R(c, x + 1, 38, carW - 2, 8, body); R(c, x + 2, 37, carW - 4, 1, roof); R(c, x + 1, 43, carW - 2, 1, band);
        for (let w = 0; w < 5; w++) R(c, x + 3 + w * 5, 39, 3, 3, lit && w % 2 ? '#ffcc88' : pane);
        R(c, x + 3, 46, carW - 6, 1, '#1e1e26'); P(c, x + 6, 47, '#1e1e26'); P(c, x + carW - 7, 47, '#1e1e26');
        if (i < cars - 1) R(c, x + carW - 1, 42, 2, 1, '#1e1e26');
      }
      const front = dir > 0 ? x0 + len - 2 : x0 + 1;
      R(c, front, 42, 1, 2, '#fff2c0');
      if (lit) for (let i = 0; i < 16; i++) R(c, front + dir * (2 + i), 42, 1, 2, alpha('#fff2c0', .3 * (1 - i / 16)));
    },
    // Siebträger und Mühle stehen auf der Theke VOR dem Fenster. Früher lagen sie dahinter und wurden vom
    // Fensterausschnitt verdeckt, nur Manometer und Dampf aus fx() blinkten frei im Fenster.
    machine(c) {
      R(c, 150, 32, 46, 23, INK); R(c, 151, 33, 44, 21, '#4a4a52'); R(c, 151, 33, 44, 2, '#6a6a74'); R(c, 151, 44, 44, 1, '#3a3a42');
      R(c, 155, 37, 10, 5, '#2e2e34'); ell(c, 160, 39, 2, 2, '#c8c8d0'); R(c, 181, 37, 10, 5, '#2e2e34'); ell(c, 186, 39, 2, 2, '#c8c8d0');
      R(c, 158, 45, 6, 2, '#2a2a30'); R(c, 182, 45, 6, 2, '#2a2a30'); R(c, 164, 45, 6, 1, '#2a2a30'); R(c, 188, 45, 6, 1, '#2a2a30');
      cup(c, 158, 49, '#f4e6cc', true); cup(c, 182, 49, '#f4e6cc', true);
      R(c, 152, 30, 42, 2, '#3a3a42'); for (let k = 0; k < 2; k++) cup(c, 157 + k * 24, 25, '#e8d8b8', false);
      R(c, 208, 36, 10, 18, INK); R(c, 209, 37, 8, 16, '#3a3a42'); R(c, 207, 30, 12, 7, '#6a4a2a'); R(c, 209, 31, 8, 5, '#3a2014'); R(c, 211, 47, 4, 4, '#2a2a30');
    },
    fx(c, t) {
      // Hohe Wand: Lichterkette in Bögen unter der Decke
      if (TOP >= 18) for (let k = 0; k < 4; k++) stringLights(c, k * 120, 6 - TOP, k * 120 + 120, 6 - TOP, 7, t, k + 3);
      for (const lx of [276, 316, 356]) ell(c, lx, 30, 6, 3, alpha('#ffe2a0', .12 + .04 * Math.sin(t * 3 + lx)));
      steam(c, 159, 47, t, 1); steam(c, 183, 47, t, 2);
      ell(c, 160, 39, 1, 1, Math.sin(t * 1.3) > 0 ? '#e8e8f0' : '#a8a8b0');
    },
    chair(c, x, y) { // Bugholzstuhl
      const w = '#5a3622', d = '#3a2216';
      R(c, x - 10, y - 33, 20, 3, INK); R(c, x - 9, y - 32, 18, 1, '#7a4a2c');
      R(c, x - 10, y - 30, 2, 14, INK); R(c, x + 8, y - 30, 2, 14, INK); R(c, x - 9, y - 30, 1, 13, w); R(c, x + 8, y - 30, 1, 13, d);
      for (const sx of [x - 5, x - 1, x + 3]) R(c, sx, y - 30, 1, 12, w);
    },
    desk(c, x, y, occ, status, t, seed) { // runder Cafétisch
      shadow(c, x, y, 26);
      R(c, x - 1, y - 12, 3, 11, INK); R(c, x, y - 12, 1, 10, '#3a3a42'); ell(c, x, y - 1, 7, 1, INK); R(c, x - 6, y - 2, 12, 1, '#4a4a52');
      ell(c, x, y - 14, 20, 3, INK); ell(c, x, y - 14, 19, 2, '#c89a6a'); R(c, x - 17, y - 15, 34, 1, '#e0b88a'); R(c, x - 18, y - 12, 36, 1, '#8a5a38');
      if (!occ) return; // freie Tische bleiben leer
      const top = y - 15;
      laptopBack(c, x - 17, top, status === 'work', t, occ);
      if (status !== 'rest') { R(c, x + 6, top, 9, 1, '#e8dcc4'); mugOnDesk(c, x + 8, top, t, seed, '#f4e6cc'); }
    }
  };

  // Magierstube (magic): warme Dachkammer mit Rundfenster, Rabe mit Laterne, Tränke und Kessel.
  const MAGIC_RUG_STARS = Array.from({ length: 10 }, (_, k) => [240 + (noise(k, 41) - .5) * 300, 128 + (noise(k, 42) - .5) * 32]);
  ROOMS.magic = {
    baked: NIGHT, atmo: { top: 10, bottom: 56, sun: [232, 24] },
    windows: [[218, 12, 44, 44]], beams: [[218, 56, 44]], workPose: 'read', hat: true,
    lamps: () => [[304, 44, 14, 12], [70, 26, 8, 6], [420, 16, 8, 6], [34, 80, 20, 10]],
    accent: '#ffd27a',
    room(c) {
      R(c, 0, 0, W, FLOOR, '#895330');
      vgrad(c, 0, 0, W, 30, '#5d3324', '#895330');
      for (let k = 0; k < 55; k++) P(c, noise(k, 61) * W, noise(k, 62) * FLOOR, noise(k, 63) > .5 ? '#935e3a' : '#814b2d');
      // Höhere Dachkammer: über dem Kehlbalken (y = -4..0) der Giebel, oben unter dem First dunkler
      if (TOP > 0) {
        vgrad(c, 0, -TOP, W, TOP - 4, '#3e2016', '#7a4a2c');
        for (let k = 0, n = Math.round(TOP * .65); k < n; k++) P(c, noise(k, 64) * W, -TOP + noise(k, 65) * (TOP - 4), noise(k, 66) > .5 ? '#86532f' : '#6e4026');
      }
      // Dachschrägen (laufen in höheren Welten bis unter den First weiter)
      for (let y = -TOP; y < 48; y++) { const w = Math.round(70 - y * 70 / 48); R(c, 0, y, w, 1, '#4a2614'); R(c, W - w, y, w, 1, '#4a2614'); }
      const rx = Math.round(74 * (50 + TOP) / 50);
      line(c, 0, 50, rx, -TOP, '#3a1e10', 4); line(c, W - rx, -TOP, W - 1, 50, '#3a1e10', 4);
      for (let y = 4 - 6 * Math.floor(TOP / 6); y < 44; y += 6) { const w = Math.round(70 - y * 70 / 48); R(c, 0, y, w, 1, '#3a1e10'); R(c, W - w, y, w, 1, '#3a1e10'); }
      // Fachwerk
      R(c, 0, 62, W, 4, '#3a1e10'); R(c, 0, 62, W, 1, '#5a3220');
      for (const px of [120, 360]) { R(c, px, 0, 5, 62, '#3a1e10'); R(c, px, 0, 1, 62, '#5a3220'); }
      if (TOP > 0) {
        // Kehlbalken über den Ständern, daran hängen die Kräuter; in der Mitte trägt ein Ständer den First
        R(c, 0, -4, W, 4, '#3a1e10'); R(c, 0, -4, W, 1, '#5a3220'); R(c, 0, -1, W, 1, '#2a140a');
        if (TOP >= 14) {
          R(c, 238, -TOP, 5, TOP - 4, '#3a1e10'); R(c, 238, -TOP, 1, TOP - 4, '#5a3220');
          if (TOP >= 30) for (const d of [-1, 1]) line(c, 240 + d * 4, -TOP + 12, 240 + d * 26, -6, '#3a1e10', 3);
        }
        R(c, 0, -TOP, W, 3, '#2a140a'); R(c, 0, -TOP + 3, W, 1, '#4a2614');
      }
      R(c, 0, 66, W, FLOOR - 66, '#5a2e18'); for (let x = 3; x < W; x += 9) R(c, x, 66, 1, FLOOR - 66, '#4a2412');
      // Trankregal links
      for (const sy of [36, 54]) {
        R(c, 18, sy, 92, 3, '#3a1e10'); R(c, 18, sy, 92, 1, '#6a4028');
        for (let k = 0; k < 6; k++) {
          const bx = 24 + k * 14, col = ['#5aa86a', '#a84a6a', '#4a7ab8', '#d8a83a', '#8a5ab8', '#c8603a'][(k + sy) % 6];
          const tall = noise(k, sy) > .5;
          if (tall) { R(c, bx + 1, sy - 9, 2, 3, mix(col, '#ffffff', .3)); R(c, bx, sy - 6, 4, 6, col); P(c, bx, sy - 6, mix(col, '#ffffff', .5)); R(c, bx + 1, sy - 10, 2, 1, '#8a5a32'); }
          else { R(c, bx + 1, sy - 6, 2, 2, mix(col, '#ffffff', .3)); ell(c, bx + 2, sy - 2, 2, 2, col); P(c, bx + 1, sy - 3, '#ffffff'); }
        }
      }
      // Kräuterbündel am Balken
      for (const hx of [150, 184, 338]) { R(c, hx, TOP ? 0 : 1, 1, TOP ? 7 : 6, '#6a4a2a'); for (let j = 0; j < 9; j++) R(c, hx - 2 + Math.round(noise(j, hx) * 2), 6 + j, 3 + (j > 3 ? 1 : 0), 1, ['#6a8a4a', '#8a9a5a', '#a8783a'][(j + hx) % 3]); }
      // Bücherregal rechts mit Kerze
      R(c, 368, 18, 92, 66, INK); R(c, 369, 19, 90, 64, '#5a3218'); R(c, 372, 22, 84, 58, '#2a140a');
      for (let k = 0, sy = 38; sy < 82; sy += 16, k++) { books(c, 374, sy, 80, 30 + k); R(c, 372, sy, 84, 2, '#5a3218'); }
      R(c, 418, 12, 4, 6, '#f2e6cc'); P(c, 419, 10, '#ffd65a'); P(c, 419, 11, '#ff9a3a');
      ell(c, 400, 14, 4, 4, '#e8dcc4'); R(c, 398, 13, 2, 2, INK); R(c, 401, 13, 2, 2, INK); R(c, 397, 17, 7, 2, '#e8dcc4');
      // Sternkarte
      frame(c, 132, 22, 30, 26, '#6a4028', '#e8d8b0');
      for (let k = 0; k < 9; k++) P(c, 136 + noise(k, 71) * 22, 26 + noise(k, 72) * 18, '#4a3a6a');
      line(c, 138, 30, 146, 36, alpha('#4a3a6a', .6)); line(c, 146, 36, 156, 32, alpha('#4a3a6a', .6)); ell(c, 150, 42, 3, 3, alpha('#d8a83a', .6));
      // Wandbord für den Raben
      R(c, 292, 38, 34, 3, '#3a1e10'); R(c, 292, 38, 34, 1, '#6a4028'); R(c, 296, 41, 2, 4, '#3a1e10'); R(c, 320, 41, 2, 4, '#3a1e10');
      // Kessel
      ell(c, 34, 80, 15, 9, INK); ell(c, 34, 80, 14, 8, '#2e2a30'); R(c, 20, 71, 29, 3, INK); R(c, 21, 72, 27, 1, '#4a4652');
      ell(c, 34, 72, 12, 2, '#5ac86a'); R(c, 24, 88, 3, 2, INK); R(c, 42, 88, 3, 2, INK);
      planks(c, FLOOR, '#4a2a1a', '#2e1a10', 6, 8);
      lowerShade(c, .2);
      // Teppich unter beiden Reihen: wird mit der vorderen Reihe tiefer, Sterne verteilen sich mit
      const f = Math.round(FRONT / 2), ry = 128 + f, k = (16 + f) / 16;
      ell(c, 240, ry, 190, 22 + f, '#3a1e3a'); ell(c, 240, ry, 186, 20 + f, '#4a2a4a'); ell(c, 240, ry, 170, 16 + f, '#5a3458');
      for (const [sx, sy] of MAGIC_RUG_STARS) {
        const y = ry + (sy - 128) * k;
        P(c, sx, y, GOLD); if (noise(sx, sy) > .7) { P(c, sx - 1, y, '#c8943a'); P(c, sx + 1, y, '#c8943a'); }
      }
    },
    holes(c) { circleRows(240, 34, 22, (x, y, w) => c.clearRect(x, y, w, 1)); },
    frames(c) {
      const fr = '#3a1e10';
      for (let r = 22; r < 26; r++) for (let a = 0; a < 360; a += 1) P(c, 240 + Math.cos(a * Math.PI / 180) * r, 34 + Math.sin(a * Math.PI / 180) * r, r === 25 ? INK : r === 22 ? '#6a4028' : fr);
      R(c, 239, 12, 2, 44, fr); R(c, 218, 33, 44, 2, fr);
      // Rabe mit Laterne auf dem Wandbord
      sprite(c, 300, 22, [
        '....kkk.....',
        '...kkkkk....',
        '..bkkwkkk...',
        'bbbkkkkkk...',
        '...kkkkkkk..',
        '...kkkkkkkk.',
        '....kkkkkkkk',
        '....kkkkkkk.',
        '.....kkkkk..',
        '......kkkkk.',
        '......y..y..',
        '.....yy.yy..'
      ], { k: '#24202a', b: '#3a3640', w: '#f2c14e', y: '#4a3a2a' });
      P(c, 306, 25, '#4a4652'); P(c, 307, 27, '#3a3640'); R(c, 307, 28, 3, 1, '#3a3640');
      R(c, 300, 26, 1, 4, '#5a4a3a');
    },
    fx(c, t) {
      // Laterne im Schnabel
      const fl = .6 + .4 * Math.sin(t * 7) * Math.sin(t * 3.1);
      R(c, 298, 30, 5, 1, '#5a4a3a'); R(c, 298, 31, 5, 6, '#3a2e24'); R(c, 299, 32, 3, 4, mix('#ffb84a', '#fff0a0', fl)); R(c, 298, 37, 5, 1, '#5a4a3a');
      ell(c, 300, 34, 9, 8, alpha('#ffb860', .12 + .06 * fl)); ell(c, 300, 34, 4, 4, alpha('#ffe2a0', .18 * fl));
      // Kessel blubbert
      for (let k = 0; k < 2; k++) { const ph = mod(t * .55 + k * .5, 1); ell(c, 30 + k * 7, 70 - ph * 12, 1, 1, alpha('#9ef0a8', .65 - ph * .65)); }
      ell(c, 34, 72, 16, 6, alpha('#5ac86a', .1 + .04 * Math.sin(t * 2)));
      // Kerzenflackern
      ell(c, 419, 10, 4, 4, alpha('#ffd27a', .16 + .08 * Math.sin(t * 6)));
      if (mod(t, 6) < .3) R(c, 304, 24, 1, 1, '#24202a'); // Rabe blinzelt
    },
    chair(c, x, y) {
      R(c, x - 11, y - 38, 22, 22, INK); R(c, x - 10, y - 37, 20, 21, '#6a3a1e'); R(c, x - 10, y - 37, 20, 1, '#8a5a32');
      R(c, x - 7, y - 34, 14, 14, '#5a2e16'); ell(c, x, y - 40, 4, 2, INK); ell(c, x, y - 40, 3, 1, '#8a5a32');
    },
    desk(c, x, y, occ, status, t, seed) {
      deskFront(c, x, y, '#7a4422', '#4a2612');
      if (!occ) return; // freie Pulte bleiben leer
      const top = y - 15;
      R(c, x + 12, top - 7, 3, 7, '#f2e6cc'); P(c, x + 13, top - 9, '#ffd65a'); P(c, x + 13, top - 8, '#ff9a3a');
      ell(c, x + 13, top - 8, 4, 4, alpha('#ffd27a', .18 + .06 * Math.sin(t * 6 + seed)));
      ell(c, x - 14, top - 3, 3, 3, '#7a6ab8'); P(c, x - 15, top - 4, '#d8d0f8'); R(c, x - 17, top - 1, 7, 1, '#8a6a2e');
      if (!occ || status !== 'work') { R(c, x - 6, top - 2, 12, 2, '#f6ead0'); R(c, x - 1, top - 2, 1, 2, '#c8b890'); R(c, x - 7, top, 14, 1, '#6a2a2a'); }
    }
  };

  // ---------- Leuchtturmbucht (sea): Fische statt Menschen ----------
  // Querschnitt durchs Meer: oben Himmel, Horizont, ein Dorf an der Küste und eine Felseninsel
  // mit Leuchtturm, dessen Lichtkegel sich dreht. Unten bewusst ruhig: Wasser mit Lichtstrahlen,
  // Seetang am Rand und ab und zu eine Schildkröte. Jeder Platz ist ein Fleck im Sand (belegt dunkler),
  // darüber schwimmen die Agenten als Fische.
  const HOR = 44, WL = 60, SAND = 102, LX = 404, LY = 10;
  const FW = 40, FH = 30, FCX = 22, FCY = 15, LURE = [31, 8];
  const Fv = (name, description, more) => ({ name, description, ...more });
  // 10 Arten mit je 4 Farbvarianten. Fisch i = Art i % 10, Variante floor(i / 10).
  const FISH_KINDS = [
    ['clown', [
      Fv('Clownfisch', 'Orange mit weissen Bändern', { body: '#f2782a', fin: '#f48a36', band: '#fff8ee', edge: '#2a1a1a' }),
      Fv('Schwarzer Clownfisch', 'Fast schwarz mit weissen Bändern und oranger Schnauze', { body: '#34303c', fin: '#3e3848', band: '#fff8ee', edge: '#141018', snout: '#ec8a3a' }),
      Fv('Goldclown', 'Goldgelb mit weissen Bändern', { body: '#f4b43a', fin: '#f6c656', band: '#fffaf0', edge: '#6a4418' }),
      Fv('Halsband-Clown', 'Pfirsich mit weissem Halsband und Rückenstreifen', { body: '#f2a488', fin: '#f6b8a0', band: '#fffaf0', one: true })
    ]],
    ['tang', [
      Fv('Paletten-Doktor', 'Königsblau mit schwarzer Palette und gelbem Schwanz', { body: '#2f6ad8', fin: '#2a5cc0', tail: '#f4d23a', mark: '#141a3a' }),
      Fv('Segelflossen-Doktor', 'Ganz zitronengelb', { body: '#f6d23a', fin: '#f0c42a', tail: '#f0c42a', spot: '#fffaf0' }),
      Fv('Violetter Doktor', 'Violett mit gelbem Schwanz', { body: '#6a4ac8', fin: '#5a3cb0', tail: '#f4d23a' }),
      Fv('Türkis-Doktor', 'Türkis mit dunkler Zeichnung', { body: '#36b8b0', fin: '#2a8a90', tail: '#1e6a78', mark: '#1e5a6a' })
    ]],
    ['puffer', [
      Fv('Kugelfisch', 'Sandfarben mit braunen Tupfen, bläst sich bei Rückfragen auf', { body: '#e2c88e', belly: '#fffaf0', spot: '#8a6a3a', fin: '#e8d4a0' }),
      Fv('Blaupunkt-Kugelfisch', 'Hellgrau mit blauen Punkten', { body: '#d8dce8', belly: '#ffffff', spot: '#3a6ac8', fin: '#c8ccd8' }),
      Fv('Grüner Kugelfisch', 'Grün mit dunklen Flecken und gelbem Bauch', { body: '#9ac85a', belly: '#f6eaa0', spot: '#3a5a2a', fin: '#b0d878' }),
      Fv('Rosa Kugelfisch', 'Rosa mit weissen Punkten', { body: '#f0a8b8', belly: '#fff4f6', spot: '#ffffff', fin: '#f4bcc8' })
    ]],
    ['box', [
      Fv('Kofferfisch', 'Gelbe Kiste mit schwarzen Punkten', { body: '#f4d03a', spot: '#2a2430' }),
      Fv('Blauer Kofferfisch', 'Blau mit gelben Punkten', { body: '#4a7ac8', spot: '#f4e870' }),
      Fv('Oranger Kofferfisch', 'Orange mit dunklen Punkten', { body: '#f08a3a', spot: '#5a2a1a' }),
      Fv('Kuhfisch', 'Olivgelb mit kleinen Hörnern', { body: '#d8c450', spot: '#6a5a2a', horns: true })
    ]],
    ['betta', [
      Fv('Roter Kampffisch', 'Rot mit wehenden Flossen', { body: '#d63a3a', fin: '#e85a4a', tip: '#ff9a8a' }),
      Fv('Blauer Kampffisch', 'Blau mit wehenden Flossen', { body: '#3a5ad8', fin: '#4a7ae8', tip: '#9ac8ff' }),
      Fv('Violetter Kampffisch', 'Violett mit hellen Flossensäumen', { body: '#9a4ac8', fin: '#b45ad8', tip: '#e8a8ff' }),
      Fv('Koi-Kampffisch', 'Weiss mit roten und schwarzen Flecken', { body: '#f4ece0', fin: '#f4ece0', tip: '#ffffff', patch: '#e0402e', patch2: '#2a2430' })
    ]],
    ['gold', [
      Fv('Goldfisch', 'Orange mit Doppelschwanz', { body: '#f2852a', fin: '#f6a24a' }),
      Fv('Kohaku', 'Weiss mit roten Flecken', { body: '#f8f2e8', fin: '#f4ece0', patch: '#e2462e' }),
      Fv('Teleskop', 'Schwarz mit Glubschaugen', { body: '#3a3440', fin: '#4a4250', bigEyes: true }),
      Fv('Shubunkin', 'Hellblau, gescheckt in Orange und Schwarz', { body: '#c8d8e8', fin: '#d8e4f0', patch: '#f08a3a', patch2: '#2a2430' })
    ]],
    ['angel', [
      Fv('Skalar', 'Silbern mit schwarzen Streifen', { body: '#e8e4dc', fin: '#dcd8d0', stripe: '#2a2430' }),
      Fv('Kaiserfisch', 'Blau mit geschwungenen gelben Streifen', { body: '#2a4ab0', fin: '#2a4ab0', stripe: '#f6d23a', curve: true, finEdge: '#f6d23a' }),
      Fv('Flammen-Kaiser', 'Feuerrot mit blauen Flossensäumen', { body: '#e8462e', fin: '#e04030', stripe: '#8a1a1a', finEdge: '#4a6ae8' }),
      Fv('Zitronen-Kaiser', 'Gelb mit blauer Augenmaske', { body: '#f6d84a', fin: '#f6d84a', mask: '#2a6ac8', finEdge: '#2a6ac8' })
    ]],
    ['horse', [
      Fv('Gelbes Seepferdchen', 'Sonnengelb mit Krönchen', { body: '#f2c23a' }),
      Fv('Oranges Seepferdchen', 'Orange mit Krönchen', { body: '#f0843a' }),
      Fv('Rosa Seepferdchen', 'Rosa mit Krönchen', { body: '#f09ab8' }),
      Fv('Türkises Seepferdchen', 'Türkis mit Krönchen', { body: '#4ac0b8' })
    ]],
    ['angler', [
      Fv('Laternenfisch', 'Dunkelviolett mit gelber Leuchtlaterne', { body: '#5a3a7a', lure: '#fff6a0' }),
      Fv('Tiefseelampe', 'Nachtblau mit eisblauem Licht', { body: '#2a3a6a', lure: '#a0f0ff' }),
      Fv('Moorlicht', 'Oliv mit grünem Licht', { body: '#5a5a3a', lure: '#c8ff9a' }),
      Fv('Rosalicht', 'Fast schwarz mit rosa Licht', { body: '#3a2a3a', lure: '#ffa0d0' })
    ]],
    ['shark', [
      Fv('Riffhai', 'Kleiner grauer Hai', { body: '#8a9aac' }),
      Fv('Blauhai', 'Kleiner blauer Hai', { body: '#4a78b8' }),
      Fv('Hammerhai', 'Grau mit Hammerkopf', { body: '#9aa0a8', hammer: true }),
      Fv('Walhai', 'Dunkelblau mit weissen Punkten', { body: '#4a5a78', dots: true })
    ]]
  ];
  const FISH = Array.from({ length: 40 }, (_, i) => { const [kind, vars] = FISH_KINDS[i % 10]; return { kind, ...vars[Math.floor(i / 10)] }; });
  const fishAppearances = FISH.map(({ name, description, kind }) => ({ name, description, shape: kind }));

  // Keile für Flossen: von einer Spitze zu einer senkrechten (wedge) oder waagrechten (vwedge) Kante.
  function wedge(c, xa, ya, xb, y0, y1, col) {
    const n = Math.abs(xb - xa), dir = xb < xa ? -1 : 1;
    for (let i = 0; i <= n; i++) {
      const k = n ? i / n : 1, a = Math.round(ya + (y0 - ya) * k), b = Math.round(ya + (y1 - ya) * k);
      R(c, xa + dir * i, Math.min(a, b), 1, Math.abs(b - a) + 1, col);
    }
  }
  function vwedge(c, ya, xa, yb, x0, x1, col) {
    const n = Math.abs(yb - ya), dir = yb < ya ? -1 : 1;
    for (let j = 0; j <= n; j++) {
      const k = n ? j / n : 1, a = Math.round(xa + (x0 - xa) * k), b = Math.round(xa + (x1 - xa) * k);
      R(c, Math.min(a, b), ya + dir * j, Math.abs(b - a) + 1, 1, col);
    }
  }
  function atop(c, fn) { c.save(); c.globalCompositeOperation = 'source-atop'; fn(); c.restore(); }
  function notch(c, x, y, d) { for (let j = 0; j < d; j++) c.clearRect(x + j, y - (d - 1 - j), 1, 2 * (d - 1 - j) + 1); }
  function fishBody(f, cx, cy, rx, ry, p) {
    ell(f, cx, cy, rx, ry, p.body);
    atop(f, () => {
      R(f, 0, cy - ry, FW, 2, mix(p.body, INK, .14));
      ell(f, cx + 1, cy + ry, rx - 1, Math.max(2, Math.ceil(ry * .6)), p.belly || mix(p.body, '#fff4dc', .35));
      R(f, cx - 3, cy - ry + 2, 6, 1, mix(p.body, '#ffffff', .3));
    });
  }
  function pect(f, x, y, col, fr) {
    const d = fr % 2;
    wedge(f, x, y, x - 4, y + d, y + 3 + d, col);
    R(f, x - 4, y + d, 1, 4, mix(col, INK, .35));
  }
  const fishMouth = (f, x, y, col) => P(f, x, y, mix(col, INK, .55));

  // Jede Art malt auf zwei Ebenen: b = hinter dem Körper (Schwanz, Flossen), f = Körper und Muster.
  // Rückgabe: Augenposition (und bei Bedarf Details, die nach der Kontur kommen).
  const PAINT = {
    clown(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, rx = 9, ry = 6, edge = p.edge || mix(p.fin, INK, .3);
      ell(b, cx - 1, cy - ry, 6, 3, edge); ell(b, cx - 1, cy - ry + 1, 5, 2, p.fin);
      ell(b, cx - 3, cy + ry - 1, 4, 3, edge); ell(b, cx - 3, cy + ry - 1, 3, 2, p.fin);
      ell(b, cx - rx - 2, cy + o, 4, 5, edge); ell(b, cx - rx - 1, cy + o, 3, 4, p.fin);
      fishBody(f, cx, cy, rx, ry, p);
      atop(f, () => {
        const band = (x, w) => { R(f, x - 1, 0, 1, FH, edge); R(f, x, 0, w, FH, p.band); R(f, x + w, 0, 1, FH, edge); };
        if (p.snout) R(f, cx + rx - 4, cy - 4, 5, 9, p.snout);
        band(cx + 1, 3);
        if (p.one) R(f, cx - rx, cy - ry, rx + 2, 2, p.band);
        else { band(cx - 4, 3); band(cx - 8, 2); }
      });
      pect(f, cx + 1, cy + 2, p.fin, fr);
      fishMouth(f, cx + rx, cy + 1, p.snout || p.body);
      return { ex: cx + 5, ey: cy - 3 };
    },
    tang(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, rx = 10, ry = 7, tx = cx - rx + 2, seam = mix(p.fin, INK, .35);
      ell(b, cx - 1, cy - ry + 1, 8, 3, p.fin); ell(b, cx - 2, cy + ry - 1, 7, 3, p.fin);
      wedge(b, tx, cy, tx - 7, cy - 6 + o, cy + 6 + o, p.tail);
      notch(b, tx - 7, cy + o, 3);
      atop(b, () => { R(b, 0, cy - ry - 2, FW, 1, seam); R(b, 0, cy + ry + 1, FW, 1, seam); });
      fishBody(f, cx, cy, rx, ry, p);
      atop(f, () => {
        if (p.mark) {
          for (let x = cx - rx; x <= cx + 4; x++) R(f, x, Math.round(cy - 4 + (x - cx) * (x - cx) * .02), 1, 2, p.mark);
          ell(f, cx - 4, cy + 1, 4, 2, p.mark); ell(f, cx - 3, cy + 1, 2, 1, p.body);
        }
        if (p.spot) R(f, cx - rx + 2, cy - 1, 2, 2, p.spot);
        R(f, cx - rx, cy - 1, 3, 2, p.tail);
      });
      pect(f, cx + 2, cy + 1, p.fin, fr);
      fishMouth(f, cx + rx, cy, p.body);
      return { ex: cx + 5, ey: cy - 3 };
    },
    puffer(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, big = pose === 'alert', r = big ? 9 : 7;
      ell(b, cx - r - 3, cy + o, 2, 3, p.fin); R(b, cx - r - 2, cy - 1, 3, 3, p.fin);
      R(b, cx - 2, cy - r - 2, 3, 3, p.fin);
      if (big) for (let a = 0; a < 14; a++) {
        const ang = a / 14 * Math.PI * 2, sx = Math.cos(ang), sy = Math.sin(ang);
        line(b, Math.round(cx + sx * r), Math.round(cy + sy * (r - 1)), Math.round(cx + sx * (r + 3)), Math.round(cy + sy * (r + 2)), mix(p.body, INK, .3));
      }
      fishBody(f, cx, cy, r + 1, r, p);
      atop(f, () => {
        for (let k = 0; k < 16; k++) P(f, cx - r + Math.round(noise(k, 17) * r * 2), cy - r + 1 + Math.round(noise(k, 18) * r * 1.2), p.spot);
      });
      ell(f, cx - 1, cy + 2 + (fr % 2), 2, 1, p.fin);
      fishMouth(f, cx + r + 1, cy + 1, p.body);
      return { ex: cx + r - 3, ey: cy - 3 };
    },
    box(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, fin = mix(p.body, '#fff4dc', .25);
      ell(b, cx - 11, cy + o, 2, 3, fin); R(b, cx - 10, cy - 1, 3, 3, p.body);
      R(b, cx - 2, cy - 8, 3, 2, fin); R(b, cx - 3, cy + 7, 3, 2, fin);
      R(f, cx - 7, cy - 6, 14, 1, p.body); R(f, cx - 8, cy - 5, 16, 11, p.body); R(f, cx - 7, cy + 6, 14, 1, p.body);
      R(f, cx + 8, cy - 1, 2, 3, p.body);
      if (p.horns) { line(f, cx + 5, cy - 7, cx + 7, cy - 9, p.body); line(f, cx - 6, cy + 7, cx - 8, cy + 9, p.body); }
      atop(f, () => {
        R(f, 0, cy - 6, FW, 2, mix(p.body, INK, .12));
        R(f, 0, cy + 3, FW, 4, mix(p.body, '#fff4dc', .3));
        for (let y = cy - 4, r = 0; y <= cy + 4; y += 3, r++) for (let x = cx - 6 + (r % 2) * 2; x <= cx + 6; x += 4) P(f, x, y, p.spot);
      });
      pect(f, cx + 1, cy + 1, fin, fr);
      fishMouth(f, cx + 9, cy + 1, p.body);
      return { ex: cx + 4, ey: cy - 3 };
    },
    betta(b, f, p, pose, o, fr) {
      const cx = FCX + 2, cy = FCY - 1, rx = 8, ry = 4, tx = cx - rx + 2;
      wedge(b, tx, cy, tx - 12, cy - 9 + o, cy + 9 + o, p.fin);
      vwedge(b, cy - 9, cx - 8, cy - ry + 1, cx - 7, cx + 2, p.fin);
      vwedge(b, cy + 10, cx - 9, cy + ry - 1, cx - 8, cx + 3, p.fin);
      atop(b, () => {
        for (let k = 0; k < 7; k++) line(b, tx, cy, tx - 12, cy - 9 + k * 3 + o, mix(p.fin, INK, .18));
        R(b, 0, 0, tx - 9, FH, p.tip); R(b, 0, 0, FW, cy - 7, p.tip); R(b, 0, cy + 8, FW, FH, p.tip);
        if (p.patch) { ell(b, tx - 5, cy - 4 + o, 2, 2, p.patch); ell(b, tx - 7, cy + 4 + o, 2, 1, p.patch2); }
      });
      fishBody(f, cx, cy, rx, ry, p);
      if (p.patch) atop(f, () => { ell(f, cx + 2, cy - 2, 3, 2, p.patch); ell(f, cx - 4, cy + 1, 2, 2, p.patch2); });
      line(f, cx + 1, cy + 3, cx - 2, cy + 7 + (fr % 2), p.fin);
      fishMouth(f, cx + rx, cy, p.body);
      return { ex: cx + 4, ey: cy - 2 };
    },
    gold(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, rx = 8, ry = 6, tx = cx - rx + 2;
      wedge(b, tx, cy - 1, tx - 9, cy - 8 + o, cy - 1 + o, p.fin);
      wedge(b, tx, cy + 1, tx - 9, cy + 1 + o, cy + 8 + o, mix(p.fin, INK, .1));
      vwedge(b, cy - ry - 4, cx - 2, cy - ry + 1, cx - 4, cx + 2, p.fin);
      ell(b, cx - 3, cy + ry, 2, 2, p.fin);
      atop(b, () => {
        for (let k = 0; k < 5; k++) line(b, tx, cy, tx - 9, cy - 8 + k * 4 + o, mix(p.fin, INK, .15));
        if (p.patch) ell(b, tx - 5, cy - 4 + o, 2, 2, p.patch);
      });
      fishBody(f, cx, cy, rx, ry, p);
      atop(f, () => {
        if (p.patch) { ell(f, cx + 3, cy - 4, 4, 2, p.patch); ell(f, cx - 4, cy, 3, 3, p.patch); }
        if (p.patch2) { P(f, cx - 1, cy - 3, p.patch2); R(f, cx + 1, cy + 1, 2, 1, p.patch2); P(f, cx - 6, cy - 2, p.patch2); }
      });
      if (p.bigEyes) ell(f, cx + 5, cy - 4, 3, 3, p.body);
      pect(f, cx + 1, cy + 2, p.fin, fr);
      fishMouth(f, cx + rx, cy + 1, p.body);
      return { ex: cx + 4, ey: cy - (p.bigEyes ? 5 : 3), big: p.bigEyes };
    },
    angel(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY, rx = 7, ry = 7;
      vwedge(b, cy - 13, cx - 10, cy - ry + 2, cx - 5, cx + 3, p.fin);
      vwedge(b, cy + 13, cx - 10, cy + ry - 2, cx - 5, cx + 2, p.fin);
      wedge(b, cx - rx + 1, cy, cx - rx - 5, cy - 4 + o, cy + 4 + o, p.fin);
      atop(b, () => {
        if (p.finEdge) { R(b, 0, 0, FW, cy - 10, p.finEdge); R(b, 0, cy + 11, FW, FH, p.finEdge); R(b, 0, 0, cx - rx - 3, FH, p.finEdge); }
        if (p.stripe && !p.curve) R(b, cx - 6, 0, 1, FH, p.stripe);
      });
      ell(f, cx, cy, rx, ry, p.body); R(f, cx + rx - 1, cy - 1, 2, 3, p.body);
      atop(f, () => {
        R(f, 0, cy - ry, FW, 2, mix(p.body, INK, .12));
        ell(f, cx + 1, cy + ry, rx - 1, 4, mix(p.body, '#fff4dc', .3));
        if (p.stripe && p.curve) for (let k = 0; k < 4; k++) line(f, cx - 8 + k * 4, cy + 7, cx - 4 + k * 4, cy - 7, p.stripe);
        else if (p.stripe) { R(f, cx + 2, 0, 2, FH, p.stripe); R(f, cx - 3, 0, 2, FH, p.stripe); R(f, cx - 6, 0, 1, FH, p.stripe); }
        if (p.mask) R(f, cx + 1, cy - 6, 5, 5, p.mask);
      });
      pect(f, cx + 1, cy + 2, p.fin, fr);
      fishMouth(f, cx + rx + 1, cy, p.body);
      return { ex: cx + 3, ey: cy - 3 };
    },
    horse(b, f, p, pose, o, fr) {
      const cx = FCX - 2, cy = FCY + 1, light = mix(p.body, '#fff4dc', .4), dark = mix(p.body, INK, .2);
      wedge(b, cx - 3, cy - 1, cx - 7, cy - 3 + o, cy + 2 + o, mix(p.body, '#ffffff', .45));
      ell(f, cx, cy, 4, 5, p.body);
      ell(f, cx + 1, cy - 7, 3, 3, p.body);
      R(f, cx - 1, cy - 6, 3, 3, p.body);
      R(f, cx + 3, cy - 7, 5, 2, p.body); R(f, cx + 7, cy - 8, 1, 3, p.body);
      R(f, cx, cy - 11, 2, 2, p.body); P(f, cx - 1, cy - 10, p.body); P(f, cx + 2, cy - 11, p.body);
      line(f, cx - 1, cy + 4, cx - 1, cy + 9, p.body, 2);
      R(f, cx - 4, cy + 10, 4, 1, p.body); R(f, cx - 5, cy + 8, 1, 2, p.body); R(f, cx - 4, cy + 7, 2, 1, p.body);
      atop(f, () => {
        for (let y = cy - 3; y <= cy + 5; y += 2) R(f, cx + 1, y, 4, 1, light);
        R(f, cx - 5, cy - 4, 2, 9, dark);
      });
      return { ex: cx + 1, ey: cy - 8 };
    },
    angler(b, f, p, pose, o, fr) {
      const cx = FCX, cy = FCY + 1, rx = 8, ry = 7, fin = mix(p.body, INK, .15);
      ell(b, cx - rx - 2, cy + o, 3, 4, fin);
      R(b, cx - 4, cy - ry - 1, 6, 2, fin);
      fishBody(f, cx, cy, rx, ry, { body: p.body, belly: mix(p.body, '#fff4dc', .18) });
      atop(f, () => {
        R(f, cx + 2, cy + 1, rx + 2, 3, '#1a1018');
        for (const tx of [cx + 3, cx + 5, cx + 7]) P(f, tx, cy + 1, '#fff8ee');
        for (const tx of [cx + 4, cx + 6]) P(f, tx, cy + 3, '#fff8ee');
        for (let k = 0; k < 6; k++) P(f, cx - 6 + Math.round(noise(k, 23) * 9), cy - 4 + Math.round(noise(k, 24) * 4), mix(p.body, '#ffffff', .2));
      });
      pect(f, cx - 1, cy + 3, fin, fr);
      return {
        ex: cx + 3, ey: cy - 4,
        after(c) { // Angel mit Leuchtköder, dünn über der Kontur
          const s = mix(p.body, '#fff4dc', .35);
          P(c, cx + 1, cy - ry - 1, s); P(c, cx + 2, cy - ry - 2, s); P(c, cx + 3, cy - ry - 3, s); R(c, cx + 4, cy - ry - 4, 4, 1, s); P(c, cx + 8, cy - ry - 3, s);
          R(c, LURE[0] - 1, LURE[1] - 1, 2, 2, p.lure); P(c, LURE[0] - 1, LURE[1] - 1, '#ffffff');
        }
      };
    },
    shark(b, f, p, pose, o, fr) {
      const cx = FCX + 1, cy = FCY, rx = 12, ry = 5, fin = mix(p.body, INK, .12), tx = cx - rx + 2;
      wedge(b, tx, cy, tx - 7, cy - 7 + o, cy + 3 + o, fin);
      notch(b, tx - 7, cy - 1 + o, 2);
      vwedge(b, cy - ry - 5, cx - 3, cy - ry + 1, cx - 4, cx + 3, fin);
      R(b, cx - 7, cy + ry - 1, 3, 2, fin);
      fishBody(f, cx, cy, rx, ry, { body: p.body, belly: '#f4f0ea' });
      if (p.hammer) R(f, cx + rx - 4, cy - 5, 3, 9, p.body);
      atop(f, () => {
        for (let g = 0; g < 3; g++) R(f, cx - 1 + g * 2, cy - 1, 1, 3, mix(p.body, INK, .3));
        if (p.dots) for (let k = 0; k < 14; k++) P(f, cx - rx + 2 + Math.round(noise(k, 27) * (rx * 2 - 4)), cy - ry + 1 + Math.round(noise(k, 28) * 4), '#f4f0ea');
        R(f, cx + 5, cy + 2, 5, 1, mix(p.body, INK, .45));
      });
      wedge(f, cx + 2, cy + 2, cx - 3, cy + 4 + (fr % 2), cy + 5 + (fr % 2), fin);
      return p.hammer ? { ex: cx + rx - 4, ey: cy - 5 } : { ex: cx + 6, ey: cy - 2 };
    }
  };
  function fishEye(c, e, closed, pose) {
    const { ex, ey } = e, white = '#fffaf0';
    if (closed) { P(c, ex - 1, ey + 1, INK); R(c, ex, ey + 2, 2, 1, INK); P(c, ex + 2, ey + 1, INK); }
    else {
      if (e.big) ell(c, ex + 1, ey + 1, 2, 2, white);
      else { R(c, ex, ey - 1, 2, 1, white); R(c, ex - 1, ey, 4, 2, white); R(c, ex, ey + 2, 2, 1, white); }
      if (pose === 'alert') R(c, ex + 1, ey, 1, 2, INK); // erstaunt: kleine Pupille
      else { R(c, ex + 1, ey, 2, 2, INK); P(c, ex + 2, ey, '#ffffff'); }
    }
    R(c, ex - 1, ey + 3, 2, 1, mix('#ff8aa0', '#ffffff', .1));
  }
  const fishCache = new Map();
  const FISH_AGE = [0, .1, .2, .32]; // ältere Sitzungen verblassen leicht
  function fishSprite(i, pose, frame, closed, age, dir) {
    const key = i + ':' + pose + ':' + frame + ':' + (closed ? 1 : 0) + ':' + age + ':' + dir;
    let cv = fishCache.get(key);
    if (cv) return cv;
    const fish = FISH[i], fade = FISH_AGE[age] || 0, p = {};
    for (const [k, v] of Object.entries(fish)) p[k] = fade && typeof v === 'string' && v[0] === '#' ? mix(v, '#9a9aa4', fade) : v;
    const [bv, b] = layer(FW, FH), [fv, f] = layer(FW, FH), [sv, s] = layer(FW, FH);
    const eye = PAINT[fish.kind](b, f, p, pose, [0, 1, 0, -1][frame % 4], frame);
    s.drawImage(bv, 0, 0); s.drawImage(fv, 0, 0);
    fishEye(s, eye, closed, pose);
    outline(s, FW, FH);
    eye.after?.(s);
    cv = sv;
    if (dir < 0) { const [mv, m] = layer(FW, FH); m.scale(-1, 1); m.drawImage(sv, -FW, 0); cv = mv; }
    if (fishCache.size > 800) fishCache.clear();
    fishCache.set(key, cv);
    return cv;
  }
  const boxCache = new WeakMap();
  function spriteBox(cv) { // [minX, minY, maxX, maxY] der sichtbaren Pixel
    if (boxCache.has(cv)) return boxCache.get(cv);
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const box = [x0, y0, x1, y1];
    boxCache.set(cv, box);
    return box;
  }
  function bubbleDot(c, x, y, big, a) {
    if (a <= 0) return;
    if (!big) { P(c, x, y, alpha('#e8f8ff', .8 * a)); return; }
    const ring = alpha('#d8f4ff', .6 * a);
    R(c, x - 1, y - 2, 2, 1, ring); R(c, x - 1, y + 1, 2, 1, ring); R(c, x - 2, y - 1, 1, 2, ring); R(c, x + 1, y - 1, 1, 2, ring);
    P(c, x - 1, y - 1, alpha('#ffffff', .9 * a));
  }
  function fishFigure(c, x, base, i, status, t, seed, age) {
    const fish = FISH[i], sleep = status === 'rest', work = status === 'work', alert = status === 'input';
    const pose = sleep ? 'sleep' : alert ? 'alert' : 'swim';
    const dir = x < W / 2 ? 1 : -1; // alle schauen zur Mitte
    const frame = Math.floor(t * (work ? 9 : alert ? 6 : sleep ? 1.2 : 3.2) + seed * 3) % 4;
    const closed = sleep || mod(t + seed * 1.7, 4.4) < .14;
    const bob = sleep ? Math.sin(t * .8 + seed) * .7 : Math.sin(t * (work ? 2.6 : 1.4) + seed) * (work ? 1.6 : 1.1);
    const sway = work ? Math.sin(t * 1.3 + seed) * 3 : sleep ? 0 : Math.sin(t * .5 + seed) * 1.5;
    const px = Math.round(x + sway), py = Math.round(base - (sleep ? 8 : 20) + bob);
    const cv = fishSprite(i, pose, frame, closed, age, dir);
    const sx = px - (dir > 0 ? FCX : FW - 1 - FCX), sy = py - FCY;
    if (fish.kind === 'angler') { // Leuchtköder
      const lx = sx + (dir > 0 ? LURE[0] : FW - 1 - LURE[0]), ly = sy + LURE[1], fl = .7 + .3 * Math.sin(t * 3 + seed);
      ell(c, lx, ly, 8, 7, alpha(fish.lure, .1 * fl)); ell(c, lx, ly, 4, 3, alpha(fish.lure, .2 * fl));
    }
    c.drawImage(cv, sx, sy);
    if (work) for (let k = 0; k < 3; k++) { // Blasen aus dem Maul
      const ph = mod(t * .9 + k / 3 + seed, 1);
      bubbleDot(c, px + dir * (12 + Math.round(ph * 3)) + Math.round(Math.sin(ph * 9 + k)), py - 1 - Math.round(ph * 16), ph > .45, 1 - ph);
    }
    if (sleep && mod(t * .4 + seed, 1) < .5) bubbleDot(c, px + dir * 10, py - 3 - Math.round(mod(t * .4 + seed, 1) * 10), false, 1);
    return { x: px, y: py, top: py - (fish.kind === 'horse' ? 12 : 9), dir };
  }
  // Unteragenten: kleine schwarze Fischchen, die hinter ihrem Fisch herschwimmen.
  function helperFry(c, p, list, t) {
    const d = p.dir || 1;
    list.slice(0, 3).forEach((h, i) => {
      const busy = h.status === 'work', ask = h.status === 'input', ang = t * (busy ? 1.6 : .7) + i * 2.1;
      const hx = Math.round(p.x - d * (18 + i * 7) + Math.sin(ang) * 2), hy = Math.round(p.y - 6 + i * 5 + Math.cos(ang * 1.3) * 1.5);
      const tail = Math.floor(t * (busy ? 8 : 3) + i) % 2;
      ell(c, hx, hy, 7, 5, alpha(busy ? '#9ef0b0' : ask ? '#ffd36e' : '#cdbff0', .18));
      ell(c, hx, hy, 5, 3, '#fff4dc'); wedge(c, hx - d * 4, hy, hx - d * 8, hy - 3 + tail, hy + 3 + tail, '#fff4dc');
      ell(c, hx, hy, 4, 2, '#2a2430'); wedge(c, hx - d * 4, hy, hx - d * 7, hy - 2 + tail, hy + 2 + tail, '#2a2430');
      const shut = h.status === 'rest' || mod(t * 1.3 + i * .7, 3.5) < .12;
      R(c, hx + d * 2 - (d < 0 ? 1 : 0), hy - 1, 2, 2, shut ? '#5a5060' : busy ? '#ffd65a' : ask ? '#ffb05a' : '#cdbff0');
      if (ask) R(c, hx, hy - 6, 1, 2, '#ffd36e');
    });
    if (list.length > 3) { const qx = Math.round(p.x - d * 40); R(c, qx - 1, p.y + 4, 3, 1, CREAM); R(c, qx, p.y + 3, 1, 3, CREAM); }
  }

  // Unter Wasser getönte Farben je Tageszeit
  const TINT = { tag: ['#2a6a9a', .12], daemmerung: ['#2a2a5a', .26], abend: ['#0a1838', .46] };
  // Platzmarke im Sand: belegte Plätze deutlich dunkler, freie nur angedeutet.
  const sandAt = (p, y) => mix(mix(p.sand, p.top, .5), p.sand, Math.max(0, Math.min(1, (y - SAND + 3) / 40))); // wie der Sandverlauf
  function seatPatch(c, x, y, occ, sky) {
    const p = seaPal(sky), sand = sandAt(p, y - 1);
    ell(c, x, y - 1, 15, 3, mix(sand, p.deep, occ ? .32 : .14));
    if (occ) ell(c, x, y - 1, 10, 2, mix(sand, p.deep, .44));
  }

  // Farben von Meer, Sand und Insel je Tageszeit (Wetter macht alles etwas grauer)
  const SEA_PAL = {
    tag: { far: ['#8acbe6', '#3f8fc2'], top: '#47aed2', deep: '#175a8a', sand: '#e8d4a2', rock: '#7d8794', grass: '#76a45e', coast: ['#97bfa4', '#76a48a'], house: ['#efe6d6', '#c8634a'], tower: '#f4f0e6', stripe: '#d4463a', kelp: '#3f8a4a', kelpHi: '#6ab868', ray: '#eafcff', surf: '#c8f0ff', line: '#3a5a6a' },
    daemmerung: { far: ['#e8a888', '#5e6494'], top: '#3a7aa4', deep: '#132e5a', sand: '#b89c8a', rock: '#565470', grass: '#4e5e58', coast: ['#7a6688', '#5a5070'], house: ['#b0a0b0', '#7a4a5a'], tower: '#ecdcd2', stripe: '#b8443a', kelp: '#2f5a4a', kelpHi: '#4a7a5a', ray: '#ffd8b4', surf: '#ffd0b8', line: '#2a2a48' },
    abend: { far: ['#2e3c6e', '#141c42'], top: '#1c4678', deep: '#061430', sand: '#4e5470', rock: '#2a2c44', grass: '#202c38', coast: ['#262c4c', '#1a2040'], house: ['#3a3c5a', '#2a2a44'], tower: '#a4aac2', stripe: '#6e2a3a', kelp: '#163e40', kelpHi: '#24585a', ray: '#a8c4ff', surf: '#6a8ac8', line: '#141830' }
  };
  const seaPalCache = new Map();
  function seaPal(sky) {
    const key = sky.time + sky.weather;
    if (seaPalCache.has(key)) return seaPalCache.get(key);
    const k = { regen: .28, unwetter: .42, schnee: .14 }[sky.weather] || 0, to = sky.weather === 'schnee' ? '#dce4ee' : '#59606e';
    const fade = v => Array.isArray(v) ? v.map(fade) : k ? mix(v, to, k) : v;
    const pal = Object.fromEntries(Object.entries(SEA_PAL[sky.time] || SEA_PAL.abend).map(([n, v]) => [n, fade(v)]));
    seaPalCache.set(key, pal);
    return pal;
  }
  const coastH = x => x >= 180 ? 0 : Math.round((6 + Math.sin(x * .05) * 3 + Math.sin(x * .13) * 1.5) * Math.sqrt(1 - x / 180));
  const isleTop = x => { const d = (x - 352) / 128; return d < 0 || d > 1 ? WL : Math.round(HOR + 9 - Math.pow(Math.sin(d * Math.PI), .55) * 13 - (noise(Math.floor(x / 5), 85) - .5) * 3); };
  function branchCoral(c, x, y, col) {
    const tip = mix(col, '#ffffff', .3);
    for (const [x0, y0, x1, y1] of [[0, 0, -2, -16], [0, -5, -8, -14], [0, -8, 6, -18], [-5, -10, -9, -20], [4, -12, 9, -22], [-1, -3, 7, -9]]) { line(c, x + x0, y + y0, x + x1, y + y1, col, 2); R(c, x + x1, y + y1, 2, 2, tip); }
  }
  function fanCoral(c, x, y, col) {
    for (let a = 0; a < 9; a++) { const ang = -Math.PI * .85 + a * Math.PI * .7 / 8; line(c, x, y, x + Math.round(Math.cos(ang) * 14), y + Math.round(Math.sin(ang) * 18), col); }
    for (let r = 6; r <= 16; r += 5) for (let a = 0; a < 20; a++) { const ang = -Math.PI * .85 + a * Math.PI * .7 / 19; P(c, x + Math.round(Math.cos(ang) * r * .8), y + Math.round(Math.sin(ang) * r), col); }
  }
  // Zwei Ebenen je Tageszeit/Wetter: Meer, Küste und Unterwasserwelt hinten, die Insel mit Leuchtturm davor
  // (dazwischen fährt das Segelboot, damit es hinter der Insel verschwindet).
  const seaLayerCache = new Map();
  function seaLayers(sky) {
    const key = sky.time + sky.weather + H; // Sand reicht bis zum unteren Rand (H)
    if (seaLayerCache.has(key)) return seaLayerCache.get(key);
    const p = seaPal(sky), lit = sky.time !== 'tag';
    const [tc, ta] = TINT[sky.time] || TINT.abend, tint = col => mix(col, tc, ta);
    const [cv, c] = layer();
    // Meer bis zum Horizont
    vgrad(c, 0, HOR, W, WL - HOR, p.far[0], p.far[1]);
    R(c, 0, HOR, W, 1, mix(p.far[0], '#ffffff', .3));
    for (let k = 0; k < 24; k++) {
      const y = HOR + 2 + Math.floor(noise(k, 81) * (WL - HOR - 4)), d = (y - HOR) / (WL - HOR);
      R(c, noise(k, 82) * W, y, 2 + Math.round(noise(k, 83) * 10 * d), 1, k % 3 ? alpha('#ffffff', .14) : alpha(p.line, .22));
    }
    // Küste links mit Dorf und Kirchturm
    for (let x = 0; x < 180; x++) {
      const h = coastH(x); R(c, x, HOR - h, 1, h, p.coast[0]);
      const h2 = x < 110 ? Math.round((3 + Math.sin(x * .08 + 2) * 2) * (1 - x / 110) * 1.3) : 0; R(c, x, HOR - h2, 1, h2, p.coast[1]);
    }
    for (let k = 0; k < 7; k++) {
      const hx = 14 + k * 10 + Math.round(noise(k, 84) * 3), top = HOR - coastH(hx + 2) - 2;
      R(c, hx, top, 4, 3, p.house[0]); R(c, hx - 1, top - 1, 6, 1, p.house[1]);
      if (lit && noise(k, 85) > .3) P(c, hx + 1, top + 1, '#ffd98a');
    }
    const ch = HOR - coastH(86) - 2; R(c, 85, ch - 7, 3, 9, p.house[0]); R(c, 86, ch - 10, 1, 3, p.house[1]); if (lit) P(c, 86, ch - 5, '#ffd98a');
    // Unterwasser
    vgrad(c, 0, WL, W, 165 - WL, p.top, p.deep); R(c, 0, 165, W, H - 165, p.deep);
    const back = mix(p.deep, p.top, .55);
    for (let x = 0; x < W; x++) { const h = Math.round(6 + Math.max(0, Math.sin(x * .021 + 1)) * 14 + Math.sin(x * .09) * 3 + noise(Math.floor(x / 3), 86) * 2); R(c, x, SAND - h, 1, h + 4, back); }
    // Wrack im Hintergrund
    const wreck = mix(p.deep, p.top, .38);
    for (let j = 0; j < 16; j++) { const y = SAND + 1 - j; R(c, 166 + Math.round(j * 1.3), y + Math.round(j * .15), 48 - Math.round(j * 1.6), 1, wreck); }
    line(c, 196, SAND - 15, 186, SAND - 40, wreck, 2); line(c, 182, SAND - 32, 198, SAND - 29, wreck);
    line(c, 186, SAND - 40, 200, SAND - 33, alpha(wreck, .6));
    for (let k = 0; k < 4; k++) P(c, 178 + k * 7, SAND - 7, mix(wreck, p.deep, .5));
    // Sand mit welliger Kante
    const [sv, s] = layer();
    for (let y = SAND - 3; y < H; y++) R(s, 0, y, W, 1, sandAt(p, y));
    for (let x = 0; x < W; x++) {
      const top = SAND + Math.round(Math.sin(x * .03) * 2 + Math.sin(x * .11 + 1));
      s.clearRect(x, SAND - 3, 1, top - SAND + 3); P(s, x, top, mix(p.sand, '#ffffff', .18));
    }
    c.drawImage(sv, 0, 0);
    for (let k = 0, n = Math.round(24 * (H - SAND - 8) / (165 - SAND - 8)); k < n; k++) { // gleich dicht wie früher
      const y = SAND + 6 + Math.floor(noise(k, 87) * (H - SAND - 8)), x = noise(k, 88) * W, w = 3 + Math.round(noise(k, 89) * 5);
      R(c, x, y, w, 1, mix(p.sand, p.deep, .16)); R(c, x + 1, y - 1, w - 2, 1, mix(p.sand, '#ffffff', .14));
    }
    // Korallen nur an den Rändern
    branchCoral(c, 16, 126, tint('#b87886'));
    fanCoral(c, 462, 122, tint('#966b9e'));
    // Tieferer Sandboden (höhere Welten): vorne ein paar Steine, Muscheln und ein Seestern, nur im neuen Stück
    if (H - 165 >= 16) {
      const yAt = v => 165 + Math.round((H - 165) * v);
      const stone = mix(p.sand, p.deep, .2), stoneS = mix(p.sand, p.deep, .42), stoneL = mix(p.sand, '#ffffff', .12);
      for (const [x, v, r] of [[132, .62, 5], [141, .7, 3], [404, .5, 4], [60, .4, 3]]) {
        const y = yAt(v); ell(c, x, y, r + 1, Math.ceil(r / 2), stoneS); ell(c, x, y - 1, r, Math.ceil(r / 2) - 1, stone); R(c, x - r + 2, y - 2, r, 1, stoneL);
      }
      const star = tint('#e0784a'), sx = 300, sy = yAt(.7);
      sprite(c, sx - 4, sy - 4, ['....s....', '...sss...', 'sssssssss', '.sssssss.', '..sssss..', '.sss.sss.', 'ss.....ss'], { s: star });
      P(c, sx, sy - 2, mix(star, '#ffe0c0', .4)); P(c, sx - 2, sy - 2, mix(star, '#ffe0c0', .25)); P(c, sx + 2, sy - 2, mix(star, '#ffe0c0', .25));
      for (const [x, v] of [[226, .78], [438, .82]]) {
        const y = yAt(v), sh = tint('#e8d4c0');
        ell(c, x, y, 3, 2, mix(sh, INK, .25)); ell(c, x, y - 1, 2, 1, sh); P(c, x - 1, y - 1, mix(sh, INK, .3)); P(c, x + 1, y - 1, mix(sh, INK, .3));
      }
    }

    // Insel mit Leuchtturm und Wärterhaus (eigene Ebene mit Kontur)
    const [iv, ic] = layer();
    for (let x = 352; x < W; x++) {
      const top = isleTop(x);
      R(ic, x, top, 1, WL - 4 - top, p.rock); P(ic, x, top, mix(p.rock, '#ffffff', .25));
      if (top < HOR - 1) R(ic, x, top, 1, 2, p.grass);
      for (let y = top + 3; y < WL - 4; y += 3) if (noise(x, y) > .82) R(ic, x, y, 2, 1, mix(p.rock, INK, .3));
      if (noise(x, 9) > .45) P(ic, x, WL - 5, alpha('#ffffff', .45));
    }
    const base = isleTop(LX) + 1;
    for (let y = 16; y < base; y++) {
      const hw = Math.round(4 + (y - 16) / (base - 16) * 2.5);
      const col = [[19, 23], [27, 31], [35, 39]].some(([a, b]) => y >= a && y < b) ? p.stripe : p.tower;
      R(ic, LX - hw, y, hw * 2 + 1, 1, col); R(ic, LX + hw - 1, y, 2, 1, mix(col, INK, .25)); P(ic, LX - hw, y, mix(col, '#ffffff', .3));
    }
    R(ic, LX - 8, base - 2, 17, 3, mix(p.rock, '#ffffff', .12));
    R(ic, LX - 1, base - 6, 3, 4, mix(p.tower, INK, .6)); P(ic, LX, base - 7, mix(p.tower, INK, .6));
    for (const wy of [25, 33]) R(ic, LX, wy, 1, 2, lit ? '#ffd98a' : mix(p.tower, INK, .5));
    const rail = mix(p.stripe, INK, .35);
    R(ic, LX - 7, 15, 15, 1, rail); R(ic, LX - 6, 13, 13, 1, rail);
    for (let k = -6; k <= 6; k += 2) P(ic, LX + k, 14, rail);
    R(ic, LX - 4, 7, 9, 6, '#2a2430'); R(ic, LX - 3, 8, 7, 4, lit ? '#5a4a30' : '#9ab8c8');
    R(ic, LX - 4, 6, 9, 1, p.stripe); R(ic, LX - 3, 5, 7, 1, p.stripe); R(ic, LX - 2, 4, 5, 1, p.stripe); R(ic, LX - 1, 3, 3, 1, mix(p.stripe, INK, .2));
    R(ic, LX, 1, 1, 2, '#2a2430');
    const hb = isleTop(438) + 1;
    R(ic, 431, hb - 8, 15, 8, p.tower); R(ic, 444, hb - 8, 2, 8, mix(p.tower, INK, .2));
    for (let j = 0; j < 5; j++) R(ic, 430 + j, hb - 9 - j, 17 - j * 2, 1, p.stripe);
    R(ic, 441, hb - 14, 2, 4, mix(p.rock, INK, .2));
    R(ic, 434, hb - 6, 3, 3, lit ? '#ffd98a' : mix(p.tower, INK, .45)); R(ic, 439, hb - 5, 2, 5, mix(p.stripe, INK, .3));
    outline(ic, W, H, mix(p.far[1], INK, .55));
    const out = [cv, iv];
    if (seaLayerCache.size > 24) seaLayerCache.delete(seaLayerCache.keys().next().value);
    seaLayerCache.set(key, out);
    return out;
  }
  // Über Wasser: Spiegelung von Mond oder Sonne, Regentropfen, Segelboot
  function seaSurface(c, t, sky) {
    const night = sky.time === 'abend', dusk = sky.time === 'daemmerung';
    if (sky.weather === 'sonne') {
      const col = night ? '#f6edc8' : dusk ? '#ffc890' : '#ffffff';
      for (let y = HOR + 2; y < WL - 2; y += 2) {
        const d = (y - HOR) / (WL - HOR), w = 2 + Math.round(d * 8 + Math.sin(t * 2.2 + y) * 1.5);
        R(c, 92 - w / 2 + Math.round(Math.sin(t * 1.3 + y * .7) * 2), y, w, 1, alpha(col, (night ? .32 : .4) * (1 - d * .5)));
      }
    }
    if (sky.weather === 'regen' || sky.weather === 'unwetter') for (let k = 0; k < 8; k++) {
      const tt = t * 1.6 + noise(k, 71), n = Math.floor(tt), ph = tt - n;
      R(c, noise(k * 7 + n, 72) * 350 - Math.round(ph * 3), HOR + 3 + Math.floor(noise(k * 7 + n, 73) * (WL - HOR - 6)), Math.round(ph * 6) + 1, 1, alpha('#e8f0ff', .45 * (1 - ph)));
    }
    const bx = Math.round(mod(t * 5 + 140, 540) - 30);
    if (bx < W + 10) {
      const hull = night ? '#1e1a2a' : '#4a3430', sail = night ? '#8a90b4' : dusk ? '#f2d8c8' : '#fbf8f0';
      R(c, bx - 5, HOR, 11, 1, hull); R(c, bx - 4, HOR + 1, 9, 1, hull);
      R(c, bx, HOR - 10, 1, 10, hull);
      vwedge(c, HOR - 10, bx + 1, HOR - 2, bx + 1, bx + 6, sail);
      vwedge(c, HOR - 8, bx - 1, HOR - 2, bx - 4, bx - 1, mix(sail, hull, .15));
      if (night) { P(c, bx, HOR - 11, '#ffd98a'); ell(c, bx, HOR - 11, 2, 2, alpha('#ffd98a', .25)); }
    }
  }
  // Leuchtfeuer: Der Lichtkegel dreht sich einmal in 7 Sekunden. Seitlich ist er lang, zeigt er zum
  // Betrachter, wird er kurz und breit und die Lampe blitzt auf.
  function lighthouseLight(c, t, sky) {
    const lvl = sky.time === 'abend' ? 1 : sky.time === 'daemmerung' ? .7 : sky.weather === 'unwetter' ? .6 : sky.weather === 'regen' ? .45 : .28;
    const th = t * Math.PI * 2 / 7, s = Math.sin(th), k = Math.cos(th);
    const reach = Math.abs(s), dir = s >= 0 ? 1 : -1, len = Math.round(18 + reach * 240), behind = k < 0 ? .5 : 1;
    const spread = .035 + (1 - reach) * .2;
    for (let i = 4; i < len; i++) {
      const x = LX + dir * i;
      if (x < 0 || x >= W) break;
      const half = 1 + i * spread, cy = LY + i * .03, a = lvl * .34 * Math.pow(1 - i / len, 1.3) * behind;
      R(c, x, cy - half, 1, half * 2 + 1, alpha('#fff2b8', a));
      R(c, x, cy - half * .35, 1, half * .7 + 1, alpha('#ffffff', a * .7));
    }
    const flash = Math.pow(Math.max(0, k), 8);
    ell(c, LX, LY, 7 + Math.round(flash * 12), 5 + Math.round(flash * 8), alpha('#fff2b8', lvl * (.16 + .4 * flash)));
    ell(c, LX, LY, 4 + Math.round(flash * 4), 3 + Math.round(flash * 3), alpha('#ffffff', lvl * (.18 + .45 * flash)));
    R(c, LX - 3, LY - 2, 7, 4, mix('#ffd27a', '#fff6d8', .4 + .6 * flash));
    R(c, LX - 1 + Math.round(s * 2), LY - 2, 3, 4, '#ffffff');
  }
  function gulls(c, t, sky) {
    if (sky.time === 'abend' || sky.weather === 'unwetter') return;
    const col = sky.time === 'daemmerung' ? '#3a2e44' : '#4a4e5c';
    for (let k = 0; k < 2; k++) {
      const gx = Math.round(mod(t * (11 + k * 3) + k * 230, W + 80) - 40), gy = 16 + k * 7 + Math.round(Math.sin(t * .8 + k * 2) * 3);
      if (Math.floor(t * 3 + k) % 2) { P(c, gx - 3, gy - 2, col); P(c, gx - 2, gy - 1, col); R(c, gx - 1, gy, 3, 1, col); P(c, gx + 2, gy - 1, col); P(c, gx + 3, gy - 2, col); }
      else { R(c, gx - 3, gy, 7, 1, col); P(c, gx - 3, gy + 1, col); P(c, gx + 3, gy + 1, col); }
    }
  }
  const turtleCache = new Map();
  function turtleSprite(frame, dir) {
    const key = frame + ':' + dir;
    if (turtleCache.has(key)) return turtleCache.get(key);
    const [cv, c] = layer(26, 14), skin = '#a8b87a', shell = '#5e7a3a';
    if (frame) { wedge(c, 15, 8, 20, 10, 12, skin); wedge(c, 7, 9, 4, 10, 12, skin); }
    else { wedge(c, 15, 7, 19, 2, 4, skin); wedge(c, 7, 9, 3, 11, 12, skin); }
    ell(c, 21, 7, 2, 2, skin);
    ell(c, 12, 7, 7, 4, shell); ell(c, 12, 6, 5, 2, '#7e9a4a');
    for (const px of [9, 12, 15]) P(c, px, 6, mix(shell, INK, .3));
    R(c, 6, 10, 13, 1, '#d8d0a0');
    P(c, 22, 6, INK);
    outline(c, 26, 14);
    let out = cv;
    if (dir < 0) { const [mv, m] = layer(26, 14); m.scale(-1, 1); m.drawImage(cv, -26, 0); out = mv; }
    turtleCache.set(key, out);
    return out;
  }
  const KELP = [[6, 152, 74], [22, 158, 68], [459, 152, 66], [475, 150, 60]];
  // Seetang, optional nur die Stängel zwischen x0 und x1 (wird über Platzflecken nachgezeichnet).
  // In höheren Welten wächst er vom tieferen Grund (H) bis zur gleichen Spitze; er schwingt nicht weiter aus.
  function kelp(c, t, p, x0 = -Infinity, x1 = Infinity) {
    for (const [kx, kb0, kh0] of KELP) {
      if (kx < x0 || kx > x1) continue;
      const kb = kb0 + H - 165, kh = kh0 + H - 165, sway = .075 * kh0 / kh;
      for (let j = 0; j < kh; j++) {
        const x = kx + Math.round(Math.sin(t * 1.05 + j * .085 + kx) * j * sway);
        R(c, x, kb - j, 2, 1, p.kelp);
        if (j % 7 === 3) R(c, x + (j % 14 < 7 ? 2 : -3), kb - j - 1, 3, 2, p.kelpHi);
      }
    }
  }
  // Unter Wasser bewusst ruhig: Lichtstrahlen, Seetang am Rand, ab und zu eine Schildkröte, Wellen
  function seaBelow(c, t, sky) {
    const p = seaPal(sky), night = sky.time === 'abend', day = sky.time === 'tag';
    const sun = { sonne: 1, schnee: .8, regen: .6, unwetter: .35 }[sky.weather] ?? 1;
    const rayA = (day ? .075 : night ? .03 : .05) * sun;
    for (let k = 0; k < 3; k++) {
      const x0 = noise(k, 91) * (W + 80) - 40 + Math.sin(t * .15 + k * 1.7) * 14, w0 = 5 + (k % 3) * 4, pulse = .65 + .35 * Math.sin(t * .5 + k * 2.1);
      for (let y = WL + 3; y < SAND + 24 + FRONT; y++) { // reichen bis zwischen die Platzreihen
        const d = (y - WL) / (SAND + 24 + FRONT - WL);
        R(c, x0 + (y - WL) * .38, y, w0 + d * 6, 1, alpha(p.ray, rayA * pulse * (1 - d)));
      }
    }
    kelp(c, t, p);
    // Schildkröte, etwa alle 90 Sekunden
    const tp = t + 20, tk = Math.floor(tp / 90), tph = tp - tk * 90;
    if (tph < 30) {
      const tdir = noise(tk, 5) > .5 ? 1 : -1, tx = Math.round(tdir > 0 ? -16 + tph * 18 : W + 16 - tph * 18), ty = 68 + Math.round(noise(tk, 6) * 6 + Math.sin(t * .9) * 2);
      if (night) c.globalAlpha = .8;
      c.drawImage(turtleSprite(Math.floor(t * 2.5) % 2, tdir), tx - 13, ty - 7);
      c.globalAlpha = 1;
    }
    // Wasserlinie mit Wellen, darunter die helle Unterseite der Oberfläche
    const amp = sky.weather === 'unwetter' ? 2 : sky.weather === 'regen' ? 1.4 : 1;
    for (let x = 0; x < W; x++) {
      const wy = WL + Math.round((Math.sin(x * .07 + t * 1.8) + Math.sin(x * .023 - t * 1.1) * .8) * amp);
      R(c, x, WL - 4, 1, wy - WL + 4, p.far[1]);
      P(c, x, wy, alpha('#eaf8ff', .7));
      R(c, x, wy + 1, 1, 3, alpha(p.surf, .28));
    }
  }
  let seaSky = NIGHT;
  ROOMS.sea = {
    // Der Himmel reicht in höheren Welten bis an den oberen Rand (y = -TOP); Mond, Sonne und Horizont bleiben.
    baked: NIGHT, get atmo() { return { top: -TOP, bottom: HOR, sun: [92, 14] }; },
    get windows() { return [[0, -TOP, W, HOR + TOP]]; }, fish: true,
    lamps: () => [[LX, LY, 30, 16]],
    accent: '#bfe8ff',
    room() {},
    outside(c, t, sky) {
      seaSky = sky;
      const [back, isle] = seaLayers(sky);
      c.drawImage(back, 0, 0);
      seaSurface(c, t, sky);
      c.drawImage(isle, 0, 0);
      lighthouseLight(c, t, sky);
      gulls(c, t, sky);
    },
    fx(c, t, sky = seaSky) { seaBelow(c, t, sky); },
    chair(c, x, y, i, t = 0, occ = false) { seatPatch(c, x, y, occ, seaSky); kelp(c, t, seaPal(seaSky), x - 20, x + 20); }
  };

  const THEMES = Object.keys(ROOMS);
  const AVATAR_BG = { office: ['#c8835a', '#9a5a3c'], library: ['#9a6a48', '#6a4430'], cats: ['#b8a0c0', '#8a7298'], cafe: ['#b87454', '#8a4e36'], magic: ['#e0a060', '#b8662e'], sea: ['#4ea8cc', '#d8c498'] };

  // ---------- Hintergrund-Zwischenspeicher ----------
  // Je Welt und Höhe: deckt die ganze Fläche W × H2 ab, gezeichnet in den alten Koordinaten (um TOP verschoben).
  const backdropCache = new Map();
  function backdrop(theme, H2 = H + TOP) {
    const key = theme + '|' + H2 + (theme === 'cafe' ? '|' + PixelLocale.language : '');
    if (backdropCache.has(key)) return backdropCache.get(key);
    const room = ROOMS[theme];
    const [cv, c] = layer(W, H2);
    c.translate(0, TOP);
    room.room(c); room.holes?.(c); room.frames?.(c);
    if (backdropCache.size > 30) backdropCache.delete(backdropCache.keys().next().value);
    backdropCache.set(key, cv);
    return cv;
  }
  function seatLayout(positions, agents) {
    const layout = positions.map(([x, y], index) => ({ x, y, index, agent: null }));
    const rest = [];
    for (const a of agents) { const s = layout[a.seat]; if (s && !s.agent) s.agent = a; else rest.push(a); }
    for (const s of layout) if (!s.agent) s.agent = rest.shift() || null;
    return layout;
  }
  function paintWindows(c, room, sky, t) {
    const atmo = window.PixelAtmo;
    if (!atmo) { for (const [x, y, w, h] of room.windows) vgrad(c, x, y, w, h, '#2a2c5a', '#6a5a8a'); room.outside?.(c, t, sky); return; }
    atmo.paintSky(c, room.windows, sky, t, room.atmo);
    if (room.scenery) atmo.scenery(c, room.windows, room.scenery, sky, t, room.sceneryArea);
    room.outside?.(c, t, sky);
    if (!room.outdoor) atmo.precip(c, room.windows, sky, t, [0, room.atmo.top, W, room.atmo.bottom - room.atmo.top]);
  }

  function personFigure(c, x, base, look, status, t, age, seed, room) {
    const pose = status === 'work' ? (room.workPose || 'work') : status === 'input' ? 'input' : status === 'rest' ? 'rest' : 'idle';
    const frame = pose === 'work' ? Math.floor((t + seed) * 6) % 2
      : pose === 'read' ? (mod(t * .6 + seed, 3) < .45 ? 1 : 0)
      : pose === 'input' ? Math.floor(t * 4 + seed) % 2
      : pose === 'rest' ? (mod(t * .3 + seed, 4) < 1.1 ? 1 : 0) : 0;
    const closed = pose !== 'rest' && mod(t + seed * 1.7, 4.4) < .14;
    const cv = person(look, age, pose, frame, closed, Boolean(room.hat));
    c.drawImage(cv, Math.round(x - CX), Math.round(base - (T + 10)));
    const top = base - (T + 10) + HY;
    if (pose === 'rest' && frame === 0) steam(c, x - 1, base - 10 - 8, t, seed);
    if (status === 'work' && pose === 'work') ell(c, x - 2, top + 9, 6, 4, alpha('#bfe8ff', .1 + .04 * Math.sin(t * 5 + seed)));
    return { x, y: top + 6, top: room.hat ? top - 6 : look.hair === 'bun' || look.acc.includes('wizard') ? top - 4 : top };
  }
  function sparkles(c, x, y, t, col, seed) {
    for (let k = 0; k < 3; k++) {
      const ph = mod(t * 1.1 + k / 3 + seed, 1);
      const sx = x - 5 + k * 5 + Math.round(Math.sin((ph + k) * 6)), sy = y - Math.round(ph * 11), a = 1 - ph;
      P(c, sx, sy, alpha(col, a));
      if (k === 1 && ph < .5) { P(c, sx - 1, sy, alpha(col, a * .6)); P(c, sx + 1, sy, alpha(col, a * .6)); P(c, sx, sy - 1, alpha(col, a * .6)); P(c, sx, sy + 1, alpha(col, a * .6)); }
    }
  }

  // Vordere Platzreihe (y = 148) rückt in höheren Welten um FRONT nach vorne, die hintere (y = 110) bleibt.
  // Reihenfolge und Nummern der Plätze bleiben gleich.
  const rows = list => list.map(([x, y]) => [x, y > 130 ? y + FRONT : y]);
  function draw(canvas, theme, agents, time = 0, selectedId, shared = false) {
    if (!ROOMS[theme]) theme = THEMES[0];
    const room = ROOMS[theme];
    const st = window.PixelStretch;
    const lay = st ? st.layout(st.get()) : { H2: 165, top: 0, h: 165, front: 0 };
    const H2 = lay.H2;
    H = lay.h; TOP = lay.top; FRONT = lay.front;
    resize(canvas, W, H2);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H2);
    const atmo = window.PixelAtmo, baked = room.baked;
    const sky = atmo ? atmo.resolve(baked) : baked;
    const changed = Boolean(atmo) && !atmo.same(sky, baked);
    // Alles in den alten Koordinaten, nur um TOP nach unten verschoben (darüber Wand, Decke oder Himmel).
    c.save(); c.translate(0, TOP);
    paintWindows(c, room, sky, time);
    c.drawImage(backdrop(theme, H2), 0, -TOP);
    room.fx?.(c, time, sky);
    if (window.PixelMood) { c.save(); c.translate(0, -TOP); PixelMood.scenery(c, W, H2); c.restore(); }
    const layout = shared
      ? [...seatLayout(rows(SHARED.gpt), agents.filter(a => a.provider === 'gpt')), ...seatLayout(rows(SHARED.claude), agents.filter(a => a.provider === 'claude'))]
      : seatLayout(rows(SEATS), agents);
    layout.sort((a, b) => a.y - b.y || a.x - b.x);
    const out = [], marks = [];
    for (const { x, y, index, agent } of layout) {
      const occ = Boolean(agent) && agent.status !== 'open';
      const seed = noise(mod(agent?.index ?? index, 97) + x, 3) * 10;
      room.chair?.(c, x, y, index, time, occ);
      if (room.cats || room.fish) {
        if (!occ) continue;
        const p = dimFigure(c, agent, x, y, c => room.fish
          ? fishFigure(c, x, y, mod(agent.index, FISH.length), agent.status, time, seed, ageOf(agent.ageStage))
          : catFigure(c, x, y - 4, mod(agent.index, CATS.length), agent.status, time, seed));
        marks.push([p, agent, seed]);
        out.push({ id: agent.id, x: p.x / W, y: (p.y + TOP) / H2 });
        continue;
      }
      if (occ) {
        const p = dimFigure(c, agent, x, y, c => personFigure(c, x, y - 16, lookOf(agent.index), agent.status, time, ageOf(agent.ageStage), seed, room));
        marks.push([p, agent, seed]);
        out.push({ id: agent.id, x: p.x / W, y: (p.y + TOP) / H2 });
      }
      room.desk?.(c, x, y, occ, agent?.status, time, Math.floor(seed));
      if (occ && agent.status === 'work' && room.workPose === 'read') sparkles(c, x - 1, y - 22, time, room.accent, seed);
    }
    if (room.outdoor && atmo) atmo.precip(c, null, sky, time, [0, -TOP, W, H + TOP], changed ? .4 : 0);
    if (changed) {
      atmo.grade(c, sky, baked);
      if (room.beams) atmo.windowLight(c, room.beams, sky, [FLOOR, H], time, room.atmo.sun[0]);
      const lights = room.fish ? [] : layout.filter(s => s.agent && s.agent.status !== 'open').map(s => [s.x, s.y - 18, 22, 12]);
      atmo.glows(c, [...lights, ...(room.lamps?.() || [])], sky, baked);
      atmo.flash(c, sky, time);
    }
    for (const [p, agent, seed] of marks) {
      if (agent.status === 'input') bubble(c, p.x + 7, p.top - 14);
      else if (selectedId === agent.id) marker(c, p.x, p.top - 10, time);
      if (agent.status === 'rest' && (room.cats || room.fish || !agent.helpers?.length)) zzz(c, p.x + (room.cats ? 2 : room.fish ? (p.dir > 0 ? 6 : -10) : 8), p.top - 2, time, seed);
      if (agent.helpers?.length) {
        if (room.fish) helperFry(c, p, agent.helpers, time);
        else helperKittens(c, p.x - 20, p.top + (room.cats ? 0 : 4), agent.helpers, time, -9);
      }
    }
    c.restore();
    return out;
  }

  function avatar(canvas, index, ageStage, theme) {
    resize(canvas, 26, 26);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 26, 26);
    const [top, bottom] = AVATAR_BG[theme] || AVATAR_BG.office;
    R(c, 0, 0, 26, 26, top); R(c, 0, 19, 26, 7, bottom);
    for (let k = 0; k < 10; k++) P(c, noise(k, 5) * 26, noise(k, 6) * 18, mix(top, '#ffffff', .15));
    if (theme === 'cats') {
      c.drawImage(catSprite(mod(index, CATS.length), 'sit', 0, false), 13 - CCX, 24 - CBY);
      return;
    }
    if (theme === 'sea') { // Fisch mittig, der Kopf bleibt immer ganz sichtbar
      const cv = fishSprite(mod(index, FISH.length), 'swim', 0, false, ageOf(ageStage), 1), [x0, y0, x1, y1] = spriteBox(cv);
      let ox = Math.round(13 - (x0 + x1) / 2);
      if (x1 + ox > 24) ox = 24 - x1;
      c.drawImage(cv, ox, Math.round(13 - (y0 + y1) / 2));
      return;
    }
    const look = lookOf(index);
    const hatted = theme === 'magic' || look.acc.includes('wizard') || look.acc.includes('straw');
    c.drawImage(person(look, ageOf(ageStage), 'idle', 0, false, theme === 'magic'), 13 - CX, (hatted ? 8 : 5) - HY);
  }

  function thumbnail(canvas, theme) {
    const [sample] = layer();
    draw(sample, theme, [
      { id: 'a', index: 0, status: 'work', seat: 0, provider: 'gpt' }, { id: 'b', index: 12, status: 'rest', seat: 1, provider: 'gpt' },
      { id: 'c', index: 4, status: 'work', seat: 2, provider: 'gpt' }, { id: 'd', index: 16, status: 'input', seat: 3, provider: 'gpt' },
      { id: 'e', index: 20, status: 'done', seat: 4, provider: 'gpt' }
    ], 2.3, null, false);
    const th = Math.round(sample.height / 2); // Welten können höher sein (stretch.js)
    resize(canvas, 240, th);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 240, th);
    c.drawImage(sample, 0, 0, W, sample.height, 0, 0, 240, th);
  }

  window.KlassikNeuArt = { draw, avatar, thumbnail, appearances, catAppearances, fishAppearances, themes: THEMES };
})();
