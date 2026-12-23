(function () {
  var g = document.querySelector(".grain");
  if (!g) return;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STRENGTH = parseFloat(getComputedStyle(g).opacity) || 0.11;
  var GROUND = (getComputedStyle(g.parentNode).backgroundColor.match(/[\d.]+/g) || [28, 18, 12]).slice(0, 3).map(function (v) { return v / 255; });
  var VS = "#version 300 es\nvoid main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(v*2.0-1.0,0.0,1.0);}";
  var FS = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uSeed, uSlow; uniform float uT; uniform vec2 uOff; uniform float uDens; uniform float uBar; uniform vec3 uGround; out vec4 o;",
    "void main(){",
    "  ivec2 p=ivec2(gl_FragCoord.xy+uOff);",
    "  vec4 a=texelFetch(uSeed, p&511, 0), c=texelFetch(uSlow, (p+ivec2(173,291))&511, 0);",
    "  vec3 w=abs(fract(vec3(a.xy,c.w)+uT*(5.0+9.0*a.zwx))*4.0-2.0)-1.0;",
    "  float v=((w.x+w.y+w.z)*0.9*0.98 + (c.x-0.5)*1.0)*46.0/255.0;",
    "  vec3 n=vec3(v)+vec3((c.y-0.5)*0.11,0.0,(c.z-0.5)*0.11);",
    "  if(uBar<=0.0){ vec3 q=2.0*n*uDens; o=vec4(max(q,0.0)*uGround*1.5, max(-q.g,0.0)); return; }",
    "  vec3 k=2.0*n*uDens; float th=0.22*uDens;",
    "  o=vec4(th*(0.5+n)+max(k,0.0)*uBar*vec3(1.0,0.62,0.4), th+max(-k.g,0.0));",
    "}"].join("\n");
  var seed = new Uint8Array(512 * 512 * 4);
  for (var i = 0; i < seed.length; i += 65536) crypto.getRandomValues(seed.subarray(i, i + 65536));
  var slow512 = null;
  function slowPart() {
    var out = new Uint8Array(512 * 512 * 4);
    [[0, 197], [1, 128], [2, 128]].forEach(function (f) {
      var ch = f[0], m = f[1], k = m / 512, at = function (x, y) { return seed[((y % m) * 512 + (x % m)) * 4 + ch]; };
      for (var y = 0; y < 512; y++) {
        var fy = y * k, y0 = fy | 0, ty = fy - y0;
        for (var x = 0; x < 512; x++) {
          var fx = x * k, x0 = fx | 0, tx = fx - x0;
          var p = at(x0, y0), q = at(x0 + 1, y0), r = at(x0, y0 + 1), u = at(x0 + 1, y0 + 1);
          out[(y * 512 + x) * 4 + ch] = (p + (q - p) * tx) * (1 - ty) + (r + (u - r) * tx) * ty;
        }
      }
    });
    for (var j = 3; j < out.length; j += 4) out[j] = seed[out.length - 1 - j];
    return out;
  }
  function layer(cv, bar) {
    var gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    if (!gl) return null;
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var uT, uOff, uDens, uBar, uGround;
    function build() {
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr);
      slow512 = slow512 || slowPart();
      [seed, slow512].forEach(function (data, unit) {
        gl.activeTexture(unit ? gl.TEXTURE1 : gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      });
      gl.uniform1i(gl.getUniformLocation(pr, "uSlow"), 1);
      uT = gl.getUniformLocation(pr, "uT"); uOff = gl.getUniformLocation(pr, "uOff"); uDens = gl.getUniformLocation(pr, "uDens"); uBar = gl.getUniformLocation(pr, "uBar"); uGround = gl.getUniformLocation(pr, "uGround");
      return true;
    }
    if (!build()) return null;
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
    cv.addEventListener("webglcontextrestored", function () { if (build()) again(); });
    return {
      size: function (w, h, ox, oy) {
        if (cv.width !== w) cv.width = w;
        if (cv.height !== h) cv.height = h;
        gl.viewport(0, 0, w, h); gl.uniform2f(uOff, ox, oy); gl.uniform1f(uBar, bar ? 0.11 : 0); gl.uniform3fv(uGround, GROUND);
      },
      draw: function (t, dens, bands) {
        gl.uniform1f(uT, t); gl.uniform1f(uDens, dens);
        if (!bands) { gl.disable(gl.SCISSOR_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
        gl.enable(gl.SCISSOR_TEST);
        bands.forEach(function (b) { gl.scissor(0, cv.height - b[1], cv.width, b[1] - b[0]); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      }
    };
  }
  var page = document.createElement("canvas"), main = layer(page, false), barCv = null, bar = null;
  if (!main) { still(); return; }
  page.className = "grain grain-live";
  page.setAttribute("aria-hidden", "true");
  g.parentNode.replaceChild(page, g);
  var glass = document.querySelector(".nav .nav-glass"), nav = glass && glass.parentNode;
  if (glass) {
    barCv = document.createElement("canvas");
    barCv.className = "grain-bar";
    barCv.setAttribute("aria-hidden", "true");
    bar = layer(barCv, true);
    if (bar) glass.appendChild(barCv);
  }
  var wide = document.querySelectorAll(".hero-film, .tile-gt002, .concepts-grid, .film, .inversion-tile"), density = 1;
  function bands() {
    var H = page.height, out = [[0, H]], vw = document.documentElement.clientWidth;
    for (var i = 0; i < wide.length; i++) {
      var r = wide[i].getBoundingClientRect();
      if (r.left > 1 || r.right < vw - 1) continue;
      var a = Math.ceil((r.top - barH + 160) * density), b = Math.floor((r.bottom - barH - 160) * density);
      if (b - a < 40 || b <= 0 || a >= H) continue;
      var last = out.pop();
      if (a > last[0]) out.push([last[0], Math.min(a, last[1])]);
      if (b < last[1]) out.push([Math.max(b, last[0]), last[1]]);
      if (!out.length) return out;
    }
    return out;
  }
  var barH = 0;
  function fit() {
    var k = Math.min(2, window.devicePixelRatio || 1), h = window.innerHeight;
    density = k;
    var W = Math.round(document.documentElement.clientWidth * k);
    barH = nav ? Math.round(nav.getBoundingClientRect().height * k) / k : 0;
    page.style.top = barH + "px"; page.style.height = "calc(100lvh - " + barH + "px)";
    var ph = Math.max(1, Math.round((page.clientHeight || h - barH) * k));
    page.style.width = W / k + "px"; page.style.height = ph / k + "px";
    main.size(W, ph, 0, 0);
    if (bar) {
      var bh = Math.max(1, Math.round(barH * k));
      barCv.style.width = W / k + "px"; barCv.style.height = bh / k + "px";
      bar.size(W, bh, 0, ph);
    }
  }
  fit();
  function once() { main.draw(0, STRENGTH); if (bar) bar.draw(0, STRENGTH); }
  function again() { fit(); if (calm) once(); }
  if (calm) { once(); return; }
  window.addEventListener("resize", fit);
  var MEDIA = ".hero-film, .tile-gt002, .split-media, .concept-tile, .film, .inversion-tile";
  function overMedia(x, y) {
    var els = document.querySelectorAll(MEDIA);
    for (var k = 0; k < els.length; k++) {
      var r = els[k].getBoundingClientRect();
      if (x > r.left && x < r.right && y > r.top && y < r.bottom) return true;
    }
    return false;
  }
  var dust = document.createElement("div");
  dust.className = "film-dust";
  dust.setAttribute("aria-hidden", "true");
  page.parentNode.insertBefore(dust, page.nextSibling);
  var nextDust = performance.now() + 2500;
  function speck() {
    var px = Math.random() * window.innerWidth, py = Math.random() * window.innerHeight;
    if (overMedia(px, py)) return;
    var s = document.createElement("span"), w = 2 + Math.random() * 4, h = w * (0.6 + Math.random() * 0.6);
    s.style.cssText = "left:" + px + "px;top:" + py + "px;width:" + w + "px;height:" + h +
      "px;border-radius:50%;rotate:" + (Math.random() * 180) + "deg;background:" +
      (Math.random() < 0.6 ? "rgba(20,12,6,0.55)" : "rgba(255,240,220,0.35)");
    dust.appendChild(s);
    setTimeout(function () { s.remove(); }, Math.random() < 0.5 ? 42 : 84);
  }
  var last = 0, slow = 0, skip = 0, due = 0, retry = 0, barDue = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(100, t - last) : 16; last = t;
    slow += ((dt > 22 ? 1 : 0) - slow) * 0.05;
    if (slow > 0.6 && skip < 2) { skip++; slow = 0; retry = t + 10000; }
    else if (skip && t > retry && slow < 0.05) { skip--; retry = t + 10000; }
    if (t < due - 3) return;
    due = Math.max(due + (skip + 1) * 1000 / 60, t);
    var s = t / 1000, dens = STRENGTH * (1 + 0.07 * Math.sin(s * 23.1) + 0.05 * Math.sin(s * 37.7 + 1));
    main.draw(s % 1000, dens, bands());
    if (bar && t >= barDue) { bar.draw(s % 1000, dens); barDue = t + 1000 / 24 - 2; }
    if (t > nextDust) {
      speck();
      if (Math.random() < 0.35) speck();
      nextDust = t + 1500 + Math.random() * 3500;
    }
  }
  requestAnimationFrame(frame);
  function still() {
    var N = 256, cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.width = cv.height = N;
    var img = c.createImageData(N, N), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 128 + (seed[i] + seed[i + 1] + seed[i + 2] + seed[i + 3] - 510) / 255 * 1.73 * 44;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    g.style.backgroundImage = "url(" + cv.toDataURL("image/png") + ")";
    g.style.backgroundSize = N + "px " + N + "px";
  }
})();
