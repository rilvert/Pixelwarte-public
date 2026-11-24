/* Gedämpfte Grundstimmung für alle Welten, vor Figuren und Statuszeichen.
   Zwei Canvas-Füllungen halten auch die animierten Szenen leichtgewichtig. */
(() => {
  'use strict';
  function scenery(c, width = 480, height = 165) {
    c.save();
    c.globalCompositeOperation = 'saturation';
    c.globalAlpha = .24;
    c.fillStyle = '#808080';
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = .38;
    c.fillStyle = '#7a8599';
    c.fillRect(0, 0, width, height);
    c.restore();
  }
  window.PixelMood = { scenery };
})();
