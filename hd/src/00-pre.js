/* Dino Volante HD — preparazione (gira subito dopo three.min.js, prima del gioco).
   Sceglie la qualità grafica e chiede al sistema la scheda video più potente. */
(function () {
  var KEY = 'dv-hd-q', touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  var q = null, manual = false;
  try { q = localStorage.getItem(KEY); manual = !!q; } catch (e) {}
  try { var u = new URLSearchParams(location.search).get('q'); if (u) { q = u; manual = true; } } catch (e) {}
  // scheda video: se il sistema ci dà quella integrata (Intel) o un software renderer, si parte più leggeri
  var gpu = '';
  try {
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { powerPreference: 'high-performance' }) || cv.getContext('webgl', { powerPreference: 'high-performance' });
    if (gl) { var ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); var lc = gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); }
  } catch (e) {}
  var weak = /swiftshader|llvmpipe|basic render|software/i.test(gpu) || (/intel/i.test(gpu) && !/arc/i.test(gpu)) || (/radeon\(tm\) (r[0-9]|vega [0-9]) graphics|radeon\(tm\) graphics/i.test(gpu));
  var mid = /gtx (9|10)[0-9]{2}|mx ?[0-9]{3}|gtx 16[0-9]{2}|rx (4|5)[0-9]{2}|iris|apple m1\b/i.test(gpu);
  if (['ultra', 'alta', 'media'].indexOf(q) < 0) { q = weak ? 'media' : (touch || mid) ? 'alta' : 'ultra'; manual = false; }
  window.DVHD = { q: q, manual: manual, touch: touch, KEY: KEY, gpu: gpu };
  var R = THREE.WebGLRenderer;
  THREE.WebGLRenderer = function (p) {
    p = Object.assign({ powerPreference: 'high-performance' }, p || {});
    return new R(p);
  };
  THREE.WebGLRenderer.prototype = R.prototype;
})();
