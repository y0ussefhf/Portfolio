// Live grain. Each frame the noise jumps to a random spot, so the eye never sees
// the same pattern twice, like film running through a gate. It moves by transform
// only (no repaint), up to 120 times a second; the screen's own refresh rate is
// the real ceiling. Reduced motion keeps it still.
(function () {
  var g = document.querySelector(".grain");
  if (!g || !window.requestAnimationFrame) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var last = 0, due = 0, step = 1000 / 120;
  g.classList.add("is-live");
  // Time owed adds up between screen refreshes, so a 144Hz screen still gets 120
  // new frames a second and a 60Hz screen gets every one it can show.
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
