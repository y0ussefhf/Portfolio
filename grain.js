(function () {
  var g = document.querySelector(".grain");
  if (!g || !window.requestAnimationFrame) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var last = 0, due = 0, step = 1000 / 120;
  g.classList.add("is-live");
  function frame(t) {
    due = Math.min(due + (last ? t - last : step), step * 2);
    last = t;
    if (due >= step) {
      due -= step;
      g.style.transform = "translate3d(" + (Math.random() * 240 | 0) + "px," + (Math.random() * 240 | 0) + "px,0)";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
