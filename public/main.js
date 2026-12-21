(function () {
  document.documentElement.classList.add("js");

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* Nav: border on scroll, mobile menu */
  var nav = document.getElementById("nav");
  var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var menuBtn = document.getElementById("menuBtn");
  var navLinks = document.getElementById("navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.textContent = open ? "✕" : "☰";
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { navLinks.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.textContent = "☰"; }
    });
  }

  /* Filters (projects and blog pages) */
  document.querySelectorAll("[data-filters]").forEach(function (group) {
    var target = document.querySelector(group.dataset.filters);
    if (!target) return;
    group.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      group.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b === btn); });
      var f = btn.dataset.filter;
      target.querySelectorAll("[data-tags]").forEach(function (item) {
        item.hidden = f !== "all" && item.dataset.tags.split(" ").indexOf(f) === -1;
      });
    });
  });

  if (!("IntersectionObserver" in window)) {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    return;
  }

  /* Reveal on scroll, small stagger for siblings */
  var revealer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("reveal"); });
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 70 + "ms";
      el.classList.add("in");
      revealer.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  document.querySelectorAll(".reveal").forEach(function (el) { revealer.observe(el); });

  /* Count up numbers */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var counter = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, end = +el.dataset.count, t0 = null, dur = 1100;
      counter.unobserve(el);
      if (reduce || end < 2) return;
      var step = function (t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach(function (el) { counter.observe(el); });

  /* Highlight in-page links (home nav and resume contents) for the section in view */
  var links = {};
  document.querySelectorAll('.nav-links a[href^="#"], .toc a[href^="#"]').forEach(function (a) {
    var id = a.getAttribute("href").slice(1);
    (links[id] = links[id] || []).push(a);
  });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting || !links[e.target.id]) return;
      Object.keys(links).forEach(function (k) { links[k].forEach(function (a) { a.classList.remove("active"); }); });
      links[e.target.id].forEach(function (a) { a.classList.add("active"); });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
})();
