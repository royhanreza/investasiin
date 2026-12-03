/* ==========================================================================
   InvestasiIN Redesign — Pure Vanilla JavaScript (Zero Dependencies)
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Sticky Header State + Active Section Highlight
     ------------------------------------------------------------------------ */
  const header = document.getElementById("siteHeader");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateHeaderOnScroll() {
    if (!header) return;
    if (window.scrollY > 36) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }

    // Highlight current section link gently
    const scrollPos = window.scrollY + 140;
    let activeId = "";
    for (const sec of sections) {
      if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
        activeId = "#" + sec.id;
        break;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === activeId);
    });
  }

  window.addEventListener("scroll", updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer (Accessible)
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function setMenuOpen(isOpen) {
    if (!menuToggle || !mobileDrawer || !header) return;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Tutup menu navigasi" : "Buka menu navigasi");
    mobileDrawer.classList.toggle("is-open", isOpen);
    mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    header.classList.toggle("is-menu-open", isOpen);
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const currentlyOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyOpen);
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Hero Background Video Controls + Prefers-Reduced-Motion
     ------------------------------------------------------------------------ */
  const heroVideo = document.getElementById("heroVideo");
  const videoToggleBtn = document.getElementById("videoToggleBtn");

  function syncVideoButton(isPaused) {
    if (!videoToggleBtn) return;
    videoToggleBtn.classList.toggle("is-paused", isPaused);
    videoToggleBtn.setAttribute("aria-pressed", String(isPaused));
    videoToggleBtn.setAttribute("aria-label", isPaused ? "Putar video latar" : "Jeda video latar");
    videoToggleBtn.setAttribute("title", isPaused ? "Putar video" : "Jeda video");
  }

  if (heroVideo && videoToggleBtn) {
    heroVideo.addEventListener("play", () => syncVideoButton(false));
    heroVideo.addEventListener("pause", () => syncVideoButton(true));

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      heroVideo.pause();
      syncVideoButton(true);
    } else {
      const playAttempt = heroVideo.play();
      if (playAttempt && typeof playAttempt.catch === "function") {
        playAttempt.catch(() => {
          syncVideoButton(true);
        });
      }
    }

    videoToggleBtn.addEventListener("click", () => {
      if (heroVideo.paused) {
        syncVideoButton(false);
        const playPromise = heroVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => syncVideoButton(true));
        }
      } else {
        heroVideo.pause();
        syncVideoButton(true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3B. Feature Carousel Navigation + Step App Mockup Switcher
     ------------------------------------------------------------------------ */
  const featureTrack = document.getElementById("featureCarouselTrack");
  const featurePrevBtn = document.getElementById("featurePrevBtn");
  const featureNextBtn = document.getElementById("featureNextBtn");

  if (featureTrack && featurePrevBtn && featureNextBtn) {
    function getSlideStep() {
      const firstSlide = featureTrack.querySelector(".feature-slide");
      return firstSlide ? firstSlide.getBoundingClientRect().width + 24 : 380;
    }

    function syncCarouselButtons() {
      const maxScroll = featureTrack.scrollWidth - featureTrack.clientWidth;
      featurePrevBtn.disabled = featureTrack.scrollLeft <= 4;
      featureNextBtn.disabled = featureTrack.scrollLeft >= maxScroll - 4;
    }

    featurePrevBtn.addEventListener("click", () => {
      featureTrack.scrollBy({ left: -getSlideStep(), behavior: "smooth" });
    });

    featureNextBtn.addEventListener("click", () => {
      featureTrack.scrollBy({ left: getSlideStep(), behavior: "smooth" });
    });

    featureTrack.addEventListener("scroll", syncCarouselButtons, { passive: true });
    window.addEventListener("resize", syncCarouselButtons, { passive: true });
    syncCarouselButtons();
  }

  function initScreenSwitcher(tabSelector, tabAttr, viewSelector, viewAttr) {
    const tabs = Array.from(document.querySelectorAll(tabSelector));
    const views = Array.from(document.querySelectorAll(viewSelector));
    if (!tabs.length || !views.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.getAttribute(tabAttr);
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        views.forEach((view) => {
          view.classList.toggle("is-active", view.getAttribute(viewAttr) === target);
        });
      });
    });
  }

  initScreenSwitcher(
    "[data-step-screen]",
    "data-step-screen",
    "[data-step-view]",
    "data-step-view"
  );

  /* ------------------------------------------------------------------------
     4. CSR Movement Interactive Theme Selector (All 8 Official Themes)
     ------------------------------------------------------------------------ */
  const CSR_DATA = {
    pemberdayaan: {
      tag: "Program Peduli 01 / 08",
      title: "Pemberdayaan Masyarakat",
      desc: "Mewujudkan kemandirian ekonomi masyarakat melalui dukungan terhadap UMKM, komunitas, koperasi, dan program kewirausahaan sosial yang inklusif serta berkelanjutan.",
      img: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
      alt: "Dukungan pemberdayaan pelaku UMKM dan kemandirian ekonomi masyarakat"
    },
    pendidikan: {
      tag: "Program Peduli 02 / 08",
      title: "Pendidikan & Budaya",
      desc: "Memperluas akses pendidikan berkualitas dan pelestarian nilai budaya lokal melalui beasiswa, pelatihan vokasi, serta dukungan terhadap komunitas kreatif.",
      img: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
      alt: "Anak-anak belajar untuk memperluas akses pendidikan berkualitas"
    },
    kemanusiaan: {
      tag: "Program Peduli 03 / 08",
      title: "Sosial Kemanusiaan & Keagamaan",
      desc: "Menumbuhkan solidaritas sosial dan nilai-nilai kemanusiaan melalui aksi sosial, bantuan keagamaan, dan peningkatan kesejahteraan bagi kelompok rentan.",
      img: "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1200&q=80",
      alt: "Relawan bergotong royong menyalurkan bantuan kemanusiaan bagi sesama"
    },
    haji: {
      tag: "Program Peduli 04 / 08",
      title: "Haji & Umrah",
      desc: "Memberikan akses spiritual dan pelayanan ibadah Haji maupun Umrah yang layak bagi masyarakat prasejahtera bersama produk syariah unggulan Insight.",
      img: "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=80",
      alt: "Suasana ibadah yang khusyuk dalam program peduli Haji dan Umrah"
    },
    kesehatan: {
      tag: "Program Peduli 05 / 08",
      title: "Kesehatan",
      desc: "Mewujudkan masyarakat yang sehat melalui program layanan kesehatan dasar serta bantuan medis secara preventif dan promotif berbasis komunitas.",
      img: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
      alt: "Tenaga kesehatan memberikan layanan medis preventif untuk masyarakat"
    },
    lingkungan: {
      tag: "Program Peduli 06 / 08",
      title: "Krisis Iklim & Lingkungan",
      desc: "Berkontribusi terhadap upaya pengurangan dampak perubahan iklim serta memperkuat ketahanan lingkungan hidup melalui edukasi, pelestarian alam, dan praktik ramah lingkungan.",
      img: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80",
      alt: "Penanaman bibit pohon untuk pelestarian lingkungan dan ketahanan iklim"
    },
    kebencanaan: {
      tag: "Program Peduli 07 / 08",
      title: "Kebencanaan",
      desc: "Mendukung peningkatan kapasitas respons cepat dan pemulihan pasca bencana melalui penguatan jejaring relawan, logistik bantuan, dan pemulihan ekonomi lokal.",
      img: "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1200&q=80",
      alt: "Solidaritas relawan dan masyarakat dalam program respons kebencanaan"
    },
    energi: {
      tag: "Program Peduli 08 / 08",
      title: "Energi Bersih & Terbarukan",
      desc: "Mendukung edukasi energi hijau dan transisi energi bersih bagi komunitas rentan melalui inisiatif teknologi energi terbarukan skala komunitas.",
      img: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80",
      alt: "Panel surya untuk mendukung transisi energi bersih dan terbarukan"
    }
  };

  const csrTabs = Array.from(document.querySelectorAll(".csr-tab"));
  const csrImage = document.getElementById("csrImage");
  const csrTag = document.getElementById("csrTag");
  const csrTitle = document.getElementById("csrTitle");
  const csrDesc = document.getElementById("csrDesc");

  function selectCsrTheme(key) {
    const item = CSR_DATA[key];
    if (!item || !csrImage || !csrTag || !csrTitle || !csrDesc) return;

    csrTabs.forEach((tab) => {
      const isSelected = tab.dataset.csr === key;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
    });

    csrTag.textContent = item.tag;
    csrTitle.textContent = item.title;
    csrDesc.textContent = item.desc;

    csrImage.classList.add("is-fading");
    const nextImg = new Image();
    nextImg.onload = () => {
      csrImage.src = item.img;
      csrImage.alt = item.alt;
      csrImage.classList.remove("is-fading");
    };
    nextImg.onerror = () => {
      csrImage.classList.remove("is-fading");
    };
    nextImg.src = item.img;
  }

  csrTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      selectCsrTheme(tab.dataset.csr);
    });
  });

  /* ------------------------------------------------------------------------
     5. Accessible FAQ Accordion + Category Filter
     ------------------------------------------------------------------------ */
  const faqTriggers = Array.from(document.querySelectorAll(".faq-trigger"));
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  const faqFilterBtns = Array.from(document.querySelectorAll(".faq-filter-btn"));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      // Close other open panels for a tidy, predictable reading experience
      faqTriggers.forEach((other) => {
        if (other !== trigger) {
          other.setAttribute("aria-expanded", "false");
          const otherPanel = document.getElementById(other.getAttribute("aria-controls"));
          if (otherPanel) otherPanel.hidden = true;
        }
      });

      trigger.setAttribute("aria-expanded", String(!isExpanded));
      if (panel) panel.hidden = isExpanded;
    });
  });

  faqFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      faqFilterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));

      let firstVisibleTrigger = null;
      faqItems.forEach((item) => {
        const matches = filter === "all" || item.dataset.category === filter;
        item.classList.toggle("is-hidden", !matches);

        const trigger = item.querySelector(".faq-trigger");
        const panel = trigger ? document.getElementById(trigger.getAttribute("aria-controls")) : null;
        if (matches && !firstVisibleTrigger) {
          firstVisibleTrigger = { trigger, panel };
        }
        if (trigger && panel) {
          trigger.setAttribute("aria-expanded", "false");
          panel.hidden = true;
        }
      });

      // Automatically open the first matching question for immediate readability
      if (firstVisibleTrigger && firstVisibleTrigger.trigger && firstVisibleTrigger.panel) {
        firstVisibleTrigger.trigger.setAttribute("aria-expanded", "true");
        firstVisibleTrigger.panel.hidden = false;
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Gentle Progressive Scroll Reveal (Never Hides Above/In-View Content)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("js-reveal-ready");
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("is-pending");
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Only animate elements strictly below the current viewport
      if (rect.top > window.innerHeight * 0.96) {
        el.classList.add("is-pending");
        observer.observe(el);
      } else {
        el.classList.add("is-visible");
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Dynamic Copyright Year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
