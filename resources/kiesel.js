/* Kiesel – ein zweites Design für Pixelwarte.
   Helle, weiche Pixelwelten und runde Kiesel-Figuren (in der Katzenwelt: Kiesel-Katzen).
   Gleiche Schnittstelle wie PixelArt (draw, avatar, thumbnail, appearances).
   Das klassische Design in art.js bleibt unverändert. */
(() => {
  'use strict';
  // Höhere Welten (stretch.js): Jede Welt bleibt in ihren 480×165-Koordinaten gezeichnet, aber um TOP
  // nach unten verschoben. Wand, Decke und Himmel werden darüber bis y = -TOP weitergezeichnet, der Boden
  // läuft bis y = H weiter, die vordere Platzreihe rückt um FRONT nach vorne.
  // Bei 165 ist TOP = FRONT = 0, H = 165 und alles exakt wie früher.
  const W = 480, FLOOR = 92;
  let H = 165, TOP = 0, FRONT = 0;
  function useLayout() {
    const st = window.PixelStretch;
    const L = st?.layout ? st.layout(st.get()) : { H2: 165, top: 0, h: 165, front: 0 };
    H = L.h; TOP = L.top; FRONT = L.front;
    return L.H2;
  }
  const INK = '#34324f';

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
  function grey(col, t) {
    if (!t) return col;
    const [r, g, b] = rgb(col);
    const l = Math.min(255, Math.round(r * .3 + g * .55 + b * .15 + 12)).toString(16).padStart(2, '0');
    return mix(col, '#' + l + l + l, t);
  }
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
  function rbox(c, x, y, w, h, fill, edge = INK) {
    R(c, x + 1, y, w - 2, h, edge); R(c, x, y + 1, w, h - 2, edge);
    R(c, x + 2, y + 1, w - 4, h - 2, fill); R(c, x + 1, y + 2, w - 2, h - 4, fill);
  }
  function layer(w = W, h = H) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    return [cv, c];
  }
  function resize(canvas, w, h) { if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; }
  function clipRects(c, rects, fn) {
    c.save(); c.beginPath();
    for (const [x, y, w, h] of rects) c.rect(x, y, w, h);
    c.clip(); fn(); c.restore();
  }

  // ---------- Wiederkehrende Requisiten ----------
  function cloud(c, x, y, s, col = '#ffffff', shade = '#dcecf6') {
    ell(c, x + 2 * s, y + s, 8 * s, 2 * s, shade);
    ell(c, x - 3 * s, y, 3 * s, 2 * s, col);
    ell(c, x + 2 * s, y - s, 4 * s, 3 * s, col);
    ell(c, x + 7 * s, y, 3 * s, 2 * s, col);
    R(c, x - 5 * s, y + s, 15 * s, s, col);
  }
  function bush(c, x, y, r, seed, cols) {
    for (let i = 0; i < r * 4; i++) {
      const dx = (noise(i, seed) - .5) * r * 2.2, dy = (noise(i, seed + 9) - .5) * r * 1.4;
      ell(c, x + dx, y + dy, 2, 1, cols[i % cols.length]);
    }
  }
  function pot(c, x, y, w, h, col) { // x,y = oberer Rand links
    R(c, x - 1, y, w + 2, 2, mix(col, '#ffffff', .18));
    R(c, x, y + 2, w, h - 2, col);
    R(c, x + w - 2, y + 2, 2, h - 2, mix(col, INK, .25));
    R(c, x + 1, y + h, w - 2, 1, mix(col, INK, .4));
  }
  function plant(c, x, y, seed = 1, size = 1, potCol = '#d9805e') { // x = Mitte, y = Topfboden
    const pw = Math.round(8 * size), ph = Math.round(6 * size);
    bush(c, x, y - ph - 4 * size, 5 * size, seed, ['#4f8f45', '#67ab58', '#82c56d']);
    pot(c, x - pw / 2, y - ph, pw, ph, potCol);
  }
  function books(c, x, y, w, seed) { // y = Regalboden
    const cols = ['#a6665c', '#617c9d', '#b79a63', '#63866d', '#81728f', '#af805e', '#d0c4ac', '#4e6c76', '#aa7d8d'];
    let i = x, k = 0;
    while (i < x + w - 2) {
      const bw = 3 + Math.floor(noise(k, seed) * 3), bh = 7 + Math.floor(noise(k, seed + 3) * 6);
      if (i + bw > x + w) break;
      const col = cols[Math.floor(noise(k, seed + 7) * cols.length)];
      R(c, i, y - bh, bw, bh, col);
      R(c, i, y - bh, 1, bh, mix(col, '#ffffff', .12));
      R(c, i + bw - 1, y - bh, 1, bh, mix(col, INK, .3));
      if (bh > 9 && k % 3 === 0) R(c, i, y - bh + 2, bw, 1, mix(col, '#ffe9a8', .3));
      i += bw + (k % 3 === 2 ? 7 : 2); k++;
    }
  }
  function windowFrame(c, x, y, w, h, frame = '#fbf5ea', shade = '#d9ccb6', cross = true) {
    R(c, x - 3, y - 3, w + 6, 3, frame); R(c, x - 3, y + h, w + 6, 3, frame);
    R(c, x - 3, y, 3, h, frame); R(c, x + w, y, 3, h, frame);
    if (cross) { R(c, x + Math.floor(w / 2) - 1, y, 2, h, frame); R(c, x, y + Math.floor(h / 2) - 1, w, 2, frame); }
    R(c, x - 6, y + h + 3, w + 12, 3, '#f3e9d8'); R(c, x - 6, y + h + 6, w + 12, 1, shade);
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
  function floorPlanks(c, base, seam, rowH = 7, y0 = FLOOR) {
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
      const rh = 6 + Math.floor(r * 1.1), tw = 22 + r * 3, off = (r % 2) * Math.floor(tw / 2);
      for (let x = -off; x < W; x += tw * 2) { R(c, x, y, tw, rh, a); R(c, x + tw, y, tw, rh, b); }
      if (grout) { R(c, 0, y, W, 1, grout); for (let x = -off; x < W; x += tw) R(c, x, y, 1, rh, grout); }
      y += rh; r++;
    }
  }
  // Hängelampe: Schnur von der Decke (top) bis zum Schirm, y = Unterkante des Schirms
  function pendant(c, x, top, y, shade, rim, cord = '#6e5a4a') {
    R(c, x, top, 1, y - 5 - top, cord);
    R(c, x - 1, y - 6, 3, 2, '#5b4a4a');
    for (let j = 0; j < 4; j++) R(c, x - 2 - j, y - 4 + j, 5 + j * 2, 1, j === 3 ? rim : shade);
    P(c, x - 2, y - 4, mix(shade, '#ffffff', .35));
    R(c, x - 1, y, 3, 1, '#fff3c8');
  }
  function shadow(c, x, y, w) { R(c, x - w / 2, y, w, 1, alpha(INK, .16)); R(c, x - w / 2 + 2, y + 1, w - 4, 1, alpha(INK, .08)); }

  // ---------- Figuren: Kiesel ----------
  const BODY = [3, 5, 6, 7, 8, 8, 9, 9, 9, 9, 9, 9, 9, 8, 7, 5], BW = 18, BH = BODY.length;
  const inside = (i, j) => j >= 0 && j < BH && i >= 9 - BODY[j] && i < 9 + BODY[j];
  const COLORS = {
    mint: ['#9fdcbf', '#6db398', '#d2f4e3'], peach: ['#f8bc9c', '#d98d73', '#ffdcc8'], lilac: ['#c4b2e8', '#9483c5', '#e5daf8'],
    sky: ['#9dcbf1', '#6c9fd1', '#d0e8fc'], butter: ['#f4da7f', '#d2b153', '#fff1bb'], coral: ['#f59c90', '#cf6f69', '#ffc9c0'],
    sage: ['#b4c99a', '#88a172', '#d9e7c4'], sand: ['#e3c7a2', '#bb9a75', '#f4e4cb'], rose: ['#f1aac5', '#c97b9d', '#fcd3e2'],
    slate: ['#a9b4c8', '#7d89a3', '#d2d9e6'], teal: ['#80c9c8', '#559f9f', '#b7e7e5'], plum: ['#b98fbd', '#8b6391', '#dbbbdd']
  };
  const ACCENTS = ['#e46a6a', '#4f86c6', '#f0a63c', '#5fa45a', '#9a6ac6', '#e07fa8', '#3fa3a0'];
  // Aus jedem Kiesel wächst eine Pflanze. Sie zeigt das Alter: Keimling, wachsend, gross mit Blüte, welk.
  const PLANTS = ['spross', 'tulpe', 'sonnenblume', 'kaktus', 'farn', 'blatt', 'bluemchen', 'baeumchen'];
  const PLANT_NAMES = { spross: 'Spross', tulpe: 'Tulpe', sonnenblume: 'Sonnenblume', kaktus: 'Kaktus', farn: 'Farn', blatt: 'Blattpflanze', bluemchen: 'Gänseblümchen', baeumchen: 'Bäumchen' };
  const COLOR_KEYS = ['mint', 'peach', 'lilac', 'sky', 'butter', 'coral', 'sage', 'sand', 'rose', 'slate', 'teal', 'plum'];
  const COLOR_NAMES = { mint: 'Minze', peach: 'Pfirsich', lilac: 'Flieder', sky: 'Himmelblau', butter: 'Butter', coral: 'Koralle', sage: 'Salbei', sand: 'Sand', rose: 'Rosé', slate: 'Schiefer', teal: 'Türkis', plum: 'Pflaume' };
  const BLOOMS = ['#e8586a', '#f29a3a', '#e57ab0', '#9b6fd0', '#f2c94c', '#5aa0d6'];
  const EXTRAS = ['', '', 'glasses', '', 'freckles', '', 'round', '', '', 'shades'];
  const EXTRA_NAMES = { glasses: ' und Brille', round: ' und runder Brille', freckles: ' und Sommersprossen', shades: ' und Sonnenbrille' };
  const SCARVES = ['#d65a5a', '#5aa0d6', '#e0a03a'];
  const LOOKS = ['Mo', 'Pia', 'Lio', 'Fin', 'Bo', 'Ria', 'Sal', 'Taj', 'Rosa', 'Gus', 'Tea', 'Plim', 'Kip', 'Ola', 'Ivo', 'Uma', 'Rex', 'Sia', 'Nils', 'Dot',
    'Ben', 'Lu', 'Ole', 'Ivy', 'Tom', 'Zia', 'Max', 'Ada', 'Kai', 'Mia', 'Jon', 'Eda', 'Leo', 'Tim', 'Yara', 'Rio', 'Fee', 'Gil', 'Hana', 'Ugo'].map((name, i) => {
    const plant = PLANTS[i % PLANTS.length], color = COLOR_KEYS[(i * 5) % COLOR_KEYS.length], extra = EXTRAS[i % EXTRAS.length];
    const scarf = i % 7 === 3 ? SCARVES[i % 3] : '';
    return { name,
      shape: plant, color, plant, extra, scarf, accent: ACCENTS[i % ACCENTS.length], bloom: BLOOMS[i % BLOOMS.length] };
  });
  const appearances = LOOKS.map(({ name, shape, color, plant, extra, scarf }) => ({
    name, shape,
    get description() {
      return t('{color} mit {plant}', { color: t(COLOR_NAMES[color]), plant: t(PLANT_NAMES[plant]) })
        + (extra ? t(EXTRA_NAMES[extra]) : '') + (scarf ? t(' und Schal') : '');
    }
  }));
  const lookOf = index => LOOKS[mod(index, LOOKS.length)];
  const ageOf = v => Number.isInteger(v) ? Math.min(3, Math.max(0, v)) : 0;
  const AGE_GREY = [0, .12, .3, .5];
  function palette([b, s, l], age) {
    const g = AGE_GREY[age];
    const base = grey(b, g), shade = grey(s, g), light = grey(l, g);
    return { base, shade, light, line: mix(shade, INK, .6) };
  }

  const spriteCache = new Map();
  function silhouette(c, ox, oy, p) {
    for (let j = -1; j <= BH; j++) for (let i = -1; i <= BW; i++) {
      if (inside(i, j)) continue;
      if (inside(i + 1, j) || inside(i - 1, j) || inside(i, j + 1) || inside(i, j - 1)) P(c, ox + i, oy + j, p.line);
    }
    for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) {
      if (!inside(i, j)) continue;
      let col = p.base;
      if (!inside(i, j + 2) || (!inside(i + 2, j) && i > 9)) col = p.shade;
      else if ((!inside(i - 1, j - 1) || !inside(i, j - 1)) && i < 10 && j < 9) col = p.light;
      P(c, ox + i, oy + j, col);
    }
    P(c, ox + 5, oy + 3, '#ffffff');
    P(c, ox + 6, oy + 3, mix(p.light, '#ffffff', .6));
    P(c, ox + 5, oy + 4, mix(p.light, '#ffffff', .6));
  }
  function speckles(c, ox, oy, p, age, seed) {
    if (age < 2) return;
    for (let k = 0; k < 3 + age; k++) {
      const i = 3 + Math.floor(noise(k, seed) * 12), j = 9 + Math.floor(noise(k, seed + 2) * 5);
      if (inside(i, j)) P(c, ox + i, oy + j, mix(p.shade, p.base, .35));
    }
  }
  function bodySprite(look) {
    const key = 'k' + look.name;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const [cv, c] = layer(BW + 10, BH + 13);
    const ox = 5, oy = 10, p = palette(COLORS[look.color], 0);
    silhouette(c, ox, oy, p);
    if (look.scarf) {
      for (let j = 10; j <= 11; j++) R(c, ox + 9 - BODY[j], oy + j, BODY[j] * 2, 1, j === 11 ? mix(look.scarf, INK, .3) : look.scarf);
      R(c, ox + 12, oy + 12, 2, 3, mix(look.scarf, INK, .2));
    }
    spriteCache.set(key, cv);
    return cv;
  }

  function face(c, bx, top, look, mood, t, seed, age, p) {
    const eyeY = top + 6, lx = bx + 5, rx = bx + 12;
    const blink = mod(t + seed * 1.7, 4.2) < .14;
    const tired = age === 3 && mood !== 'input';
    if (look.extra === 'shades') {
      R(c, bx + 3, eyeY - 1, 5, 3, INK); R(c, bx + 10, eyeY - 1, 5, 3, INK); R(c, bx + 8, eyeY - 1, 2, 1, INK);
      P(c, bx + 4, eyeY - 1, '#8fa0d8'); P(c, bx + 11, eyeY - 1, '#8fa0d8');
    } else if (mood === 'rest' || blink) {
      R(c, lx - 1, eyeY + 1, 2, 1, INK); R(c, rx, eyeY + 1, 2, 1, INK);
    } else if (tired) {
      R(c, lx - 1, eyeY, 3, 1, p.shade); R(c, rx - 1, eyeY, 3, 1, p.shade);
      P(c, lx, eyeY + 1, INK); P(c, rx, eyeY + 1, INK);
    } else if (mood === 'input') {
      R(c, lx, eyeY - 1, 1, 3, INK); R(c, rx, eyeY - 1, 1, 3, INK);
    } else {
      const dy = mood === 'work' ? 1 : 0;
      R(c, lx, eyeY + dy, 1, 2, INK); R(c, rx, eyeY + dy, 1, 2, INK);
    }
    if (look.extra === 'glasses' || look.extra === 'round') {
      const f = '#3d3c5c', round = look.extra === 'round';
      for (const gx of [bx + 3, bx + 10]) {
        R(c, gx + (round ? 1 : 0), eyeY - 2, round ? 3 : 5, 1, f); R(c, gx + (round ? 1 : 0), eyeY + 2, round ? 3 : 5, 1, f);
        R(c, gx, eyeY - (round ? 1 : 2), 1, round ? 3 : 5, f); R(c, gx + 4, eyeY - (round ? 1 : 2), 1, round ? 3 : 5, f);
      }
      R(c, bx + 8, eyeY - 1, 2, 1, f);
    }
    if (look.extra === 'freckles') { P(c, bx + 3, top + 8, p.shade); P(c, bx + 4, top + 9, p.shade); P(c, bx + 14, top + 8, p.shade); P(c, bx + 13, top + 9, p.shade); }
    if (look.extra !== 'shades') { R(c, bx + 2, top + 9, 2, 1, alpha('#ff6f86', .5)); R(c, bx + 14, top + 9, 2, 1, alpha('#ff6f86', .5)); }
    if (mood === 'input') R(c, bx + 8, top + 9, 2, 2, INK);
    else if (mood === 'rest') { P(c, bx + 7, top + 9, INK); R(c, bx + 8, top + 10, 2, 1, INK); P(c, bx + 10, top + 9, INK); }
    else R(c, bx + 8, top + 9, 2, 1, mix(INK, p.base, .25));
  }
  function stub(c, x, y, w, h, p) { R(c, x - 1, y - 1, w + 2, h + 2, p.line); R(c, x, y, w, h, p.base); }
  function mug(c, x, y, col) {
    R(c, x - 1, y - 1, 6, 6, '#5b4a4a'); R(c, x, y, 4, 4, col); R(c, x, y, 4, 1, mix(col, '#ffffff', .4));
    P(c, x + 5, y + 1, '#5b4a4a'); P(c, x + 5, y + 2, '#5b4a4a');
  }
  function steam(c, x, y, t, seed) {
    for (let k = 0; k < 2; k++) {
      const ph = mod(t * .7 + k * .5 + seed, 1);
      P(c, x + k * 2 + Math.round(Math.sin((ph + k) * 7)), y - Math.round(ph * 7), alpha('#ffffff', .8 - ph * .7));
    }
  }
  const GREEN = { leaf: '#62b553', dark: '#3f8a3a', light: '#97d673', stem: '#4b8f3e' };
  const WILT = { leaf: '#bda65a', dark: '#8f7436', light: '#d8c88a', stem: '#8d7c45' };
  const LEAF = { 1: ['.L', 'D.'], 2: ['.LL', 'DL.'], 3: ['..LL', '.LLL', 'DD..'] };
  const flipX = rows => rows.map(r => [...r].reverse().join(''));
  function leaf(c, x, y, dir, size, g, droop = false) {
    let rows = LEAF[size];
    if (droop) rows = [...rows].reverse();
    if (dir < 0) rows = flipX(rows);
    sprite(c, dir < 0 ? x - rows[0].length + 1 : x, droop ? y : y - rows.length + 1, rows, { L: g.leaf, D: g.dark });
  }
  const along = (x, y, h, bend, j) => [x + Math.round(bend * (j / h) ** 2), y - j];
  function stem(c, x, y, h, bend, col) {
    for (let j = 0; j <= h; j++) { const [px, py] = along(x, y, h, bend, j); P(c, px, py, col); }
    return along(x, y, h, bend, h);
  }
  const plantHeight = (kind, stage) => [5, 10, kind === 'sonnenblume' ? 19 : 16, 12][stage];
  // x, y = Wurzel oben auf dem Kiesel. stage: 0 Keimling, 1 wachsend, 2 gross mit Blüte, 3 welk.
  function plant(c, x, y, look, stage, t, busy, seed) {
    const kind = look.plant, bloom = look.bloom, wilted = stage === 3, g = wilted ? WILT : GREEN;
    const sway = stage ? Math.round(Math.sin(t * (busy ? 3.2 : 1.1) + seed) * 1) : 0;
    const droopSide = seed > 5 ? 1 : -1;
    if (stage === 0) {
      if (kind === 'kaktus') { sprite(c, x - 1, y - 3, ['.k.', 'kkk', 'kdk'], { k: '#6fb35e', d: '#4c8f43' }); return; }
      const [tx, ty] = stem(c, x, y, 3, 0, g.stem);
      leaf(c, tx + 1, ty + 1, 1, 2, g); leaf(c, tx - 1, ty + 1, -1, 2, g);
      return;
    }
    const bend = wilted ? droopSide * 4 : sway;
    switch (kind) {
      case 'spross': {
        const h = [0, 7, 13, 10][stage], size = stage === 1 ? 2 : 3;
        const [tx, ty] = stem(c, x, y, h, bend, g.stem);
        for (let j = 2, side = -1; j < h - 1; j += 3, side = -side) { const [lx, ly] = along(x, y, h, bend, j); leaf(c, lx + side, ly, side, size, g, wilted); }
        leaf(c, tx + 1, ty + 1, 1, 2, g, wilted); leaf(c, tx - 1, ty + 1, -1, 2, g, wilted);
        if (stage === 2) { ell(c, tx, ty - 2, 1, 1, bloom); P(c, tx, ty - 2, mix(bloom, '#ffffff', .5)); }
        break;
      }
      case 'tulpe': {
        const h = [0, 7, 12, 9][stage];
        leaf(c, x - 1, y, -1, 3, g, wilted); leaf(c, x + 1, y, 1, 3, g, wilted);
        const [tx, ty] = stem(c, x, y, h, wilted ? droopSide * 6 : bend, g.stem);
        if (stage === 1) sprite(c, tx - 1, ty - 3, ['.b.', 'bbb', 'bdb'], { b: '#7cc35c', d: '#4f8f45' });
        else if (stage === 2) sprite(c, tx - 2, ty - 4, ['a.a.a', 'aaaaa', 'aalaa', '.ada.'], { a: bloom, l: mix(bloom, '#ffffff', .45), d: mix(bloom, INK, .35) });
        else {
          const head = ['.dd.', 'aaaa', 'a.a.'];
          sprite(c, tx - (droopSide > 0 ? 0 : 3), ty + 1, droopSide > 0 ? head : flipX(head), { a: mix(bloom, '#9a7a5a', .55), d: mix(bloom, INK, .5) });
          P(c, x - droopSide * 5, y + 2, mix(bloom, '#9a7a5a', .5));
        }
        break;
      }
      case 'sonnenblume': {
        const h = [0, 8, 13, 11][stage];
        const [tx, ty] = stem(c, x, y, h, wilted ? droopSide * 6 : bend, g.stem);
        const [ax, ay] = along(x, y, h, bend, 3), [bx2, by2] = along(x, y, h, bend, 7);
        leaf(c, ax - 1, ay, -1, 3, g, wilted); leaf(c, bx2 + 1, by2, 1, 3, g, wilted);
        if (stage === 1) ell(c, tx, ty - 1, 1, 1, '#7cc35c');
        else if (stage === 2) {
          for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; P(c, tx + Math.round(Math.cos(a) * 5), ty - 4 + Math.round(Math.sin(a) * 5), '#f6c63a'); }
          ell(c, tx, ty - 4, 4, 4, '#f8d24e'); ell(c, tx, ty - 4, 2, 2, '#7a4a2a'); P(c, tx - 1, ty - 5, '#a8703e');
        } else { ell(c, tx + droopSide, ty + 2, 3, 3, '#c9a24a'); ell(c, tx + droopSide, ty + 3, 2, 1, '#6a4a2a'); }
        break;
      }
      case 'kaktus': {
        const col = wilted ? '#aab05c' : '#6fb35e', dark = wilted ? '#868a40' : '#4c8f43', spine = '#f4f1d8';
        const h = [0, 7, 12, 9][stage], w = stage === 1 ? 4 : 5, lean = wilted ? droopSide * 3 : 0;
        for (let j = 0; j < h; j++) {
          const off = Math.round(lean * (j / h) ** 2), half = j >= h - 1 ? 1 : Math.floor(w / 2);
          R(c, x - half + off, y - j, half * 2 + (w % 2), 1, col); P(c, x + half + off - 1 + (w % 2), y - j, dark);
          if (j % 2 && j < h - 1) { P(c, x - half - 1 + off, y - j, spine); P(c, x + half + off + (w % 2), y - j, spine); }
        }
        if (stage >= 2) {
          const ax = x + 3, ay = y - 4;
          if (wilted) { R(c, ax, ay, 3, 2, col); R(c, ax + 2, ay + 1, 2, 3, dark); }
          else { R(c, ax, ay, 3, 2, col); R(c, ax + 1, ay - 4, 2, 5, col); P(c, ax + 2, ay - 4, dark); }
        }
        if (stage === 2) sprite(c, x - 1, y - h - 2, ['p.p', 'ppp'], { p: bloom });
        break;
      }
      case 'farn': {
        const n = stage === 1 ? 3 : 5, len = [0, 7, 12, 10][stage];
        for (let k = 0; k < n; k++) {
          const dir = (k - (n - 1) / 2) / ((n - 1) / 2);
          for (let j = 0; j <= len; j++) {
            const f = j / len;
            const px = x + Math.round(dir * j * .8 + (wilted ? 0 : sway * f * f));
            const py = y - Math.round(j * (1 - Math.abs(dir) * .35)) + Math.round((wilted ? 7 : 2) * f * f * Math.abs(dir) + (wilted ? 4 * f * f : 0));
            P(c, px, py, g.stem);
            if (j > 1 && j % 2 === 0) { P(c, px - 1, py, g.leaf); P(c, px + 1, py, g.leaf); }
            else if (j > 1) P(c, px, py - 1, g.light);
          }
        }
        break;
      }
      case 'blatt': {
        const conf = stage === 1 ? [[-3, 6], [3, 4]] : [[-5, 9], [5, 11], [0, 14]];
        for (const [dx, h0] of conf) {
          const h = wilted ? h0 - 4 : h0;
          const [tx, ty] = stem(c, x, y, h, dx + (wilted ? Math.sign(dx || droopSide) * 3 : sway), g.stem);
          const rows = stage === 1 ? ['.LL.', 'LLLL', 'LDLL', '.LL.'] : ['.LLLL.', 'LLLLLL', 'LDLLDL', 'LLLLLL', '.LL...'];
          sprite(c, tx - Math.floor(rows[0].length / 2), wilted ? ty : ty - rows.length + 1, wilted ? [...rows].reverse() : rows, { L: g.leaf, D: g.dark });
        }
        break;
      }
      case 'bluemchen': {
        const heads = stage === 1 ? [[0, 7]] : [[-4, 9], [1, 13], [5, 8]];
        leaf(c, x - 1, y, -1, 2, g, wilted); leaf(c, x + 1, y, 1, 2, g, wilted);
        for (const [dx, h0] of heads) {
          const h = wilted ? h0 - 3 : h0;
          const [tx, ty] = stem(c, x + Math.round(dx / 2), y, h, dx + (wilted ? Math.sign(dx || droopSide) * 3 : sway), g.stem);
          if (wilted) sprite(c, tx - 1, ty + 1, ['ccc', '.y.'], { c: '#e6dcc0', y: '#c9a54a' });
          else sprite(c, tx - 1, ty - 2, ['.w.', 'wyw', '.w.'], { w: '#ffffff', y: '#f6c63a' });
        }
        break;
      }
      case 'baeumchen': {
        const trunk = '#8a5a3c', h = [0, 6, 9, 9][stage];
        const [tx, ty] = stem(c, x, y, h, wilted ? 0 : sway, trunk);
        for (let j = 0; j < h - 2; j++) P(c, x + 1, y - j, '#6e4630');
        if (stage === 1) { ell(c, tx, ty - 2, 4, 3, g.dark); ell(c, tx - 1, ty - 3, 3, 2, g.leaf); P(c, tx - 2, ty - 4, g.light); }
        else if (stage === 2) {
          ell(c, tx, ty - 3, 7, 5, g.dark); ell(c, tx - 1, ty - 4, 6, 4, g.leaf); ell(c, tx - 3, ty - 6, 2, 1, g.light);
          for (let k = 0; k < 9; k++) P(c, tx - 6 + noise(k, 3) * 12, ty - 7 + noise(k, 4) * 8, k % 2 ? '#f6a7c0' : '#ffd6e2');
        } else {
          line(c, tx, ty, tx - 4, ty - 4, trunk); line(c, tx, ty, tx + 4, ty - 3, trunk); line(c, tx, ty - 1, tx, ty - 5, trunk);
          P(c, tx - 4, ty - 5, '#b8863e'); P(c, tx + 4, ty - 4, '#c99a4e');
        }
        break;
      }
    }
    if (wilted) {
      const fall = mod(t * .3 + seed * .37, 1);
      P(c, x + droopSide * 4 + Math.round(Math.sin(fall * 7) * 2), y - 8 + Math.round(fall * 12), alpha('#c08a3e', 1 - fall));
    }
  }
  function kiesel(c, cx, base, look, status, t, age, seed) {
    const bx = cx - 9;
    const bob = status === 'work' ? (mod(t * 2.2 + seed, 2) < .25 ? -1 : 0) : status === 'rest' ? (mod(t * .45 + seed, 2) < 1 ? 0 : 1) : 0;
    const top = base - BH + bob;
    const p = palette(COLORS[look.color], 0);
    c.drawImage(bodySprite(look), bx - 5, top - 10);
    plant(c, cx - 1, top, look, age, t, status === 'work', seed);
    face(c, bx, top, look, status === 'work' ? 'work' : status === 'input' ? 'input' : status === 'rest' ? 'rest' : 'idle', t, seed, age, p);
    if (status === 'work') {
      const beat = Math.floor((t + seed) * 7) % 2;
      stub(c, bx + 1, top + 11 - beat, 3, 2, p); stub(c, bx + 14, top + 10 + beat, 3, 2, p);
    } else if (status === 'input') {
      const wave = Math.round(Math.sin(t * 9 + seed));
      stub(c, bx + 17 + wave, top, 2, 5, p); stub(c, bx - 1, top + 10, 2, 3, p);
    } else if (status === 'rest') {
      stub(c, bx + 10, top + 11, 3, 2, p); stub(c, bx - 1, top + 10, 2, 3, p);
      mug(c, bx + 13, top + 8, look.accent);
      steam(c, bx + 14, top + 6, t, seed);
    } else { stub(c, bx - 1, top + 10, 2, 3, p); stub(c, bx + 17, top + 10, 2, 3, p); }
    return { x: cx, y: top + 3, top, crown: top - plantHeight(look.plant, age) };
  }

  // ---------- Figuren: Kiesel-Katzen ----------
  const COATS = [
    { base: '#f2a65a', shade: '#c9783c', light: '#ffd09a', pattern: 'tabby', mark: '#c26f35' },
    { base: '#aab1c2', shade: '#7d849a', light: '#d3d8e4', pattern: 'tabby', mark: '#737a91' },
    { base: '#55546e', shade: '#3a3950', light: '#77768f', pattern: 'none', mark: '#3a3950' },
    { base: '#f4f1ea', shade: '#cfc8bb', light: '#ffffff', pattern: 'none', mark: '#cfc8bb' },
    { base: '#f6efe4', shade: '#d0c4b2', light: '#ffffff', pattern: 'calico', mark: '#e58f45' },
    { base: '#f1d3a5', shade: '#cfaa79', light: '#fbe8c9', pattern: 'tabby', mark: '#d4a46c' },
    { base: '#efe2c9', shade: '#c9b593', light: '#fbf3e3', pattern: 'points', mark: '#6a5246' },
    { base: '#55546e', shade: '#3a3950', light: '#77768f', pattern: 'tuxedo', mark: '#f4f1ea' },
    // Mehr Vielfalt (2026-11-19): weitere Fellfarben und Muster
    { base: '#f6e2c0', shade: '#d6bc94', light: '#fff2dc', pattern: 'none', mark: '#d6bc94' },
    { base: '#8a5a40', shade: '#664030', light: '#a8785a', pattern: 'none', mark: '#664030' },
    { base: '#f2a65a', shade: '#c9783c', light: '#ffd09a', pattern: 'tuxedo', mark: '#f4f1ea' },
    { base: '#d8dce4', shade: '#a8aebb', light: '#f0f2f6', pattern: 'tabby', mark: '#7d849a' },
    { base: '#8a96aa', shade: '#687488', light: '#aab4c6', pattern: 'none', mark: '#687488' },
    { base: '#5a4a4a', shade: '#3e3232', light: '#7a6464', pattern: 'calico', mark: '#e58f45' }
  ];
  const coatOf = index => COATS[mod(index, COATS.length)];
  const catAppearances = [
    ['Mango', 'rote Tigerkatze'], ['Taube', 'graublau getigerte Katze'], ['Tinte', 'dunkle Katze'], ['Schnee', 'weisse Katze'],
    ['Flicken', 'Glückskatze'], ['Keks', 'sandfarben getigerte Katze'], ['Latte', 'Siamkatze'], ['Frack', 'Katze im Frack'],
    ['Vanille', 'cremefarbene Katze'], ['Kakao', 'schokobraune Katze'], ['Pfirsich', 'rot-weisse Katze'], ['Silber', 'silbern getigerte Katze'],
    ['Blau', 'blaugraue Katze'], ['Schildpatt', 'Schildpattkatze']
  ].map(([name, description]) => ({ name, description }));
  function catSprite(coat, age) {
    const key = 'c' + coat.base + coat.pattern + age;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const [cv, c] = layer(BW + 10, BH + 13);
    const ox = 5, oy = 10, g = AGE_GREY[age];
    const p = { base: grey(coat.base, g), shade: grey(coat.shade, g), light: grey(coat.light, g) };
    p.line = mix(p.shade, INK, .6);
    const mark = grey(coat.mark, g);
    silhouette(c, ox, oy, p);
    const earIn = coat.pattern === 'points' ? mark : '#f3a3b4';
    const earOut = coat.pattern === 'points' ? mark : p.base;
    sprite(c, ox + 3, oy - 3, ['.o...', 'oeo..', 'oieo.', 'oeeeo'], { o: p.line, e: earOut, i: earIn });
    sprite(c, ox + 10, oy - 3, ['...o.', '..oeo', '.oieo', 'oeeeo'], { o: p.line, e: earOut, i: earIn });
    if (coat.pattern === 'tabby') {
      [[7, 0], [7, 1], [9, 0], [9, 1], [9, 2], [11, 0], [11, 1], [1, 8], [2, 9], [16, 8], [15, 9], [2, 12], [15, 12]]
        .forEach(([i, j]) => { if (inside(i, j)) P(c, ox + i, oy + j, mark); });
    } else if (coat.pattern === 'calico') {
      ell(c, ox + 5, oy + 3, 2, 1, mark); ell(c, ox + 13, oy + 12, 2, 1, '#55546e'); P(c, ox + 12, oy + 2, '#55546e');
    } else if (coat.pattern === 'points') {
      ell(c, ox + 9, oy + 9, 3, 2, mix(mark, p.base, .45));
    } else if (coat.pattern === 'tuxedo') {
      for (let j = 8; j < BH; j++) R(c, ox + 6, oy + j, 6, 1, mark);
      ell(c, ox + 9, oy + 9, 2, 1, mark);
    }
    speckles(c, ox, oy, p, age, coat.base.length + 3);
    spriteCache.set(key, cv);
    return cv;
  }
  function cat(c, cx, base, coat, status, t, age, seed) {
    const bx = cx - 9;
    const bob = status === 'rest' ? (mod(t * .45 + seed, 2) < 1 ? 0 : 1) : 0;
    const top = base - BH + bob;
    const g = AGE_GREY[age];
    const p = { base: grey(coat.base, g), shade: grey(coat.shade, g), light: grey(coat.light, g) };
    p.line = mix(p.shade, INK, .6);
    const wag = status === 'work' ? Math.round(Math.sin(t * 6 + seed) * 2) : status === 'input' ? Math.round(Math.sin(t * 3 + seed)) : 0;
    const tail = coat.pattern === 'points' ? grey(coat.mark, g) : p.base;
    line(c, bx + 15, top + 14, bx + 20, top + 11, p.line, 3); line(c, bx + 20, top + 11, bx + 21 + wag, top + 5, p.line, 3);
    line(c, bx + 16, top + 14, bx + 20, top + 12, tail); line(c, bx + 20, top + 12, bx + 21, top + 11, tail);
    line(c, bx + 21, top + 11, bx + 22 + wag, top + 6, tail);
    c.drawImage(catSprite(coat, age), bx - 5, top - 10);
    const eyeY = top + 6;
    const blink = mod(t + seed * 1.7, 4.6) < .14;
    if (status === 'rest' || blink) { R(c, bx + 4, eyeY + 1, 2, 1, INK); R(c, bx + 12, eyeY + 1, 2, 1, INK); }
    else { const eye = status === 'input' ? 3 : 2; R(c, bx + 5, eyeY - (eye - 2), 1, eye, INK); R(c, bx + 12, eyeY - (eye - 2), 1, eye, INK); }
    if (age >= 2) { R(c, bx + 4, eyeY - 2, 2, 1, '#fbf8f1'); R(c, bx + 12, eyeY - 2, 2, 1, '#fbf8f1'); }
    R(c, bx + 8, top + 8, 2, 1, '#f08aa0'); P(c, bx + 7, top + 9, INK); P(c, bx + 10, top + 9, INK); R(c, bx + 8, top + 10, 2, 1, INK);
    const wh = alpha('#ffffff', .85);
    R(c, bx - 2, top + 8, 4, 1, wh); R(c, bx - 2, top + 10, 4, 1, wh); R(c, bx + 16, top + 8, 4, 1, wh); R(c, bx + 16, top + 10, 4, 1, wh);
    R(c, bx + 2, top + 9, 2, 1, alpha('#ff6f86', .45)); R(c, bx + 14, top + 9, 2, 1, alpha('#ff6f86', .45));
    if (status === 'work') {
      const reach = Math.round((Math.sin(t * 6 + seed) + 1) * 1.2);
      stub(c, bx + 11 + reach, top + 14, 3, 2, p);
      const roll = mod(t * 3 + seed, 2) < 1;
      ell(c, bx + 21 + reach, base + 1, 3, 2, '#e46a8a'); R(c, bx + 19 + reach, base + (roll ? 0 : 1), 5, 1, '#f7a5bd');
      line(c, bx + 24 + reach, base + 2, bx + 28 + reach, base + 3, '#e46a8a');
    } else if (status === 'input') {
      stub(c, bx + 16, top + 3 + Math.round(Math.sin(t * 8)), 2, 4, p);
    } else { stub(c, bx + 4, top + 14, 3, 2, p); stub(c, bx + 11, top + 14, 3, 2, p); }
    return { x: cx, y: top + 3, top };
  }

  // ---------- Überlagerungen ----------
  function bubble(c, x, y) {
    sprite(c, x, y, ['.ooooooooo.', 'oyyyyyyyyyo', 'oyyyqqqyyyo', 'oyyqyyyqyyo', 'oyyyyyqqyyo', 'oyyyyqyyyyo', 'oyyyyyyyyyo',
      'oyyyyqyyyyo', '.ooooooooo.', '..oyo......', '..oo.......'], { o: INK, y: '#ffd76e', q: INK });
  }
  function marker(c, x, y) {
    sprite(c, x - 3, y, ['ooooooo', 'owwwwwo', '.owwwo.', '..owo..', '...o...'], { o: INK, w: '#ffffff' });
  }
  function zzz(c, x, y, t, seed) {
    const ph = mod(t * .35 + seed, 1);
    if (ph > .7) return;
    sprite(c, x + Math.round(ph * 4), y - Math.round(ph * 8), ['zzz', '.z.', 'zzz'], { z: alpha('#ffffff', .9 - ph) });
  }
  function sparkles(c, x, y, t, col, seed) {
    const ph = mod(t * .55 + seed, 1);
    if (ph > .65) return;
    P(c, x + Math.round(Math.sin(ph * 6)), y - Math.round(ph * 9), alpha(col, (.65 - ph) * .7));
  }
  function helperPebbles(c, x, y, list, t, step) {
    list.slice(0, 3).forEach((h, i) => {
      const col = { work: '#9be3b8', input: '#ffd36e' }[h.status] || '#d3cde0';
      const busy = h.status === 'work';
      const bob = busy ? Math.round(Math.sin(t * 5 + i * 1.9) * 1.4) : h.status === 'input' ? Math.round(Math.sin(t * 9 + i) * .8) : 1;
      const hx = Math.round(x + step * i), hy = Math.round(y + bob + (i % 2) * 3);
      const shut = h.status === 'rest' || mod(t * 1.3 + i * .7, 3.5) < .12;
      sprite(c, hx, hy, ['..ooo..', '.obbbo.', 'obwbbbo', 'obebebo', 'obbbbbo', '.ooooo.'],
        { o: mix(col, INK, .6), b: col, w: '#ffffff', e: shut ? mix(col, INK, .4) : INK });
      if (busy && mod(t * 6 + i, 1) < .5) P(c, hx + 3, hy + 7, '#e5ffef');
    });
    if (list.length > 3) { const px = x + step * 3 + (step < 0 ? 4 : 0); R(c, px, y + 3, 3, 1, INK); R(c, px + 1, y + 2, 1, 3, INK); }
  }

  // ---------- Welten ----------
  const SEATS = [[232, 110], [142, 110], [322, 110], [187, 148], [277, 148], [52, 110], [412, 110], [97, 148], [367, 148], [457, 148]];
  const SHARED = {
    gpt: [[120, 110], [44, 110], [196, 110], [82, 148], [158, 148]],
    claude: [[360, 110], [284, 110], [436, 110], [322, 148], [398, 148]]
  };
  const clouds = (c, t, y0, y1, n = 6, seed = 4) => {
    for (let k = 0; k < Math.ceil(n / 2); k++) {
      const sp = 1.5 + (k % 3) * .9, x = mod(noise(k, seed) * 600 + t * sp, 600) - 60;
      cloud(c, x, y0 + noise(k, seed + 1) * (y1 - y0), k % 3 === 0 ? 2 : 1);
    }
  };
  function woodTable(c, x, y, top, edge, under, leg, outline) {
    shadow(c, x, y, 30);
    R(c, x - 13, y - 6, 2, 6, leg); R(c, x + 11, y - 6, 2, 6, leg);
    R(c, x - 16, y - 11, 32, 6, outline);
    R(c, x - 15, y - 10, 30, 1, edge); R(c, x - 15, y - 9, 30, 2, top); R(c, x - 15, y - 7, 30, 1, under);
  }

  const ROOMS = {};
  // Sonnige Details (Lichtflecken, Strahlen, Vögel) nur bei Sonne und nicht am Abend.
  const sunny = s => !s || (s.weather === 'sonne' && s.time !== 'abend');
  const DAY = { time: 'tag', weather: 'sonne' };

  // Dachatelier (office)
  ROOMS.office = {
    accent: '#7ad3a6', baked: DAY, atmo: { top: 14, bottom: 66, sun: [176, 28] },
    windows: [[150, 14, 64, 52], [266, 14, 64, 52]],
    lamps: () => TOP >= 20 ? [[240, -Math.round(TOP * .4), 9, 6]] : [],
    sky(c) { for (const [x, y, w, h] of this.windows) vgrad(c, x, y, w, h, '#86c8ee', '#d9f1fb'); },
    room(c) {
      R(c, 0, -TOP, W, FLOOR + TOP, '#f2e5cc');
      for (let x = 5; x < W; x += 26) R(c, x, -TOP, 1, FLOOR - 4 + TOP, '#e9d9bc');
      // Dachschrägen: laufen nach oben weiter, bis sie sich über der Giebelwand im First treffen.
      for (let y = -TOP; y < 50; y++) {
        const w = Math.round(118 - y * 2.36);
        if (w <= 3) break;
        for (let x = 0; x < Math.min(w - 3, W / 2); x++) {
          const col = Math.floor((x + y * 2.36) / 9) % 2 ? '#b17d5d' : '#a77352';
          P(c, x, y, col); P(c, W - 1 - x, y, col);
        }
        if (w - 3 >= W / 2) { R(c, W / 2 - 2, y, 4, 1, '#7b4d39'); continue; } // Firstbalken
        R(c, w - 3, y, 3, 1, '#7b4d39'); R(c, W - w, y, 3, 1, '#7b4d39');
        P(c, w, y, '#e2cfae'); P(c, W - w - 1, y, '#e2cfae');
      }
      // Höheres Atelier: Hängelampe unter dem First
      for (const [x, y] of this.lamps()) pendant(c, x, -TOP, y, '#7ad3a6', '#4f9f7a');
      // Hängepflanze an der Schräge
      R(c, 70, 20, 1, 18, '#8a6a52');
      bush(c, 70, 40, 5, 12, ['#4f8f45', '#67ab58', '#82c56d']);
      pot(c, 66, 40, 9, 6, '#e2896a');
      for (let k = 0; k < 3; k++) line(c, 66 + k * 4, 46, 64 + k * 5, 56 + k * 3, '#5a9a4c');
      // Regale mit Büchern
      R(c, 18, 58, 72, 3, '#a26f4f'); R(c, 18, 61, 72, 1, '#7d523a'); books(c, 22, 58, 40, 3); plant(c, 78, 58, 2, .8);
      // Pinnwand
      rbox(c, 382, 34, 58, 36, '#d9aa78', '#8b5e41');
      [[389, 41, 15, 12, '#dcd1a4'], [416, 51, 15, 12, '#b9cad6']]
        .forEach(([x, y, w, h, col]) => { R(c, x, y, w, h, col); R(c, x + 2, y + 3, w - 4, 1, mix(col, INK, .2)); R(c, x + 2, y + 5, w - 6, 1, mix(col, INK, .2)); P(c, x + Math.floor(w / 2), y + 1, '#e2574c'); });
      // Boden
      R(c, 0, FLOOR - 3, W, 3, '#c28c63'); R(c, 0, FLOOR - 3, W, 1, '#d9a87d');
      floorPlanks(c, '#d8a476', '#c79363');
      ell(c, 240, 154 + FRONT, 160, 9, '#d9a77f'); ell(c, 240, 154 + FRONT, 156, 7, '#efc59c'); // Läufer unter der vorderen Reihe
    },
    holes(c) { for (const [x, y, w, h] of this.windows) c.clearRect(x, y, w, h); },
    frames(c) {
      for (const [x, y, w, h] of this.windows) {
        clipRects(c, [[x, y, w, h]], () => {
          for (let k = 0; k < 6; k++) {
            const hx = x + k * 13 - 6 + Math.floor(noise(k, x) * 6), hh = 9 + Math.floor(noise(k, x + 1) * 12), hw = 11 + Math.floor(noise(k, x + 2) * 6);
            R(c, hx, y + h - hh, hw, hh, '#bccbd8'); R(c, hx - 1, y + h - hh - 2, hw + 2, 2, '#9fb0c4');
            if (noise(k, x + 3) > .5) R(c, hx + 3, y + h - hh - 6, 3, 5, '#9fb0c4');
            for (let wy = y + h - hh + 3; wy < y + h - 2; wy += 4) for (let wx = hx + 2; wx < hx + hw - 2; wx += 4) P(c, wx, wy, '#e7eef4');
          }
        });
        windowFrame(c, x, y, w, h);
      }
      ell(c, 240, 30, 10, 10, '#8b5e41'); ell(c, 240, 30, 8, 8, '#fbf6ec');
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P(c, 240 + Math.round(Math.cos(a) * 6), 30 + Math.round(Math.sin(a) * 6), '#b9a68c'); }
    },
    fxSky(c, t) { clouds(c, t, 22, 44, 6, 4); },
    fxRoom(c, t, shared, s) {
      if (sunny(s)) for (const [x] of this.windows) for (let y = FLOOR + 1; y < FLOOR + 36; y++) {
        const k = y - FLOOR; R(c, x - 6 + k * .9, y, 58, 1, alpha(s?.time === 'daemmerung' ? '#ffc08a' : '#ffe6b0', .3 - k * .006));
      }
      const a = t * .05 - Math.PI / 2, b = t * .004 - Math.PI / 2 + 1;
      line(c, 240, 30, 240 + Math.round(Math.cos(a) * 6), 30 + Math.round(Math.sin(a) * 6), '#4a3a48');
      line(c, 240, 30, 240 + Math.round(Math.cos(b) * 4), 30 + Math.round(Math.sin(b) * 4), '#4a3a48');
      P(c, 240, 30, '#e2574c');
      if (sunny(s)) for (let k = 0; k < 3; k++) {
        const wx = this.windows[k % 2][0], y = FLOOR - 30 + mod(noise(k, 3) * 60 + t * 2.5, 60);
        P(c, wx + 6 + noise(k, 4) * 50 + (y - FLOOR) * .4 + Math.sin(t + k) * 2, y, alpha('#fff3cf', .7));
      }
    },
    chair(c, x, y) {
      rbox(c, x - 11, y - 29, 22, 20, '#5f86b0', '#33415f'); R(c, x - 8, y - 27, 8, 1, '#86a8cc');
    },
    table(c, x, y, occ, t, status) {
      woodTable(c, x, y, '#e2b083', '#f3cda6', '#c4906a', '#93634a', '#6e4a3a');
      if (!occ) return; // freie Plätze bleiben leer
      rbox(c, x - 18, y - 18, 10, 8, '#dfe3ea', '#5b6178'); P(c, x - 13, y - 15, '#ffffff');
      if (occ && status === 'work') R(c, x - 8, y - 17, 1, 6, alpha('#bff6ff', .7));
      mug(c, x + 10, y - 15, '#e9776c');
    }
  };

  // Lesesaal (library)
  ROOMS.library = {
    accent: '#ffd98a', baked: DAY, atmo: { top: 10, bottom: 66, sun: [180, 24] },
    windows: [[160, 10, 52, 56], [268, 10, 52, 56]],
    lamps: () => { const y = Math.round(10 - TOP * .55); return TOP >= 24 ? [[186, y, 9, 6], [294, y, 9, 6]] : []; },
    sky(c) { for (const [x, y, w, h] of this.windows) vgrad(c, x, y, w, h, '#93cff0', '#e3f5fb'); },
    room(c) {
      R(c, 0, -TOP, W, FLOOR + TOP, '#a9c09f');
      for (let x = 0; x < W; x += 20) R(c, x, -TOP, 1, 62 + TOP, '#a1b897');
      // Höherer Saal: Deckengesims und zwei Hängelampen über den Fenstern
      if (TOP >= 8) { R(c, 0, -TOP, W, 3, '#efe6d2'); R(c, 0, -TOP + 3, W, 1, '#b9a98e'); for (let x = 4; x < W; x += 8) P(c, x, -TOP + 1, '#d9cba8'); }
      for (const [x, y] of this.lamps()) pendant(c, x, -TOP + 4, y, '#3f8f5f', '#2d6a45', '#8a6a4a');
      R(c, 0, 62, W, FLOOR - 62, '#8c6b52'); R(c, 0, 61, W, 3, '#6f5241'); R(c, 0, 64, W, 1, '#a4805f');
      for (let x = 6; x < W; x += 40) { R(c, x, 68, 30, 18, '#7f604a'); R(c, x + 1, 69, 28, 16, '#94735a'); }
      for (const [x, y, w, h] of this.windows) {
        archRows(x - 4, y - 4, w + 8, h + 8, (rx, ry, rw) => R(c, rx, ry, rw, 1, '#efe6d2'));
        R(c, x - 7, y + h + 3, w + 14, 3, '#efe6d2'); R(c, x - 7, y + h + 6, w + 14, 1, '#b9a98e');
      }
      // Bücherregale wachsen mit dem Raum: oben kommen ganze Fächer (17 px) dazu, die Leiter wird länger.
      const n = Math.floor(TOP / 17), up = n * 17, top = 4 - up;
      const bookcase = (x, w, seed) => {
        R(c, x, top, w, 86 + up, '#6e4a36'); R(c, x + 3, top + 3, w - 6, 80 + up, '#4f3427');
        for (let k = -n, sy = 23 - up; sy < 88; sy += 17, k++) { books(c, x + 4, sy, w - 8, seed + k); R(c, x + 3, sy, w - 6, 2, '#80583f'); R(c, x + 3, sy + 2, w - 6, 1, '#5b3c2c'); }
        R(c, x, top, w, 2, '#8a6046'); R(c, x, top, 2, 86 + up, '#80583f');
      };
      bookcase(0, 120, 21); bookcase(360, 120, 41);
      const lean = up * 12 / 83;
      line(c, 382 + lean, 6 - up, 370, 89, '#c08a5c'); line(c, 395 + lean, 6 - up, 383, 89, '#c08a5c');
      for (let k = -Math.floor(up / 9); k < 9; k++) { const y = 12 + k * 9, f = (y - 6) / 83; R(c, 382 - f * 12, y, 13, 1, '#a8774c'); }
      rbox(c, 224, 18, 32, 26, '#f1e2bd', '#7b5640');
      ell(c, 236, 28, 6, 3, '#9ccf9a'); ell(c, 246, 35, 5, 3, '#9ccf9a'); R(c, 228, 38, 7, 1, '#d9b9a0'); P(c, 249, 24, '#e2574c');
      tiles(c, '#efe2c3', '#d3b18c', null);
    },
    holes(c) { for (const [x, y, w, h] of this.windows) archRows(x, y, w, h, (rx, ry, rw) => c.clearRect(rx, ry, rw, 1)); },
    frames(c) {
      for (const [x, y, w, h] of this.windows) {
        c.save(); c.beginPath(); archRows(x, y, w, h, (rx, ry, rw) => c.rect(rx, ry, rw, 1)); c.clip();
        for (let k = 0; k < 4; k++) bush(c, x + 6 + k * 14, y + h - 4 - noise(k, x) * 6, 6, x + k, ['#5f9b5a', '#78b46a', '#4d8649']);
        c.restore();
        R(c, x + w / 2 - 1, y, 2, h, '#efe6d2'); R(c, x, y + Math.round(h * .5), w, 2, '#efe6d2'); R(c, x, y + Math.round(h * .78), w, 2, '#efe6d2');
      }
    },
    fxSky(c, t) { clouds(c, t, 18, 34, 5, 9); },
    front(c, t, shared, s) {
      if (!sunny(s)) return;
      const a = .07 + .025 * Math.sin(t * .6);
      // Lichtbahnen reichen bis hinter die vordere Reihe
      for (const [x, , w] of this.windows) for (let y = 68; y < 152 + FRONT; y++) R(c, x + 4 + (y - 60) * .55, y, w - 10, 1, alpha('#fff3cc', a));
      for (let k = 0; k < 4; k++) {
        const [x, , w] = this.windows[k % 2], y = 70 + mod(noise(k, 6) * (80 + FRONT) + t * 2, 80 + FRONT);
        P(c, x + 4 + (y - 60) * .55 + noise(k, 7) * (w - 10) + Math.sin(t * .8 + k) * 2, y, alpha('#fff8e0', .65));
      }
    },
    chair(c, x, y) {
      const d = '#5a3a29';
      R(c, x - 12, y - 29, 24, 3, d); R(c, x - 11, y - 28, 22, 1, '#9a6c4c');
      R(c, x - 12, y - 29, 2, 20, d); R(c, x + 10, y - 29, 2, 20, d);
      for (let k = -6; k <= 6; k += 4) R(c, x + k, y - 26, 1, 16, '#7d5339');
    },
    table(c, x, y, occ, t, status) {
      woodTable(c, x, y, '#9a6a49', '#b07e58', '#7c5238', '#5e3d2b', '#4a2f22');
      if (!occ) return; // freie Plätze bleiben leer
      R(c, x - 7, y - 13, 13, 3, '#8c6a52'); R(c, x - 6, y - 13, 5, 2, '#fbf3dc'); R(c, x, y - 13, 5, 2, '#fbf3dc');
      R(c, x - 5, y - 12, 3, 1, '#d9cba8'); R(c, x + 1, y - 12, 3, 1, '#d9cba8');
      if (occ && status === 'work' && mod(t * .5, 1) < .2) R(c, x - 1, y - 15, 3, 2, '#ffffff');
      R(c, x + 9, y - 12, 5, 1, '#c9a54a'); R(c, x + 11, y - 17, 1, 5, '#c9a54a');
      R(c, x + 7, y - 20, 9, 3, '#3f8f5f'); R(c, x + 7, y - 20, 9, 1, '#5fb07f'); R(c, x + 7, y - 17, 9, 1, '#2d6a45');
      if (occ) { R(c, x + 7, y - 16, 9, 1, '#fff2b0'); R(c, x + 4, y - 15, 15, 3, alpha('#fff2b0', .28)); }
    }
  };

  // Sonnenkatzen (cats)
  ROOMS.cats = {
    accent: '#ffb3c7', baked: DAY, atmo: { top: 10, bottom: 60, sun: [300, 22] },
    fxScene(c, t, shared, s) {
      const ph = mod(t, 16);
      if (sunny(s) && ph < 6) { const bx = 150 + ph * 32, by = 30 + Math.sin(ph * 3) * 4; sprite(c, bx, by, [Math.floor(t * 6) % 2 ? 'o.o' : '.o.', '.o.'], { o: '#5a5a7a' }); }
    },
    windows: [[148, 10, 184, 50]],
    sky(c) { vgrad(c, 148, 10, 184, 50, '#8fd0f2', '#e5f6fc'); },
    room(c) {
      R(c, 0, -TOP, W, FLOOR + TOP, '#f7d3b5');
      // Tupfenmuster läuft nach oben im gleichen Versatz weiter
      for (let y = 12 - 20 * Math.ceil(TOP / 20); y < FLOOR - 6; y += 20) for (let x = (mod(y, 40) / 20) * 12 + 3; x < W; x += 28) R(c, x, y, 1, 1, '#ebc5aa');
      R(c, 0, FLOOR - 4, W, 4, '#e2a985'); R(c, 0, FLOOR - 4, W, 1, '#efbd99');
      R(c, 144, 6, 192, 58, '#fbf6ee'); R(c, 138, 62, 204, 4, '#fbf6ee'); R(c, 138, 66, 204, 1, '#d9c9b3');
      // Bild mit Fisch
      rbox(c, 28, 20, 38, 26, '#bfe3f2', '#9a6b52');
      sprite(c, 36, 28, ['...ooooo..', '.oorrrrro.o', 'orrwrrrrroo', 'orrrrrrrroo', '.oorrrrro.o', '...ooooo..'], { o: '#4f7fb3', r: '#f29a6a', w: INK });
      // Regal mit Wollknäueln
      R(c, 22, 60, 64, 3, '#c08d66'); R(c, 22, 63, 64, 1, '#93694c');
      [['#ba8292', 36], ['#83a3b8', 66]].forEach(([col, x]) => {
        ell(c, x, 55, 5, 4, mix(col, INK, .3)); ell(c, x, 55, 4, 3, col); line(c, x - 3, 53, x + 3, 57, mix(col, '#ffffff', .4));
      });
      // Kratzbaum
      const post = (x, y0, y1) => { R(c, x, y0, 6, y1 - y0, '#dcc7a2'); for (let y = y0 + 1; y < y1; y += 3) R(c, x, y, 6, 1, '#c2a77f'); };
      post(444, 20, 88); post(462, 52, 88);
      if (TOP >= 12) post(462, -TOP, 18); // höheres Zimmer: Kratzbaum reicht bis an die Decke
      // höheres Zimmer: Katzensteg unter der Decke mit Kissen und Pflanze
      if (TOP >= 20) {
        const sy = 16 - TOP;
        R(c, 0, sy, 104, 3, '#c08d66'); R(c, 0, sy + 3, 104, 1, '#93694c');
        for (const bx of [22, 82]) { R(c, bx, sy + 4, 2, 6, '#93694c'); line(c, bx + 2, sy + 8, bx + 5, sy + 4, '#93694c'); }
        ell(c, 50, sy - 2, 10, 2, mix('#a77aa0', INK, .3)); ell(c, 50, sy - 2, 9, 1, '#c9a0c3');
        bush(c, 90, sy - 9, 4, 11, ['#4f8f45', '#67ab58', '#82c56d']); pot(c, 86, sy - 6, 8, 6, '#7aa7d6');
      }
      // höheres Zimmer: Wimpelkette über dem Fenster
      if (TOP >= 24) {
        const gy = -Math.round(TOP * .45), cols = ['#f2a9a0', '#a9c8f2', '#f2d98a', '#b9e2b0', '#d6b5ea'];
        const sag = x => gy + Math.round(6 * Math.sin(Math.PI * (x - 160) / 160));
        P(c, 160, gy - 1, '#93694c'); P(c, 320, gy - 1, '#93694c');
        for (let x = 160; x <= 320; x++) P(c, x, sag(x), '#b89a86');
        for (let k = 0, x = 168; x < 314; x += 13, k++) sprite(c, x - 2, sag(x) + 1, ['ppppp', '.ppp.', '.ppp.', '..p..'], { p: cols[k % cols.length] });
      }
      rbox(c, 430, 16, 40, 6, '#a77aa0', '#6f4a6a'); rbox(c, 440, 48, 38, 6, '#a77aa0', '#6f4a6a'); rbox(c, 426, 86, 54, 6, '#a77aa0', '#6f4a6a');
      ell(c, 450, 13, 10, 3, '#8f6189'); ell(c, 450, 12, 8, 2, '#c9a0c3');
      // Boden
      floorPlanks(c, '#ecc797', '#dcb27f', 8);
      ell(c, 240, 140 + FRONT, 176, 20, '#92b6a4'); ell(c, 240, 140 + FRONT, 170, 17, '#afcdbc'); // Teppich unter der vorderen Reihe
      R(c, 186, 66, 120, 26, alpha('#fff2cf', .25));
    },
    holes(c) { c.clearRect(148, 10, 184, 50); },
    frames(c) {
      clipRects(c, [[148, 10, 184, 50]], () => {
        line(c, 148, 18, 200, 26, '#8b6a52', 2); line(c, 178, 23, 190, 14, '#8b6a52');
        bush(c, 166, 20, 7, 3, ['#6faa5f', '#86c26f', '#5a9450']); bush(c, 196, 24, 5, 5, ['#6faa5f', '#86c26f', '#f6b7c8']);
      });
      R(c, 208, 10, 3, 50, '#fbf6ee'); R(c, 269, 10, 3, 50, '#fbf6ee');
      plant(c, 160, 62, 4, .9, '#7aa7d6');
      bush(c, 320, 54, 3, 7, ['#e46a8a', '#f29ab0', '#5f9b4f']); pot(c, 316, 56, 8, 6, '#f2c94c');
    },
    fxSky(c, t) {
      clouds(c, t, 18, 36, 5, 13);
      const ph = mod(t, 16);
      if (ph < 6) { const bx = 150 + ph * 32, by = 30 + Math.sin(ph * 3) * 4; sprite(c, bx, by, [Math.floor(t * 6) % 2 ? 'o.o' : '.o.', '.o.'], { o: '#5a5a7a' }); }
    },
    fxRoom(c, t) {
      const sw = Math.sin(t * 1.8) * 4;
      line(c, 433, 22, 433 + sw, 40, '#9a8a7a'); ell(c, 433 + sw, 42, 2, 2, '#e46a8a'); P(c, 432 + sw, 41, '#ffffff');
    },
    chair(c, x, y) {
      const col = ['#f2a9a0', '#a9c8f2', '#f2d98a', '#b9e2b0', '#d6b5ea'][mod(Math.round(x / 7), 5)];
      shadow(c, x, y, 30);
      ell(c, x, y - 2, 15, 4, mix(col, INK, .45)); ell(c, x, y - 3, 14, 3, col);
      R(c, x - 9, y - 5, 18, 1, mix(col, '#ffffff', .45)); P(c, x, y - 3, mix(col, INK, .3));
    }
  };

  // Sonnenterrasse (cafe)
  ROOMS.cafe = {
    accent: '#ffcf6e', baked: DAY, outdoor: true, atmo: { top: 0, bottom: 74, sun: [380, 24] },
    // Markise und Lichterkette hängen immer am oberen Rand (y = -TOP)
    lamps() { const out = []; for (let x = 18; x < W; x += 40) out.push([x, Math.round(20 + 7 * Math.sin(Math.PI * mod(x, 120) / 120)) - TOP, 7, 5]); return out; },
    fxScene(c, t, shared, s) {
      const ph = mod(t, 14);
      if (sunny(s) && ph < 9) for (let k = 0; k < 2; k++) {
        const bx = -10 + ph * 58 + k * 9, by = 28 + k * 4 + Math.sin(ph * 2 + k) * 2;
        sprite(c, bx, by, [mod(t * 5 + k, 1) < .5 ? 'o...o' : '.o.o.', '..o..'], { o: '#4a4a66' });
      }
    },
    sky(c) { vgrad(c, 0, -TOP, W, 74 + TOP, '#7fc6ee', '#e2f4fb'); },
    room(c) {
      for (let x = 0; x < W; x++) {
        const far = Math.round(52 + Math.sin(x * .021) * 5 + Math.sin(x * .053 + 2) * 3);
        R(c, x, far, 1, 74 - far, '#b6d8bf');
        const near = Math.round(61 + Math.sin(x * .03 + 1) * 4 + Math.sin(x * .011) * 2);
        R(c, x, near, 1, 74 - near, '#97c69c');
      }
      for (let k = 0; k < 9; k++) {
        const hx = 18 + k * 52 + Math.floor(noise(k, 2) * 20), hy = 58 + Math.round(Math.sin(hx * .03 + 1) * 4);
        if (noise(k, 5) > .4) { R(c, hx, hy, 7, 5, '#f8f4ec'); R(c, hx - 1, hy - 2, 9, 2, '#d9665b'); P(c, hx + 3, hy + 2, '#8fb0c8'); }
        else { ell(c, hx + 3, hy, 3, 3, '#6faa6a'); R(c, hx + 3, hy + 3, 1, 3, '#7a5a42'); }
      }
      R(c, 0, 66, W, FLOOR - 66, '#5f9e5a');
      for (let i = 0; i < 80; i++) ell(c, noise(i, 1) * W, 67 + noise(i, 2) * 24, 2, 1, ['#6a9e64', '#5a8c55', '#75a76b'][i % 3]);
      for (let i = 0; i < 20; i++) P(c, noise(i, 8) * W, 66 + noise(i, 9) * 6, ['#c58e9d', '#c4ad6c', '#d9d2bc', '#b6776c'][i % 4]);
      for (let x = 0; x < W; x += 24) { const col = (x / 24) % 2 ? '#d8cfbd' : '#b7786a'; R(c, x, -TOP, 24, 10, col); ell(c, x + 12, 9 - TOP, 12, 3, col); }
      R(c, 0, -TOP, W, 2, '#c9524a');
      for (let x = 0; x < W; x++) { const y = Math.round(18 + 7 * Math.sin(Math.PI * mod(x, 120) / 120)); P(c, x, y - TOP, '#5a4a42'); }
      tiles(c, '#dc9b73', '#d38d66', '#c47f59');
    },
    fxSky(c, t) {
      clouds(c, t, 22 - TOP * .6, 44, 7 + 2 * Math.floor(TOP / 18), 21); // mehr Wolken im höheren Himmel
      const ph = mod(t, 14);
      if (ph < 9) for (let k = 0; k < 2; k++) {
        const bx = -10 + ph * 58 + k * 9, by = 28 + k * 4 + Math.sin(ph * 2 + k) * 2;
        sprite(c, bx, by, [mod(t * 5 + k, 1) < .5 ? 'o...o' : '.o.o.', '..o..'], { o: '#4a4a66' });
      }
    },
    fxRoom(c, t) {
      for (let x = 18; x < W; x += 40) {
        const y = Math.round(18 + 7 * Math.sin(Math.PI * mod(x, 120) / 120)) - TOP;
        const on = true;
        R(c, x - 1, y + 1, 3, 3, on ? '#ffd65a' : '#e8b852'); P(c, x, y + 1, on ? '#fff6c8' : '#f3d27a');
        if (on) R(c, x - 2, y, 5, 5, alpha('#ffe9a0', .25));
      }
    },
    chair(c, x, y) {
      const r = '#c98f4e', d = '#8f5e2c';
      ell(c, x, y - 23, 12, 7, d); ell(c, x, y - 23, 11, 6, r);
      for (let k = -9; k <= 9; k += 3) R(c, x + k, y - 28, 1, 11, '#b47b3f');
      R(c, x - 11, y - 9, 22, 3, d); R(c, x - 10, y - 9, 20, 2, r); R(c, x - 10, y - 6, 2, 6, d); R(c, x + 8, y - 6, 2, 6, d);
    },
    table(c, x, y, occ) {
      ell(c, x, y, 9, 1, alpha(INK, .2));
      R(c, x - 1, y - 9, 2, 9, '#5d5a66'); R(c, x - 5, y - 1, 10, 1, '#5d5a66');
      ell(c, x, y - 10, 15, 2, '#cfc6b8'); ell(c, x, y - 11, 14, 2, '#f5f1ea');
      if (!occ) return; // freie Tische bleiben leer
      R(c, x + 4, y - 13, 7, 1, '#e3ddd2'); R(c, x + 5, y - 17, 5, 4, '#ffffff'); R(c, x + 5, y - 17, 5, 1, '#8a5a3c');
      P(c, x + 10, y - 16, '#cfc6b8');
      sprite(c, x - 11, y - 15, ['.ccc.', 'cdcdc', '.ccc.'], { c: '#e8a85a', d: '#c07a32' });
    }
  };

  // Sternwarte (magic)
  const STARS = Array.from({ length: 14 }, (_, k) => [214 + Math.floor(noise(k, 1) * 52), 2 + Math.floor(noise(k, 2) * 60)]);
  ROOMS.magic = {
    accent: '#a9e6ff', baked: { time: 'abend', weather: 'sonne' }, atmo: { top: 0, bottom: 68, sun: [252, 16] },
    beams: [[212, 68, 56]], floor: [92, 152],
    lamps: () => [[132, 48, 14, 9], [354, 48, 14, 9]],
    fxScene(c, t, shared, s) {
      const ph = mod(t, 11);
      if (s.time === 'abend' && s.weather === 'sonne' && ph < .9) { const x = 266 - ph * 55, y = 6 + ph * 26; line(c, x, y, x + 6, y - 3, alpha('#ffffff', .5)); P(c, x, y, '#ffffff'); }
    },
    // Weitere Sterne im nach oben verlängerten Kuppelspalt
    starsUp: () => Array.from({ length: Math.round(TOP * 14 / 62) }, (_, k) => [214 + Math.floor(noise(k, 31) * 52), -TOP + 2 + Math.floor(noise(k, 32) * (TOP - 2))]),
    sky(c) {
      vgrad(c, 210, -TOP, 60, 68 + TOP, '#0f1430', '#28316a');
      for (const [x, y] of [...STARS, ...this.starsUp()]) P(c, x, y, '#6f7cc0');
      ell(c, 250, 16, 5, 5, '#f6edc8'); ell(c, 253, 14, 5, 5, mix('#0f1430', '#28316a', .2));
    },
    room(c) {
      // Kuppel: Ringe und Rippen laufen nach oben weiter, die Rippen treffen sich im Scheitel hinter dem Spalt.
      if (TOP) vgrad(c, 0, -TOP, W, TOP, mix('#232955', '#141a3c', TOP / 60), '#232955');
      vgrad(c, 0, 0, W, FLOOR, '#232955', '#39417a');
      for (let r = -Math.ceil(TOP / 20); r < 4; r++) for (let x = 0; x < W; x++) { const d = (x - 240) / 240; P(c, x, Math.round(12 + r * 20 + d * d * 14), '#2c346a'); }
      const apex = Math.max(-TOP, -47); // Scheitel der Rippen
      for (let k = -7; k <= 7; k++) if (k) {
        if (TOP) line(c, 240 + k * 14 * (1 + apex * 26 / 14 / 88), apex, 240 + k * 14, 0, '#2b3266');
        line(c, 240 + k * 14, 0, 240 + k * 40, FLOOR - 4, '#2b3266');
      }
      R(c, 204, -TOP, 72, 72 + TOP, '#4a5590'); R(c, 206, -TOP, 68, 70 + TOP, '#5b67a3');
      const chart = (x, y, w, h, seed) => {
        rbox(c, x, y, w, h, '#1c2350', '#c9a54a');
        const pts = Array.from({ length: 5 }, (_, k) => [x + 4 + Math.floor(noise(k, seed) * (w - 8)), y + 4 + Math.floor(noise(k, seed + 1) * (h - 8))]);
        for (let k = 1; k < pts.length; k++) line(c, pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], '#4d5a9a');
        for (const [px, py] of pts) { P(c, px, py, '#f2e7b0'); }
        for (let k = 0; k < 8; k++) P(c, x + 2 + noise(k, seed + 5) * (w - 4), y + 2 + noise(k, seed + 6) * (h - 4), '#8a94c8');
      };
      chart(318, 18, 44, 34, 3); chart(140, 16, 36, 28, 17);
      R(c, 16, 58, 64, 3, '#6b4a6f'); R(c, 16, 61, 64, 1, '#4a3150');
      ell(c, 40, 46, 8, 8, '#5aa0c8'); ell(c, 38, 44, 3, 2, '#7cc37a'); ell(c, 43, 49, 3, 2, '#7cc37a');
      line(c, 31, 46, 40, 56, '#c9a54a'); R(c, 34, 56, 12, 2, '#c9a54a');
      books(c, 54, 58, 24, 5);
      floorPlanks(c, '#3d3452', '#332b47');
      // Sternenteppich unter der vorderen Reihe
      ell(c, 240, 140 + FRONT, 160, 18, '#373252'); ell(c, 240, 140 + FRONT, 154, 15, '#484063');
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P(c, 240 + Math.round(Math.cos(a) * 128), 140 + FRONT + Math.round(Math.sin(a) * 13), '#b29a62'); }
    },
    holes(c) { c.clearRect(210, -TOP, 60, 68 + TOP); },
    frames(c) {
      R(c, 206, -TOP, 4, 70 + TOP, '#6c79b8'); R(c, 270, -TOP, 4, 70 + TOP, '#6c79b8'); R(c, 206, 68, 68, 3, '#6c79b8');
      R(c, 94, 70, 10, 22, '#5b4a62'); R(c, 88, 88, 22, 4, '#4a3c50'); R(c, 95, 70, 2, 22, '#6e5c76');
      ell(c, 99, 68, 5, 4, '#c9a54a');
      line(c, 96, 66, 196, 26, '#6e4f22', 7); line(c, 97, 65, 197, 25, '#d8a64a', 5); line(c, 97, 63, 196, 23, '#f5d07a');
      for (const f of [.25, .55, .85]) { const x = 96 + f * 100, y = 66 - f * 40; line(c, x, y - 3, x + 2, y + 3, '#8a6430', 2); }
      line(c, 88, 70, 94, 68, '#3a3045', 3);
      R(c, 194, 21, 8, 9, '#8a6430'); R(c, 195, 22, 6, 7, '#c9a54a');
      for (const x of [130, 352]) { R(c, x, 50, 4, 8, '#c9a54a'); ell(c, x + 2, 48, 3, 2, '#ffd98a'); }
    },
    fxSky(c, t) {
      const stars = [...STARS, ...this.starsUp()];
      for (let k = 0; k < stars.length; k++) if (noise(k, Math.floor(t * .6 + k * .3)) > .85) P(c, stars[k][0], stars[k][1], '#bec7dd');
      const ph = mod(t, 11);
      if (ph < .9) { const x = 266 - ph * 55, y = 6 + ph * 26; line(c, x, y, x + 6, y - 3, alpha('#ffffff', .5)); P(c, x, y, '#ffffff'); }
    },
    fxRoom(c, t) {
      for (const x of [130, 352]) ell(c, x + 2, 48, 9, 6, alpha('#ffd98a', .1 + .04 * Math.sin(t * 3 + x)));
    },
    front(c, t) {
      for (let k = 0; k < 4; k++) {
        // Funken steigen durch den ganzen Raum, vom Boden bis unter die Kuppel
        const ph = mod(t * .08 + noise(k, 3), 1), x = noise(k, 4) * W + Math.sin(t * .7 + k) * 6, y = H - 5 - ph * (H - 15 + TOP);
        P(c, x, y, alpha('#c9f0ff', Math.sin(ph * Math.PI) * .35));
      }
    },
    chair(c, x, y) {
      rbox(c, x - 11, y - 31, 22, 23, '#7b3f73', '#3e2342');
      R(c, x - 8, y - 29, 16, 1, '#9a5a90');
      for (const k of [-7, 0, 7]) P(c, x + k, y - 27, '#e7c35a');
    },
    table(c, x, y, occ, t, status) {
      woodTable(c, x, y, '#6e4f7a', '#8b6a96', '#563d61', '#3a2640', '#2e1f36');
      if (!occ) return; // freie Plätze bleiben leer
      R(c, x - 2, y - 12, 12, 2, '#e9dcb3'); P(c, x + 2, y - 12, '#4d5a9a'); P(c, x + 6, y - 12, '#4d5a9a');
      const glow = occ ? (status === 'work' ? .55 + .25 * Math.sin(t * 4) : .3) : 0;
      if (glow) ell(c, x - 10, y - 15, 6, 5, alpha('#a9e6ff', glow * .45));
      ell(c, x - 10, y - 15, 3, 3, '#3e3f78'); ell(c, x - 10, y - 15, 2, 2, occ ? '#9fe3ff' : '#6b74b8');
      P(c, x - 11, y - 16, '#ffffff'); R(c, x - 12, y - 12, 5, 1, '#c9a54a');
    }
  };

  // Panoramawagen (train) – neue Welt
  const PILLARS = [0, 96, 192, 288, 384, 480];
  const stripCache = {};
  function strip(kind) {
    if (stripCache[kind]) return stripCache[kind];
    const [cv, c] = layer(960, 58);
    if (kind === 'far') {
      for (let k = 0; k < 14; k++) {
        const px = k * 70 + Math.floor(noise(k, 1) * 30), hgt = 16 + Math.floor(noise(k, 2) * 18), wd = 26 + Math.floor(noise(k, 3) * 18);
        for (let dx = -wd; dx <= wd; dx++) {
          const x = mod(px + dx, 960), top = Math.round(46 - hgt * (1 - Math.abs(dx) / wd));
          R(c, x, top, 1, 58 - top, dx < 0 ? '#9fb3d0' : '#8ea3c4');
          const snow = Math.round(hgt * .32 * (1 - Math.abs(dx) / wd));
          if (snow > 0) R(c, x, top, 1, snow, dx < 0 ? '#f7fbff' : '#dfe8f4');
        }
      }
    } else {
      for (let x = 0; x < 960; x++) {
        const top = Math.round(40 + Math.sin(x * Math.PI * 2 / 960 * 5) * 5 + Math.sin(x * Math.PI * 2 / 960 * 13) * 2);
        R(c, x, top, 1, 58 - top, '#86bf7a'); R(c, x, top, 1, 1, '#a3d494');
      }
      for (let k = 0; k < 16; k++) {
        const x = k * 60 + Math.floor(noise(k, 7) * 30), top = Math.round(40 + Math.sin(x * Math.PI * 2 / 960 * 5) * 5 + Math.sin(x * Math.PI * 2 / 960 * 13) * 2);
        if (noise(k, 8) > .45) { R(c, x, top - 5, 8, 6, '#f8f4ec'); R(c, x - 1, top - 8, 10, 3, '#c9584f'); P(c, x + 3, top - 3, '#7d9fc0'); }
        else { ell(c, x + 3, top - 5, 3, 4, '#4f8f4a'); R(c, x + 3, top - 1, 1, 2, '#6b4a36'); }
      }
    }
    stripCache[kind] = cv;
    return cv;
  }
  const trainWindows = shared => {
    const rects = [];
    for (let i = 0; i < 5; i++) {
      const x = PILLARS[i] + 6, w = 84;
      if (shared && x < 240 && x + w > 240) { rects.push([x, 19, 226 - x, 52], [254, 19, x + w - 254, 52]); }
      else rects.push([x, 19, w, 52]);
    }
    return rects;
  };
  // Höherer Wagen: über den Fenstern Oberlichter wie im Panoramawagen (zeigen nur Himmel)
  const upperWindows = shared => TOP < 26 ? [] : trainWindows(shared).map(([x, , w]) => [x, 22 - TOP, w, TOP - 14]);
  ROOMS.train = {
    accent: '#ffe08a', baked: DAY, atmo: { top: 16, bottom: 74, sun: [150, 30] }, skyUp: true,
    fxScene(c, t, shared, s) { this.landscape(c, t); if (s.weather === 'schnee') R(c, 0, 50, W, 24, alpha('#f4f8fc', .55)); },
    sky(c) { if (TOP) vgrad(c, 0, 16 - TOP, W, TOP, '#69b2e6', '#82c3ec'); vgrad(c, 0, 16, W, 58, '#82c3ec', '#e9f6fd'); },
    room(c, shared) {
      // Decke mit Gepäckablage bleibt oben am Rand (y = -TOP), darunter wird die Wand höher.
      const ty = -TOP;
      vgrad(c, 0, ty, W, 16, '#f3ebdc', '#d9ccb2'); R(c, 0, ty + 3, W, 2, '#fffaf0');
      [[24, 18, '#a86d60'], [318, 20, '#8b9167']].forEach(([x, w, col]) => {
        rbox(c, x, ty + 5, w, 8, col, mix(col, INK, .5)); R(c, x + w / 2 - 2, ty + 3, 4, 2, mix(col, INK, .5)); R(c, x + 3, ty + 7, w - 6, 1, mix(col, '#ffffff', .35));
      });
      R(c, 0, ty + 13, W, 2, '#b6bdc9'); R(c, 0, ty + 15, W, 1, '#7f8797');
      R(c, 0, ty + 16, W, FLOOR - 16 + TOP, '#ece0c8');
      for (const r of [...trainWindows(shared), ...upperWindows(shared)]) { const [x, y, w, h] = r; rbox(c, x - 3, y - 3, w + 6, h + 6, '#6b4334', '#4e2f25'); }
      for (const x of PILLARS) { R(c, x - 5, ty + 16, 10, 60 + TOP, '#8a5a43'); R(c, x - 4, ty + 16, 2, 60 + TOP, '#a8735a'); }
      R(c, 0, 74, W, FLOOR - 74, '#8d5b42'); R(c, 0, 73, W, 2, '#d7a94e');
      for (let x = 8; x < W; x += 48) { R(c, x, 78, 40, 10, '#7f503a'); R(c, x + 1, 79, 38, 8, '#94614a'); }
      if (shared) {
        R(c, 228, 16 - TOP, 24, FLOOR - 16 + TOP, '#6e4231'); rbox(c, 231, 20, 18, 70, '#8a5a43', '#4e2f25');
        rbox(c, 234, 26, 12, 18, '#bfe2f3', '#4e2f25'); R(c, 245, 58, 2, 4, '#d7a94e');
      }
      R(c, 0, FLOOR, W, H - FLOOR, '#7e3344');
      for (let y = FLOOR + 10; y < H; y += 24) for (let x = ((y - FLOOR) / 24 % 2) * 18; x < W; x += 48) P(c, x, y, '#8a4050');
      R(c, 0, FLOOR, W, 2, '#5f2533');
      // Höherer Wagen: Läufer im Gang zwischen den Platzreihen
      if (FRONT >= 12) {
        const rh = Math.round(FRONT * .4), ry = Math.round((226 + FRONT) / 2 - rh / 2);
        R(c, 0, ry, W, rh, '#6e2b3b'); R(c, 0, ry + 1, W, 1, '#b58a48'); R(c, 0, ry + rh - 2, W, 1, '#b58a48');
        for (let x = 8; x < W; x += 16) R(c, x, ry + Math.floor(rh / 2) - 1, 2, 2, '#8a4050');
      }
    },
    holes(c, shared) {
      for (const [x, y, w, h] of [...trainWindows(shared), ...upperWindows(shared)]) { c.clearRect(x, y, w, h); }
    },
    frames(c, shared) {
      for (const [x, y, w, h] of trainWindows(shared)) {
        P(c, x, y, '#6b4334'); P(c, x + w - 1, y, '#6b4334'); P(c, x, y + h - 1, '#6b4334'); P(c, x + w - 1, y + h - 1, '#6b4334');
        line(c, x + 6, y + 4, x + 14, y + 12, alpha('#ffffff', .22)); line(c, x + 10, y + 4, x + 16, y + 10, alpha('#ffffff', .15));
        R(c, x - 3, y + h + 3, w + 6, 2, '#5b392d');
      }
      for (const [x, y, w, h] of upperWindows(shared)) {
        P(c, x, y, '#6b4334'); P(c, x + w - 1, y, '#6b4334'); P(c, x, y + h - 1, '#6b4334'); P(c, x + w - 1, y + h - 1, '#6b4334');
        line(c, x + w - 16, y + 3, x + w - 16 + Math.min(8, h - 6), y + 3 + Math.min(8, h - 6), alpha('#ffffff', .18));
      }
    },
    fxSky(c, t) { this.landscape(c, t); if (TOP >= 26) clouds(c, t, 30 - TOP, 2, 5, 17); }, // Wolken in den Oberlichtern
    landscape(c, t) {
      const far = strip('far'), mid = strip('mid');
      const o1 = mod(t * 5, 960), o2 = mod(t * 22, 960);
      c.drawImage(far, -o1, 16); c.drawImage(far, 960 - o1, 16);
      c.drawImage(mid, -o2, 16); c.drawImage(mid, 960 - o2, 16);
      R(c, 0, 66, W, 8, '#6aa85c'); R(c, 0, 66, W, 1, '#82bf70');
      for (let k = 0; k < 24; k++) { const x = mod(k * 24 - t * 95, W + 24) - 12; R(c, x, 60, 2, 8, '#8a6a52'); }
      R(c, 0, 62, W, 1, alpha('#6a5a4a', .7));
      const px = mod(170 - t * 95, 700) - 60;
      R(c, px, 18, 3, 52, '#6b5240'); R(c, px - 4, 22, 11, 2, '#6b5240');
    },
    chair(c, x, y) {
      rbox(c, x - 13, y - 33, 26, 26, '#3f7d85', '#1f4248'); R(c, x - 10, y - 31, 20, 1, '#5a9aa2');
      R(c, x - 1, y - 29, 2, 20, '#376e75');
      rbox(c, x - 8, y - 33, 16, 6, '#f6f2e9', '#b9b2a5');
    },
    table(c, x, y, occ) {
      shadow(c, x, y, 26);
      R(c, x - 1, y - 6, 2, 6, '#5a3a2c'); R(c, x - 5, y - 1, 10, 1, '#5a3a2c');
      R(c, x - 16, y - 11, 32, 8, '#b9b2a5'); R(c, x - 15, y - 11, 30, 1, '#ffffff'); R(c, x - 15, y - 10, 30, 6, '#f6f2ea');
      R(c, x - 10, y - 9, 1, 5, '#e3dccf'); R(c, x + 4, y - 9, 1, 5, '#e3dccf');
      for (let i = x - 15; i < x + 15; i += 4) P(c, i + 1, y - 4, '#e3dccf');
      if (!occ) return; // freie Tische bleiben leer
      R(c, x + 11, y - 15, 1, 4, '#c9a54a'); R(c, x + 9, y - 12, 5, 1, '#c9a54a');
      R(c, x + 8, y - 19, 8, 4, '#d0574f'); R(c, x + 9, y - 20, 6, 1, '#d0574f'); R(c, x + 8, y - 16, 8, 1, '#a8423c');
      if (occ) R(c, x + 6, y - 15, 12, 3, alpha('#ffe7a8', .35));
      R(c, x - 13, y - 12, 7, 1, '#e3ddd2'); R(c, x - 12, y - 15, 5, 3, '#ffffff'); P(c, x - 7, y - 14, '#cfc8bb'); R(c, x - 12, y - 15, 5, 1, '#b5733f');
    }
  };

  const THEMES = Object.keys(ROOMS);

  // ---------- Hintergrund-Zwischenspeicher ----------
  const backdropCache = new Map();
  function backdrop(theme, shared, H2) {
    const key = theme + ':' + H2 + (shared && theme === 'train' ? ':s' : '');
    if (backdropCache.has(key)) return backdropCache.get(key);
    const room = ROOMS[theme];
    // Ebenen decken die ganze Fläche (W × H2), gezeichnet wird in den alten Koordinaten um TOP tiefer.
    const [skyCv, sky] = layer(W, H2); sky.translate(0, TOP); room.sky?.(sky, shared);
    const [roomCv, rc] = layer(W, H2); rc.translate(0, TOP); room.room(rc, shared); room.holes?.(rc, shared); room.frames?.(rc, shared);
    const result = { sky: skyCv, room: roomCv };
    backdropCache.set(key, result);
    if (backdropCache.size > 30) backdropCache.delete(backdropCache.keys().next().value);
    return result;
  }
  // Hintere Reihe (y = 110) bleibt, vordere Reihe (y = 148) rückt um FRONT nach vorne.
  const atRows = list => list.map(([x, y]) => [x, y >= 148 ? y + FRONT : y]);
  function seatLayout(positions, agents) {
    const layout = positions.map(([x, y], index) => ({ x, y, index, agent: null }));
    const rest = [];
    for (const a of agents) { const s = layout[a.seat]; if (s && !s.agent) s.agent = a; else rest.push(a); }
    for (const s of layout) if (!s.agent) s.agent = rest.shift() || null;
    return layout;
  }

  function draw(canvas, theme, agents, time = 0, selectedId, shared = false) {
    if (!ROOMS[theme]) theme = 'office';
    const room = ROOMS[theme];
    const H2 = useLayout();
    resize(canvas, W, H2);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H2);
    c.save(); c.translate(0, TOP); // ab hier alte Koordinaten, das Bild sitzt um TOP tiefer
    const bg = backdrop(theme, shared, H2);
    const atmo = window.PixelAtmo, baked = room.baked || DAY;
    const sky = atmo ? atmo.resolve(baked) : baked;
    const active = Boolean(atmo) && !atmo.same(sky, baked);
    // Ein Himmel, der am oberen Rand beginnt (Terrasse, Kuppelspalt) oder in neue Oberlichter reicht (skyUp),
    // geht bis zum neuen oberen Rand weiter.
    const cfg = room.atmo.top > 0 && !room.skyUp ? room.atmo : { ...room.atmo, top: room.atmo.top - TOP };
    if (active) {
      atmo.paintSky(c, null, sky, time, cfg);
      room.fxScene?.(c, time, shared, sky);
      atmo.precip(c, null, sky, time, [0, cfg.top, W, cfg.bottom - cfg.top]);
    } else {
      c.drawImage(bg.sky, 0, -TOP);
      room.fxSky?.(c, time, shared);
    }
    c.drawImage(bg.room, 0, -TOP);
    room.fxRoom?.(c, time, shared, sky);
    if (window.PixelMood) { c.save(); c.translate(0, -TOP); PixelMood.scenery(c, W, H2); c.restore(); }
    const layout = shared
      ? [...seatLayout(atRows(SHARED.gpt), agents.filter(a => a.provider === 'gpt')), ...seatLayout(atRows(SHARED.claude), agents.filter(a => a.provider === 'claude'))]
      : seatLayout(atRows(SEATS), agents);
    layout.sort((a, b) => a.y - b.y || a.x - b.x);
    const out = [], marks = [];
    for (const { x, y, agent } of layout) {
      const occ = Boolean(agent) && agent.status !== 'open';
      room.chair?.(c, x, y, occ, time);
      let p = null;
      if (occ) {
        const seed = noise(mod(agent.index, 97) + x, 3) * 10;
        const age = ageOf(agent.ageStage);
        p = dimFigure(c, agent, x, y, c => theme === 'cats'
          ? cat(c, x, y - 4, coatOf(agent.index), agent.status, time, age, seed)
          : kiesel(c, x, y - 8, lookOf(agent.index), agent.status, time, age, seed));
        marks.push([p, agent, seed]);
        out.push({ id: agent.id, x: p.x / W, y: (p.y + TOP) / H2 });
      }
      room.table?.(c, x, y, occ, time, agent?.status);
      if (occ && agent.status === 'work') sparkles(c, x, y - (theme === 'cats' ? 22 : 14), time, room.accent, p ? marks[marks.length - 1][2] : 0);
    }
    room.front?.(c, time, shared, sky);
    if (active) {
      if (room.outdoor) atmo.precip(c, null, sky, time, [0, -TOP, W, H + TOP], .35);
      atmo.grade(c, sky, baked);
      if (room.beams) atmo.windowLight(c, room.beams, sky, [room.floor[0], room.floor[1] + FRONT], time, room.atmo.sun[0]);
      const lights = layout.filter(s => s.agent && s.agent.status !== 'open').map(s => [s.x, s.y - (theme === 'cats' ? 10 : 14), 24, 13]);
      atmo.glows(c, [...lights, ...(room.lamps?.() || [])], sky, baked);
      atmo.flash(c, sky, time);
    }
    for (const [p, agent, seed] of marks) {
      const cats = theme === 'cats';
      const crown = p.crown ?? p.top;
      if (agent.status === 'input') bubble(c, p.x + 6, crown - 12);
      else if (selectedId === agent.id) marker(c, p.x, crown - 8);
      if (agent.status === 'rest' && !agent.helpers?.length) zzz(c, p.x + 9, p.top - 2, time, seed);
      if (agent.helpers?.length) {
        if (cats) helperPebbles(c, p.x - 5, p.top - 13, agent.helpers, time, -9);
        else helperPebbles(c, p.x - 20, p.top + 1, agent.helpers, time, -9);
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
    const age = ageOf(ageStage);
    if (theme === 'cats') {
      const coat = coatOf(index);
      R(c, 0, 0, 26, 26, mix(coat.base, '#ffffff', .6)); R(c, 0, 21, 26, 5, mix(coat.base, '#ffffff', .4));
      c.drawImage(catSprite(coat, age), 4 - 5, 11 - 10);
      R(c, 9, 17, 2, 1, INK); R(c, 16, 17, 2, 1, INK);
      R(c, 12, 19, 2, 1, '#f08aa0');
      return;
    }
    const look = lookOf(index), p = palette(COLORS[look.color], 0);
    R(c, 0, 0, 26, 26, mix(p.base, '#ffffff', .62)); R(c, 0, 21, 26, 5, mix(p.base, '#ffffff', .42));
    const top = [12, 13, 15, 13][age];
    c.drawImage(bodySprite(look), 4 - 5, top - 10);
    plant(c, 12, top, look, age, 0, false, 2);
    face(c, 4, top, look, 'idle', 1, 0, age, p);
  }

  function thumbnail(canvas, theme) {
    const [sample] = layer();
    draw(sample, theme, [
      { id: 'a', index: 2, status: 'work', seat: 0, provider: 'gpt' }, { id: 'b', index: 9, status: 'rest', seat: 1, provider: 'gpt' },
      { id: 'c', index: 17, status: 'work', seat: 2, provider: 'gpt' }, { id: 'd', index: 24, status: 'input', seat: 3, provider: 'gpt' }
    ], 2.3, null, false);
    const th = Math.round(sample.height / 2); // Welten können höher sein (stretch.js)
    resize(canvas, 240, th);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 240, th);
    c.drawImage(sample, 0, 0, W, sample.height, 0, 0, 240, th);
  }

  window.KieselArt = { draw, avatar, thumbnail, appearances, catAppearances, themes: THEMES };
})();
