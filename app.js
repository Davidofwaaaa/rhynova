(function () {
  var cellEl = document.getElementById("cell");
  var cellRange = document.getElementById("cell-range");
  var colsEl = document.getElementById("cols");
  var rowsEl = document.getElementById("rows");
  var fillEl = document.getElementById("fill");
  var fillRange = document.getElementById("fill-range");
  var seedEl = document.getElementById("seed");
  var frameEl = document.getElementById("frame");
  var frameRange = document.getElementById("frame-range");
  var canvas = document.getElementById("board");
  var frameBox = document.getElementById("frame-box");
  var stage = document.getElementById("stage");
  var readout = document.getElementById("readout");
  var cellNote = document.getElementById("cell-note");
  var aspect = "1:1";
  var LATENT = {
    dark: [
      ["#0a090a", "#0a090a", "#0a090a", "#09090a", "#090a0a", "#090a0a", "#090a0a", "#090a09", "#0a0a09", "#0a0a09", "#0a0a09", "#0a0909"],
      ["#141214", "#141214", "#131214", "#121214", "#121314", "#121414", "#121414", "#121413", "#131412", "#141412", "#141312", "#141212"],
      ["#1a1618", "#19161a", "#18161a", "#16171a", "#16181a", "#16191a", "#161a18", "#161a17", "#181a16", "#191a16", "#1a1816", "#1a1617"],
      ["#1f1b1d", "#1e1b1f", "#1c1b1f", "#1b1b1f", "#1b1d1f", "#1b1e1f", "#1b1f1d", "#1b1f1b", "#1c1f1b", "#1e1f1b", "#1f1d1b", "#1f1b1b"]
    ],
    light: [
      ["#fcfafc", "#fcfafc", "#fcfafc", "#fafafc", "#fafcfc", "#fafcfc", "#fafcfc", "#fafcfa", "#fcfcfa", "#fcfcfa", "#fcfcfa", "#fcfafa"],
      ["#f7f5f7", "#f7f5f7", "#f6f5f7", "#f5f5f7", "#f5f6f7", "#f5f7f7", "#f5f7f7", "#f5f7f6", "#f6f7f5", "#f7f7f5", "#f7f6f5", "#f7f5f5"],
      ["#f2f0f1", "#f2f0f2", "#f1f0f2", "#f0f0f2", "#f0f1f2", "#f0f2f2", "#f0f2f1", "#f0f2f0", "#f1f2f0", "#f2f2f0", "#f2f1f0", "#f2f0f0"],
      ["#edebed", "#edebed", "#ebebed", "#ebebed", "#ebeced", "#ebeded", "#ebedec", "#ebedeb", "#ebedeb", "#ededeb", "#edeceb", "#edebeb"]
    ]
  };
  var space = "dark";
  var colorTarget = "cross";
  var mode = "single";
  var photo = null;
  var playing = false;
  var playTimer = 0;
  var keys = [];
  var scrubbing = false;
  var MARK_CELLS = [[-21,-2],[-20,-2],[-19,-2],[-18,-2],[-17,-2],[-16,-2],[-15,-2],[-14,-2],[-10,-2],[-9,-2],[-8,-2],[-4,-2],[-3,-2],[-2,-2],[-1,-2],[2,-2],[3,-2],[4,-2],[5,-2],[6,-2],[7,-2],[8,-2],[9,-2],[10,-2],[14,-2],[15,-2],[16,-2],[17,-2],[18,-2],[7,-1],[8,-1],[9,-1],[10,-1],[13,-1],[14,-1],[15,-1],[16,-1],[17,-1],[18,-1],[8,0],[9,0],[10,0],[11,0],[13,0],[14,0],[15,0],[16,0],[18,0],[19,0],[8,1],[9,1],[10,1],[11,1],[12,1],[13,1],[14,1],[15,1],[18,1],[19,1],[20,1],[-21,2],[-20,2],[-18,2],[-17,2],[-16,2],[-15,2],[-14,2],[-10,2],[-9,2],[-6,2],[-3,2],[-2,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2],[9,2],[11,2],[12,2],[13,2],[14,2],[15,2],[19,2],[20,2],[-21,3],[-20,3],[-16,3],[-15,3],[-14,3],[-10,3],[-9,3],[-6,3],[-3,3],[-2,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3],[11,3],[12,3],[13,3],[14,3],[15,3],[19,3],[20,3]];
  var MARK_INK = "#8a8484";
  var markImage = new Image();
  markImage.src = "wordmark.png";

  function keyedMark(dw, dh) {
    var off = document.createElement("canvas");
    off.width = dw;
    off.height = dh;
    var o = off.getContext("2d");
    o.imageSmoothingEnabled = false;
    o.drawImage(markImage, 0, 0, dw, dh);
    var img = o.getImageData(0, 0, dw, dh);
    var d = img.data;
    var i;
    for (i = 0; i < d.length; i += 4) {
      var sum = d[i] + d[i + 1] + d[i + 2];
      if (d[i + 3] < 20 || sum < 80 || (d[i] > 220 && d[i + 1] > 220 && d[i + 2] > 220)) d[i + 3] = 0;
    }
    o.putImageData(img, 0, 0);
    return off;
  }

  function drawWordmark(ctx, originX, originY, cell, focal, cols, rows) {
    if (!markImage.complete || !markImage.naturalWidth) {
      ctx.fillStyle = MARK_INK;
      MARK_CELLS.forEach(function (mark) {
        var x = focal[0] + mark[0];
        var y = focal[1] + mark[1];
        if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        ctx.fillRect(originX + x * cell, originY + y * cell, cell, cell);
      });
      return;
    }
    var plusW = 76;
    var plusCX = 527;
    var plusCY = 64;
    var scale = (3 * cell) / plusW;
    var dw = Math.round(markImage.naturalWidth * scale);
    var dh = Math.round(markImage.naturalHeight * scale);
    var gridW = cols * cell;
    var gridH = rows * cell;
    if (dw > gridW || dh > gridH) {
      scale = Math.min(gridW / markImage.naturalWidth, gridH / markImage.naturalHeight);
      dw = Math.round(markImage.naturalWidth * scale);
      dh = Math.round(markImage.naturalHeight * scale);
    }
    var cx = originX + (focal[0] + 0.5) * cell;
    var cy = originY + (focal[1] + 0.5) * cell;
    var dx = Math.round(cx - plusCX * scale);
    var dy = Math.round(cy - plusCY * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(keyedMark(dw, dh), dx, dy);
  }

  function clamp(n, min, max) {
    n = Math.round(Number(n));
    if (!isFinite(n)) n = min;
    return Math.max(min, Math.min(max, n));
  }

  function ratioOf(kind, cols, rows) {
    if (kind === "4:5") return [4, 5];
    if (kind === "16:9") return [16, 9];
    if (kind === "1:1") return [1, 1];
    return [Math.max(1, cols), Math.max(1, rows)];
  }

  function viewportCss() {
    var box = stage.getBoundingClientRect();
    var availW = Math.max(80, box.width);
    var availH = Math.max(80, box.height);
    var ratio = ratioOf(aspect, clamp(colsEl.value, 3, 80), clamp(rowsEl.value, 3, 80));
    var scale = Math.min(availW / ratio[0], availH / ratio[1]);
    return {
      w: Math.max(1, Math.floor(ratio[0] * scale)),
      h: Math.max(1, Math.floor(ratio[1] * scale))
    };
  }

  function cellCap(vp, cols, rows) {
    return Math.max(4, Math.floor(Math.min(vp.w / cols, vp.h / rows)));
  }

  function state() {
    var cols = clamp(colsEl.value, 3, 80);
    var rows = clamp(rowsEl.value, 3, 80);
    var vp = viewportCss();
    var cap = Math.min(64, cellCap(vp, cols, rows));
    var cell = clamp(cellEl.value, 4, cap);
    return {
      cell: cell,
      cap: cap,
      cols: cols,
      rows: rows,
      fill: clamp(fillEl.value, 0, 100),
      seed: clamp(seedEl.value, 0, 999999),
      frame: clamp(frameEl.value, 0, 100),
      mode: mode,
      avoid: document.getElementById("avoid").checked,
      grid: document.getElementById("show-grid").checked,
      crosses: document.getElementById("show-crosses").checked,
      dots: document.getElementById("show-dots").checked,
      bg: document.getElementById("show-bg").checked,
      clear: document.getElementById("transparent").checked,
      wordmark: document.getElementById("show-word").checked,
      image: document.getElementById("show-image").checked && !!photo,
      cross: document.getElementById("color-cross").value,
      dot: document.getElementById("color-dot").value,
      paper: document.getElementById("color-bg").value,
      randCross: document.getElementById("rand-cross").checked,
      randDot: document.getElementById("rand-dot").checked,
      randPaper: document.getElementById("rand-bg").checked,
      vp: vp
    };
  }

  function hash01(x, y, seed) {
    var n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(seed + 1, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function crossCenters(s) {
    var list = [];
    if (s.mode === "repeat") {
      var y;
      var x;
      for (y = 1; y + 1 < s.rows; y += 3) {
        for (x = 1; x + 1 < s.cols; x += 3) list.push([x, y]);
      }
      return list;
    }
    return [[Math.floor((s.cols - 1) / 2), Math.floor((s.rows - 1) / 2)]];
  }

  function focalCenter(s) {
    var list = crossCenters(s);
    var best = list[0];
    var midX = (s.cols - 1) / 2;
    var midY = (s.rows - 1) / 2;
    list.forEach(function (c) {
      var d = Math.abs(c[0] - midX) + Math.abs(c[1] - midY);
      var db = Math.abs(best[0] - midX) + Math.abs(best[1] - midY);
      if (d < db) best = c;
    });
    return best;
  }

  function moduleCells(s) {
    var set = {};
    crossCenters(s).forEach(function (c) {
      var dy;
      var dx;
      for (dy = -1; dy <= 1; dy++) {
        for (dx = -1; dx <= 1; dx++) {
          var x = c[0] + dx;
          var y = c[1] + dy;
          if (x >= 0 && y >= 0 && x < s.cols && y < s.rows) set[x + "," + y] = true;
        }
      }
    });
    return set;
  }

  function plusCells(s) {
    var set = {};
    crossCenters(s).forEach(function (c) {
      [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
        var x = c[0] + d[0];
        var y = c[1] + d[1];
        if (x >= 0 && y >= 0 && x < s.cols && y < s.rows) set[x + "," + y] = true;
      });
    });
    return set;
  }

  function dotList(s, blocked) {
    var dots = [];
    if (!s.dots || s.fill <= 0) return dots;
    var y;
    var x;
    for (y = 0; y < s.rows; y++) {
      for (x = 0; x < s.cols; x++) {
        if (s.avoid && blocked[x + "," + y]) continue;
        var roll = (hash01(x, y, s.seed) + s.frame / 100) % 1;
        if (roll < s.fill / 100) dots.push([x, y]);
      }
    }
    return dots;
  }

  function layout(s, width, height) {
    var cell = Math.max(1, Math.floor(Math.min(width / s.cols, height / s.rows, s.cell * (width / s.vp.w))));
    var gridW = cell * s.cols;
    var gridH = cell * s.rows;
    return {
      cell: cell,
      ox: Math.floor((width - gridW) / 2),
      oy: Math.floor((height - gridH) / 2)
    };
  }

  function drawCover(ctx, image, w, h) {
    var scale = Math.max(w / image.width, h / image.height);
    var dw = image.width * scale;
    var dh = image.height * scale;
    ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function palette() {
    var list = [];
    LATENT[space].forEach(function (row) {
      row.forEach(function (hex) { list.push(hex); });
    });
    return list;
  }

  function tone(s, x, y, on, fallback, salt) {
    if (!on) return fallback;
    var list = palette();
    var n = list.length;
    var i = (s.seed + x + y * 12 + salt) % n;
    if (i < 0) i += n;
    return list[i];
  }

  function paint(target, s, opts) {
    var w = opts.w;
    var h = opts.h;
    var withImage = !!opts.withImage && photo;
    target.width = w;
    target.height = h;
    var ctx = target.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    var paperOn = s.bg && !s.clear;
    if (withImage) drawCover(ctx, photo, w, h);
    else if (paperOn) {
      ctx.fillStyle = tone(s, 0, 0, s.randPaper, s.paper, 3);
      ctx.fillRect(0, 0, w, h);
    }
    var lay = layout(s, w, h);
    var blocked = moduleCells(s);
    var plus = plusCells(s);
    var dots = dotList(s, blocked);
    dots.forEach(function (d) {
      ctx.fillStyle = tone(s, d[0], d[1], s.randDot, s.dot, 5);
      ctx.fillRect(lay.ox + d[0] * lay.cell, lay.oy + d[1] * lay.cell, lay.cell, lay.cell);
    });
    var focal = focalCenter(s);
    if (s.wordmark) {
      drawWordmark(ctx, lay.ox, lay.oy, lay.cell, focal, s.cols, s.rows);
    }
    if (s.crosses) {
      Object.keys(plus).forEach(function (key) {
        var p = key.split(",");
        var cx = Number(p[0]);
        var cy = Number(p[1]);
        ctx.fillStyle = tone(s, cx, cy, s.randCross, s.cross, 7);
        ctx.fillRect(lay.ox + cx * lay.cell, lay.oy + cy * lay.cell, lay.cell, lay.cell);
      });
    }
    if (s.grid) {
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      var i;
      for (i = 0; i <= s.cols; i++) {
        var x = lay.ox + i * lay.cell + 0.5;
        ctx.moveTo(x, lay.oy);
        ctx.lineTo(x, lay.oy + s.rows * lay.cell);
      }
      for (i = 0; i <= s.rows; i++) {
        var y = lay.oy + i * lay.cell + 0.5;
        ctx.moveTo(lay.ox, y);
        ctx.lineTo(lay.ox + s.cols * lay.cell, y);
      }
      ctx.stroke();
    }
    return { lay: lay, plus: plus, dots: dots, blocked: blocked };
  }

  function snapshot() {
    var s = state();
    return {
      mode: s.mode, cols: s.cols, rows: s.rows, cell: s.cell, fill: s.fill,
      seed: s.seed, frame: s.frame, avoid: s.avoid, grid: s.grid, crosses: s.crosses,
      dots: s.dots, bg: s.bg, clear: s.clear, wordmark: s.wordmark,
      image: document.getElementById("show-image").checked,
      cross: s.cross, dot: s.dot, paper: s.paper, aspect: aspect,
      randCross: s.randCross, randDot: s.randDot, randPaper: s.randPaper
    };
  }

  function cloneState(snap) {
    var live = state();
    var s = Object.assign({}, snap);
    s.vp = live.vp;
    s.cap = live.cap;
    s.image = !!(snap.image && photo);
    return s;
  }

  function mixAt(u) {
    var x = Math.max(0, Math.min(0.9999, u)) * (keys.length - 1);
    var i = Math.min(keys.length - 2, Math.floor(x));
    return { a: cloneState(keys[i]), b: cloneState(keys[i + 1]), t: x - i };
  }

  function drawKeyList() {
    var list = document.getElementById("kf-list");
    list.innerHTML = "";
    keys.forEach(function (snap, index) {
      var li = document.createElement("li");
      var load = document.createElement("button");
      load.type = "button";
      load.className = "kf-load";
      load.textContent = String(index + 1) + "  " + snap.cols + "×" + snap.rows + "  " + snap.fill + "%";
      load.addEventListener("click", function () { recall(snap); });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "kf-del";
      del.textContent = "×";
      del.addEventListener("click", function () {
        keys.splice(index, 1);
        drawKeyList();
      });
      li.appendChild(load);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  function recall(snap) {
    scrubbing = false;
    mode = snap.mode;
    aspect = snap.aspect;
    document.getElementById("mode-single").setAttribute("aria-pressed", mode === "single" ? "true" : "false");
    document.getElementById("mode-repeat").setAttribute("aria-pressed", mode === "repeat" ? "true" : "false");
    document.querySelectorAll("[data-aspect]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-aspect") === aspect ? "true" : "false");
    });
    colsEl.value = snap.cols;
    rowsEl.value = snap.rows;
    cellEl.value = snap.cell;
    fillEl.value = snap.fill;
    seedEl.value = snap.seed;
    frameEl.value = snap.frame;
    document.getElementById("avoid").checked = snap.avoid;
    document.getElementById("show-grid").checked = snap.grid;
    document.getElementById("show-crosses").checked = snap.crosses;
    document.getElementById("show-dots").checked = snap.dots;
    document.getElementById("show-bg").checked = snap.bg;
    document.getElementById("transparent").checked = snap.clear;
    document.getElementById("show-word").checked = snap.wordmark;
    document.getElementById("show-image").checked = snap.image && !!photo;
    document.getElementById("color-cross").value = snap.cross;
    document.getElementById("color-dot").value = snap.dot;
    document.getElementById("color-bg").value = snap.paper;
    document.getElementById("rand-cross").checked = !!snap.randCross;
    document.getElementById("rand-dot").checked = !!snap.randDot;
    document.getElementById("rand-bg").checked = !!snap.randPaper;
    render();
  }

  function paintBlend(target, a, b, t, opts) {
    paint(target, a, opts);
    if (t <= 0.001) return;
    var tmp = paintBlend.buffer || (paintBlend.buffer = document.createElement("canvas"));
    paint(tmp, b, opts);
    var ctx = target.getContext("2d");
    ctx.globalAlpha = t;
    ctx.drawImage(tmp, 0, 0);
    ctx.globalAlpha = 1;
  }

  function render() {
    var s = state();
    cellEl.value = s.cell;
    cellRange.value = s.cell;
    cellRange.max = String(s.cap);
    cellEl.max = String(s.cap);
    colsEl.value = s.cols;
    rowsEl.value = s.rows;
    fillEl.value = s.fill;
    fillRange.value = s.fill;
    seedEl.value = s.seed;
    frameEl.value = s.frame;
    frameRange.value = s.frame;
    canvas.style.width = s.vp.w + "px";
    canvas.style.height = s.vp.h + "px";
    frameBox.style.width = s.vp.w + "px";
    frameBox.style.height = s.vp.h + "px";
    var showPaper = s.bg && !s.clear;
    frameBox.classList.toggle("is-clear", !showPaper && !s.image);
    frameBox.style.backgroundColor = showPaper ? tone(s, 0, 0, s.randPaper, s.paper, 3) : "";
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var opts = {
      w: Math.round(s.vp.w * dpr),
      h: Math.round(s.vp.h * dpr),
      withImage: s.image
    };
    var drawn;
    if (scrubbing && keys.length >= 2) {
      var mix = mixAt(Number(document.getElementById("kf-scrub").value) / 1000);
      paintBlend(canvas, mix.a, mix.b, mix.t, opts);
      drawn = { lay: { cell: s.cell } };
    } else {
      drawn = paint(canvas, s, opts);
    }
    readout.textContent = aspect + "  ·  " + s.vp.w + "×" + s.vp.h + "  ·  CELL " + drawn.lay.cell;
    cellNote.textContent = "Fits the frame. Max " + s.cap + " px before the grid would leave the viewport.";
    document.getElementById("export-png-image").disabled = !photo;
    paintSwatches();
    return { s: s, drawn: drawn };
  }

  function colorInput(target) {
    if (target === "cross") return "color-cross";
    if (target === "dot") return "color-dot";
    return "color-bg";
  }

  function paintSwatches() {
    var box = document.getElementById("swatches");
    var current = document.getElementById(colorInput(colorTarget)).value.toLowerCase();
    box.innerHTML = "";
    LATENT[space].forEach(function (row) {
      var line = document.createElement("div");
      row.forEach(function (hex) {
        var b = document.createElement("button");
        b.type = "button";
        b.style.background = hex;
        b.title = hex;
        b.setAttribute("aria-label", (space === "light" ? "Light " : "Dark ") + hex);
        if (hex === current) b.setAttribute("aria-pressed", "true");
        b.addEventListener("click", function () {
          document.getElementById(colorInput(colorTarget)).value = hex;
          scrubbing = false;
          render();
        });
        line.appendChild(b);
      });
      box.appendChild(line);
    });
    ["cross", "dot", "paper"].forEach(function (key) {
      document.getElementById("chip-" + key).style.background = document.getElementById(colorInput(key)).value;
    });
  }

  function applyAspect(kind) {
    aspect = kind;
    document.querySelectorAll("[data-aspect]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-aspect") === kind ? "true" : "false");
    });
    if (kind !== "custom") {
      var cols = clamp(colsEl.value, 3, 80);
      var ratio = ratioOf(kind, cols, cols);
      var rows = Math.max(3, Math.round(cols * ratio[1] / ratio[0]));
      rows = Math.min(80, rows);
      if (mode === "repeat") {
        cols = Math.max(3, Math.round(cols / 3) * 3);
        rows = Math.max(3, Math.round(rows / 3) * 3);
      }
      colsEl.value = cols;
      rowsEl.value = rows;
    }
    render();
  }

  function setMode(next) {
    mode = next;
    document.getElementById("mode-single").setAttribute("aria-pressed", next === "single" ? "true" : "false");
    document.getElementById("mode-repeat").setAttribute("aria-pressed", next === "repeat" ? "true" : "false");
    if (next === "repeat") {
      colsEl.value = Math.max(3, Math.round(clamp(colsEl.value, 3, 80) / 3) * 3);
      rowsEl.value = Math.max(3, Math.round(clamp(rowsEl.value, 3, 80) / 3) * 3);
    }
    render();
  }

  function bindPair(a, b) {
    a.addEventListener("input", function () {
      b.value = a.value;
      render();
    });
  }

  bindPair(cellEl, cellRange);
  bindPair(cellRange, cellEl);
  bindPair(fillEl, fillRange);
  bindPair(fillRange, fillEl);
  bindPair(frameEl, frameRange);
  bindPair(frameRange, frameEl);

  colsEl.addEventListener("input", function () {
    if (aspect !== "custom") applyAspect(aspect);
    else render();
  });
  rowsEl.addEventListener("input", function () {
    aspect = "custom";
    document.querySelectorAll("[data-aspect]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-aspect") === "custom" ? "true" : "false");
    });
    render();
  });

  ["seed", "avoid", "show-grid", "show-crosses", "show-dots", "show-bg", "transparent", "show-word", "show-image", "color-cross", "color-dot", "color-bg", "rand-cross", "rand-dot", "rand-bg"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () { scrubbing = false; render(); });
    document.getElementById(id).addEventListener("change", function () { scrubbing = false; render(); });
  });

  document.getElementById("space-light").addEventListener("click", function () {
    space = "light";
    document.getElementById("space-light").setAttribute("aria-pressed", "true");
    document.getElementById("space-dark").setAttribute("aria-pressed", "false");
    paintSwatches();
  });
  document.getElementById("space-dark").addEventListener("click", function () {
    space = "dark";
    document.getElementById("space-light").setAttribute("aria-pressed", "false");
    document.getElementById("space-dark").setAttribute("aria-pressed", "true");
    paintSwatches();
  });
  document.querySelectorAll("#latent-target button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      colorTarget = btn.getAttribute("data-target");
      document.querySelectorAll("#latent-target button").forEach(function (other) {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      paintSwatches();
    });
  });
  document.getElementById("mode-single").addEventListener("click", function () { setMode("single"); });
  document.getElementById("mode-repeat").addEventListener("click", function () { setMode("repeat"); });
  document.querySelectorAll("[data-aspect]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyAspect(btn.getAttribute("data-aspect")); });
  });
  document.getElementById("reroll").addEventListener("click", function () {
    seedEl.value = Math.floor(Math.random() * 1000000);
    render();
  });

  document.getElementById("play").addEventListener("click", function () {
    playing = !playing;
    this.setAttribute("aria-pressed", playing ? "true" : "false");
    this.textContent = playing ? "PAUSE" : "PLAY";
    clearInterval(playTimer);
    if (!playing) return;
    if (keys.length >= 2) {
      scrubbing = true;
      var scrub = document.getElementById("kf-scrub");
      playTimer = setInterval(function () {
        var next = Number(scrub.value) + 12;
        if (next > 1000) next = 0;
        scrub.value = String(next);
        render();
      }, 80);
      return;
    }
    playTimer = setInterval(function () {
      frameEl.value = (clamp(frameEl.value, 0, 100) + 1) % 101;
      render();
    }, 80);
  });

  document.getElementById("kf-add").addEventListener("click", function () {
    scrubbing = false;
    keys.push(snapshot());
    drawKeyList();
  });
  document.getElementById("kf-scrub").addEventListener("input", function () {
    scrubbing = keys.length >= 2;
    render();
  });

  document.getElementById("image-file").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      photo = img;
      document.getElementById("show-image").checked = true;
      render();
    };
    img.src = URL.createObjectURL(file);
  });
  document.getElementById("image-clear").addEventListener("click", function () {
    photo = null;
    document.getElementById("show-image").checked = false;
    document.getElementById("image-file").value = "";
    render();
  });

  function download(filename, href) {
    var a = document.createElement("a");
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function exportViewport(withImage) {
    var s = state();
    var longEdge = 1600;
    var ratio = ratioOf(aspect, s.cols, s.rows);
    var scale = longEdge / Math.max(ratio[0], ratio[1]);
    var w = Math.round(ratio[0] * scale);
    var h = Math.round(ratio[1] * scale);
    var board = document.createElement("canvas");
    paint(board, s, { w: w, h: h, withImage: withImage });
    download(
      "rhynova-" + aspect.replace(":", "x") + (withImage ? "-image" : "") + ".png",
      board.toDataURL("image/png")
    );
  }

  document.getElementById("export-png").addEventListener("click", function () { exportViewport(false); });
  document.getElementById("export-png-image").addEventListener("click", function () {
    if (photo) exportViewport(true);
  });

  document.getElementById("export-svg").addEventListener("click", function () {
    var s = state();
    var cell = s.cell;
    var w = s.cols * cell;
    var h = s.rows * cell;
    var blocked = moduleCells(s);
    var plus = plusCells(s);
    var dots = dotList(s, blocked);
    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" shape-rendering="crispEdges">');
    if (s.bg && !s.clear) parts.push('<rect width="100%" height="100%" fill="' + tone(s, 0, 0, s.randPaper, s.paper, 3) + '"/>');
    dots.forEach(function (d) {
      parts.push('<rect x="' + (d[0] * cell) + '" y="' + (d[1] * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + tone(s, d[0], d[1], s.randDot, s.dot, 5) + '"/>');
    });
    if (s.wordmark) {
      var focal = focalCenter(s);
      MARK_CELLS.forEach(function (mark) {
        var gx = focal[0] + mark[0];
        var gy = focal[1] + mark[1];
        if (gx < 0 || gy < 0 || gx >= s.cols || gy >= s.rows) return;
        parts.push('<rect x="' + (gx * cell) + '" y="' + (gy * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + MARK_INK + '"/>');
      });
    }
    if (s.crosses) Object.keys(plus).forEach(function (key) {
      var p = key.split(",");
      var cx = Number(p[0]);
      var cy = Number(p[1]);
      parts.push('<rect x="' + (cx * cell) + '" y="' + (cy * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + tone(s, cx, cy, s.randCross, s.cross, 7) + '"/>');
    });
    parts.push("</svg>");
    var blob = new Blob([parts.join("")], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    download("rhynova.svg", url);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  });

  function crc32(bytes) {
    if (!crc32.table) {
      var table = new Uint32Array(256);
      var n;
      var k;
      for (n = 0; n < 256; n++) {
        var c = n;
        for (k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        table[n] = c;
      }
      crc32.table = table;
    }
    var crc = 0xffffffff;
    var i;
    for (i = 0; i < bytes.length; i++) crc = crc32.table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function pngChunk(type, data) {
    var out = new Uint8Array(12 + data.length);
    var view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    var t;
    for (t = 0; t < 4; t++) out[4 + t] = type.charCodeAt(t);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  }

  function pngParts(bytes) {
    var parts = [];
    var i = 8;
    while (i + 8 <= bytes.length) {
      var len = (bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3];
      var type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
      parts.push({ type: type, data: bytes.slice(i + 8, i + 8 + len) });
      i += 12 + len;
    }
    return parts;
  }

  function apngBlob(frames, rate) {
    var first = pngParts(frames[0]);
    var ihdr = first.filter(function (p) { return p.type === "IHDR"; })[0].data;
    var view = new DataView(ihdr.buffer, ihdr.byteOffset, ihdr.byteLength);
    var w = view.getUint32(0);
    var h = view.getUint32(4);
    var chunks = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk("IHDR", ihdr)];
    var ac = new Uint8Array(8);
    var acv = new DataView(ac.buffer);
    acv.setUint32(0, frames.length);
    acv.setUint32(4, 0);
    chunks.push(pngChunk("acTL", ac));
    var seq = 0;
    var delay = Math.max(1, Math.round(100 / rate));
    frames.forEach(function (frame, index) {
      var parts = index === 0 ? first : pngParts(frame);
      var fc = new Uint8Array(26);
      var fv = new DataView(fc.buffer);
      fv.setUint32(0, seq++);
      fv.setUint32(4, w);
      fv.setUint32(8, h);
      fv.setUint16(20, delay);
      fv.setUint16(22, 100);
      chunks.push(pngChunk("fcTL", fc));
      parts.forEach(function (p) {
        if (p.type !== "IDAT") return;
        if (index === 0) chunks.push(pngChunk("IDAT", p.data));
        else {
          var fd = new Uint8Array(4 + p.data.length);
          new DataView(fd.buffer).setUint32(0, seq++);
          fd.set(p.data, 4);
          chunks.push(pngChunk("fdAT", fd));
        }
      });
    });
    chunks.push(pngChunk("IEND", new Uint8Array(0)));
    return new Blob(chunks, { type: "image/png" });
  }

  function pngBytes(url) {
    var bin = atob(url.split(",")[1]);
    var bytes = new Uint8Array(bin.length);
    var i;
    for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function videoMime() {
    var types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    var i;
    if (!window.MediaRecorder) return "";
    for (i = 0; i < types.length; i++) {
      if (MediaRecorder.isTypeSupported(types[i])) return types[i];
    }
    return "";
  }

  document.getElementById("export-video").addEventListener("click", async function () {
    var btn = this;
    var note = document.getElementById("export-note");
    var mime = videoMime();
    if (!mime) {
      note.textContent = "This browser cannot record video.";
      return;
    }
    btn.disabled = true;
    var seconds = clamp(document.getElementById("kf-len").value, 1, 8);
    var fps = 12;
    var count = seconds * fps;
    var live = state();
    var ratio = ratioOf(aspect, live.cols, live.rows);
    var edge = 720;
    var fit = edge / Math.max(ratio[0], ratio[1]);
    var w = Math.round(ratio[0] * fit);
    var h = Math.round(ratio[1] * fit);
    if (w % 2) w += 1;
    if (h % 2) h += 1;
    var board = document.createElement("canvas");
    var alpha = live.clear || !live.bg;
    var pngs = [];
    try {
      var stream = board.captureStream(0);
      var track = stream.getVideoTracks()[0];
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
      var chunks = [];
      rec.ondataavailable = function (event) {
        if (event.data && event.data.size) chunks.push(event.data);
      };
      var stopped = new Promise(function (resolve) { rec.onstop = resolve; });
      rec.start();
      var i;
      for (i = 0; i < count; i++) {
        note.textContent = "FRAME " + (i + 1) + " / " + count;
        var u = count === 1 ? 0 : i / (count - 1);
        if (keys.length >= 2) {
          var mix = mixAt(u);
          alpha = alpha || mix.a.clear || !mix.a.bg || mix.b.clear || !mix.b.bg;
          paintBlend(board, mix.a, mix.b, mix.t, { w: w, h: h, withImage: mix.a.image || mix.b.image });
        } else {
          var frameState = Object.assign({}, live, { frame: Math.round(u * 100) });
          alpha = frameState.clear || !frameState.bg;
          paint(board, frameState, { w: w, h: h, withImage: frameState.image });
        }
        if (alpha) pngs.push(pngBytes(board.toDataURL("image/png")));
        if (track.requestFrame) track.requestFrame();
        await new Promise(function (resolve) { setTimeout(resolve, 40); });
      }
      rec.stop();
      await stopped;
      var ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
      download("rhynova." + ext, URL.createObjectURL(new Blob(chunks, { type: mime })));
      if (alpha && pngs.length) {
        download("rhynova-alpha.png", URL.createObjectURL(apngBlob(pngs, fps)));
        note.textContent = "Saved ." + ext + " plus an animated PNG with alpha. Browser video cannot store a transparent channel.";
      } else {
        note.textContent = "Saved rhynova." + ext + ".";
      }
    } catch (err) {
      note.textContent = "Video export failed. " + (err && err.message ? err.message : "Recorder unavailable.");
    }
    btn.disabled = false;
  });

  markImage.onload = function () {
    if (document.getElementById("show-word").checked) render();
  };
  window.addEventListener("resize", render);
  render();
})();
