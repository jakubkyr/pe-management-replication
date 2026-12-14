// Interactive charts and tables. All numbers come from data.js,
// which is written by website/export_data.R.
(function () {
  "use strict";
  var D = window.SITE_DATA;
  var ext = {};
  D.extension.forEach(function (r) { ext[r.id] = r; });
  var V = { ext: ext, counts: D.counts, ovb: D.ovb, t2: D.table2.cols, t3: D.table3, fig1: D.fig1 };
  var MINUS = "−";
  var NS = "http://www.w3.org/2000/svg";

  // ---------- formatting ----------
  function num(x, d) {
    var s = Math.abs(x).toFixed(d);
    return (x < 0 && Number(s) !== 0 ? MINUS : "") + s;
  }
  function fmt(x, f) {
    if (f === "int") return x.toLocaleString("en-US");
    if (f === "year") return String(x);
    if (f === "pct1") return x.toFixed(1) + "%";
    if (f.indexOf("abs") === 0) return Math.abs(x).toFixed(+f.slice(3));
    return num(x, +f);
  }
  function get(path) {
    return path.split(".").reduce(function (o, k) { return o[k]; }, V);
  }
  document.querySelectorAll("[data-v]").forEach(function (el) {
    el.textContent = fmt(get(el.dataset.v), el.dataset.f || "3");
  });

  // ---------- helpers ----------
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function svgText(parent, x, y, str, attrs) {
    var t = svgEl("text", Object.assign({ x: x, y: y }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }
  function scale(d0, d1, r0, r1) {
    return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); };
  }
  function ordinal(n) {
    var s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function setPressed(buttons, active) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === active ? "true" : "false"); });
  }

  // ---------- tooltip ----------
  var tip = document.getElementById("tip");
  function showTip(evt, head, rows) {
    tip.replaceChildren();
    if (head) {
      var h = document.createElement("div");
      h.className = "tip-head";
      h.textContent = head;
      tip.appendChild(h);
    }
    rows.forEach(function (r) {
      var div = document.createElement("div");
      div.className = "tip-row";
      if (r.cls) {
        var k = document.createElement("span");
        k.className = "key " + r.cls;
        div.appendChild(k);
      }
      var b = document.createElement("strong");
      b.textContent = r.value;
      var s = document.createElement("span");
      s.className = "tip-label";
      s.textContent = r.label;
      div.appendChild(b);
      div.appendChild(s);
      tip.appendChild(div);
    });
    tip.hidden = false;
    var x, y;
    if (evt.clientX !== undefined && evt.type !== "focus") { x = evt.clientX; y = evt.clientY; }
    else { var r = evt.target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = x + 14, top = y - th - 10;
    if (left + tw > window.innerWidth - 8) left = x - tw - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 16;
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  function hideTip() { tip.hidden = true; }
  window.addEventListener("scroll", hideTip, { passive: true });

  // =====================================================================
  // Figure 2: average score by owner, raw vs adjusted (dot plot)
  // =====================================================================
  var ownerName = {
    "Founder": "Founder owned",
    "Family owned, family CEO": "Family owned, family CEO",
    "Government": "Government",
    "Private Individuals": "Private individuals",
    "Managers": "Managers",
    "Family owned, external CEO": "Family owned, external CEO",
    "Private Equity": "Private equity",
    "Dispersed Shareholders": "Dispersed shareholders"
  };
  var fig2Mode = "raw";
  var F2 = D.fig2;
  var f2rows = F2.group.map(function (g, i) {
    return { key: g, name: ownerName[g] || g, raw: F2.raw[i], adjusted: F2.adjusted[i], n: F2.n[i], pe: g === "Private Equity" };
  }).reverse(); // highest raw score on top

  function drawLegendStatic(id, items) {
    var box = document.getElementById(id);
    box.replaceChildren();
    items.forEach(function (it) {
      var s = document.createElement("span");
      s.className = "item";
      var k = document.createElement("span");
      k.className = "key " + it.cls;
      s.appendChild(k);
      s.appendChild(document.createTextNode(it.label));
      box.appendChild(s);
    });
  }

  function drawFig2() {
    var box = document.getElementById("fig2");
    var W = box.clientWidth;
    var narrow = W < 520;
    var labelW = narrow ? 0 : 200;
    var rowH = narrow ? 50 : 34;
    var top = 4, bottom = 34, right = 44;
    var H = top + f2rows.length * rowH + bottom;
    var x = scale(2.4, 3.3, labelW + 8, W - right);
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Dot plot of average management score by owner type" });

    var legend = [{ cls: "dotkey pe", label: "Private equity" }, { cls: "dotkey", label: "Other owner types" }];
    if (fig2Mode === "both") {
      legend = [{ cls: "dotkey", label: "Raw average (filled)" }, { cls: "ring", label: "Adjusted for country and industry (hollow)" }];
    }
    drawLegendStatic("fig2-legend", legend);

    for (var t = 2.4; t <= 3.301; t += narrow ? 0.2 : 0.1) {
      var tx = x(t);
      svgEl("line", { x1: tx, x2: tx, y1: top, y2: H - bottom, class: "grid" }, svg);
      svgText(svg, tx, H - bottom + 18, t.toFixed(1), { class: "tick", "text-anchor": "middle" });
    }
    svgEl("line", { x1: labelW + 8, x2: W - right, y1: H - bottom, y2: H - bottom, class: "axis" }, svg);

    f2rows.forEach(function (r, i) {
      var y0 = top + i * rowH;
      var cy = narrow ? y0 + 34 : y0 + rowH / 2;
      if (r.pe) svgEl("rect", { x: 0, y: y0 + 1, width: W, height: rowH - 2, rx: 6, class: "rowband" }, svg);
      if (narrow) svgText(svg, 4, y0 + 16, r.name, { class: "lab" + (r.pe ? " strong" : "") });
      else svgText(svg, labelW, cy + 4, r.name, { class: "lab" + (r.pe ? " strong" : ""), "text-anchor": "end" });

      var hit = svgEl("rect", { x: 0, y: y0, width: W, height: rowH, class: "hit", tabindex: 0,
        "aria-label": r.name + ": raw " + r.raw.toFixed(2) + ", adjusted " + r.adjusted.toFixed(2) }, svg);
      var g = svgEl("g", {}, svg);
      var who = r.pe ? " pe" : "";
      if (fig2Mode === "both") {
        svgEl("line", { x1: x(r.raw), x2: x(r.adjusted), y1: cy, y2: cy, class: "connector" }, g);
        svgEl("circle", { cx: x(r.raw), cy: cy, r: 6, class: "dot" + who }, g);
        svgEl("circle", { cx: x(r.adjusted), cy: cy, r: 5, class: "dot hollow" + who }, g);
      } else {
        var v = r[fig2Mode];
        svgEl("circle", { cx: x(v), cy: cy, r: 7, class: "dot" + who }, g);
        svgText(g, x(v) + 12, cy + 4, v.toFixed(2), { class: "val" });
      }
      function show(e) {
        showTip(e, r.name, [
          { cls: "dotkey" + who, value: r.raw.toFixed(2), label: "raw average" },
          { cls: "ring", value: r.adjusted.toFixed(2), label: "adjusted" },
          { value: r.n.toLocaleString("en-US"), label: "interviews" }
        ]);
      }
      hit.addEventListener("pointermove", show);
      hit.addEventListener("pointerdown", show);
      hit.addEventListener("focus", show);
      hit.addEventListener("pointerleave", hideTip);
      hit.addEventListener("blur", hideTip);
    });
    box.replaceChildren(svg);
  }

  function rankOf(key, field) {
    var sorted = f2rows.slice().sort(function (a, b) { return b[field] - a[field]; });
    for (var i = 0; i < sorted.length; i++) if (sorted[i].key === key) return i + 1;
  }
  function fig2Text() {
    var n = f2rows.length;
    var rRaw = rankOf("Private Equity", "raw"), rAdj = rankOf("Private Equity", "adjusted");
    var pe = f2rows.filter(function (r) { return r.pe; })[0];
    document.getElementById("fig2-text").textContent =
      "Private equity ranks " + ordinal(rRaw) + " of " + n + " on raw averages (" + pe.raw.toFixed(2) +
      ") and " + ordinal(rAdj) + " of " + n + " after adjusting for country and industry (" +
      pe.adjusted.toFixed(2) + "). PE firms are well managed, but part of their lead comes from where they operate.";
  }
  function fig2Table() {
    var t = document.getElementById("fig2-table");
    t.replaceChildren();
    var thead = t.createTHead().insertRow();
    ["Owner", "Raw", "Adjusted", "Interviews"].forEach(function (h) {
      var th = document.createElement("th"); th.textContent = h; thead.appendChild(th);
    });
    var tb = t.createTBody();
    f2rows.forEach(function (r) {
      var tr = tb.insertRow();
      [r.name, r.raw.toFixed(2), r.adjusted.toFixed(2), r.n.toLocaleString("en-US")].forEach(function (c) {
        tr.insertCell().textContent = c;
      });
    });
  }
  var f2buttons = Array.prototype.slice.call(document.querySelectorAll("[data-fig2]"));
  f2buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      fig2Mode = b.dataset.fig2; setPressed(f2buttons, b); drawFig2();
    });
  });

  // =====================================================================
  // Figure 1: score distributions (density lines with toggles)
  // =====================================================================
  var F1 = D.fig1;
  var F1CLS = ["pe", "g1", "g2", "g3"]; // PE accent; other groups grey, told apart by dash pattern
  var f1on = F1.series.map(function (s, i) { return i === 0 || i === 3; }); // PE and all except PE
  function f1Legend() {
    var box = document.getElementById("fig1-legend");
    box.replaceChildren();
    F1.series.forEach(function (s, i) {
      var lab = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = f1on[i];
      cb.addEventListener("change", function () { f1on[i] = cb.checked; drawFig1(); });
      var k = document.createElement("span");
      k.className = "key " + F1CLS[i];
      lab.appendChild(cb); lab.appendChild(k);
      lab.appendChild(document.createTextNode(s.name));
      box.appendChild(lab);
    });
  }
  function drawFig1() {
    var box = document.getElementById("fig1");
    var W = box.clientWidth;
    var H = Math.round(Math.min(360, Math.max(230, W * 0.42)));
    var left = 40, right = 10, top = 10, bottom = 40;
    var ymax = 0;
    F1.series.forEach(function (s) { s.y.forEach(function (v) { if (v > ymax) ymax = v; }); });
    ymax = Math.ceil(ymax * 10) / 10;
    var x = scale(1, 5, left, W - right), y = scale(0, ymax, H - bottom, top);
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Density curves of management scores by owner type" });
    for (var t = 0; t <= ymax + 1e-9; t += 0.2) {
      svgEl("line", { x1: left, x2: W - right, y1: y(t), y2: y(t), class: "grid" }, svg);
      svgText(svg, left - 6, y(t) + 4, t.toFixed(1), { class: "tick", "text-anchor": "end" });
    }
    for (var s = 1; s <= 5; s++) svgText(svg, x(s), H - bottom + 18, String(s), { class: "tick", "text-anchor": "middle" });
    svgText(svg, (left + W - right) / 2, H - 4, "Management score", { class: "tick", "text-anchor": "middle" });
    svgEl("line", { x1: left, x2: W - right, y1: H - bottom, y2: H - bottom, class: "axis" }, svg);

    F1.series.forEach(function (ser, i) {
      if (!f1on[i]) return;
      var d = ser.y.map(function (v, j) { return (j ? "L" : "M") + x(F1.x[j]).toFixed(1) + "," + y(v).toFixed(1); }).join("");
      svgEl("path", { d: d, class: "line " + F1CLS[i] }, svg);
    });

    var cross = svgEl("line", { y1: top, y2: H - bottom, class: "crosshair", visibility: "hidden" }, svg);
    var hit = svgEl("rect", { x: left, y: top, width: W - right - left, height: H - bottom - top, class: "hit" }, svg);
    function move(e) {
      var rect = svg.getBoundingClientRect();
      var px = (e.clientX - rect.left) * (W / rect.width);
      var j = Math.round((px - left) / (W - right - left) * (F1.x.length - 1));
      j = Math.max(0, Math.min(F1.x.length - 1, j));
      cross.setAttribute("x1", x(F1.x[j])); cross.setAttribute("x2", x(F1.x[j]));
      cross.setAttribute("visibility", "visible");
      var rows = [];
      F1.series.forEach(function (ser, i) {
        if (f1on[i]) rows.push({ cls: F1CLS[i], value: ser.y[j].toFixed(2), label: ser.name });
      });
      showTip(e, "Score " + F1.x[j].toFixed(2), rows);
    }
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerdown", move);
    hit.addEventListener("pointerleave", function () { cross.setAttribute("visibility", "hidden"); hideTip(); });
    box.replaceChildren(svg);
  }

  // =====================================================================
  // Table 2: regression results with a column switch
  // =====================================================================
  var T2 = D.table2;
  var t2Active = 2;
  var colNames = ["(1) No controls", "(2) + Country and industry", "(3) + Firm and survey controls"];
  function drawT2() {
    var t = document.getElementById("t2");
    t.replaceChildren();
    var hr = t.createTHead().insertRow();
    var th0 = document.createElement("th"); th0.textContent = "Owner type (compared with PE)"; hr.appendChild(th0);
    colNames.forEach(function (c, j) {
      var th = document.createElement("th");
      th.textContent = c;
      th.className = j === t2Active ? "active" : "";
      hr.appendChild(th);
    });
    var tb = t.createTBody();
    T2.rows.forEach(function (name, i) {
      var tr = tb.insertRow();
      tr.insertCell().textContent = name;
      T2.cols.forEach(function (col, j) {
        var td = tr.insertCell();
        td.className = j === t2Active ? "active" : "dim";
        td.appendChild(document.createTextNode(num(col.b[i], 3)));
        var se = document.createElement("span");
        se.className = "se";
        se.textContent = "(" + col.se[i].toFixed(3) + ")";
        td.appendChild(se);
      });
    });
    var extra = [
      ["Country and industry dummies", ["No", "Yes", "Yes"]],
      ["Firm and survey controls", ["No", "No", "Yes"]],
      ["Interviews (N)", T2.cols.map(function (c) { return c.N.toLocaleString("en-US"); })],
      ["Adjusted R² (share of variation explained)", T2.cols.map(function (c) { return c.adj_r2.toFixed(3); })]
    ];
    extra.forEach(function (row, k) {
      var tr = tb.insertRow();
      if (k === 0) tr.className = "sep";
      tr.insertCell().textContent = row[0];
      row[1].forEach(function (v, j) {
        var td = tr.insertCell();
        td.className = j === t2Active ? "active" : "dim";
        td.textContent = v;
      });
    });
    var c = T2.cols[t2Active];
    var c1 = T2.cols[0];
    var founder = c.b[0], disp = c.b[3];
    var text = "In column " + (t2Active + 1) + ", founder-owned firms score " + Math.abs(founder).toFixed(3) +
      " standard deviations below PE firms";
    if (t2Active > 0) text += " (down from " + Math.abs(c1.b[0]).toFixed(3) + " without controls)";
    text += ". Firms owned by dispersed shareholders, such as companies listed on a stock exchange, score " +
      Math.abs(disp).toFixed(3) + (disp > 0 ? " above" : " below") + " PE firms" +
      (Math.abs(disp) < 1.96 * c.se[3] ? ", a difference too small to rule out chance." : ".");
    document.getElementById("t2-text").textContent = text;
  }
  var t2buttons = Array.prototype.slice.call(document.querySelectorAll("[data-t2]"));
  t2buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      t2Active = +b.dataset.t2; setPressed(t2buttons, b); drawT2();
    });
  });

  // =====================================================================
  // Extension: coefficient plot with confidence intervals
  // =====================================================================
  var extRows = [
    { id: "A1", g: "A", name: "Pooled comparison, firms interviewed more than once", short: "Pooled comparison, re-interviewed firms" },
    { id: "A2", g: "A", name: "Same firm over time (firm fixed effects)" },
    { id: "A3a", g: "A", name: "Same firm, only firms moving into PE" },
    { id: "A3b", g: "A", name: "Same firm, only firms moving out of PE" },
    { id: "B0", g: "B", name: "Paper's result: all firms, all controls" },
    { id: "B1", g: "B", name: "Developed countries only" },
    { id: "B2", g: "B", name: "Developing countries only" },
    { id: "B3", g: "B", name: "Without firm controls" },
    { id: "B4", g: "B", name: "Latest survey waves only (2013 and 2014)" }
  ];
  var extFilter = "A";
  var groupHead = {
    A: ["Our extension: firms interviewed more than once", "Our extension"],
    B: ["Robustness: the paper's comparison on other samples", "Robustness checks"]
  };
  function drawExt() {
    // build the list of lines: a group heading, then that group's estimates
    var items = [];
    ["A", "B"].forEach(function (g) {
      if (extFilter !== "all" && extFilter !== g) return;
      items.push({ head: groupHead[g] });
      extRows.forEach(function (r) { if (r.g === g) items.push(r); });
    });
    var rows = items.filter(function (it) { return !it.head; });

    var box = document.getElementById("ext");
    var W = box.clientWidth;
    var narrow = W < 520;
    var rowH = narrow ? 58 : 50, headH = 28, top = 2, bottom = 34, left = 6, right = 6;
    var H = top + bottom;
    items.forEach(function (it) { H += it.head ? headH : rowH; });
    var lo = 0, hi = 0;
    rows.forEach(function (r) { lo = Math.min(lo, ext[r.id].ci_low); hi = Math.max(hi, ext[r.id].ci_high); });
    lo = Math.floor(lo * 10) / 10; hi = Math.ceil(hi * 10) / 10;
    var x = scale(lo, hi, left + 8, W - right - 8);
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Estimated PE lead with 95% confidence intervals" });
    var step = (hi - lo) > 0.6 ? 0.2 : 0.1;
    var ticks = [];
    for (var t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) {
      ticks.push(t);
      svgText(svg, x(t), H - bottom + 18, num(Math.round(t * 10) / 10, 1), { class: "tick", "text-anchor": "middle" });
    }
    svgEl("line", { x1: left, x2: W - right, y1: H - bottom, y2: H - bottom, class: "axis" }, svg);

    var y0 = top;
    items.forEach(function (r, i) {
      if (r.head) {
        svgText(svg, left, y0 + 19, r.head[narrow ? 1 : 0], { class: "lab group" });
        y0 += headH;
        return;
      }
      var e = ext[r.id];
      var cy = y0 + rowH - 14;
      var last = i === items.length - 1;
      if (r.id === "A2") svgEl("rect", { x: 0, y: y0 + 1, width: W, height: rowH - 2, rx: 4, class: "rowband" }, svg);
      // gridlines only in the whisker band, so they never cross the row labels
      var gy2 = last ? H - bottom : cy + 10;
      var gy1 = cy - (narrow ? 6 : 10);   // stay clear of the value text above the whisker
      ticks.forEach(function (tk) { svgEl("line", { x1: x(tk), x2: x(tk), y1: gy1, y2: gy2, class: "grid" }, svg); });
      svgEl("line", { x1: x(0), x2: x(0), y1: gy1, y2: gy2, class: "zero" }, svg);
      svgText(svg, left, y0 + 17, narrow && r.short ? r.short : r.name, { class: "lab" + (r.id === "A2" ? " strong" : "") });
      var valStr = num(e.gap, 3) + "  [" + num(e.ci_low, 3) + ", " + num(e.ci_high, 3) + "]";
      if (narrow) svgText(svg, left, y0 + 33, valStr, { class: "val" });
      else svgText(svg, W - right, y0 + 17, valStr, { class: "val", "text-anchor": "end" });
      var hit = svgEl("rect", { x: 0, y: y0, width: W, height: rowH, class: "hit", tabindex: 0,
        "aria-label": r.name + ": " + valStr }, svg);
      var g = svgEl("g", {}, svg);
      svgEl("line", { x1: x(e.ci_low), x2: x(e.ci_high), y1: cy, y2: cy, class: "ci" }, g);
      svgEl("circle", { cx: x(e.gap), cy: cy, r: 6, class: "dot pe" }, g);
      function show(ev) {
        showTip(ev, r.name, [
          { cls: "dotkey pe", value: num(e.gap, 3), label: "estimated PE lead" },
          { value: e.se.toFixed(3), label: "standard error" },
          { value: num(e.ci_low, 3) + " to " + num(e.ci_high, 3), label: "95% interval" },
          { value: e.p.toFixed(3), label: "p-value" },
          { value: e.N.toLocaleString("en-US"), label: "interviews" }
        ]);
      }
      hit.addEventListener("pointermove", show);
      hit.addEventListener("pointerdown", show);
      hit.addEventListener("focus", show);
      hit.addEventListener("pointerleave", hideTip);
      hit.addEventListener("blur", hideTip);
      y0 += rowH;
    });
    box.replaceChildren(svg);
  }
  var extButtons = Array.prototype.slice.call(document.querySelectorAll("[data-ext]"));
  extButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      extFilter = b.dataset.ext; setPressed(extButtons, b); drawExt();
    });
  });


  // =====================================================================
  // Table 2 on the site (Table 3 of the paper): PE lead by area of management
  // =====================================================================
  function drawT3() {
    var T3 = D.table3;
    var t = document.getElementById("t3");
    var hr = t.createTHead().insertRow();
    ["Area of management", "PE lead", "p\u2011value", "Interviews (N)"].forEach(function (h) {
      var th = document.createElement("th"); th.textContent = h; hr.appendChild(th);
    });
    var tb = t.createTBody();
    T3.rows.forEach(function (name, i) {
      var tr = tb.insertRow();
      tr.insertCell().textContent = name;
      var td = tr.insertCell();
      td.appendChild(document.createTextNode(num(T3.b[i], 3)));
      var se = document.createElement("span");
      se.className = "se";
      se.textContent = "(" + T3.se[i].toFixed(3) + ")";
      td.appendChild(se);
      tr.insertCell().textContent = T3.p[i].toFixed(3);
      tr.insertCell().textContent = T3.N[i].toLocaleString("en-US");
    });
  }
  drawT3();

  // ---------- sticky navigation: mark the section in view ----------
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".topnav a[href^='#']:not(.brand)"));
  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.setAttribute("aria-current", a.getAttribute("href") === "#" + en.target.id ? "true" : "false");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) {
      var s = document.querySelector(a.getAttribute("href"));
      if (s) obs.observe(s);
    });
  }

  // ---------- initial render and resize ----------
  function drawAll() { drawFig2(); drawFig1(); drawExt(); }
  fig2Text(); fig2Table(); f1Legend(); drawT2(); drawAll();
  var lastW = window.innerWidth, timer;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(drawAll, 120);
  });
})();
