/* Study BFA — prestige layer: motion only, never content. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window)) return;
  doc.classList.add("lx-js");

  // header shadow once the page scrolls
  var header = document.querySelector("body > header");
  if (header) {
    var onScroll = function () { header.classList.toggle("lx-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // staggered entry for course cards in the visible semester panel
  function indexCourses() {
    document.querySelectorAll(".courses").forEach(function (grid) {
      Array.prototype.forEach.call(grid.querySelectorAll(".course"), function (c, i) {
        c.style.setProperty("--lx-i", String(i));
      });
    });
  }
  indexCourses();

  // scroll reveal (only below the fold, so nothing visible ever blinks)
  if (!reduce) {
    var sel = [".study-semester-heading", ".study-semester-picker", ".semester-heading", ".semester-list-head",
      ".semester-courses .course", ".panel", ".links .link", ".note", ".sb-quality-footer", ".concept-extra"].join(",");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("lx-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    var vh = window.innerHeight;
    document.querySelectorAll(sel).forEach(function (el, i) {
      if (el.getBoundingClientRect().top < vh * 0.92) return;
      el.setAttribute("data-lx-reveal", "");
      el.style.setProperty("--lx-d", (i % 4) * 0.07 + "s");
      io.observe(el);
    });
    // safety net: reveal everything after 4s whatever happens
    setTimeout(function () {
      document.querySelectorAll("[data-lx-reveal]").forEach(function (el) { el.classList.add("lx-in"); });
    }, 4000);
  }

  // pointer spotlight on cards and the home hero
  if (!reduce && window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", function (e) {
      var t = e.target.closest && e.target.closest(".course, .study-semester-choice");
      if (t) {
        var r = t.getBoundingClientRect();
        t.style.setProperty("--lx-px", (e.clientX - r.left) + "px");
        t.style.setProperty("--lx-py", (e.clientY - r.top) + "px");
      }
      var hero = e.target.closest && e.target.closest("body.academy-home .hero");
      if (hero) {
        var h = hero.getBoundingClientRect();
        hero.style.setProperty("--lx-mx", ((e.clientX - h.left) / h.width * 100).toFixed(1) + "%");
        hero.style.setProperty("--lx-my", ((e.clientY - h.top) / h.height * 100).toFixed(1) + "%");
      }
    }, { passive: true });
  }

  // re-index when the semester picker swaps panels
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".study-semester-choice")) setTimeout(indexCourses, 0);
  });
})();
