/* Acer 主题交互：深浅切换、目录高亮、点击烟花。无依赖。 */
(function () {
  "use strict";
  var root = document.documentElement;
  var THEME_COLOR = { light: "#fffefb", dark: "#171513" };

  /* ---------- 深浅色 ---------- */
  function initTheme() {
    var btn = document.querySelector("[data-theme-toggle]");
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var memory = null;
    function stored() {
      try {
        var v = localStorage.getItem("theme");
        if (v === "light" || v === "dark") return v;
      } catch (e) {}
      return memory;
    }
    function system() {
      return mq && mq.matches ? "dark" : "light";
    }
    function apply() {
      var saved = stored();
      var theme = saved || system();
      var dark = theme === "dark";
      root.dataset.theme = theme;
      var meta = document.querySelector('meta[name="color-scheme"]');
      var tc = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", saved || "light dark");
      if (tc) tc.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
      if (!btn) return;
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      var swap = btn.querySelector(".icon-swap");
      if (swap) swap.dataset.state = dark ? "b" : "a";
    }
    apply();
    if (btn) {
      btn.addEventListener("click", function () {
        var current = root.dataset.theme === "dark" ? "dark" : "light";
        var target = current === "dark" ? "light" : "dark";
        var sys = system();
        try {
          if (target === sys) { localStorage.removeItem("theme"); memory = null; }
          else { localStorage.setItem("theme", target); memory = target; }
        } catch (e) {
          memory = target === sys ? null : target;
        }
        apply();
      });
    }
    if (mq) {
      if (mq.addEventListener) mq.addEventListener("change", apply);
      else if (mq.addListener) mq.addListener(apply);
    }
    window.addEventListener("storage", function (e) {
      if (e.key === "theme" || e.key === null) { memory = null; apply(); }
    });
  }

  /* ---------- 目录当前项 ---------- */
  function initToc() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
    if (!links.length) return;
    var items = links.map(function (a) {
      var id = decodeURIComponent((a.getAttribute("href") || "").replace(/^#/, ""));
      var el = id ? document.getElementById(id) : null;
      return el ? { a: a, el: el } : null;
    }).filter(Boolean);
    if (!items.length) return;
    var active = null;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY + 130;
      var current = items[0];
      for (var i = 0; i < items.length; i++) {
        if (items[i].el.getBoundingClientRect().top + window.scrollY <= y) current = items[i];
        else break;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = items[items.length - 1];
      }
      if (current === active) return;
      active = current;
      items.forEach(function (it) {
        it.a.classList.toggle("is-active", it === current);
        if (it === current) it.a.setAttribute("aria-current", "true");
        else it.a.removeAttribute("aria-current");
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
  }

  /* ---------- 点击小烟花 ---------- */
  function initFireworks() {
    var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (reduce && reduce.matches) return;
    if (!document.body || typeof Element.prototype.animate !== "function") return;
    var layer = document.createElement("div");
    layer.className = "fx-fireworks";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    var COLORS = ["#b7472a", "#d96b3b", "#e8a23a", "#e07a5f", "#c94f3d", "#f0b24a"];
    var MAX = 240;
    var active = 0;
    function spawnParticle(x, y, angle) {
      var el = document.createElement("span");
      el.className = "fx-particle";
      var color = COLORS[Math.floor(Math.random() * COLORS.length)];
      var size = 2.6 + Math.random() * 2.4;
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.width = size + "px";
      el.style.height = size + "px";
      el.style.setProperty("--fx-color", color);
      layer.appendChild(el);
      active++;
      var speed = 34 + Math.random() * 76;
      var dx = Math.cos(angle) * speed;
      var dy = Math.sin(angle) * speed - 12;
      var drop = 18 + Math.random() * 22;
      var dur = 620 + Math.random() * 460;
      var anim = el.animate([
        { transform: "translate(-50%, -50%) translate(0px, 0px) scale(1)", opacity: 1 },
        { transform: "translate(-50%, -50%) translate(" + (dx * 0.58) + "px, " + (dy * 0.58 - 5) + "px) scale(0.9)", opacity: 0.9, offset: 0.5 },
        { transform: "translate(-50%, -50%) translate(" + dx + "px, " + (dy + drop) + "px) scale(0.45)", opacity: 0 }
      ], { duration: dur, easing: "cubic-bezier(0.16, 0.8, 0.36, 1)", fill: "forwards" });
      function done() {
        if (!el.parentNode) return;
        el.remove();
        active--;
      }
      anim.onfinish = done;
      anim.oncancel = done;
    }
    function spawnRing(x, y) {
      var el = document.createElement("span");
      el.className = "fx-ring";
      el.style.left = x + "px";
      el.style.top = y + "px";
      layer.appendChild(el);
      var anim = el.animate([
        { transform: "translate(-50%, -50%) scale(0.6)", opacity: 0.55 },
        { transform: "translate(-50%, -50%) scale(7.5)", opacity: 0 }
      ], { duration: 520, easing: "ease-out", fill: "forwards" });
      function done() { if (el.parentNode) el.remove(); }
      anim.onfinish = done;
      anim.oncancel = done;
    }
    function burst(x, y) {
      if (reduce && reduce.matches) return;
      var count = 24 + Math.floor(Math.random() * 6);
      if (active + count > MAX) count = Math.max(0, MAX - active);
      for (var i = 0; i < count; i++) {
        var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        spawnParticle(x, y, angle);
      }
      spawnRing(x, y);
    }
    var touchStart = null;
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") {
        if (e.button === 0) burst(e.clientX, e.clientY);
      } else {
        touchStart = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
      }
    }, { passive: true });
    document.addEventListener("pointerup", function (e) {
      if (!touchStart || e.pointerId !== touchStart.id) return;
      var dx = e.clientX - touchStart.x;
      var dy = e.clientY - touchStart.y;
      if (dx * dx + dy * dy < 100 && Date.now() - touchStart.t < 500) burst(e.clientX, e.clientY);
      touchStart = null;
    }, { passive: true });
    document.addEventListener("pointercancel", function () { touchStart = null; }, { passive: true });
  }

  function boot() {
    initTheme();
    initToc();
    initFireworks();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
