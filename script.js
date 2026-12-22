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

    // Highlight current section link gently (only on pages with in-page sections)
    if (sections.length > 0) {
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
     4B. Featured Promo Carousel + Promo Detail Modal (9 Promos) & Copy Code
     ------------------------------------------------------------------------ */
  const promoFeaturedTrack = document.getElementById("promoFeaturedTrack");
  const promoPrevBtn = document.getElementById("promoPrevBtn");
  const promoNextBtn = document.getElementById("promoNextBtn");
  const promoCounter = document.getElementById("promoCounter");

  if (promoFeaturedTrack && promoPrevBtn && promoNextBtn) {
    const featuredSlides = Array.from(promoFeaturedTrack.querySelectorAll(".promo-featured-slide"));

    function getPromoSlideStep() {
      const first = featuredSlides[0];
      return first ? first.getBoundingClientRect().width + 24 : 900;
    }

    function syncPromoCarousel() {
      const step = getPromoSlideStep();
      const maxScroll = promoFeaturedTrack.scrollWidth - promoFeaturedTrack.clientWidth;
      const activeIdx = Math.min(
        featuredSlides.length - 1,
        Math.max(0, Math.round(promoFeaturedTrack.scrollLeft / step))
      );
      promoPrevBtn.disabled = promoFeaturedTrack.scrollLeft <= 6;
      promoNextBtn.disabled = promoFeaturedTrack.scrollLeft >= maxScroll - 6;
      if (promoCounter) {
        const cur = String(activeIdx + 1).padStart(2, "0");
        const tot = String(featuredSlides.length).padStart(2, "0");
        promoCounter.textContent = `${cur} / ${tot}`;
      }
    }

    promoPrevBtn.addEventListener("click", () => {
      promoFeaturedTrack.scrollBy({ left: -getPromoSlideStep(), behavior: "smooth" });
    });

    promoNextBtn.addEventListener("click", () => {
      promoFeaturedTrack.scrollBy({ left: getPromoSlideStep(), behavior: "smooth" });
    });

    promoFeaturedTrack.addEventListener("scroll", syncPromoCarousel, { passive: true });
    window.addEventListener("resize", syncPromoCarousel, { passive: true });
    syncPromoCarousel();
  }

  const PROMO_DATA = {
    "berkah-ihajj": {
      tag: "Promo Unggulan • Syariah",
      period: "s.d. 31 Desember 2026",
      title: "Berkah Akhir Tahun I-Hajj: Cashback Reksa Dana hingga Rp500.000",
      desc: "Wujudkan rencana finansial sesuai prinsip syariah bersama Hajj Syariah Fund sekaligus ikut mendukung program CSR Haji & Umrah bagi masyarakat prasejahtera.",
      code: "BERKAHIHAJJ",
      img: "https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1000&q=80",
      alt: "Promo Reksa Dana Syariah I-Hajj Syariah Fund di InvestasiIN",
      terms: [
        "Berlaku untuk seluruh investor aktif InvestasiIN (investor baru maupun eksisting).",
        "Minimal pembelian Rp5.000.000 (berlaku kelipatan) pada produk Hajj Syariah Fund di aplikasi InvestasiIN.",
        "Cashback berupa unit penyertaan Reksa Dana hingga Rp500.000 sesuai tier nominal investasi.",
        "Dana CSR disalurkan dari sebagian management fee tanpa mengurangi nilai investasi nasabah."
      ]
    },
    "investor-baru": {
      tag: "Investor Baru",
      period: "1 – 31 Desember 2026",
      title: "InvestasiIN Pertama: Bonus Unit Reksa Dana hingga Rp100.000",
      desc: "Khusus bagi Sobat Insight yang baru mendaftar di aplikasi InvestasiIN. Selesaikan verifikasi KYC hingga memperoleh SID dan lakukan pembelian pertama untuk menerima bonus unit Reksa Dana.",
      code: "MULAIINSIGHT",
      img: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1000&q=80",
      alt: "Perencanaan keuangan untuk promo investor baru InvestasiIN",
      terms: [
        "Berlaku untuk pengguna baru yang menyelesaikan registrasi & KYC pada periode 1 – 31 Desember 2026.",
        "Minimal pembelian pertama Rp500.000 pada produk Money Fund atau Money Syariah Fund.",
        "Bonus unit penyertaan hingga Rp100.000 diberikan ke portofolio maksimal 14 hari bursa setelah periode berakhir.",
        "Unit dipertahankan (holding period) minimal 30 hari kalender sejak tanggal pembelian berhasil."
      ]
    },
    "rutin-berdampak": {
      tag: "Investasi Rutin",
      period: "Periode Desember 2026",
      title: "Rutin Berdampak: Bebas Biaya Transaksi & Reward Unit",
      desc: "Disiplin berinvestasi setiap bulan membantu tujuan jangka panjang lebih mudah tercapai. Nikmati bebas biaya pembelian dan reward unit bagi investor yang bertransaksi rutin.",
      code: "RUTINBAIK",
      img: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=1000&q=80",
      alt: "Pertumbuhan investasi rutin bersama InvestasiIN",
      terms: [
        "Berlaku untuk pembelian rutin minimal Rp250.000 per bulan selama 3 bulan berturut-turut.",
        "Bebas biaya pembelian (0% subscription fee) untuk seluruh produk Reksa Dana pilihan di InvestasiIN.",
        "Reward unit penyertaan senilai Rp50.000 akan dikreditkan setelah transaksi bulan ke-3 terverifikasi.",
        "Promo dapat digabungkan dengan manfaat kontribusi sosial CSR pada masing-masing produk."
      ]
    },
    "gajian-investasi": {
      tag: "Promo Gajian",
      period: "25 – 31 Desember 2026",
      title: "Payday InvestasiIN: Cashback 1% Pembelian Money Fund",
      desc: "Sisihkan sebagian penghasilan bulanan Anda dengan bijak di akhir bulan. Dapatkan cashback 1% berupa unit penyertaan hingga Rp150.000 pada Money Fund atau Retail Cash Fund.",
      code: "GAJIANBAIK",
      img: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1000&q=80",
      alt: "Promo gajian Payday InvestasiIN untuk Money Fund",
      terms: [
        "Berlaku untuk transaksi pembelian pada tanggal 25 – 31 Desember 2026 sebelum pukul 13.00 WIB.",
        "Minimal pembelian Rp1.000.000 pada produk Money Fund atau Retail Cash Fund.",
        "Cashback 1% maksimal Rp150.000 per investor dalam bentuk unit penyertaan Reksa Dana.",
        "Dana tidak dicairkan selama minimal 30 hari kalender sejak tanggal penempatan."
      ]
    },
    "energi-hijau": {
      tag: "ESG & Lingkungan",
      period: "s.d. 31 Desember 2026",
      title: "Dukung Energi Bersih: Bonus Unit Renewable Energy Fund",
      desc: "Turut mendorong transisi energi hijau dan terbarukan di Indonesia melalui Renewable Energy Fund, lengkap dengan bonus unit penyertaan hingga Rp250.000.",
      code: "ENERGIHIJAU",
      img: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1000&q=80",
      alt: "Promo Renewable Energy Fund untuk mendukung energi bersih",
      terms: [
        "Minimal pembelian Rp2.500.000 pada produk Renewable Energy Fund melalui aplikasi InvestasiIN.",
        "Bonus unit penyertaan hingga Rp250.000 sesuai nominal transaksi yang terverifikasi.",
        "Periode holding minimal 60 hari kalender untuk memenuhi syarat penerimaan bonus.",
        "Kontribusi CSR energi bersih bersumber dari sebagian management fee Insight IM."
      ]
    },
    "dana-pendidikan": {
      tag: "Rencana Pendidikan",
      period: "s.d. 15 Januari 2027",
      title: "Siapkan Dana Pendidikan dengan Government Fund",
      desc: "Rencanakan masa depan pendidikan anak dan keluarga secara terukur menggunakan portofolio obligasi pemerintah Indonesia di Government Fund dengan reward unit hingga Rp300.000.",
      code: "DIDIKCERAH",
      img: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80",
      alt: "Promo dana pendidikan anak bersama Government Fund",
      terms: [
        "Berlaku untuk transaksi pembelian minimal Rp3.000.000 pada produk Government Fund.",
        "Reward unit penyertaan hingga Rp300.000 dikreditkan ke portofolio setelah periode holding 60 hari.",
        "Berlaku 1 kali per SID selama periode promo berlangsung.",
        "Pastikan transaksi diunggah dan diverifikasi sebelum 15 Januari 2027 pukul 13.00 WIB."
      ]
    },
    "ajak-sahabat": {
      tag: "Referral",
      period: "s.d. 31 Desember 2026",
      title: "Ajak Sahabat InvestasiIN: Bonus Rp50.000 untuk Anda & Teman",
      desc: "Ajak rekan kerja, sahabat, atau keluarga untuk mulai berinvestasi berdampak sosial di InvestasiIN. Anda dan teman yang mendaftar sama-sama menerima bonus unit Rp50.000.",
      code: "AJAKSAHABAT",
      img: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80",
      alt: "Program referral ajak sahabat berinvestasi di InvestasiIN",
      terms: [
        "Pengundang harus memiliki portofolio aktif di aplikasi InvestasiIN.",
        "Teman yang diundang menyelesaikan KYC & transaksi pertama minimal Rp500.000 dengan kode referral.",
        "Bonus unit Rp50.000 diberikan masing-masing kepada pengundang dan teman yang diundang.",
        "Tidak ada batas jumlah teman yang dapat diajak selama periode program."
      ]
    },
    "dana-pensiun": {
      tag: "Jangka Panjang",
      period: "s.d. 31 Januari 2027",
      title: "Masa Pensiun Tenang: Reward Eksklusif Wealth Fund hingga Rp400.000",
      desc: "Persiapkan kemandirian finansial di masa pensiun melalui pertumbuhan jangka panjang pada portofolio saham unggulan Wealth Fund dengan tambahan bonus unit penyertaan.",
      code: "PENSIUNTENANG",
      img: "https://images.unsplash.com/photo-1516733968668-dbdce39c4651?auto=format&fit=crop&w=1000&q=80",
      alt: "Perencanaan dana pensiun jangka panjang melalui Wealth Fund",
      terms: [
        "Berlaku untuk pembelian produk Wealth Fund minimal Rp5.000.000 dalam 1 transaksi.",
        "Reward unit penyertaan hingga Rp400.000 sesuai tier nominal investasi.",
        "Holding period minimal 90 hari kalender sejak tanggal penempatan berhasil.",
        "Investasi Reksa Dana saham disarankan untuk horizon jangka panjang di atas 5 tahun."
      ]
    },
    "diversifikasi-portofolio": {
      tag: "Diversifikasi",
      period: "s.d. 31 Desember 2026",
      title: "Diversifikasi Cerdas: Bonus Unit untuk 3 Kategori Reksa Dana",
      desc: "Terapkan prinsip “Don’t Put Your Eggs in One Basket” dengan menempatkan dana di 3 kategori berbeda (Pasar Uang, Pendapatan Tetap, dan Indeks/Saham) untuk meraih bonus ekstra Rp200.000.",
      code: "DIVERSIFIKASI3",
      img: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80",
      alt: "Promo diversifikasi ke 3 kategori Reksa Dana Insight",
      terms: [
        "Investor melakukan pembelian minimal Rp1.000.000 pada masing-masing 3 kategori Reksa Dana Insight.",
        "Total minimal penempatan Rp3.000.000 selama periode 1 – 31 Desember 2026.",
        "Bonus ekstra Rp200.000 diberikan dalam bentuk unit penyertaan Money Fund.",
        "Unit dipertahankan minimal 45 hari kalender setelah transaksi terakhir berhasil."
      ]
    }
  };

  const promoModal = document.getElementById("promoModal");
  const promoModalClose = document.getElementById("promoModalClose");
  const promoModalImg = document.getElementById("promoModalImg");
  const promoModalTag = document.getElementById("promoModalTag");
  const promoModalPeriod = document.getElementById("promoModalPeriod");
  const promoModalTitle = document.getElementById("promoModalTitle");
  const promoModalDesc = document.getElementById("promoModalDesc");
  const promoModalCode = document.getElementById("promoModalCode");
  const promoModalTerms = document.getElementById("promoModalTerms");
  const promoCopyBtn = document.getElementById("promoCopyBtn");
  const promoModalCta = document.getElementById("promoModalCta");
  let lastPromoTrigger = null;

  function openPromoModal(id, triggerEl) {
    const promo = PROMO_DATA[id];
    if (!promo || !promoModal) return;
    lastPromoTrigger = triggerEl || null;

    if (promoModalImg) {
      promoModalImg.src = promo.img;
      promoModalImg.alt = promo.alt;
    }
    if (promoModalTag) promoModalTag.textContent = promo.tag;
    if (promoModalPeriod) promoModalPeriod.textContent = promo.period;
    if (promoModalTitle) promoModalTitle.textContent = promo.title;
    if (promoModalDesc) promoModalDesc.textContent = promo.desc;
    if (promoModalCode) promoModalCode.textContent = promo.code;
    if (promoCopyBtn) promoCopyBtn.textContent = "Salin Kode";
    if (promoModalTerms) {
      promoModalTerms.innerHTML = promo.terms.map((t) => `<li>${t}</li>`).join("");
    }

    promoModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (promoModalClose) promoModalClose.focus();
  }

  function closePromoModal() {
    if (!promoModal || promoModal.hidden) return;
    promoModal.hidden = true;
    document.body.style.overflow = "";
    if (lastPromoTrigger && typeof lastPromoTrigger.focus === "function") {
      lastPromoTrigger.focus();
    }
  }

  document.querySelectorAll("[data-promo-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openPromoModal(btn.getAttribute("data-promo-id"), btn);
    });
  });

  if (promoModalClose) {
    promoModalClose.addEventListener("click", closePromoModal);
  }

  if (promoModal) {
    promoModal.addEventListener("click", (event) => {
      if (event.target === promoModal) closePromoModal();
    });
  }

  if (promoModalCta) {
    promoModalCta.addEventListener("click", () => {
      closePromoModal();
    });
  }

  if (promoCopyBtn && promoModalCode) {
    promoCopyBtn.addEventListener("click", () => {
      const code = promoModalCode.textContent.trim();
      if (!code) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      promoCopyBtn.textContent = "Kode Tersalin";
      setTimeout(() => {
        if (promoCopyBtn) promoCopyBtn.textContent = "Salin Kode";
      }, 2000);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && promoModal && !promoModal.hidden) {
      closePromoModal();
    }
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
