/* MP-OWNER-MARKER:6e78a41e3bb9b320 :: Owner: Manav Tyagi (Manav Portfolio) · Domain: manavportfolio.in · Contact: contact@manavportfolio.in · Personal property, education and inspiration viewing only; reuse requires prior written permission. Do not remove this marker. */
/* Wallora effects - micro-interactions ported from React Bits (vanilla, no
   framework): Noise (static film grain), BlurText, CountUp, Magnet,
   WarmTooltip and PulseHeart. The upstream React sources live in
   skills/react-bits/references/src/content/; each port keeps the upstream
   feel but drops what a phone PWA does not need (animated grain, rolling
   digit columns, tooltip groups). Exposed as window.WalloraEffects. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var finePointer = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;
  function reduced() { return Boolean(reduceMotion && reduceMotion.matches); }
  function canHover() { return Boolean(finePointer && finePointer.matches); }
  function byId(id) { return document.getElementById(id); }

  /* ---------- Noise: one static, seeded grain tile ---------- */
  function paintNoise() {
    var shell = byId("appShell");
    if (!shell || document.querySelector(".noise-layer")) return;
    var tile = 256;
    var state = 1013904223; /* same seed as upstream Noise */
    function random() {
      state = (state + 0x6d2b79f5) | 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var canvas = document.createElement("canvas");
    canvas.width = tile;
    canvas.height = tile;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var image = ctx.createImageData(tile, tile);
    var data = image.data;
    var range = 0.5 + 0.6 * 1.1; /* upstream: 0.5 + contrast * 1.1 */
    for (var i = 0; i < data.length; i += 4) {
      var v = Math.min(1, Math.max(0, 0.5 + (random() + random() - 1) * range)) * 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    var layer = document.createElement("div");
    layer.className = "noise-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.style.backgroundImage = 'url("' + canvas.toDataURL() + '")';
    shell.appendChild(layer);
  }

  /* ---------- BlurText: words blur in with a stagger ---------- */
  function splitWords(root) {
    if (root.dataset.blurReady) return;
    var index = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var span = document.createElement("span");
            span.className = "blur-word";
            span.style.setProperty("--i", String(index++));
            span.textContent = part;
            frag.appendChild(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(root);
    root.classList.add("blur-text");
    root.dataset.blurReady = "1";
  }
  function blurText(root) {
    if (!root || reduced()) return;
    splitWords(root);
    root.classList.remove("is-in");
    void root.offsetWidth; /* restart the transition */
    requestAnimationFrame(function () { root.classList.add("is-in"); });
  }

  /* ---------- CountUp: rAF number animation ---------- */
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el, to, opts) {
    if (!el) return;
    opts = opts || {};
    to = Number(to) || 0;
    var from = el.dataset.countValue !== undefined ? Number(el.dataset.countValue) : (opts.from || 0);
    if (isNaN(from)) from = opts.from || 0;
    el.dataset.countValue = String(to);
    var suffix = opts.suffix || "";
    var format = opts.format || function (v) { return Math.round(v).toLocaleString(); };
    if (reduced() || from === to) {
      el.textContent = format(to) + suffix;
      return;
    }
    if (el._countRaf) cancelAnimationFrame(el._countRaf);
    var start = performance.now();
    var duration = opts.duration || 700;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      el.textContent = format(from + (to - from) * easeOut(t)) + suffix;
      if (t < 1) el._countRaf = requestAnimationFrame(frame);
      else { el._countRaf = 0; el.textContent = format(to) + suffix; }
    }
    el._countRaf = requestAnimationFrame(frame);
  }

  /* ---------- Magnet: CTA leans toward the pointer ---------- */
  function magnet(el) {
    if (!el || !canHover() || reduced()) return;
    var PAD = 90, STRENGTH = 6, MAX = 6, K = 170, D = 16;
    var pointer = null;
    var cur = { x: 0, y: 0 };
    var vel = { x: 0, y: 0 };
    var raf = 0;
    var last = 0;
    function smooth(edge0, edge1, v) {
      var t = Math.min(1, Math.max(0, (v - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      var rect = el.getBoundingClientRect();
      var target = { x: 0, y: 0 };
      if (pointer) {
        var dx = pointer.x - (rect.left + rect.width / 2);
        var dy = pointer.y - (rect.top + rect.height / 2);
        var outside = Math.hypot(Math.max(0, Math.abs(dx) - rect.width / 2), Math.max(0, Math.abs(dy) - rect.height / 2));
        if (outside <= PAD) {
          var pull = 1 - smooth(PAD * 0.5, PAD, outside);
          target.x = (dx / STRENGTH) * pull;
          target.y = (dy / STRENGTH) * pull;
          var len = Math.hypot(target.x, target.y);
          if (len > MAX) { target.x *= MAX / len; target.y *= MAX / len; }
        }
      }
      var resting = true;
      ["x", "y"].forEach(function (k) {
        var force = K * (target[k] - cur[k]) - D * vel[k];
        vel[k] += force * dt;
        cur[k] += vel[k] * dt;
        if (Math.abs(target[k] - cur[k]) > 0.05 || Math.abs(vel[k]) > 0.05) resting = false;
      });
      el.style.transform = Math.abs(cur.x) > 0.01 || Math.abs(cur.y) > 0.01
        ? "translate3d(" + cur.x.toFixed(2) + "px, " + cur.y.toFixed(2) + "px, 0)"
        : "";
      if (!resting) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    }, { passive: true });
    window.addEventListener("blur", function () { pointer = null; wake(); });
  }

  /* ---------- WarmTooltip: for icon-only buttons ---------- */
  function initTooltips() {
    if (!canHover()) return;
    var tip = null;
    var showTimer = 0;
    var warmUntil = 0;
    var current = null;
    function ensure() {
      if (tip) return tip;
      tip = document.createElement("div");
      tip.className = "warm-tip";
      tip.setAttribute("aria-hidden", "true");
      tip.innerHTML = '<span class="warm-tip__box"></span><span class="warm-tip__text"></span>';
      document.body.appendChild(tip);
      return tip;
    }
    function place(trigger) {
      var el = ensure();
      var label = trigger.getAttribute("aria-label");
      if (!label) return;
      el.querySelector(".warm-tip__text").textContent = label;
      el.classList.remove("is-open");
      el.style.visibility = "hidden";
      el.style.left = "0px";
      el.style.top = "0px";
      var tw = el.offsetWidth;
      var th = el.offsetHeight;
      var rect = trigger.getBoundingClientRect();
      var x = rect.left + rect.width / 2 - tw / 2;
      var y = rect.top - th - 10;
      var side = "top";
      if (y < 8) { y = rect.bottom + 10; side = "bottom"; }
      x = Math.min(Math.max(8, x), window.innerWidth - tw - 8);
      el.dataset.side = side;
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.visibility = "";
      requestAnimationFrame(function () { el.classList.add("is-open"); });
    }
    function hide() {
      clearTimeout(showTimer);
      if (tip) tip.classList.remove("is-open");
      current = null;
      warmUntil = Date.now() + 500;
    }
    function iconOnly(btn) {
      return btn.textContent.trim() === "";
    }
    document.addEventListener("pointerover", function (e) {
      var btn = e.target.closest && e.target.closest("button[aria-label]");
      if (!btn || !iconOnly(btn) || btn === current) return;
      clearTimeout(showTimer);
      current = btn;
      var delay = Date.now() < warmUntil ? 0 : 350;
      showTimer = setTimeout(function () { if (current === btn) place(btn); }, delay);
    });
    document.addEventListener("pointerout", function (e) {
      var btn = e.target.closest && e.target.closest("button[aria-label]");
      if (btn && btn === current) hide();
    });
    document.addEventListener("pointerdown", hide, true);
    window.addEventListener("scroll", hide, true);
  }

  /* ---------- PulseHeart: the like button swells ---------- */
  function pulseLike(btn) {
    if (!btn || reduced()) return;
    btn.classList.remove("is-pulsing");
    void btn.offsetWidth;
    btn.classList.add("is-pulsing");
    setTimeout(function () { btn.classList.remove("is-pulsing"); }, 620);
  }

  window.WalloraEffects = {
    blurText: blurText,
    countUp: countUp,
    pulseLike: pulseLike
  };

  paintNoise();
  initTooltips();
  magnet(byId("introExplore"));
  magnet(byId("detailDownload"));
  var intro = byId("intro");
  if (intro && !intro.classList.contains("intro-gone")) {
    blurText(document.querySelector(".intro-title"));
    document.querySelectorAll("[data-count]").forEach(function (el) {
      countUp(el, parseInt(el.textContent, 10) || 0, { from: 0, duration: 1100 });
    });
  }
})();
