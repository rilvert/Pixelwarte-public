/* Höhere Welten (2026-11-19): Alle Welten sind für 480×165 gezeichnet und wirkten auf normalen
   Bildschirmen zu länglich. Die Szene ist jetzt höher (normal 480×240, im Vollbild passend zum
   Bildschirm, 165–300). Jedes Design zeichnet seine Welten dafür logisch weiter: alles in den alten
   Koordinaten, um `top` nach unten verschoben; darüber geht Wand/Decke/Himmel weiter, unten der
   Boden bis `h`, die vordere Platzreihe rückt um `front` nach vorne. Bei 165 bleibt alles wie früher. */
(() => {
  'use strict';
  const W = 480, BASE = 165, MIN = 165, MAX = 300;
  const DEFAULT = 240; // 2:1 im normalen Fenster; im Vollbild passt app.js die Höhe an
  let height = DEFAULT;
  function set(h) {
    const v = Math.max(MIN, Math.min(MAX, Math.round(h || DEFAULT)));
    const changed = v !== height;
    height = v;
    return changed;
  }
  const get = () => height;

  // Logisch weitergezeichnete Welten: Jede Welt bleibt in ihren 480×165-Koordinaten gezeichnet,
  // aber um `top` nach unten verschoben. Darüber wird die Wand bzw. der Himmel weitergezeichnet
  // (Wandfüllungen beginnen bei y = -top, Decke und Aufhängungen wandern mit nach oben).
  // Unten wird der Boden bis y = h weitergezeichnet (Perspektive läuft weiter).
  // Die hintere Platzreihe bleibt, die vordere rückt um `front` nach vorne.
  // Bei 165 ist top = front = 0 und alles exakt wie früher.
  function layout(H2 = height) {
    H2 = Math.max(MIN, Math.min(MAX, Math.round(H2)));
    const extra = H2 - BASE;
    const top = Math.round(extra * .4);
    const floorExtra = extra - top;
    // Vordere Reihe rückt um 70 % des neuen Bodens vor, damit vorne kein leerer Streifen bleibt (Prüfung 2026-11-19).
    return { H2, top, h: BASE + floorExtra, floorExtra, front: Math.round(floorExtra * .7) };
  }

  window.PixelStretch = { W, BASE, MIN, MAX, DEFAULT, set, get, layout };
})();
