/* Tageszeit und Wetter für beide Pixelwarte-Designs (Klassisch und Kiesel).
   Liefert Himmel, Gestirne, Wolken, Niederschlag, Blitze, Fenster-Silhouetten und die
   Lichtstimmung für den ganzen Raum. Ohne Auswahl (null) bleibt jede Welt so, wie sie
   gezeichnet ist. */
(() => {
  'use strict';
  const W = 480, H = 165;
  const FULL = 2000; // ganze Fläche, auch bei höheren, nach unten verschobenen Welten (stretch.js)
  const TIMES = { tag: 'Tag', daemmerung: 'Dämmerung', abend: 'Abend' };
  const WEATHERS = { sonne: 'Sonne', regen: 'Regen', schnee: 'Schnee', unwetter: 'Unwetter' };
  const settings = { time: null, weather: null };

  const mod = (n, m) => ((Number(n) || 0) % m + m) % m;
  const noise = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  function R(c, x, y, w, h, col) { if (w > 0 && h > 0) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); } }
  const P = (c, x, y, col) => R(c, x, y, 1, 1, col);
  const rgb = col => { const n = parseInt(col.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const alpha = (col, a) => col.slice(0, 7) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
  function ell(c, cx, cy, rx, ry, col) {
    c.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + .5) * (ry + .5)))));
      c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
    }
  }
  function line(c, x0, y0, x1, y1, col) {
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    c.fillStyle = col;
    for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  }
  function clip(c, rects) {
    if (!rects) return;
    c.beginPath();
    for (const [x, y, w, h] of rects) c.rect(x, y, w, h);
    c.clip();
  }

  function set(time, weather) {
    settings.time = Object.hasOwn(TIMES, time) ? time : null;
    settings.weather = Object.hasOwn(WEATHERS, weather) ? weather : null;
  }
  const resolve = baked => ({ time: settings.time || baked.time, weather: settings.weather || baked.weather });
  const same = (a, b) => a.time === b.time && a.weather === b.weather;

  // ---------- Himmel ----------
  const SKY = {
    tag: { sonne: ['#6fb8ec', '#d3effb'], regen: ['#8994a3', '#c0c8d1'], schnee: ['#b4bfcc', '#e6ebf1'], unwetter: ['#4a5361', '#7a8491'] },
    daemmerung: { sonne: ['#4f548f', '#f5a878'], regen: ['#58596f', '#a8898c'], schnee: ['#7b82a3', '#dcc3c4'], unwetter: ['#33344a', '#665664'] },
    abend: { sonne: ['#11163a', '#343b74'], regen: ['#191d2c', '#363d4f'], schnee: ['#262c44', '#525c78'], unwetter: ['#0e1018', '#272b38'] }
  };
  const CLOUD = {
    tag: { sonne: ['#ffffff', '#dcebf5'], regen: ['#a3acb7', '#868f9b'], schnee: ['#e6ebf1', '#c6cfd9'], unwetter: ['#5d6573', '#454c58'] },
    daemmerung: { sonne: ['#ffd0b8', '#e29ea2'], regen: ['#8f8496', '#706a80'], schnee: ['#ddcad2', '#b8a9ba'], unwetter: ['#4d4659', '#3a3546'] },
    abend: { sonne: ['#3d4673', '#2d3459'], regen: ['#2f3446', '#262a38'], schnee: ['#4a5270', '#3b4260'], unwetter: ['#1d202b', '#15171f'] }
  };
  const COVER = { sonne: 3, regen: 7, schnee: 6, unwetter: 9 };
  function cloud(c, x, y, s, col, shade) {
    ell(c, x + 2 * s, y + s, 8 * s, 2 * s, shade);
    ell(c, x - 3 * s, y, 3 * s, 2 * s, col);
    ell(c, x + 2 * s, y - s, 4 * s, 3 * s, col);
    ell(c, x + 7 * s, y, 3 * s, 2 * s, col);
    R(c, x - 5 * s, y + s, 15 * s, s, col);
  }
  const strike = t => { const ph = mod(t, 7.3); return ph < .07 ? 1 : ph > .13 && ph < .2 ? .6 : 0; };
  // Ein durchgehender Himmel, der durch alle Fenster (rects) zu sehen ist.
  function paintSky(c, rects, s, t, cfg) {
    const top = cfg.top, bottom = cfg.bottom, h = Math.max(1, bottom - top);
    const [hi, lo] = SKY[s.time][s.weather];
    c.save(); clip(c, rects);
    for (let j = 0; j <= h; j++) R(c, 0, top + j, W, 1, mix(hi, lo, j / h));
    if (s.time !== 'tag' && s.weather !== 'unwetter') {
      const n = s.time === 'abend' ? (s.weather === 'sonne' ? 28 : 9) : (s.weather === 'sonne' ? 6 : 0);
      for (let k = 0; k < n; k++) {
        const x = noise(k, 11) * W, y = top + noise(k, 12) * h * .7;
        const on = noise(k, Math.floor(t * 1.5 + k * .37)) > .25;
        P(c, x, y, alpha(on ? '#fff7dc' : '#aab3da', s.time === 'abend' ? .9 : .5));
      }
    }
    if (s.weather === 'sonne') {
      const [sx, sy] = cfg.sun;
      if (s.time === 'tag') {
        ell(c, sx, sy, 10, 10, alpha('#fff3c0', .2)); ell(c, sx, sy, 6, 6, alpha('#fff3c0', .4));
        ell(c, sx, sy, 4, 4, '#fff6d2'); ell(c, sx, sy, 2, 2, '#ffffff');
      } else if (s.time === 'daemmerung') {
        const dy = bottom - 6;
        R(c, 0, bottom - 5, W, 5, alpha('#ffb27a', .35));
        ell(c, sx, dy, 16, 6, alpha('#ffb27a', .35)); ell(c, sx, dy, 6, 6, '#ffc98a'); ell(c, sx, dy, 4, 4, '#ffe2a8');
      } else {
        ell(c, sx, sy, 9, 9, alpha('#f6edc8', .07));
        ell(c, sx, sy, 5, 5, '#f6edc8');
        ell(c, sx + 2, sy - 2, 4, 4, mix(hi, lo, (sy - 2 - top) / h));
      }
    }
    const [cc, cs] = CLOUD[s.time][s.weather];
    const overcast = s.weather !== 'sonne';
    if (overcast) R(c, 0, top, W, Math.round(h * .2), alpha(cs, .6));
    for (let k = 0; k < COVER[s.weather]; k++) {
      const span = W + 140, sp = (s.weather === 'unwetter' ? 5 : 2) + (k % 3) * .8;
      const x = mod(noise(k, 4) * span + t * sp, span) - 70;
      const y = top + 2 + noise(k, 5) * h * (overcast ? .36 : .45);
      cloud(c, x, y, k % 3 === 0 ? 2 : 1, cc, cs);
    }
    if (s.weather === 'unwetter' && strike(t)) {
      const k = Math.floor(t / 7.3);
      let x = 40 + noise(k, 3) * 400, y = top;
      for (let i = 0; i < 6; i++) {
        const nx = x + (noise(k, i + 5) - .5) * 14, ny = y + (h * .8) / 6;
        line(c, x, y, nx, ny, '#f6f4ff'); line(c, x + 1, y, nx + 1, ny, alpha('#c9ccff', .6));
        x = nx; y = ny;
      }
    }
    c.restore();
  }

  // ---------- Silhouetten vor dem Fenster (klassisches Design) ----------
  const BUILD = { tag: ['#a4b0c2', '#8e9bb0'], daemmerung: ['#6b6584', '#5a5473'], abend: ['#3f3c57', '#33314a'] };
  function scenery(c, rects, kind, s, t, area) {
    const [x0, y0, w, h] = area, bottom = y0 + h;
    let [b1, b2] = BUILD[s.time];
    if (s.weather === 'regen' || s.weather === 'unwetter') { b1 = mix(b1, '#5a5f6b', .3); b2 = mix(b2, '#5a5f6b', .3); }
    const lit = s.time !== 'tag';
    c.save(); clip(c, rects);
    if (kind === 'city' || kind === 'street' || kind === 'towers') {
      const base = kind === 'street' ? bottom - 11 : bottom;
      for (let i = 0, x = x0; x < x0 + w; i++) {
        const bw = 8 + Math.floor(noise(i, 3) * 8), bh = 7 + Math.floor(noise(i, 4) * Math.min(24, h * .5));
        const col = i % 2 ? b1 : b2;
        R(c, x, base - bh, bw - 1, bh, col);
        if (kind === 'towers' && i % 3 === 0) { for (let k = 0; k < 5; k++) R(c, x + k, base - bh - 5 + k, bw - 1 - k * 2, 1, col); }
        else if (noise(i, 7) > .6) R(c, x + 2, base - bh - 3, 2, 3, col);
        if (s.weather === 'schnee') R(c, x, base - bh, bw - 1, 1, mix('#ffffff', col, .2));
        for (let wy = base - bh + 3; wy < base - 2; wy += 4) for (let wx = x + 2; wx < x + bw - 3; wx += 3) {
          if (lit && noise(wx, wy) > .6) P(c, wx, wy, s.time === 'abend' ? '#ffd98a' : '#f3c98f');
          else if (!lit && noise(wx, wy) > .75) P(c, wx, wy, mix(col, '#ffffff', .35));
        }
        x += bw;
      }
      if (kind === 'street') {
        const wet = s.weather === 'regen' || s.weather === 'unwetter';
        R(c, x0, base, w, bottom - base, s.time === 'tag' ? '#7d828e' : s.time === 'daemmerung' ? '#5a5668' : '#2f3240');
        R(c, x0, base, w, 1, s.time === 'tag' ? '#a3a7b2' : '#4b4e5c');
        if (s.weather === 'schnee') R(c, x0, base + 1, w, 2, '#e9eef4');
        for (let i = 0; i < 10; i++) {
          const x = x0 + noise(i, 39) * w, y = base + 3 + noise(i, 45) * (bottom - base - 4);
          if (wet || lit) R(c, x, y, 2 + noise(i, 40) * 8, 1, alpha(lit ? '#ffd38f' : '#dfe6ee', wet ? .55 : .25));
        }
      }
    } else if (kind === 'castle') {
      castle(c, s, t, bottom);
    } else if (kind === 'hills') {
      const snow = s.weather === 'schnee';
      const far = snow ? '#dde5ee' : { tag: '#9cc48c', daemmerung: '#7e7f93', abend: '#2e3850' }[s.time];
      const near = snow ? '#f4f7fb' : { tag: '#80b273', daemmerung: '#6a6c80', abend: '#252e44' }[s.time];
      for (let x = x0; x < x0 + w; x++) {
        const f = Math.round(bottom - 15 + Math.sin(x * .045) * 4 + Math.sin(x * .013) * 3);
        R(c, x, f, 1, bottom - f, far);
        const n = Math.round(bottom - 7 + Math.sin(x * .06 + 1) * 3);
        R(c, x, n, 1, bottom - n, near);
      }
      const pine = s.time === 'abend' ? '#1d2735' : s.time === 'daemmerung' ? '#45485c' : '#3d5a4c';
      for (let k = 0; k < 14; k++) {
        const px = x0 + noise(k, 61) * w, py = bottom - 4 - noise(k, 62) * 6, ph = 9 + Math.floor(noise(k, 63) * 8);
        for (let j = 0; j < ph; j++) { const half = Math.floor(j / 2.4); R(c, px - half, py - ph + j, half * 2 + 1, 1, pine); }
        if (snow) { R(c, px, py - ph, 1, 2, '#ffffff'); R(c, px - 1, py - ph + 4, 3, 1, '#ffffff'); }
      }
    }
    c.restore();
  }

  // Märchenschloss auf einem Hügel in der Ferne (Magierwerkstatt).
  function castle(c, s, t, B) {
    const cx = 240;
    const tone = { tag: ['#b7bdd6', '#9aa0bd', '#7c68b0', '#8fb38a'], daemmerung: ['#7d7398', '#655c82', '#5a4682', '#5f6a7a'], abend: ['#4d4774', '#3b365e', '#3b2f63', '#262f44'] }[s.time];
    let [wall, shade, roof, hill] = tone;
    if (s.weather === 'regen' || s.weather === 'unwetter') { wall = mix(wall, '#6a6f7c', .3); shade = mix(shade, '#5a5f6b', .3); roof = mix(roof, '#5a5f6b', .3); }
    const snow = s.weather === 'schnee';
    for (let x = cx - 80; x <= cx + 80; x++) {
      const top = Math.round(B - 9 - 7 * Math.cos((x - cx) / 52) + Math.sin(x * .2) * .6);
      R(c, x, top, 1, B - top + 1, snow ? '#e8eef5' : hill);
    }
    const tower = (x, w, h, roofH, flag) => {
      R(c, x, B - h, w, h, wall); R(c, x + w - 1, B - h, 1, h, shade);
      for (let j = 0; j < roofH; j++) { const half = Math.floor((w + 2) / 2 * (1 - j / roofH)); R(c, x + Math.floor(w / 2) - half, B - h - 1 - j, half * 2 + (w % 2), 1, snow && j < 2 ? '#ffffff' : roof); }
      if (flag) { const tip = B - h - roofH - 1; R(c, x + Math.floor(w / 2), tip - 3, 1, 3, shade); const wave = mod(t * 3 + x, 2) < 1; R(c, x + Math.floor(w / 2) + 1, tip - 3, wave ? 3 : 2, 1, flag); R(c, x + Math.floor(w / 2) + 1, tip - 2, 2, 1, flag); }
      const lit = s.time !== 'tag';
      for (let y = B - h + 3; y < B - 4; y += 5) R(c, x + Math.floor(w / 2), y, 1, 2, lit ? (noise(x, y) > .5 ? '#ffd98a' : '#c9a8ff') : shade);
    };
    R(c, cx - 14, B - 19, 28, 13, wall); R(c, cx + 13, B - 19, 1, 13, shade);
    for (let x = cx - 14; x < cx + 14; x += 3) R(c, x, B - 21, 2, 2, wall);
    R(c, cx - 2, B - 11, 4, 5, s.time === 'tag' ? shade : '#ffcf7a');
    tower(cx - 21, 5, 18, 6, '#e8586a'); tower(cx + 16, 5, 18, 6, '#5aa0d6');
    tower(cx - 12, 6, 26, 8, null); tower(cx + 6, 6, 26, 8, null);
    tower(cx - 3, 6, 36, 11, '#f2c94c');
    R(c, cx - 30, B - 7, 60, 2, alpha(s.time === 'abend' ? '#3a3560' : '#ffffff', s.time === 'tag' ? .35 : .25));
    if (s.time !== 'tag') {
      ell(c, cx, B - 24, 26, 18, alpha('#b48cff', s.time === 'abend' ? .16 : .08)); ell(c, cx, B - 30, 12, 10, alpha('#d9c2ff', s.time === 'abend' ? .1 : .05));
      for (let k = 0; k < 3; k++) {
        const ph = mod(t * .25 + noise(k, 9), 1);
        P(c, cx - 24 + noise(k, 10) * 48, B - 12 - ph * 34, alpha(k % 2 ? '#e7d4ff' : '#fff2b8', Math.sin(ph * Math.PI)));
      }
    }
  }

  // ---------- Niederschlag ----------
  function precip(c, rects, s, t, area, strength = 1) {
    if (s.weather === 'sonne') return;
    const [x0, y0, w, h] = area;
    c.save(); clip(c, rects);
    if (s.weather === 'schnee') {
      const n = Math.round(42 * strength * (w * h) / (W * 60));
      for (let k = 0; k < n; k++) {
        const x = x0 + mod(noise(k, 31) * w + Math.sin(t * .6 + k) * 3 + t * 2, w);
        const y = y0 + mod(noise(k, 32) * h + t * (5 + noise(k, 33) * 7), h);
        R(c, x, y, k % 6 ? 1 : 2, 1, alpha('#ffffff', .9));
      }
    } else {
      const heavy = s.weather === 'unwetter';
      const n = Math.round((heavy ? 80 : 42) * strength * (w * h) / (W * 60));
      const slant = heavy ? .45 : .2, len = heavy ? 6 : 4;
      const col = s.time === 'abend' ? '#9fb0d0' : '#e2ebf5';
      for (let k = 0; k < n; k++) {
        const fall = mod(noise(k, 51) * h + t * (heavy ? 95 : 70) * (.8 + noise(k, 52) * .4), h);
        const x = x0 + mod(noise(k, 53) * w - fall * slant, w), y = y0 + fall;
        line(c, x, y, x - len * slant, y + len, alpha(col, heavy ? .7 : .55));
      }
    }
    c.restore();
  }

  // ---------- Lichtstimmung ----------
  // Je nachdem, ob eine Welt bei Tag oder am Abend gezeichnet ist, wird abgedunkelt oder aufgehellt.
  const GRADE = {
    tag: {
      tag: { sonne: [], regen: [['multiply', '#b9c3cf', .45], ['saturation', '#808080', .2]], schnee: [['multiply', '#e3e9f1', .3], ['screen', '#ffffff', .06]], unwetter: [['multiply', '#7e8796', .6], ['saturation', '#808080', .3]] },
      daemmerung: { sonne: [['multiply', '#f2a982', .42], ['multiply', '#a796c4', .18]], regen: [['multiply', '#b08f9a', .55], ['saturation', '#808080', .2]], schnee: [['multiply', '#cdb3c4', .45]], unwetter: [['multiply', '#6c5e74', .65]] },
      abend: { sonne: [['multiply', '#4a5490', .62]], regen: [['multiply', '#3e4866', .68]], schnee: [['multiply', '#5a6488', .58]], unwetter: [['multiply', '#2c3248', .72]] }
    },
    abend: {
      tag: { sonne: [], regen: [['saturation', '#808080', .18]], schnee: [], unwetter: [['multiply', '#8a90a0', .22], ['saturation', '#808080', .25]] },
      daemmerung: { sonne: [['soft-light', '#ff9a6a', .14]], regen: [['multiply', '#a7a1b6', .15]], schnee: [], unwetter: [['multiply', '#6a6278', .3]] },
      abend: { sonne: [], regen: [['multiply', '#8a94b0', .25]], schnee: [['screen', '#9aa8c8', .08]], unwetter: [['multiply', '#5a6078', .35]] }
    }
  };
  function grade(c, s, baked) {
    if (same(s, baked)) return;
    const ops = GRADE[baked.time === 'tag' ? 'tag' : 'abend'][s.time][s.weather];
    c.save();
    for (const [mode, col, a] of ops) { c.globalCompositeOperation = mode; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, -FULL, W, FULL * 2); }
    c.restore();
  }
  const lampLevel = s => s.time === 'abend' ? 1 : s.time === 'daemmerung' ? .6 : s.weather === 'unwetter' ? .45 : s.weather === 'regen' ? .3 : 0;
  function glows(c, lights, s, baked) {
    if (same(s, baked)) return;
    const k = lampLevel(s);
    if (!k || !lights?.length) return;
    c.save(); c.globalCompositeOperation = 'screen';
    for (const [x, y, rx, ry] of lights) {
      ell(c, x, y, rx, ry, alpha('#ffb860', .1 * k));
      ell(c, x, y, Math.round(rx * .6), Math.round(ry * .6), alpha('#ffd08a', .13 * k));
      ell(c, x, y, Math.round(rx * .3), Math.round(ry * .3), alpha('#ffe6b8', .15 * k));
    }
    c.restore();
  }
  // Licht, das durch die Fenster in einen dunkel gezeichneten Raum fällt:
  // ein heller Schacht von jedem Fenster schräg nach unten und ein Fleck auf dem Boden.
  // beams: [x, Fensterunterkante, Breite]; floor: [Bodenoberkante, Ende des Lichtflecks]
  function windowLight(c, beams, s, floor, t = 0, sunX = null) {
    const k = ({ tag: 1, daemmerung: .8, abend: 0 }[s.time]) * ({ sonne: 1, schnee: .85, regen: .5, unwetter: .2 }[s.weather]);
    if (!k || !beams?.length) return;
    const warm = s.time === 'daemmerung';
    const col = warm ? '#ffb27a' : s.weather === 'sonne' ? '#fff0c4' : '#dde7f4';
    const slant = warm ? 1.05 : .55;
    const [floorTop, floorEnd] = floor;
    c.save(); c.globalCompositeOperation = 'screen';
    R(c, 0, -FULL, W, FULL * 2, alpha(col, .025 * k));
    const shimmer = 1 + Math.sin(t * .6) * .06;
    for (const [x, y0, w] of beams) {
      // Licht fällt von der Sonne weg: Sonne rechts vom Fenster, Schacht nach links unten.
      const dir = sunX == null ? 1 : sunX > x + w / 2 ? -1 : 1;
      for (let y = y0; y < floorEnd; y++) {
        const d = (y - y0) / Math.max(1, floorEnd - y0), shift = (y - y0) * slant * dir;
        const onFloor = y >= floorTop;
        const a = (onFloor ? .14 - (y - floorTop) * .003 : .11 - d * .06) * k * shimmer;
        if (a <= 0) continue;
        const inset = Math.round(w * .06);
        R(c, x + inset + shift, y, w - inset * 2, 1, alpha(col, a));
        R(c, x + inset + shift + 2, y, w - inset * 2 - 4, 1, alpha('#ffffff', a * .35));
      }
    }
    c.restore();
  }
  function flash(c, s, t) {
    if (s.weather !== 'unwetter') return;
    const f = strike(t);
    if (!f) return;
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .32 * f; c.fillStyle = '#eef0ff'; c.fillRect(0, -FULL, W, FULL * 2); c.restore();
  }

  window.PixelAtmo = { TIMES, WEATHERS, settings, set, resolve, same, paintSky, scenery, precip, grade, glows, windowLight, flash };
})();
