// Small enhancements: the hero sorter (one pass, with Pause and Replay), the
// pipeline that plays once, brief counters, comparison dots and score bars
// that grow into view, model cards that rise in, and the current section
// marked in the header and in the "How we work" contents. Everything here is
// optional: without it the page shows the finished, static state.
"use strict";
(function () {
  var root = document.documentElement;
  window.pmReady = true;
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if (reduce && reduce.addEventListener) {
    reduce.addEventListener("change", function () { if (reduce.matches) root.classList.remove("motion"); });
  }
  function motion() { return root.classList.contains("motion"); }
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function restart(el) { el.classList.add("reset"); void el.offsetWidth; el.classList.remove("reset"); }

  var hasIO = "IntersectionObserver" in window;
  function whenSeen(els, threshold, fn) {
    if (!hasIO) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); }
      });
    }, { threshold: threshold });
    els.forEach(function (el) { io.observe(el); });
  }

  // Hero sorter: CSS plays it once; this button pauses, resumes and replays it.
  var sorter = document.querySelector(".sorter");
  if (sorter && motion()) {
    var ctl = sorter.querySelector(".sorter-ctl");
    var state;
    var setState = function (s) {
      state = s;
      ctl.textContent = s === "playing" ? "Pause" : s === "paused" ? "Resume" : "Replay";
      sorter.classList.toggle("paused", s === "paused");
    };
    setState("playing");
    ctl.classList.add("on");
    ctl.addEventListener("click", function () {
      if (state === "playing") setState("paused");
      else if (state === "paused") setState("playing");
      else { restart(sorter); setState("playing"); }
    });
    sorter.addEventListener("animationend", function (e) {
      if (e.animationName === "sort-hit-last") setState("ended");
    });
  }

  // Pipeline: paused on its first frame until seen, then plays once.
  var pipe = document.querySelector(".pipeline");
  if (pipe && motion()) {
    var replay = pipe.querySelector(".pipe-replay");
    whenSeen([pipe], 0.3, function () { pipe.classList.add("play"); });
    if (replay) {
      replay.classList.add("on");
      replay.addEventListener("click", function () { restart(pipe); pipe.classList.add("play"); });
    }
  }

  // Counters: reserve the final width, then count up once in half a second.
  all("[data-count]").forEach(function (el) {
    if (!motion()) return;
    var final = el.textContent;
    el.style.minWidth = el.getBoundingClientRect().width + "px";
    el.textContent = "0";
    el.classList.add("ready");
    whenSeen([el], 0.6, function () {
      var target = Number(el.getAttribute("data-count"));
      var start = null;
      function step(t) {
        if (start === null) start = t;
        var p = Math.min(1, (t - start) / 500);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = p < 1 ? Math.round(target * eased).toLocaleString("en-US") : final;
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    });
  });

  // Comparison dot plot, meters, split bars and tables with score bars.
  if (motion()) {
    whenSeen(all(".dots, .meters, .split, .grow"), 0.15, function (el) { el.classList.add("in"); });
  }

  // Model cards: staggered rise. models.js may swap the cards for an identical
  // copy from models.json; the new nodes keep the state of the old ones.
  var list = document.getElementById("model-list");
  if (list && motion()) {
    var seen = {};
    var watch = function () {
      var cards = all(".model", list);
      cards.forEach(function (c, i) {
        c.style.setProperty("--k", i);
        if (seen[c.id]) c.classList.add("in");
      });
      whenSeen(cards.filter(function (c) { return !seen[c.id]; }), 0.12, function (c) {
        seen[c.id] = true;
        c.classList.add("in");
      });
    };
    watch();
    if ("MutationObserver" in window) {
      new MutationObserver(watch).observe(list, { childList: true });
    }
  }

  // Header: mark the section being read; on phones keep that link in view
  // inside the row of links (the row scrolls sideways, the page does not move).
  var nav = document.querySelector("header.site nav");
  if (nav && hasIO) {
    var links = {};
    all('a[href^="#"]', nav).forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var current = null;
    var setActive = function (id) {
      if (id === current) return;
      current = id;
      Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", k === id); });
      var a = id && links[id];
      if (a && nav.scrollWidth > nav.clientWidth) {
        var left = a.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft - 16;
        nav.scrollTo({ left: left, behavior: motion() ? "smooth" : "auto" });
      }
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var id = e.target.getAttribute("aria-labelledby");
        if (e.isIntersecting) setActive(id);
        else if (current === id) setActive(null);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) {
      var sec = document.querySelector('section[aria-labelledby="' + id + '"]');
      if (sec) spy.observe(sec);
    });
  }

  // Contents on "How we work": mark the section being read.
  var toc = document.querySelector(".toc");
  if (toc && hasIO) {
    var tlinks = {};
    all('a[href^="#"]', toc).forEach(function (a) { tlinks[a.getAttribute("href").slice(1)] = a; });
    var tspy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(tlinks).forEach(function (id) {
          tlinks[id].classList.toggle("current", id === e.target.id);
        });
      });
    }, { rootMargin: "0px 0px -70% 0px" });
    Object.keys(tlinks).forEach(function (id) {
      var h = document.getElementById(id);
      if (h) tspy.observe(h);
    });
  }
})();
