// wave.js — animates the retro-wave displacement filter (sine, 64 steps, 1s loop)
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var N = 64, DURATION = 1000, TAU = Math.PI * 2;
  var start = performance.now();
  function tick(now) {
    var p = ((now - start) % DURATION) / DURATION;
    var parts = [];
    for (var i = 0; i <= N; i++) {
      parts.push((0.5 + 0.5 * Math.sin(TAU * (i / N - p))).toFixed(4));
    }
    var values = parts.join(" ");
    document.querySelectorAll(".retro-wave-func").forEach(function (fn) {
      fn.setAttribute("tableValues", values);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
