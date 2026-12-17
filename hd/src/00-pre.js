/* Dino Volante HD — preparazione (gira subito dopo three.min.js, prima del gioco).
   Sceglie la qualità grafica e chiede al sistema la scheda video più potente. */
(function () {
  var KEY = 'dv-hd-q', touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  var q = null, manual = false;
  try { q = localStorage.getItem(KEY); manual = !!q; } catch (e) {}
  try { var u = new URLSearchParams(location.search).get('q'); if (u) { q = u; manual = true; } } catch (e) {}
  if (['ultra', 'alta', 'media'].indexOf(q) < 0) { q = touch ? 'alta' : 'ultra'; manual = false; }
  window.DVHD = { q: q, manual: manual, touch: touch, KEY: KEY };
  var R = THREE.WebGLRenderer;
  THREE.WebGLRenderer = function (p) {
    p = Object.assign({ powerPreference: 'high-performance' }, p || {});
    return new R(p);
  };
  THREE.WebGLRenderer.prototype = R.prototype;
})();
