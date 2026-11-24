/* Abenteuer – ein drittes Design für Pixelwarte.
   Kleine Rollenspiel-Helden (Wanderzauberer, Ritter, Bogenschützin, Zwerg, Goblin …) mit
   dunkler Kontur und hellem Sticker-Rand, dazu fünf Abenteuer-Welten.
   Gleiche Schnittstelle wie PixelArt und KieselArt (draw, avatar, thumbnail, appearances).
   art.js und kiesel.js bleiben unverändert. */
(() => {
  'use strict';
  const W = 480, FLOOR = 92;
  // Höhere Welten (stretch.js): Gezeichnet wird weiter in den alten 480×165-Koordinaten, aber um TOP
  // nach unten verschoben. Darüber wird Wand bzw. Himmel bis y = -TOP weitergezeichnet, der Boden reicht
  // bis y = H, und die vordere Platzreihe rückt um FRONT nach vorne. Bei 165 sind TOP = FRONT = 0.
  let H = 165, TOP = 0, FRONT = 0;
  const INK = '#2a1a14', STICKER = '#fcf3df', GOLD = '#e8b54a';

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
  // Nur im neu dazugekommenen Streifen über der alten Oberkante zeichnen.
  function upWall(c, fn) { if (TOP <= 0) return; c.save(); c.beginPath(); c.rect(0, -TOP, W, TOP); c.clip(); fn(); c.restore(); }
  const courses = (bh) => Math.ceil(TOP / bh) * bh; // Steinreihen nach oben fortsetzen, ohne Versatz an der alten Oberkante
  function clipRects(c, rects, fn) {
    c.save(); c.beginPath();
    for (const [x, y, w, h] of rects) c.rect(x, y, w, h);
    c.clip(); fn(); c.restore();
  }
  function archRows(x, y, w, h, fn) {
    const r = Math.floor(w / 2), cx = x + w / 2;
    for (let j = 0; j < h; j++) {
      if (j < r) {
        const dy = r - j - .5, half = Math.sqrt(Math.max(0, r * r - dy * dy));
        fn(Math.round(cx - half), y + j, Math.round(half * 2));
      } else fn(x, y + j, w);
    }
  }
  function floorPlanks(c, base, seam, rowH = 10, y0 = FLOOR) {
    seam = mix(base, seam, .6);
    R(c, 0, y0, W, H - y0, base);
    let r = 0;
    for (let y = y0; y < H; y += rowH, r++) {
      R(c, 0, y, W, 1, seam);
      R(c, 0, y + 1, W, 1, mix(base, '#ffffff', .035));
      for (let x = (r * 37) % 71; x < W; x += 71) R(c, x, y, 1, rowH, seam);
    }
  }
  function tiles(c, a, b, grout, y0 = FLOOR) {
    let y = y0, r = 0;
    while (y < H) {
      const rh = 7 + Math.floor(r * .9), tw = 24 + r * 2, off = (r % 2) * Math.floor(tw / 2);
      for (let x = -off; x < W; x += tw * 2) { R(c, x, y, tw, rh, a); R(c, x + tw, y, tw, rh, b); }
      if (grout) { R(c, 0, y, W, 1, grout); for (let x = -off; x < W; x += tw) R(c, x, y, 1, rh, grout); }
      y += rh; r++;
    }
  }

  // ---------- Requisiten ----------
  function books(c, x, y, w, seed) { // y = Regalboden
    const cols = ['#874f48', '#495d79', '#9c8049', '#536e54', '#665471', '#94644b', '#b5a68a', '#3e5860', '#75465b'];
    let i = x, k = 0;
    while (i < x + w - 2) {
      const bw = 3 + Math.floor(noise(k, seed) * 3), bh = 7 + Math.floor(noise(k, seed + 3) * 5);
      if (i + bw > x + w) break;
      const col = cols[Math.floor(noise(k, seed + 7) * cols.length)];
      R(c, i, y - bh, bw, bh, col);
      R(c, i, y - bh, 1, bh, mix(col, '#ffffff', .09));
      R(c, i + bw - 1, y - bh, 1, bh, mix(col, INK, .35));
      if (bh > 9 && k % 3 === 0) R(c, i, y - bh + 2, bw, 1, mix(col, '#ffe9a8', .24));
      i += bw + 1 + (k % 3 === 2 ? 5 : 0); k++;
    }
  }
  function bottles(c, x, y, w, seed, cols) { // y = Regalboden
    for (let i = x, k = 0; i < x + w - 4; k++, i += 11) {
      const col = cols[Math.floor(noise(k, seed) * cols.length)], light = mix(col, '#ffffff', .25);
      if (noise(k, seed + 1) > .5) {
        R(c, i + 1, y - 10, 2, 1, '#8a5a32'); R(c, i + 1, y - 9, 2, 3, mix(col, '#ffffff', .25));
        R(c, i, y - 6, 4, 6, col); P(c, i, y - 6, light); R(c, i + 3, y - 6, 1, 6, mix(col, INK, .3));
      } else {
        R(c, i + 1, y - 7, 2, 1, '#8a5a32'); R(c, i + 1, y - 6, 2, 2, mix(col, '#ffffff', .25));
        ell(c, i + 2, y - 2, 2, 2, col); P(c, i + 1, y - 3, light);
      }
    }
  }
  function bookcase(c, x, y, w, h, seed, wood = '#5a3a2a', dark = '#2e1c16') { // y = Oberkante
    R(c, x - 1, y - 1, w + 2, h + 1, INK);
    R(c, x, y, w, h, wood); R(c, x + 3, y + 3, w - 6, h - 6, dark);
    for (let sy = y + 17, k = 0; sy < y + h - 3; sy += 14, k++) { books(c, x + 4, sy, w - 8, seed + k); R(c, x + 3, sy, w - 6, 2, wood); }
    R(c, x, y, w, 2, mix(wood, '#ffffff', .18)); R(c, x, y, 2, h, mix(wood, '#ffffff', .1));
  }
  function stoneBlocks(c, x0, y0, w, h, base, alt, mortar, light, bh = 7, seed = 1) {
    // Breitere, weich gezeichnete Steine lassen die Wand als ruhige Fläche wirken.
    bh = Math.max(10, bh);
    R(c, x0, y0, w, h, mix(base, mortar, .45));
    for (let y = y0, r = 0; y < y0 + h; y += bh, r++) {
      let x = x0 - Math.floor(noise(r, seed) * 10);
      for (let k = 0; x < x0 + w; k++) {
        const bw = 20 + Math.floor(noise(k + r * 31, seed + 1) * 12);
        const col = noise(k + r * 17, seed + 2) > .55 ? alt : base;
        const xa = Math.max(x0, x + 1), xb = Math.min(x0 + w, x + bw), hb = Math.min(bh - 1, y0 + h - y);
        if (xb > xa && hb > 0) { R(c, xa, y, xb - xa, hb, col); R(c, xa, y, xb - xa, 1, mix(col, light, .3)); }
        x += bw;
      }
    }
  }
  function tankard(c, x, y) { // x,y = oben links
    R(c, x - 1, y - 1, 6, 7, INK); R(c, x + 4, y + 1, 2, 4, INK);
    R(c, x, y, 4, 5, '#9a6a3e'); R(c, x, y, 4, 1, '#fff1d0'); R(c, x, y + 2, 4, 1, '#c9d0d6');
    R(c, x + 3, y + 1, 1, 4, '#7a5230'); P(c, x + 5, y + 2, '#9a6a3e'); P(c, x + 5, y + 3, '#9a6a3e');
  }
  function fire(c, x, base, w, h, t, seed = 0) {
    const layers = [['#d9442a', 1, 1], ['#f28a2c', .78, .82], ['#ffcf4a', .55, .6], ['#fff2b8', .3, .34]];
    for (const [col, sw, sh] of layers) {
      const half = Math.max(1, Math.round(w / 2 * sw));
      for (let dx = -half; dx <= half; dx++) {
        const f = 1 - Math.pow(Math.abs(dx) / (half + .5), 1.6);
        const flick = .72 + .28 * Math.sin(t * 9 + dx * 1.9 + seed) * Math.sin(t * 5.3 + dx * .7 + seed * 2);
        const hh = Math.round(h * sh * f * flick);
        if (hh > 0) R(c, x + dx, base - hh, 1, hh, col);
      }
    }
    for (let k = 0; k < 2; k++) {
      const ph = mod(t * .9 + k / 2 + seed, 1);
      P(c, x + Math.round(Math.sin(k * 2.3 + t * 2) * w * .35), base - h * .7 - ph * h * .9, alpha(k % 2 ? '#ffd65a' : '#ff9a3a', 1 - ph));
    }
  }
  function pine(c, x, base, h, col) {
    for (let j = 0; j < h; j++) {
      const tier = Math.floor(h / 3), half = Math.floor((j % tier) * .55 + j * .22);
      R(c, x - half, base - h + j, half * 2 + 1, 1, col);
    }
    R(c, x, base, 1, 2, col);
  }
  function tent(c, cx, base, half, col, shade, door) {
    const h = Math.round(half * 1.5);
    for (let j = 0; j <= h; j++) {
      const w = Math.round(j / h * half);
      R(c, cx - w - 1, base - h + j, 1, 1, INK); R(c, cx + w + 1, base - h + j, 1, 1, INK);
      R(c, cx - w, base - h + j, w, 1, col); R(c, cx, base - h + j, w + 1, 1, shade);
    }
    const dh = Math.round(h * .55);
    for (let j = 0; j < dh; j++) { const w = Math.round(j / dh * half * .45); R(c, cx - w, base - dh + j, w * 2 + 1, 1, door); }
    R(c, cx, base - h - 3, 1, 4, '#5a3a24');
    R(c, cx - half - 2, base, half * 2 + 5, 1, mix(shade, INK, .5));
  }
  function hangingLantern(c, x, top, y) {
    R(c, x, top, 1, y - top, '#3a2c26');
    R(c, x - 3, y, 7, 1, '#2e211c'); R(c, x - 2, y + 1, 5, 6, '#2e211c'); R(c, x - 1, y + 2, 3, 4, '#ffd36a');
    P(c, x, y + 3, '#fff4c8'); R(c, x - 3, y + 7, 7, 1, '#2e211c');
  }
  function barrel(c, x, y) { // x = Mitte, y = Boden
    for (let j = -1; j <= 16; j++) { const half = j < 2 || j > 13 ? 7 : 8; R(c, x - half, y - 16 + j, half * 2, 1, INK); }
    for (let j = 0; j < 16; j++) { const half = j < 2 || j > 13 ? 6 : 7; R(c, x - half, y - 16 + j, half * 2, 1, '#9a6538'); }
    for (const i of [-4, 0, 4]) R(c, x + i, y - 15, 1, 14, '#7e5029');
    R(c, x + 4, y - 14, 3, 12, '#7e5029');
    R(c, x - 7, y - 13, 14, 1, '#4f4a52'); R(c, x - 7, y - 4, 14, 1, '#4f4a52');
    R(c, x - 5, y - 16, 10, 1, '#b8814a');
  }

  // ---------- Figuren: Helden ----------
  // Sprite 40×46, Figurmitte CX, Füsse enden bei BY, Kopf beginnt bei HY.
  const SW = 40, SH = 46, CX = 20, BY = 42, HY = BY - 22;
  const SKIN = {
    hell: ['#f6cfa8', '#dca27c'], rosig: ['#efbb94', '#cf8f6b'], oliv: ['#d8a274', '#b07a52'],
    braun: ['#a8714a', '#83532f'], dunkel: ['#7a4c30', '#5c3520'], gruen: ['#9cbc4f', '#6f8f34'], moos: ['#86a95a', '#5e7e3c']
  };
  const HAIR = {
    braun: ['#7a4a2a', '#5a321b'], dunkel: ['#3d2a20', '#271a13'], blond: ['#e9c25a', '#c0953a'], rot: ['#d2552e', '#a63c1f'],
    kupfer: ['#c8743a', '#9a5225'], schwarz: ['#2d2630', '#1b161d'], grau: ['#c9c4bd', '#9c968f'], weiss: ['#f1ede6', '#cfc8bd'],
    kastanie: ['#8e4f2e', '#6a361d']
  };
  const STEEL = ['#a7afb9', '#6f7782', '#d5dbe0'];
  const LEATHER = ['#7a5434', '#553a22', '#9c7048'];
  const tone = col => [col, mix(col, '#1c1022', .3), mix(col, '#fff4dc', .3)];
  const CLASS = {
    wanderer: { tunic: 'second', hat: 'pointy', hair: 'short', item: 'staff', back: 'pack' },
    knight: { tunic: 'steel', hat: 'helmet', hair: 'none', item: 'sword', armor: true },
    archer: { tunic: 'second', hat: 'hood', hair: 'none', item: 'bow', back: 'quiver' },
    ranger: { tunic: 'main', hat: null, hair: 'spiky', item: 'torch', back: 'pack' },
    rogue: { tunic: 'main', hat: null, hair: 'ponytail', item: 'dagger', scarf: true },
    witch: { tunic: 'second', robe: true, hat: 'pointyL', hair: 'long', item: 'wand' },
    sage: { tunic: 'second', robe: true, hat: 'droopy', hair: 'short', item: 'crystal', beard: 'long' },
    dwarf: { tunic: 'main', hat: null, hair: 'short', item: 'axe', beard: 'big', armor: true },
    goblin: { tunic: 'main', hat: null, hair: 'tuft', item: 'lantern', ears: true, rags: true },
    bard: { tunic: 'second', hat: 'cap', hair: 'short', item: 'lute' }
  };
  const LOOKS = [
    ['Fenn', 'Wanderzauberer mit braunem Hut', 'wanderer', 'hell', 'braun', '#7b4b2c', '#2f8f8b'],
    ['Ilvy', 'Wanderzauberin mit grünem Hut', 'wanderer', 'rosig', 'kupfer', '#4f6b3a', '#b4553d'],
    ['Oren', 'Wanderzauberer mit grauem Hut', 'wanderer', 'braun', 'schwarz', '#6c6a74', '#3f6aa0'],
    ['Mira', 'Wanderzauberin mit Pflaumenhut', 'wanderer', 'oliv', 'dunkel', '#6b3f6e', '#d29a3c'],
    ['Bran', 'Ritter mit rotem Federbusch', 'knight', 'hell', 'braun', '#d6423a', '#2f5d9a'],
    ['Gwen', 'Ritterin mit blauem Federbusch', 'knight', 'rosig', 'blond', '#3f78c8', '#c9a03a'],
    ['Tor', 'Ritter mit grünem Federbusch', 'knight', 'braun', 'schwarz', '#4f9a4a', '#8a2f3a'],
    ['Sela', 'Ritterin mit weissem Federbusch', 'knight', 'dunkel', 'schwarz', '#f1ede6', '#5a3f8a'],
    ['Lia', 'Bogenschützin mit grüner Kapuze', 'archer', 'hell', 'braun', '#55783a', '#6f8f3e'],
    ['Rook', 'Bogenschütze mit brauner Kapuze', 'archer', 'oliv', 'dunkel', '#7a5434', '#4f6b3a'],
    ['Nim', 'Bogenschützin mit roter Kapuze', 'archer', 'braun', 'schwarz', '#a8362f', '#6b4a33'],
    ['Ash', 'Bogenschütze mit grauer Kapuze', 'archer', 'rosig', 'blond', '#6f7480', '#3d5a6e'],
    ['Arlo', 'Späher mit Fackel', 'ranger', 'hell', 'blond', '#5f8a3c', '#7a5434'],
    ['Kesi', 'Späherin mit Fackel', 'ranger', 'dunkel', 'schwarz', '#b0703a', '#3f6a5a'],
    ['Juri', 'Späher mit Lederweste', 'ranger', 'rosig', 'kupfer', '#7a5434', '#4f7fa8'],
    ['Tamsin', 'Späherin mit blauer Tunika', 'ranger', 'oliv', 'braun', '#3f6aa0', '#b08a4a'],
    ['Vex', 'Abenteurerin mit Pferdeschwanz', 'rogue', 'hell', 'kastanie', '#8a5a36', '#c9433a'],
    ['Kade', 'Schurke mit gelbem Halstuch', 'rogue', 'braun', 'schwarz', '#4a4352', '#d6a13a'],
    ['Runa', 'Abenteurerin mit grüner Weste', 'rogue', 'rosig', 'rot', '#4f6b3a', '#e1c58a'],
    ['Sly', 'Schurkin mit violettem Tuch', 'rogue', 'oliv', 'dunkel', '#5a3f2e', '#7a4fa8'],
    ['Ember', 'Feuermagierin mit rotem Hut', 'witch', 'hell', 'rot', '#c8402f', '#6b3a6e'],
    ['Nyx', 'Hexe mit schwarzem Hut', 'witch', 'rosig', 'schwarz', '#3a3242', '#2f6f6a'],
    ['Lune', 'Mondmagierin mit blauem Hut', 'witch', 'dunkel', 'blond', '#3a4f9a', '#8a6fc8'],
    ['Fiora', 'Kräuterhexe mit grünem Hut', 'witch', 'oliv', 'kupfer', '#4f7a3a', '#8a4f3a'],
    ['Aldo', 'Weiser mit blauem Hut', 'sage', 'hell', 'weiss', '#3f6a9a', '#35608e'],
    ['Merrin', 'Weiser mit grauem Hut', 'sage', 'rosig', 'grau', '#7a7d88', '#5d6070'],
    ['Osric', 'Sternenweiser mit Purpurhut', 'sage', 'braun', 'weiss', '#5a3f8a', '#46347a'],
    ['Thalan', 'Waldweiser mit grünem Hut', 'sage', 'oliv', 'braun', '#4f6f3a', '#5a4632'],
    ['Brok', 'Zwerg mit rotem Bart', 'dwarf', 'rosig', 'rot', '#8a8f99', '#8a5a36'],
    ['Gundi', 'Zwergin mit Kupferbart', 'dwarf', 'hell', 'kupfer', '#6f7480', '#3f6aa0'],
    ['Ulf', 'Zwerg mit schwarzem Bart', 'dwarf', 'braun', 'schwarz', '#8a8f99', '#a8362f'],
    ['Hekla', 'Zwergin mit blondem Bart', 'dwarf', 'oliv', 'blond', '#7a7f8a', '#4f7a3a'],
    ['Grub', 'Goblin mit Laterne', 'goblin', 'gruen', 'dunkel', '#7a5a3a', '#5a4632'],
    ['Snik', 'Goblin mit Flickenweste', 'goblin', 'moos', 'schwarz', '#5a6b8a', '#8a5a36'],
    ['Pog', 'Goblin mit Lumpenhemd', 'goblin', 'gruen', 'braun', '#8a6a4a', '#4f4a3a'],
    ['Mork', 'Goblin mit rotem Kittel', 'goblin', 'moos', 'grau', '#8a3a3a', '#3a3242'],
    ['Lio', 'Barde mit rotem Federhut', 'bard', 'hell', 'blond', '#c8402f', '#3f6aa0'],
    ['Cora', 'Bardin mit grüner Kappe', 'bard', 'braun', 'dunkel', '#4f8a4a', '#d29a3c'],
    ['Emil', 'Barde mit violetter Kappe', 'bard', 'rosig', 'kastanie', '#7a4fa8', '#3f8a7a'],
    ['Sunna', 'Bardin mit blauer Kappe', 'bard', 'dunkel', 'schwarz', '#3f6aa0', '#c8402f']
  ].map(([name, description, cls, skin, hair, main, second], id) => ({ id, name, description, shape: cls, cls, skin, hair, main, second }));
  const appearances = LOOKS.map(({ name, description, shape }) => ({ name, description, shape }));
  const lookOf = index => LOOKS[mod(index, LOOKS.length)];
  const ageOf = v => Number.isInteger(v) ? Math.min(3, Math.max(0, v)) : 0;
  const AGE_GREY = [0, .3, .62, .9]; // mit dem Alter einer Sitzung werden Haare und Bärte grau
  function colorsOf(look, age) {
    const g = AGE_GREY[age], [hb, hs] = HAIR[look.hair], [sb, ss] = SKIN[look.skin];
    return {
      skin: sb, skinS: ss,
      hair: g ? mix(hb, '#e6e2dc', g) : hb, hairS: g ? mix(hs, '#b9b3ab', g) : hs,
      main: tone(look.main), second: tone(look.second)
    };
  }

  const HEAD = [[-4, 8], [-5, 10], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-5, 10], [-4, 8]];
  const POINTY = [
    '...............hh...',
    '.............hhh....',
    '...........lhhh.....',
    '..........lhhs......',
    '.........lhhhs......',
    '........lhhhhs......',
    '.......lhhhhhss.....',
    '......lhhhhhhhs.....',
    '.....lhhhhhhhhss....',
    '.....bbbbbbbbbbb....',
    '.BBBBBBBBBBBBBBBBBB.',
    '..dddddddddddddddd..'
  ];
  const POINTY_L = POINTY.map(r => r.split('').reverse().join(''));
  const DROOPY = [
    '........hhhh........',
    '.......lhhhhhh......',
    '.......lhhhhhhhs....',
    '......lhhhyhhhshs...',
    '......lhhyyyhhs.hs..',
    '......lhhhyhhhs..hh.',
    '.....lhhhhhhhhhs.tt.',
    '.....lhhhhhhhhhs....',
    '....bbbbbbbbbbbb....',
    '..BBBBBBBBBBBBBBBB..',
    '...dddddddddddddd...'
  ];
  const PLUME = ['..pppp..', '.ppppps.', 'pp..pps.', 'p...pps.', '....gg..'];
  const EAR = ['ss..', '.kks', '..kk'];
  const SHIELD = ['mmmmmm', 'mwwwwm', 'mwggwm', 'mwggwm', 'mwwwwm', '.mwwm.', '..mm..'];

  function hairOn(c, style, col) {
    const h = col.hair, s = col.hairS;
    if (style === 'none') return;
    if (style === 'tuft') { P(c, CX - 1, HY - 1, h); P(c, CX, HY - 2, h); P(c, CX + 1, HY - 1, s); return; }
    if (style === 'fringe') { R(c, CX - 3, HY + 3, 6, 1, h); P(c, CX - 4, HY + 4, h); P(c, CX - 1, HY + 4, h); P(c, CX + 3, HY + 4, s); return; }
    for (let j = 0; j < 3; j++) { const [dx, w] = HEAD[j]; R(c, CX + dx, HY + j, w, 1, h); }
    R(c, CX - 6, HY + 3, 12, 1, h);
    R(c, CX + 1, HY + 1, 1, 3, s); R(c, CX - 2, HY + 2, 1, 2, s); R(c, CX + 3, HY + 2, 3, 2, s);
    P(c, CX - 5, HY + 4, h); P(c, CX - 4, HY + 4, h); P(c, CX + 1, HY + 4, s); P(c, CX + 4, HY + 4, s);
    R(c, CX - 6, HY + 4, 1, 3, h); R(c, CX + 5, HY + 4, 1, 3, s);
    if (style === 'long') { R(c, CX - 6, HY + 4, 1, 7, h); R(c, CX + 5, HY + 4, 1, 7, s); }
    if (style === 'spiky') { R(c, CX - 5, HY - 1, 4, 1, h); P(c, CX - 4, HY - 2, h); R(c, CX - 1, HY - 1, 3, 1, h); P(c, CX, HY - 2, h); R(c, CX + 2, HY - 1, 3, 1, s); P(c, CX + 3, HY - 2, s); P(c, CX + 5, HY + 1, s); P(c, CX - 6, HY + 1, h); }
    if (style === 'ponytail') { P(c, CX + 5, HY + 2, '#c9433a'); P(c, CX + 5, HY + 3, '#c9433a'); }
  }
  function beardOn(c, style, col) {
    const h = col.hair, s = col.hairS;
    const rows = style === 'big'
      ? [[-6, 12], [-6, 12], [-5, 10], [-5, 10], [-4, 8], [-3, 6], [-2, 4], [-1, 2]]
      : [[-5, 10], [-4, 8], [-4, 8], [-3, 6], [-3, 6], [-3, 6], [-2, 4], [-2, 4], [-1, 2]];
    R(c, CX - 6, HY + 5, 1, 3, h); R(c, CX + 5, HY + 5, 1, 3, s);
    rows.forEach(([dx, w], j) => { R(c, CX + dx, HY + 8 + j, w, 1, h); R(c, CX + dx + w - 1, HY + 8 + j, 1, 1, s); });
    R(c, CX - 3, HY + 8, 6, 1, s);
    P(c, CX - 1, HY + 7, col.skinS); P(c, CX, HY + 7, col.skinS);
    P(c, CX - 3, HY + 11, s); P(c, CX + 1, HY + 12, s); P(c, CX - 1, HY + 14, s);
  }
  function hatOn(c, look, k, col) {
    const [mb, ms, ml] = col.main;
    const band = look.cls === 'witch' ? col.second[0] : mix(mb, INK, .4);
    if (k.hat === 'pointy' || k.hat === 'pointyL') {
      sprite(c, CX - 10, HY - 9, k.hat === 'pointy' ? POINTY : POINTY_L, { h: mb, s: ms, l: ml, b: band, B: mb, d: ms });
    } else if (k.hat === 'droopy') {
      sprite(c, CX - 10, HY - 8, DROOPY, { h: mb, s: ms, l: ml, b: band, B: mb, d: ms, y: GOLD, t: GOLD });
    } else if (k.hat === 'hood') {
      const OUT = [[-1, 2], [-3, 6], [-5, 10], [-6, 12], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-7, 14], [-6, 12]];
      OUT.forEach(([dx, w], j) => {
        const y = HY - 2 + j;
        R(c, CX + dx, y, w, 1, mb);
        if (j > 1) { R(c, CX + dx + w - 2, y, 2, 1, ms); P(c, CX + dx, y, ml); }
      });
      const FACE = [[-3, 6], [-4, 8], [-4, 8], [-4, 8], [-4, 8], [-4, 8], [-4, 8], [-3, 6]];
      FACE.forEach(([dx, w], j) => R(c, CX + dx, HY + 3 + j, w, 1, col.skin));
      R(c, CX + 3, HY + 4, 1, 6, col.skinS);
      P(c, CX - 4, HY + 7, mix(col.skin, '#ff6f6f', .3)); P(c, CX + 2, HY + 7, mix(col.skin, '#ff6f6f', .3));
      R(c, CX - 7, BY - 11, 14, 2, mb); R(c, CX + 5, BY - 11, 2, 2, ms); R(c, CX - 7, BY - 9, 14, 1, ms);
      hairOn(c, 'fringe', col);
    } else if (k.hat === 'helmet') {
      const [sb, ss, sl] = STEEL;
      const HL = [[-4, 8], [-5, 10], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-6, 12], [-5, 10], [-4, 8]];
      HL.forEach(([dx, w], j) => { const y = HY - 1 + j; R(c, CX + dx, y, w, 1, sb); P(c, CX + dx, y, sl); R(c, CX + dx + w - 2, y, 2, 1, ss); });
      R(c, CX - 3, HY, 4, 1, sl);
      R(c, CX - 5, HY + 4, 10, 2, GOLD); R(c, CX - 5, HY + 5, 10, 1, '#b8862e'); R(c, CX - 1, HY + 6, 2, 3, GOLD); P(c, CX, HY + 8, '#b8862e');
      P(c, CX - 5, HY + 8, sl); P(c, CX + 4, HY + 8, ss);
      sprite(c, CX - 4, HY - 6, PLUME, { p: mb, s: ms, g: GOLD });
    } else if (k.hat === 'cap') {
      R(c, CX - 4, HY - 2, 7, 1, mb); R(c, CX - 6, HY - 1, 11, 1, mb); R(c, CX - 7, HY, 14, 2, mb); R(c, CX - 7, HY + 2, 14, 1, ms);
      R(c, CX - 6, HY - 1, 3, 1, ml); P(c, CX - 7, HY, ml);
      line(c, CX + 3, HY - 1, CX + 7, HY - 7, '#f6efe0'); line(c, CX + 4, HY - 1, CX + 8, HY - 6, '#e2d6bd'); P(c, CX + 8, HY - 8, col.second[0]);
    }
  }
  function itemIn(c, k, s, frame) {
    const ic = s > 0 ? CX + 6 : CX - 7, wood = '#8a5a32';
    switch (k.item) {
      case 'staff':
        R(c, ic, BY - 26, 1, 25, wood); R(c, ic - 1, BY - 28, 3, 2, '#a8703f'); P(c, ic + s, BY - 29, '#a8703f'); break;
      case 'crystal':
        R(c, ic, BY - 24, 1, 23, '#5e3b20'); P(c, ic - 1, BY - 25, '#5e3b20'); P(c, ic + 1, BY - 25, '#5e3b20');
        R(c, ic - 1, BY - 29, 3, 4, '#7fd6ec'); P(c, ic, BY - 30, '#7fd6ec'); P(c, ic - 1, BY - 29, '#e2f9ff'); P(c, ic + 1, BY - 26, '#4a9ec0'); break;
      case 'wand':
        R(c, ic, BY - 17, 1, 11, '#5a3a2a'); R(c, ic - 1, BY - 19, 3, 2, '#e8553c'); P(c, ic, BY - 20, '#ffb08a'); break;
      case 'sword':
        R(c, ic, BY - 20, 1, 12, '#dfe4e8'); P(c, ic, BY - 21, '#ffffff'); R(c, ic - 1, BY - 8, 3, 1, GOLD); P(c, ic, BY - 5, GOLD); break;
      case 'torch':
        R(c, ic, BY - 13, 1, 8, '#6b4428'); R(c, ic - 1, BY - 15, 3, 2, '#9a7a52');
        sprite(c, ic - 1, BY - 20, frame ? ['o..', 'oo.', 'ooo', 'oyo', 'yyy'] : ['.o.', '.oo', 'oyo', 'oyo', 'oyy'], { o: '#f07a2c', y: '#ffd65a' }); break;
      case 'dagger':
        R(c, ic - 1, BY - 5, 3, 1, GOLD); R(c, ic, BY - 4, 1, 4, '#dfe4e8'); break;
      case 'axe':
        R(c, ic, BY - 19, 1, 17, wood);
        [2, 3, 4, 4, 3, 2].forEach((w, j) => R(c, s > 0 ? ic + 1 : ic - w, BY - 20 + j, w, 1, j === 0 || j === 5 ? '#9aa3ad' : '#cfd5da'));
        P(c, ic - s, BY - 18, '#9aa3ad'); break;
      case 'bow':
        for (let j = 0; j <= 16; j++) P(c, ic + s * Math.round(2.4 * (1 - Math.sin(Math.PI * j / 16))), BY - 21 + j, wood);
        R(c, ic + s * 2, BY - 20, 1, 15, '#efe6cf'); break;
      case 'lantern':
        P(c, ic, BY - 5, '#3a2a20'); R(c, ic - 1, BY - 4, 3, 1, '#5a4a3a'); R(c, ic - 1, BY - 3, 3, 2, '#ffd65a');
        P(c, ic, BY - 3, '#fff3c0'); R(c, ic - 1, BY - 1, 3, 1, '#5a4a3a'); break;
      case 'lute':
        if (s > 0) {
          ell(c, CX + 2, BY - 7, 3, 2, '#c98a4a'); P(c, CX + 2, BY - 7, '#5a3a24'); R(c, CX, BY - 8, 4, 1, '#e8c890');
          R(c, CX - 6, BY - 8, 6, 1, wood); R(c, CX - 9, BY - 9, 3, 2, '#6b4428');
        }
        break;
    }
  }

  // Wandelt die gezeichneten Flächen in eine Figur mit dunkler Kontur und hellem Sticker-Rand.
  function outline(c) {
    const img = c.getImageData(0, 0, SW, SH), d = img.data, n = SW * SH;
    const ring = (on, diag) => {
      const out = new Uint8Array(n);
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
        const i = y * SW + x;
        if (on[i]) continue;
        let hit = (x > 0 && on[i - 1]) || (x < SW - 1 && on[i + 1]) || (y > 0 && on[i - SW]) || (y < SH - 1 && on[i + SW]);
        if (!hit && diag) hit = (x > 0 && y > 0 && on[i - SW - 1]) || (x < SW - 1 && y > 0 && on[i - SW + 1]) || (x > 0 && y < SH - 1 && on[i + SW - 1]) || (x < SW - 1 && y < SH - 1 && on[i + SW + 1]);
        if (hit) out[i] = 1;
      }
      return out;
    };
    const filled = new Uint8Array(n);
    for (let i = 0; i < n; i++) filled[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    const ink = ring(filled, false);
    const paint = (mask, col) => { const [r, g, b] = rgb(col); for (let i = 0; i < n; i++) if (mask[i]) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } };
    paint(ink, INK);
    for (let i = 0; i < n; i++) if (ink[i]) filled[i] = 1;
    paint(ring(filled, true), STICKER);
    c.putImageData(img, 0, 0);
  }

  const heroCache = new Map();
  function hero(look, age, pose, frame) {
    const key = look.id + ':' + age + ':' + pose + ':' + frame;
    if (heroCache.has(key)) return heroCache.get(key);
    const [cv, c] = layer(SW, SH);
    const k = CLASS[look.cls], col = colorsOf(look, age);
    const [tb, ts, tl] = k.tunic === 'steel' ? STEEL : k.tunic === 'main' ? col.main : col.second;
    const edge = mix(ts, INK, .45);
    const holds = pose === 'idle' ? 1 : pose === 'input' ? -1 : 0;

    // Rücken: lange Haare, Zopf, Rucksack, Köcher
    if (k.hair === 'long') { R(c, CX - 7, HY + 3, 2, 12, col.hairS); R(c, CX + 5, HY + 3, 2, 12, col.hairS); }
    if (k.hair === 'ponytail') { R(c, CX + 5, HY + 2, 3, 3, col.hair); R(c, CX + 6, HY + 5, 3, 3, col.hairS); R(c, CX + 7, HY + 8, 2, 3, col.hairS); P(c, CX + 8, HY + 11, col.hairS); }
    if (k.back === 'pack') {
      R(c, CX - 10, BY - 17, 5, 11, LEATHER[0]); R(c, CX - 10, BY - 17, 5, 2, LEATHER[2]); R(c, CX - 10, BY - 12, 5, 1, LEATHER[1]);
      R(c, CX - 9, BY - 20, 6, 3, '#b5523b'); R(c, CX - 9, BY - 20, 6, 1, '#d0705a');
    }
    if (k.back === 'quiver') {
      R(c, CX - 9, BY - 18, 3, 9, LEATHER[1]); R(c, CX - 9, BY - 18, 3, 1, LEATHER[2]);
      R(c, CX - 9, BY - 22, 1, 4, '#e2d6bd'); R(c, CX - 7, BY - 23, 1, 5, '#e2d6bd');
      P(c, CX - 9, BY - 23, '#d24a3a'); P(c, CX - 7, BY - 24, '#d24a3a');
    }
    // Füsse
    const boot = k.armor ? '#55525e' : '#5a3a24', bootL = mix(boot, '#ffffff', .22);
    if (k.robe) { R(c, CX - 4, BY - 1, 3, 1, boot); R(c, CX + 1, BY - 1, 3, 1, boot); }
    else if (k.rags) { R(c, CX - 4, BY - 3, 3, 3, col.skin); R(c, CX + 1, BY - 3, 3, 3, col.skin); R(c, CX - 4, BY - 1, 3, 1, col.skinS); R(c, CX + 1, BY - 1, 3, 1, col.skinS); }
    else { R(c, CX - 4, BY - 3, 3, 3, boot); R(c, CX + 1, BY - 3, 3, 3, boot); R(c, CX - 4, BY - 3, 3, 1, bootL); R(c, CX + 1, BY - 3, 3, 1, bootL); }
    // Tunika oder Robe
    const rows = k.robe ? 10 : 8;
    for (let j = 0; j < rows; j++) {
      const half = k.robe ? (j < 4 ? 5 : j < 7 ? 6 : 7) : (j < 6 ? 5 : 6), y = BY - 11 + j;
      R(c, CX - half, y, half * 2, 1, tb); R(c, CX + half - 2, y, 2, 1, ts); P(c, CX - half, y, tl);
    }
    R(c, CX - (k.robe ? 7 : 6), BY - 12 + rows, k.robe ? 14 : 12, 1, ts);
    if (look.cls === 'knight') {
      const [qb, qs, ql] = col.second;
      R(c, CX - 2, BY - 11, 4, 7, qb); R(c, CX - 2, BY - 11, 1, 7, ql); R(c, CX + 1, BY - 11, 1, 7, qs);
      P(c, CX - 1, BY - 9, GOLD); P(c, CX, BY - 9, GOLD);
    }
    if (look.cls === 'dwarf') { R(c, CX - 6, BY - 5, 12, 2, col.second[0]); R(c, CX + 4, BY - 5, 2, 2, col.second[1]); }
    if (k.back === 'pack') { R(c, CX - 4, BY - 11, 1, 5, LEATHER[1]); R(c, CX + 3, BY - 11, 1, 5, LEATHER[1]); }
    if (look.cls === 'archer') line(c, CX + 3, BY - 11, CX - 4, BY - 6, LEATHER[1]);
    if (look.cls === 'bard') line(c, CX - 4, BY - 11, CX + 3, BY - 5, col.main[0]);
    if (k.rags) { c.clearRect(CX - 6, BY - 4, 1, 1); c.clearRect(CX - 2, BY - 4, 2, 1); c.clearRect(CX + 3, BY - 4, 1, 1); R(c, CX + 1, BY - 10, 2, 2, col.second[2]); }
    if (look.cls !== 'sage') {
      const beltY = k.robe ? BY - 7 : BY - 6;
      const belt = look.cls === 'ranger' || look.cls === 'goblin' ? col.second[1] : look.cls === 'witch' ? col.main[0] : LEATHER[1];
      R(c, CX - 5, beltY, 10, 1, belt); R(c, CX - 1, beltY, 2, 1, GOLD);
    }
    if (k.scarf) { const [fb, fs] = col.second; R(c, CX - 5, BY - 11, 10, 2, fb); R(c, CX - 5, BY - 10, 10, 1, fs); R(c, CX + 2, BY - 9, 2, 3, fs); }
    // Gegenstand (vor den Händen, damit die Hand ihn hält)
    if (holds) itemIn(c, k, holds, frame);
    // Arme
    const arm = (x, y, w, h) => R(c, x, y, w, h, tb);
    const hand = (x, y) => { R(c, x, y, 2, 2, col.skin); P(c, x + 1, y + 1, col.skinS); };
    if (pose === 'work') {
      arm(CX - 7, BY - 11, 2, 4); arm(CX - 6, BY - 7, 4, 2); R(c, CX - 5, BY - 8, 3, 1, edge); hand(CX - 3, BY - 6 - (frame ? 1 : 0));
      arm(CX + 5, BY - 11, 2, 4); arm(CX + 2, BY - 7, 4, 2); R(c, CX + 2, BY - 8, 3, 1, edge); hand(CX + 1, BY - 6 - (frame ? 0 : 1));
    } else if (pose === 'read') {
      arm(CX - 7, BY - 11, 2, 3); arm(CX + 5, BY - 11, 2, 3);
    } else {
      arm(CX - 7, BY - 11, 2, 4); R(c, CX - 5, BY - 10, 1, 3, edge); hand(CX - 7, BY - 7);
      if (pose === 'idle') { arm(CX + 5, BY - 11, 2, 4); R(c, CX + 4, BY - 10, 1, 3, edge); hand(CX + 5, BY - 7); }
      else if (pose === 'roast') {
        arm(CX + 5, BY - 11, 2, 2); arm(CX + 6, BY - 10, 3, 2); hand(CX + 8, BY - 10);
        line(c, CX + 10, BY - 10, CX + 15, BY - 15, '#7a5230');
        R(c, CX + 15, BY - 18, 3, 3, '#fbf3e6'); P(c, CX + 15, BY - 16, '#e9c48e'); P(c, CX + 17, BY - 18, '#ffffff');
      }
    }
    // Kopf
    if (k.hat !== 'helmet') {
      HEAD.forEach(([dx, w], j) => R(c, CX + dx, HY + j, w, 1, col.skin));
      R(c, CX + 5, HY + 3, 1, 6, col.skinS); R(c, CX + 3, HY + 9, 2, 1, col.skinS);
      P(c, CX - 5, HY + 7, mix(col.skin, '#ff6f6f', .3)); P(c, CX + 4, HY + 7, mix(col.skin, '#ff6f6f', .3));
      if (k.ears) {
        sprite(c, CX - 10, HY + 3, EAR, { s: col.skinS, k: col.skin });
        sprite(c, CX + 6, HY + 3, EAR.map(r => r.split('').reverse().join('')), { s: col.skinS, k: col.skin });
      }
      hairOn(c, k.hair, col);
    }
    if (k.beard) beardOn(c, k.beard, col);
    if (k.hat) hatOn(c, look, k, col);
    // Vordergrund: Schild, Krug, erhobener Arm
    if (look.cls === 'knight' && holds) sprite(c, CX - 11, BY - 12, SHIELD, { m: STEEL[1], w: col.second[0], g: GOLD });
    if (pose === 'read') {
      R(c, CX - 6, BY - 10, 12, 5, '#7a2f2a'); R(c, CX - 5, BY - 10, 5, 3, '#f6ead0'); R(c, CX, BY - 10, 5, 3, '#e9dcbc');
      R(c, CX - 4, BY - 9, 3, 1, '#b8a888'); R(c, CX + 1, BY - 9, 3, 1, '#b8a888'); R(c, CX - 6, BY - 6, 12, 1, '#5a1f1c');
      if (frame) { R(c, CX, BY - 12, 3, 2, '#f6ead0'); P(c, CX + 2, BY - 11, '#d9cba8'); }
      hand(CX - 7, BY - 9); hand(CX + 5, BY - 9);
    }
    if (pose === 'rest') { arm(CX + 5, BY - 11, 2, 2); arm(CX + 3, BY - 10, 3, 2); hand(CX + 1, BY - 10); tankard(c, CX + 1, BY - 14); }
    if (pose === 'input') { arm(CX + 5, BY - 11, 2, 1); arm(CX + 6, BY - 15, 2, 4); hand(CX + 6 + frame, BY - 17); }
    outline(c);
    heroCache.set(key, cv);
    return cv;
  }

  // Augen werden pro Bild gezeichnet (Blinzeln, Stimmung). Sie liegen symmetrisch, gelten also auch gespiegelt.
  function eyes(c, x, top, look, mood, t, seed) {
    if (CLASS[look.cls].hat === 'helmet') return;
    const blink = mod(t + seed * 1.7, 4.4) < .14, lx = x - 3, rx = x + 2;
    if (mood === 'rest' || blink) { R(c, lx - 1, top + 6, 2, 1, INK); R(c, rx, top + 6, 2, 1, INK); }
    else if (mood === 'input') { R(c, lx, top + 4, 1, 3, INK); R(c, rx, top + 4, 1, 3, INK); }
    else if (mood === 'work') { R(c, lx, top + 6, 1, 2, INK); R(c, rx, top + 6, 1, 2, INK); }
    else { R(c, lx, top + 5, 1, 2, INK); R(c, rx, top + 5, 1, 2, INK); }
  }
  function steam(c, x, y, t, seed) {
    for (let k = 0; k < 2; k++) {
      const ph = mod(t * .7 + k * .5 + seed, 1);
      P(c, x + k * 2 + Math.round(Math.sin((ph + k) * 7)), y - Math.round(ph * 7), alpha('#ffffff', .8 - ph * .7));
    }
  }
  function note(c, x, y, t, seed) {
    const ph = mod(t * .5 + seed, 1);
    if (ph > .8) return;
    sprite(c, x + Math.round(Math.sin(ph * 6) * 2), y - Math.round(ph * 9), ['.oo', '.o.', 'oo.', 'oo.'], { o: alpha('#fff3c8', 1 - ph) });
  }
  function heroFigure(c, x, base, look, status, t, age, seed, room, flip) {
    const pose = status === 'work' ? (room.workPose || 'work') : status === 'input' ? 'input' : status === 'rest' ? (room.restPose || 'rest') : 'idle';
    const frame = pose === 'work' ? Math.floor((t + seed) * 6) % 2
      : pose === 'read' ? (mod(t * .6 + seed, 3) < .45 ? 1 : 0)
      : pose === 'input' ? Math.floor(t * 4 + seed) % 2
        : pose === 'idle' && (look.cls === 'ranger' || look.cls === 'bard') ? Math.floor(t * 5 + seed) % 2 : 0;
    const bob = pose === 'rest' ? (mod(t * .45 + seed, 2) < 1 ? 0 : -1) : pose === 'work' ? (mod(t * 2.2 + seed, 2) < .25 ? -1 : 0) : 0;
    const b = base + bob, sx = x - CX, sy = b - BY;
    const cv = hero(look, age, pose, frame);
    if (flip) { c.save(); c.scale(-1, 1); c.drawImage(cv, -(sx + SW), sy); c.restore(); }
    else c.drawImage(cv, sx, sy);
    eyes(c, x, b - 22, look, pose === 'roast' ? 'idle' : pose === 'read' ? 'work' : pose, t, seed);
    const mx = dx => flip ? x - dx - 1 : x + dx;
    if (pose === 'rest') steam(c, mx(2), b - 15, t, seed);
    if (look.cls === 'ranger' && (pose === 'idle' || pose === 'input')) ell(c, mx(pose === 'idle' ? 6 : -7), b - 18, 7, 6, alpha('#ffb860', .13 + .05 * Math.sin(t * 9 + seed)));
    if (look.cls === 'goblin' && (pose === 'idle' || pose === 'input')) ell(c, mx(pose === 'idle' ? 6 : -7), b - 3, 5, 4, alpha('#ffd65a', .14));
    if (look.cls === 'bard' && pose === 'idle') note(c, mx(8), b - 26, t, seed);
    const top = b - 24;
    return { x, y: top + 3, top };
  }

  // ---------- Überlagerungen ----------
  function bubble(c, x, y) {
    sprite(c, x, y, ['.ooooooooo.', 'oyyyyyyyyyo', 'oyyyqqqyyyo', 'oyyqyyyqyyo', 'oyyyyyqqyyo', 'oyyyyqyyyyo', 'oyyyyyyyyyo',
      'oyyyyqyyyyo', '.ooooooooo.', '.oyo.......', '.oo........'], { o: INK, y: '#ffe39a', q: '#b8402f' });
  }
  function marker(c, x, y, t) {
    sprite(c, x - 3, y + (mod(t * 2, 1) < .5 ? 0 : 1), ['ooooooo', 'oyyyyyo', '.oyyyo.', '..oyo..', '...o...'], { o: INK, y: '#ffd65a' });
  }
  function zzz(c, x, y, t, seed) {
    const ph = mod(t * .35 + seed, 1);
    if (ph > .7) return;
    sprite(c, x + Math.round(ph * 4), y - Math.round(ph * 8), ['zzz', '.z.', 'zzz'], { z: alpha('#ffffff', .9 - ph) });
  }
  function sparkles(c, x, y, t, col, seed) {
    for (let k = 0; k < 3; k++) {
      const ph = mod(t * 1.1 + k / 3 + seed, 1);
      const sx = x - 5 + k * 5 + Math.round(Math.sin((ph + k) * 6)), sy = y - Math.round(ph * 11), a = 1 - ph;
      P(c, sx, sy, alpha(col, a));
      if (k === 1 && ph < .5) { P(c, sx - 1, sy, alpha(col, a * .6)); P(c, sx + 1, sy, alpha(col, a * .6)); P(c, sx, sy - 1, alpha(col, a * .6)); P(c, sx, sy + 1, alpha(col, a * .6)); }
    }
  }
  // Unteragenten flattern als kleine Irrlichter neben dem Kopf ihres Helden.
  function helperWisps(c, x, y, list, t, step) {
    list.slice(0, 3).forEach((h, i) => {
      const col = { work: '#9ef0b0', input: '#ffd36e' }[h.status] || '#cdbff0';
      const busy = h.status === 'work', awake = busy || h.status === 'input';
      const bob = busy ? Math.round(Math.sin(t * 5 + i * 1.9) * 1.5) : h.status === 'input' ? Math.round(Math.sin(t * 9 + i)) : 1;
      const hx = Math.round(x + step * i), hy = Math.round(y + bob + (i % 2) * 3);
      ell(c, hx + 2, hy + 2, 4, 4, alpha(col, .22));
      const wing = alpha('#ffffff', .85);
      if (awake && mod(t * 8 + i, 1) < .5) { P(c, hx - 1, hy, wing); P(c, hx - 2, hy - 1, wing); P(c, hx + 5, hy, wing); P(c, hx + 6, hy - 1, wing); }
      else { P(c, hx - 1, hy + 2, wing); P(c, hx - 2, hy + 2, wing); P(c, hx + 5, hy + 2, wing); P(c, hx + 6, hy + 2, wing); }
      const shut = h.status === 'rest' || mod(t * 1.3 + i * .7, 3.5) < .12;
      sprite(c, hx, hy, ['.ooo.', 'obbbo', 'obwbo', 'obbbo', '.ooo.'], { o: mix(col, INK, .55), b: col, w: shut ? col : '#ffffff' });
      if (busy && mod(t * 6 + i, 1) < .5) P(c, hx + 2, hy + 6, alpha('#ffffff', .8));
    });
    if (list.length > 3) { const px = x + step * 3 + (step < 0 ? 4 : 0); R(c, px, y + 3, 3, 1, STICKER); R(c, px + 1, y + 2, 1, 3, STICKER); }
  }

  // ---------- Welten ----------
  const SEATS = [[232, 110], [142, 110], [322, 110], [187, 148], [277, 148], [52, 110], [412, 110], [97, 148], [367, 148], [457, 148]];
  const SHARED = {
    gpt: [[120, 110], [44, 110], [196, 110], [82, 148], [158, 148]],
    claude: [[360, 110], [284, 110], [436, 110], [322, 148], [398, 148]]
  };
  const DAY = { time: 'tag', weather: 'sonne' }, NIGHT = { time: 'abend', weather: 'sonne' };
  const sunny = s => !s || (s.weather === 'sonne' && s.time !== 'abend');
  const twinkle = (c, t, pts, col = '#ffffff') => { for (let k = 0; k < pts.length; k++) if (noise(k, Math.floor(t * 2 + k * .3)) > .6) P(c, pts[k][0], pts[k][1], col); };
  function shadow(c, x, y, w) { ell(c, x, y, Math.round(w / 2), 1, alpha('#1a1020', .28)); }
  const ROOMS = {};

  // Lagerfeuer (camp): Lichtung im Abendrot, die Helden rösten in der Pause Marshmallows.
  const CAMP_STARS = Array.from({ length: 10 }, (_, k) => [Math.floor(noise(k, 7) * W), Math.floor(noise(k, 8) * 24)]);
  // Sterne für den Himmel über der alten Oberkante (höhere Welten); nur die sichtbaren werden gezeichnet.
  const CAMP_STARS_UP = Array.from({ length: 14 }, (_, k) => [Math.floor(noise(k, 17) * W), -1 - Math.floor(noise(k, 18) * 56)]);
  const campStarsUp = () => CAMP_STARS_UP.filter(([, y]) => y >= -TOP);
  ROOMS.camp = {
    accent: '#ffcf6e', restPose: 'roast', workPose: 'read', fireX: 240, outdoor: true, lift: 3,
    baked: { time: 'daemmerung', weather: 'sonne' }, atmo: { top: 0, bottom: 68, sun: [396, 54] },
    lamps: () => [[240, 140 + FRONT, 46, 22], [26, 82, 12, 8], [454, 82, 12, 8]],
    sky(c) {
      if (TOP) vgrad(c, 0, -TOP, W, TOP, mix('#4b3f7a', '#1e1838', Math.min(1, TOP / 60)), '#4b3f7a'); // Nachthimmel wird nach oben dunkler
      vgrad(c, 0, 0, W, 40, '#4b3f7a', '#c9708a');
      vgrad(c, 0, 40, W, 30, '#d9788a', '#f6b072');
      ell(c, 396, 56, 15, 15, alpha('#ffd9a0', .25)); ell(c, 396, 56, 9, 9, '#ffcf8a'); ell(c, 396, 56, 7, 7, '#ffe3b0');
      for (let k = 0; k < 5; k++) {
        const y = 22 + k * 8, x = 20 + noise(k, 2) * 380;
        R(c, x, y, 40 + noise(k, 3) * 50, 1, alpha('#ffc9a8', .55)); R(c, x + 8, y + 1, 30, 1, alpha('#f29a8a', .5));
      }
      for (const [x, y] of CAMP_STARS) P(c, x, y, alpha('#fff3e0', .55));
      for (const [x, y] of campStarsUp()) P(c, x, y, alpha('#fff3e0', .65));
    },
    room(c) {
      for (let x = 0; x < W; x++) { const y = Math.round(46 + Math.sin(x * .017 + 1) * 7 + Math.sin(x * .049) * 3); R(c, x, y, 1, 72 - y, '#8a5d86'); }
      for (let k = 0; k < 70; k++) pine(c, k * 7 + Math.floor(noise(k, 4) * 5), 66, 10 + Math.floor(noise(k, 5) * 12), '#5a3f66');
      for (let k = 0; k < 41; k++) pine(c, k * 12 + Math.floor(noise(k, 6) * 7), 72, 16 + Math.floor(noise(k, 7) * 16), '#3a2c4a');
      vgrad(c, 0, 68, W, H - 68, '#55603e', '#3c4630');
      // Die Lichtung umfasst beide Platzreihen; rückt die vordere Reihe vor, wird sie tiefer.
      const f2 = Math.round(FRONT / 2);
      ell(c, 240, 132 + f2, 236, 36 + f2, '#6e5238'); ell(c, 240, 134 + f2, 222, 30 + f2, '#7d5e40');
      for (let i = 0; i < 55; i++) R(c, noise(i, 11) * W, 68 + noise(i, 12) * 26, 1, 2, ['#6a784c', '#5a663f', '#7a8650'][i % 3]);
      for (let i = 0; i < 22 + Math.round((H - 165) / 3); i++) P(c, noise(i, 13) * W, 104 + noise(i, 14) * (H - 107), ['#8a6c4c', '#5f4630'][i % 2]);
      tent(c, 26, 92, 24, '#d9a35e', '#b07c3e', '#4a2e22');
      tent(c, 454, 92, 24, '#7d9aa8', '#5e7a88', '#33303e');
      for (const [lx, ly] of [[88, 90], [100, 90], [112, 90], [94, 83], [106, 83], [100, 76]]) {
        ell(c, lx, ly, 5, 4, INK); ell(c, lx, ly, 4, 3, '#c9965a'); ell(c, lx, ly, 2, 1, '#a8763f'); P(c, lx, ly, '#7a5230');
      }
      R(c, 365, 58, 4, 34, INK); R(c, 366, 58, 2, 34, '#6b4428');
      R(c, 351, 61, 26, 8, INK); R(c, 352, 62, 24, 6, '#a8763f'); R(c, 352, 62, 24, 1, '#c49058'); R(c, 376, 63, 2, 4, '#a8763f'); P(c, 378, 64, '#a8763f'); P(c, 378, 65, '#a8763f');
      R(c, 357, 71, 25, 7, INK); R(c, 358, 72, 23, 5, '#9a6a3a'); R(c, 356, 73, 2, 3, '#9a6a3a');
      for (let i = 0; i < 3; i++) { R(c, 356 + i * 6, 64, 3, 1, '#6b4428'); R(c, 362 + i * 5, 74, 3, 1, '#5a3a20'); }
      for (const [mx, my] of [[150, 96], [438, 124 + Math.round(FRONT / 2)]]) {
        R(c, mx, my, 1, 3, '#efe2c8'); ell(c, mx, my - 1, 3, 1, '#d24a3a'); P(c, mx - 1, my - 2, '#ffffff'); P(c, mx + 2, my - 1, '#ffffff');
      }
      for (let i = 0; i < 4; i++) { const rx = noise(i, 31) * W, ry = 96 + noise(i, 32) * (H - 101); ell(c, rx, ry, 3, 2, '#5f5862'); P(c, rx - 1, ry - 1, '#8a838c'); }
    },
    fxSky(c, t) { twinkle(c, t, CAMP_STARS); if (TOP) twinkle(c, t, campStarsUp()); },
    fxRoom(c, t) {
      for (const tx of [26, 454]) ell(c, tx, 86, 5, 4, alpha('#ffb860', .35 + .1 * Math.sin(t * 5 + tx)));
      // Das Feuer brennt zwischen den vorderen Plätzen und rückt mit ihnen nach vorne.
      c.save(); c.translate(0, FRONT);
      const k = .8 + .2 * Math.sin(t * 7) * Math.sin(t * 3.1);
      ell(c, 240, 150, 86, 16, alpha('#ffb060', .1 * k)); ell(c, 240, 150, 50, 10, alpha('#ffc070', .13 * k));
      for (let i = 0; i < 9; i++) { const a = Math.PI + Math.PI * i / 8; ell(c, 240 + Math.round(Math.cos(a) * 15), 153 + Math.round(Math.sin(a) * 4), 2, 1, i % 2 ? '#6f6872' : '#837c86'); }
      line(c, 228, 156, 252, 150, '#2e1c12', 3); line(c, 228, 150, 252, 156, '#4a2e1a', 3);
      line(c, 229, 156, 251, 151, '#7a4f2e'); line(c, 229, 151, 251, 156, '#6b4428');
      fire(c, 240, 153, 18, 26, t);
      for (let i = 0; i < 8; i++) ell(c, 226 + i * 4, 158 - (i % 2), 2, 1, i % 2 ? '#7a737e' : '#68616c');
      c.restore();
    },
    front(c, t, shared, s) {
      if (s && s.time === 'tag') return;
      for (let k = 0; k < 4; k++) {
        const x = mod(noise(k, 21) * W + Math.sin(t * .5 + k) * 14 + t * 2 * (k % 2 ? 1 : -1), W);
        const y = 72 + noise(k, 22) * (H - 85) + Math.sin(t * .9 + k * 1.3) * 6;
        const on = Math.sin(t * 2.2 + k * 2.1);
        if (on > 0) { P(c, x, y, alpha('#e8ff8a', on)); if (on > .7) R(c, x - 1, y, 3, 1, alpha('#e8ff8a', .3)); }
      }
    },
    // Die Helden sitzen ganz sichtbar vor einem Baumstamm; beim Arbeiten lesen sie in einem Zauberbuch.
    chair(c, x, y) {
      shadow(c, x, y, 34);
      R(c, x - 17, y - 14, 34, 9, INK); R(c, x - 16, y - 13, 32, 7, '#6b4428'); R(c, x - 16, y - 13, 32, 1, '#8a5a32'); R(c, x - 16, y - 7, 32, 1, '#4a2e1a');
      for (let i = -13; i < 14; i += 6) R(c, x + i, y - 10, 3, 1, '#563620');
      for (const ex of [x - 16, x + 16]) { ell(c, ex, y - 10, 2, 3, INK); ell(c, ex, y - 10, 1, 2, '#c9965a'); }
    },
    table(c, x, y, occ, t, status) {
      const b = y - this.lift;
      if (occ && status === 'work') ell(c, x, b - 12, 9, 4, alpha('#ffe9a0', .16 + .08 * Math.sin(t * 5)));
      // Freie Plätze bleiben leer (keine Laterne).
    }
  };

  // Taverne (tavern): Holzstube mit Kamin, Auftragsbrett und Fässern; gearbeitet wird am Laptop.
  ROOMS.tavern = {
    accent: '#ffd98a', baked: NIGHT, atmo: { top: 16, bottom: 50, sun: [168, 26] },
    windows: [[154, 16, 34, 34], [292, 16, 34, 34]],
    lamps: () => [[24, 80, 22, 14], [104, 30, 10, 7], [376, 30, 10, 7]],
    sky(c) {
      for (const [x, y, w, h] of this.windows) {
        vgrad(c, x, y, w, h, '#151a3e', '#3a3a78');
        for (let k = 0; k < 4; k++) P(c, x + noise(k, x) * w, y + noise(k, x + 1) * h * .7, '#c9cff2');
      }
      ell(c, 168, 26, 4, 4, '#f6edc8'); ell(c, 170, 24, 4, 4, '#1c2148');
    },
    room(c) {
      // Bretterwand bis unter die (in höheren Welten höher liegende) Decke.
      R(c, 0, -TOP, W, FLOOR + TOP, '#6e4730');
      for (let x = 0; x < W; x += 16) { R(c, x, -TOP, 1, FLOOR + TOP, '#583624'); if (noise(x, 1) > .5) R(c, x + 1, -TOP, 1, FLOOR + TOP, '#7a5236'); }
      for (let k = 0; k < 9; k++) ell(c, noise(k, 2) * W, 16 + noise(k, 3) * 48, 1, 1, '#5a3826');
      for (let k = 0; k < Math.floor(TOP / 9); k++) ell(c, noise(k, 12) * W, -TOP + 6 + noise(k, 13) * (TOP - 6), 1, 1, '#5a3826');
      R(c, 0, -TOP, W, 4, '#3a2416'); R(c, 0, 8, W, 5, '#4a2e1e'); R(c, 0, 8, W, 1, '#6a4430'); R(c, 0, 12, W, 1, '#2e1c12');
      if (TOP >= 26) { // hohe Wand: oben ein Querbalken mit zwei Wappenschilden
        const by = -TOP + Math.round(TOP * .3);
        R(c, 0, by, W, 4, '#4a2e1e'); R(c, 0, by, W, 1, '#6a4430'); R(c, 0, by + 3, W, 1, '#2e1c12');
        const sy = Math.round((by + 4 + 8) / 2);
        roundShield(c, 104, sy, '#8d493f'); roundShield(c, 376, sy, '#3f6aa0');
      }
      R(c, 0, 66, W, FLOOR - 66, '#553422'); R(c, 0, 66, W, 2, '#8a5a3a'); R(c, 0, 68, W, 1, '#3a2416');
      for (let x = 4; x < W; x += 32) { R(c, x, 72, 26, 16, '#4a2e1e'); R(c, x + 1, 73, 24, 14, '#5e3b27'); R(c, x + 1, 73, 24, 1, '#6e4730'); }
      // Kamin links; bei hoher Wand führt der gemauerte Schlot bis zur Decke
      if (TOP > 0) { stoneBlocks(c, 0, -TOP, 42, TOP + 26, '#7a7480', '#6c6672', '#4f4a56', '#8e8894', 6, 9); R(c, 42, -TOP, 1, TOP + 26, '#4f4a56'); }
      stoneBlocks(c, 0, 30, 46, 62, '#7a7480', '#6c6672', '#4f4a56', '#8e8894', 6, 3);
      R(c, 0, 25, 50, 6, INK); R(c, 0, 26, 49, 4, '#5a3826'); R(c, 0, 26, 49, 1, '#7a5236');
      archRows(9, 50, 28, 42, (rx, ry, rw) => R(c, rx, ry, rw, 1, '#1e1412'));
      R(c, 6, 88, 34, 4, '#5a5460'); R(c, 6, 88, 34, 1, '#7a7480');
      tankard(c, 6, 19); R(c, 22, 17, 2, 8, '#efe2c8'); P(c, 22, 15, '#ffd65a'); P(c, 22, 16, '#ff9a3a');
      // Regal mit Flaschen und Tellern
      R(c, 64, 37, 62, 4, INK); R(c, 65, 38, 60, 2, '#5a3826'); bottles(c, 68, 37, 56, 5, ['#4f8a4a', '#7a4f2c', '#a8362f', '#3f6a8a', '#c9a03a']);
      R(c, 64, 56, 62, 4, INK); R(c, 65, 57, 60, 2, '#5a3826');
      for (let i = 0; i < 3; i++) { ell(c, 74 + i * 18, 51, 4, 4, '#d9cfbf'); ell(c, 74 + i * 18, 51, 2, 2, '#b8ad9c'); }
      // Auftragsbrett
      R(c, 207, 17, 66, 42, INK); R(c, 209, 19, 62, 38, '#a8763f'); R(c, 209, 19, 62, 1, '#c49058');
      for (let i = 0; i < 8; i++) P(c, 211 + noise(i, 41) * 58, 21 + noise(i, 42) * 34, '#946434');
      [[214, 23, 15, 16], [247, 22, 15, 14], [232, 39, 16, 13]]
        .forEach(([nx, ny, nw, nh], i) => {
          R(c, nx, ny, nw, nh, '#f1e2bd'); R(c, nx + nw - 1, ny + 1, 1, nh - 1, '#d9c69a');
          for (let ly = ny + 4; ly < ny + nh - 2; ly += 2) R(c, nx + 2, ly, nw - 4 - (ly % 3), 1, '#a8977a');
          P(c, nx + Math.floor(nw / 2), ny + 1, ['#d24a3a', '#3f6aa0', '#4f8a4a'][i % 3]);
        });
      R(c, 238, 13, 4, 5, '#5a3826');
      // Fässer und Tür
      barrel(c, 362, 92); barrel(c, 383, 92);
      R(c, 435, 33, 42, 59, INK); archRows(435, 27, 42, 12, (rx, ry, rw) => R(c, rx, ry, rw, 1, INK));
      R(c, 438, 36, 36, 56, '#5a3826'); archRows(438, 30, 36, 10, (rx, ry, rw) => R(c, rx, ry, rw, 1, '#5a3826'));
      for (let x = 444; x < 474; x += 6) R(c, x, 31, 1, 61, '#45291a');
      R(c, 438, 46, 36, 2, '#2e211c'); R(c, 438, 76, 36, 2, '#2e211c'); ell(c, 466, 62, 1, 1, GOLD);
      floorPlanks(c, '#8a5a38', '#6e4529');
      // Der Teppich liegt unter der vorderen Reihe und rückt mit ihr nach vorne.
      ell(c, 240, 152 + FRONT, 150, 10, '#6a2a24'); ell(c, 240, 152 + FRONT, 146, 8, '#9a3c30'); ell(c, 240, 152 + FRONT, 120, 5, '#b0503c');
      for (let i = 0; i < 13; i++) P(c, 130 + i * 18, 152 + FRONT + (i % 2 ? -3 : 3), '#d8a050');
    },
    holes(c) { for (const [x, y, w, h] of this.windows) c.clearRect(x, y, w, h); },
    frames(c) {
      for (const [x, y, w, h] of this.windows) {
        R(c, x - 3, y - 3, w + 6, 3, '#3a2416'); R(c, x - 3, y + h, w + 6, 3, '#3a2416'); R(c, x - 3, y, 3, h, '#3a2416'); R(c, x + w, y, 3, h, '#3a2416');
        R(c, x + Math.floor(w / 2) - 1, y, 2, h, '#3a2416'); R(c, x, y + Math.floor(h / 2) - 1, w, 2, '#3a2416');
        R(c, x - 6, y + h + 3, w + 12, 3, '#7a5236'); R(c, x - 6, y + h + 6, w + 12, 1, '#2e1c12');
      }
      for (const lx of [104, 376]) hangingLantern(c, lx, 13, 22);
    },
    fxSky(c, t) {
      for (const [x, y, w, h] of this.windows) for (let k = 0; k < 4; k++) if (noise(k + x, Math.floor(t * 2 + k * .3)) > .6) P(c, x + noise(k, x) * w, y + noise(k, x + 1) * h * .7, '#ffffff');
    },
    fxRoom(c, t) {
      line(c, 13, 90, 33, 87, '#4a2e1a', 2); line(c, 13, 87, 33, 90, '#5a3820', 2);
      fire(c, 23, 89, 18, 22, t, 1.7);
      ell(c, 23, 92, 34, 6, alpha('#ffb060', .12 + .03 * Math.sin(t * 7)));
      for (const lx of [104, 376]) ell(c, lx, 26, 7, 6, alpha('#ffd98a', .14 + .05 * Math.sin(t * 4 + lx)));
    },
    chair(c, x, y) {
      R(c, x - 11, y - 28, 22, 4, INK); R(c, x - 11, y - 28, 3, 18, INK); R(c, x + 8, y - 28, 3, 18, INK);
      R(c, x - 10, y - 27, 20, 2, '#8a5a34'); R(c, x - 10, y - 27, 1, 16, '#8a5a34'); R(c, x + 9, y - 27, 1, 16, '#6b4428');
      R(c, x - 5, y - 25, 2, 12, '#7a4a2c'); R(c, x + 3, y - 25, 2, 12, '#7a4a2c');
    },
    table(c, x, y, occ, t, status) {
      shadow(c, x, y, 34);
      R(c, x - 16, y - 8, 4, 8, INK); R(c, x + 12, y - 8, 4, 8, INK); R(c, x - 15, y - 8, 2, 8, '#6b4428'); R(c, x + 13, y - 8, 2, 8, '#6b4428');
      R(c, x - 18, y - 12, 36, 6, INK);
      R(c, x - 17, y - 11, 34, 1, '#c8915a'); R(c, x - 17, y - 10, 34, 2, '#a8723f'); R(c, x - 17, y - 8, 34, 1, '#7a4f2c');
      if (occ) {
        R(c, x - 14, y - 20, 12, 9, INK); R(c, x - 13, y - 19, 10, 7, '#6a6c7c'); R(c, x - 13, y - 19, 10, 1, '#8a8c9c');
        P(c, x - 8, y - 16, status === 'work' ? '#bfe8ff' : '#9a9cac');
        R(c, x - 16, y - 12, 15, 1, '#3a3a48');
        if (status === 'work') { R(c, x - 15, y - 21, 14, 1, alpha('#9fd8ff', .3 + .15 * Math.sin(t * 6))); ell(c, x - 3, y - 18, 5, 4, alpha('#9fd8ff', .14)); }
      }
      if (occ && status !== 'rest') tankard(c, x + 9, y - 16); // freie Tische bleiben leer
    }
  };

  // Magierturm (tower): runde Steinstube unter dem Sternenhimmel, mit Kessel und schwebenden Kerzen.
  const TOWER_STARS = Array.from({ length: 10 }, (_, k) => [218 + Math.floor(noise(k, 1) * 44), 10 + Math.floor(noise(k, 2) * 48)]);
  const CANDLES = [[150, 30], [330, 30], [60, 18], [420, 18]];
  function tapestry(c, x, y, w, h, col, trim, sym) {
    R(c, x - 3, y - 2, w + 6, 2, '#6b4428');
    R(c, x, y, w, h, col); R(c, x, y + 1, w, 1, trim); R(c, x, y + h - 2, w, 1, trim);
    R(c, x, y, 1, h, mix(col, '#ffffff', .15)); R(c, x + w - 1, y, 1, h, mix(col, INK, .3));
    for (let i = x + 1; i < x + w; i += 3) R(c, i, y + h, 1, 3, trim);
    const mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2);
    if (sym === 'moon') { ell(c, mx, my, 7, 7, trim); ell(c, mx + 3, my - 2, 6, 6, col); }
    else sprite(c, mx - 4, my - 4, ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '..yyyyy..', '..yy.yy..', '.yy...yy.'], { y: trim });
    for (let k = 0; k < 6; k++) P(c, x + 3 + noise(k, x) * (w - 6), y + 5 + noise(k, x + 1) * (h - 10), mix(trim, col, .4));
  }
  function cauldron(c, x, y, t) {
    ell(c, x, y + 1, 16, 2, alpha('#0a0810', .35));
    fire(c, x, y - 1, 12, 7, t, 3);
    R(c, x - 9, y - 4, 2, 4, '#2a2630'); R(c, x + 7, y - 4, 2, 4, '#2a2630');
    ell(c, x, y - 9, 12, 7, '#141119'); ell(c, x, y - 9, 11, 6, '#36323f'); ell(c, x - 4, y - 11, 3, 2, '#4a4656');
    R(c, x - 13, y - 17, 26, 4, '#141119'); R(c, x - 12, y - 16, 24, 1, '#5a5668');
    ell(c, x, y - 17, 10, 1, '#6fe07a'); R(c, x - 6, y - 17, 5, 1, '#a8ff9a');
    for (let k = 0; k < 5; k++) {
      const ph = mod(t * 1.2 + k * .23, 1), bx = x - 7 + Math.round(k * 3.5);
      P(c, bx, y - 18 - Math.round(ph * 9), alpha('#a8ff9a', 1 - ph));
      if (ph < .25) R(c, bx - 1, y - 18, 3, 1, '#9af08a');
    }
    ell(c, x, y - 19, 16, 7, alpha('#6fe07a', .1 + .05 * Math.sin(t * 3)));
  }
  ROOMS.tower = {
    accent: '#c9a8ff', baked: NIGHT, atmo: { top: 8, bottom: 62, sun: [230, 22] },
    windows: [[216, 8, 48, 54]],
    lamps: () => CANDLES.map(([x, y]) => [x, y, 8, 6]).concat([[240, 140 + FRONT, 20, 10]]),
    sky(c) {
      const [x, y, w, h] = this.windows[0];
      vgrad(c, x, y, w, h, '#0e1030', '#2c2a6a');
      for (const [sx, sy] of TOWER_STARS) P(c, sx, sy, '#7a82c8');
      ell(c, 230, 22, 6, 6, '#f6edc8'); ell(c, 233, 20, 5, 5, mix('#0e1030', '#2c2a6a', .25));
    },
    room(c) {
      stoneBlocks(c, 0, 0, W, FLOOR, '#4c4766', '#55506f', '#38344f', '#625c80', 8, 7);
      upWall(c, () => { // Turmmauer nach oben weiter, darüber eine dunkle Balkendecke
        stoneBlocks(c, 0, -courses(10), W, courses(10), '#4c4766', '#55506f', '#38344f', '#625c80', 8, 17);
        R(c, 0, -TOP, W, 3, '#221c30'); R(c, 0, -TOP + 3, W, 1, '#3a3350');
        for (let x = 30; x < W; x += 60) R(c, x, -TOP, 6, 5, '#2a2238');
      });
      for (let x = 0; x < 70; x++) { const a = (1 - x / 70) * .5; R(c, x, -TOP, 1, FLOOR + TOP, alpha('#140f22', a)); R(c, W - 1 - x, -TOP, 1, FLOOR + TOP, alpha('#140f22', a)); }
      archRows(206, 0, 68, 72, (rx, ry, rw) => R(c, rx, ry, rw, 1, '#7a7498'));
      R(c, 202, 62, 76, 5, '#8a84a8'); R(c, 202, 67, 76, 2, '#4a4468');
      bookcase(c, 70, 16, 54, 76, 20); bookcase(c, 340, 16, 54, 76, 30);
      tapestry(c, 170, 14, 32, 42, '#5a2f7a', '#d8b85a', 'moon'); tapestry(c, 278, 14, 32, 42, '#2f4a7a', '#d8b85a', 'star');
      const potionCols = ['#e2574c', '#5fc46a', '#4f9ae0', '#c77ae6', '#f0b43c', '#5fd6d0'];
      for (const [sx, sy, seed] of [[6, 50, 3], [428, 50, 5]]) { R(c, sx, sy, 48, 3, '#4a3442'); R(c, sx, sy + 3, 48, 1, '#2a1e28'); bottles(c, sx + 2, sy, 44, seed, potionCols); }
      if (TOP) for (const rx of [9, 433]) { // Trockenstange für die Kräuter, an der Wand befestigt
        R(c, rx, 2, 44, 2, '#5a3a2a'); R(c, rx, 2, 44, 1, '#7a5236'); R(c, rx + 2, 4, 2, 3, '#3a2a22'); R(c, rx + 40, 4, 2, 3, '#3a2a22');
      }
      if (TOP >= 26) for (const [sx, col] of [[112, '#d8c8ff'], [368, '#f6d98a']]) { // zwei Sterne an Schnüren unter der Decke
        const sy = -Math.round(TOP * .35);
        R(c, sx, -TOP + 4, 1, sy - (-TOP + 4), '#5a5070');
        sprite(c, sx - 3, sy, ['...s...', '..sss..', 'sssssss', '.sssss.', '..s.s..', '.s...s.'], { s: col });
      }
      for (let k = 0; k < 3; k++) { const hx = 15 + k * 13; line(c, hx, 4, hx, 14 + (k % 3) * 3, '#6b5a3a'); ell(c, hx, 16 + (k % 3) * 3, 2, 2, ['#6f8f4a', '#8aa85a', '#a8743e'][k % 3]); }
      for (let k = 0; k < 3; k++) { const hx = 439 + k * 13; line(c, hx, 4, hx, 14 + (k % 2) * 4, '#6b5a3a'); ell(c, hx, 16 + (k % 2) * 4, 2, 2, ['#c77ae6', '#6f8f4a'][k % 2]); }
      tiles(c, '#3e3a54', '#46415e', '#322e46');
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; P(c, 240 + Math.round(Math.cos(a) * 150), 141 + FRONT + Math.round(Math.sin(a) * 16), '#8d7b50'); } // Runenkreis um den Kessel
    },
    holes(c) { const [x, y, w, h] = this.windows[0]; archRows(x, y, w, h, (rx, ry, rw) => c.clearRect(rx, ry, rw, 1)); },
    frames(c) { R(c, 239, 8, 2, 54, '#7a7498'); R(c, 216, 36, 48, 2, '#7a7498'); },
    fxSky(c, t) { twinkle(c, t, TOWER_STARS); },
    fxRoom(c, t) {
      for (const [cx, cy] of CANDLES) {
        const y = cy + Math.round(Math.sin(t * 1.3 + cx) * 2);
        ell(c, cx, y - 2, 6, 5, alpha('#ffd98a', .12 + .04 * Math.sin(t * 5 + cx)));
        R(c, cx - 1, y, 3, 6, INK); R(c, cx, y + 1, 1, 4, '#efe6d0'); P(c, cx, y - 1, '#ff9a3a'); P(c, cx, y - 2, mod(t * 6 + cx, 1) < .5 ? '#ffd65a' : '#fff3c0');
      }
      cauldron(c, 240, 152 + FRONT, t); // steht zwischen den vorderen Plätzen
    },
    front(c, t) {
      for (let k = 0; k < 4; k++) {
        const ph = mod(t * .08 + noise(k, 3), 1), x = noise(k, 4) * W + Math.sin(t * .7 + k) * 6, y = H - 5 - ph * (H - 15 + TOP);
        P(c, x, y, alpha(k % 3 ? '#d8c8ff' : '#a8ffb8', Math.sin(ph * Math.PI) * .7));
      }
    },
    chair(c, x, y) {
      R(c, x - 12, y - 32, 24, 22, INK); R(c, x - 11, y - 31, 22, 20, '#5a3a7a'); R(c, x - 9, y - 29, 18, 16, '#6e4a92');
      for (const k of [-7, 0, 7]) P(c, x + k, y - 30, GOLD);
    },
    table(c, x, y, occ, t, status) {
      shadow(c, x, y, 32);
      R(c, x - 14, y - 8, 3, 8, INK); R(c, x + 11, y - 8, 3, 8, INK); R(c, x - 13, y - 8, 1, 8, '#6a4a5a'); R(c, x + 12, y - 8, 1, 8, '#6a4a5a');
      R(c, x - 17, y - 12, 34, 6, INK); R(c, x - 16, y - 11, 32, 1, '#8a6a7a'); R(c, x - 16, y - 10, 32, 2, '#6a4a5a'); R(c, x - 16, y - 8, 32, 1, '#4a3242');
      if (!occ) return; // freie Pulte bleiben leer
      R(c, x - 10, y - 14, 18, 3, '#5a2f7a'); R(c, x - 9, y - 14, 7, 2, '#f3e6c4'); R(c, x + 0, y - 14, 7, 2, '#f3e6c4'); R(c, x - 2, y - 14, 2, 2, '#c9b890');
      const glow = status === 'work' ? .55 + .25 * Math.sin(t * 4 + x) : .3;
      ell(c, x + 11, y - 16, 6, 5, alpha('#c9a8ff', glow * .45));
      R(c, x + 8, y - 13, 7, 2, INK); R(c, x + 9, y - 13, 5, 1, GOLD);
      ell(c, x + 11, y - 16, 3, 3, INK); ell(c, x + 11, y - 16, 2, 2, '#d8c8ff'); P(c, x + 10, y - 17, '#ffffff');
      if (occ && status === 'work') for (let k = 0; k < 3; k++) { const ph = mod(t * .8 + k / 3 + x, 1); P(c, x - 5 + k * 5, y - 15 - Math.round(ph * 8), alpha('#e8d8ff', 1 - ph)); }
    }
  };

  // Gildenhalle (guild): gedämpfte Steinstube mit Bannern und grossem Auftragsbrett.
  function banner(c, x, col, emblem) {
    R(c, x - 3, 4, 24, 2, '#6b4428'); P(c, x - 4, 4, GOLD); P(c, x + 21, 4, GOLD);
    R(c, x - 1, 6, 20, 38, INK);
    R(c, x, 6, 18, 38, col); R(c, x, 6, 2, 38, mix(col, '#ffffff', .2)); R(c, x + 16, 6, 2, 38, mix(col, INK, .25));
    for (let j = 0; j < 6; j++) { const w = 9 - Math.round(j * 1.5); R(c, x, 44 + j, w, 1, col); R(c, x + 18 - w, 44 + j, w, 1, mix(col, INK, .15)); }
    R(c, x + 2, 9, 14, 1, GOLD); R(c, x + 2, 40, 14, 1, GOLD);
    const E = {
      sword: ['...ww...', '...ww...', '...ww...', '...ww...', '...ww...', '.yyyyyy.', '...dd...', '...dd...', '..yyyy..'],
      star: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yy..yy.', 'yy....yy'],
      tree: ['...yy...', '..yyyy..', '.yyyyyy.', 'yyyyyyyy', '..yyyy..', '...dd...', '...dd...', '.dddddd.'],
      crown: ['y..yy..y', 'yy.yy.yy', 'yyyyyyyy', 'ydyyyydy', 'yyyyyyyy']
    };
    sprite(c, x + 5, 18, E[emblem], { y: GOLD, w: '#f6efe0', d: mix(GOLD, INK, .35) });
  }
  function roundShield(c, x, y, col) {
    ell(c, x, y, 10, 10, INK); ell(c, x, y, 9, 9, '#8a5a32'); ell(c, x, y, 7, 7, col);
    R(c, x - 7, y - 1, 15, 2, GOLD); R(c, x - 1, y - 7, 2, 15, GOLD); ell(c, x, y, 2, 2, '#d5dbe0');
  }
  ROOMS.guild = {
    accent: '#ffe08a', baked: DAY, atmo: { top: 10, bottom: 60, sun: [134, 22] },
    windows: [[120, 12, 26, 48], [334, 12, 26, 48]],
    lamps: () => TOP >= 26 ? [[240, -Math.round(TOP * .3) - 8, 18, 9]] : [], // Kronleuchter in hohen Hallen
    sky(c) {
      for (const [x, y, w, h] of this.windows) {
        vgrad(c, x, y, w, h, '#7cc4ee', '#d8f0fb');
        for (let i = 0; i < w; i++) {
          const f = Math.round(y + h - 12 + Math.sin((x + i) * .09) * 3); R(c, x + i, f, 1, y + h - f, '#9ccc88');
          const n = Math.round(y + h - 6 + Math.sin((x + i) * .13 + 1) * 2); R(c, x + i, n, 1, y + h - n, '#7ab06a');
        }
      }
    },
    room(c) {
      stoneBlocks(c, 0, 0, W, FLOOR, '#a69f8c', '#a09a86', '#88816f', '#bcb5a3', 10, 13);
      upWall(c, () => { // Halle wird höher: Mauer weiter, oben eine Holzbalkendecke
        stoneBlocks(c, 0, -courses(10), W, courses(10), '#a69f8c', '#a09a86', '#88816f', '#bcb5a3', 10, 23);
        R(c, 0, -TOP, W, 4, '#6b4a30'); R(c, 0, -TOP + 4, W, 1, '#4a3222'); R(c, 0, -TOP, W, 1, '#8a6040');
        for (let x = 20; x < W; x += 80) { R(c, x, -TOP, 8, 7, '#6b4a30'); R(c, x, -TOP + 6, 8, 1, '#4a3222'); }
      });
      if (TOP >= 26) { // Kronleuchter über dem Auftragsbrett, an einer Kette von der Decke
        const cy = -Math.round(TOP * .3);
        for (let y = -TOP + 5; y < cy - 3; y += 2) P(c, 240, y, '#5a5048');
        R(c, 222, cy - 3, 37, 3, INK); R(c, 223, cy - 2, 35, 1, '#8a6a3a'); R(c, 238, cy - 5, 5, 3, INK);
        for (const k of [224, 233, 247, 256]) { R(c, k, cy - 8, 2, 5, '#efe6d0'); P(c, k, cy - 9, '#ffd65a'); }
      }
      for (const [x, y, w, h] of this.windows) {
        archRows(x - 4, y - 4, w + 8, h + 8, (rx, ry, rw) => R(c, rx, ry, rw, 1, '#a89878'));
        R(c, x - 6, y + h + 2, w + 12, 3, '#efe6d2'); R(c, x - 6, y + h + 5, w + 12, 1, '#a89878');
      }
      banner(c, 62, '#8d493f', 'sword'); banner(c, 400, '#655474', 'crown');
      R(c, 205, 13, 70, 48, INK); R(c, 207, 15, 66, 44, '#c49a68'); R(c, 207, 15, 66, 1, '#dcb888');
      for (let i = 0; i < 10; i++) P(c, 209 + noise(i, 51) * 62, 17 + noise(i, 52) * 40, '#ad8456');
      [[212, 20, 16, 14], [249, 20, 16, 15], [230, 38, 16, 14]]
        .forEach(([nx, ny, nw, nh], i) => {
          R(c, nx, ny, nw, nh, '#f6ead0'); R(c, nx + nw - 1, ny + 1, 1, nh - 1, '#ddcba4');
          for (let ly = ny + 4; ly < ny + nh - 2; ly += 2) R(c, nx + 2, ly, Math.max(1, nw - 4 - (ly % 3)), 1, '#8a7a62');
          P(c, nx + Math.floor(nw / 2), ny + 1, ['#d24a3a', '#3f6aa0', '#4f8a4a', GOLD][i % 4]);
        });
      ell(c, 236, 52, 2, 2, '#b8302a'); R(c, 255, 26, 1, 8, '#c9d0d6'); R(c, 254, 33, 3, 1, GOLD); R(c, 255, 34, 1, 2, '#6b4428');
      R(c, 222, 7, 36, 7, INK); R(c, 223, 8, 34, 5, '#8a5a32'); for (let i = 0; i < 8; i++) R(c, 226 + i * 4, 10, 2, 1, GOLD);
      R(c, 0, 72, W, FLOOR - 72, '#b9aa8c'); R(c, 0, 72, W, 2, '#e6dcc6'); R(c, 0, 74, W, 1, '#9a8c70');
      tiles(c, '#a1957c', '#978b73', '#82775f');
      for (let y = FLOOR; y < H; y++) {
        const half = Math.round(34 + (y - FLOOR) * .9);
        R(c, 240 - half, y, half * 2, 1, '#a83a34'); R(c, 240 - half, y, 2, 1, '#e2b14a'); R(c, 240 + half - 2, y, 2, 1, '#e2b14a');
      }
    },
    holes(c) { for (const [x, y, w, h] of this.windows) archRows(x, y, w, h, (rx, ry, rw) => c.clearRect(rx, ry, rw, 1)); },
    frames(c) { for (const [x, y, w, h] of this.windows) { R(c, x + Math.floor(w / 2) - 1, y, 2, h, '#8a7a5a'); R(c, x, y + 26, w, 1, '#8a7a5a'); R(c, x, y + 38, w, 1, '#8a7a5a'); } },
    fxSky(c, t) {
      for (const [x, y, w] of this.windows) clipRects(c, [[x, y, w, 40]], () => {
        for (let k = 0; k < 3; k++) {
          const cx = x - 20 + mod(noise(k, x) * 80 + t * (2 + k), w + 40), cy = y + 8 + k * 9;
          ell(c, cx, cy, 6, 2, '#ffffff'); ell(c, cx + 4, cy - 1, 3, 2, '#ffffff');
        }
      });
    },
    fxRoom(c, t, shared, s) {
      if (sunny(s)) for (const [x] of this.windows) for (let y = FLOOR + 1; y < FLOOR + 40; y++) {
        const k = y - FLOOR; R(c, x - 4 + k * .8, y, 34, 1, alpha(s?.time === 'daemmerung' ? '#ffc08a' : '#fff0c0', .28 - k * .006));
      }
      if (sunny(s)) for (let k = 0; k < 3; k++) {
        const wx = this.windows[k % 2][0], y = FLOOR - 26 + mod(noise(k, 3) * 60 + t * 2.5, 60);
        P(c, wx + 2 + noise(k, 4) * 30 + (y - FLOOR) * .5 + Math.sin(t + k) * 2, y, alpha('#fff6d8', .7));
      }
    },
    chair(c, x, y) {
      R(c, x - 11, y - 28, 22, 18, INK); R(c, x - 10, y - 27, 20, 16, '#8a5a34'); R(c, x - 8, y - 25, 16, 12, '#a83a34'); R(c, x - 8, y - 25, 16, 1, '#c8584a');
      for (const k of [-6, 0, 6]) P(c, x + k, y - 26, GOLD);
    },
    table(c, x, y, occ, t, status) {
      shadow(c, x, y, 34);
      R(c, x - 16, y - 8, 4, 8, INK); R(c, x + 12, y - 8, 4, 8, INK); R(c, x - 15, y - 8, 2, 8, '#8a5a34'); R(c, x + 13, y - 8, 2, 8, '#8a5a34');
      R(c, x - 18, y - 12, 36, 6, INK); R(c, x - 17, y - 11, 34, 1, '#e0b07a'); R(c, x - 17, y - 10, 34, 2, '#c8955a'); R(c, x - 17, y - 8, 34, 1, '#9a6a3e');
      if (!occ) return; // freie Tische bleiben leer
      R(c, x - 11, y - 14, 17, 3, INK); R(c, x - 10, y - 14, 15, 2, '#f6ead0'); R(c, x - 10, y - 13, 15, 1, '#e6d6b0');
      const n = status === 'work' ? Math.floor(mod(t * 1.5 + x * .1, 5)) : 3;
      for (let i = 0; i < n; i++) R(c, x - 9 + i * 3, y - 14, 2, 1, '#6b5a4a');
      R(c, x + 8, y - 16, 6, 5, INK); R(c, x + 9, y - 15, 4, 3, '#2a2838'); R(c, x + 9, y - 15, 4, 1, '#4a4858');
      line(c, x + 11, y - 16, x + 15, y - 24, '#f6efe0'); line(c, x + 12, y - 16, x + 16, y - 23, '#d9cfb8');
    }
  };

  // Kristallmine (mine): Höhle mit Stützbalken, Lore und leuchtenden Kristallen; hinten ein Ausgang ins Freie.
  const GEMS = [['#7fe6f2', '#c8fbff', '#3a9cb5'], ['#c39af0', '#ecd9ff', '#7a52b8'], ['#8ff0b0', '#d8ffe6', '#3f9a6a'], ['#f0a0c8', '#ffe0f0', '#b05a88']];
  const CRYSTALS = [[30, 72, 0], [236, 52, 1], [458, 90, 2], [162, 66, 3], [318, 60, 0]];
  const MINE_STARS = Array.from({ length: 12 }, (_, k) => [396 + Math.floor(noise(k, 3) * 44), 16 + Math.floor(noise(k, 4) * 18)]);
  function crystals(c, x, y, v) {
    const [b, l, d] = GEMS[v % GEMS.length];
    ell(c, x, y, 10, 2, '#221e2a');
    for (const [dx, h, w, lean] of [[-6, 9, 3, -1], [-2, 15, 4, 0], [3, 11, 3, 1], [7, 6, 2, 1]]) {
      for (let j = -1; j <= h; j++) {
        const ww = j < 2 ? Math.max(1, w - 2 + Math.max(0, j)) : w, xx = x + dx + Math.round(lean * (h - j) / h * 2);
        if (j < 0 || j === h) { R(c, xx - 1, y - h + j, ww + 2, 1, INK); continue; }
        R(c, xx - 1, y - h + j, 1, 1, INK); R(c, xx + ww, y - h + j, 1, 1, INK);
        R(c, xx, y - h + j, ww, 1, b); P(c, xx, y - h + j, l); if (ww > 2) P(c, xx + ww - 1, y - h + j, d);
      }
    }
  }
  function timber(c, xl, xr) {
    // In höheren Welten reichen die Stempel bis unter die Felsdecke und tragen dort eine Kappe.
    const top = TOP > 0 ? -TOP + 4 : 16;
    for (const x of [xl, xr - 6]) { R(c, x - 1, top, 8, FLOOR - top, INK); R(c, x, top, 6, FLOOR - top, '#7a5230'); R(c, x, top, 1, FLOOR - top, '#9a6a3e'); R(c, x + 5, top, 1, FLOOR - top, '#5a3a20'); }
    if (TOP > 0) {
      R(c, xl - 8, -TOP + 1, xr - xl + 16, 8, INK); R(c, xl - 7, -TOP + 2, xr - xl + 14, 6, '#7a5230');
      R(c, xl - 7, -TOP + 2, xr - xl + 14, 1, '#9a6a3e'); R(c, xl - 7, -TOP + 7, xr - xl + 14, 1, '#5a3a20');
      P(c, xl + 2, -TOP + 4, '#c9d0d6'); P(c, xr - 3, -TOP + 4, '#c9d0d6');
    }
    R(c, xl - 6, 10, xr - xl + 12, 8, INK); R(c, xl - 5, 11, xr - xl + 10, 6, '#8a5a32'); R(c, xl - 5, 11, xr - xl + 10, 1, '#a8703f'); R(c, xl - 5, 16, xr - xl + 10, 1, '#5a3a20');
    P(c, xl + 2, 13, '#c9d0d6'); P(c, xr - 3, 13, '#c9d0d6');
  }
  function minecart(c, x, y) {
    ell(c, x, y - 18, 11, 4, '#7a5a3a'); for (let i = 0; i < 9; i++) P(c, x - 9 + noise(i, 61) * 18, y - 20 + noise(i, 62) * 4, GOLD);
    sprite(c, x + 2, y - 26, ['.l.', 'lbd', 'lbd', 'bbd'], { l: '#d8fbff', b: '#7fe6f2', d: '#3a9cb5' });
    R(c, x - 16, y - 17, 32, 4, INK); R(c, x - 15, y - 16, 30, 2, '#8a8594');
    for (let j = 0; j < 10; j++) { const half = 15 - Math.floor(j / 3); R(c, x - half - 1, y - 13 + j, half * 2 + 2, 1, INK); R(c, x - half, y - 13 + j, half * 2, 1, j % 4 === 3 ? '#5a5664' : '#6f6a78'); }
    for (const rx of [-10, -4, 4, 10]) P(c, x + rx, y - 11, '#a8a4b0');
    for (const wx of [-8, 8]) { ell(c, x + wx, y - 2, 3, 3, INK); ell(c, x + wx, y - 2, 2, 2, '#4a4652'); P(c, x + wx, y - 2, '#a8a4b0'); }
  }
  ROOMS.mine = {
    accent: '#8ff0ff', baked: NIGHT, atmo: { top: 10, bottom: 50, sun: [428, 24] },
    cave: [420, 30, 26, 18],
    lamps: () => [[140, 28, 12, 8], [322, 28, 12, 8], ...CRYSTALS.map(([x, y]) => [x, y - 6, 12, 9])],
    sky(c) {
      const [cx, cy, rx, ry] = this.cave;
      vgrad(c, cx - rx - 4, cy - ry - 2, rx * 2 + 8, ry * 2 + 4, '#1a1f48', '#4a4a86');
      for (const [x, y] of MINE_STARS) P(c, x, y, '#9aa2d8');
      for (let x = cx - rx - 4; x < cx + rx + 4; x++) { const h = Math.round(cy + ry - 8 + Math.sin(x * .2) * 3 + Math.sin(x * .07) * 2); R(c, x, h, 1, cy + ry + 2 - h, '#2a2c52'); }
    },
    room(c) {
      // Höhlenwand bis zur (in höheren Welten höher liegenden) Felsdecke mit Tropfsteinen.
      R(c, 0, -TOP, W, FLOOR + TOP, '#3a3344');
      for (let i = 0; i < 70; i++) ell(c, noise(i, 1) * W, noise(i, 2) * FLOOR, 2 + Math.floor(noise(i, 3) * 4), 1 + Math.floor(noise(i, 4) * 2), ['#433b4f', '#2f2a38', '#4a4258'][i % 3]);
      for (let i = 0; i < Math.round(70 * TOP / FLOOR); i++) ell(c, noise(i, 21) * W, -TOP + 8 + noise(i, 22) * (TOP - 4), 2 + Math.floor(noise(i, 3) * 4), 1 + Math.floor(noise(i, 4) * 2), ['#433b4f', '#2f2a38', '#4a4258'][i % 3]);
      for (let x = 0; x < W; x++) R(c, x, -TOP, 1, 4 + Math.round(noise(Math.floor(x / 6), 5) * 6), '#221e2a');
      for (let k = 0; k < 14; k++) {
        const sx = 10 + k * 34 + noise(k, 6) * 16, sh = 6 + noise(k, 7) * 10;
        for (let j = 0; j < sh; j++) { const w = Math.max(1, Math.round((1 - j / sh) * 4)); R(c, sx - Math.floor(w / 2), -TOP + 6 + j, w, 1, '#2a2533'); }
      }
      for (let i = 0; i < 8; i++) P(c, noise(i, 71) * W, 10 + noise(i, 72) * 70, '#e8c35a');
      for (let i = 0; i < Math.floor(TOP / 10); i++) P(c, noise(i, 73) * W, -TOP + 12 + noise(i, 74) * (TOP - 12), '#e8c35a');
      if (TOP >= 30) { crystals(c, 176, -Math.round(TOP * .25), 2); crystals(c, 392, -Math.round(TOP * .45), 0); } // Kristalle auch weiter oben in der Wand
      timber(c, 86, 194); timber(c, 268, 374);
      for (const [x, y, v] of CRYSTALS) crystals(c, x, y, v);
      R(c, 0, 84, W, 1, '#8a8f99'); R(c, 0, 89, W, 1, '#8a8f99'); for (let x = 2; x < W; x += 9) R(c, x, 83, 3, 8, '#5a3a24');
      R(c, 0, 85, W, 1, '#5a5e68'); R(c, 0, 90, W, 1, '#5a5e68');
      minecart(c, 98, 88);
      R(c, 0, FLOOR, W, H - FLOOR, '#4f4248'); R(c, 0, FLOOR, W, 2, '#3a3038');
      for (let i = 0; i < 30; i++) { const px = noise(i, 81) * W, py = FLOOR + 4 + noise(i, 82) * (H - FLOOR - 4); ell(c, px, py, 1 + (i % 2), 1, ['#5f5258', '#3f3438', '#6a5c62'][i % 3]); }
    },
    holes(c) {
      const [cx, cy, rx, ry] = this.cave;
      for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy / ((ry + .5) * (ry + .5))))); c.clearRect(cx - w, cy + dy, w * 2 + 1, 1); }
    },
    frames(c) {
      const [cx, cy, rx, ry] = this.cave;
      for (let dy = -ry; dy <= ry; dy++) {
        const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy / ((ry + .5) * (ry + .5))))), j = Math.round(noise(dy, 9) * 2);
        R(c, cx - w - 1 - j, cy + dy, 2 + j, 1, '#221e2a'); R(c, cx + w, cy + dy, 2 + j, 1, '#221e2a');
      }
      R(c, cx - rx, cy + ry - 2, rx * 2, 3, '#2f2a38');
      for (const lx of [140, 322]) hangingLantern(c, lx, 17, 22);
    },
    fxSky(c, t) { twinkle(c, t, MINE_STARS); },
    fxRoom(c, t) {
      CRYSTALS.forEach(([x, y, v]) => ell(c, x, y - 7, 15, 11, alpha(GEMS[v][0], .1 + .06 * Math.sin(t * 2 + v * 1.7))));
      for (const lx of [140, 322]) ell(c, lx, 26, 9, 7, alpha('#ffd98a', .16 + .05 * Math.sin(t * 4 + lx)));
      for (let k = 0; k < 4; k++) {
        const dx = 60 + k * 117, ph = mod(t * .4 + k * .27, 1);
        if (ph < .7) P(c, dx, 12 - TOP + Math.round(ph / .7 * (78 + TOP)), alpha('#a8d8f0', .8)); // Tropfen fallen von der Felsdecke
        else if (ph < .78) { P(c, dx - 1, 91, alpha('#a8d8f0', .6)); P(c, dx + 1, 91, alpha('#a8d8f0', .6)); }
      }
    },
    front(c, t) {
      for (let k = 0; k < 3; k++) {
        const ph = mod(t * .06 + noise(k, 5), 1), x = noise(k, 6) * W + Math.sin(t * .6 + k) * 5, y = H - 15 - ph * (H - 35 + TOP);
        P(c, x, y, alpha(GEMS[k % 4][1], Math.sin(ph * Math.PI) * .6));
      }
    },
    chair(c, x, y) { ell(c, x, y - 14, 14, 7, INK); ell(c, x, y - 14, 13, 6, '#4f4760'); R(c, x - 8, y - 19, 12, 1, '#665e78'); },
    table(c, x, y, occ, t, status) {
      shadow(c, x, y, 32);
      R(c, x - 15, y - 12, 30, 12, INK); R(c, x - 14, y - 11, 28, 10, '#8a5a32');
      R(c, x - 14, y - 11, 28, 2, '#a8703f'); R(c, x - 14, y - 6, 28, 1, '#6b4428');
      line(c, x - 12, y - 2, x - 2, y - 9, '#6b4428'); line(c, x + 2, y - 2, x + 12, y - 9, '#6b4428');
      R(c, x - 14, y - 11, 2, 10, '#6b4428'); R(c, x + 12, y - 11, 2, 10, '#6b4428');
      if (occ) {
        const on = status === 'work' ? .5 + .3 * Math.sin(t * 4 + x) : .25;
        ell(c, x + 9, y - 16, 7, 6, alpha('#8ff0ff', on * .5));
        sprite(c, x + 7, y - 19, ['.l.', 'lbb', 'lbd', 'bbd', '.d.'], { l: '#d8fbff', b: '#7fe6f2', d: '#3a9cb5' });
        R(c, x - 11, y - 14, 14, 3, INK); R(c, x - 10, y - 14, 12, 2, '#efe2c4'); R(c, x - 4, y - 14, 1, 2, '#b8a888');
      } // freie Kisten bleiben leer
    }
  };

  const THEMES = Object.keys(ROOMS);
  const AVATAR_BG = { camp: ['#f2bd84', '#d99a60'], tavern: ['#e9bb84', '#c98c56'], tower: ['#cbbbe8', '#a998d0'], guild: ['#ebdfc4', '#cdbf9c'], mine: ['#aebcd4', '#8a9aba'] };

  // ---------- Hintergrund-Zwischenspeicher ----------
  // Je Welt und Höhe: Ebenen in voller Canvas-Größe, um TOP nach unten verschoben gezeichnet.
  const backdropCache = new Map();
  function backdrop(theme) {
    const key = theme + '|' + TOP + '|' + H;
    if (backdropCache.has(key)) return backdropCache.get(key);
    const room = ROOMS[theme];
    const [skyCv, sky] = layer(W, H + TOP); sky.translate(0, TOP); room.sky?.(sky);
    const [roomCv, rc] = layer(W, H + TOP); rc.translate(0, TOP); room.room(rc); room.holes?.(rc); room.frames?.(rc);
    const result = { sky: skyCv, room: roomCv };
    backdropCache.set(key, result);
    if (backdropCache.size > 24) backdropCache.delete(backdropCache.keys().next().value);
    return result;
  }
  function seatLayout(positions, agents) {
    const layout = positions.map(([x, y], index) => ({ x, y, index, agent: null }));
    const rest = [];
    for (const a of agents) { const s = layout[a.seat]; if (s && !s.agent) s.agent = a; else rest.push(a); }
    for (const s of layout) if (!s.agent) s.agent = rest.shift() || null;
    return layout;
  }
  // Die vordere Reihe (y = 148) rückt in höheren Welten nach vorne, die hintere bleibt an der Wand.
  const seatsOf = list => list.map(([x, y]) => [x, y > 130 ? y + FRONT : y]);

  function draw(canvas, theme, agents, time = 0, selectedId, shared = false) {
    if (!ROOMS[theme]) theme = THEMES[0];
    const room = ROOMS[theme];
    const st = window.PixelStretch;
    const L = st ? st.layout(st.get()) : { H2: 165, top: 0, h: 165, front: 0 };
    H = L.h; TOP = L.top; FRONT = L.front;
    const H2 = L.H2;
    resize(canvas, W, H2);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H2);
    const bg = backdrop(theme);
    const atmo = window.PixelAtmo, baked = room.baked || DAY;
    const sky = atmo ? atmo.resolve(baked) : baked;
    const active = Boolean(atmo) && !atmo.same(sky, baked);
    // Himmel, der an der Oberkante beginnt, reicht jetzt bis ganz nach oben.
    const skyCfg = room.atmo.top <= 0 ? { ...room.atmo, top: room.atmo.top - TOP } : room.atmo;
    c.save(); c.translate(0, TOP);
    if (active) {
      atmo.paintSky(c, null, sky, time, skyCfg);
      atmo.precip(c, null, sky, time, [0, skyCfg.top, W, skyCfg.bottom - skyCfg.top]);
    }
    c.restore();
    if (!active) c.drawImage(bg.sky, 0, 0);
    c.save(); c.translate(0, TOP);
    if (!active) room.fxSky?.(c, time, shared);
    c.restore();
    c.drawImage(bg.room, 0, 0);
    c.save(); c.translate(0, TOP);
    room.fxRoom?.(c, time, shared, sky);
    c.restore();
    window.PixelMood?.scenery(c, W, H2);
    c.save(); c.translate(0, TOP);
    const layout = shared
      ? [...seatLayout(seatsOf(SHARED.gpt), agents.filter(a => a.provider === 'gpt')), ...seatLayout(seatsOf(SHARED.claude), agents.filter(a => a.provider === 'claude'))]
      : seatLayout(seatsOf(SEATS), agents);
    layout.sort((a, b) => a.y - b.y || a.x - b.x);
    const out = [], marks = [];
    for (const { x, y, agent } of layout) {
      const occ = Boolean(agent) && agent.status !== 'open';
      room.chair?.(c, x, y, occ, time);
      if (occ) {
        const seed = noise(mod(agent.index, 97) + x, 3) * 10;
        const flip = room.restPose === 'roast' && agent.status === 'rest' && x > room.fireX;
        const lift = room.lift ?? 8;
        const p = dimFigure(c, agent, x, y, c => heroFigure(c, x, y - lift, lookOf(agent.index), agent.status, time, ageOf(agent.ageStage), seed, room, flip));
        marks.push([p, agent, seed]);
        out.push({ id: agent.id, x: p.x / W, y: (p.y + TOP) / H2 });
        room.table?.(c, x, y, occ, time, agent.status);
        if (agent.status === 'work') sparkles(c, x - 3, y - lift - 7, time, room.accent, seed);
      } else room.table?.(c, x, y, occ, time, agent?.status);
    }
    room.front?.(c, time, shared, sky);
    if (active) {
      if (room.outdoor) atmo.precip(c, null, sky, time, [0, -TOP, W, H + TOP], .35);
      atmo.grade(c, sky, baked);
      const lights = layout.filter(s => s.agent && s.agent.status !== 'open').map(s => [s.x, s.y - 16, 24, 13]);
      atmo.glows(c, [...lights, ...(room.lamps?.() || [])], sky, baked);
      atmo.flash(c, sky, time);
    }
    for (const [p, agent, seed] of marks) {
      if (agent.status === 'input') bubble(c, p.x + 9, p.top - 15);
      else if (selectedId === agent.id) marker(c, p.x, p.top - 16, time);
      if (agent.status === 'rest' && room.restPose !== 'roast' && !agent.helpers?.length) zzz(c, p.x + 9, p.top - 2, time, seed);
      if (agent.helpers?.length) helperWisps(c, p.x - 22, p.top + 4, agent.helpers, time, -9);
    }
    c.restore();
    return out;
  }

  function avatar(canvas, index, ageStage, theme) {
    resize(canvas, 26, 26);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 26, 26);
    const look = lookOf(index), [top, bottom] = AVATAR_BG[theme] || AVATAR_BG.camp;
    R(c, 0, 0, 26, 26, top); R(c, 0, 20, 26, 6, bottom);
    const oy = -(HY - 9);
    c.drawImage(hero(look, ageOf(ageStage), 'idle', 0), 13 - CX, oy);
    eyes(c, 13, HY + oy, look, 'idle', 1, 0);
  }

  function thumbnail(canvas, theme) {
    const [sample] = layer();
    draw(sample, theme, [
      { id: 'a', index: 0, status: 'work', seat: 0, provider: 'gpt' }, { id: 'b', index: 28, status: 'rest', seat: 1, provider: 'gpt' },
      { id: 'c', index: 8, status: 'work', seat: 2, provider: 'gpt' }, { id: 'd', index: 20, status: 'input', seat: 3, provider: 'gpt' },
      { id: 'e', index: 4, status: 'done', seat: 4, provider: 'gpt' }
    ], 2.3, null, false);
    const th = Math.round(sample.height / 2); // Welten können höher sein (stretch.js)
    resize(canvas, 240, th);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 240, th);
    c.drawImage(sample, 0, 0, W, sample.height, 0, 0, 240, th);
  }

  window.AbenteuerArt = { draw, avatar, thumbnail, appearances, themes: THEMES };
})();
