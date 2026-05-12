/* script.js */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Year in footer
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---- Mobile nav toggle
  const nav = $(".nav");
  const navToggle = $(".nav__toggle");
  const navMenu = $("#navMenu");
  const navLinks = $$(".nav__link", navMenu || document);

  const setMenuOpen = (open) => {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navMenu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const firstLink = navMenu.querySelector("a");
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else {
      navToggle.focus({ preventScroll: true });
    }
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.contains("is-open");
      setMenuOpen(!isOpen);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    });

    document.addEventListener("click", (e) => {
      if (!navMenu.classList.contains("is-open")) return;
      const target = e.target;
      if (target instanceof Element) {
        const withinMenu = navMenu.contains(target);
        const withinToggle = navToggle.contains(target);
        if (!withinMenu && !withinToggle) setMenuOpen(false);
      }
    });

    navLinks.forEach((a) => a.addEventListener("click", () => setMenuOpen(false)));
  }

  // ---- Sticky nav background on scroll
  const onScrollNav = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  // ---- Smooth anchor scrolling with header offset
  const headerOffset = () => {
    const header = $(".header");
    if (!header) return 0;
    const rect = header.getBoundingClientRect();
    return Math.round(rect.height);
  };

  const smoothToHash = (hash) => {
    const id = (hash || "").replace("#", "");
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;

    const y = el.getBoundingClientRect().top + window.scrollY - headerOffset() - 12;
    window.scrollTo({ top: y, behavior: prefersReducedMotion ? "auto" : "smooth" });
  };

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const a = t.closest("a[href^='#']");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href === "#") return;
    e.preventDefault();
    history.pushState(null, "", href);
    smoothToHash(href);
  });

  window.addEventListener("load", () => {
    if (location.hash) smoothToHash(location.hash);
  });

  // ---- Active link highlight by section intersection
  const sectionIds = navLinks
    .map((a) => (a.getAttribute("href") || "").trim())
    .filter((h) => h.startsWith("#") && h.length > 1)
    .map((h) => h.slice(1));

  const sections = sectionIds.map((id) => document.getElementById(id)).filter((el) => el);

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    const linkById = new Map(
      navLinks.map((a) => [(a.getAttribute("href") || "").replace("#", ""), a]).filter(([id]) => id)
    );

    const setActive = (id) => {
      navLinks.forEach((a) => a.classList.remove("is-active"));
      const link = linkById.get(id);
      if (link) link.classList.add("is-active");
    };

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
        if (visible && visible.target && visible.target.id) setActive(visible.target.id);
      },
      { root: null, threshold: [0.15, 0.25, 0.4, 0.6], rootMargin: "-20% 0px -60% 0px" }
    );

    sections.forEach((s) => activeObserver.observe(s));
  }

  // ---- Reveal animations + stagger
  const revealEls = $$(".reveal");

  const applyRevealDelay = () => {
    const groups = $$("[data-stagger]");
    groups.forEach((g) => {
      const items = $$(".reveal", g);
      items.forEach((el, idx) => {
        if (!el.dataset.delay) {
          el.style.transitionDelay = `${Math.min(idx * 60, 360)}ms`;
        }
      });
    });

    revealEls.forEach((el) => {
      if (el.dataset.delay) el.style.transitionDelay = `${Number(el.dataset.delay)}ms`;
    });
  };
  applyRevealDelay();

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -10% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // ---- Parallax hero background
  const heroBg = $(".hero__bg");
  const hero = $(".hero");
  const parallax = () => {
    if (!heroBg || !hero) return;
    const rect = hero.getBoundingClientRect();
    const viewH = window.innerHeight || 800;
    const progress = Math.min(1, Math.max(0, (viewH - rect.top) / (viewH + rect.height)));
    const translateY = (progress - 0.5) * 18;
    heroBg.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(1.03)`;
    heroBg.style.backgroundPosition = `center ${50 + (progress - 0.5) * 6}%`;
  };

  if (!prefersReducedMotion) {
    window.addEventListener("scroll", parallax, { passive: true });
    window.addEventListener("resize", parallax);
    parallax();
  }

  // ---- Ambient particles
  const particlesWrap = $("#particles");
  const seedParticles = () => {
    if (!particlesWrap || prefersReducedMotion) return;
    const count = 22;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = `particle${i % 3 === 0 ? " particle--y" : ""}`;
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const s = 4 + Math.random() * 6;
      const d = 6 + Math.random() * 10;
      const delay = Math.random() * 3;
      p.style.left = `${x}%`;
      p.style.top = `${y}%`;
      p.style.width = `${s}px`;
      p.style.height = `${s}px`;
      p.style.animationDuration = `${d}s`;
      p.style.animationDelay = `${delay}s`;
      p.style.opacity = `${0.35 + Math.random() * 0.55}`;
      frag.appendChild(p);
    }
    particlesWrap.appendChild(frag);
  };
  seedParticles();

  // ---- Animated counters
  const counterEls = $$("[data-counter]");

  const formatNumber = (n) => {
    try {
      return new Intl.NumberFormat("en-ZA").format(Math.round(n));
    } catch {
      return String(Math.round(n));
    }
  };

  const animateCounter = (el) => {
    const target = Number(el.dataset.counter || "0");
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const dur = 1100 + Math.min(target, 1200) * 0.2;
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = target * eased;
      el.textContent = `${prefix}${formatNumber(val)}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window && counterEls.length && !prefersReducedMotion) {
    const counterObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          animateCounter(e.target);
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.35 }
    );
    counterEls.forEach((el) => counterObs.observe(el));
  } else {
    counterEls.forEach((el) => {
      const target = Number(el.dataset.counter || "0");
      el.textContent = `${el.dataset.prefix || ""}${formatNumber(target)}${el.dataset.suffix || ""}`;
    });
  }

  // ---- Testimonials slider
  const track = $("#testimonialTrack");
  const btnPrev = $("#prevTestimonial");
  const btnNext = $("#nextTestimonial");

  const slider = (() => {
    if (!track) return null;
    const slides = Array.from(track.children);
    let idx = 0;
    let timer = null;

    const getStep = () => {
      const first = slides[0];
      if (!first) return 0;
      const gap = parseFloat(getComputedStyle(track).gap || "0") || 0;
      return first.getBoundingClientRect().width + gap;
    };

    const clamp = (n) => Math.max(0, Math.min(slides.length - 1, n));

    const go = (n, { announce = true } = {}) => {
      idx = clamp(n);
      const step = getStep();
      track.style.transform = `translate3d(${-idx * step}px, 0, 0)`;
      if (announce) {
        slides.forEach((s, i) => s.setAttribute("aria-hidden", i === idx ? "false" : "true"));
      }
    };

    const next = () => go(idx + 1);
    const prev = () => go(idx - 1);

    const start = () => {
      if (prefersReducedMotion) return;
      stop();
      timer = window.setInterval(() => {
        go(idx + 1 >= slides.length ? 0 : idx + 1, { announce: false });
      }, 5200);
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    const onResize = () => go(idx, { announce: false });

    slides.forEach((s, i) => s.setAttribute("aria-hidden", i === 0 ? "false" : "true"));
    go(0, { announce: false });
    start();

    track.addEventListener("mouseenter", stop);
    track.addEventListener("mouseleave", start);
    track.addEventListener("focusin", stop);
    track.addEventListener("focusout", start);

    window.addEventListener("resize", onResize);

    return { next, prev, go, start, stop };
  })();

  if (btnNext && slider) btnNext.addEventListener("click", slider.next);
  if (btnPrev && slider) btnPrev.addEventListener("click", slider.prev);

  // ---- Form validation + toast
  const form = $("#quoteForm");
  const toast = $("#toast");
  const toastMsg = $("#toastMsg");

  const showToast = (msg) => {
    if (!toast) return;
    if (toastMsg) toastMsg.textContent = msg;
    toast.classList.add("is-show");
    window.setTimeout(() => toast.classList.remove("is-show"), 4200);
  };

  const setFieldError = (name, message) => {
    const err = document.querySelector(`[data-error-for="${CSS.escape(name)}"]`);
    if (err) err.textContent = message || "";
  };

  const validate = (data) => {
    const errors = {};
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const area = String(data.get("area") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (name.length < 2) errors.name = "Please enter your name.";
    if (!phone || phone.replace(/\D/g, "").length < 9) errors.phone = "Please enter a valid phone number.";
    if (area.length < 2) errors.area = "Please enter your area (e.g., Rustenburg North).";
    if (message.length < 10) errors.message = "Please describe the issue (at least 10 characters).";

    return errors;
  };

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const errors = validate(data);

      ["name", "phone", "area", "message"].forEach((k) => setFieldError(k, errors[k]));

      const hasErrors = Object.keys(errors).length > 0;
      if (hasErrors) {
        showToast("Please check the highlighted fields and try again.");
        return;
      }

      const urgent = data.get("urgent") ? true : false;
      const name = String(data.get("name") || "").trim();
      const phone = String(data.get("phone") || "").trim();
      const area = String(data.get("area") || "").trim();
      const message = String(data.get("message") || "").trim();

      const text = [
        `Hi Freedom Electrical Services,`,
        urgent ? `URGENT (24/7):` : `Quote request:`,
        ``,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Area: ${area}`,
        ``,
        message
      ].join("\n");

      const waUrl = `https://wa.me/27626346380?text=${encodeURIComponent(text)}`;

      showToast("Thanks — opening WhatsApp to send your request.");
      form.reset();
      window.open(waUrl, "_blank", "noopener");
    });
  }
})();
