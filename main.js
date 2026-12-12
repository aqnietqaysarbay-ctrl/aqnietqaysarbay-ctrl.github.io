// Kaisarbay Magazine — scroll scenes. Without JS every scene shows its final state.
// 1) Cover: the red word after "builds" changes every few seconds.
// 2) Velocity rows: two lines of type slide with scroll; scrolling faster skews them.
// 3) Expanding spread: a small framed photo grows to fill the screen, then the text appears.
// 4) Project spreads stack on top of each other; the one underneath shrinks and darkens.
// 5) Strips: the photo is cut in three and each strip turns into a page as you scroll.
// 6) Reveal on scroll + current section in the nav.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let vh = innerHeight;
  addEventListener("resize", () => { vh = innerHeight; }, { passive: true });

  // ---------- 1) morphing word ----------
  const morph = document.getElementById("morph");
  if (morph && !reduce) {
    const words = {
      ru: ["бэкенд", "REST API", "фронтенд", "весь стек"],
      kk: ["бэкенд", "REST API", "фронтенд", "бүкіл стек"],
    }[document.documentElement.lang] || ["the back end", "REST APIs", "the front end", "the whole stack"];
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const old = morph.firstElementChild;
      old.classList.add("out");
      setTimeout(() => {
        i = (i + 1) % words.length;
        const w = document.createElement("span");
        w.className = "morph__word in";
        w.textContent = words[i];
        morph.replaceChildren(w);
      }, 330);
    }, 2600);
  }

  // ---------- scroll-linked scenes ----------
  const velRows = [...document.querySelectorAll("[data-vel]")].map((row) => ({
    el: row.firstElementChild, dir: +row.dataset.vel, x: 0, w: 0,
  }));
  const exp = document.querySelector("[data-exp]");
  const spreads = [...document.querySelectorAll("[data-spread]")];
  const strips = document.querySelector("[data-strips]");
  const stripEls = strips ? [...strips.querySelectorAll(".strip")] : [];
  const sticky = matchMedia("(min-width: 900px) and (min-height: 680px)");
  const stripMode = matchMedia("(min-width: 761px)");

  const measure = () => velRows.forEach((r) => { r.w = r.el.scrollWidth / 2; });
  measure();
  addEventListener("resize", measure, { passive: true });
  document.fonts && document.fonts.ready.then(measure);

  let lastY = scrollY, vel = 0, t0 = performance.now();

  function frame(now) {
    const dt = Math.min(64, now - t0); t0 = now;
    const y = scrollY;
    const dy = y - lastY; lastY = y;
    vel += (dy - vel) * 0.12;

    // 2) velocity rows
    if (!reduce) {
      velRows.forEach((r) => {
        if (!r.w) return;
        r.x += r.dir * (dt * 0.05 + Math.abs(dy) * 0.9);
        r.x = ((r.x % r.w) + r.w) % r.w;
        const skew = clamp(vel * 0.25, -10, 10);
        r.el.style.transform = `translate3d(${-r.x}px,0,0) skewX(${-skew * r.dir}deg)`;
      });
    }

    // 3) expanding spread
    if (exp) {
      const r = exp.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      const e = ease(clamp(p / 0.6));
      const s = exp.style;
      s.setProperty("--iy", `${(1 - e) * 22}%`);
      s.setProperty("--ix", `${(1 - e) * (innerWidth < 700 ? 12 : 30)}%`);
      s.setProperty("--rr", `${(1 - e) * 6}px`);
      s.setProperty("--zs", (1.25 - e * 0.25).toFixed(3));
      s.setProperty("--ov", clamp((p - 0.5) / 0.25).toFixed(3));
      s.setProperty("--tt", clamp(1 - p * 2.4).toFixed(3));
      s.setProperty("--ts", (1 + p * 0.6).toFixed(3));
    }

    // 4) stacked spreads
    if (sticky.matches && !reduce) {
      spreads.forEach((sp, i) => {
        const next = spreads[i + 1];
        if (!next) return;
        const nt = next.getBoundingClientRect().top;
        const top = sp.getBoundingClientRect().top;
        const k = clamp((vh - nt) / (vh - top));
        sp.style.setProperty("--s", (1 - k * 0.06).toFixed(4));
        sp.style.setProperty("--dim", (k * 0.5).toFixed(3));
      });
    }

    // 5) strips
    if (strips && stripMode.matches) {
      const r = strips.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      stripEls.forEach((el, i) => el.classList.toggle("on", p > 0.12 + i * 0.25));
    }

    raf = requestAnimationFrame(frame);
  }
  let raf = requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { t0 = performance.now(); raf = requestAnimationFrame(frame); }
  });

  // strips on small screens: each turns on when it scrolls in
  if (stripEls.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!stripMode.matches && e.isIntersecting) e.target.classList.add("on");
    }), { threshold: 0.45 });
    stripEls.forEach((el) => io.observe(el));
  }

  // ---------- 6) reveal + nav ----------
  if ("IntersectionObserver" in window && !reduce) {
    const els = document.querySelectorAll(".sechead, .about__main > *, .portrait, .fi, .contact > *:not(.run), .more, .cs-body > *, .stats li");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => {
      if (el.getBoundingClientRect().top > vh) { el.classList.add("rv"); io.observe(el); }
    });
  }

  const links = [...document.querySelectorAll(".nav__links a[href^='#']")];
  const secs = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (secs.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("is-on", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => io.observe(s));
  }
})();

// Metal stars that drift and turn while you scroll (each has data-drift = speed, data-spin = direction).
(() => {
  const stars = [...document.querySelectorAll("[data-drift]")];
  if (!stars.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = innerHeight;
    for (const el of stars) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const d = Math.max(-500, Math.min(500, r.top + r.height / 2 - vh / 2));   // distance of the section from the screen centre, capped
      el.style.translate = `0 ${(d * +el.dataset.drift).toFixed(1)}px`;
      el.style.rotate = `${(d * 0.25 * +el.dataset.spin).toFixed(1)}deg`;
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
})();
