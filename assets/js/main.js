/* Acer 主题交互：深浅切换、目录手风琴、目录高亮。无依赖。 */
(function () {
  "use strict";
  var root = document.documentElement;
  var THEME_COLOR = { light: "#fffefb", dark: "#171513" };

  /* ---------- 深浅色 ---------- */
  function initTheme() {
    var btn = document.querySelector("[data-theme-toggle]");
    function sync() {
      var dark = root.dataset.theme === "dark";
      var meta = document.querySelector('meta[name="color-scheme"]');
      var tc = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "dark" : "light");
      if (tc) tc.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
      if (!btn) return;
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      var swap = btn.querySelector(".icon-swap");
      if (swap) swap.dataset.state = dark ? "b" : "a";
    }
    sync();
    if (btn) {
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
        sync();
      });
    }
  }

  /* ---------- 目录手风琴（窄屏） ---------- */
  function initAccordions() {
    document.querySelectorAll("[data-toc-acc]").forEach(function (acc) {
      var head = acc.querySelector(".t-acc-head");
      var panel = acc.querySelector(".t-acc-panel");
      if (!head || !panel) return;
      function set(open) {
        acc.dataset.open = open ? "true" : "false";
        head.setAttribute("aria-expanded", open ? "true" : "false");
        panel.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
      }
      set(false);
      head.addEventListener("click", function () {
        set(acc.dataset.open !== "true");
      });
      window.addEventListener("resize", function () {
        if (acc.dataset.open === "true") panel.style.maxHeight = panel.scrollHeight + "px";
      });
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
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = document.createElement("canvas");
    if (!canvas.getContext) return;
    canvas.className = "fx-fireworks";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var w = 0, h = 0, dpr = 1;
    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    var particles = [];
    var flashes = [];
    var running = false;
    var last = 0;
    var COLORS = ["#b7472a", "#d96b3b", "#e8a23a", "#e07a5f", "#c94f3d", "#f0b24a"];
    function burst(x, y) {
      var count = 24 + Math.floor(Math.random() * 6);
      for (var i = 0; i < count; i++) {
        var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        var speed = 1.2 + Math.random() * 3.0;
        particles.push({
          x: x, y: y, px: x, py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          life: 1,
          decay: 0.014 + Math.random() * 0.014,
          size: 1.4 + Math.random() * 1.3,
          color: COLORS[Math.floor(Math.random() * COLORS.length)]
        });
      }
      flashes.push({ x: x, y: y, life: 1 });
      if (particles.length > 240) particles.splice(0, particles.length - 240);
      if (!running) {
        running = true;
        last = performance.now();
        window.requestAnimationFrame(frame);
      }
    }
    function frame(now) {
      var dt = Math.min((now - last) / 16.667, 2.5);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      for (var j = flashes.length - 1; j >= 0; j--) {
        var f = flashes[j];
        f.life -= 0.09 * dt;
        if (f.life <= 0) {
          flashes.splice(j, 1);
          continue;
        }
        ctx.globalAlpha = f.life * 0.55;
        ctx.strokeStyle = "#e07a5f";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 3 + (1 - f.life) * 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= Math.pow(0.985, dt);
        p.vy = p.vy * Math.pow(0.985, dt) + 0.035 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        var alpha = Math.max(0, Math.min(1, p.life));
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
      ctx.globalAlpha = 1;
      if (particles.length || flashes.length) window.requestAnimationFrame(frame);
      else {
        running = false;
        ctx.clearRect(0, 0, w, h);
      }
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
    initAccordions();
    initToc();
    initFireworks();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
