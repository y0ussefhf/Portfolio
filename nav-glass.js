(function () {
  var DISP_MAP = [255,247,239,231,223,223,224,225,226,226,227,227,228,228,227,226,226,225,223,222,220,219,217,215,214,212,210,209,207,206,204,202,201,199,197,195,194,192,190,188,186,185,183,181,180,178,177,176,174,173,172,170,169,168,167,166,165,164,163,162,161,160,159,158,157,156,155,154,153,152,150,149,148,147,146,145,144,143,142,141,141,140,139,139,138,137,137,136,136,135,134,134,133,133,133,132,132,131,131,131,131,130,130,130,130,130,129,129,129,129,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,127,127,126,126,126,125,125,124,124,123,122,122,121,120,120,119,118,118,117,116,116,115,114,114,113,112,111,111,110,109,109,108,107,107,106,105,104,104,103,102,101,100,100,99,98,97,96,95,93,92,91,90,89,87,86,85,83,82,80,79,77,76,74,73,71,69,68,66,64,63,61,59,58,56,54,53,51,50,48,46,45,43,41,39,37,35,33,30,28,26,24,21,19,17,15,13,12,10,9,8,6,5,4,4,3,2,2,1,1];
  var cfg = {
    dispScaleAt64: 90,
    baseBlur: 2,
    edgeMax: 6,
    edgeRegion: 41,
    falloff: 3
  };
  function depthOf(r) { return 1 - Math.pow(r / cfg.edgeMax, 1 / cfg.falloff); }
  var steps = [], outer = 0.75;
  [2.2, cfg.edgeMax].forEach(function (r) {
    var d = depthOf(r);
    steps.push({ r: r, a: d * cfg.edgeRegion / 100, b: outer * cfg.edgeRegion / 100 });
    outer = d;
  });
  function injectDefs() {
    if (document.getElementById("glassDefs")) return;
    var S = ' color-interpolation-filters="sRGB"', edges = "", before = "SourceGraphic";
    steps.forEach(function (st, i) {
      edges +=
        '<feGaussianBlur id="glassEdgeBlur' + i + '" in="SourceGraphic" stdDeviation="0 0" result="b' + i + '"' + S + '/>' +
        '<feImage id="glassEdgeMask' + i + '" result="m' + i + '" preserveAspectRatio="none"' + S + '/>' +
        '<feComposite in="b' + i + '" in2="m' + i + '" operator="in" result="c' + i + '"' + S + '/>' +
        '<feComposite in="c' + i + '" in2="' + before + '" operator="over" result="g' + i + '"' + S + '/>';
      before = "g" + i;
    });
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "glassDefs");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    svg.innerHTML =
      '<filter id="glassDisp" x="0" y="0" width="100%" height="100%" ' +
        'filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" ' +
        'color-interpolation-filters="sRGB">' +
        '<feImage id="glassDispImg" result="dispSrc" preserveAspectRatio="none" ' +
          'color-interpolation-filters="sRGB"/>' +
        '<feColorMatrix in="dispSrc" type="matrix" result="dispMap" color-interpolation-filters="sRGB" ' +
          'values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0  0 0 0 0 1"/>' +
        '<feDisplacementMap id="glassDispMap" in="SourceGraphic" in2="dispMap" scale="0" ' +
          'xChannelSelector="R" yChannelSelector="B" result="d" color-interpolation-filters="sRGB"/>' +
        '<feGaussianBlur id="glassBaseBlur" in="d" stdDeviation="2 2" ' +
          'color-interpolation-filters="sRGB"/>' +
      '</filter>' +
      '<filter id="glassEdge" x="0" y="0" width="100%" height="100%" ' +
        'filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse"' + S + '>' + edges + '</filter>';
    document.body.appendChild(svg);
  }
  var nav = document.querySelector(".nav");
  var glass = nav && nav.querySelector(".nav-glass");
  if (!glass) return;
  var canSvgBackdrop = !!(window.CSS && CSS.supports &&
    (CSS.supports("backdrop-filter", 'url("#glassDisp")') ||
     CSS.supports("-webkit-backdrop-filter", 'url("#glassDisp")')));
  if (!canSvgBackdrop) return;
  injectDefs();
  var stageDisp = document.getElementById("navGlassDisp");
  var stageBase = document.getElementById("navGlassBase");
  var dispImg = document.getElementById("glassDispImg");
  var dispMapEl = document.getElementById("glassDispMap");
  var baseBlurEl = document.getElementById("glassBaseBlur");
  if (!stageDisp || !stageBase || !dispImg) return;
  function columnURI(h, at) {
    var w = 8, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var ctx = cv.getContext("2d"), img = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) img.data[(y * w + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(at(y))));
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL("image/png");
  }
  var mapURI = columnURI(DISP_MAP.length, function (y) { return Math.max(1, DISP_MAP[y]); });
  var maskURIs = steps.map(function (st) {
    return columnURI(256, function (y) {
      var d = Math.min(y + 0.5, 255.5 - y) / 256;
      return 255 * (d <= st.a ? 1 : d >= st.b ? 0 : (st.b - d) / (st.b - st.a));
    });
  });
  var pictures = [{ el: dispImg, uri: mapURI }].concat(maskURIs.map(function (u, i) { return { el: document.getElementById("glassEdgeMask" + i), uri: u }; }));
  function layout() {
    var h = nav.getBoundingClientRect().height;
    var w = window.innerWidth;
    if (!h) return;
    var k = window.devicePixelRatio || 1;
    pictures.forEach(function (p) {
      p.el.setAttribute("x", "0");
      p.el.setAttribute("y", "0");
      p.el.setAttribute("width", (w * k).toFixed(1));
      p.el.setAttribute("height", (h * k).toFixed(1));
    });
    ["glassDisp", "glassEdge"].forEach(function (id) {
      var f = document.getElementById(id);
      f.setAttribute("width", Math.ceil(k * 100) + "%"); f.setAttribute("height", Math.ceil(k * 100) + "%");
    });
    dispMapEl.setAttribute("scale", (cfg.dispScaleAt64 * h / 64 * k).toFixed(2));
    baseBlurEl.setAttribute("stdDeviation", (cfg.baseBlur * k).toFixed(2) + " " + (cfg.baseBlur * k).toFixed(2));
    steps.forEach(function (st, i) {
      document.getElementById("glassEdgeBlur" + i).setAttribute("stdDeviation", (st.r * k).toFixed(2) + " 0");
    });
  }
  var left = pictures.length;
  pictures.forEach(function (p) {
    var probe = new Image();
    probe.onload = function () {
      p.el.setAttribute("href", p.uri);
      p.el.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", p.uri);
      if (--left) return;
      layout();
      stageDisp.style.backdropFilter = stageDisp.style.webkitBackdropFilter = "url(#glassDisp)";
      stageBase.style.backdropFilter = stageBase.style.webkitBackdropFilter = "url(#glassEdge)";
    };
    probe.src = p.uri;
  });
  window.addEventListener("resize", layout);
  (function watchRatio() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    var on = function () { layout(); watchRatio(); };
    if (mq.addEventListener) mq.addEventListener("change", on, { once: true });
  })();
  layout();
})();
