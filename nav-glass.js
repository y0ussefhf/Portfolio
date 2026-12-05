(function () {
  var DISP_MAP = [255,247,239,231,223,223,224,225,226,226,227,227,228,228,227,226,226,225,223,222,220,219,217,215,214,212,210,209,207,206,204,202,201,199,197,195,194,192,190,188,186,185,183,181,180,178,177,176,174,173,172,170,169,168,167,166,165,164,163,162,161,160,159,158,157,156,155,154,153,152,150,149,148,147,146,145,144,143,142,141,141,140,139,139,138,137,137,136,136,135,134,134,133,133,133,132,132,131,131,131,131,130,130,130,130,130,129,129,129,129,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,127,127,126,126,126,125,125,124,124,123,122,122,121,120,120,119,118,118,117,116,116,115,114,114,113,112,111,111,110,109,109,108,107,107,106,105,104,104,103,102,101,100,100,99,98,97,96,95,93,92,91,90,89,87,86,85,83,82,80,79,77,76,74,73,71,69,68,66,64,63,61,59,58,56,54,53,51,50,48,46,45,43,41,39,37,35,33,30,28,26,24,21,19,17,15,13,12,10,9,8,6,5,4,4,3,2,2,1,1];
  var EDGE_LAYERS = 8;
  var cfg = {
    dispScaleAt64: 90,
    baseBlur: 2,
    edgeMax: 6,
    edgeRegion: 41,
    falloff: 3
  };
  function injectDefs() {
    if (document.getElementById("glassDefs")) return;
    var edges = "";
    for (var i = 0; i < EDGE_LAYERS; i++) {
      edges +=
        '<filter id="glassEdge' + i + '" x="-25%" y="-25%" width="150%" height="150%" ' +
        'color-interpolation-filters="sRGB">' +
        '<feGaussianBlur id="glassEdgeBlur' + i + '" in="SourceGraphic" stdDeviation="0 0" ' +
        'color-interpolation-filters="sRGB"/></filter>';
    }
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "glassDefs");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    svg.innerHTML =
      '<filter id="glassDisp" x="-25%" y="-100%" width="150%" height="300%" ' +
        'filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" ' +
        'color-interpolation-filters="sRGB">' +
        '<feImage id="glassDispImg" result="dispSrc" preserveAspectRatio="none" ' +
          'color-interpolation-filters="sRGB"/>' +
        '<feColorMatrix in="dispSrc" type="matrix" result="dispMap" color-interpolation-filters="sRGB" ' +
          'values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0  0 0 0 0 1"/>' +
        '<feDisplacementMap id="glassDispMap" in="SourceGraphic" in2="dispMap" scale="0" ' +
          'xChannelSelector="R" yChannelSelector="B" color-interpolation-filters="sRGB"/>' +
      '</filter>' +
      '<filter id="glassBase" x="-25%" y="-25%" width="150%" height="150%" ' +
        'color-interpolation-filters="sRGB">' +
        '<feGaussianBlur id="glassBaseBlur" in="SourceGraphic" stdDeviation="2 2" ' +
          'color-interpolation-filters="sRGB"/>' +
      '</filter>' + edges;
    document.body.appendChild(svg);
  }
  var nav = document.querySelector(".nav");
  var glass = nav && nav.querySelector(".nav-glass");
  if (!glass) return;
  var canSvgBackdrop = !!(window.CSS && CSS.supports &&
    (CSS.supports("backdrop-filter", 'url("#glassBase")') ||
     CSS.supports("-webkit-backdrop-filter", 'url("#glassBase")')));
  if (!canSvgBackdrop) return;
  injectDefs();
  var stageDisp = document.getElementById("navGlassDisp");
  var stageBase = document.getElementById("navGlassBase");
  var edges = glass.querySelectorAll(".nav-glass__edge");
  var dispImg = document.getElementById("glassDispImg");
  var dispMapEl = document.getElementById("glassDispMap");
  var baseBlurEl = document.getElementById("glassBaseBlur");
  if (!stageDisp || !stageBase || !dispImg || edges.length !== EDGE_LAYERS) return;
  function buildMapURI() {
    var h = DISP_MAP.length, w = 8;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var ctx = cv.getContext("2d");
    var img = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      var v = Math.max(0, Math.min(255, DISP_MAP[y]));
      for (var x = 0; x < w; x++) {
        var o = (y * w + x) * 4;
        img.data[o] = 0;
        img.data[o + 1] = 0;
        img.data[o + 2] = 0;
        img.data[o + 3] = Math.max(1, v);
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL("image/png");
  }
  var mapURI = buildMapURI();
  var dispReady = false;
  function targetRadius(d) {
    if (d >= 1 || d < 0) return 0;
    return cfg.edgeMax * Math.pow(1 - d, cfg.falloff);
  }
  function layout() {
    var h = nav.getBoundingClientRect().height;
    var w = window.innerWidth;
    if (!h) return;
    var k = window.devicePixelRatio || 1;
    if (dispReady) {
      dispImg.setAttribute("x", (-0.25 * w * k).toFixed(1));
      dispImg.setAttribute("y", "0");
      dispImg.setAttribute("width", (1.5 * w * k).toFixed(1));
      dispImg.setAttribute("height", (h * k).toFixed(1));
      dispMapEl.setAttribute("scale", (cfg.dispScaleAt64 * h / 64 * k).toFixed(2));
    }
    baseBlurEl.setAttribute("stdDeviation",
      (cfg.baseBlur * k).toFixed(2) + " " + (cfg.baseBlur * k).toFixed(2));
    stageBase.style.backdropFilter =
      stageBase.style.webkitBackdropFilter = "url(#glassBase)";
    for (var j = 1; j <= EDGE_LAYERS; j++) {
      var tIn = (EDGE_LAYERS - j) / EDGE_LAYERS;
      var tOut = (EDGE_LAYERS - j + 1) / EDGE_LAYERS;
      var rIn = targetRadius(tIn), rOut = targetRadius(tOut);
      var inc = Math.sqrt(Math.max(0, rIn * rIn - rOut * rOut));
      var blurEl = document.getElementById("glassEdgeBlur" + (j - 1));
      if (blurEl) blurEl.setAttribute("stdDeviation", (inc * k).toFixed(3) + " 0");
      var a = tIn * cfg.edgeRegion, b = tOut * cfg.edgeRegion;
      if (b <= a) b = a + 0.01;
      var mask = "linear-gradient(to bottom," +
        "rgba(0,0,0,1) 0%," +
        "rgba(0,0,0,1) " + a.toFixed(2) + "%," +
        "rgba(0,0,0,0) " + b.toFixed(2) + "%," +
        "rgba(0,0,0,0) " + (100 - b).toFixed(2) + "%," +
        "rgba(0,0,0,1) " + (100 - a).toFixed(2) + "%," +
        "rgba(0,0,0,1) 100%)";
      var el = edges[j - 1];
      el.style.webkitMaskImage = el.style.maskImage = mask;
      el.style.backdropFilter =
        el.style.webkitBackdropFilter = "url(#glassEdge" + (j - 1) + ")";
      el.style.display = inc > 0.005 ? "block" : "none";
    }
  }
  var probe = new Image();
  probe.onload = function () {
    dispReady = true;
    dispImg.setAttribute("href", mapURI);
    dispImg.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", mapURI);
    layout();
    stageDisp.style.backdropFilter =
      stageDisp.style.webkitBackdropFilter = "url(#glassDisp)";
  };
  probe.src = mapURI;
  window.addEventListener("resize", layout);
  (function watchRatio() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    var on = function () { layout(); watchRatio(); };
    if (mq.addEventListener) mq.addEventListener("change", on, { once: true });
  })();
  layout();
})();
