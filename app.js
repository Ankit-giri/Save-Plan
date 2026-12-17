/* SaveFirst Planner v2 — Universal Zero-Build React 18 Interactive Dashboard (PWA Ready)
 * No npm, Vite, or Babel build required. Push directly to GitHub Pages.
 * General & private by default: starts blank with zero hardcoded personal data.
 */

(function () {
  "use strict";

  const {
    createElement: h,
    useState,
    useMemo,
    useEffect,
    useRef,
    Fragment,
    Component
  } = React;

  const STORAGE_KEY = "savefirst_planner_v2";

  const CURRENCIES = {
    INR: { symbol: "₹", locale: "en-IN", label: "INR (₹)", presets: [50000, 75000, 100000, 150000, 200000] },
    USD: { symbol: "$", locale: "en-US", label: "USD ($)", presets: [3000, 5000, 8000, 10000, 15000] },
    EUR: { symbol: "€", locale: "en-IE", label: "EUR (€)", presets: [2500, 4000, 6000, 8000, 12000] },
    GBP: { symbol: "£", locale: "en-GB", label: "GBP (£)", presets: [2500, 4000, 6000, 8000, 12000] }
  };

  const LOAN_TYPES = {
    personal: { label: "Personal Loan", defaultRate: 13.0, defaultPenalty: 3.0, taxEligible: false },
    home: { label: "Home Loan", defaultRate: 8.75, defaultPenalty: 0.0, taxEligible: true },
    car: { label: "Car / Auto Loan", defaultRate: 9.5, defaultPenalty: 2.0, taxEligible: false },
    education: { label: "Education Loan", defaultRate: 10.0, defaultPenalty: 0.0, taxEligible: true },
    consumer: { label: "Two-Wheeler / Consumer", defaultRate: 11.5, defaultPenalty: 2.0, taxEligible: false },
    other: { label: "Other Loan", defaultRate: 11.0, defaultPenalty: 0.0, taxEligible: false }
  };

  const SIP_CATEGORIES = {
    index: { label: "Large-Cap / Index Equity", defaultReturn: 11.5, color: "#10b981" },
    flexi: { label: "Flexi / Mid / Small-Cap", defaultReturn: 12.5, color: "#6366f1" },
    hybrid: { label: "Hybrid / Balanced Fund", defaultReturn: 9.5, color: "#0ea5e9" },
    debt: { label: "Debt / Liquid / FD", defaultReturn: 7.0, color: "#14b8a6" },
    taxsaver: { label: "PPF / NPS / Tax Saver", defaultReturn: 8.0, color: "#f59e0b" },
    gold: { label: "Gold / ETF / SGB", defaultReturn: 8.5, color: "#eab308" }
  };

  const DEBT_COLORS = ["#f43f5e", "#6366f1", "#f59e0b", "#0ea5e9", "#8b5cf6", "#14b8a6"];
  const ITEM_COLORS = ["#0ea5e9", "#14b8a6", "#f59e0b", "#8b5cf6", "#ec4899", "#3b82f6", "#f97316", "#22c55e"];
  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function getDefaultState() {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return {
      currency: "INR",
      income: 0,
      budgetMode: "balanced", // "balanced" | "conservative" | "maxsave" | "custom"
      conservativeBufferPct: 10, // % of income kept as safety cushion in conservative mode
      items: [
        { id: "rent", name: "Rent / Housing", amount: 0, bucket: "needs", color: "#0ea5e9", max: 100000 },
        { id: "utilities", name: "Groceries & Utilities", amount: 0, bucket: "needs", color: "#14b8a6", max: 60000 },
        { id: "family", name: "Family / Dependents", amount: 0, bucket: "needs", color: "#f59e0b", max: 60000 },
        { id: "living", name: "Commute & Personal", amount: 0, bucket: "needs", color: "#8b5cf6", max: 60000 },
        { id: "wants", name: "Dining, Travel & Wants", amount: 0, bucket: "wants", color: "#ec4899", max: 60000 }
      ],
      creditCards: [],
      loans: [],
      sips: [],
      emergency: {
        current: 0,
        targetMonths: 6
      },
      sim: {
        selectedLoanId: null,
        invReturn: 10.5,
        fdReturn: 4.8,
        horizonYears: 3,
        monthlyOverride: null,
        whatIfRate: 12.0,
        whatIfTenure: 36,
        whatIfEmi: 15000,
        penaltyAmt: 100000,
        penaltyRate: 3.0,
        penaltyGst: true,
        penaltyMonths: 24,
        penaltyLoanId: null
      },
      debt: {
        strategy: "avalanche", // "avalanche" | "snowball" | "balanced"
        sipSplitPct: 15,
        redirectActiveSips: false,
        applyPenaltyGst: true,
        startYear: nextMonth.getFullYear(),
        startMonth: nextMonth.getMonth()
      },
      wealth: {
        horizonYears: 10,
        preTaxReturn: 12.0,
        stepUpPct: 5,
        startingCorpus: 0,
        includeFreeSurplus: true,
        rolloverDebts: true,
        showPostTax: true,
        customTaxDragPct: 13
      },
      ui: {
        tab: "budget",
        theme: "auto",
        privacy: false,
        scheduleView: "auto" // "auto" | "cards" | "table"
      }
    };
  }

  // Completely generic demo profile (NOT any individual's personal data)
  function getDemoProfile(currency) {
    const base = getDefaultState();
    const isInr = currency === "INR";
    const scale = isInr ? 1 : 0.05; // ₹1,00,000 -> ~5,000 USD/EUR/GBP
    const r = (v) => Math.round(v * scale);

    base.currency = currency;
    base.income = isInr ? 100000 : 5000;
    base.budgetMode = "balanced";
    base.items = [
      { id: "rent", name: "Rent / Housing", amount: r(18000), bucket: "needs", color: "#0ea5e9", max: r(100000) },
      { id: "utilities", name: "Groceries & Utilities", amount: r(10000), bucket: "needs", color: "#14b8a6", max: r(60000) },
      { id: "family", name: "Family / Dependents", amount: r(8000), bucket: "needs", color: "#f59e0b", max: r(60000) },
      { id: "living", name: "Commute & Personal", amount: r(7000), bucket: "needs", color: "#8b5cf6", max: r(60000) },
      { id: "wants", name: "Dining, Travel & Wants", amount: r(7000), bucket: "wants", color: "#ec4899", max: r(60000) }
    ];
    base.creditCards = [
      { id: "cc_demo_1", name: "Everyday Card", amount: r(6000), kind: "need", apr: 36 }
    ];
    const p1 = derivePrincipalFromRateTenureEmi(13.0, 24, r(12000));
    const p2 = derivePrincipalFromRateTenureEmi(9.5, 36, r(9500));
    base.loans = [
      {
        id: "loan_demo_1",
        name: "Sample Personal Loan",
        type: "personal",
        calcMode: "rate_tenure_emi",
        rate: 13.0,
        tenureMonths: 24,
        emi: r(12000),
        principal: Math.round(p1),
        penaltyPct: 3.0,
        penaltyGst: isInr,
        taxDeductible: false,
        taxSlabPct: isInr ? 20 : 22,
        color: "#f43f5e"
      },
      {
        id: "loan_demo_2",
        name: "Sample Car Loan",
        type: "car",
        calcMode: "rate_tenure_emi",
        rate: 9.5,
        tenureMonths: 36,
        emi: r(9500),
        principal: Math.round(p2),
        penaltyPct: 2.0,
        penaltyGst: isInr,
        taxDeductible: false,
        taxSlabPct: isInr ? 20 : 22,
        color: "#6366f1"
      }
    ];
    base.sips = [
      { id: "sip_demo_1", name: "Index Fund SIP", category: "index", amount: r(6000), expectedReturn: 11.5 }
    ];
    base.emergency = { current: r(150000), targetMonths: 6 };
    base.sim.penaltyAmt = r(100000);
    base.sim.selectedLoanId = "loan_demo_1";
    base.sim.penaltyLoanId = "loan_demo_1";
    base.sim.whatIfEmi = r(15000);
    base.wealth.startingCorpus = r(100000);
    return base;
  }

  // ---------------- Math: Loan 3-Way Solver ----------------

  function derivePrincipalFromRateTenureEmi(annualRate, months, emi) {
    const n = Math.max(0, Number(months) || 0);
    const e = Math.max(0, Number(emi) || 0);
    if (n <= 0 || e <= 0) return 0;
    const r = Math.max(0, Number(annualRate) || 0) / 100 / 12;
    if (r < 1e-9) return e * n;
    return e * (1 - Math.pow(1 + r, -n)) / r;
  }

  function deriveEmiFromRateTenurePrincipal(annualRate, months, principal) {
    const n = Math.max(0, Number(months) || 0);
    const p = Math.max(0, Number(principal) || 0);
    if (n <= 0 || p <= 0) return 0;
    const r = Math.max(0, Number(annualRate) || 0) / 100 / 12;
    if (r < 1e-9) return p / n;
    const f = Math.pow(1 + r, n);
    return p * (r * f) / (f - 1);
  }

  function deriveTenureFromPrincipalRateEmi(principal, annualRate, emi) {
    const p = Math.max(0, Number(principal) || 0);
    const e = Math.max(0, Number(emi) || 0);
    if (p <= 0 || e <= 0) return 0;
    const r = Math.max(0, Number(annualRate) || 0) / 100 / 12;
    if (r < 1e-9) return Math.ceil(p / e);
    if (e <= p * r) return Infinity; // negative amortization
    return Math.ceil(-Math.log(1 - (r * p) / e) / Math.log(1 + r));
  }

  function resolveLoanMetrics(loan) {
    const rate = Math.max(0, clampNum(loan.rate, 0));
    const mode = loan.calcMode || "rate_tenure_emi";
    let principal = Math.max(0, clampNum(loan.principal, 0));
    let tenureMonths = Math.max(0, Math.round(clampNum(loan.tenureMonths, 0)));
    let emi = Math.max(0, clampNum(loan.emi, 0));
    let invalid = false;

    if (mode === "rate_tenure_emi") {
      principal = Math.round(derivePrincipalFromRateTenureEmi(rate, tenureMonths, emi));
    } else if (mode === "rate_tenure_principal") {
      emi = Math.round(deriveEmiFromRateTenurePrincipal(rate, tenureMonths, principal));
    } else if (mode === "principal_rate_emi") {
      const t = deriveTenureFromPrincipalRateEmi(principal, rate, emi);
      if (!Number.isFinite(t)) {
        invalid = true;
        tenureMonths = 0;
      } else {
        tenureMonths = t;
      }
    }

    const totalOutflow = !invalid && tenureMonths > 0 ? emi * tenureMonths : 0;
    const totalInterest = !invalid && totalOutflow > principal ? totalOutflow - principal : 0;
    const slab = loan.taxDeductible ? Math.max(0, Math.min(45, clampNum(loan.taxSlabPct, 0))) : 0;
    const effectiveRate = loan.taxDeductible ? rate * (1 - (slab * 1.04) / 100) : rate;

    return {
      principal,
      tenureMonths,
      emi,
      rate,
      effectiveRate,
      totalOutflow,
      totalInterest,
      invalid
    };
  }

  // ---------------- Formatters & Helpers ----------------

  function clampNum(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function getCurrMeta(code) {
    return CURRENCIES[code] || CURRENCIES.INR;
  }

  function makeFmt(currCode) {
    const meta = getCurrMeta(currCode);
    const full = new Intl.NumberFormat(meta.locale, { maximumFractionDigits: 0 });
    function fmtMoney(n) {
      const val = Number.isFinite(n) ? Math.round(n) : 0;
      const sign = val < 0 ? "-" : "";
      return sign + meta.symbol + full.format(Math.abs(val));
    }
    function fmtCompact(n) {
      const val = Number.isFinite(n) ? n : 0;
      const sign = val < 0 ? "-" : "";
      const abs = Math.abs(val);
      if (currCode === "INR") {
        if (abs >= 1e7) return sign + meta.symbol + (abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2) + "Cr";
        if (abs >= 1e5) return sign + meta.symbol + (abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2) + "L";
        if (abs >= 1e3) return sign + meta.symbol + (abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "k";
        return sign + meta.symbol + Math.round(abs);
      }
      if (abs >= 1e9) return sign + meta.symbol + (abs / 1e9).toFixed(2) + "B";
      if (abs >= 1e6) return sign + meta.symbol + (abs / 1e6).toFixed(2) + "M";
      if (abs >= 1e3) return sign + meta.symbol + (abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "k";
      return sign + meta.symbol + Math.round(abs);
    }
    return { meta, fmtMoney, fmtCompact };
  }

  function fmtPct(n, d) {
    const digits = d === undefined ? 1 : d;
    if (!Number.isFinite(n)) return "0%";
    return n.toFixed(digits) + "%";
  }

  function fmtMonthYear(startYear, startMonth, offsetMonths) {
    if (!offsetMonths || offsetMonths <= 0) return "—";
    const total = startYear * 12 + startMonth + (offsetMonths - 1);
    const y = Math.floor(total / 12);
    const m = total % 12;
    return MONTH_NAMES[m] + " " + y;
  }

  function deepMergeDefaults(saved) {
    const base = getDefaultState();
    if (!saved || typeof saved !== "object") return base;
    return {
      ...base,
      ...saved,
      items: Array.isArray(saved.items) && saved.items.length ? saved.items : base.items,
      creditCards: Array.isArray(saved.creditCards) ? saved.creditCards : [],
      loans: Array.isArray(saved.loans) ? saved.loans : [],
      sips: Array.isArray(saved.sips) ? saved.sips : [],
      emergency: { ...base.emergency, ...(saved.emergency || {}) },
      sim: { ...base.sim, ...(saved.sim || {}) },
      debt: { ...base.debt, ...(saved.debt || {}) },
      wealth: { ...base.wealth, ...(saved.wealth || {}) },
      ui: { ...base.ui, ...(saved.ui || {}) }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      return deepMergeDefaults(JSON.parse(raw));
    } catch (e) {
      return getDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function niceMax(val) {
    if (!Number.isFinite(val) || val <= 0) return 100000;
    const exp = Math.pow(10, Math.floor(Math.log10(val)));
    const f = val / exp;
    let nice = 10;
    if (f <= 1.2) nice = 1.2;
    else if (f <= 1.5) nice = 1.5;
    else if (f <= 2) nice = 2;
    else if (f <= 2.5) nice = 2.5;
    else if (f <= 3) nice = 3;
    else if (f <= 4) nice = 4;
    else if (f <= 5) nice = 5;
    else if (f <= 6) nice = 6;
    else if (f <= 8) nice = 8;
    return nice * exp;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function csvEscape(v) {
    const s = String(v == null ? "" : v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function useIsMobile(maxPx) {
    const query = `(max-width: ${maxPx || 719}px)`;
    const [matches, setMatches] = useState(() =>
      typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false
    );
    useEffect(() => {
      if (!window.matchMedia) return;
      const mq = window.matchMedia(query);
      const onChange = () => setMatches(mq.matches);
      onChange();
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
      return () => {
        if (mq.removeEventListener) mq.removeEventListener("change", onChange);
        else if (mq.removeListener) mq.removeListener(onChange);
      };
    }, [query]);
    return matches;
  }

  // ---------------- Inline SVG Icons (Offline Ready) ----------------

  function Icon(props) {
    const name = props.name;
    const size = props.size || 18;
    const paths = {
      wallet: [
        h("path", { key: 1, d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" }),
        h("path", { key: 2, d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" })
      ],
      scale: [
        h("path", { key: 1, d: "m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" }),
        h("path", { key: 2, d: "m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" }),
        h("path", { key: 3, d: "M7 21h10" }),
        h("path", { key: 4, d: "M12 3v18" }),
        h("path", { key: 5, d: "M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" })
      ],
      flame: [
        h("path", { key: 1, d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" })
      ],
      trending: [
        h("polyline", { key: 1, points: "22 7 13.5 15.5 8.5 10.5 2 17" }),
        h("polyline", { key: 2, points: "16 7 22 7 22 13" })
      ],
      sun: [
        h("circle", { key: 1, cx: 12, cy: 12, r: 4 }),
        h("path", { key: 2, d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" })
      ],
      moon: [
        h("path", { key: 1, d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" })
      ],
      eye: [
        h("path", { key: 1, d: "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" }),
        h("circle", { key: 2, cx: 12, cy: 12, r: 3 })
      ],
      eyeOff: [
        h("path", { key: 1, d: "M9.88 9.88a3 3 0 1 0 4.24 4.24" }),
        h("path", { key: 2, d: "M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" }),
        h("path", { key: 3, d: "M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" }),
        h("line", { key: 4, x1: 2, y1: 2, x2: 22, y2: 22 })
      ],
      download: [
        h("path", { key: 1, d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
        h("polyline", { key: 2, points: "7 10 12 15 17 10" }),
        h("line", { key: 3, x1: 12, y1: 15, x2: 12, y2: 3 })
      ],
      upload: [
        h("path", { key: 1, d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
        h("polyline", { key: 2, points: "17 8 12 3 7 8" }),
        h("line", { key: 3, x1: 12, y1: 3, x2: 12, y2: 15 })
      ],
      settings: [
        h("circle", { key: 1, cx: 12, cy: 12, r: 3 }),
        h("path", { key: 2, d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" })
      ],
      info: [
        h("circle", { key: 1, cx: 12, cy: 12, r: 10 }),
        h("line", { key: 2, x1: 12, y1: 16, x2: 12, y2: 12 }),
        h("line", { key: 3, x1: 12, y1: 8, x2: 12.01, y2: 8 })
      ],
      trash: [
        h("polyline", { key: 1, points: "3 6 5 6 21 6" }),
        h("path", { key: 2, d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" })
      ],
      plus: [
        h("line", { key: 1, x1: 12, y1: 5, x2: 12, y2: 19 }),
        h("line", { key: 2, x1: 5, y1: 12, x2: 19, y2: 12 })
      ],
      smartphone: [
        h("rect", { key: 1, x: 5, y: 2, width: 14, height: 20, rx: 2, ry: 2 }),
        h("line", { key: 2, x1: 12, y1: 18, x2: 12.01, y2: 18 })
      ],
      check: [
        h("polyline", { key: 1, points: "20 6 9 17 4 12" })
      ],
      x: [
        h("line", { key: 1, x1: 18, y1: 6, x2: 6, y2: 18 }),
        h("line", { key: 2, x1: 6, y1: 6, x2: 18, y2: 18 })
      ],
      shield: [
        h("path", { key: 1, d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
      ],
      alert: [
        h("path", { key: 1, d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" }),
        h("line", { key: 2, x1: 12, y1: 9, x2: 12, y2: 13 }),
        h("line", { key: 3, x1: 12, y1: 17, x2: 12.01, y2: 17 })
      ],
      card: [
        h("rect", { key: 1, x: 2, y: 5, width: 20, height: 14, rx: 2 }),
        h("line", { key: 2, x1: 2, y1: 10, x2: 22, y2: 10 })
      ],
      sparkles: [
        h("path", { key: 1, d: "m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" })
      ],
      arrowDown: [
        h("line", { key: 1, x1: 12, y1: 5, x2: 12, y2: 19 }),
        h("polyline", { key: 2, points: "19 12 12 19 5 12" })
      ],
      table: [
        h("rect", { key: 1, x: 3, y: 3, width: 18, height: 18, rx: 2 }),
        h("line", { key: 2, x1: 3, y1: 9, x2: 21, y2: 9 }),
        h("line", { key: 3, x1: 3, y1: 15, x2: 21, y2: 15 }),
        h("line", { key: 4, x1: 9, y1: 3, x2: 9, y2: 21 })
      ],
      list: [
        h("line", { key: 1, x1: 8, y1: 6, x2: 21, y2: 6 }),
        h("line", { key: 2, x1: 8, y1: 12, x2: 21, y2: 12 }),
        h("line", { key: 3, x1: 8, y1: 18, x2: 21, y2: 18 }),
        h("line", { key: 4, x1: 3, y1: 6, x2: 3.01, y2: 6 }),
        h("line", { key: 5, x1: 3, y1: 12, x2: 3.01, y2: 12 }),
        h("line", { key: 6, x1: 3, y1: 18, x2: 3.01, y2: 18 })
      ]
    };
    return h(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: props.className || "",
        style: props.style
      },
      paths[name] || null
    );
  }

  // ---------------- Unified Debt Payoff Simulation Engine ----------------

  function buildUnifiedDebts(state) {
    const debts = [];
    // Revolving credit cards carry highest APR and minimal minimum due (~5% of bill)
    state.creditCards.forEach((cc, i) => {
      if (cc.kind === "revolving" && clampNum(cc.amount, 0) > 0) {
        const bal = Math.max(0, clampNum(cc.amount, 0));
        const apr = Math.max(0, clampNum(cc.apr, 36));
        const minDue = Math.min(bal, Math.max(bal * 0.05, 500));
        debts.push({
          id: cc.id,
          name: cc.name + " (CC)",
          source: "card",
          principal: bal,
          rate: apr,
          effectiveRate: apr,
          emi: Math.round(minDue),
          penaltyPct: 0,
          penaltyGst: false,
          color: "#f43f5e",
          tenureMonths: 0,
          idx: i
        });
      }
    });
    state.loans.forEach((l, i) => {
      const m = resolveLoanMetrics(l);
      if (m.principal > 0 && m.emi > 0) {
        debts.push({
          id: l.id,
          name: l.name,
          source: "loan",
          principal: m.principal,
          rate: m.rate,
          effectiveRate: m.effectiveRate,
          emi: m.emi,
          penaltyPct: Math.max(0, clampNum(l.penaltyPct, 0)),
          penaltyGst: !!l.penaltyGst,
          color: l.color || DEBT_COLORS[(i + 1) % DEBT_COLORS.length],
          tenureMonths: m.tenureMonths,
          invalid: m.invalid
        });
      }
    });
    return debts;
  }

  function simulateDebts(debts, extraMonthly, opts) {
    const o = opts || {};
    const strategy = o.strategy || "avalanche"; // "avalanche" | "snowball" | "balanced"
    const rollover = o.rollover !== false;
    const sipSplitPct = strategy === "balanced" ? Math.max(0, Math.min(90, clampNum(o.sipSplitPct, 0))) : 0;
    const applyPen = o.applyPenalty !== false;
    const maxMonths = 360;

    const list = debts.map((d) => ({
      id: d.id,
      name: d.name,
      rate: Math.max(0, clampNum(d.rate, 0)),
      effectiveRate: Math.max(0, clampNum(d.effectiveRate, d.rate)),
      emi: Math.max(0, clampNum(d.emi, 0)),
      bal: Math.max(0, clampNum(d.principal, 0)),
      penaltyPct: applyPen ? Math.max(0, clampNum(d.penaltyPct, 0)) : 0,
      penaltyGst: !!d.penaltyGst,
      closedMonth: Math.max(0, clampNum(d.principal, 0)) <= 0.5 ? 0 : null,
      negAmort: false
    }));

    list.forEach((d) => {
      if (d.bal > 0.5 && d.emi <= d.bal * (d.rate / 100 / 12) + 0.01) {
        d.negAmort = true;
      }
    });

    const getPriority = () => {
      const active = list.filter((d) => d.bal > 0.5);
      if (strategy === "snowball") {
        // Always pay revolving CC first if it's high APR? Pure snowball sorts by smallest balance.
        return active.sort((a, b) => a.bal - b.bal || b.effectiveRate - a.effectiveRate);
      }
      return active.sort((a, b) => b.effectiveRate - a.effectiveRate || a.bal - b.bal);
    };

    const rows = [];
    let totalInterest = 0;
    let totalPenalty = 0;
    let totalSip = 0;
    let month = 0;

    rows.push({
      month: 0,
      totalBalance: list.reduce((s, d) => s + d.bal, 0),
      byId: list.reduce((m, d) => ({ ...m, [d.id]: d.bal }), {}),
      paidById: {},
      extraById: {},
      interest: 0,
      penalty: 0,
      cumInterest: 0,
      sipContrib: 0,
      closedIds: []
    });

    while (list.some((d) => d.bal > 0.5) && month < maxMonths) {
      month += 1;
      let mInt = 0;
      let mPen = 0;
      let freedEmi = 0;
      const paidById = {};
      const extraById = {};
      const closedIds = [];

      // 1. Accrue monthly interest
      list.forEach((d) => {
        if (d.bal > 0.5) {
          const i = d.bal * (d.rate / 100 / 12);
          d.bal += i;
          mInt += i;
        }
      });

      // 2. Pay regular minimum / EMIs
      list.forEach((d) => {
        if (d.bal > 0.5) {
          const p = Math.min(d.bal, d.emi);
          d.bal = Math.max(0, d.bal - p);
          paidById[d.id] = p;
          if (rollover && d.emi > p) freedEmi += d.emi - p;
        } else {
          paidById[d.id] = 0;
          if (rollover) freedEmi += d.emi;
        }
      });

      // 3. Apply extra cash + freed EMIs according to strategy
      const sipThisMonth = extraMonthly > 0 ? extraMonthly * (sipSplitPct / 100) : 0;
      const extraBudget = extraMonthly > 0 ? extraMonthly - sipThisMonth : 0;
      let avail = extraBudget + freedEmi;

      if (avail > 0.5) {
        const order = getPriority();
        for (const d of order) {
          if (avail <= 0.5) break;
          if (d.bal <= 0.5) continue;
          const effPen = (d.penaltyPct / 100) * (d.penaltyGst ? 1.18 : 1);
          const maxCash = d.bal * (1 + effPen);
          const cashUsed = Math.min(avail, maxCash);
          const prinPaid = cashUsed / (1 + effPen);
          const penPaid = cashUsed - prinPaid;
          d.bal = Math.max(0, d.bal - prinPaid);
          avail -= cashUsed;
          mPen += penPaid;
          extraById[d.id] = (extraById[d.id] || 0) + prinPaid;
        }
      }

      // 4. Mark newly closed debts
      list.forEach((d) => {
        if (d.closedMonth === null && d.bal <= 0.5) {
          d.bal = 0;
          d.closedMonth = month;
          closedIds.push(d.id);
        }
      });

      totalInterest += mInt;
      totalPenalty += mPen;
      totalSip += sipThisMonth;

      rows.push({
        month,
        totalBalance: list.reduce((s, d) => s + d.bal, 0),
        byId: list.reduce((m, d) => ({ ...m, [d.id]: d.bal }), {}),
        paidById,
        extraById,
        interest: mInt,
        penalty: mPen,
        cumInterest: totalInterest,
        sipContrib: sipThisMonth,
        closedIds
      });
    }

    const closedMap = list.reduce((m, d) => ({ ...m, [d.id]: d.closedMonth }), {});
    const negAmortAny = list.some((d) => d.negAmort);
    const hitCap = month >= maxMonths && list.some((d) => d.bal > 0.5);

    return {
      rows,
      months: month,
      totalInterest,
      totalPenalty,
      totalSip,
      closedMap,
      negAmortAny,
      hitCap
    };
  }

  function calcAnnuityFV(monthly, annualPct, months) {
    if (months <= 0) return 0;
    const r = annualPct / 100 / 12;
    if (Math.abs(r) < 1e-9) return monthly * months;
    return monthly * ((Math.pow(1 + r, months) - 1) / r);
  }

  // ---------------- Starter SIP Recommendation Engine ----------------

  function buildRecommendedSips(amount, budgetMode, currency) {
    const avail = Math.max(0, Math.round(amount));
    if (avail <= 0) return [];
    const roundStep = (v) => (currency === "INR" ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);

    let splits;
    if (budgetMode === "conservative") {
      splits = [
        { name: "Liquid / Short-Term Debt Fund", category: "debt", pct: 40, note: "Stability & near-term cushion" },
        { name: "Large-Cap / Nifty 50 Index", category: "index", pct: 40, note: "Steady core equity compounding" },
        { name: "Hybrid / Gold Stabilizer", category: "hybrid", pct: 20, note: "Lower volatility diversification" }
      ];
    } else if (budgetMode === "maxsave") {
      splits = [
        { name: "Large-Cap / Index Equity", category: "index", pct: 55, note: "Core low-cost equity growth" },
        { name: "Flexi / Mid-Cap Equity", category: "flexi", pct: 35, note: "Higher long-term compounding" },
        { name: "Debt / Gold Hedge", category: "gold", pct: 10, note: "Rebalancing stabilizer" }
      ];
    } else {
      splits = [
        { name: "Large-Cap / Index Equity", category: "index", pct: 55, note: "Core low-cost equity bucket" },
        { name: "Flexi / Mid-Cap Equity", category: "flexi", pct: 25, note: "Diversified growth sleeve" },
        { name: "Debt / Liquid / Hybrid", category: "debt", pct: 20, note: "Cushion & drawdown buffer" }
      ];
    }

    let running = 0;
    return splits.map((s, idx) => {
      const val = idx === splits.length - 1 ? Math.max(0, avail - running) : roundStep((avail * s.pct) / 100);
      running += val;
      return {
        ...s,
        amount: val,
        expectedReturn: SIP_CATEGORIES[s.category].defaultReturn,
        color: SIP_CATEGORIES[s.category].color
      };
    });
  }

  // ---------------- Reusable UI Controls ----------------

  function SliderRow(props) {
    const { label, color, value, min, max, step, onChange, prefix, suffix, inputClass, hint, disabled } = props;
    const [text, setText] = useState(String(value));
    const focused = useRef(false);

    useEffect(() => {
      if (!focused.current) setText(String(value));
    }, [value]);

    const effMax = Math.max(max, value, min + 1);
    const pct = Math.min(100, Math.max(0, ((value - min) / (effMax - min)) * 100));

    return h(
      "div",
      { className: "control-row", style: disabled ? { opacity: 0.55 } : undefined },
      h(
        "div",
        { className: "control-top" },
        h(
          "div",
          { className: "control-label" },
          color ? h("span", { className: "dot", style: { background: color } }) : null,
          h("span", null, label),
          props.badge || null
        ),
        h(
          "div",
          { className: "num-input-wrap" },
          prefix ? h("span", { className: "num-prefix" }, prefix) : null,
          h("input", {
            type: "number",
            className: "num-input " + (inputClass || ""),
            value: text,
            step: step || 1,
            min: 0,
            disabled,
            onFocus: () => { focused.current = true; },
            onChange: (e) => {
              const raw = e.target.value;
              setText(raw);
              if (raw === "" || raw === "-") return;
              const num = Number(raw);
              if (Number.isFinite(num) && num >= 0) onChange(num);
            },
            onBlur: () => {
              focused.current = false;
              const num = Number(text);
              const safe = Number.isFinite(num) ? Math.max(0, num) : value;
              onChange(safe);
              setText(String(safe));
            }
          }),
          suffix ? h("span", { className: "num-suffix" }, suffix) : null
        )
      ),
      h("input", {
        type: "range",
        className: "slider",
        min,
        max: effMax,
        step: step || 1,
        value: Math.min(Math.max(value, min), effMax),
        disabled,
        onChange: (e) => onChange(Number(e.target.value)),
        style: {
          background: `linear-gradient(to right, var(--emerald-dark) 0%, var(--emerald-dark) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`
        }
      }),
      hint ? h("div", { className: "small-note" }, hint) : null
    );
  }

  function SwitchToggle(props) {
    return h(
      "div",
      { className: "toggle-row" },
      h("div", { style: { minWidth: 0, flex: 1 } },
        h("div", null, props.label),
        props.sub ? h("div", { className: "small-note", style: { marginTop: "2px", fontWeight: 500 } }, props.sub) : null
      ),
      h(
        "button",
        {
          type: "button",
          className: "switch" + (props.checked ? " on" : ""),
          role: "switch",
          "aria-checked": !!props.checked,
          onClick: () => props.onChange(!props.checked)
        },
        h("span", { className: "switch-knob" })
      )
    );
  }

  function KpiCard(props) {
    return h(
      "div",
      { className: "kpi-card" + (props.accent ? " accent-" + props.accent : "") },
      h("div", { className: "kpi-label" }, props.label),
      h("div", { className: "kpi-value tabular" + (props.money ? " money" : "") }, props.value),
      props.meta ? h("div", { className: "kpi-meta tabular" }, props.meta) : null
    );
  }

  function ViewToggle(props) {
    const { effectiveView, onChange } = props;
    return h(
      "div",
      { className: "segmented auto-width", role: "group", "aria-label": "Schedule layout" },
      h("button", {
        type: "button",
        className: "seg-btn" + (effectiveView === "cards" ? " active" : ""),
        onClick: () => onChange("cards"),
        style: { gap: "4px" }
      }, h(Icon, { name: "list", size: 13 }), "Cards"),
      h("button", {
        type: "button",
        className: "seg-btn" + (effectiveView === "table" ? " active" : ""),
        onClick: () => onChange("table"),
        style: { gap: "4px" }
      }, h(Icon, { name: "table", size: 13 }), "Table")
    );
  }

  // ---------------- Responsive Interactive SVG Charts ----------------

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeDonutArc(cx, cy, rOuter, rInner, startAngle, endAngle) {
    const span = Math.min(359.99, Math.max(0.1, endAngle - startAngle));
    const end = startAngle + span;
    const p1 = polarToCartesian(cx, cy, rOuter, end);
    const p2 = polarToCartesian(cx, cy, rOuter, startAngle);
    const p3 = polarToCartesian(cx, cy, rInner, startAngle);
    const p4 = polarToCartesian(cx, cy, rInner, end);
    const largeArc = span > 180 ? 1 : 0;
    return [
      "M", p1.x, p1.y,
      "A", rOuter, rOuter, 0, largeArc, 0, p2.x, p2.y,
      "L", p3.x, p3.y,
      "A", rInner, rInner, 0, largeArc, 1, p4.x, p4.y,
      "Z"
    ].join(" ");
  }

  function DonutChart(props) {
    const { segments, centerLabel, centerValue, fmt } = props;
    const [activeIdx, setActiveIdx] = useState(null);
    const total = segments.reduce((s, d) => s + Math.max(0, d.value), 0);

    let cursor = 0;
    const slices = segments
      .filter((d) => d.value > 0)
      .map((d, i) => {
        const angle = total > 0 ? (d.value / total) * 360 : 0;
        const start = cursor;
        const end = cursor + angle;
        cursor = end;
        return { ...d, idx: i, start, end, pct: total > 0 ? (d.value / total) * 100 : 0 };
      });

    const active = activeIdx !== null && slices[activeIdx] ? slices[activeIdx] : null;
    const size = 210;
    const cx = size / 2;
    const cy = size / 2;

    return h(
      "div",
      { className: "donut-layout" },
      h(
        "svg",
        {
          className: "donut-svg",
          viewBox: `0 0 ${size} ${size}`,
          onMouseLeave: () => setActiveIdx(null)
        },
        total <= 0
          ? h("circle", { cx, cy, r: 74, fill: "none", stroke: "var(--border)", strokeWidth: 26 })
          : slices.map((s) =>
              h("path", {
                key: s.label,
                d: describeDonutArc(
                  cx, cy,
                  active && active.idx === s.idx ? 94 : 88,
                  active && active.idx === s.idx ? 54 : 58,
                  s.start,
                  s.end - (slices.length > 1 ? 1.1 : 0)
                ),
                fill: s.color,
                opacity: active && active.idx !== s.idx ? 0.45 : 1,
                style: { cursor: "pointer", transition: "all 0.16s ease" },
                onMouseEnter: () => setActiveIdx(s.idx),
                onClick: () => setActiveIdx(activeIdx === s.idx ? null : s.idx)
              })
            ),
        h("text", { x: cx, y: cy - 8, textAnchor: "middle", fontSize: 10.5, fontWeight: 600, fill: "var(--text-soft)" },
          active ? active.label.slice(0, 18) : centerLabel
        ),
        h("text", { x: cx, y: cy + 14, textAnchor: "middle", fontSize: 17.5, fontWeight: 800, fill: "var(--text)", className: "money tabular" },
          active ? fmt.fmtCompact(active.value) : centerValue
        ),
        active
          ? h("text", { x: cx, y: cy + 31, textAnchor: "middle", fontSize: 11, fontWeight: 700, fill: active.color }, fmtPct(active.pct))
          : null
      ),
      h(
        "div",
        { className: "donut-list" },
        slices.length === 0
          ? h("div", { className: "small-note", style: { textAlign: "center" } }, "Enter your take-home and expenses above to see the breakdown.")
          : slices.map((s) =>
              h(
                "div",
                {
                  key: s.label,
                  className: "donut-row" + (active && active.idx === s.idx ? " active" : ""),
                  onMouseEnter: () => setActiveIdx(s.idx),
                  onMouseLeave: () => setActiveIdx(null),
                  onClick: () => setActiveIdx(activeIdx === s.idx ? null : s.idx)
                },
                h("div", { style: { display: "flex", alignItems: "center", gap: "7px", minWidth: 0 } },
                  h("span", { className: "dot", style: { background: s.color } }),
                  h("span", { style: { fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.label)
                ),
                h("div", { style: { textAlign: "right", flexShrink: 0 } },
                  h("span", { className: "tabular money", style: { fontWeight: 700, marginRight: "5px" } }, fmt.fmtCompact(s.value)),
                  h("span", { className: "tabular", style: { fontSize: "10.5px", color: "var(--text-soft)" } }, fmtPct(s.pct))
                )
              )
            )
      )
    );
  }

  function LineAreaChart(props) {
    const { data, series, height, fmt, xLabelKey } = props;
    const [hoverIdx, setHoverIdx] = useState(null);
    const svgRef = useRef(null);

    const W = 680;
    const H = height || 265;
    const pad = { top: 18, right: 16, bottom: 32, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const maxRaw = useMemo(() => {
      let m = 0;
      data.forEach((d) => {
        series.forEach((s) => {
          const v = d[s.key];
          if (Number.isFinite(v) && v > m) m = v;
        });
      });
      return m;
    }, [data, series]);

    const yMax = niceMax(maxRaw);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMax * t);
    const count = data.length;
    const xOf = (i) => (count <= 1 ? pad.left + plotW / 2 : pad.left + (i / (count - 1)) * plotW);
    const yOf = (v) => pad.top + plotH - Math.max(0, Math.min(1, yMax > 0 ? v / yMax : 0)) * plotH;
    const xStep = Math.max(1, Math.ceil(count / 6));

    function updateHover(clientX) {
      if (!svgRef.current || count === 0) return;
      const rect = svgRef.current.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      setHoverIdx(Math.round(frac * (count - 1)));
    }

    const activeIdx = hoverIdx !== null && data[hoverIdx] ? hoverIdx : null;
    const active = activeIdx !== null ? data[activeIdx] : null;
    const mobilePt = active || (count > 0 ? data[count - 1] : null);
    const gradId = useMemo(() => "area-grad-" + Math.random().toString(36).slice(2, 8), []);
    const fillSeries = series.find((s) => s.fill);

    return h(
      "div",
      { className: "chart-wrap" },

      // Mobile non-overlapping readout bar
      mobilePt
        ? h("div", { className: "chart-mobile-readout" },
            h("span", { style: { fontWeight: 700, color: "var(--text)" } },
              active ? (active.tooltipTitle || active[xLabelKey || "label"]) : `Latest (${mobilePt.tooltipTitle || mobilePt[xLabelKey || "label"]})`
            ),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px 10px" } },
              series.map((s) =>
                h("span", { key: s.key, style: { display: "inline-flex", alignItems: "center", gap: "4px", fontWeight: 700 }, className: "tabular money" },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  fmt.fmtCompact(mobilePt[s.key] || 0)
                )
              )
            )
          )
        : null,

      h(
        "svg",
        {
          ref: svgRef,
          viewBox: `0 0 ${W} ${H}`,
          style: { width: "100%", height: "auto", display: "block", touchAction: "pan-y" },
          onMouseMove: (e) => updateHover(e.clientX),
          onMouseLeave: () => setHoverIdx(null),
          onTouchStart: (e) => { if (e.touches && e.touches[0]) updateHover(e.touches[0].clientX); },
          onTouchMove: (e) => { if (e.touches && e.touches[0]) updateHover(e.touches[0].clientX); }
        },
        fillSeries
          ? h("defs", null,
              h("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" },
                h("stop", { offset: "0%", stopColor: fillSeries.color, stopOpacity: 0.24 }),
                h("stop", { offset: "100%", stopColor: fillSeries.color, stopOpacity: 0.01 })
              )
            )
          : null,

        ticks.map((tv, i) => {
          const y = yOf(tv);
          return h("g", { key: i },
            h("line", {
              x1: pad.left, y1: y, x2: W - pad.right, y2: y,
              stroke: i === 0 ? "var(--border-strong)" : "var(--border)",
              strokeDasharray: i === 0 ? undefined : "3 3"
            }),
            h("text", { x: pad.left - 8, y: y + 4, textAnchor: "end", fontSize: 10.5, fill: "var(--text-soft)", className: "tabular money" },
              fmt.fmtCompact(tv)
            )
          );
        }),

        data.map((d, i) => {
          if (i % xStep !== 0 && i !== count - 1) return null;
          return h("text", {
            key: i, x: xOf(i), y: H - 9,
            textAnchor: i === 0 ? "start" : i === count - 1 ? "end" : "middle",
            fontSize: 10.5, fill: "var(--text-soft)", className: "tabular"
          }, d[xLabelKey || "label"]);
        }),

        fillSeries && count > 1
          ? h("path", {
              d: data.map((d, i) => (i === 0 ? "M" : "L") + xOf(i).toFixed(1) + "," + yOf(d[fillSeries.key] || 0).toFixed(1)).join(" ") +
                ` L${xOf(count - 1).toFixed(1)},${yOf(0).toFixed(1)} L${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} Z`,
              fill: `url(#${gradId})`
            })
          : null,

        series.map((s) =>
          count === 0 ? null : h("polyline", {
            key: s.key,
            fill: "none",
            stroke: s.color,
            strokeWidth: s.strokeWidth || 2.6,
            strokeDasharray: s.dashed ? "6 4" : undefined,
            strokeLinejoin: "round",
            strokeLinecap: "round",
            points: data.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d[s.key] || 0).toFixed(1)}`).join(" ")
          })
        ),

        active
          ? h("g", null,
              h("line", { x1: xOf(activeIdx), y1: pad.top, x2: xOf(activeIdx), y2: pad.top + plotH, stroke: "var(--text-soft)", strokeDasharray: "3 3" }),
              series.map((s) =>
                h("circle", { key: s.key, cx: xOf(activeIdx), cy: yOf(active[s.key] || 0), r: 4.8, fill: s.color, stroke: "var(--surface)", strokeWidth: 2 })
              )
            )
          : null
      ),

      // Desktop floating tooltip
      active
        ? h("div", { className: "chart-tooltip", style: activeIdx > count / 2 ? { left: "12px" } : { right: "12px" } },
            h("div", { className: "tooltip-title tabular" }, active.tooltipTitle || active[xLabelKey || "label"]),
            series.map((s) =>
              h("div", { className: "tooltip-row", key: s.key },
                h("span", { style: { display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--text-muted)" } },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  s.shortLabel || s.label
                ),
                h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmt.fmtCompact(active[s.key] || 0))
              )
            )
          )
        : null,

      h("div", { className: "chart-legend" },
        series.map((s) =>
          h("div", { className: "legend-item", key: s.key },
            h("span", {
              className: "legend-swatch",
              style: s.dashed
                ? { background: "transparent", borderTop: `2.5px dashed ${s.color}`, height: 0 }
                : { background: s.color }
            }),
            h("span", null, s.label)
          )
        )
      )
    );
  }

  function StackedBarChart(props) {
    const { data, series, height, fmt, xLabelKey } = props;
    const [hoverIdx, setHoverIdx] = useState(null);
    const W = 680;
    const H = height || 245;
    const pad = { top: 18, right: 14, bottom: 32, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const totals = data.map((d) => series.reduce((sum, s) => sum + Math.max(0, d[s.key] || 0), 0));
    const yMax = niceMax(Math.max(0, ...totals));
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMax * t);
    const count = data.length || 1;
    const slotW = plotW / count;
    const barW = Math.max(6, Math.min(36, slotW * 0.62));
    const xStep = Math.max(1, Math.ceil(count / 8));
    const yOf = (v) => pad.top + plotH - (yMax > 0 ? v / yMax : 0) * plotH;

    const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
    const mobilePt = active || (data.length > 0 ? data[data.length - 1] : null);
    const mobileIdx = active ? hoverIdx : data.length - 1;

    return h(
      "div",
      { className: "chart-wrap" },

      mobilePt
        ? h("div", { className: "chart-mobile-readout" },
            h("span", { style: { fontWeight: 700 } }, active ? (active.tooltipTitle || active[xLabelKey || "label"]) : `Final (${mobilePt[xLabelKey || "label"]})`),
            h("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px 10px" } },
              series.map((s) =>
                h("span", { key: s.key, style: { display: "inline-flex", alignItems: "center", gap: "4px", fontWeight: 700 }, className: "tabular money" },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  fmt.fmtCompact(mobilePt[s.key] || 0)
                )
              )
            )
          )
        : null,

      h(
        "svg",
        { viewBox: `0 0 ${W} ${H}`, style: { width: "100%", height: "auto", display: "block" }, onMouseLeave: () => setHoverIdx(null) },
        ticks.map((tv, i) => {
          const y = yOf(tv);
          return h("g", { key: i },
            h("line", { x1: pad.left, y1: y, x2: W - pad.right, y2: y, stroke: i === 0 ? "var(--border-strong)" : "var(--border)", strokeDasharray: i === 0 ? undefined : "3 3" }),
            h("text", { x: pad.left - 8, y: y + 4, textAnchor: "end", fontSize: 10.5, fill: "var(--text-soft)", className: "tabular money" }, fmt.fmtCompact(tv))
          );
        }),
        data.map((d, i) => {
          const x = pad.left + i * slotW + (slotW - barW) / 2;
          let acc = 0;
          return h("g", {
            key: i, style: { cursor: "pointer" },
            onMouseEnter: () => setHoverIdx(i),
            onClick: () => setHoverIdx(hoverIdx === i ? null : i)
          },
            h("rect", { x: pad.left + i * slotW, y: pad.top, width: slotW, height: plotH, fill: hoverIdx === i ? "var(--surface-hover)" : "transparent", opacity: hoverIdx === i ? 0.5 : 1 }),
            series.map((s) => {
              const val = Math.max(0, d[s.key] || 0);
              const hPx = yMax > 0 ? (val / yMax) * plotH : 0;
              const y = pad.top + plotH - ((acc + val) / (yMax || 1)) * plotH;
              acc += val;
              return h("rect", { key: s.key, x, y, width: barW, height: Math.max(0, hPx), rx: 3, fill: s.color });
            }),
            i % xStep === 0 || i === count - 1
              ? h("text", { x: pad.left + i * slotW + slotW / 2, y: H - 9, textAnchor: "middle", fontSize: 10.5, fill: "var(--text-soft)", className: "tabular" }, d[xLabelKey || "label"])
              : null
          );
        })
      ),

      active
        ? h("div", { className: "chart-tooltip", style: hoverIdx > count / 2 ? { left: "12px" } : { right: "12px" } },
            h("div", { className: "tooltip-title tabular" }, active.tooltipTitle || active[xLabelKey || "label"]),
            series.map((s) =>
              h("div", { className: "tooltip-row", key: s.key },
                h("span", { style: { display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--text-muted)" } },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  s.label
                ),
                h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmt.fmtCompact(active[s.key] || 0))
              )
            ),
            h("div", { className: "tooltip-row", style: { borderTop: "1px solid var(--border)", paddingTop: "4px", marginTop: "4px" } },
              h("span", { style: { fontWeight: 700 } }, "Total"),
              h("span", { className: "tabular money", style: { fontWeight: 800 } }, fmt.fmtCompact(totals[mobileIdx] || 0))
            )
          )
        : null,

      h("div", { className: "chart-legend" },
        series.map((s) =>
          h("div", { className: "legend-item", key: s.key },
            h("span", { className: "legend-swatch box", style: { background: s.color } }),
            h("span", null, s.label)
          )
        )
      )
    );
  }

  // ---------------- Shared Editors: Loans, Credit Cards, SIPs ----------------

  function LoanEditorSection(props) {
    const { state, setState, fmt, toast, compact } = props;

    function addLoan(presetType) {
      const t = LOAN_TYPES[presetType || "personal"];
      const isInr = state.currency === "INR";
      const sampleEmi = isInr ? 10000 : 400;
      const tenure = presetType === "home" ? 180 : presetType === "car" ? 48 : 36;
      const p = Math.round(derivePrincipalFromRateTenureEmi(t.defaultRate, tenure, sampleEmi));
      const id = "loan_" + Date.now();
      setState((s) => ({
        ...s,
        loans: [
          ...s.loans,
          {
            id,
            name: t.label,
            type: presetType || "personal",
            calcMode: "rate_tenure_emi",
            rate: t.defaultRate,
            tenureMonths: tenure,
            emi: sampleEmi,
            principal: p,
            penaltyPct: t.defaultPenalty,
            penaltyGst: isInr && t.defaultPenalty > 0,
            taxDeductible: false,
            taxSlabPct: isInr ? 20 : 22,
            color: DEBT_COLORS[s.loans.length % DEBT_COLORS.length]
          }
        ]
      }));
      toast("Added " + t.label);
    }

    function updateLoan(id, patch) {
      setState((s) => ({
        ...s,
        loans: s.loans.map((l) => {
          if (l.id !== id) return l;
          const next = { ...l, ...patch };
          const m = resolveLoanMetrics(next);
          if (!m.invalid) {
            if (next.calcMode === "rate_tenure_emi") next.principal = m.principal;
            else if (next.calcMode === "rate_tenure_principal") next.emi = m.emi;
            else if (next.calcMode === "principal_rate_emi") next.tenureMonths = m.tenureMonths;
          }
          return next;
        })
      }));
    }

    function removeLoan(id) {
      setState((s) => ({ ...s, loans: s.loans.filter((l) => l.id !== id) }));
      toast("Loan removed");
    }

    return h(
      "div",
      { className: "card" },
      h("div", { className: "card-header" },
        h("div", null,
          h("h2", { className: "card-title" }, compact ? "Loans (Interest, Tenure & EMI)" : "Your Loans & EMIs"),
          h("p", { className: "card-sub" }, "Enter Interest, Tenure & EMI — remaining principal & total interest calculate automatically.")
        ),
        h("div", { className: "chip-row" },
          h("button", { type: "button", className: "btn btn-primary btn-sm", onClick: () => addLoan("personal") }, h(Icon, { name: "plus", size: 14 }), "Personal"),
          h("button", { type: "button", className: "btn btn-sm", onClick: () => addLoan("home") }, "+ Home"),
          h("button", { type: "button", className: "btn btn-sm", onClick: () => addLoan("car") }, "+ Car")
        )
      ),

      state.loans.length === 0
        ? h("div", { className: "empty-state" },
            h("p", { className: "empty-state-title" }, "No active loans added"),
            h("p", { className: "empty-state-sub" }, "Debt-free? Awesome! If you have any loan (Personal, Home, Car, Education), click a button above to enter its Interest Rate, Tenure, and EMI.")
          )
        : h("div", { className: "entity-list" },
            state.loans.map((loan) => {
              const m = resolveLoanMetrics(loan);
              const mode = loan.calcMode || "rate_tenure_emi";
              const typeMeta = LOAN_TYPES[loan.type] || LOAN_TYPES.other;

              return h("div", { className: "entity-card", key: loan.id },
                h("div", { className: "entity-head" },
                  h("div", { className: "entity-head-left" },
                    h("span", { className: "dot", style: { background: loan.color } }),
                    h("input", {
                      type: "text",
                      className: "text-input",
                      style: { fontWeight: 700, padding: "5px 8px", flex: 1, minWidth: "110px" },
                      value: loan.name,
                      onChange: (e) => updateLoan(loan.id, { name: e.target.value })
                    })
                  ),
                  h("div", { className: "entity-head-right" },
                    h("select", {
                      className: "text-input",
                      style: { width: "auto", padding: "5px 7px", fontSize: "11.5px" },
                      value: loan.type,
                      onChange: (e) => {
                        const nt = e.target.value;
                        const tm = LOAN_TYPES[nt] || LOAN_TYPES.other;
                        updateLoan(loan.id, { type: nt, taxDeductible: tm.taxEligible ? loan.taxDeductible : false });
                      }
                    }, Object.keys(LOAN_TYPES).map((k) => h("option", { key: k, value: k }, LOAN_TYPES[k].label))),
                    h("button", { type: "button", className: "icon-btn", title: "Remove loan", onClick: () => removeLoan(loan.id), style: { width: "30px", height: "30px" } },
                      h(Icon, { name: "trash", size: 14 })
                    )
                  )
                ),

                // Input mode selector
                h("div", { className: "segmented" },
                  h("button", { type: "button", className: "seg-btn" + (mode === "rate_tenure_emi" ? " active" : ""), onClick: () => updateLoan(loan.id, { calcMode: "rate_tenure_emi" }) }, "Rate + Tenure + EMI"),
                  h("button", { type: "button", className: "seg-btn" + (mode === "rate_tenure_principal" ? " active" : ""), onClick: () => updateLoan(loan.id, { calcMode: "rate_tenure_principal" }) }, "Rate + Tenure + Balance"),
                  h("button", { type: "button", className: "seg-btn" + (mode === "principal_rate_emi" ? " active" : ""), onClick: () => updateLoan(loan.id, { calcMode: "principal_rate_emi" }) }, "Balance + Rate + EMI")
                ),

                h("div", { className: "form-grid-3" },
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, "Interest Rate (% p.a.)"),
                    h("input", {
                      type: "number", className: "field-input", min: 0, max: 50, step: 0.1,
                      value: loan.rate,
                      onChange: (e) => updateLoan(loan.id, { rate: Math.max(0, clampNum(e.target.value, 0)) })
                    })
                  ),
                  mode !== "principal_rate_emi"
                    ? h("div", { className: "field-cell" },
                        h("label", { className: "field-label" }, "Remaining Tenure (Months)"),
                        h("input", {
                          type: "number", className: "field-input", min: 1, max: 360, step: 1,
                          value: loan.tenureMonths,
                          onChange: (e) => updateLoan(loan.id, { tenureMonths: Math.max(1, Math.round(clampNum(e.target.value, 1))) })
                        })
                      )
                    : h("div", { className: "field-cell" },
                        h("label", { className: "field-label" }, `Remaining Balance (${fmt.meta.symbol})`),
                        h("input", {
                          type: "number", className: "field-input", min: 0,
                          value: loan.principal,
                          onChange: (e) => updateLoan(loan.id, { principal: Math.max(0, clampNum(e.target.value, 0)) })
                        })
                      ),
                  mode !== "rate_tenure_principal"
                    ? h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, `Monthly EMI (${fmt.meta.symbol})`),
                        h("input", {
                          type: "number", className: "field-input", min: 0,
                          value: loan.emi,
                          onChange: (e) => updateLoan(loan.id, { emi: Math.max(0, clampNum(e.target.value, 0)) })
                        })
                      )
                    : h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, `Remaining Balance (${fmt.meta.symbol})`),
                        h("input", {
                          type: "number", className: "field-input", min: 0,
                          value: loan.principal,
                          onChange: (e) => updateLoan(loan.id, { principal: Math.max(0, clampNum(e.target.value, 0)) })
                        })
                      )
                ),

                m.invalid
                  ? h("div", { className: "notice-banner rose", style: { padding: "8px 10px", fontSize: "11.5px" } },
                      h(Icon, { name: "alert", size: 15 }),
                      h("span", null, "EMI is too low to cover monthly interest. Increase EMI or verify balance & rate.")
                    )
                  : h("div", { className: "mini-stat-grid" },
                      h("div", { className: "mini-stat" },
                        h("div", { className: "lbl" }, mode === "rate_tenure_emi" ? "Implied Principal" : mode === "rate_tenure_principal" ? "Derived EMI" : "Derived Tenure"),
                        h("div", { className: "val tabular money" },
                          mode === "rate_tenure_emi" ? fmt.fmtMoney(m.principal) :
                          mode === "rate_tenure_principal" ? fmt.fmtMoney(m.emi) + "/mo" :
                          `${m.tenureMonths} mo`
                        )
                      ),
                      h("div", { className: "mini-stat" },
                        h("div", { className: "lbl" }, "Est. Interest Left"),
                        h("div", { className: "val tabular money" }, fmt.fmtMoney(m.totalInterest))
                      ),
                      h("div", { className: "mini-stat" },
                        h("div", { className: "lbl" }, "Effective Rate"),
                        h("div", { className: "val tabular" }, fmtPct(m.effectiveRate, 2))
                      )
                    ),

                // Extra settings row: penalty + optional tax benefit
                h("div", { className: "form-grid-3" },
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, "Prepay Penalty (%)"),
                    h("input", {
                      type: "number", className: "field-input", min: 0, max: 10, step: 0.25,
                      value: loan.penaltyPct,
                      onChange: (e) => updateLoan(loan.id, { penaltyPct: Math.max(0, clampNum(e.target.value, 0)) })
                    })
                  ),
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, "Penalty GST (18%)"),
                    h("select", {
                      className: "field-input",
                      value: loan.penaltyGst ? "yes" : "no",
                      onChange: (e) => updateLoan(loan.id, { penaltyGst: e.target.value === "yes" })
                    },
                      h("option", { value: "no" }, "No GST"),
                      h("option", { value: "yes" }, "Add 18% GST")
                    )
                  ),
                  typeMeta.taxEligible
                    ? h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, "Tax Benefit (Old Regime)"),
                        h("select", {
                          className: "field-input",
                          value: loan.taxDeductible ? String(loan.taxSlabPct) : "0",
                          onChange: (e) => {
                            const v = Number(e.target.value);
                            updateLoan(loan.id, { taxDeductible: v > 0, taxSlabPct: v || 20 });
                          }
                        },
                          h("option", { value: "0" }, "None (New Regime)"),
                          h("option", { value: "20" }, "20% Slab (+4% cess)"),
                          h("option", { value: "30" }, "30% Slab (+4% cess)")
                        )
                      )
                    : h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, "Tax Deduction"),
                        h("div", { className: "field-input", style: { background: "var(--surface-2)", color: "var(--text-soft)", fontSize: "12px", fontWeight: 600 } }, "Typically none")
                      )
                )
              );
            })
          )
    );
  }

  function CreditCardEditorSection(props) {
    const { state, setState, fmt, toast } = props;

    function addCard() {
      setState((s) => ({
        ...s,
        creditCards: [
          ...s.creditCards,
          { id: "cc_" + Date.now(), name: `Credit Card ${s.creditCards.length + 1}`, amount: 0, kind: "need", apr: 36 }
        ]
      }));
      toast("Added credit card bill row");
    }

    function updateCard(id, patch) {
      setState((s) => ({
        ...s,
        creditCards: s.creditCards.map((c) => (c.id === id ? { ...c, ...patch } : c))
      }));
    }

    function removeCard(id) {
      setState((s) => ({ ...s, creditCards: s.creditCards.filter((c) => c.id !== id) }));
      toast("Removed credit card");
    }

    const totalBill = state.creditCards.reduce((s, c) => s + Math.max(0, clampNum(c.amount, 0)), 0);

    return h(
      "div",
      { className: "card" },
      h("div", { className: "card-header" },
        h("div", null,
          h("h2", { className: "card-title" }, "Credit Card Bills (This Month)"),
          h("p", { className: "card-sub" }, "Tag regular spends you pay in full as Need/Want (avoid double-counting groceries listed above). Unpaid revolving dues go straight to Payoff Priority #1.")
        ),
        h("button", { type: "button", className: "btn btn-primary btn-sm", onClick: addCard }, h(Icon, { name: "plus", size: 14 }), "Add Card")
      ),

      state.creditCards.length === 0
        ? h("div", { className: "empty-state" },
            h("p", { className: "empty-state-title" }, "No credit card bills entered"),
            h("p", { className: "empty-state-sub" }, "Add any credit card statement due this month to include it in your budget or revolving debt payoff plan.")
          )
        : h("div", { className: "entity-list" },
            state.creditCards.map((cc) =>
              h("div", { className: "entity-card", key: cc.id },
                h("div", { className: "entity-head" },
                  h("div", { className: "entity-head-left" },
                    h(Icon, { name: "card", size: 16, style: { color: cc.kind === "revolving" ? "var(--rose)" : "var(--sky)" } }),
                    h("input", {
                      type: "text", className: "text-input",
                      style: { fontWeight: 700, padding: "5px 8px", flex: 1, minWidth: "110px" },
                      value: cc.name,
                      onChange: (e) => updateCard(cc.id, { name: e.target.value })
                    })
                  ),
                  h("div", { className: "entity-head-right" },
                    h("span", { className: "pill " + (cc.kind === "revolving" ? "rose" : cc.kind === "want" ? "amber" : "sky") },
                      cc.kind === "revolving" ? "High-APR Debt" : cc.kind === "want" ? "Want (Full Pay)" : "Need (Full Pay)"
                    ),
                    h("button", { type: "button", className: "icon-btn", title: "Remove card", onClick: () => removeCard(cc.id), style: { width: "30px", height: "30px" } },
                      h(Icon, { name: "trash", size: 14 })
                    )
                  )
                ),
                h("div", { className: "form-grid-3" },
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, `Statement Bill (${fmt.meta.symbol})`),
                    h("input", {
                      type: "number", className: "field-input", min: 0,
                      value: cc.amount,
                      onChange: (e) => updateCard(cc.id, { amount: Math.max(0, clampNum(e.target.value, 0)) })
                    })
                  ),
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, "How Will You Pay?"),
                    h("select", {
                      className: "field-input",
                      value: cc.kind,
                      onChange: (e) => updateCard(cc.id, { kind: e.target.value })
                    },
                      h("option", { value: "need" }, "Pay in Full — Essential"),
                      h("option", { value: "want" }, "Pay in Full — Want"),
                      h("option", { value: "revolving" }, "Unpaid / Revolving Due")
                    )
                  ),
                  cc.kind === "revolving"
                    ? h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, "Card APR (% p.a.)"),
                        h("input", {
                          type: "number", className: "field-input", min: 12, max: 60, step: 0.5,
                          value: cc.apr,
                          onChange: (e) => updateCard(cc.id, { apr: Math.max(0, clampNum(e.target.value, 36)) })
                        })
                      )
                    : h("div", { className: "field-cell span-sm-2" },
                        h("label", { className: "field-label" }, "Interest"),
                        h("div", { className: "field-input", style: { background: "var(--surface-2)", color: "var(--emerald-dark)", fontSize: "12px", fontWeight: 600 } }, "0% (paid by due date)")
                      )
                )
              )
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12.5px", fontWeight: 700, paddingTop: "4px" } },
              h("span", null, "Total Monthly CC Bills"),
              h("span", { className: "tabular money" }, fmt.fmtMoney(totalBill))
            )
          )
    );
  }

  function SipEditorSection(props) {
    const { state, setState, calc, fmt, toast } = props;

    function addSip() {
      setState((s) => ({
        ...s,
        sips: [
          ...s.sips,
          { id: "sip_" + Date.now(), name: "Index Fund SIP", category: "index", amount: 0, expectedReturn: 11.5 }
        ]
      }));
      toast("Added SIP");
    }

    function updateSip(id, patch) {
      setState((s) => ({
        ...s,
        sips: s.sips.map((sp) => (sp.id === id ? { ...sp, ...patch } : sp))
      }));
    }

    function removeSip(id) {
      setState((s) => ({ ...s, sips: s.sips.filter((sp) => sp.id !== id) }));
      toast("Removed SIP");
    }

    // Recommend starter SIPs when user has none OR has positive investable surplus in savings mode
    const hasHighAprDebt = calc.debts.some((d) => d.effectiveRate >= 11.5);
    const hasRevolvingCc = calc.ccRevolvingTotal > 0;
    const recBaseAmount = hasRevolvingCc
      ? 0
      : hasHighAprDebt
        ? (state.budgetMode === "maxsave" ? 0 : Math.max(0, calc.freeSurplus) * 0.15)
        : Math.max(0, calc.freeSurplus);

    const recSips = buildRecommendedSips(recBaseAmount, state.budgetMode === "custom" ? "balanced" : state.budgetMode, state.currency);

    function applyRecommended() {
      if (recSips.length === 0) return;
      const newOnes = recSips.filter((r) => r.amount > 0).map((r, i) => ({
        id: "sip_rec_" + Date.now() + "_" + i,
        name: r.name,
        category: r.category,
        amount: r.amount,
        expectedReturn: r.expectedReturn
      }));
      setState((s) => ({ ...s, sips: [...s.sips, ...newOnes] }));
      toast("Added recommended SIP plan");
    }

    return h(
      "div",
      { className: "card" },
      h("div", { className: "card-header" },
        h("div", null,
          h("h2", { className: "card-title" }, "Current SIPs & Investments"),
          h("p", { className: "card-sub" }, "Add SIPs you already run every month. If you have none, use the tailored starter plan below.")
        ),
        h("button", { type: "button", className: "btn btn-primary btn-sm", onClick: addSip }, h(Icon, { name: "plus", size: 14 }), "Add SIP")
      ),

      state.sips.length > 0
        ? h("div", { className: "entity-list", style: { marginBottom: "12px" } },
            state.sips.map((sp) =>
              h("div", { className: "entity-card", key: sp.id },
                h("div", { className: "entity-head" },
                  h("div", { className: "entity-head-left" },
                    h("span", { className: "dot", style: { background: (SIP_CATEGORIES[sp.category] || SIP_CATEGORIES.index).color } }),
                    h("input", {
                      type: "text", className: "text-input",
                      style: { fontWeight: 700, padding: "5px 8px", flex: 1, minWidth: "110px" },
                      value: sp.name,
                      onChange: (e) => updateSip(sp.id, { name: e.target.value })
                    })
                  ),
                  h("button", { type: "button", className: "icon-btn", title: "Remove SIP", onClick: () => removeSip(sp.id), style: { width: "30px", height: "30px" } },
                    h(Icon, { name: "trash", size: 14 })
                  )
                ),
                h("div", { className: "form-grid-3" },
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, `Monthly SIP (${fmt.meta.symbol})`),
                    h("input", {
                      type: "number", className: "field-input", min: 0,
                      value: sp.amount,
                      onChange: (e) => updateSip(sp.id, { amount: Math.max(0, clampNum(e.target.value, 0)) })
                    })
                  ),
                  h("div", { className: "field-cell" },
                    h("label", { className: "field-label" }, "Category"),
                    h("select", {
                      className: "field-input",
                      value: sp.category,
                      onChange: (e) => {
                        const cat = e.target.value;
                        updateSip(sp.id, { category: cat, expectedReturn: (SIP_CATEGORIES[cat] || SIP_CATEGORIES.index).defaultReturn });
                      }
                    }, Object.keys(SIP_CATEGORIES).map((k) => h("option", { key: k, value: k }, SIP_CATEGORIES[k].label)))
                  ),
                  h("div", { className: "field-cell span-sm-2" },
                    h("label", { className: "field-label" }, "Est. Pre-Tax Return (%)"),
                    h("input", {
                      type: "number", className: "field-input", min: 1, max: 25, step: 0.25,
                      value: sp.expectedReturn,
                      onChange: (e) => updateSip(sp.id, { expectedReturn: Math.max(0, clampNum(e.target.value, 10)) })
                    })
                  )
                )
              )
            ),
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12.5px", fontWeight: 700 } },
              h("span", null, `Total Active SIPs (avg ~${fmtPct(calc.weightedSipReturn)} est.)`),
              h("span", { className: "tabular money" }, fmt.fmtMoney(calc.sipsTotal) + "/mo")
            )
          )
        : null,

      // Recommended Starter SIP Box (shown when no SIPs OR extra surplus exists in savings mode)
      state.income > 0 && (state.sips.length === 0 || calc.freeSurplus > 0)
        ? h("div", { className: "entity-card", style: { borderColor: "color-mix(in srgb, var(--emerald) 40%, var(--border))", background: "var(--emerald-bg)" } },
            h("div", { className: "entity-head" },
              h("div", { style: { display: "flex", alignItems: "center", gap: "6px", fontWeight: 800, fontSize: "13px" } },
                h(Icon, { name: "sparkles", size: 15, style: { color: "var(--emerald-dark)" } }),
                state.sips.length === 0 ? "Recommended Starter SIP Allocation" : "Suggested Split for Extra Free Surplus"
              ),
              recSips.some((r) => r.amount > 0)
                ? h("button", { type: "button", className: "btn btn-primary btn-xs", onClick: applyRecommended }, "Apply Plan")
                : null
            ),
            hasRevolvingCc
              ? h("div", { className: "small-note", style: { color: "var(--text)" } },
                  "Pause new SIP additions temporarily until unpaid revolving credit card dues (" + fmt.fmtMoney(calc.ccRevolvingTotal) + ") are cleared in full — avoiding ~36%+ APR beats typical market returns."
                )
              : recBaseAmount <= 0
                ? h("div", { className: "small-note", style: { color: "var(--text)" } },
                    hasHighAprDebt && state.budgetMode === "maxsave"
                      ? `In Max-Save mode with high-interest debt, direct your full ${fmt.fmtMoney(calc.freeSurplus)}/mo surplus to debt first. Once debt hits zero, your investable capacity jumps to ${fmt.fmtMoney(calc.freeSurplus + calc.debtEmiTotal + calc.sipsTotal)}/mo.`
                      : "Once you free up positive surplus above your monthly expenses & emergency fund, your suggested SIP split will appear here."
                  )
                : h(Fragment, null,
                    h("div", { className: "small-note", style: { color: "var(--text-muted)" } },
                      hasHighAprDebt
                        ? `You have high-APR loan debt. This conservative 15% habit slice (${fmt.fmtMoney(recBaseAmount)}/mo) keeps compounding alive while ~85% attacks debt in the Debt Payoff tab.`
                        : `Based on ${state.budgetMode === "conservative" ? "Conservative (lower-volatility)" : state.budgetMode === "maxsave" ? "Max-Save (growth-focused)" : "Balanced"} mode for ${fmt.fmtMoney(recBaseAmount)}/mo (ensure emergency fund first):`
                    ),
                    h("div", { className: "sip-rec-grid" },
                      recSips.map((r) =>
                        h("div", { className: "sip-rec-box", key: r.name },
                          h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", fontWeight: 700, color: r.color } },
                            h("span", null, r.pct + "%"),
                            h("span", null, `~${r.expectedReturn}% est.`)
                          ),
                          h("div", { style: { fontSize: "12px", fontWeight: 700 } }, r.name),
                          h("div", { className: "tabular money", style: { fontSize: "15px", fontWeight: 800 } }, fmt.fmtMoney(r.amount) + "/mo"),
                          h("div", { className: "small-note" }, r.note)
                        )
                      )
                    ),
                    h("div", { className: "small-note" }, "Illustrative asset-allocation buckets only — not personalized investment advice.")
                  )
          )
        : null
    );
  }

  // ---------------- Tab 1: Budget & Setup ----------------

  function BudgetTab(props) {
    const { state, setState, calc, fmt, toast } = props;
    const planRef = useRef(null);
    const [newName, setNewName] = useState("");
    const [newAmt, setNewAmt] = useState("");
    const [newBucket, setNewBucket] = useState("needs");

    const currMeta = getCurrMeta(state.currency);

    function selectBudgetMode(mode) {
      setState((s) => ({
        ...s,
        budgetMode: mode,
        emergency: mode === "conservative" ? { ...s.emergency, targetMonths: 6 } : s.emergency
      }));
      const labels = {
        balanced: "Balanced mode active",
        conservative: "Conservative mode active — safety buffer added & 6-mo EF target",
        maxsave: "Max-Save mode active — discretionary wants paused"
      };
      toast(labels[mode] || "Mode updated");
    }

    function updateItem(id, amt) {
      setState((s) => ({
        ...s,
        budgetMode: s.budgetMode === "conservative" || s.budgetMode === "maxsave" ? s.budgetMode : "custom",
        items: s.items.map((it) => (it.id === id ? { ...it, amount: amt } : it))
      }));
    }

    function removeItem(id) {
      setState((s) => ({ ...s, items: s.items.filter((it) => it.id !== id) }));
      toast("Removed expense");
    }

    function addItem(e) {
      e.preventDefault();
      const name = newName.trim();
      const amt = Math.max(0, clampNum(newAmt, 0));
      if (!name || amt <= 0) return;
      const color = ITEM_COLORS[state.items.length % ITEM_COLORS.length];
      setState((s) => ({
        ...s,
        items: [
          ...s.items,
          { id: "c_" + Date.now(), name, amount: amt, bucket: newBucket, color, max: Math.max(amt * 2, state.currency === "INR" ? 50000 : 2500) }
        ]
      }));
      setNewName("");
      setNewAmt("");
      toast("Added " + name);
    }

    const inc = state.income || 0;
    const pctOf = (v) => (inc > 0 ? (v / inc) * 100 : 0);

    // Emergency fund metrics
    const efBaseNeeds = Math.max(0, calc.coreNeeds);
    const efTarget = efBaseNeeds * state.emergency.targetMonths;
    const efGap = Math.max(0, efTarget - state.emergency.current);
    const efPct = efTarget > 0 ? Math.min(100, (state.emergency.current / efTarget) * 100) : 0;
    const efFillRate = Math.max(0, calc.freeSurplus);
    const efMonthsToFill = efFillRate > 0 ? efGap / efFillRate : 0;

    // Donut allocation (never double-count SIPs inside expenses!)
    const donutData = [
      { label: "Core Needs + EMIs", value: calc.coreNeeds, color: "#6366f1" },
      { label: "Safety Cushion", value: calc.safetyBuffer, color: "#0ea5e9" },
      { label: "Wants & CC Wants", value: calc.wantsTotal, color: "#ec4899" },
      { label: "Active SIPs", value: calc.sipsTotal, color: "#14b8a6" },
      { label: "Free Surplus", value: Math.max(0, calc.freeSurplus), color: "#10b981" }
    ];

    // Outflow ranking
    const ranked = [
      ...calc.debts.map((d) => ({ key: "d_" + d.id, name: d.name + (d.source === "card" ? " Min Due" : " EMI"), amount: d.emi, color: d.color, bucket: d.source === "card" ? "CC Debt" : "Loan EMI" })),
      ...state.creditCards.filter((c) => c.kind !== "revolving").map((c) => ({
        key: "cc_" + c.id,
        name: c.name + (c.kind === "want" && state.budgetMode === "maxsave" ? " (trim)" : ""),
        amount: c.kind === "want" && state.budgetMode === "maxsave" ? 0 : clampNum(c.amount, 0),
        color: c.kind === "want" ? "#f43f5e" : "#0ea5e9",
        bucket: c.kind === "want" ? "CC Want" : "CC Need"
      })),
      ...state.items.map((it) => ({
        key: "i_" + it.id,
        name: it.name + (it.bucket === "wants" && state.budgetMode === "maxsave" ? " (paused)" : ""),
        amount: it.bucket === "wants" && state.budgetMode === "maxsave" ? 0 : clampNum(it.amount, 0),
        color: it.color,
        bucket: it.bucket === "wants" ? "Want" : "Need"
      })),
      ...(calc.safetyBuffer > 0 ? [{ key: "safe_buf", name: "Conservative Safety Cushion", amount: calc.safetyBuffer, color: "#0ea5e9", bucket: "Buffer" }] : []),
      ...state.sips.map((sp) => ({
        key: "s_" + sp.id,
        name: sp.name,
        amount: clampNum(sp.amount, 0),
        color: "#10b981",
        bucket: "SIP"
      }))
    ].filter((r) => r.amount > 0).sort((a, b) => b.amount - a.amount);

    // Dynamic Priority Action Plan
    const actions = [];
    if (inc > 0) {
      if (calc.freeSurplus < 0) {
        actions.push({
          tone: "rose",
          title: `Monthly Deficit of ${fmt.fmtMoney(Math.abs(calc.freeSurplus))}`,
          body: "Your bills, EMIs, wants, and active SIPs exceed your take-home pay. Trim Wants or temporarily pause a SIP to stay cash-flow positive."
        });
      }
      if (calc.ccRevolvingTotal > 0) {
        actions.push({
          tone: "rose",
          title: `Clear Revolving Credit Card Due First (${fmt.fmtMoney(calc.ccRevolvingTotal)})`,
          body: "Unpaid card balances typically carry 36%+ APR. Direct free surplus here before loan prepayments or new SIPs."
        });
      }
      if (efTarget > 0 && efGap > 0) {
        actions.push({
          tone: "sky",
          title: `Build Emergency Fund (${fmt.fmtMoney(efGap)} left for ${state.emergency.targetMonths} mo)`,
          body: `Keep liquid cash in a savings account, auto-sweep FD, or liquid fund before locking funds into irreversible loan prepayments.`
        });
      }
      const highLoans = calc.debts.filter((d) => d.source === "loan" && d.effectiveRate >= 11);
      const midLoans = calc.debts.filter((d) => d.source === "loan" && d.effectiveRate >= 8.5 && d.effectiveRate < 11);
      if (highLoans.length > 0) {
        const top = highLoans.sort((a, b) => b.effectiveRate - a.effectiveRate)[0];
        actions.push({
          tone: "amber",
          title: `Prioritize High-APR Debt: ${top.name} (${fmtPct(top.effectiveRate)} eff.)`,
          body: "Check prepayment penalty in the Prepay vs. Invest tab. Choose \"Reduce Tenure\" when prepaying so total interest drops fast."
        });
      } else if (midLoans.length > 0) {
        actions.push({
          tone: "indigo",
          title: `Consider a 50/50 Split on Mid-APR Loans (~8.5%–11%)`,
          body: "Splitting free surplus between loan prepayment and long-term index SIPs hedges both interest rates and opportunity cost."
        });
      }
      if (state.sips.length === 0 && calc.ccRevolvingTotal === 0 && calc.freeSurplus > 0) {
        actions.push({
          tone: "emerald",
          title: "Start a Simple SIP Habit",
          body: `You currently have no active SIPs. See the Recommended Starter SIP Allocation below to put ${highLoans.length > 0 ? "a small habit slice or post-debt cash" : fmt.fmtMoney(calc.freeSurplus) + "/mo"} to work.`
        });
      }
      if (actions.length === 0) {
        actions.push({
          tone: "emerald",
          title: "Strong Save-First Position!",
          body: `Your total savings + SIP rate is ${fmtPct(pctOf(calc.totalSavingsCapacity))}. Review the Wealth tab to see your long-term compounding curve.`
        });
      }
    }

    const totalSavingsRate = pctOf(calc.totalSavingsCapacity);
    const wantsPct = pctOf(calc.wantsTotal);
    const needsPct = pctOf(calc.coreNeeds);

    return h(
      Fragment,
      null,

      // HEADER-LEVEL TAKE-HOME & WORKING MODE SELECTOR
      h("section", { className: "hero-setup" },
        h("div", { className: "hero-top-grid" },
          h("div", null,
            h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
              h("label", { htmlFor: "hero-income", style: { fontSize: "12px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-muted)" } },
                "Monthly In-Hand / Take-Home Salary"
              ),
              h("div", { className: "chip-row" },
                h("button", {
                  type: "button", className: "btn btn-xs",
                  onClick: () => { setState(getDemoProfile(state.currency)); toast("Loaded generic sample profile"); }
                }, "Load Demo"),
                h("button", {
                  type: "button", className: "btn btn-xs",
                  onClick: () => { const b = getDefaultState(); b.currency = state.currency; setState(b); toast("Cleared to blank"); }
                }, "Clear")
              )
            ),
            h("div", { className: "hero-income-wrap" },
              h("span", { className: "hero-curr" }, currMeta.symbol),
              h("input", {
                id: "hero-income",
                type: "number",
                min: 0,
                inputMode: "numeric",
                className: "hero-income-input",
                placeholder: state.currency === "INR" ? "e.g., 85000" : "e.g., 5000",
                value: state.income === 0 ? "" : state.income,
                onChange: (e) => {
                  const val = e.target.value === "" ? 0 : Math.max(0, clampNum(e.target.value, 0));
                  setState((s) => ({ ...s, income: val }));
                }
              })
            ),
            h("div", { className: "chip-row", style: { marginTop: "8px" } },
              currMeta.presets.map((amt) =>
                h("button", {
                  type: "button", key: amt,
                  className: "chip" + (state.income === amt ? " active" : ""),
                  onClick: () => setState((s) => ({ ...s, income: amt }))
                }, fmt.fmtCompact(amt))
              )
            )
          ),

          h("div", null,
            h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
              h("span", { style: { fontSize: "12px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-muted)" } },
                "Choose Budget Mode"
              ),
              inc > 0
                ? h("button", {
                    type: "button", className: "btn btn-xs",
                    onClick: () => planRef.current && planRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
                  }, "View Plan ", h(Icon, { name: "arrowDown", size: 12 }))
                : null
            ),
            h("div", { className: "mode-grid" },
              h("button", {
                type: "button",
                className: "mode-card" + (state.budgetMode === "balanced" ? " active" : ""),
                onClick: () => selectBudgetMode("balanced")
              },
                h("div", { className: "mode-name" }, "Balanced"),
                h("div", { className: "mode-desc" }, "Exact bills + wants + save surplus")
              ),
              h("button", {
                type: "button",
                className: "mode-card conservative" + (state.budgetMode === "conservative" ? " active" : ""),
                onClick: () => selectBudgetMode("conservative")
              },
                h("div", { className: "mode-name" }, h(Icon, { name: "shield", size: 13 }), "Conservative"),
                h("div", { className: "mode-desc" }, `+${state.conservativeBufferPct}% buffer • 6-mo EF • safer SIPs`)
              ),
              h("button", {
                type: "button",
                className: "mode-card maxsave" + (state.budgetMode === "maxsave" ? " active" : ""),
                onClick: () => selectBudgetMode("maxsave")
              },
                h("div", { className: "mode-name" }, h(Icon, { name: "flame", size: 13 }), "Max-Save"),
                h("div", { className: "mode-desc" }, "Pause wants → attack debt & invest")
              )
            )
          )
        ),

        // Live Mode Feedback Banner
        state.budgetMode === "conservative"
          ? h("div", { className: "notice-banner sky", style: { padding: "9px 12px", fontSize: "12px" } },
              h(Icon, { name: "shield", size: 15, style: { color: "var(--sky)" } }),
              h("div", null,
                h("strong", null, "Conservative Mode Active: "),
                inc > 0
                  ? `Reserving an extra ${fmt.fmtMoney(calc.safetyBuffer)}/mo (${state.conservativeBufferPct}% of take-home) as a safety cushion, targeting a 6-month Emergency Fund (${fmt.fmtMoney(efTarget)}), and tilting SIP suggestions toward lower volatility.`
                  : "Enter your take-home salary above to see your safety cushion, 6-month Emergency Fund target, and conservative SIP split."
              )
            )
          : state.budgetMode === "maxsave"
            ? h("div", { className: "notice-banner", style: { padding: "9px 12px", fontSize: "12px" } },
                h(Icon, { name: "flame", size: 15, style: { color: "var(--indigo)" } }),
                h("div", null,
                  h("strong", null, "Max-Save Mode Active: "),
                  `Pausing discretionary Wants (${fmt.fmtMoney(calc.wantsRaw)}/mo) to maximize debt payoff and compounding.`
                )
              )
            : null,

        // Live Summary Strip inside Hero
        h("div", { className: "hero-summary-bar" },
          h("div", { className: "hero-pill-stat" },
            h("div", { className: "lbl" }, "Living Needs"),
            h("div", { className: "val tabular money" }, fmt.fmtCompact(calc.livingNeeds + calc.ccNeedTotal))
          ),
          h("div", { className: "hero-pill-stat" },
            h("div", { className: "lbl" }, "Loans + CC Debt"),
            h("div", { className: "val tabular money" }, fmt.fmtCompact(calc.debtEmiTotal))
          ),
          h("div", { className: "hero-pill-stat" },
            h("div", { className: "lbl" }, state.budgetMode === "conservative" ? "Wants + Buffer" : "Wants"),
            h("div", { className: "val tabular money" }, fmt.fmtCompact(calc.wantsTotal + calc.safetyBuffer))
          ),
          h("div", { className: "hero-pill-stat" },
            h("div", { className: "lbl" }, "Active SIPs"),
            h("div", { className: "val tabular money" }, fmt.fmtCompact(calc.sipsTotal))
          ),
          h("div", { className: "hero-pill-stat", style: { borderColor: calc.freeSurplus >= 0 ? "var(--emerald)" : "var(--rose)" } },
            h("div", { className: "lbl" }, calc.freeSurplus >= 0 ? "Free Surplus" : "Deficit"),
            h("div", { className: "val tabular money", style: { color: calc.freeSurplus >= 0 ? "var(--emerald-dark)" : "var(--rose)" } }, fmt.fmtCompact(calc.freeSurplus))
          )
        )
      ),

      // Top KPIs (anchored for smooth View Plan scroll)
      h("div", { ref: planRef, className: "section-anchor kpi-grid" },
        h(KpiCard, {
          label: calc.freeSurplus >= 0 ? "Unallocated Free Cash" : "Monthly Shortfall",
          value: fmt.fmtMoney(calc.freeSurplus),
          meta: inc > 0 ? fmtPct(pctOf(calc.freeSurplus)) + " after SIPs & bills" : "Enter take-home above",
          accent: calc.freeSurplus >= 0 ? "emerald" : "rose",
          money: true
        }),
        h(KpiCard, {
          label: "Total Savings Rate",
          value: inc > 0 ? fmtPct(totalSavingsRate) : "—",
          meta: `${fmt.fmtCompact(calc.totalSavingsCapacity)}/mo (SIPs + free cash)`,
          accent: totalSavingsRate >= 20 ? "emerald" : "indigo"
        }),
        h(KpiCard, {
          label: "Core Needs + Debt",
          value: fmt.fmtMoney(calc.coreNeeds),
          meta: `EMIs/CC min: ${fmt.fmtCompact(calc.debtEmiTotal)}`,
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: "Credit Cards (Month)",
          value: fmt.fmtMoney(calc.ccTotal),
          meta: calc.ccRevolvingTotal > 0 ? `${fmt.fmtCompact(calc.ccRevolvingTotal)} revolving` : "Paid in full / none",
          accent: calc.ccRevolvingTotal > 0 ? "rose" : undefined,
          money: true
        })
      ),

      // Dynamic Action Plan (Personalized to whoever uses the app!)
      inc > 0
        ? h("div", { className: "card" },
            h("div", { className: "card-header" },
              h("div", null,
                h("h2", { className: "card-title" }, "Your Priority Money Plan"),
                h("p", { className: "card-sub" }, "Automatically adapts to your take-home, loans, credit card bills, active SIPs, and selected mode.")
              ),
              h("span", { className: "pill " + (state.budgetMode === "conservative" ? "sky" : state.budgetMode === "maxsave" ? "indigo" : "emerald") },
                state.budgetMode === "conservative" ? "Conservative" : state.budgetMode === "maxsave" ? "Max-Save" : state.budgetMode === "balanced" ? "Balanced" : "Custom"
              )
            ),
            h("div", { className: "rec-list" },
              actions.map((a, i) =>
                h("div", { className: "rec-item", key: i },
                  h("span", { className: "rec-step " + a.tone }, i + 1),
                  h("div", { style: { minWidth: 0 } },
                    h("div", { style: { fontWeight: 750 } }, a.title),
                    h("div", { className: "small-note", style: { marginTop: "2px", color: "var(--text-muted)" } }, a.body)
                  )
                )
              )
            )
          )
        : null,

      // Main 2-col: Living Expenses + Donut/50-30-20/Emergency Fund
      h("div", { className: "two-col" },
        h("div", { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Monthly Living Expenses"),
              h("p", { className: "card-sub" }, "Do not repeat loan EMIs or credit card spends already entered below.")
            )
          ),
          h("div", { className: "control-list" },
            state.items.map((it) => {
              const paused = it.bucket === "wants" && state.budgetMode === "maxsave";
              const sliderMax = Math.max(it.max || 50000, state.income > 0 ? Math.round(state.income * 0.6) : 50000);
              return h("div", { key: it.id, style: { display: "flex", alignItems: "flex-end", gap: "8px" } },
                h("div", { style: { flex: 1, minWidth: 0 } },
                  h(SliderRow, {
                    label: it.name,
                    color: it.color,
                    badge: h("span", { className: "pill " + (it.bucket === "wants" ? "amber" : "sky"), style: { fontSize: "10px", padding: "1px 6px" } }, it.bucket === "wants" ? "Want" : "Need"),
                    value: it.amount,
                    min: 0,
                    max: sliderMax,
                    step: state.currency === "INR" ? 500 : 50,
                    prefix: currMeta.symbol,
                    disabled: paused,
                    onChange: (v) => updateItem(it.id, v)
                  })
                ),
                it.id.startsWith("c_")
                  ? h("button", { type: "button", className: "icon-btn", title: "Delete", onClick: () => removeItem(it.id), style: { width: "30px", height: "30px", marginBottom: "2px" } }, h(Icon, { name: "trash", size: 14 }))
                  : null
              );
            }),

            state.budgetMode === "conservative"
              ? h(SliderRow, {
                  label: "Conservative Safety Cushion",
                  color: "#0ea5e9",
                  value: state.conservativeBufferPct,
                  min: 5,
                  max: 25,
                  step: 1,
                  suffix: "%",
                  inputClass: "sm",
                  hint: `Holds ${fmt.fmtMoney(calc.safetyBuffer)}/mo (${state.conservativeBufferPct}% of take-home) unspent as a cushion.`,
                  onChange: (v) => setState((s) => ({ ...s, conservativeBufferPct: v }))
                })
              : null
          ),
          h("form", { className: "add-item-box", onSubmit: addItem },
            h("input", { type: "text", className: "text-input add-name", placeholder: "Add expense (e.g., Gym, Fuel, Insurance)", value: newName, onChange: (e) => setNewName(e.target.value) }),
            h("input", { type: "number", className: "text-input tabular", placeholder: `Amount (${currMeta.symbol})`, min: 0, value: newAmt, onChange: (e) => setNewAmt(e.target.value) }),
            h("select", { className: "text-input", value: newBucket, onChange: (e) => setNewBucket(e.target.value) },
              h("option", { value: "needs" }, "Need"),
              h("option", { value: "wants" }, "Want")
            ),
            h("button", { type: "submit", className: "btn btn-primary add-submit" }, h(Icon, { name: "plus", size: 14 }), "Add")
          )
        ),

        h("div", { style: { display: "flex", flexDirection: "column", gap: "14px" } },
          h("div", { className: "card" },
            h("div", { className: "card-header" },
              h("div", null,
                h("h2", { className: "card-title" }, "Allocation Breakdown"),
                h("p", { className: "card-sub" }, "Tap or hover slices to inspect exact share.")
              )
            ),
            h(DonutChart, {
              segments: donutData,
              centerLabel: "Take-Home",
              centerValue: fmt.fmtCompact(inc),
              fmt
            })
          ),

          h("div", { className: "card" },
            h("div", { className: "card-header", style: { marginBottom: "10px" } },
              h("div", null,
                h("h2", { className: "card-title" }, "50-30-20 vs. Your Actual Split"),
                h("p", { className: "card-sub" }, "Needs (incl. EMIs) / Wants / Savings (SIPs + Cushion + Surplus)")
              )
            ),
            h("div", { style: { display: "flex", flexDirection: "column", gap: "11px" } },
              h("div", null,
                h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "4px", gap: "8px", flexWrap: "wrap" } },
                  h("span", { style: { fontWeight: 600 } }, "Classic 50 / 30 / 20"),
                  h("span", { className: "tabular money", style: { color: "var(--text-soft)" } },
                    `${fmt.fmtCompact(inc * 0.5)} / ${fmt.fmtCompact(inc * 0.3)} / ${fmt.fmtCompact(inc * 0.2)}`
                  )
                ),
                h("div", { className: "split-bar" },
                  h("div", { className: "split-seg", style: { width: "50%", background: "#6366f1", opacity: 0.6 } }),
                  h("div", { className: "split-seg", style: { width: "30%", background: "#ec4899", opacity: 0.6 } }),
                  h("div", { className: "split-seg", style: { width: "20%", background: "#10b981", opacity: 0.6 } })
                )
              ),
              h("div", null,
                h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "11.5px", marginBottom: "4px", gap: "8px", flexWrap: "wrap" } },
                  h("span", { style: { fontWeight: 700 } }, `Yours: ${fmtPct(needsPct, 0)} / ${fmtPct(wantsPct, 0)} / ${fmtPct(Math.max(0, totalSavingsRate), 0)}`),
                  h("span", { className: "tabular money", style: { color: "var(--emerald-dark)", fontWeight: 700 } },
                    `${fmt.fmtCompact(calc.coreNeeds)} / ${fmt.fmtCompact(calc.wantsTotal)} / ${fmt.fmtCompact(Math.max(0, calc.totalSavingsCapacity))}`
                  )
                ),
                h("div", { className: "split-bar" },
                  h("div", { className: "split-seg", style: { width: Math.min(100, needsPct) + "%", background: "#6366f1" } }),
                  h("div", { className: "split-seg", style: { width: Math.min(100, wantsPct) + "%", background: "#ec4899" } }),
                  h("div", { className: "split-seg", style: { width: Math.min(100, Math.max(0, totalSavingsRate)) + "%", background: "#10b981" } })
                )
              )
            )
          ),

          h("div", { className: "card" },
            h("div", { className: "card-header", style: { marginBottom: "10px" } },
              h("div", null,
                h("h2", { className: "card-title" }, "Emergency Fund Tracker"),
                h("p", { className: "card-sub" }, "Keep liquid cash ready before heavy loan prepayments.")
              ),
              h("span", { className: "pill " + (efTarget > 0 && efGap <= 0 ? "emerald" : "amber") },
                efTarget === 0 ? "Set Needs" : efGap <= 0 ? "Funded" : fmtPct(efPct, 0)
              )
            ),
            h("div", { className: "control-list", style: { gap: "10px" } },
              h("div", { className: "form-grid-2" },
                h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, `Current Liquid Cash (${currMeta.symbol})`),
                  h("input", {
                    type: "number", className: "field-input", min: 0,
                    value: state.emergency.current,
                    onChange: (e) => setState((s) => ({ ...s, emergency: { ...s.emergency, current: Math.max(0, clampNum(e.target.value, 0)) } }))
                  })
                ),
                h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, "Target Coverage"),
                  h("select", {
                    className: "field-input",
                    value: state.emergency.targetMonths,
                    onChange: (e) => setState((s) => ({ ...s, emergency: { ...s.emergency, targetMonths: Number(e.target.value) } }))
                  },
                    h("option", { value: 3 }, "3 months needs"),
                    h("option", { value: 4 }, "4 months needs"),
                    h("option", { value: 6 }, "6 months needs"),
                    h("option", { value: 9 }, "9 months needs")
                  )
                )
              ),
              h("div", { className: "progress-track" },
                h("div", { className: "progress-fill", style: { width: efPct + "%" } })
              ),
              h("div", { className: "mini-stat-grid" },
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Target"),
                  h("div", { className: "val tabular money" }, fmt.fmtCompact(efTarget))
                ),
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Gap"),
                  h("div", { className: "val tabular money" }, fmt.fmtCompact(efGap))
                ),
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Fill Time"),
                  h("div", { className: "val tabular" }, efTarget === 0 ? "—" : efGap <= 0 ? "Done" : efFillRate > 0 ? efMonthsToFill.toFixed(1) + " mo" : "—")
                )
              )
            )
          )
        )
      ),

      // Modular Editors right inside Budget so everything can be configured from Tab 1!
      h(CreditCardEditorSection, { state, setState, fmt, toast }),
      h(LoanEditorSection, { state, setState, fmt, toast, compact: true }),
      h(SipEditorSection, { state, setState, calc, fmt, toast }),

      // Ranked Outflow Bars
      ranked.length > 0
        ? h("div", { className: "card" },
            h("div", { className: "card-header" },
              h("div", null,
                h("h2", { className: "card-title" }, "Outflow & SIP Ranking (% of Take-Home)"),
                h("p", { className: "card-sub" }, "Shows every active bill, EMI, cushion, and SIP side by side.")
              )
            ),
            h("div", { className: "hbar-list" },
              ranked.map((row) => {
                const share = inc > 0 ? (row.amount / inc) * 100 : 0;
                return h("div", { className: "hbar-item", key: row.key },
                  h("div", { className: "hbar-meta" },
                    h("span", { style: { fontWeight: 600 } }, row.name + " ", h("span", { className: "small-note" }, "(" + row.bucket + ")")),
                    h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmt.fmtMoney(row.amount) + " ", h("span", { className: "small-note" }, fmtPct(share)))
                  ),
                  h("div", { className: "hbar-track" },
                    h("div", { className: "hbar-fill", style: { width: Math.min(100, share * 2) + "%", background: row.color } })
                  )
                );
              })
            )
          )
        : null
    );
  }

  // ---------------- Tab 2: Prepay vs. Invest Simulator ----------------

  function SimulatorTab(props) {
    const { state, setState, calc, fmt } = props;
    const sim = state.sim;
    const loans = calc.debts.filter((d) => d.source === "loan");
    const hasLoans = loans.length > 0;
    const currMeta = getCurrMeta(state.currency);

    const activeLoan = useMemo(() => {
      if (!hasLoans) {
        const p = derivePrincipalFromRateTenureEmi(sim.whatIfRate, sim.whatIfTenure, sim.whatIfEmi);
        return {
          id: "whatif",
          name: "What-If Loan",
          rate: sim.whatIfRate,
          effectiveRate: sim.whatIfRate,
          tenureMonths: sim.whatIfTenure,
          emi: sim.whatIfEmi,
          principal: Math.round(p),
          penaltyPct: sim.penaltyRate,
          penaltyGst: sim.penaltyGst
        };
      }
      return loans.find((l) => l.id === sim.selectedLoanId) ||
        [...loans].sort((a, b) => b.effectiveRate - a.effectiveRate)[0];
    }, [loans, hasLoans, sim.selectedLoanId, sim.whatIfRate, sim.whatIfTenure, sim.whatIfEmi, sim.penaltyRate, sim.penaltyGst]);

    const secondLoan = hasLoans && loans.length >= 2
      ? [...loans].filter((l) => l.id !== activeLoan.id).sort((a, b) => b.effectiveRate - a.effectiveRate)[0]
      : null;

    const monthlyDefault = Math.max(
      state.currency === "INR" ? 10000 : 300,
      calc.freeSurplus > 0 ? calc.freeSurplus : calc.totalSavingsCapacity
    );
    const monthly = sim.monthlyOverride != null ? sim.monthlyOverride : monthlyDefault;

    const seriesData = useMemo(() => {
      const monthsTotal = sim.horizonYears * 12;
      const step = sim.horizonYears <= 3 ? 1 : sim.horizonYears <= 6 ? 2 : 3;
      const out = [];
      for (let m = 0; m <= monthsTotal; m += step) {
        out.push({
          m,
          label: m === 0 ? "Now" : m % 12 === 0 ? "Y" + (m / 12) : "M" + m,
          tooltipTitle: m === 0 ? "Start" : `Month ${m} (${(m / 12).toFixed(1)} yrs)`,
          primary: calcAnnuityFV(monthly, activeLoan.effectiveRate, m),
          secondary: secondLoan ? calcAnnuityFV(monthly, secondLoan.effectiveRate, m) : 0,
          inv: calcAnnuityFV(monthly, sim.invReturn, m),
          fd: calcAnnuityFV(monthly, sim.fdReturn, m)
        });
      }
      if (out[out.length - 1].m !== monthsTotal) {
        out.push({
          m: monthsTotal,
          label: "Y" + sim.horizonYears,
          tooltipTitle: `Month ${monthsTotal} (${sim.horizonYears} yrs)`,
          primary: calcAnnuityFV(monthly, activeLoan.effectiveRate, monthsTotal),
          secondary: secondLoan ? calcAnnuityFV(monthly, secondLoan.effectiveRate, monthsTotal) : 0,
          inv: calcAnnuityFV(monthly, sim.invReturn, monthsTotal),
          fd: calcAnnuityFV(monthly, sim.fdReturn, monthsTotal)
        });
      }
      return out;
    }, [monthly, activeLoan.effectiveRate, secondLoan, sim.invReturn, sim.fdReturn, sim.horizonYears]);

    const finalPt = seriesData[seriesData.length - 1];
    const diff = finalPt.primary - finalPt.inv;

    // Penalty break-even synced to chosen loan
    const penLoan = hasLoans ? (loans.find((l) => l.id === sim.penaltyLoanId) || activeLoan) : activeLoan;
    const effPenRate = (sim.penaltyRate / 100) * (sim.penaltyGst ? 1.18 : 1);
    const feeRs = sim.penaltyAmt * effPenRate;
    const spreadPct = penLoan.effectiveRate - sim.fdReturn;
    const monthlyEdge = sim.penaltyAmt * (spreadPct / 100 / 12);
    const breakEvenMo = monthlyEdge > 0 ? feeRs / monthlyEdge : Infinity;
    const netGain = monthlyEdge * sim.penaltyMonths - feeRs;
    const worthIt = spreadPct > 0 && sim.penaltyMonths > breakEvenMo;

    return h(
      Fragment,
      null,
      calc.ccRevolvingTotal > 0
        ? h("div", { className: "notice-banner rose" },
            h(Icon, { name: "alert", size: 17, style: { color: "var(--rose)" } }),
            h("div", null,
              h("strong", null, "Clear Credit Card Debt First: "),
              `You have ${fmt.fmtMoney(calc.ccRevolvingTotal)} marked as unpaid/revolving credit card debt (~36%+ APR). Paying that off always beats prepaying lower-rate loans or investing.`
            )
          )
        : null,

      !hasLoans
        ? h("div", { className: "notice-banner sky" },
            h(Icon, { name: "info", size: 17, style: { color: "var(--sky)" } }),
            h("div", null,
              h("strong", null, "What-If Mode: "),
              "You have no loans entered yet. Test any hypothetical Interest Rate, Tenure, and EMI below — or add a real loan inside the Budget or Debt Payoff tab."
            )
          )
        : null,

      h("div", { className: "kpi-grid" },
        h(KpiCard, {
          label: `Prepay ${activeLoan.name}`,
          value: fmt.fmtMoney(finalPt.primary),
          meta: `${fmtPct(activeLoan.effectiveRate)} eff. • ${sim.horizonYears} yr`,
          accent: "emerald",
          money: true
        }),
        h(KpiCard, {
          label: `Invest (${fmtPct(sim.invReturn)} post-tax)`,
          value: fmt.fmtMoney(finalPt.inv),
          meta: `vs. ${fmt.fmtCompact(finalPt.fd)} FD/debt`,
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: diff >= 0 ? "Prepay Advantage" : "Invest Advantage",
          value: fmt.fmtMoney(Math.abs(diff)),
          meta: diff >= 0 ? "Prepaying wins on math" : "Investing pulls ahead",
          accent: diff >= 0 ? "emerald" : "indigo",
          money: true
        }),
        h(KpiCard, {
          label: "Active Loan Balance",
          value: fmt.fmtMoney(activeLoan.principal),
          meta: `${activeLoan.tenureMonths} mo • ${fmt.fmtCompact(activeLoan.emi)}/mo`,
          money: true
        })
      ),

      h("div", { className: "two-col chart-first" },
        h("div", { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Simulator Controls"),
              h("p", { className: "card-sub" }, hasLoans ? "Synced with your loans & active SIPs." : "Hypothetical loan parameters.")
            ),
            sim.monthlyOverride != null
              ? h("button", { type: "button", className: "btn btn-xs", onClick: () => setState((s) => ({ ...s, sim: { ...s.sim, monthlyOverride: null } })) }, "Sync Surplus")
              : null
          ),

          h("div", { className: "control-list" },
            hasLoans
              ? h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, "Loan to Compare"),
                  h("select", {
                    className: "field-input",
                    value: activeLoan.id,
                    onChange: (e) => {
                      const picked = loans.find((x) => x.id === e.target.value);
                      setState((s) => ({
                        ...s,
                        sim: {
                          ...s.sim,
                          selectedLoanId: e.target.value,
                          penaltyLoanId: e.target.value,
                          penaltyRate: picked ? picked.penaltyPct : s.sim.penaltyRate,
                          penaltyGst: picked ? picked.penaltyGst : s.sim.penaltyGst,
                          penaltyMonths: picked && picked.tenureMonths > 0 ? Math.min(48, picked.tenureMonths) : s.sim.penaltyMonths
                        }
                      }));
                    }
                  }, loans.map((l) => h("option", { key: l.id, value: l.id }, `${l.name} (${fmtPct(l.effectiveRate)} eff.)`)))
                )
              : h(Fragment, null,
                  h(SliderRow, {
                    label: "What-If Interest Rate", value: sim.whatIfRate, min: 6, max: 24, step: 0.25, suffix: "%", inputClass: "sm",
                    onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, whatIfRate: v } }))
                  }),
                  h(SliderRow, {
                    label: "What-If Tenure", value: sim.whatIfTenure, min: 6, max: 240, step: 6, suffix: "mo", inputClass: "sm",
                    onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, whatIfTenure: Math.max(1, Math.round(v)) } }))
                  }),
                  h(SliderRow, {
                    label: "What-If EMI", value: sim.whatIfEmi, min: state.currency === "INR" ? 1000 : 50, max: state.currency === "INR" ? 100000 : 5000, step: state.currency === "INR" ? 500 : 25, prefix: currMeta.symbol,
                    onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, whatIfEmi: v } }))
                  })
                ),

            h(SliderRow, {
              label: "Monthly Amount Compared",
              value: monthly,
              min: state.currency === "INR" ? 1000 : 50,
              max: Math.max(state.currency === "INR" ? 150000 : 10000, monthly * 1.5),
              step: state.currency === "INR" ? 500 : 25,
              prefix: currMeta.symbol,
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, monthlyOverride: v } }))
            }),

            h(SliderRow, {
              label: "Post-Tax Equity Return",
              color: "#f59e0b",
              value: sim.invReturn, min: 4, max: 18, step: 0.25, suffix: "%", inputClass: "sm",
              hint: state.sips.length > 0 ? `Your active SIPs avg ~${fmtPct(calc.weightedSipReturn)} pre-tax.` : undefined,
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, invReturn: v } }))
            }),

            h(SliderRow, {
              label: "Post-Tax FD / Safe Return",
              color: "#94a3b8",
              value: sim.fdReturn, min: 2, max: 9, step: 0.1, suffix: "%", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, fdReturn: v } }))
            }),

            h(SliderRow, {
              label: "Comparison Horizon",
              value: sim.horizonYears, min: 1, max: 15, step: 1, suffix: "yr", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, horizonYears: Math.max(1, Math.round(v)) } }))
            })
          )
        ),

        h("div", { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Compounding Value: Prepay vs. Invest"),
              h("p", { className: "card-sub" }, "Drag or tap along the curve to inspect exact values.")
            )
          ),
          h(LineAreaChart, {
            data: seriesData,
            height: 295,
            fmt,
            series: [
              { key: "primary", label: `Prepay ${activeLoan.name} (${fmtPct(activeLoan.effectiveRate)})`, shortLabel: activeLoan.name, color: "#10b981", fill: true },
              ...(secondLoan ? [{ key: "secondary", label: `Prepay ${secondLoan.name} (${fmtPct(secondLoan.effectiveRate)})`, shortLabel: secondLoan.name, color: "#6366f1" }] : []),
              { key: "inv", label: `Invest SIP (${fmtPct(sim.invReturn)} post-tax)`, shortLabel: "SIP", color: "#f59e0b" },
              { key: "fd", label: `FD / Safe (${fmtPct(sim.fdReturn)} post-tax)`, shortLabel: "FD", color: "#94a3b8", dashed: true }
            ]
          }),
          h("div", { className: "small-note", style: { marginTop: "8px" } },
            "Assumes each loan stays open over the chosen horizon with zero prepayment fee. Loan interest avoided is fixed; market returns vary."
          )
        )
      ),

      // Prepayment Penalty + GST Break-Even Calculator
      h("div", { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Prepayment Penalty + GST Break-Even Calculator"),
            h("p", { className: "card-sub" }, "Verify if an early part-payment or foreclosure fee still saves money versus holding cash in a bank FD.")
          ),
          h("span", { className: "pill " + (worthIt ? "emerald" : "amber") },
            worthIt ? "Worth Prepaying" : "Hold — Fee Too High"
          )
        ),
        h("div", { className: "two-col even" },
          h("div", { className: "control-list" },
            hasLoans
              ? h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, "Loan to Test"),
                  h("select", {
                    className: "field-input",
                    value: penLoan.id,
                    onChange: (e) => {
                      const l = loans.find((x) => x.id === e.target.value);
                      setState((s) => ({
                        ...s,
                        sim: {
                          ...s.sim,
                          penaltyLoanId: e.target.value,
                          penaltyRate: l ? l.penaltyPct : s.sim.penaltyRate,
                          penaltyGst: l ? l.penaltyGst : s.sim.penaltyGst,
                          penaltyMonths: l && l.tenureMonths > 0 ? Math.min(48, l.tenureMonths) : s.sim.penaltyMonths
                        }
                      }));
                    }
                  }, loans.map((l) => h("option", { key: l.id, value: l.id }, `${l.name} (${fmtPct(l.effectiveRate)} eff.)`)))
                )
              : null,
            h(SliderRow, {
              label: "Lump-Sum Prepayment",
              value: sim.penaltyAmt,
              min: state.currency === "INR" ? 10000 : 500,
              max: Math.max(state.currency === "INR" ? 500000 : 25000, activeLoan.principal || 0),
              step: state.currency === "INR" ? 5000 : 250,
              prefix: currMeta.symbol,
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyAmt: v } }))
            }),
            h(SliderRow, {
              label: "Prepayment Penalty Rate",
              value: sim.penaltyRate, min: 0, max: 6, step: 0.25, suffix: "%", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyRate: v } }))
            }),
            h(SliderRow, {
              label: "Remaining Loan Months",
              value: sim.penaltyMonths, min: 1, max: 60, step: 1, suffix: "mo", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyMonths: Math.max(1, Math.round(v)) } }))
            }),
            h(SwitchToggle, {
              label: "Include 18% GST on Penalty",
              sub: `Effective fee: ${fmtPct(effPenRate * 100, 2)}`,
              checked: sim.penaltyGst,
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyGst: v } }))
            })
          ),

          h("div", { style: { display: "flex", flexDirection: "column", gap: "10px", justifyContent: "center" } },
            h("div", { className: "kpi-grid cols-2" },
              h(KpiCard, { label: "Upfront Fee", value: fmt.fmtMoney(feeRs), meta: `${fmtPct(effPenRate * 100, 2)} effective`, accent: "rose", money: true }),
              h(KpiCard, { label: "Break-Even Time", value: Number.isFinite(breakEvenMo) ? breakEvenMo.toFixed(1) + " mo" : "Never", meta: `Spread vs FD: ${fmtPct(spreadPct)}`, accent: worthIt ? "emerald" : "rose" }),
              h(KpiCard, { label: "Monthly Edge vs FD", value: fmt.fmtMoney(monthlyEdge) + "/mo", meta: "Interest avoided minus FD", money: true }),
              h(KpiCard, { label: `Net Gain (${sim.penaltyMonths} mo)`, value: fmt.fmtMoney(netGain), meta: worthIt ? "Est. net edge after fee" : "Let EMI finish naturally", accent: netGain >= 0 ? "emerald" : "rose", money: true })
            ),
            h("div", { className: "notice-banner " + (worthIt ? "emerald" : "amber"), style: { fontSize: "12px" } },
              h(Icon, { name: worthIt ? "check" : "alert", size: 16 }),
              h("div", null,
                worthIt
                  ? `Paying ${fmt.fmtMoney(feeRs)} now pays back in ~${breakEvenMo.toFixed(1)} months vs. holding in a ${fmtPct(sim.fdReturn)} post-tax FD. Pick "Reduce Tenure" when prepaying.`
                  : `Over ${sim.penaltyMonths} months, a ${fmtPct(effPenRate * 100, 2)} fee exceeds the interest spread. Check exact rupee interest in your lender's foreclosure statement first.`
              )
            )
          )
        )
      )
    );
  }

  // ---------------- Tab 3: Universal Debt & Loan Payoff ----------------

  function PayoffTab(props) {
    const { state, setState, calc, fmt, toast, isMobile } = props;
    const debt = state.debt;
    const debts = calc.debts;

    const effectiveView = state.ui.scheduleView === "auto" ? (isMobile ? "cards" : "table") : state.ui.scheduleView;
    const extraAvailable = Math.max(0, calc.freeSurplus) + (debt.redirectActiveSips ? calc.sipsTotal : 0);

    const baselineSim = useMemo(
      () => simulateDebts(debts, 0, { strategy: "avalanche", rollover: false, applyPenalty: false }),
      [debts]
    );
    const activeSim = useMemo(
      () => simulateDebts(debts, extraAvailable, {
        strategy: debt.strategy,
        rollover: true,
        sipSplitPct: debt.sipSplitPct,
        applyPenalty: debt.applyPenaltyGst
      }),
      [debts, extraAvailable, debt.strategy, debt.sipSplitPct, debt.applyPenaltyGst]
    );
    const avalancheRefSim = useMemo(
      () => simulateDebts(debts, extraAvailable, {
        strategy: "avalanche",
        rollover: true,
        applyPenalty: debt.applyPenaltyGst
      }),
      [debts, extraAvailable, debt.applyPenaltyGst]
    );

    const netSaved = baselineSim.totalInterest - activeSim.totalInterest - activeSim.totalPenalty;
    const firstClosed = debts
      .map((d) => ({ d, m: activeSim.closedMap[d.id] }))
      .filter((x) => x.m != null && x.m > 0)
      .sort((a, b) => a.m - b.m)[0];

    const chartData = useMemo(() => {
      const maxLen = Math.max(baselineSim.rows.length, activeSim.rows.length, avalancheRefSim.rows.length);
      const step = maxLen > 120 ? 6 : maxLen > 60 ? 3 : maxLen > 30 ? 2 : 1;
      const out = [];
      for (let i = 0; i < maxLen; i += step) {
        const b = baselineSim.rows[i];
        const a = activeSim.rows[i];
        const av = avalancheRefSim.rows[i];
        const pt = {
          m: i,
          label: i === 0 ? "Start" : "M" + i,
          tooltipTitle: i === 0 ? "Start" : `Month ${i} (${fmtMonthYear(debt.startYear, debt.startMonth, i)})`,
          baseBal: b ? b.totalBalance : 0,
          activeBal: a ? a.totalBalance : 0,
          avalBal: av ? av.totalBalance : 0
        };
        debts.forEach((d) => { pt["bal_" + d.id] = a ? (a.byId[d.id] || 0) : 0; });
        out.push(pt);
      }
      const last = maxLen - 1;
      if (last > 0 && (out.length === 0 || out[out.length - 1].m !== last)) {
        const b = baselineSim.rows[last];
        const a = activeSim.rows[last];
        const av = avalancheRefSim.rows[last];
        const pt = {
          m: last,
          label: "M" + last,
          tooltipTitle: `Month ${last} (${fmtMonthYear(debt.startYear, debt.startMonth, last)})`,
          baseBal: b ? b.totalBalance : 0,
          activeBal: a ? a.totalBalance : 0,
          avalBal: av ? av.totalBalance : 0
        };
        debts.forEach((d) => { pt["bal_" + d.id] = a ? (a.byId[d.id] || 0) : 0; });
        out.push(pt);
      }
      return out;
    }, [baselineSim, activeSim, avalancheRefSim, debt.startYear, debt.startMonth, debts]);

    function exportCsv() {
      const headers = ["Month", "Date"];
      debts.forEach((d) => {
        headers.push(d.name + " Payment", d.name + " Extra", d.name + " Balance");
      });
      headers.push("Interest", "Penalty+GST", "Total Balance");
      if (debt.strategy === "balanced") headers.push("Monthly SIP");
      const lines = [headers.map(csvEscape).join(",")];
      activeSim.rows.forEach((r) => {
        const row = [r.month, r.month === 0 ? "Start" : fmtMonthYear(debt.startYear, debt.startMonth, r.month)];
        debts.forEach((d) => {
          row.push(Math.round(r.paidById[d.id] || 0), Math.round(r.extraById[d.id] || 0), Math.round(r.byId[d.id] || 0));
        });
        row.push(Math.round(r.interest || 0), Math.round(r.penalty || 0), Math.round(r.totalBalance || 0));
        if (debt.strategy === "balanced") row.push(Math.round(r.sipContrib || 0));
        lines.push(row.map(csvEscape).join(","));
      });
      downloadFile("savefirst-debt-payoff.csv", lines.join("\n"), "text/csv;charset=utf-8");
      toast("Exported payoff CSV");
    }

    return h(
      Fragment,
      null,

      h(LoanEditorSection, { state, setState, fmt, toast, compact: false }),

      debts.length === 0
        ? h("div", { className: "card" },
            h("div", { className: "empty-state" },
              h("p", { className: "empty-state-title" }, "No loans or revolving credit card debt to pay off"),
              h("p", { className: "empty-state-sub" }, "Add a loan above — or mark any unpaid credit card bill as Revolving Due in the Budget tab — to unlock your payoff timeline, Avalanche vs. Snowball comparison, and CSV schedule.")
            )
          )
        : h(Fragment, null,
            activeSim.negAmortAny
              ? h("div", { className: "notice-banner rose" },
                  h(Icon, { name: "alert", size: 17 }),
                  h("div", null, "One of your debts has an EMI / minimum payment lower than its first month's interest. Extra monthly cash is required to reduce its balance.")
                )
              : null,

            h("div", { className: "kpi-grid" },
              h(KpiCard, {
                label: "First Debt Cleared",
                value: firstClosed ? fmtMonthYear(debt.startYear, debt.startMonth, firstClosed.m) : "—",
                meta: firstClosed ? `${firstClosed.d.name} (M${firstClosed.m})` : "No payoff yet",
                accent: "emerald"
              }),
              h(KpiCard, {
                label: "Debt-Free Date",
                value: activeSim.hitCap ? "30+ yrs" : fmtMonthYear(debt.startYear, debt.startMonth, activeSim.months),
                meta: `${activeSim.months} mo (saves ${Math.max(0, baselineSim.months - activeSim.months)} mo)`,
                accent: "indigo"
              }),
              h(KpiCard, {
                label: "Net Interest Saved",
                value: fmt.fmtMoney(netSaved),
                meta: activeSim.totalPenalty > 0 ? `After ${fmt.fmtCompact(activeSim.totalPenalty)} fee+GST` : "vs. EMIs-only baseline",
                accent: netSaved >= 0 ? "emerald" : "rose",
                money: true
              }),
              h(KpiCard, {
                label: "Freed After Payoff",
                value: fmt.fmtMoney(calc.debtEmiTotal) + "/mo",
                meta: `Total investable: ${fmt.fmtCompact(Math.max(0, calc.freeSurplus) + calc.sipsTotal + calc.debtEmiTotal)}/mo`,
                money: true
              })
            ),

            h("div", { className: "card" },
              h("div", { className: "card-header" },
                h("div", null,
                  h("h2", { className: "card-title" }, "Payoff Strategy Controls"),
                  h("p", { className: "card-sub" }, `Deploying ${fmt.fmtMoney(extraAvailable)}/mo extra (from free surplus${debt.redirectActiveSips ? " + redirected SIPs" : ""}) plus freed EMIs automatically.`)
                )
              ),
              h("div", { className: "two-col even" },
                h("div", { className: "control-list" },
                  h("div", { className: "segmented" },
                    h("button", { type: "button", className: "seg-btn" + (debt.strategy === "avalanche" ? " active" : ""), onClick: () => setState((s) => ({ ...s, debt: { ...s.debt, strategy: "avalanche" } })) }, "Avalanche (High Rate)"),
                    h("button", { type: "button", className: "seg-btn" + (debt.strategy === "snowball" ? " active" : ""), onClick: () => setState((s) => ({ ...s, debt: { ...s.debt, strategy: "snowball" } })) }, "Snowball (Small Bal)"),
                    h("button", { type: "button", className: "seg-btn" + (debt.strategy === "balanced" ? " active" : ""), onClick: () => setState((s) => ({ ...s, debt: { ...s.debt, strategy: "balanced" } })) }, "Balanced (Keep SIP)")
                  ),
                  debt.strategy === "balanced"
                    ? h(SliderRow, {
                        label: "Route % of Free Cash to SIP", color: "#f59e0b",
                        value: debt.sipSplitPct, min: 5, max: 50, step: 5, suffix: "%", inputClass: "sm",
                        hint: `${fmt.fmtMoney(extraAvailable * debt.sipSplitPct / 100)}/mo SIP + ${fmt.fmtMoney(extraAvailable * (1 - debt.sipSplitPct / 100))}/mo extra debt attack`,
                        onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, sipSplitPct: v } }))
                      })
                    : null,
                  h("div", { className: "form-grid-2" },
                    h("div", { className: "field-cell" },
                      h("label", { className: "field-label" }, "Start Month"),
                      h("select", { className: "field-input", value: debt.startMonth, onChange: (e) => setState((s) => ({ ...s, debt: { ...s.debt, startMonth: Number(e.target.value) } })) },
                        MONTH_NAMES.map((m, i) => h("option", { key: m, value: i }, m))
                      )
                    ),
                    h("div", { className: "field-cell" },
                      h("label", { className: "field-label" }, "Start Year"),
                      h("input", { type: "number", className: "field-input", min: 2025, max: 2040, value: debt.startYear, onChange: (e) => setState((s) => ({ ...s, debt: { ...s.debt, startYear: clampNum(e.target.value, 2027) } })) })
                    )
                  )
                ),
                h("div", { className: "control-list" },
                  h(SwitchToggle, {
                    label: "Apply Prepayment Penalties & GST",
                    sub: `Total modeled fees: ${fmt.fmtMoney(activeSim.totalPenalty)}`,
                    checked: debt.applyPenaltyGst,
                    onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, applyPenaltyGst: v } }))
                  }),
                  calc.sipsTotal > 0
                    ? h(SwitchToggle, {
                        label: "Temporarily Redirect Active SIPs to Debt",
                        sub: `Adds ${fmt.fmtMoney(calc.sipsTotal)}/mo while clearing high-APR balances`,
                        checked: debt.redirectActiveSips,
                        onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, redirectActiveSips: v } }))
                      })
                    : null,
                  h(SwitchToggle, {
                    label: "Max-Save Mode (Pause Discretionary Wants)",
                    sub: `Frees ${fmt.fmtMoney(calc.wantsRaw)}/mo across all tabs`,
                    checked: state.budgetMode === "maxsave",
                    onChange: (v) => setState((s) => ({ ...s, budgetMode: v ? "maxsave" : "balanced" }))
                  })
                )
              )
            ),

            h("div", { className: "two-col even" },
              h("div", { className: "card" },
                h("div", { className: "card-header" },
                  h("div", null,
                    h("h2", { className: "card-title" }, "Total Remaining Debt Balance"),
                    h("p", { className: "card-sub" }, "Active plan vs. regular EMIs only.")
                  )
                ),
                h(LineAreaChart, {
                  data: chartData, height: 255, fmt,
                  series: [
                    { key: "activeBal", label: debt.strategy === "snowball" ? "Snowball Plan" : debt.strategy === "balanced" ? "Balanced Plan" : "Avalanche Plan", shortLabel: "Active", color: "#10b981", fill: true },
                    ...(debt.strategy !== "avalanche" ? [{ key: "avalBal", label: "Pure Avalanche", shortLabel: "Avalanche", color: "#6366f1" }] : []),
                    { key: "baseBal", label: "EMIs Only (No Extra)", shortLabel: "Baseline", color: "#94a3b8", dashed: true }
                  ]
                })
              ),
              h("div", { className: "card" },
                h("div", { className: "card-header" },
                  h("div", null,
                    h("h2", { className: "card-title" }, "Per-Debt Paydown Curve"),
                    h("p", { className: "card-sub" }, "Freed EMIs automatically roll into the next priority debt.")
                  )
                ),
                h(LineAreaChart, {
                  data: chartData.filter((pt) => pt.m <= activeSim.months + 2),
                  height: 255, fmt,
                  series: debts.slice(0, 6).map((d, idx) => ({
                    key: "bal_" + d.id,
                    label: d.name,
                    shortLabel: d.name.slice(0, 12),
                    color: d.color,
                    fill: idx === 0
                  }))
                })
              )
            ),

            // Responsive Schedule: Cards on Phone / Table on Desktop + Toggle
            h("div", { className: "card" },
              h("div", { className: "card-header" },
                h("div", null,
                  h("h2", { className: "card-title" }, "Month-by-Month Payoff Schedule"),
                  h("p", { className: "card-sub" }, "Highlighted entries mark debt closure milestones.")
                ),
                h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" } },
                  h(ViewToggle, {
                    effectiveView,
                    onChange: (v) => setState((s) => ({ ...s, ui: { ...s.ui, scheduleView: v } }))
                  }),
                  h("button", { type: "button", className: "btn btn-primary btn-sm", onClick: exportCsv },
                    h(Icon, { name: "download", size: 14 }), "CSV"
                  )
                )
              ),

              effectiveView === "cards"
                ? h("div", { className: "card-schedule" },
                    activeSim.rows.slice(0, 120).map((r) => {
                      const closedNames = (r.closedIds || []).map((cid) => (debts.find((d) => d.id === cid) || {}).name).filter(Boolean);
                      const isMs = closedNames.length > 0;
                      const totPaid = Object.values(r.paidById).reduce((a, b) => a + b, 0) + Object.values(r.extraById).reduce((a, b) => a + b, 0);
                      return h("div", { className: "sched-card" + (isMs ? " milestone" : ""), key: r.month },
                        h("div", { className: "sched-card-top" },
                          h("span", { className: "tabular" }, r.month === 0 ? "Start" : `M${r.month} · ${fmtMonthYear(debt.startYear, debt.startMonth, r.month)}`),
                          isMs
                            ? h("span", { className: "pill emerald" }, `Closed: ${closedNames.join(", ")}`)
                            : h("span", { className: "tabular money", style: { fontSize: "12px", color: "var(--text-soft)" } }, `Bal: ${fmt.fmtCompact(r.totalBalance)}`)
                        ),
                        h("div", { className: "sched-kv-grid" },
                          h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Total Paid"), h("span", { className: "v money" }, r.month === 0 ? "—" : fmt.fmtMoney(totPaid))),
                          h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Interest"), h("span", { className: "v money" }, r.month === 0 ? "—" : fmt.fmtMoney(r.interest))),
                          h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Total Balance"), h("span", { className: "v money" }, fmt.fmtMoney(r.totalBalance))),
                          r.penalty > 0
                            ? h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Fee + GST"), h("span", { className: "v money", style: { color: "var(--rose)" } }, fmt.fmtMoney(r.penalty)))
                            : debt.strategy === "balanced"
                              ? h("div", { className: "sched-kv" }, h("span", { className: "k" }, "SIP"), h("span", { className: "v money", style: { color: "var(--emerald-dark)" } }, r.month === 0 ? "—" : fmt.fmtMoney(r.sipContrib)))
                              : h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Cum. Interest"), h("span", { className: "v money" }, fmt.fmtCompact(r.cumInterest)))
                        )
                      );
                    }),
                    activeSim.rows.length > 120 ? h("div", { className: "small-note", style: { textAlign: "center", padding: "6px" } }, "Showing first 120 months on screen. Export CSV for full schedule.") : null
                  )
                : h("div", { className: "table-scroll" },
                    h("table", { className: "data-table" },
                      h("thead", null,
                        h("tr", null,
                          h("th", null, "Month"),
                          debts.map((d) => h(Fragment, { key: d.id },
                            h("th", null, d.name.slice(0, 12) + " Paid"),
                            h("th", null, d.name.slice(0, 12) + " Bal")
                          )),
                          h("th", null, "Interest"),
                          h("th", null, "Fee+GST"),
                          h("th", null, "Total Bal"),
                          debt.strategy === "balanced" ? h("th", null, "SIP") : null
                        )
                      ),
                      h("tbody", null,
                        activeSim.rows.slice(0, 180).map((r) => {
                          const isMs = r.closedIds && r.closedIds.length > 0;
                          return h("tr", { key: r.month, className: isMs ? "milestone-row" : undefined },
                            h("td", null, r.month === 0 ? "Start" : `M${r.month} · ${fmtMonthYear(debt.startYear, debt.startMonth, r.month)}`),
                            debts.map((d) => h(Fragment, { key: d.id },
                              h("td", { className: "money" }, r.month === 0 ? "—" : fmt.fmtMoney((r.paidById[d.id] || 0) + (r.extraById[d.id] || 0))),
                              h("td", { className: "money" }, fmt.fmtMoney(r.byId[d.id] || 0))
                            )),
                            h("td", { className: "money" }, r.month === 0 ? "—" : fmt.fmtMoney(r.interest)),
                            h("td", { className: "money" }, r.penalty > 0 ? fmt.fmtMoney(r.penalty) : "—"),
                            h("td", { className: "money", style: { fontWeight: 700 } }, fmt.fmtMoney(r.totalBalance)),
                            debt.strategy === "balanced" ? h("td", { className: "money" }, r.month === 0 ? "—" : fmt.fmtMoney(r.sipContrib)) : null
                          );
                        })
                      )
                    )
                  )
            )
          )
    );
  }

  // ---------------- Tab 4: Long-Term Wealth Projection ----------------

  function WealthTab(props) {
    const { state, setState, calc, fmt, toast, isMobile } = props;
    const w = state.wealth;
    const debt = state.debt;
    const currMeta = getCurrMeta(state.currency);
    const effectiveView = state.ui.scheduleView === "auto" ? (isMobile ? "cards" : "table") : state.ui.scheduleView;

    const extraCash = Math.max(0, calc.freeSurplus);
    const extraToDebt = extraCash + (debt.redirectActiveSips ? calc.sipsTotal : 0);

    const payoffSim = useMemo(
      () => calc.debts.length > 0
        ? simulateDebts(calc.debts, extraToDebt, { strategy: debt.strategy, rollover: true, sipSplitPct: debt.sipSplitPct, applyPenalty: debt.applyPenaltyGst })
        : { months: 0 },
      [calc.debts, extraToDebt, debt.strategy, debt.sipSplitPct, debt.applyPenaltyGst]
    );

    // Base monthly investment during payoff vs. post-debt
    const sipWhileDebt = debt.redirectActiveSips ? 0 : calc.sipsTotal;
    const balancedExtraSip = debt.strategy === "balanced" ? extraToDebt * (debt.sipSplitPct / 100) : 0;
    const monthlyDuringDebt = sipWhileDebt + (calc.debts.length > 0 ? balancedExtraSip : 0);
    const monthlyAfterDebt = calc.sipsTotal + (w.includeFreeSurplus ? extraCash : 0) + (w.rolloverDebts ? calc.debtEmiTotal : 0);
    const monthlyFlatNoRollover = calc.sipsTotal + (w.includeFreeSurplus ? extraCash : 0);

    const projection = useMemo(() => {
      const years = Math.max(3, Math.round(w.horizonYears));
      const r = w.preTaxReturn / 100 / 12;
      const stepFactor = 1 + w.stepUpPct / 100;

      let rollVal = w.startingCorpus;
      let rollPrin = w.startingCorpus;
      let flatVal = w.startingCorpus;
      let rule20Val = w.startingCorpus;
      const rule20Base = state.income * 0.2;

      const yearly = [{
        year: 0, label: "Now", tooltipTitle: "Start",
        rollover: w.startingCorpus, flat: w.startingCorpus, rule20: w.startingCorpus,
        invested: w.startingCorpus, gain: 0
      }];

      for (let y = 1; y <= years; y++) {
        const mult = Math.pow(stepFactor, y - 1);
        for (let mInY = 1; mInY <= 12; mInY++) {
          const m = (y - 1) * 12 + mInY;
          const mPmt = (calc.debts.length > 0 && m <= payoffSim.months) ? monthlyDuringDebt * mult : monthlyAfterDebt * mult;
          rollVal = rollVal * (1 + r) + mPmt;
          rollPrin += mPmt;

          flatVal = flatVal * (1 + r) + monthlyFlatNoRollover * mult;
          rule20Val = rule20Val * (1 + r) + rule20Base * mult;
        }
        yearly.push({
          year: y,
          label: "Y" + y,
          tooltipTitle: `Year ${y} (${debt.startYear + y - 1})`,
          rollover: rollVal,
          flat: flatVal,
          rule20: rule20Val,
          invested: rollPrin,
          gain: Math.max(0, rollVal - rollPrin)
        });
      }
      return yearly;
    }, [w, state.income, calc.debts.length, payoffSim.months, monthlyDuringDebt, monthlyAfterDebt, monthlyFlatNoRollover, debt.startYear]);

    const final = projection[projection.length - 1];
    const taxEst = w.showPostTax
      ? state.currency === "INR"
        ? Math.max(0, final.gain - 125000) * 0.125 * 1.04
        : Math.max(0, final.gain) * (w.customTaxDragPct / 100)
      : 0;
    const postTaxFinal = final.rollover - taxEst;
    const milestones = projection.filter((p) => p.year > 0 && (p.year === 1 || p.year === 3 || p.year === 5 || p.year === 7 || p.year === 10 || p.year === 15 || p.year === 20 || p.year === 25 || p.year === 30 || p.year === w.horizonYears));

    function exportWealthCsv() {
      const headers = ["Year", "Invested", "Compounding Gain", "Projected Corpus", "Flat Path", "20% Rule Benchmark"];
      const lines = [headers.map(csvEscape).join(",")];
      projection.forEach((p) => {
        lines.push([p.year, Math.round(p.invested), Math.round(p.gain), Math.round(p.rollover), Math.round(p.flat), Math.round(p.rule20)].map(csvEscape).join(","));
      });
      downloadFile("savefirst-wealth-projection.csv", lines.join("\n"), "text/csv;charset=utf-8");
      toast("Exported wealth CSV");
    }

    return h(
      Fragment,
      null,

      state.income <= 0 && w.startingCorpus <= 0 && calc.sipsTotal <= 0
        ? h("div", { className: "notice-banner sky" },
            h(Icon, { name: "info", size: 17, style: { color: "var(--sky)" } }),
            h("div", null, "Enter your monthly take-home salary (or active SIPs / starting corpus) in the Budget tab to see personalized compounding projections.")
          )
        : null,

      h("div", { className: "kpi-grid" },
        h(KpiCard, {
          label: `Projected Corpus (Y${w.horizonYears})`,
          value: fmt.fmtCompact(w.showPostTax ? postTaxFinal : final.rollover),
          meta: w.showPostTax ? `Pre-tax ${fmt.fmtCompact(final.rollover)}` : fmt.fmtMoney(final.rollover),
          accent: "emerald",
          money: true
        }),
        h(KpiCard, { label: "Total Invested", value: fmt.fmtCompact(final.invested), meta: fmt.fmtMoney(final.invested), money: true }),
        h(KpiCard, {
          label: "Compounding Gain",
          value: fmt.fmtCompact(final.gain),
          meta: final.invested > 0 ? (final.rollover / final.invested).toFixed(2) + "x multiple" : "—",
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: "Post-Debt Monthly SIP",
          value: fmt.fmtMoney(monthlyAfterDebt) + "/mo",
          meta: calc.debts.length > 0 ? `Starts Month ${payoffSim.months + 1}` : "Starts Month 1",
          accent: "emerald",
          money: true
        })
      ),

      h("div", { className: "two-col chart-first" },
        h("div", { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Compounding Controls"),
              h("p", { className: "card-sub" }, "Combines active SIPs, optional free surplus & freed EMIs.")
            ),
            state.sips.length > 0
              ? h("button", { type: "button", className: "btn btn-xs", onClick: () => setState((s) => ({ ...s, wealth: { ...s.wealth, preTaxReturn: Number(calc.weightedSipReturn.toFixed(2)) } })) }, "Use SIP Avg")
              : null
          ),
          h("div", { className: "control-list" },
            h(SliderRow, {
              label: "Investment Horizon", value: w.horizonYears, min: 3, max: 30, step: 1, suffix: "yr", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, horizonYears: Math.max(3, Math.round(v)) } }))
            }),
            h(SliderRow, {
              label: "Expected Pre-Tax Return", color: "#10b981",
              value: w.preTaxReturn, min: 4, max: 18, step: 0.25, suffix: "%", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, preTaxReturn: v } }))
            }),
            h(SliderRow, {
              label: "Annual SIP Step-Up", color: "#6366f1",
              value: w.stepUpPct, min: 0, max: 20, step: 1, suffix: "%", inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, stepUpPct: v } }))
            }),
            h(SliderRow, {
              label: "Starting Portfolio Corpus", value: w.startingCorpus,
              min: 0, max: state.currency === "INR" ? 2500000 : 250000, step: state.currency === "INR" ? 25000 : 2500,
              prefix: currMeta.symbol, inputClass: "lg",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, startingCorpus: v } }))
            }),
            h(SwitchToggle, {
              label: "Invest Unallocated Free Surplus",
              sub: `Adds ${fmt.fmtMoney(extraCash)}/mo on top of ${fmt.fmtMoney(calc.sipsTotal)}/mo active SIPs`,
              checked: w.includeFreeSurplus,
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, includeFreeSurplus: v } }))
            }),
            calc.debts.length > 0
              ? h(SwitchToggle, {
                  label: "Roll Freed EMIs / CC Into SIP After Payoff",
                  sub: `Adds ${fmt.fmtMoney(calc.debtEmiTotal)}/mo after Month ${payoffSim.months}`,
                  checked: w.rolloverDebts,
                  onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, rolloverDebts: v } }))
                })
              : null,
            h(SwitchToggle, {
              label: "Show Post-Tax Estimate",
              sub: state.currency === "INR" ? "Simplified 12.5% LTCG + 4% cess above ₹1.25L" : `Flat ${w.customTaxDragPct}% tax estimate on gains`,
              checked: w.showPostTax,
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, showPostTax: v } }))
            }),
            w.showPostTax && state.currency !== "INR"
              ? h(SliderRow, {
                  label: "Est. Capital Gains Tax", value: w.customTaxDragPct, min: 0, max: 35, step: 1, suffix: "%", inputClass: "sm",
                  onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, customTaxDragPct: v } }))
                })
              : null
          )
        ),

        h("div", { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Compounding Growth vs. Benchmarks"),
              h("p", { className: "card-sub" }, "Shows total wealth growth across your chosen horizon.")
            )
          ),
          h(LineAreaChart, {
            data: projection, height: 295, fmt,
            series: [
              { key: "rollover", label: calc.debts.length > 0 && w.rolloverDebts ? "Active Plan + Debt Rollover" : "Current Wealth Path", shortLabel: "Active Plan", color: "#10b981", fill: true },
              { key: "flat", label: `Flat ${fmt.fmtCompact(monthlyFlatNoRollover)}/mo`, shortLabel: "Flat Path", color: "#6366f1" },
              { key: "rule20", label: `20% Rule (${fmt.fmtCompact(state.income * 0.2)}/mo)`, shortLabel: "20% Rule", color: "#94a3b8", dashed: true }
            ]
          })
        )
      ),

      h("div", { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Principal Invested vs. Compounding Gains"),
            h("p", { className: "card-sub" }, "Year-by-year split of your contributions and market growth.")
          )
        ),
        h(StackedBarChart, {
          data: projection.slice(1), height: 245, fmt,
          series: [
            { key: "invested", label: "Principal Invested", color: "#6366f1" },
            { key: "gain", label: "Compounding Gains", color: "#10b981" }
          ]
        })
      ),

      h("div", { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Wealth Milestones"),
            h("p", { className: "card-sub" }, "Pre-tax projections; actual market returns fluctuate.")
          ),
          h("div", { style: { display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" } },
            h(ViewToggle, {
              effectiveView,
              onChange: (v) => setState((s) => ({ ...s, ui: { ...s.ui, scheduleView: v } }))
            }),
            h("button", { type: "button", className: "btn btn-primary btn-sm", onClick: exportWealthCsv },
              h(Icon, { name: "download", size: 14 }), "CSV"
            )
          )
        ),

        effectiveView === "cards"
          ? h("div", { className: "card-schedule" },
              milestones.map((p) =>
                h("div", { className: "sched-card" + (p.year === w.horizonYears ? " milestone" : ""), key: p.year },
                  h("div", { className: "sched-card-top" },
                    h("span", null, `Year ${p.year} (${debt.startYear + p.year - 1})`),
                    h("span", { className: "pill emerald tabular" }, p.invested > 0 ? (p.rollover / p.invested).toFixed(2) + "x" : "—")
                  ),
                  h("div", { className: "sched-kv-grid" },
                    h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Invested"), h("span", { className: "v money" }, fmt.fmtCompact(p.invested))),
                    h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Gain"), h("span", { className: "v money" }, fmt.fmtCompact(p.gain))),
                    h("div", { className: "sched-kv" }, h("span", { className: "k" }, "Projected Corpus"), h("span", { className: "v money", style: { color: "var(--emerald-dark)" } }, fmt.fmtMoney(p.rollover))),
                    h("div", { className: "sched-kv" }, h("span", { className: "k" }, "20% Rule Path"), h("span", { className: "v money" }, fmt.fmtCompact(p.rule20)))
                  )
                )
              )
            )
          : h("div", { className: "table-scroll" },
              h("table", { className: "data-table" },
                h("thead", null,
                  h("tr", null,
                    h("th", null, "Year"),
                    h("th", null, "Invested"),
                    h("th", null, "Compounding Gain"),
                    h("th", null, "Projected Corpus"),
                    h("th", null, "20% Rule Corpus"),
                    h("th", null, "Multiple")
                  )
                ),
                h("tbody", null,
                  milestones.map((p) =>
                    h("tr", { key: p.year, className: p.year === w.horizonYears ? "milestone-row" : undefined },
                      h("td", null, `Year ${p.year}`),
                      h("td", { className: "money" }, fmt.fmtMoney(p.invested)),
                      h("td", { className: "money" }, fmt.fmtMoney(p.gain)),
                      h("td", { className: "money", style: { fontWeight: 700 } }, fmt.fmtMoney(p.rollover)),
                      h("td", { className: "money" }, fmt.fmtMoney(p.rule20)),
                      h("td", null, p.invested > 0 ? (p.rollover / p.invested).toFixed(2) + "x" : "—")
                    )
                  )
                )
              )
            )
      )
    );
  }

  // ---------------- Error Boundary ----------------

  class ErrorBoundary extends Component {
    constructor(props) {
      super(props);
      this.state = { hasError: false, message: "" };
    }
    static getDerivedStateFromError(error) {
      return { hasError: true, message: error ? error.message : "Unexpected error" };
    }
    render() {
      if (this.state.hasError) {
        return h("div", { style: { padding: "40px 20px", maxWidth: "480px", margin: "0 auto", textAlign: "center" } },
          h("h2", { style: { color: "#f43f5e" } }, "Something went wrong"),
          h("p", { style: { fontSize: "13px", color: "#64748b" } }, this.state.message),
          h("button", {
            type: "button", className: "btn btn-primary",
            onClick: () => {
              try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
              window.location.reload();
            }
          }, "Reset & Reload App")
        );
      }
      return this.props.children;
    }
  }

  // ---------------- Root App ----------------

  function App() {
    const [state, setState] = useState(loadState);
    const [toastMsg, setToastMsg] = useState("");
    const [showDataModal, setShowDataModal] = useState(false);
    const [showInstallModal, setShowInstallModal] = useState(false);
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const isMobile = useIsMobile(719);
    const fileInputRef = useRef(null);
    const toastTimer = useRef(null);

    const fmt = useMemo(() => makeFmt(state.currency), [state.currency]);

    function toast(msg) {
      setToastMsg(msg);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToastMsg(""), 2500);
    }

    useEffect(() => { saveState(state); }, [state]);

    useEffect(() => {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      function apply() {
        const dark = state.ui.theme === "dark" || (state.ui.theme === "auto" && mq.matches);
        document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      }
      apply();
      if (mq.addEventListener) mq.addEventListener("change", apply);
      return () => { if (mq.removeEventListener) mq.removeEventListener("change", apply); };
    }, [state.ui.theme]);

    useEffect(() => {
      setIsStandalone(window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);
      function onBefore(e) { e.preventDefault(); setInstallPrompt(e); }
      function onInst() { setInstallPrompt(null); setIsStandalone(true); toast("App installed!"); }
      window.addEventListener("beforeinstallprompt", onBefore);
      window.addEventListener("appinstalled", onInst);
      return () => {
        window.removeEventListener("beforeinstallprompt", onBefore);
        window.removeEventListener("appinstalled", onInst);
      };
    }, []);

    // Unified global financial calculations
    const calc = useMemo(() => {
      const debts = buildUnifiedDebts(state);
      const loanEmiTotal = debts.filter((d) => d.source === "loan").reduce((s, d) => s + d.emi, 0);
      const ccRevolvingMin = debts.filter((d) => d.source === "card").reduce((s, d) => s + d.emi, 0);
      const debtEmiTotal = loanEmiTotal + ccRevolvingMin;

      const ccTotal = state.creditCards.reduce((s, c) => s + Math.max(0, clampNum(c.amount, 0)), 0);
      const ccNeedTotal = state.creditCards.filter((c) => c.kind === "need").reduce((s, c) => s + Math.max(0, clampNum(c.amount, 0)), 0);
      const ccWantRaw = state.creditCards.filter((c) => c.kind === "want").reduce((s, c) => s + Math.max(0, clampNum(c.amount, 0)), 0);
      const ccRevolvingTotal = state.creditCards.filter((c) => c.kind === "revolving").reduce((s, c) => s + Math.max(0, clampNum(c.amount, 0)), 0);

      const livingNeeds = state.items.filter((i) => i.bucket === "needs").reduce((s, i) => s + Math.max(0, clampNum(i.amount, 0)), 0);
      const livingWantsRaw = state.items.filter((i) => i.bucket === "wants").reduce((s, i) => s + Math.max(0, clampNum(i.amount, 0)), 0);

      const wantsRaw = livingWantsRaw + ccWantRaw;
      const wantsTotal = state.budgetMode === "maxsave" ? 0 : wantsRaw;
      const safetyBuffer = state.budgetMode === "conservative" ? Math.round((state.income || 0) * (clampNum(state.conservativeBufferPct, 10) / 100)) : 0;

      const coreNeeds = livingNeeds + ccNeedTotal + debtEmiTotal;
      const sipsTotal = state.sips.reduce((s, sp) => s + Math.max(0, clampNum(sp.amount, 0)), 0);
      const weightedSipReturn = sipsTotal > 0
        ? state.sips.reduce((s, sp) => s + Math.max(0, clampNum(sp.amount, 0)) * clampNum(sp.expectedReturn, 10), 0) / sipsTotal
        : 11.5;

      const totalOutExSip = coreNeeds + wantsTotal + safetyBuffer;
      const totalSavingsCapacity = state.income - (coreNeeds + wantsTotal);
      const freeSurplus = state.income - totalOutExSip - sipsTotal;

      return {
        debts, loanEmiTotal, ccRevolvingMin, debtEmiTotal,
        ccTotal, ccNeedTotal, ccWantRaw, ccRevolvingTotal,
        livingNeeds, livingWantsRaw, wantsRaw, wantsTotal,
        safetyBuffer, coreNeeds, sipsTotal, weightedSipReturn,
        totalOutExSip, totalSavingsCapacity, freeSurplus
      };
    }, [state]);

    const currentIsDark =
      state.ui.theme === "dark" ||
      (state.ui.theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);

    const tabs = [
      { id: "budget", label: "Budget", icon: "wallet" },
      { id: "sim", label: "Prepay vs Invest", short: "Compare", icon: "scale" },
      { id: "payoff", label: "Debt Payoff", short: "Payoff", icon: "flame" },
      { id: "wealth", label: "Wealth", icon: "trending" }
    ];

    async function handleInstallClick() {
      if (installPrompt) {
        installPrompt.prompt();
        try { await installPrompt.userChoice; } catch (e) {}
        setInstallPrompt(null);
      } else {
        setShowInstallModal(true);
      }
    }

    function exportJson() {
      downloadFile("savefirst-v2-backup.json", JSON.stringify(state, null, 2), "application/json");
      toast("Backup JSON downloaded");
    }

    function importJsonFile(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          setState(deepMergeDefaults(JSON.parse(String(reader.result))));
          setShowDataModal(false);
          toast("Backup restored!");
        } catch (err) {
          toast("Invalid JSON file");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    }

    return h(
      "div",
      { className: "app-shell" + (state.ui.privacy ? " privacy-blur" : "") },

      h("header", { className: "topbar" },
        h("div", { className: "topbar-inner" },
          h("div", { className: "brand" },
            h("img", { src: "./icon.svg", alt: "SaveFirst Logo", className: "brand-logo" }),
            h("div", { className: "brand-text" },
              h("div", { className: "brand-title" }, "SaveFirst Planner"),
              h("div", { className: "brand-sub tabular money" },
                state.income > 0 ? `${fmt.fmtCompact(calc.freeSurplus)}/mo free · ${state.currency}` : "Universal Offline PWA"
              )
            )
          ),
          h("div", { className: "topbar-actions" },
            !isStandalone
              ? h("button", { type: "button", className: "btn btn-primary btn-sm btn-install-trigger", onClick: handleInstallClick, title: "Install App" },
                  h(Icon, { name: "smartphone", size: 15 }),
                  h("span", { className: "btn-install-label" }, "Install")
                )
              : null,
            h("button", {
              type: "button", className: "icon-btn" + (state.ui.privacy ? " active" : ""),
              title: state.ui.privacy ? "Show Amounts" : "Blur Amounts (Privacy)",
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, privacy: !s.ui.privacy } }))
            }, h(Icon, { name: state.ui.privacy ? "eyeOff" : "eye", size: 16 })),
            h("button", {
              type: "button", className: "icon-btn", title: "Toggle Light / Dark Theme",
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, theme: currentIsDark ? "light" : "dark" } }))
            }, h(Icon, { name: currentIsDark ? "sun" : "moon", size: 16 })),
            h("button", {
              type: "button", className: "icon-btn", title: "Settings & Backup",
              onClick: () => setShowDataModal(true)
            }, h(Icon, { name: "settings", size: 16 }))
          )
        ),
        h("nav", { className: "desktop-tabs", "aria-label": "Dashboard sections" },
          tabs.map((t) =>
            h("button", {
              type: "button", key: t.id,
              className: "tab-btn" + (state.ui.tab === t.id ? " active" : ""),
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, tab: t.id } }))
            }, h(Icon, { name: t.icon, size: 16 }), t.label)
          )
        )
      ),

      h("main", { className: "main" },
        state.ui.tab === "budget" ? h(BudgetTab, { state, setState, calc, fmt, toast }) : null,
        state.ui.tab === "sim" ? h(SimulatorTab, { state, setState, calc, fmt, toast }) : null,
        state.ui.tab === "payoff" ? h(PayoffTab, { state, setState, calc, fmt, toast, isMobile }) : null,
        state.ui.tab === "wealth" ? h(WealthTab, { state, setState, calc, fmt, toast, isMobile }) : null,
        h("footer", { className: "footer-note" },
          "All calculations stay strictly on your device (browser localStorage). Zero server uploads, zero login, zero tracking."
        )
      ),

      h("nav", { className: "mobile-nav", "aria-label": "Mobile navigation" },
        tabs.map((t) =>
          h("button", {
            type: "button", key: t.id,
            className: "mobile-nav-btn" + (state.ui.tab === t.id ? " active" : ""),
            onClick: () => {
              setState((s) => ({ ...s, ui: { ...s.ui, tab: t.id } }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }, h(Icon, { name: t.icon, size: 19 }), h("span", null, t.short || t.label))
        )
      ),

      h("input", { ref: fileInputRef, type: "file", accept: "application/json,.json", style: { display: "none" }, onChange: importJsonFile }),

      showDataModal
        ? h("div", { className: "modal-backdrop", onClick: (e) => { if (e.target === e.currentTarget) setShowDataModal(false); } },
            h("div", { className: "modal-card" },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
                h("h3", { style: { margin: 0, fontSize: "16px" } }, "Settings, Backup & Data"),
                h("button", { type: "button", className: "icon-btn", onClick: () => setShowDataModal(false) }, h(Icon, { name: "x", size: 16 }))
              ),
              h("div", { className: "form-grid-2" },
                h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, "Currency"),
                  h("select", {
                    className: "field-input", value: state.currency,
                    onChange: (e) => setState((s) => ({ ...s, currency: e.target.value }))
                  }, Object.keys(CURRENCIES).map((k) => h("option", { key: k, value: k }, CURRENCIES[k].label)))
                ),
                h("div", { className: "field-cell" },
                  h("label", { className: "field-label" }, "Schedule Layout"),
                  h("select", {
                    className: "field-input", value: state.ui.scheduleView,
                    onChange: (e) => setState((s) => ({ ...s, ui: { ...s.ui, scheduleView: e.target.value } }))
                  },
                    h("option", { value: "auto" }, "Auto (Cards on phone)"),
                    h("option", { value: "cards" }, "Always Cards"),
                    h("option", { value: "table" }, "Always Table")
                  )
                )
              ),
              h("div", { className: "divider" }),
              h("div", { className: "form-grid-2" },
                h("button", { type: "button", className: "btn btn-primary", onClick: exportJson }, h(Icon, { name: "download", size: 15 }), "Export JSON"),
                h("button", { type: "button", className: "btn", onClick: () => fileInputRef.current && fileInputRef.current.click() }, h(Icon, { name: "upload", size: 15 }), "Import JSON")
              ),
              h("div", { className: "form-grid-2" },
                h("button", { type: "button", className: "btn", onClick: () => { setState(getDemoProfile(state.currency)); setShowDataModal(false); toast("Loaded demo profile"); } }, "Load Demo"),
                h("button", { type: "button", className: "btn btn-danger", onClick: () => { if (window.confirm("Clear all data back to blank defaults?")) { const b = getDefaultState(); b.currency = state.currency; setState(b); setShowDataModal(false); toast("Cleared all data"); } } }, "Clear All Data")
              )
            )
          )
        : null,

      showInstallModal
        ? h("div", { className: "modal-backdrop", onClick: (e) => { if (e.target === e.currentTarget) setShowInstallModal(false); } },
            h("div", { className: "modal-card" },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
                h("h3", { style: { margin: 0, fontSize: "16px" } }, "Install SaveFirst as an App"),
                h("button", { type: "button", className: "icon-btn", onClick: () => setShowInstallModal(false) }, h(Icon, { name: "x", size: 16 }))
              ),
              h("div", { style: { display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "var(--text-muted)" } },
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "Android (Chrome / Edge): "), "Tap the browser menu (⋮) and choose ", h("em", null, "Install app"), " or ", h("em", null, "Add to Home screen"), "."),
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "iPhone / iPad (Safari): "), "Tap ", h("em", null, "Share"), " then ", h("em", null, "Add to Home Screen"), "."),
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "Desktop (Chrome / Edge): "), "Click the install icon inside the address bar.")
              ),
              h("button", { type: "button", className: "btn btn-primary", onClick: () => setShowInstallModal(false) }, "Got it")
            )
          )
        : null,

      toastMsg ? h("div", { className: "toast" }, toastMsg) : null
    );
  }

  // Register Service Worker for offline PWA + auto-updates on GitHub Pages
  if ("serviceWorker" in navigator) {
    const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (location.protocol === "https:" || isLocal) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  const rootEl = document.getElementById("root");
  if (rootEl && window.ReactDOM && window.ReactDOM.createRoot) {
    ReactDOM.createRoot(rootEl).render(h(ErrorBoundary, null, h(App)));
  } else if (rootEl) {
    rootEl.innerHTML = "<div style='padding:24px;font-family:sans-serif;text-align:center;'>Could not load React 18 CDN. Please connect to the internet on first launch.</div>";
  }
})();
