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

  function boot() {
    initTheme();
    initAccordions();
    initToc();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
