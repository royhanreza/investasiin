/* ==========================================================================
   InvestasiIN — Goals Planner Calculation Engine & Interactive SVG Chart
   Pure Vanilla JavaScript (Zero Dependencies)
   Financial Formulas: Exact PV (Lump Sum) & Monthly PMT (Regular Investment)
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Exact Financial Math Functions (PV & PMT)
     ------------------------------------------------------------------------ */
  function PV(rate, nper, pmt, fv, type) {
    if (rate !== 0) {
      return (
        (pmt * (1 + rate * type) * ((Math.pow(1 + rate, nper) - 1) / rate) - fv) /
        Math.pow(1 + rate, nper)
      );
    }
    return -fv - pmt * nper;
  }

  function PMT(rate, nper, pv, fv, type) {
    if (rate !== 0) {
      const factor = Math.pow(1 + rate, nper);
      return (
        ((pv * rate * factor) / (factor - 1) + (rate / (factor - 1)) * fv) *
        (type === 0 ? 1 : 1 / (rate + 1))
      );
    }
    return -(-fv + pv) / nper;
  }

  /* ------------------------------------------------------------------------
     2. Number Parsing & Formatting Helpers (Indonesian Rupiah)
     ------------------------------------------------------------------------ */
  function parseNumber(val) {
    if (typeof val === "number") return Number.isFinite(val) ? val : 0;
    const cleaned = String(val || "").replace(/[^\d]/g, "");
    const parsed = parseInt(cleaned, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function formatNumberID(num) {
    const rounded = Math.max(0, Math.round(Number(num) || 0));
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function formatRupiahShort(num) {
    const abs = Math.abs(num);
    if (abs >= 1e12) return "Rp " + (num / 1e12).toFixed(1).replace(/\.0$/, "") + " T";
    if (abs >= 1e9) return "Rp " + (num / 1e9).toFixed(1).replace(/\.0$/, "") + " M";
    if (abs >= 1e6) return "Rp " + (num / 1e6).toFixed(1).replace(/\.0$/, "") + " Jt";
    if (abs >= 1e3) return "Rp " + Math.round(num / 1e3) + " Rb";
    return "Rp " + Math.round(num);
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /* ------------------------------------------------------------------------
     3. DOM References
     ------------------------------------------------------------------------ */
  const targetInput = document.getElementById("gpTargetInput");
  const growthSlider = document.getElementById("gpGrowthSlider");
  const growthValueEl = document.getElementById("gpGrowthValue");
  const durationSlider = document.getElementById("gpDurationSlider");
  const durationValueEl = document.getElementById("gpDurationValue");

  const percentLumpInput = document.getElementById("gpPercentLump");
  const percentRegularInput = document.getElementById("gpPercentRegular");
  const totalLumpInput = document.getElementById("gpTotalLump");
  const totalRegularInput = document.getElementById("gpTotalRegular");

  const splitBarLump = document.getElementById("gpSplitBarLump");
  const splitBarRegular = document.getElementById("gpSplitBarRegular");
  const splitLegendLump = document.getElementById("gpSplitLegendLump");
  const splitLegendRegular = document.getElementById("gpSplitLegendRegular");

  const targetPresetBtns = Array.from(document.querySelectorAll("[data-target-preset]"));
  const splitPresetBtns = Array.from(document.querySelectorAll("[data-split-preset]"));
  const applyRateBtns = Array.from(document.querySelectorAll("[data-apply-rate]"));

  // Result output elements
  const resultNarrativeEl = document.getElementById("gpResultNarrative");
  const kpiLumpAmountEl = document.getElementById("gpKpiLumpAmount");
  const kpiLumpSubEl = document.getElementById("gpKpiLumpSub");
  const kpiRegularAmountEl = document.getElementById("gpKpiRegularAmount");
  const kpiRegularSubEl = document.getElementById("gpKpiRegularSub");
  const breakdownPrincipalEl = document.getElementById("gpBreakdownPrincipal");
  const breakdownGainEl = document.getElementById("gpBreakdownGain");
  const breakdownTargetEl = document.getElementById("gpBreakdownTarget");

  // Chart elements
  const chartSvg = document.getElementById("gpChartSvg");
  const chartTooltip = document.getElementById("gpChartTooltip");
  const chartStage = document.getElementById("gpChartStage");

  if (!targetInput || !growthSlider || !durationSlider) return;

  /* ------------------------------------------------------------------------
     4. Planner State
     ------------------------------------------------------------------------ */
  const state = {
    target: 30000000,
    growthRate: 5, // 1..15 (%)
    duration: 2, // 2..20 (years)
    percentLump: 50, // 0..100 (%)
    percentRegular: 50, // 0..100 (%)
    targetLump: 15000000,
    targetRegular: 15000000
  };

  /* ------------------------------------------------------------------------
     5. Range Slider Fill Helper
     ------------------------------------------------------------------------ */
  function syncSliderVisual(slider) {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const val = Number(slider.value);
    const pct = ((val - min) / (max - min)) * 100;
    slider.style.setProperty("--range-progress", pct + "%");
  }

  /* ------------------------------------------------------------------------
     6. Allocation Sync Helpers
     ------------------------------------------------------------------------ */
  function recalcAmountsFromPercents() {
    state.targetLump = Math.round(state.target * (state.percentLump / 100));
    state.targetRegular = Math.max(0, state.target - state.targetLump);
    totalLumpInput.value = formatNumberID(state.targetLump);
    totalRegularInput.value = formatNumberID(state.targetRegular);
  }

  function syncAllocationVisuals() {
    if (splitBarLump) splitBarLump.style.width = state.percentLump + "%";
    if (splitBarRegular) splitBarRegular.style.width = state.percentRegular + "%";
    if (splitLegendLump) splitLegendLump.textContent = "Lump Sum (" + state.percentLump + "%)";
    if (splitLegendRegular) splitLegendRegular.textContent = "Investasi Rutin (" + state.percentRegular + "%)";

    splitPresetBtns.forEach((btn) => {
      const presetLump = Number(btn.getAttribute("data-split-preset"));
      btn.classList.toggle("is-active", presetLump === state.percentLump);
    });
  }

  function syncTargetPresets() {
    targetPresetBtns.forEach((btn) => {
      const presetVal = Number(btn.getAttribute("data-target-preset"));
      btn.classList.toggle("is-active", presetVal === state.target);
    });
  }

  function syncBenchmarkButtons() {
    applyRateBtns.forEach((btn) => {
      const rateVal = Number(btn.getAttribute("data-apply-rate"));
      btn.classList.toggle("is-applied", rateVal === state.growthRate);
    });
  }

  /* ------------------------------------------------------------------------
     7. Core Calculation & Render
     ------------------------------------------------------------------------ */
  function calculateAndRender() {
    const target = state.target;
    const asumsi = state.growthRate / 100;
    const waktu = state.duration;
    const lumpTarget = state.targetLump;
    const regularTarget = state.targetRegular;

    // Exact Syailendra formulas:
    // totalLump = PV(asumsi, waktu, 0, -lump, 0)
    // totalInvestment = PMT(asumsi / 12, waktu * 12, 0, investment, 0)
    const requiredLump = lumpTarget > 0 ? PV(asumsi, waktu, 0, -lumpTarget, 0) : 0;
    const requiredMonthly =
      regularTarget > 0 ? PMT(asumsi / 12, waktu * 12, 0, regularTarget, 0) : 0;

    const roundedLump = Math.round(requiredLump);
    const roundedMonthly = Math.round(requiredMonthly);
    const totalMonths = waktu * 12;
    const totalPrincipal = roundedLump + roundedMonthly * totalMonths;
    const estimatedGain = Math.max(0, target - totalPrincipal);

    // Update slider readouts
    growthValueEl.textContent = state.growthRate + "% / tahun";
    durationValueEl.textContent = waktu + " Tahun";
    syncSliderVisual(growthSlider);
    syncSliderVisual(durationSlider);
    syncAllocationVisuals();
    syncTargetPresets();
    syncBenchmarkButtons();

    // Update Narrative Summary (faithful to reference wording, clean & natural)
    if (resultNarrativeEl) {
      resultNarrativeEl.innerHTML =
        "Dalam waktu <strong>" +
        waktu +
        " Tahun</strong> untuk mencapai dana yang diharapkan sebesar <strong>Rp " +
        formatNumberID(target) +
        "</strong>, Anda cukup berinvestasi <strong>Lump Sum</strong> (sekali di depan) sebesar <strong>Rp " +
        formatNumberID(roundedLump) +
        "</strong> dan berinvestasi secara <strong>Regular Investment</strong> (rutin) setiap bulan sebesar <strong>Rp " +
        formatNumberID(roundedMonthly) +
        "</strong>.";
    }

    // Update KPI tiles
    if (kpiLumpAmountEl) kpiLumpAmountEl.textContent = "Rp " + formatNumberID(roundedLump);
    if (kpiLumpSubEl) {
      kpiLumpSubEl.textContent =
        "Sekali di depan • target porsi Rp " + formatNumberID(lumpTarget);
    }

    if (kpiRegularAmountEl) {
      kpiRegularAmountEl.textContent = "Rp " + formatNumberID(roundedMonthly) + " / bln";
    }
    if (kpiRegularSubEl) {
      kpiRegularSubEl.textContent =
        "Selama " + totalMonths + " bulan • target porsi Rp " + formatNumberID(regularTarget);
    }

    // Update breakdown strip
    if (breakdownPrincipalEl) breakdownPrincipalEl.textContent = "Rp " + formatNumberID(totalPrincipal);
    if (breakdownGainEl) breakdownGainEl.textContent = "+Rp " + formatNumberID(estimatedGain);
    if (breakdownTargetEl) breakdownTargetEl.textContent = "Rp " + formatNumberID(target);

    // Render SVG Projection Chart
    renderProjectionChart(requiredLump, requiredMonthly, asumsi, waktu, target);
  }

  /* ------------------------------------------------------------------------
     8. Pure SVG Stacked Area Projection Chart (Year 0 .. Year N)
     ------------------------------------------------------------------------ */
  function renderProjectionChart(initialLump, monthlyPmt, annualRate, years, target) {
    if (!chartSvg) return;

    const points = [];
    const monthlyRate = annualRate / 12;

    for (let y = 0; y <= years; y++) {
      const lumpVal = initialLump * Math.pow(1 + annualRate, y);
      let regVal = 0;
      if (y > 0 && monthlyPmt > 0) {
        const m = y * 12;
        if (monthlyRate > 0) {
          regVal = monthlyPmt * ((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate);
        } else {
          regVal = monthlyPmt * m;
        }
      }
      const totalVal = lumpVal + regVal;
      points.push({
        year: y,
        lump: Math.round(lumpVal),
        regular: Math.round(regVal),
        total: Math.round(totalVal)
      });
    }

    const W = 540;
    const H = 230;
    const padL = 62;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(target, points[points.length - 1].total, 100000);
    const niceMax = maxVal * 1.08;

    const xFor = (idx) => padL + (idx / Math.max(1, years)) * plotW;
    const yFor = (val) => padT + plotH - (val / niceMax) * plotH;

    // Build stacked area paths
    // Bottom layer: Lump Sum (0 -> lump)
    // Top layer: Regular Investment (lump -> lump + regular = total)
    const lumpTopPts = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.lump).toFixed(1)}`);
    const totalTopPts = points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.total).toFixed(1)}`);
    const lumpRevPts = points
      .slice()
      .reverse()
      .map((p, i) => `${xFor(years - i).toFixed(1)},${yFor(p.lump).toFixed(1)}`);

    const baseLineY = (padT + plotH).toFixed(1);
    const lumpAreaPath =
      `M ${xFor(0).toFixed(1)},${baseLineY} ` +
      `L ${lumpTopPts.join(" L ")} ` +
      `L ${xFor(years).toFixed(1)},${baseLineY} Z`;

    const regularAreaPath =
      `M ${totalTopPts[0]} ` +
      `L ${totalTopPts.join(" L ")} ` +
      `L ${lumpRevPts.join(" L ")} Z`;

    const totalLinePath = `M ${totalTopPts.join(" L ")}`;

    // Y-axis gridlines (4 ticks)
    let gridMarkup = "";
    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const val = (niceMax / yTicks) * i;
      const y = yFor(val);
      gridMarkup +=
        `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#dce5f0" stroke-width="1" stroke-dasharray="${i === 0 ? "" : "3 3"}" />` +
        `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#667085" font-size="10.5" font-family="Ubuntu, sans-serif">${formatRupiahShort(val)}</text>`;
    }

    // X-axis ticks (avoid crowding when years > 8)
    let xTickStep = 1;
    if (years > 12) xTickStep = 4;
    else if (years > 7) xTickStep = 2;

    let xAxisMarkup = "";
    for (let y = 0; y <= years; y++) {
      if (y === 0 || y === years || y % xTickStep === 0) {
        const x = xFor(y);
        xAxisMarkup += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#667085" font-size="10.5" font-family="Ubuntu, sans-serif">Thn ${y}</text>`;
      }
    }

    // Target reference dashed line
    const targetY = yFor(target).toFixed(1);
    const targetLineMarkup = `<line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="#0f9556" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.7" />`;

    // Interactive hover columns + data dots
    let hoverZonesMarkup = "";
    const colW = plotW / Math.max(1, years);
    points.forEach((p, idx) => {
      const cx = xFor(idx);
      const cy = yFor(p.total);
      const rectX = Math.max(padL, cx - colW / 2);
      const rectW = idx === 0 || idx === years ? colW / 2 : colW;

      hoverZonesMarkup +=
        `<circle class="gp-dot" data-idx="${idx}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="#ffffff" stroke="#0d74a6" stroke-width="2" />` +
        `<rect class="gp-hover-col" data-idx="${idx}" x="${rectX.toFixed(1)}" y="${padT}" width="${Math.max(16, rectW).toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer;" />`;
    });

    chartSvg.innerHTML = `
      <defs>
        <linearGradient id="gpGradLump" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0d74a6" stop-opacity="0.82" />
          <stop offset="100%" stop-color="#0d74a6" stop-opacity="0.35" />
        </linearGradient>
        <linearGradient id="gpGradRegular" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#40b1e5" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#40b1e5" stop-opacity="0.34" />
        </linearGradient>
      </defs>
      ${gridMarkup}
      ${targetLineMarkup}
      <path d="${lumpAreaPath}" fill="url(#gpGradLump)" />
      <path d="${regularAreaPath}" fill="url(#gpGradRegular)" />
      <path d="${totalLinePath}" fill="none" stroke="#0d74a6" stroke-width="2.2" stroke-linejoin="round" />
      ${xAxisMarkup}
      ${hoverZonesMarkup}
    `;

    // Wire tooltip interactions
    const hoverCols = chartSvg.querySelectorAll(".gp-hover-col");
    const dots = chartSvg.querySelectorAll(".gp-dot");

    function showPointTooltip(idx) {
      const p = points[idx];
      if (!p || !chartTooltip || !chartStage) return;

      dots.forEach((d, i) => {
        d.setAttribute("r", i === idx ? "6" : "4");
        d.setAttribute("stroke", i === idx ? "#40b1e5" : "#0d74a6");
      });

      chartTooltip.innerHTML =
        `<div class="chart-tooltip-year">Tahun ke-${p.year}</div>` +
        `<div class="chart-tooltip-row"><span>Porsi Lump Sum</span><strong>Rp ${formatNumberID(p.lump)}</strong></div>` +
        `<div class="chart-tooltip-row"><span>Porsi Rutin</span><strong>Rp ${formatNumberID(p.regular)}</strong></div>` +
        `<div class="chart-tooltip-row chart-tooltip-total"><span>Total Dana</span><strong>Rp ${formatNumberID(p.total)}</strong></div>`;

      // Position tooltip smartly inside stage
      const pctX = idx / Math.max(1, years);
      if (pctX > 0.55) {
        chartTooltip.style.left = "12px";
        chartTooltip.style.right = "auto";
      } else {
        chartTooltip.style.left = "auto";
        chartTooltip.style.right = "12px";
      }
      chartTooltip.classList.add("is-visible");
    }

    function hideTooltip() {
      dots.forEach((d) => {
        d.setAttribute("r", "4");
        d.setAttribute("stroke", "#0d74a6");
      });
      if (chartTooltip) chartTooltip.classList.remove("is-visible");
    }

    hoverCols.forEach((col) => {
      const idx = Number(col.getAttribute("data-idx"));
      col.addEventListener("mouseenter", () => showPointTooltip(idx));
      col.addEventListener("click", () => showPointTooltip(idx));
    });

    chartSvg.addEventListener("mouseleave", hideTooltip);
  }

  /* ------------------------------------------------------------------------
     9. Event Listeners (Live Two-Way Sync)
     ------------------------------------------------------------------------ */
  // Target Dana input
  targetInput.addEventListener("input", () => {
    const val = parseNumber(targetInput.value);
    state.target = val;
    targetInput.value = val > 0 ? formatNumberID(val) : "";
    recalcAmountsFromPercents();
    calculateAndRender();
  });

  targetInput.addEventListener("blur", () => {
    if (state.target < 100000) {
      state.target = 100000;
    }
    targetInput.value = formatNumberID(state.target);
    recalcAmountsFromPercents();
    calculateAndRender();
  });

  // Target preset chips
  targetPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.target = Number(btn.getAttribute("data-target-preset"));
      targetInput.value = formatNumberID(state.target);
      recalcAmountsFromPercents();
      calculateAndRender();
    });
  });

  // Growth rate slider (1..15%)
  growthSlider.addEventListener("input", () => {
    state.growthRate = clamp(Number(growthSlider.value), 1, 15);
    calculateAndRender();
  });

  // Duration slider (2..20 years)
  durationSlider.addEventListener("input", () => {
    state.duration = clamp(Number(durationSlider.value), 2, 20);
    calculateAndRender();
  });

  // Split preset chips
  splitPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lumpPct = clamp(Number(btn.getAttribute("data-split-preset")), 0, 100);
      state.percentLump = lumpPct;
      state.percentRegular = 100 - lumpPct;
      percentLumpInput.value = String(state.percentLump);
      percentRegularInput.value = String(state.percentRegular);
      recalcAmountsFromPercents();
      calculateAndRender();
    });
  });

  // Percent Lump Sum input
  percentLumpInput.addEventListener("input", () => {
    const raw = parseNumber(percentLumpInput.value);
    const clamped = clamp(raw, 0, 100);
    state.percentLump = clamped;
    state.percentRegular = 100 - clamped;
    percentLumpInput.value = String(clamped);
    percentRegularInput.value = String(state.percentRegular);
    recalcAmountsFromPercents();
    calculateAndRender();
  });

  // Percent Regular Investment input
  percentRegularInput.addEventListener("input", () => {
    const raw = parseNumber(percentRegularInput.value);
    const clamped = clamp(raw, 0, 100);
    state.percentRegular = clamped;
    state.percentLump = 100 - clamped;
    percentRegularInput.value = String(clamped);
    percentLumpInput.value = String(state.percentLump);
    recalcAmountsFromPercents();
    calculateAndRender();
  });

  // Target Lump Sum Rupiah input
  totalLumpInput.addEventListener("input", () => {
    const raw = parseNumber(totalLumpInput.value);
    const clamped = clamp(raw, 0, state.target);
    state.targetLump = clamped;
    state.targetRegular = Math.max(0, state.target - clamped);
    totalLumpInput.value = formatNumberID(state.targetLump);
    totalRegularInput.value = formatNumberID(state.targetRegular);

    if (state.target > 0) {
      state.percentLump = Math.round((state.targetLump / state.target) * 100);
      state.percentRegular = 100 - state.percentLump;
    } else {
      state.percentLump = 0;
      state.percentRegular = 0;
    }
    percentLumpInput.value = String(state.percentLump);
    percentRegularInput.value = String(state.percentRegular);
    calculateAndRender();
  });

  // Target Regular Investment Rupiah input
  totalRegularInput.addEventListener("input", () => {
    const raw = parseNumber(totalRegularInput.value);
    const clamped = clamp(raw, 0, state.target);
    state.targetRegular = clamped;
    state.targetLump = Math.max(0, state.target - clamped);
    totalRegularInput.value = formatNumberID(state.targetRegular);
    totalLumpInput.value = formatNumberID(state.targetLump);

    if (state.target > 0) {
      state.percentRegular = Math.round((state.targetRegular / state.target) * 100);
      state.percentLump = 100 - state.percentRegular;
    } else {
      state.percentLump = 0;
      state.percentRegular = 0;
    }
    percentLumpInput.value = String(state.percentLump);
    percentRegularInput.value = String(state.percentRegular);
    calculateAndRender();
  });

  // Benchmark Table: Click-to-apply Annualized Return
  applyRateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const rate = clamp(Number(btn.getAttribute("data-apply-rate")), 1, 15);
      state.growthRate = rate;
      growthSlider.value = String(rate);
      calculateAndRender();

      const plannerTop = document.getElementById("plannerWorkspace");
      if (plannerTop) {
        plannerTop.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  /* ------------------------------------------------------------------------
     10. Initial Render (Goals Planner)
     ------------------------------------------------------------------------ */
  targetInput.value = formatNumberID(state.target);
  percentLumpInput.value = String(state.percentLump);
  percentRegularInput.value = String(state.percentRegular);
  growthSlider.value = String(state.growthRate);
  durationSlider.value = String(state.duration);
  recalcAmountsFromPercents();
  calculateAndRender();

  /* ========================================================================
     11. Feature Tab Navigation (Goals Planner <-> Simulasi Investasi)
     ======================================================================== */
  const tabBtns = Array.from(document.querySelectorAll("[data-planner-tab]"));
  const panelGoals = document.getElementById("panelGoalsPlanner");
  const panelSimulasi = document.getElementById("panelSimulasi");
  const benchmarkSection = document.getElementById("gpBenchmarkSection");
  const heroBreadcrumb = document.getElementById("gpHeroBreadcrumb");
  const heroTitle = document.getElementById("gpHeroTitle");
  const heroLead = document.getElementById("gpHeroLead");

  const TAB_HERO_COPY = {
    "goals-planner": {
      breadcrumb: "Goals Planner",
      title: "Simulasi & Goals Planner Investasi",
      lead:
        "Simulasikan kebutuhan setoran awal (<em>Lump Sum</em>) dan investasi rutin bulanan Anda untuk mencapai target finansial secara terukur dan terencana."
    },
    "simulasi-investasi": {
      breadcrumb: "Simulasi Investasi",
      title: "Simulasi & Goals Planner Investasi",
      lead:
        "Hitung proyeksi akumulasi dana dan estimasi keuntungan bersih dari investasi rutin bulanan Anda menggunakan produk Reksa Dana resmi PT Insight Investments Management."
    }
  };

  function activateTab(tabKey, updateHash) {
    const isSim = tabKey === "simulasi-investasi";

    tabBtns.forEach((btn) => {
      const active = btn.getAttribute("data-planner-tab") === tabKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (panelGoals) panelGoals.hidden = isSim;
    if (panelSimulasi) panelSimulasi.hidden = !isSim;
    if (benchmarkSection) benchmarkSection.hidden = isSim;

    const copy = TAB_HERO_COPY[tabKey] || TAB_HERO_COPY["goals-planner"];
    if (heroBreadcrumb) heroBreadcrumb.textContent = copy.breadcrumb;
    if (heroTitle) heroTitle.textContent = copy.title;
    if (heroLead) heroLead.innerHTML = copy.lead;

    if (updateHash && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", "#" + tabKey);
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activateTab(btn.getAttribute("data-planner-tab"), true);
    });
  });

  // Honor initial URL hash if user visits #simulasi-investasi directly
  if (window.location.hash === "#simulasi-investasi") {
    activateTab("simulasi-investasi", false);
  }

  /* ========================================================================
     12. Simulasi Investasi Engine (Exact insights.id/id Flow & Formula)
     ======================================================================== */
  const INSIGHT_PRODUCTS = {
    iRetcash: {
      name: "REKSA DANA INSIGHT RETAIL CASH (I-RETAIL CASH)",
      perfOneYear: 5.18
    },
    iMoney: {
      name: "REKSA DANA INSIGHT MONEY (I-MONEY)",
      perfOneYear: 5.15
    },
    iMosy: {
      name: "REKSA DANA INSIGHT MONEY SYARIAH (I-MONEY SYARIAH)",
      perfOneYear: 4.98
    },
    iAsna: {
      name: "REKSA DANA SYARIAH PENDAPATAN TETAP INSIGHT ELITE FUND",
      perfOneYear: 5.0
    },
    "iGolf B": {
      name: "REKSA DANA FIXED INCOME INSIGHT TRIM GOLF PRO ACCELERATION FUND (I-GOLF) KELAS B",
      perfOneYear: 4.39
    },
    iRenewable: {
      name: "REKSA DANA INSIGHT RENEWABLE ENERGY FUND (I-RENEWABLE)",
      perfOneYear: 4.26
    },
    iHajj: {
      name: "REKSA DANA HAJI SYARIAH (I-HAJJ SYARIAH FUND)",
      perfOneYear: 3.76
    },
    "iGolf A": {
      name: "REKSA DANA FIXED INCOME INSIGHT TRIM GOLF PRO ACCELERATION FUND (I-GOLF) KELAS A",
      perfOneYear: 2.22
    }
  };

  const simForm = document.getElementById("simForm");
  const simMonthlyInput = document.getElementById("simMonthlyInput");
  const simProductSelect = document.getElementById("simProductSelect");
  const simPresetBtns = Array.from(document.querySelectorAll("[data-sim-preset]"));

  const simResultPanel = document.getElementById("simResultPanel");
  const simResultNarrative = document.getElementById("simResultNarrative");
  const simTotalAccumulated = document.getElementById("simTotalAccumulated");
  const simTotalPrincipalSub = document.getElementById("simTotalPrincipalSub");
  const simNetProfit = document.getElementById("simNetProfit");
  const simProfitPctSub = document.getElementById("simProfitPctSub");
  const simStratMonthly = document.getElementById("simStratMonthly");
  const simStratReturn = document.getElementById("simStratReturn");
  const simStratDuration = document.getElementById("simStratDuration");
  const simDisclaimerText = document.getElementById("simDisclaimerText");
  const simChartSvg = document.getElementById("simChartSvg");
  const simChartTooltip = document.getElementById("simChartTooltip");

  const simState = {
    monthly: 1000000,
    productCode: "iRetcash",
    years: 1
  };

  function formatPercentID(val) {
    return Number(val).toFixed(2).replace(".", ",");
  }

  function calculateSimulasi() {
    if (!simMonthlyInput || !simProductSelect) return;

    const product = INSIGHT_PRODUCTS[simState.productCode] || INSIGHT_PRODUCTS.iRetcash;
    const N = simState.monthly;
    const T = simState.years; // Fixed 1 year per insights.id/id
    const productReturn = product.perfOneYear;
    const G = productReturn / 100;
    const Y = G / 12;
    const months = T * 12;

    // Exact insights.id/id Future Value of Annuity Due formula:
    // O = N * (((Math.pow(1 + Y, y) - 1) / Y) * (1 + Y))
    let totalAccumulated = 0;
    let totalModal = N * months;
    let profit = 0;

    if (N > 0 && T > 0 && G >= 0) {
      totalAccumulated =
        Y > 0 ? N * (((Math.pow(1 + Y, months) - 1) / Y) * (1 + Y)) : totalModal;
      profit = totalAccumulated - totalModal;
    }

    const roundedTotal = Math.round(totalAccumulated);
    const roundedProfit = Math.round(profit);
    const profitRatio = totalModal > 0 ? (profit / totalModal) * 100 : 0;

    // Sync quick preset buttons
    simPresetBtns.forEach((btn) => {
      const presetVal = Number(btn.getAttribute("data-sim-preset"));
      btn.classList.toggle("is-active", presetVal === N);
    });

    // Update Result Texts
    if (simResultNarrative) {
      simResultNarrative.innerHTML =
        "Dengan investasi rutin sebesar <strong>Rp " +
        formatNumberID(N) +
        " / bulan</strong> selama <strong>" +
        T +
        " tahun</strong> pada <strong>" +
        product.name +
        "</strong>, estimasi dana Anda di akhir periode mencapai <strong>Rp " +
        formatNumberID(roundedTotal) +
        "</strong>.";
    }

    if (simTotalAccumulated) simTotalAccumulated.textContent = "Rp " + formatNumberID(roundedTotal);
    if (simTotalPrincipalSub) {
      simTotalPrincipalSub.textContent = "Dari total modal Rp " + formatNumberID(totalModal);
    }
    if (simNetProfit) simNetProfit.textContent = "+Rp " + formatNumberID(roundedProfit);
    if (simProfitPctSub) {
      simProfitPctSub.textContent =
        "Setara +" + formatPercentID(profitRatio) + "% terhadap total modal disetor";
    }

    if (simStratMonthly) simStratMonthly.textContent = "Rp " + formatNumberID(N);
    if (simStratReturn) simStratReturn.textContent = formatPercentID(productReturn) + "% / tahun";
    if (simStratDuration) simStratDuration.textContent = T + " tahun";

    if (simDisclaimerText) {
      simDisclaimerText.textContent =
        "Jika Anda mulai berinvestasi di produk " +
        product.name +
        " selama 1 tahun sejak satu tahun yang lalu. Nilai return adalah estimasi saat ini berdasarkan kinerja masa lalu dan tidak mencerminkan kinerja di masa mendatang.";
    }

    renderSimMonthlyChart(N, Y, months);
  }

  function renderSimMonthlyChart(monthlyDeposit, monthlyRate, totalMonths) {
    if (!simChartSvg) return;

    const points = [];
    for (let m = 1; m <= totalMonths; m++) {
      const modal = monthlyDeposit * m;
      const accum =
        monthlyDeposit > 0
          ? monthlyRate > 0
            ? monthlyDeposit * (((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate) * (1 + monthlyRate))
            : modal
          : 0;
      const gain = Math.max(0, accum - modal);
      points.push({
        month: m,
        modal: Math.round(modal),
        gain: Math.round(gain),
        total: Math.round(accum)
      });
    }

    const W = 540;
    const H = 220;
    const padL = 62;
    const padR = 14;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxVal = Math.max(points[points.length - 1].total, 100000);
    const niceMax = maxVal * 1.1;

    const yFor = (val) => padT + plotH - (val / niceMax) * plotH;
    const baseY = padT + plotH;

    // Gridlines
    let gridMarkup = "";
    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const val = (niceMax / yTicks) * i;
      const y = yFor(val);
      gridMarkup +=
        `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#dce5f0" stroke-width="1" stroke-dasharray="${i === 0 ? "" : "3 3"}" />` +
        `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#667085" font-size="10.5" font-family="Ubuntu, sans-serif">${formatRupiahShort(val)}</text>`;
    }

    // Stacked Bars (12 months)
    const slotW = plotW / totalMonths;
    const barW = Math.min(26, slotW * 0.62);
    let barsMarkup = "";
    let xAxisMarkup = "";

    points.forEach((p, idx) => {
      const cx = padL + slotW * idx + slotW / 2;
      const bx = cx - barW / 2;
      const modalY = yFor(p.modal);
      const modalH = Math.max(0, baseY - modalY);
      const totalY = yFor(p.total);
      const gainH = Math.max(0, modalY - totalY);

      barsMarkup +=
        `<g class="sim-bar-group" data-idx="${idx}" style="cursor:pointer;">` +
        `<rect x="${bx.toFixed(1)}" y="${modalY.toFixed(1)}" width="${barW.toFixed(1)}" height="${modalH.toFixed(1)}" rx="3" fill="#0d74a6" opacity="0.86" />` +
        `<rect x="${bx.toFixed(1)}" y="${totalY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(gainH, p.gain > 0 ? 2 : 0).toFixed(1)}" rx="3" fill="#40b1e5" />` +
        `<rect x="${(padL + slotW * idx).toFixed(1)}" y="${padT}" width="${slotW.toFixed(1)}" height="${plotH}" fill="transparent" />` +
        `</g>`;

      if (p.month === 1 || p.month % 2 === 0 || p.month === totalMonths) {
        xAxisMarkup += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#667085" font-size="10.5" font-family="Ubuntu, sans-serif">Bln ${p.month}</text>`;
      }
    });

    simChartSvg.innerHTML = `${gridMarkup}${barsMarkup}${xAxisMarkup}`;

    const groups = simChartSvg.querySelectorAll(".sim-bar-group");
    function showSimTooltip(idx) {
      const p = points[idx];
      if (!p || !simChartTooltip) return;

      simChartTooltip.innerHTML =
        `<div class="chart-tooltip-year">Bulan ke-${p.month}</div>` +
        `<div class="chart-tooltip-row"><span>Total Modal</span><strong>Rp ${formatNumberID(p.modal)}</strong></div>` +
        `<div class="chart-tooltip-row"><span>Keuntungan</span><strong>+Rp ${formatNumberID(p.gain)}</strong></div>` +
        `<div class="chart-tooltip-row chart-tooltip-total"><span>Total Dana</span><strong>Rp ${formatNumberID(p.total)}</strong></div>`;

      if (idx > 5) {
        simChartTooltip.style.left = "12px";
        simChartTooltip.style.right = "auto";
      } else {
        simChartTooltip.style.left = "auto";
        simChartTooltip.style.right = "12px";
      }
      simChartTooltip.classList.add("is-visible");
    }

    groups.forEach((g) => {
      const idx = Number(g.getAttribute("data-idx"));
      g.addEventListener("mouseenter", () => showSimTooltip(idx));
      g.addEventListener("click", () => showSimTooltip(idx));
    });

    simChartSvg.addEventListener("mouseleave", () => {
      if (simChartTooltip) simChartTooltip.classList.remove("is-visible");
    });
  }

  if (simMonthlyInput && simProductSelect) {
    simMonthlyInput.addEventListener("input", () => {
      const val = parseNumber(simMonthlyInput.value);
      simState.monthly = val;
      simMonthlyInput.value = val > 0 ? formatNumberID(val) : "";
      calculateSimulasi();
    });

    simMonthlyInput.addEventListener("blur", () => {
      if (simState.monthly < 10000) {
        simState.monthly = 10000;
      }
      simMonthlyInput.value = formatNumberID(simState.monthly);
      calculateSimulasi();
    });

    simProductSelect.addEventListener("change", () => {
      simState.productCode = simProductSelect.value;
      calculateSimulasi();
    });

    simPresetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        simState.monthly = Number(btn.getAttribute("data-sim-preset"));
        simMonthlyInput.value = formatNumberID(simState.monthly);
        calculateSimulasi();
      });
    });

    if (simForm) {
      simForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (simState.monthly < 10000) {
          simState.monthly = 10000;
          simMonthlyInput.value = formatNumberID(simState.monthly);
        }
        calculateSimulasi();
        if (simResultPanel && window.innerWidth <= 1024) {
          simResultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    simMonthlyInput.value = formatNumberID(simState.monthly);
    calculateSimulasi();
  }
})();
