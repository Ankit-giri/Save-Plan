/* SaveFirst Planner — Zero-Build React 18 Interactive Dashboard (PWA Ready)
 * No npm, Vite, or Babel build required. Push directly to GitHub Pages.
 *
 * PRIVACY NOTE:
 * Free personal GitHub Pages sites serve from public repositories.
 * If you want blank defaults in the public repo, set the values below to 0
 * and enter your real numbers inside the app (they persist locally in localStorage).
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

  const STORAGE_KEY = "savefirst_planner_v1";

  const DEFAULT_STATE = {
    income: 160395,
    items: [
      { id: "rent", name: "Monthly Rent", amount: 19000, bucket: "needs", color: "#0ea5e9", max: 60000 },
      { id: "parents", name: "Parents (Sent Home)", amount: 10000, bucket: "needs", color: "#f59e0b", max: 40000 },
      { id: "personal", name: "Personal Living", amount: 15000, bucket: "needs", color: "#8b5cf6", max: 50000 },
      { id: "wants", name: "Extra Wants Buffer", amount: 10000, bucket: "wants", color: "#ec4899", max: 50000 }
    ],
    loans: [
      { id: "pl1", name: "PL 1 (12%)", balance: 926800, rate: 12.0, emi: 30783, color: "#6366f1" },
      { id: "pl2", name: "PL 2 (14%)", balance: 284700, rate: 14.0, emi: 13671, color: "#f43f5e" }
    ],
    pauseWants: false,
    emergency: {
      current: 0,
      targetMonths: 6
    },
    sim: {
      monthlyOverride: null,
      invReturn: 10.5,
      fdReturn: 4.8,
      horizonYears: 3,
      penaltyAmt: 100000,
      penaltyRate: 3.0,
      penaltyGst: true,
      penaltyMonths: 24,
      penaltyLoanId: "pl2"
    },
    debt: {
      strategy: "avalanche", // "avalanche" | "balanced"
      sipSplitPct: 15,
      penaltyPct: 0,
      penaltyGst: true,
      startYear: 2027,
      startMonth: 0 // 0 = Jan
    },
    wealth: {
      horizonYears: 10,
      preTaxReturn: 12.0,
      stepUpPct: 5,
      startingCorpus: 0,
      rolloverLoans: true,
      showPostTax: true
    },
    ui: {
      tab: "budget",
      theme: "auto", // "auto" | "light" | "dark"
      privacy: false
    }
  };

  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const CUSTOM_COLORS = ["#14b8a6", "#f97316", "#3b82f6", "#a855f7", "#eab308", "#ef4444"];

  // ---------------- Formatters & Helpers ----------------

  const inrFull = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0
  });

  function fmtINR(n) {
    const val = Number.isFinite(n) ? Math.round(n) : 0;
    const sign = val < 0 ? "-" : "";
    return sign + "₹" + inrFull.format(Math.abs(val));
  }

  function fmtCompact(n) {
    const val = Number.isFinite(n) ? n : 0;
    const sign = val < 0 ? "-" : "";
    const abs = Math.abs(val);
    if (abs >= 1e7) return sign + "₹" + (abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2) + "Cr";
    if (abs >= 1e5) return sign + "₹" + (abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2) + "L";
    if (abs >= 1e3) return sign + "₹" + (abs / 1e3).toFixed(0) + "k";
    return sign + "₹" + Math.round(abs);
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

  function clampNum(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function deepMergeDefaults(saved) {
    if (!saved || typeof saved !== "object") return JSON.parse(JSON.stringify(DEFAULT_STATE));
    const base = JSON.parse(JSON.stringify(DEFAULT_STATE));
    return {
      ...base,
      ...saved,
      items: Array.isArray(saved.items) && saved.items.length ? saved.items : base.items,
      loans: Array.isArray(saved.loans) && saved.loans.length === 2 ? saved.loans : base.loans,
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
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
      return deepMergeDefaults(JSON.parse(raw));
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota / private mode errors
    }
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

  // ---------------- Financial Simulation Engines ----------------

  function simulatePayoff(loans, extraMonthly, opts) {
    const o = opts || {};
    const rollover = o.rollover !== false;
    const sipSplitPct = clampNum(o.sipSplitPct, 0);
    const penaltyPct = Math.max(0, clampNum(o.penaltyPct, 0));
    const effPenalty = (penaltyPct / 100) * (o.penaltyGst ? 1.18 : 1);
    const maxMonths = 240;

    // Work on cloned loan objects
    const state = loans.map((l) => ({
      id: l.id,
      name: l.name,
      rate: Math.max(0, clampNum(l.rate, 0)),
      emi: Math.max(0, clampNum(l.emi, 0)),
      bal: Math.max(0, clampNum(l.balance, 0)),
      closedMonth: Math.max(0, clampNum(l.balance, 0)) <= 0.5 ? 0 : null,
      negAmort: false
    }));

    // Check negative amortization risk (EMI <= first-month interest)
    state.forEach((l) => {
      if (l.bal > 0.5 && l.emi <= l.bal * (l.rate / 100 / 12) + 0.01) {
        l.negAmort = true;
      }
    });

    // Order extra repayments highest rate first (Avalanche)
    const priorityOrder = [...state]
      .sort((a, b) => b.rate - a.rate || a.bal - b.bal)
      .map((l) => l.id);

    const rows = [];
    let totalInterest = 0;
    let totalPenalty = 0;
    let totalSip = 0;
    let month = 0;

    // Month 0 snapshot
    rows.push({
      month: 0,
      label: "Start",
      totalBalance: state.reduce((s, l) => s + l.bal, 0),
      byId: state.reduce((m, l) => ({ ...m, [l.id]: l.bal }), {}),
      paidById: {},
      extraById: {},
      interest: 0,
      penalty: 0,
      cumInterest: 0,
      sipContrib: 0,
      closedIds: []
    });

    while (state.some((l) => l.bal > 0.5) && month < maxMonths) {
      month += 1;
      let monthInt = 0;
      let monthPen = 0;
      let freedEmi = 0;
      const paidById = {};
      const extraById = {};
      const closedIds = [];

      // 1. Accrue monthly interest
      state.forEach((l) => {
        if (l.bal > 0.5) {
          const i = l.bal * (l.rate / 100 / 12);
          l.bal += i;
          monthInt += i;
        }
      });

      // 2. Pay regular EMIs (and collect freed EMIs if rollover enabled)
      state.forEach((l) => {
        if (l.bal > 0.5) {
          const p = Math.min(l.bal, l.emi);
          l.bal = Math.max(0, l.bal - p);
          paidById[l.id] = p;
          if (rollover && l.emi > p) {
            freedEmi += l.emi - p;
          }
        } else {
          paidById[l.id] = 0;
          if (rollover) freedEmi += l.emi;
        }
      });

      // 3. Extra cash deployment (Avalanche highest rate first)
      const sipThisMonth = extraMonthly > 0 ? extraMonthly * (sipSplitPct / 100) : 0;
      const debtExtraBudget = extraMonthly > 0 ? extraMonthly - sipThisMonth : 0;
      let availDebt = debtExtraBudget + freedEmi;

      if (availDebt > 0.5) {
        for (const id of priorityOrder) {
          if (availDebt <= 0.5) break;
          const l = state.find((x) => x.id === id);
          if (!l || l.bal <= 0.5) continue;
          const maxCash = l.bal * (1 + effPenalty);
          const cashUsed = Math.min(availDebt, maxCash);
          const prinPaid = cashUsed / (1 + effPenalty);
          const penPaid = cashUsed - prinPaid;
          l.bal = Math.max(0, l.bal - prinPaid);
          availDebt -= cashUsed;
          monthPen += penPaid;
          extraById[id] = (extraById[id] || 0) + prinPaid;
        }
      }

      // 4. Record newly closed loans
      state.forEach((l) => {
        if (l.closedMonth === null && l.bal <= 0.5) {
          l.bal = 0;
          l.closedMonth = month;
          closedIds.push(l.id);
        }
      });

      totalInterest += monthInt;
      totalPenalty += monthPen;
      totalSip += sipThisMonth;

      rows.push({
        month,
        label: "M" + month,
        totalBalance: state.reduce((s, l) => s + l.bal, 0),
        byId: state.reduce((m, l) => ({ ...m, [l.id]: l.bal }), {}),
        paidById,
        extraById,
        interest: monthInt,
        penalty: monthPen,
        cumInterest: totalInterest,
        sipContrib: sipThisMonth,
        cumSip: totalSip,
        closedIds
      });
    }

    const negAmortAny = state.some((l) => l.negAmort);
    const closedMap = state.reduce((m, l) => ({ ...m, [l.id]: l.closedMonth }), {});

    return {
      rows,
      months: month,
      totalInterest,
      totalPenalty,
      totalSip,
      closedMap,
      negAmortAny,
      hitCap: month >= maxMonths && state.some((l) => l.bal > 0.5)
    };
  }

  function calcAnnuityFV(monthly, annualPct, months) {
    if (months <= 0) return 0;
    const r = annualPct / 100 / 12;
    if (Math.abs(r) < 1e-9) return monthly * months;
    return monthly * ((Math.pow(1 + r, months) - 1) / r);
  }

  // ---------------- Reusable UI Controls ----------------

  function SliderRow(props) {
    const { label, color, value, min, max, step, onChange, prefix, suffix, inputClass, hint, disabled } = props;
    const [text, setText] = useState(String(value));
    const focused = useRef(false);

    useEffect(() => {
      if (!focused.current) {
        setText(String(value));
      }
    }, [value]);

    const effMax = Math.max(max, value);
    const pct = effMax > min ? Math.min(100, Math.max(0, ((value - min) / (effMax - min)) * 100)) : 0;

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
        max: Math.max(max, value),
        step: step || 1,
        value: Math.min(Math.max(value, min), Math.max(max, value)),
        disabled,
        onChange: (e) => onChange(Number(e.target.value)),
        style: {
          background: `linear-gradient(to right, var(--emerald-dark) 0%, var(--emerald-dark) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`
        }
      }),
      hint ? h("div", { style: { fontSize: "11px", color: "var(--text-soft)" } }, hint) : null
    );
  }

  function SwitchToggle(props) {
    return h(
      "div",
      { className: "toggle-row" },
      h("div", { style: { minWidth: 0 } },
        h("div", null, props.label),
        props.sub ? h("div", { style: { fontSize: "11px", fontWeight: 500, color: "var(--text-soft)", marginTop: "2px" } }, props.sub) : null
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
      h("div", { className: "kpi-value tabular" + (props.money ? " money" : ""), style: props.valueStyle }, props.value),
      props.meta ? h("div", { className: "kpi-meta tabular" }, props.meta) : null
    );
  }

  // ---------------- Custom Responsive Interactive SVG Charts ----------------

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
    const { segments, centerLabel, centerValue } = props;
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

    const active = activeIdx !== null ? slices[activeIdx] : null;
    const size = 210;
    const cx = size / 2;
    const cy = size / 2;

    return h(
      "div",
      { className: "donut-layout" },
      h(
        "svg",
        {
          width: size,
          height: size,
          viewBox: `0 0 ${size} ${size}`,
          style: { flexShrink: 0, overflow: "visible" },
          onMouseLeave: () => setActiveIdx(null)
        },
        total <= 0
          ? h("circle", { cx, cy, r: 74, fill: "none", stroke: "var(--border)", strokeWidth: 26 })
          : slices.map((s) =>
              h("path", {
                key: s.label,
                d: describeDonutArc(
                  cx,
                  cy,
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
        h(
          "text",
          { x: cx, y: cy - 8, textAnchor: "middle", fontSize: 11, fontWeight: 600, fill: "var(--text-soft)" },
          active ? active.label.slice(0, 18) : centerLabel
        ),
        h(
          "text",
          {
            x: cx,
            y: cy + 14,
            textAnchor: "middle",
            fontSize: 18,
            fontWeight: 800,
            fill: "var(--text)",
            className: "money tabular"
          },
          active ? fmtCompact(active.value) : centerValue
        ),
        active
          ? h(
              "text",
              { x: cx, y: cy + 31, textAnchor: "middle", fontSize: 11, fontWeight: 700, fill: active.color },
              fmtPct(active.pct)
            )
          : null
      ),
      h(
        "div",
        { className: "donut-list" },
        slices.map((s) =>
          h(
            "div",
            {
              key: s.label,
              className: "donut-row" + (active && active.idx === s.idx ? " active" : ""),
              onMouseEnter: () => setActiveIdx(s.idx),
              onMouseLeave: () => setActiveIdx(null),
              onClick: () => setActiveIdx(activeIdx === s.idx ? null : s.idx)
            },
            h(
              "div",
              { style: { display: "flex", alignItems: "center", gap: "8px", minWidth: 0 } },
              h("span", { className: "dot", style: { background: s.color } }),
              h("span", { style: { fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.label)
            ),
            h(
              "div",
              { style: { textAlign: "right", flexShrink: 0 } },
              h("span", { className: "tabular money", style: { fontWeight: 700, marginRight: "6px" } }, fmtINR(s.value)),
              h("span", { className: "tabular", style: { fontSize: "11px", color: "var(--text-soft)" } }, fmtPct(s.pct))
            )
          )
        )
      )
    );
  }

  function LineAreaChart(props) {
    const { data, series, height, yFormatter, xLabelKey } = props;
    const [hoverIdx, setHoverIdx] = useState(null);
    const svgRef = useRef(null);

    const W = 680;
    const H = height || 265;
    const pad = { top: 18, right: 18, bottom: 32, left: 60 };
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

    // Pick ~5-7 evenly spaced x-axis labels
    const xStep = Math.max(1, Math.ceil(count / 7));

    function updateHover(clientX) {
      if (!svgRef.current || count === 0) return;
      const rect = svgRef.current.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const frac = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      const idx = Math.round(frac * (count - 1));
      setHoverIdx(idx);
    }

    const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
    const gradId = useMemo(() => "area-grad-" + Math.random().toString(36).slice(2, 8), []);

    const fillSeries = series.find((s) => s.fill);

    return h(
      "div",
      { className: "chart-wrap" },
      h(
        "svg",
        {
          ref: svgRef,
          viewBox: `0 0 ${W} ${H}`,
          style: { width: "100%", height: "auto", display: "block", touchAction: "pan-y" },
          onMouseMove: (e) => updateHover(e.clientX),
          onMouseLeave: () => setHoverIdx(null),
          onTouchStart: (e) => {
            if (e.touches && e.touches[0]) updateHover(e.touches[0].clientX);
          },
          onTouchMove: (e) => {
            if (e.touches && e.touches[0]) updateHover(e.touches[0].clientX);
          },
          onTouchEnd: () => setTimeout(() => setHoverIdx(null), 1600)
        },
        fillSeries
          ? h(
              "defs",
              null,
              h(
                "linearGradient",
                { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" },
                h("stop", { offset: "0%", stopColor: fillSeries.color, stopOpacity: 0.24 }),
                h("stop", { offset: "100%", stopColor: fillSeries.color, stopOpacity: 0.01 })
              )
            )
          : null,

        // Horizontal grid lines + Y labels
        ticks.map((tv, i) => {
          const y = yOf(tv);
          return h(
            "g",
            { key: i },
            h("line", {
              x1: pad.left,
              y1: y,
              x2: W - pad.right,
              y2: y,
              stroke: i === 0 ? "var(--border-strong)" : "var(--border)",
              strokeWidth: 1,
              strokeDasharray: i === 0 ? undefined : "3 3"
            }),
            h(
              "text",
              {
                x: pad.left - 8,
                y: y + 4,
                textAnchor: "end",
                fontSize: 10.5,
                fill: "var(--text-soft)",
                className: "tabular money"
              },
              (yFormatter || fmtCompact)(tv)
            )
          );
        }),

        // X labels
        data.map((d, i) => {
          if (i % xStep !== 0 && i !== count - 1) return null;
          return h(
            "text",
            {
              key: i,
              x: xOf(i),
              y: H - 9,
              textAnchor: i === 0 ? "start" : i === count - 1 ? "end" : "middle",
              fontSize: 10.5,
              fill: "var(--text-soft)",
              className: "tabular"
            },
            d[xLabelKey || "label"]
          );
        }),

        // Area fill
        fillSeries && count > 1
          ? h("path", {
              d:
                data.map((d, i) => (i === 0 ? "M" : "L") + xOf(i).toFixed(1) + "," + yOf(d[fillSeries.key] || 0).toFixed(1)).join(" ") +
                ` L${xOf(count - 1).toFixed(1)},${yOf(0).toFixed(1)} L${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} Z`,
              fill: `url(#${gradId})`
            })
          : null,

        // Lines
        series.map((s) => {
          if (count === 0) return null;
          const pts = data.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d[s.key] || 0).toFixed(1)}`).join(" ");
          return h("polyline", {
            key: s.key,
            fill: "none",
            stroke: s.color,
            strokeWidth: s.strokeWidth || 2.6,
            strokeDasharray: s.dashed ? "6 4" : undefined,
            strokeLinejoin: "round",
            strokeLinecap: "round",
            points: pts
          });
        }),

        // Hover crosshair + markers
        active
          ? h(
              "g",
              null,
              h("line", {
                x1: xOf(hoverIdx),
                y1: pad.top,
                x2: xOf(hoverIdx),
                y2: pad.top + plotH,
                stroke: "var(--text-soft)",
                strokeWidth: 1,
                strokeDasharray: "3 3"
              }),
              series.map((s) =>
                h("circle", {
                  key: s.key,
                  cx: xOf(hoverIdx),
                  cy: yOf(active[s.key] || 0),
                  r: 4.8,
                  fill: s.color,
                  stroke: "var(--surface)",
                  strokeWidth: 2
                })
              )
            )
          : null
      ),

      // Floating HTML tooltip
      active
        ? h(
            "div",
            {
              className: "chart-tooltip",
              style: hoverIdx > count / 2 ? { left: "12px" } : { right: "12px" }
            },
            h("div", { className: "tooltip-title tabular" }, active.tooltipTitle || active[xLabelKey || "label"]),
            series.map((s) =>
              h(
                "div",
                { className: "tooltip-row", key: s.key },
                h(
                  "span",
                  { style: { display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--text-muted)" } },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  s.shortLabel || s.label
                ),
                h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmtCompact(active[s.key] || 0))
              )
            )
          )
        : null,

      // Legend
      h(
        "div",
        { className: "chart-legend" },
        series.map((s) =>
          h(
            "div",
            { className: "legend-item", key: s.key },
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
    const { data, series, height, xLabelKey } = props;
    const [hoverIdx, setHoverIdx] = useState(null);
    const W = 680;
    const H = height || 245;
    const pad = { top: 18, right: 14, bottom: 32, left: 60 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const totals = data.map((d) => series.reduce((sum, s) => sum + Math.max(0, d[s.key] || 0), 0));
    const yMax = niceMax(Math.max(0, ...totals));
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMax * t);
    const count = data.length || 1;
    const slotW = plotW / count;
    const barW = Math.max(6, Math.min(38, slotW * 0.62));
    const xStep = Math.max(1, Math.ceil(count / 10));

    const yOf = (v) => pad.top + plotH - (yMax > 0 ? v / yMax : 0) * plotH;
    const active = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;

    return h(
      "div",
      { className: "chart-wrap" },
      h(
        "svg",
        {
          viewBox: `0 0 ${W} ${H}`,
          style: { width: "100%", height: "auto", display: "block" },
          onMouseLeave: () => setHoverIdx(null)
        },
        ticks.map((tv, i) => {
          const y = yOf(tv);
          return h(
            "g",
            { key: i },
            h("line", {
              x1: pad.left,
              y1: y,
              x2: W - pad.right,
              y2: y,
              stroke: i === 0 ? "var(--border-strong)" : "var(--border)",
              strokeDasharray: i === 0 ? undefined : "3 3"
            }),
            h(
              "text",
              { x: pad.left - 8, y: y + 4, textAnchor: "end", fontSize: 10.5, fill: "var(--text-soft)", className: "tabular money" },
              fmtCompact(tv)
            )
          );
        }),

        data.map((d, i) => {
          const x = pad.left + i * slotW + (slotW - barW) / 2;
          let acc = 0;
          return h(
            "g",
            {
              key: i,
              style: { cursor: "pointer" },
              onMouseEnter: () => setHoverIdx(i),
              onClick: () => setHoverIdx(hoverIdx === i ? null : i)
            },
            // Invisible full-height hit target
            h("rect", {
              x: pad.left + i * slotW,
              y: pad.top,
              width: slotW,
              height: plotH,
              fill: hoverIdx === i ? "var(--surface-hover)" : "transparent",
              opacity: hoverIdx === i ? 0.55 : 1
            }),
            series.map((s) => {
              const val = Math.max(0, d[s.key] || 0);
              const hPx = yMax > 0 ? (val / yMax) * plotH : 0;
              const y = pad.top + plotH - ((acc + val) / (yMax || 1)) * plotH;
              acc += val;
              return h("rect", {
                key: s.key,
                x,
                y,
                width: barW,
                height: Math.max(0, hPx),
                rx: 3,
                fill: s.color
              });
            }),
            i % xStep === 0 || i === count - 1
              ? h(
                  "text",
                  { x: pad.left + i * slotW + slotW / 2, y: H - 9, textAnchor: "middle", fontSize: 10.5, fill: "var(--text-soft)", className: "tabular" },
                  d[xLabelKey || "label"]
                )
              : null
          );
        })
      ),

      active
        ? h(
            "div",
            {
              className: "chart-tooltip",
              style: hoverIdx > count / 2 ? { left: "12px" } : { right: "12px" }
            },
            h("div", { className: "tooltip-title tabular" }, active.tooltipTitle || active[xLabelKey || "label"]),
            series.map((s) =>
              h(
                "div",
                { className: "tooltip-row", key: s.key },
                h(
                  "span",
                  { style: { display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--text-muted)" } },
                  h("span", { className: "dot", style: { background: s.color, width: "7px", height: "7px" } }),
                  s.label
                ),
                h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmtCompact(active[s.key] || 0))
              )
            ),
            h(
              "div",
              { className: "tooltip-row", style: { borderTop: "1px solid var(--border)", paddingTop: "4px", marginTop: "4px" } },
              h("span", { style: { fontWeight: 700 } }, "Total"),
              h("span", { className: "tabular money", style: { fontWeight: 800 } }, fmtCompact(totals[hoverIdx] || 0))
            )
          )
        : null,

      h(
        "div",
        { className: "chart-legend" },
        series.map((s) =>
          h(
            "div",
            { className: "legend-item", key: s.key },
            h("span", { className: "legend-swatch box", style: { background: s.color } }),
            h("span", null, s.label)
          )
        )
      )
    );
  }

  // ---------------- Tab 1: Budget Planner ----------------

  function BudgetTab(props) {
    const { state, setState, calc, toast } = props;
    const [newName, setNewName] = useState("");
    const [newAmt, setNewAmt] = useState("");
    const [newBucket, setNewBucket] = useState("needs");

    function updateIncome(val) {
      setState((s) => ({ ...s, income: val }));
    }

    function updateItem(id, amt) {
      setState((s) => ({
        ...s,
        items: s.items.map((it) => (it.id === id ? { ...it, amount: amt } : it))
      }));
    }

    function removeItem(id) {
      setState((s) => ({
        ...s,
        items: s.items.filter((it) => it.id !== id)
      }));
      toast("Removed item");
    }

    function addItem(e) {
      e.preventDefault();
      const name = newName.trim();
      const amt = Math.max(0, clampNum(newAmt, 0));
      if (!name || amt <= 0) return;
      const color = CUSTOM_COLORS[state.items.length % CUSTOM_COLORS.length];
      setState((s) => ({
        ...s,
        items: [
          ...s.items,
          { id: "c_" + Date.now(), name, amount: amt, bucket: newBucket, color, max: Math.max(40000, amt * 2) }
        ]
      }));
      setNewName("");
      setNewAmt("");
      toast("Added " + name);
    }

    function updateLoanEmi(id, emi) {
      setState((s) => ({
        ...s,
        loans: s.loans.map((l) => (l.id === id ? { ...l, emi } : l))
      }));
    }

    function applyPreset(key) {
      if (key === "current") {
        setState((s) => ({
          ...s,
          income: 160395,
          pauseWants: false,
          items: [
            { id: "rent", name: "Monthly Rent", amount: 19000, bucket: "needs", color: "#0ea5e9", max: 60000 },
            { id: "parents", name: "Parents (Sent Home)", amount: 10000, bucket: "needs", color: "#f59e0b", max: 40000 },
            { id: "personal", name: "Personal Living", amount: 15000, bucket: "needs", color: "#8b5cf6", max: 50000 },
            { id: "wants", name: "Extra Wants Buffer", amount: 10000, bucket: "wants", color: "#ec4899", max: 50000 }
          ]
        }));
        toast("Loaded your current budget");
      } else if (key === "maxsave") {
        setState((s) => ({ ...s, pauseWants: true }));
        toast("Max-Save mode: Extra wants paused");
      } else if (key === "conservative") {
        setState((s) => ({
          ...s,
          income: 160395,
          pauseWants: false,
          items: [
            { id: "rent", name: "Monthly Rent", amount: 21000, bucket: "needs", color: "#0ea5e9", max: 60000 },
            { id: "parents", name: "Parents (Sent Home)", amount: 15000, bucket: "needs", color: "#f59e0b", max: 40000 },
            { id: "personal", name: "Personal Living", amount: 20000, bucket: "needs", color: "#8b5cf6", max: 50000 },
            { id: "wants", name: "Extra Wants Buffer", amount: 10000, bucket: "wants", color: "#ec4899", max: 50000 }
          ]
        }));
        toast("Loaded conservative upper-range budget");
      }
    }

    const inc = state.income || 1;
    const needsPct = (calc.needsTotal / inc) * 100;
    const wantsPct = (calc.wantsTotal / inc) * 100;
    const savePct = (calc.surplus / inc) * 100;

    // Emergency fund metrics
    const efTarget = calc.needsTotal * state.emergency.targetMonths;
    const efGap = Math.max(0, efTarget - state.emergency.current);
    const efPct = efTarget > 0 ? Math.min(100, (state.emergency.current / efTarget) * 100) : 100;
    const efMonthsToFill = calc.surplus > 0 ? efGap / calc.surplus : 0;

    // Donut segments
    const donutData = [
      { label: "Needs (Fixed + Living)", value: calc.needsTotal, color: "#6366f1" },
      { label: "Wants Buffer", value: calc.wantsTotal, color: "#ec4899" },
      { label: "Save / Prepay Surplus", value: Math.max(0, calc.surplus), color: "#10b981" }
    ];

    // Ranked line items
    const allLines = [
      ...state.loans.map((l) => ({ key: "loan_" + l.id, name: l.name + " EMI", amount: l.emi, color: l.color, bucket: "Needs" })),
      ...state.items.map((it) => ({
        key: "item_" + it.id,
        name: it.name + (it.bucket === "wants" && state.pauseWants ? " (paused)" : ""),
        amount: it.bucket === "wants" && state.pauseWants ? 0 : it.amount,
        color: it.color,
        bucket: it.bucket === "wants" ? "Wants" : "Needs"
      }))
    ].sort((a, b) => b.amount - a.amount);

    return h(
      Fragment,
      null,
      // Presets bar
      h(
        "div",
        { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "10px" } },
        h(
          "div",
          { className: "chip-row" },
          h("button", { className: "chip" + (!state.pauseWants ? " active" : ""), onClick: () => applyPreset("current") }, "Current Plan"),
          h("button", { className: "chip" + (state.pauseWants ? " active" : ""), onClick: () => applyPreset("maxsave") }, "Max-Save (Pause Wants)"),
          h("button", { className: "chip", onClick: () => applyPreset("conservative") }, "Conservative (₹15k/₹20k)")
        ),
        h(
          "span",
          { className: "pill " + (savePct >= 20 ? "emerald" : "rose") },
          savePct >= 20 ? "Beats 20% Rule (+" + fmtPct(savePct - 20) + ")" : "Below 20% Rule"
        )
      ),

      // KPIs
      h(
        "div",
        { className: "kpi-grid" },
        h(KpiCard, {
          label: "Monthly Surplus",
          value: fmtINR(calc.surplus),
          meta: fmtPct(savePct) + " of take-home",
          accent: calc.surplus >= state.income * 0.2 ? "emerald" : "rose",
          money: true
        }),
        h(KpiCard, {
          label: "Core Needs",
          value: fmtINR(calc.needsTotal),
          meta: fmtPct(needsPct) + " • EMIs " + fmtINR(calc.emisTotal),
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: "Wants Buffer",
          value: fmtINR(calc.wantsTotal),
          meta: state.pauseWants ? "Paused → redirected to savings" : fmtPct(wantsPct) + " discretionary",
          money: true
        }),
        h(KpiCard, {
          label: "Annualized Savings",
          value: fmtINR(calc.surplus * 12),
          meta: "Post-debt jumps to " + fmtINR((calc.surplus + calc.emisTotal) * 12) + "/yr",
          money: true
        })
      ),

      // Main 2-column grid
      h(
        "div",
        { className: "two-col" },

        // Left: Interactive controls
        h(
          "div",
          { className: "card" },
          h(
            "div",
            { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Monthly Cash Flow Controls"),
              h("p", { className: "card-sub" }, "Synced live with Prepay Simulator, Dual-PL Roadmap & Wealth tab.")
            )
          ),

          h(
            "div",
            { className: "control-list" },
            h(SliderRow, {
              label: "Monthly Take-Home Salary",
              value: state.income,
              min: 30000,
              max: 400000,
              step: 500,
              prefix: "₹",
              inputClass: "lg",
              onChange: updateIncome
            }),
            h("div", { className: "divider" }),

            // Synced Loan EMIs
            state.loans.map((loan) =>
              h(SliderRow, {
                key: loan.id,
                label: loan.name + " EMI",
                color: loan.color,
                badge: h("span", { className: "pill indigo", style: { fontSize: "10px", padding: "1px 6px" } }, "Synced"),
                value: loan.emi,
                min: 0,
                max: 70000,
                step: 100,
                prefix: "₹",
                onChange: (v) => updateLoanEmi(loan.id, v)
              })
            ),

            h("div", { className: "divider" }),

            // Line items
            state.items.map((it) => {
              const isPaused = it.bucket === "wants" && state.pauseWants;
              return h(
                "div",
                { key: it.id, style: { display: "flex", alignItems: "flex-end", gap: "8px" } },
                h(
                  "div",
                  { style: { flex: 1, minWidth: 0 } },
                  h(SliderRow, {
                    label: it.name,
                    color: it.color,
                    badge: h(
                      "span",
                      { className: "pill " + (it.bucket === "wants" ? "amber" : "sky"), style: { fontSize: "10px", padding: "1px 6px" } },
                      it.bucket === "wants" ? "Wants" : "Needs"
                    ),
                    value: it.amount,
                    min: 0,
                    max: it.max || 50000,
                    step: 500,
                    prefix: "₹",
                    disabled: isPaused,
                    onChange: (v) => updateItem(it.id, v)
                  })
                ),
                it.id.startsWith("c_")
                  ? h("button", { className: "icon-btn", title: "Delete item", onClick: () => removeItem(it.id), style: { marginBottom: "2px" } }, h(Icon, { name: "trash", size: 15 }))
                  : null
              );
            }),

            h(SwitchToggle, {
              label: "Pause Extra Wants Buffer (Max-Save Mode)",
              sub: "Adds " + fmtINR(calc.wantsRaw) + "/mo directly into surplus & debt payoff",
              checked: state.pauseWants,
              onChange: (v) => setState((s) => ({ ...s, pauseWants: v }))
            })
          ),

          // Add custom item form
          h(
            "form",
            { className: "add-item-box", onSubmit: addItem },
            h("input", {
              type: "text",
              className: "text-input",
              placeholder: "Add item (e.g., Gym, Fuel)",
              value: newName,
              onChange: (e) => setNewName(e.target.value)
            }),
            h("input", {
              type: "number",
              className: "text-input tabular",
              placeholder: "Amount ₹",
              min: 0,
              value: newAmt,
              onChange: (e) => setNewAmt(e.target.value)
            }),
            h(
              "select",
              { className: "text-input", value: newBucket, onChange: (e) => setNewBucket(e.target.value) },
              h("option", { value: "needs" }, "Needs"),
              h("option", { value: "wants" }, "Wants")
            ),
            h("button", { type: "submit", className: "btn btn-primary" }, h(Icon, { name: "plus", size: 14 }), "Add")
          )
        ),

        // Right: Donut + Rule Compare + Emergency Fund
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: "16px" } },

          h(
            "div",
            { className: "card" },
            h("div", { className: "card-header" },
              h("div", null,
                h("h2", { className: "card-title" }, "Allocation Breakdown"),
                h("p", { className: "card-sub" }, "Tap or hover slices to inspect exact share.")
              )
            ),
            h(DonutChart, {
              segments: donutData,
              centerLabel: "Take-Home",
              centerValue: fmtCompact(state.income)
            })
          ),

          // Classic 50-30-20 vs Save-First
          h(
            "div",
            { className: "card" },
            h("div", { className: "card-header", style: { marginBottom: "10px" } },
              h("div", null,
                h("h2", { className: "card-title" }, "Textbook 50-30-20 vs. Your Save-First"),
                h("p", { className: "card-sub" }, "Flipping Needs → Savings First → Wants")
              )
            ),
            h("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
              h("div", null,
                h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" } },
                  h("span", { style: { fontWeight: 600 } }, "Classic 50 / 30 / 20"),
                  h("span", { className: "tabular money", style: { color: "var(--text-soft)" } },
                    `${fmtCompact(state.income * 0.5)} / ${fmtCompact(state.income * 0.3)} / ${fmtCompact(state.income * 0.2)}`
                  )
                ),
                h("div", { className: "split-bar" },
                  h("div", { className: "split-seg", style: { width: "50%", background: "#6366f1", opacity: 0.65 } }),
                  h("div", { className: "split-seg", style: { width: "30%", background: "#ec4899", opacity: 0.65 } }),
                  h("div", { className: "split-seg", style: { width: "20%", background: "#10b981", opacity: 0.65 } })
                )
              ),
              h("div", null,
                h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" } },
                  h("span", { style: { fontWeight: 700 } }, `Yours: ${fmtPct(needsPct, 0)} / ${fmtPct(wantsPct, 0)} / ${fmtPct(Math.max(0, savePct), 0)}`),
                  h("span", { className: "tabular money", style: { color: "var(--emerald-dark)", fontWeight: 700 } },
                    `${fmtCompact(calc.needsTotal)} / ${fmtCompact(calc.wantsTotal)} / ${fmtCompact(Math.max(0, calc.surplus))}`
                  )
                ),
                h("div", { className: "split-bar" },
                  h("div", { className: "split-seg", style: { width: Math.min(100, needsPct) + "%", background: "#6366f1" } }),
                  h("div", { className: "split-seg", style: { width: Math.min(100, wantsPct) + "%", background: "#ec4899" } }),
                  h("div", { className: "split-seg", style: { width: Math.min(100, Math.max(0, savePct)) + "%", background: "#10b981" } })
                )
              )
            )
          ),

          // Emergency Fund Tracker
          h(
            "div",
            { className: "card" },
            h("div", { className: "card-header", style: { marginBottom: "10px" } },
              h("div", null,
                h("h2", { className: "card-title" }, "Emergency Fund Check (Do First)"),
                h("p", { className: "card-sub" }, "Keep liquid cash separate before making irreversible PL prepayments.")
              ),
              h("span", { className: "pill " + (efGap <= 0 ? "emerald" : "amber") },
                efGap <= 0 ? "Funded" : fmtPct(efPct, 0) + " built"
              )
            ),
            h("div", { className: "control-list", style: { gap: "10px" } },
              h("div", { className: "loan-grid" },
                h("div", null,
                  h("label", { className: "field-label" }, "Current Liquid Cash (₹)"),
                  h("input", {
                    type: "number",
                    className: "field-input",
                    min: 0,
                    value: state.emergency.current,
                    onChange: (e) => setState((s) => ({ ...s, emergency: { ...s.emergency, current: Math.max(0, clampNum(e.target.value, 0)) } }))
                  })
                ),
                h("div", null,
                  h("label", { className: "field-label" }, "Target Coverage"),
                  h(
                    "select",
                    {
                      className: "field-input",
                      value: state.emergency.targetMonths,
                      onChange: (e) => setState((s) => ({ ...s, emergency: { ...s.emergency, targetMonths: Number(e.target.value) } }))
                    },
                    h("option", { value: 3 }, "3 months needs"),
                    h("option", { value: 4 }, "4 months needs"),
                    h("option", { value: 6 }, "6 months needs")
                  )
                )
              ),
              h("div", { className: "progress-track" },
                h("div", { className: "progress-fill", style: { width: efPct + "%" } })
              ),
              h("div", { className: "mini-stat-grid" },
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Target"),
                  h("div", { className: "val tabular money" }, fmtCompact(efTarget))
                ),
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Gap"),
                  h("div", { className: "val tabular money" }, fmtCompact(efGap))
                ),
                h("div", { className: "mini-stat" },
                  h("div", { className: "lbl" }, "Fill Time"),
                  h("div", { className: "val tabular" }, efGap <= 0 ? "Done" : (calc.surplus > 0 ? efMonthsToFill.toFixed(1) + " mo" : "—"))
                )
              )
            )
          )
        )
      ),

      // Horizontal Expense Ranking Bar Chart
      h(
        "div",
        { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Outflow Ranking (% of Take-Home)"),
            h("p", { className: "card-sub" }, "Where every rupee goes before saving/prepaying.")
          )
        ),
        h(
          "div",
          { className: "hbar-list" },
          allLines.map((row) => {
            const share = state.income > 0 ? (row.amount / state.income) * 100 : 0;
            return h(
              "div",
              { className: "hbar-item", key: row.key },
              h("div", { className: "hbar-meta" },
                h("span", { style: { fontWeight: 600 } }, row.name + " ", h("span", { style: { fontSize: "11px", color: "var(--text-soft)" } }, "(" + row.bucket + ")")),
                h("span", { className: "tabular money", style: { fontWeight: 700 } }, fmtINR(row.amount) + " ", h("span", { style: { fontSize: "11px", color: "var(--text-soft)", fontWeight: 500 } }, fmtPct(share)))
              ),
              h("div", { className: "hbar-track" },
                h("div", { className: "hbar-fill", style: { width: Math.min(100, share * 2.2) + "%", background: row.color } })
              )
            );
          })
        )
      )
    );
  }

  // ---------------- Tab 2: Prepay vs. Invest Simulator ----------------

  function SimulatorTab(props) {
    const { state, setState, calc } = props;
    const sim = state.sim;
    const monthly = sim.monthlyOverride != null ? sim.monthlyOverride : Math.max(0, calc.surplus);
    const highLoan = [...state.loans].sort((a, b) => b.rate - a.rate)[0];
    const lowLoan = [...state.loans].sort((a, b) => b.rate - a.rate)[1];

    const seriesData = useMemo(() => {
      const monthsTotal = sim.horizonYears * 12;
      const step = sim.horizonYears <= 3 ? 1 : sim.horizonYears <= 6 ? 2 : 3;
      const out = [];
      for (let m = 0; m <= monthsTotal; m += step) {
        out.push({
          m,
          label: m === 0 ? "Now" : m % 12 === 0 ? "Y" + (m / 12) : "M" + m,
          tooltipTitle: m === 0 ? "Start" : `Month ${m} (${(m / 12).toFixed(1)} yrs)`,
          high: calcAnnuityFV(monthly, highLoan.rate, m),
          low: calcAnnuityFV(monthly, lowLoan.rate, m),
          inv: calcAnnuityFV(monthly, sim.invReturn, m),
          fd: calcAnnuityFV(monthly, sim.fdReturn, m)
        });
      }
      if (out[out.length - 1].m !== monthsTotal) {
        out.push({
          m: monthsTotal,
          label: "Y" + sim.horizonYears,
          tooltipTitle: `Month ${monthsTotal} (${sim.horizonYears} yrs)`,
          high: calcAnnuityFV(monthly, highLoan.rate, monthsTotal),
          low: calcAnnuityFV(monthly, lowLoan.rate, monthsTotal),
          inv: calcAnnuityFV(monthly, sim.invReturn, monthsTotal),
          fd: calcAnnuityFV(monthly, sim.fdReturn, monthsTotal)
        });
      }
      return out;
    }, [monthly, highLoan.rate, lowLoan.rate, sim.invReturn, sim.fdReturn, sim.horizonYears]);

    const finalPt = seriesData[seriesData.length - 1];
    const advantage = finalPt.high - finalPt.inv;
    const preTaxNeeded = (highLoan.rate / (1 - 0.125 * 1.04)); // rough upper-end LTCG gross-up

    // Penalty + GST Break-Even Math
    const penLoan = state.loans.find((l) => l.id === sim.penaltyLoanId) || highLoan;
    const effPenRate = (sim.penaltyRate / 100) * (sim.penaltyGst ? 1.18 : 1);
    const feeRs = sim.penaltyAmt * effPenRate;
    const spreadPct = penLoan.rate - sim.fdReturn;
    const monthlySavingsVsFd = sim.penaltyAmt * (spreadPct / 100 / 12);
    const breakEvenMonths = monthlySavingsVsFd > 0 ? feeRs / monthlySavingsVsFd : Infinity;
    const netGainOverWindow = monthlySavingsVsFd * sim.penaltyMonths - feeRs;
    const worthIt = spreadPct > 0 && sim.penaltyMonths > breakEvenMonths;

    return h(
      Fragment,
      null,
      h(
        "div",
        { className: "notice-banner" },
        h(Icon, { name: "info", size: 17, style: { color: "var(--indigo)" } }),
        h("div", null,
          h("strong", null, "Effective Rate Check: "),
          `Personal loans generally carry no tax deduction in India, so ${fmtPct(highLoan.rate)} and ${fmtPct(lowLoan.rate)} are true after-tax returns. Matching ${fmtPct(highLoan.rate)} risk-free usually requires ~${fmtPct(preTaxNeeded)} pre-tax equity returns (assuming 12.5% LTCG + 4% cess on gains over ₹1.25L/yr).`
        )
      ),

      h(
        "div",
        { className: "kpi-grid" },
        h(KpiCard, {
          label: `Prepay ${fmtPct(highLoan.rate, 0)} PL`,
          value: fmtINR(finalPt.high),
          meta: `Over ${sim.horizonYears} yr (${fmtCompact(monthly)}/mo)`,
          accent: "emerald",
          money: true
        }),
        h(KpiCard, {
          label: `Prepay ${fmtPct(lowLoan.rate, 0)} PL`,
          value: fmtINR(finalPt.low),
          meta: fmtINR(finalPt.high - finalPt.low) + " behind 14% PL",
          money: true
        }),
        h(KpiCard, {
          label: `Invest (${fmtPct(sim.invReturn)} post-tax)`,
          value: fmtINR(finalPt.inv),
          meta: `vs. ${fmtINR(finalPt.fd)} in FD`,
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: advantage >= 0 ? "Prepay Advantage" : "Invest Advantage",
          value: fmtINR(Math.abs(advantage)),
          meta: advantage >= 0 ? `Prepaying ${fmtPct(highLoan.rate, 0)} wins` : "Investing pulls ahead",
          accent: advantage >= 0 ? "emerald" : "indigo",
          money: true
        })
      ),

      h(
        "div",
        { className: "two-col chart-first" },

        // Sliders
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Simulator Assumptions"),
              h("p", { className: "card-sub" }, "Adjust surplus, returns & horizon.")
            ),
            sim.monthlyOverride != null
              ? h("button", { className: "btn btn-sm", onClick: () => setState((s) => ({ ...s, sim: { ...s.sim, monthlyOverride: null } })) }, "Sync Budget")
              : null
          ),
          h("div", { className: "control-list" },
            h(SliderRow, {
              label: "Monthly Surplus Deployed",
              value: monthly,
              min: 10000,
              max: 120000,
              step: 1000,
              prefix: "₹",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, monthlyOverride: v } }))
            }),
            state.loans.slice().reverse().map((loan) =>
              h(SliderRow, {
                key: loan.id,
                label: loan.name + " Rate",
                color: loan.id === highLoan.id ? "#10b981" : "#6366f1",
                value: loan.rate,
                min: 6,
                max: 24,
                step: 0.25,
                suffix: "%",
                inputClass: "sm",
                onChange: (v) => setState((s) => ({ ...s, loans: s.loans.map((l) => l.id === loan.id ? { ...l, rate: v } : l) }))
              })
            ),
            h(SliderRow, {
              label: "Equity Post-Tax Return",
              color: "#f59e0b",
              value: sim.invReturn,
              min: 4,
              max: 18,
              step: 0.25,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, invReturn: v } }))
            }),
            h(SliderRow, {
              label: "Bank FD Post-Tax Return",
              color: "#94a3b8",
              value: sim.fdReturn,
              min: 3,
              max: 8,
              step: 0.1,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, fdReturn: v } }))
            }),
            h(SliderRow, {
              label: "Comparison Horizon",
              value: sim.horizonYears,
              min: 1,
              max: 10,
              step: 1,
              suffix: "yr",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, horizonYears: Math.max(1, Math.round(v)) } }))
            })
          )
        ),

        // Chart
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Compounding Value: Prepay vs. Invest"),
              h("p", { className: "card-sub" }, "Hover or drag across the chart to inspect exact values.")
            )
          ),
          h(LineAreaChart, {
            data: seriesData,
            height: 295,
            series: [
              { key: "high", label: `Prepay ${highLoan.name} (${fmtPct(highLoan.rate, 1)})`, shortLabel: fmtPct(highLoan.rate, 1) + " PL", color: "#10b981", fill: true },
              { key: "low", label: `Prepay ${lowLoan.name} (${fmtPct(lowLoan.rate, 1)})`, shortLabel: fmtPct(lowLoan.rate, 1) + " PL", color: "#6366f1" },
              { key: "inv", label: `Equity SIP (${fmtPct(sim.invReturn)} post-tax)`, shortLabel: "Equity SIP", color: "#f59e0b" },
              { key: "fd", label: `FD Benchmark (${fmtPct(sim.fdReturn)} post-tax)`, shortLabel: "Bank FD", color: "#94a3b8", dashed: true }
            ]
          }),
          h("div", { style: { fontSize: "11px", color: "var(--text-soft)", marginTop: "10px" } },
            "Assumes each loan stays open through the horizon with zero prepayment fee. Loan interest avoided is fixed; equity returns fluctuate."
          )
        )
      ),

      // Penalty + GST Break-Even Calculator
      h(
        "div",
        { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Prepayment Penalty + GST Break-Even Calculator"),
            h("p", { className: "card-sub" }, "Check whether paying a fixed-rate PL part-prepayment or foreclosure fee still saves money.")
          ),
          h("span", { className: "pill " + (worthIt ? "emerald" : "amber") },
            worthIt ? "Worth Prepaying" : "Hold — Fee Exceeds Spread"
          )
        ),
        h("div", { className: "two-col even" },
          h("div", { className: "control-list" },
            h("div", { className: "segmented" },
              state.loans.map((l) =>
                h("button", {
                  key: l.id,
                  className: "seg-btn" + (penLoan.id === l.id ? " active" : ""),
                  onClick: () => setState((s) => ({ ...s, sim: { ...s.sim, penaltyLoanId: l.id } }))
                }, `${l.name} (${fmtPct(l.rate, 1)})`)
              )
            ),
            h(SliderRow, {
              label: "Lump-Sum Prepayment Amount",
              value: sim.penaltyAmt,
              min: 25000,
              max: 500000,
              step: 5000,
              prefix: "₹",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyAmt: v } }))
            }),
            h(SliderRow, {
              label: "Prepayment Penalty Rate",
              value: sim.penaltyRate,
              min: 0,
              max: 6,
              step: 0.25,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyRate: v } }))
            }),
            h(SliderRow, {
              label: "Remaining Loan Tenure",
              value: sim.penaltyMonths,
              min: 1,
              max: 48,
              step: 1,
              suffix: "mo",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyMonths: Math.max(1, Math.round(v)) } }))
            }),
            h(SwitchToggle, {
              label: "Include 18% GST on Penalty",
              sub: `Effective fee: ${fmtPct(effPenRate * 100, 2)}`,
              checked: sim.penaltyGst,
              onChange: (v) => setState((s) => ({ ...s, sim: { ...s.sim, penaltyGst: v } }))
            })
          ),

          h("div", { style: { display: "flex", flexDirection: "column", gap: "12px", justifyContent: "center" } },
            h("div", { className: "kpi-grid", style: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } },
              h(KpiCard, { label: "Upfront Fee Paid", value: fmtINR(feeRs), meta: `${fmtPct(effPenRate * 100, 2)} effective`, accent: "rose", money: true }),
              h(KpiCard, {
                label: "Break-Even Time",
                value: Number.isFinite(breakEvenMonths) ? breakEvenMonths.toFixed(1) + " mo" : "Never",
                meta: `Spread vs FD: ${fmtPct(spreadPct)}`,
                accent: worthIt ? "emerald" : "rose"
              }),
              h(KpiCard, {
                label: "Monthly Edge vs FD",
                value: fmtINR(monthlySavingsVsFd) + "/mo",
                meta: "Interest avoided minus FD yield",
                money: true
              }),
              h(KpiCard, {
                label: `Net Gain (${sim.penaltyMonths} mo)`,
                value: fmtINR(netGainOverWindow),
                meta: worthIt ? "Rough linear edge net of fee" : "Wait / let EMI finish naturally",
                accent: netGainOverWindow >= 0 ? "emerald" : "rose",
                money: true
              })
            ),
            h("div", { className: "notice-banner " + (worthIt ? "emerald" : "amber") },
              h(Icon, { name: worthIt ? "check" : "alert", size: 16 }),
              h("div", null,
                worthIt
                  ? `Paying ${fmtINR(feeRs)} now recovers itself in roughly ${breakEvenMonths.toFixed(1)} months compared to holding the cash in a ${fmtPct(sim.fdReturn)} post-tax FD. Always select "Reduce Tenure" on part-prepayments.`
                  : `With only ${sim.penaltyMonths} months left, a ${fmtPct(effPenRate * 100, 2)} fee (${fmtINR(feeRs)}) outweighs the remaining interest spread. Confirm exact rupee interest on your lender's foreclosure quote first.`
              )
            )
          )
        )
      )
    );
  }

  // ---------------- Tab 3: Dual-PL Payoff Roadmap ----------------

  function PayoffTab(props) {
    const { state, setState, calc, toast } = props;
    const debt = state.debt;
    const extraCash = Math.max(0, calc.surplus);
    const sipPct = debt.strategy === "balanced" ? debt.sipSplitPct : 0;

    const baselineSim = useMemo(
      () => simulatePayoff(state.loans, 0, { rollover: false, penaltyPct: 0 }),
      [state.loans]
    );

    const activeSim = useMemo(
      () => simulatePayoff(state.loans, extraCash, {
        rollover: true,
        sipSplitPct: sipPct,
        penaltyPct: debt.penaltyPct,
        penaltyGst: debt.penaltyGst
      }),
      [state.loans, extraCash, sipPct, debt.penaltyPct, debt.penaltyGst]
    );

    const avalancheRefSim = useMemo(
      () => simulatePayoff(state.loans, extraCash, {
        rollover: true,
        sipSplitPct: 0,
        penaltyPct: debt.penaltyPct,
        penaltyGst: debt.penaltyGst
      }),
      [state.loans, extraCash, debt.penaltyPct, debt.penaltyGst]
    );

    const highLoan = [...state.loans].sort((a, b) => b.rate - a.rate)[0];
    const lowLoan = [...state.loans].sort((a, b) => b.rate - a.rate)[1];
    const netSavedVsBase = baselineSim.totalInterest - activeSim.totalInterest - activeSim.totalPenalty;

    const chartData = useMemo(() => {
      const maxLen = Math.max(baselineSim.rows.length, activeSim.rows.length, avalancheRefSim.rows.length);
      const out = [];
      for (let i = 0; i < maxLen; i++) {
        const b = baselineSim.rows[i];
        const a = activeSim.rows[i];
        const av = avalancheRefSim.rows[i];
        out.push({
          m: i,
          label: i === 0 ? "Start" : "M" + i,
          tooltipTitle: i === 0 ? "Start" : `Month ${i} (${fmtMonthYear(debt.startYear, debt.startMonth, i)})`,
          baseBal: b ? b.totalBalance : 0,
          activeBal: a ? a.totalBalance : 0,
          avalBal: av ? av.totalBalance : 0,
          pl1Bal: a ? (a.byId[state.loans[0].id] || 0) : 0,
          pl2Bal: a ? (a.byId[state.loans[1].id] || 0) : 0
        });
      }
      return out;
    }, [baselineSim, activeSim, avalancheRefSim, debt.startYear, debt.startMonth, state.loans]);

    function updateLoan(id, field, value) {
      setState((s) => ({
        ...s,
        loans: s.loans.map((l) => (l.id === id ? { ...l, [field]: value } : l))
      }));
    }

    function exportCsv() {
      const l0 = state.loans[0];
      const l1 = state.loans[1];
      const headers = [
        "Month", "Date",
        l0.name + " EMI", l0.name + " Extra", l0.name + " Balance",
        l1.name + " EMI", l1.name + " Extra", l1.name + " Balance",
        "Interest Paid", "Penalty + GST", "Total Balance", "Monthly SIP", "Cumulative Interest"
      ];
      const lines = [headers.map(csvEscape).join(",")];
      activeSim.rows.forEach((r) => {
        lines.push([
          r.month,
          r.month === 0 ? "Start" : fmtMonthYear(debt.startYear, debt.startMonth, r.month),
          Math.round(r.paidById[l0.id] || 0),
          Math.round(r.extraById[l0.id] || 0),
          Math.round(r.byId[l0.id] || 0),
          Math.round(r.paidById[l1.id] || 0),
          Math.round(r.extraById[l1.id] || 0),
          Math.round(r.byId[l1.id] || 0),
          Math.round(r.interest || 0),
          Math.round(r.penalty || 0),
          Math.round(r.totalBalance || 0),
          Math.round(r.sipContrib || 0),
          Math.round(r.cumInterest || 0)
        ].map(csvEscape).join(","));
      });
      downloadFile("savefirst-payoff-schedule.csv", lines.join("\n"), "text/csv;charset=utf-8");
      toast("Exported payoff CSV");
    }

    return h(
      Fragment,
      null,
      h(
        "div",
        { className: "notice-banner amber" },
        h(Icon, { name: "alert", size: 17, style: { color: "var(--amber)" } }),
        h("div", null,
          h("strong", null, "Update Sample Balances: "),
          "Default principals (₹9,26,800 @ 12% ≈ 36 mo & ₹2,84,700 @ 14% ≈ 24 mo) are derived from your exact EMIs. Replace them below with exact remaining balances from your lender app for exact closure dates."
        )
      ),

      activeSim.negAmortAny || baselineSim.negAmortAny
        ? h("div", { className: "notice-banner amber" },
            h(Icon, { name: "alert", size: 17 }),
            h("div", null, "Warning: One loan's EMI does not cover its first month's interest. Verify balance, rate, and EMI.")
          )
        : null,

      // KPIs
      h(
        "div",
        { className: "kpi-grid" },
        h(KpiCard, {
          label: `${highLoan.name} Closed`,
          value: activeSim.closedMap[highLoan.id] === 0 ? "Paid" : activeSim.closedMap[highLoan.id] ? fmtMonthYear(debt.startYear, debt.startMonth, activeSim.closedMap[highLoan.id]) : "—",
          meta: activeSim.closedMap[highLoan.id] === 0 ? "₹0 balance" : activeSim.closedMap[highLoan.id] ? `Month ${activeSim.closedMap[highLoan.id]} (vs. M${baselineSim.closedMap[highLoan.id] || "?"} base)` : "Pending",
          accent: "emerald"
        }),
        h(KpiCard, {
          label: "Debt-Free Date",
          value: activeSim.hitCap ? "20+ yrs" : fmtMonthYear(debt.startYear, debt.startMonth, activeSim.months),
          meta: `${activeSim.months} mo (saves ${Math.max(0, baselineSim.months - activeSim.months)} mo)`,
          accent: "indigo"
        }),
        h(KpiCard, {
          label: "Net Interest Saved",
          value: fmtINR(netSavedVsBase),
          meta: activeSim.totalPenalty > 0 ? `After ${fmtCompact(activeSim.totalPenalty)} fee+GST` : "vs. EMIs-only baseline",
          accent: netSavedVsBase >= 0 ? "emerald" : "rose",
          money: true
        }),
        h(KpiCard, {
          label: "Post-Debt Surplus",
          value: fmtINR(calc.surplus + calc.emisTotal) + "/mo",
          meta: `Frees ${fmtINR(calc.emisTotal)}/mo in EMIs`,
          money: true
        })
      ),

      // Loan Cards + Strategy Controls
      h(
        "div",
        { className: "two-col" },
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Your Two Personal Loans"),
              h("p", { className: "card-sub" }, "EMIs stay synced with Budget Planner. Higher rate is attacked first.")
            )
          ),
          h("div", { style: { display: "flex", flexDirection: "column", gap: "12px" } },
            state.loans.map((loan) =>
              h("div", { className: "loan-box", key: loan.id },
                h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } },
                  h("div", { style: { display: "flex", alignItems: "center", gap: "8px" } },
                    h("span", { className: "dot", style: { background: loan.color } }),
                    h("input", {
                      type: "text",
                      className: "text-input",
                      style: { fontWeight: 700, padding: "4px 8px", width: "145px" },
                      value: loan.name,
                      onChange: (e) => updateLoan(loan.id, "name", e.target.value)
                    })
                  ),
                  h("span", { className: "pill " + (loan.id === highLoan.id ? "rose" : "indigo") },
                    loan.id === highLoan.id ? "Priority #1" : "Priority #2"
                  )
                ),
                h("div", { className: "loan-grid" },
                  h("div", null,
                    h("label", { className: "field-label" }, "Remaining Principal (₹)"),
                    h("input", {
                      type: "number",
                      className: "field-input",
                      min: 0,
                      value: loan.balance,
                      onChange: (e) => updateLoan(loan.id, "balance", Math.max(0, clampNum(e.target.value, 0)))
                    })
                  ),
                  h("div", null,
                    h("label", { className: "field-label" }, "Interest Rate (% p.a.)"),
                    h("input", {
                      type: "number",
                      className: "field-input",
                      min: 0,
                      step: 0.1,
                      value: loan.rate,
                      onChange: (e) => updateLoan(loan.id, "rate", Math.max(0, clampNum(e.target.value, 0)))
                    })
                  ),
                  h("div", null,
                    h("label", { className: "field-label" }, "Monthly EMI (₹)"),
                    h("input", {
                      type: "number",
                      className: "field-input",
                      min: 0,
                      value: loan.emi,
                      onChange: (e) => updateLoan(loan.id, "emi", Math.max(0, clampNum(e.target.value, 0)))
                    })
                  ),
                  h("div", null,
                    h("label", { className: "field-label" }, "Baseline Est. Interest"),
                    h("div", { className: "field-input", style: { background: "var(--surface-2)", color: "var(--text-soft)" } },
                      loan.balance > 0 ? "M" + (baselineSim.closedMap[loan.id] || "—") + " close" : "Paid"
                    )
                  )
                )
              )
            )
          )
        ),

        // Strategy Card
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Payoff Strategy & Penalty"),
              h("p", { className: "card-sub" }, `Deploying ${fmtINR(extraCash)}/mo surplus from Budget Planner.`)
            )
          ),
          h("div", { className: "control-list" },
            h("div", { className: "segmented" },
              h("button", {
                className: "seg-btn" + (debt.strategy === "avalanche" ? " active" : ""),
                onClick: () => setState((s) => ({ ...s, debt: { ...s.debt, strategy: "avalanche" } }))
              }, "100% Avalanche (14%→12%)"),
              h("button", {
                className: "seg-btn" + (debt.strategy === "balanced" ? " active" : ""),
                onClick: () => setState((s) => ({ ...s, debt: { ...s.debt, strategy: "balanced" } }))
              }, "Balanced (Keep SIP)")
            ),

            debt.strategy === "balanced"
              ? h(SliderRow, {
                  label: "Keep Investing in SIP During Payoff",
                  color: "#f59e0b",
                  value: debt.sipSplitPct,
                  min: 5,
                  max: 50,
                  step: 5,
                  suffix: "%",
                  inputClass: "sm",
                  hint: `${fmtINR(extraCash * debt.sipSplitPct / 100)}/mo SIP + ${fmtINR(extraCash * (1 - debt.sipSplitPct / 100))}/mo extra debt attack`,
                  onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, sipSplitPct: v } }))
                })
              : null,

            h(SwitchToggle, {
              label: "Redirect Extra ₹" + inrFull.format(calc.wantsRaw) + " Wants Buffer",
              sub: "Pauses discretionary buffer until loans hit ₹0",
              checked: state.pauseWants,
              onChange: (v) => setState((s) => ({ ...s, pauseWants: v }))
            }),

            h(SliderRow, {
              label: "Prepayment Penalty on Extra Paid",
              value: debt.penaltyPct,
              min: 0,
              max: 5,
              step: 0.25,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, penaltyPct: v } }))
            }),

            h(SwitchToggle, {
              label: "Add 18% GST to Penalty",
              sub: `Total penalties modeled: ${fmtINR(activeSim.totalPenalty)}`,
              checked: debt.penaltyGst,
              onChange: (v) => setState((s) => ({ ...s, debt: { ...s.debt, penaltyGst: v } }))
            }),

            h("div", { className: "loan-grid" },
              h("div", null,
                h("label", { className: "field-label" }, "Start Month"),
                h("select", {
                  className: "field-input",
                  value: debt.startMonth,
                  onChange: (e) => setState((s) => ({ ...s, debt: { ...s.debt, startMonth: Number(e.target.value) } }))
                }, MONTH_NAMES.map((m, i) => h("option", { key: m, value: i }, m)))
              ),
              h("div", null,
                h("label", { className: "field-label" }, "Start Year"),
                h("input", {
                  type: "number",
                  className: "field-input",
                  min: 2025,
                  max: 2035,
                  value: debt.startYear,
                  onChange: (e) => setState((s) => ({ ...s, debt: { ...s.debt, startYear: clampNum(e.target.value, 2027) } }))
                })
              )
            )
          )
        )
      ),

      // Charts
      h(
        "div",
        { className: "two-col even" },
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Total Remaining Balance"),
              h("p", { className: "card-sub" }, "Your plan vs. EMIs-only baseline.")
            )
          ),
          h(LineAreaChart, {
            data: chartData,
            height: 255,
            series: [
              { key: "activeBal", label: debt.strategy === "balanced" ? `Balanced (${100 - sipPct}/${sipPct})` : "100% Avalanche", shortLabel: "Active Plan", color: "#10b981", fill: true },
              ...(debt.strategy === "balanced" ? [{ key: "avalBal", label: "100% Avalanche", shortLabel: "Avalanche", color: "#6366f1" }] : []),
              { key: "baseBal", label: "EMIs Only (No Prepay)", shortLabel: "Baseline", color: "#94a3b8", dashed: true }
            ]
          })
        ),
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Per-Loan Paydown Curve"),
              h("p", { className: "card-sub" }, "Freed EMI rolls automatically into the next loan.")
            )
          ),
          h(LineAreaChart, {
            data: chartData.slice(0, Math.min(chartData.length, activeSim.rows.length + 2)),
            height: 255,
            series: [
              { key: "pl2Bal", label: state.loans[1].name, shortLabel: state.loans[1].name, color: state.loans[1].color, fill: true },
              { key: "pl1Bal", label: state.loans[0].name, shortLabel: state.loans[0].name, color: state.loans[0].color }
            ]
          })
        )
      ),

      // Amortization Table + CSV Export
      h(
        "div",
        { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Month-by-Month Payoff Schedule"),
            h("p", { className: "card-sub" }, "Highlighted rows mark loan closure milestones.")
          ),
          h("button", { className: "btn btn-primary btn-sm", onClick: exportCsv },
            h(Icon, { name: "download", size: 14 }), "Export CSV"
          )
        ),
        h(
          "div",
          { className: "table-scroll" },
          h(
            "table",
            { className: "data-table" },
            h("thead", null,
              h("tr", null,
                h("th", null, "Month"),
                h("th", null, state.loans[1].name + " EMI+Extra"),
                h("th", null, state.loans[1].name + " Bal"),
                h("th", null, state.loans[0].name + " EMI+Extra"),
                h("th", null, state.loans[0].name + " Bal"),
                h("th", null, "Interest"),
                h("th", null, "Fee+GST"),
                h("th", null, "Total Bal"),
                debt.strategy === "balanced" ? h("th", null, "SIP") : null
              )
            ),
            h("tbody", null,
              activeSim.rows.map((r) => {
                const l0 = state.loans[0];
                const l1 = state.loans[1];
                const isMilestone = r.closedIds && r.closedIds.length > 0;
                return h("tr", { key: r.month, className: isMilestone ? "milestone-row" : undefined },
                  h("td", null, r.month === 0 ? "Start" : `M${r.month} · ${fmtMonthYear(debt.startYear, debt.startMonth, r.month)}`),
                  h("td", { className: "money" }, r.month === 0 ? "—" : fmtINR((r.paidById[l1.id] || 0) + (r.extraById[l1.id] || 0))),
                  h("td", { className: "money" }, fmtINR(r.byId[l1.id] || 0)),
                  h("td", { className: "money" }, r.month === 0 ? "—" : fmtINR((r.paidById[l0.id] || 0) + (r.extraById[l0.id] || 0))),
                  h("td", { className: "money" }, fmtINR(r.byId[l0.id] || 0)),
                  h("td", { className: "money" }, r.month === 0 ? "—" : fmtINR(r.interest)),
                  h("td", { className: "money" }, r.penalty > 0 ? fmtINR(r.penalty) : "—"),
                  h("td", { className: "money", style: { fontWeight: 700 } }, fmtINR(r.totalBalance)),
                  debt.strategy === "balanced" ? h("td", { className: "money" }, r.month === 0 ? "—" : fmtINR(r.sipContrib)) : null
                );
              })
            )
          )
        )
      )
    );
  }

  // ---------------- Tab 4: Long-Term Wealth Projection ----------------

  function WealthTab(props) {
    const { state, setState, calc } = props;
    const w = state.wealth;
    const debt = state.debt;
    const extraCash = Math.max(0, calc.surplus);
    const sipPct = debt.strategy === "balanced" ? debt.sipSplitPct : 0;

    // Reference payoff timeline for auto-rollover of freed EMIs
    const payoffSim = useMemo(
      () => simulatePayoff(state.loans, extraCash, {
        rollover: true,
        sipSplitPct: sipPct,
        penaltyPct: debt.penaltyPct,
        penaltyGst: debt.penaltyGst
      }),
      [state.loans, extraCash, sipPct, debt.penaltyPct, debt.penaltyGst]
    );

    const projection = useMemo(() => {
      const years = w.horizonYears;
      const r = w.preTaxReturn / 100 / 12;
      const stepFactor = 1 + w.stepUpPct / 100;

      let rollVal = w.startingCorpus;
      let rollPrin = w.startingCorpus;
      let flatVal = w.startingCorpus;
      let flatPrin = w.startingCorpus;
      let rule20Val = w.startingCorpus;
      const rule20Base = state.income * 0.2;

      const yearly = [{
        year: 0,
        label: "Now",
        tooltipTitle: "Start",
        rollover: w.startingCorpus,
        flat: w.startingCorpus,
        rule20: w.startingCorpus,
        invested: w.startingCorpus,
        gain: 0
      }];

      for (let y = 1; y <= years; y++) {
        const mult = Math.pow(stepFactor, y - 1);
        for (let mInY = 1; mInY <= 12; mInY++) {
          const m = (y - 1) * 12 + mInY;

          // Rollover path: during payoff invest SIP portion (or 0 in 100% avalanche); once debt-free invest full surplus + freed EMIs!
          let rollMonthly = 0;
          if (!w.rolloverLoans) {
            rollMonthly = extraCash * mult;
          } else if (m <= payoffSim.months) {
            rollMonthly = (debt.strategy === "balanced" ? extraCash * (sipPct / 100) : 0) * mult;
          } else {
            rollMonthly = (extraCash + calc.emisTotal) * mult;
          }

          rollVal = rollVal * (1 + r) + rollMonthly;
          rollPrin += rollMonthly;

          const flatMonthly = extraCash * mult;
          flatVal = flatVal * (1 + r) + flatMonthly;
          flatPrin += flatMonthly;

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
    }, [w, state.income, extraCash, calc.emisTotal, payoffSim.months, debt.strategy, sipPct, debt.startYear]);

    const final = projection[projection.length - 1];
    const taxEst = w.showPostTax ? Math.max(0, final.gain - 125000) * 0.125 * 1.04 : 0;
    const postTaxFinal = final.rollover - taxEst;

    const milestoneYears = projection.filter((p) => p.year > 0 && (p.year === 1 || p.year === 3 || p.year === 5 || p.year === 7 || p.year === 10 || p.year === 15 || p.year === 20 || p.year === w.horizonYears));

    return h(
      Fragment,
      null,
      h(
        "div",
        { className: "kpi-grid" },
        h(KpiCard, {
          label: `Projected Corpus (Y${w.horizonYears})`,
          value: fmtCompact(w.showPostTax ? postTaxFinal : final.rollover),
          meta: w.showPostTax ? `Pre-tax ${fmtCompact(final.rollover)}` : fmtINR(final.rollover),
          accent: "emerald",
          money: true
        }),
        h(KpiCard, {
          label: "Total Invested",
          value: fmtCompact(final.invested),
          meta: fmtINR(final.invested),
          money: true
        }),
        h(KpiCard, {
          label: "Compounding Gain",
          value: fmtCompact(final.gain),
          meta: final.invested > 0 ? (final.rollover / final.invested).toFixed(2) + "x multiple" : "—",
          accent: "indigo",
          money: true
        }),
        h(KpiCard, {
          label: "vs. 20% Textbook Rule",
          value: "+" + fmtCompact(Math.max(0, final.rollover - final.rule20)),
          meta: `20% path: ${fmtCompact(final.rule20)}`,
          accent: "emerald",
          money: true
        })
      ),

      h(
        "div",
        { className: "two-col chart-first" },
        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Compounding Controls"),
              h("p", { className: "card-sub" }, w.rolloverLoans ? `Auto-rolls ${fmtINR(calc.emisTotal)}/mo after Month ${payoffSim.months}.` : "Investing flat current surplus.")
            )
          ),
          h("div", { className: "control-list" },
            h(SliderRow, {
              label: "Investment Horizon",
              value: w.horizonYears,
              min: 3,
              max: 25,
              step: 1,
              suffix: "yr",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, horizonYears: Math.max(3, Math.round(v)) } }))
            }),
            h(SliderRow, {
              label: "Expected Pre-Tax Return",
              color: "#10b981",
              value: w.preTaxReturn,
              min: 4,
              max: 18,
              step: 0.25,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, preTaxReturn: v } }))
            }),
            h(SliderRow, {
              label: "Annual SIP Step-Up",
              color: "#6366f1",
              value: w.stepUpPct,
              min: 0,
              max: 20,
              step: 1,
              suffix: "%",
              inputClass: "sm",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, stepUpPct: v } }))
            }),
            h(SliderRow, {
              label: "Starting Corpus",
              value: w.startingCorpus,
              min: 0,
              max: 2500000,
              step: 25000,
              prefix: "₹",
              inputClass: "lg",
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, startingCorpus: v } }))
            }),
            h(SwitchToggle, {
              label: "Roll Freed EMIs Into SIP After Payoff",
              sub: `Jumps to ${fmtINR(extraCash + calc.emisTotal)}/mo after Month ${payoffSim.months}`,
              checked: w.rolloverLoans,
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, rolloverLoans: v } }))
            }),
            h(SwitchToggle, {
              label: "Show Post-Tax LTCG Estimate",
              sub: "Simplified 12.5% + 4% cess above ₹1.25L",
              checked: w.showPostTax,
              onChange: (v) => setState((s) => ({ ...s, wealth: { ...s.wealth, showPostTax: v } }))
            })
          )
        ),

        h(
          "div",
          { className: "card" },
          h("div", { className: "card-header" },
            h("div", null,
              h("h2", { className: "card-title" }, "Save-First + Debt Rollover vs. Benchmarks"),
              h("p", { className: "card-sub" }, "Shows compounding impact once both PLs hit zero.")
            )
          ),
          h(LineAreaChart, {
            data: projection,
            height: 295,
            series: [
              { key: "rollover", label: w.rolloverLoans ? "Debt-First + EMI Rollover" : "Current Surplus Path", shortLabel: "Rollover Path", color: "#10b981", fill: true },
              { key: "flat", label: `Flat ${fmtCompact(extraCash)}/mo (no rollover)`, shortLabel: "Flat Surplus", color: "#6366f1" },
              { key: "rule20", label: `20% Rule (${fmtCompact(state.income * 0.2)}/mo)`, shortLabel: "20% Rule", color: "#94a3b8", dashed: true }
            ]
          })
        )
      ),

      // Stacked bar: Contributions vs Gains
      h(
        "div",
        { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Principal Invested vs. Compounding Gains"),
            h("p", { className: "card-sub" }, "Cumulative wealth split across each year.")
          )
        ),
        h(StackedBarChart, {
          data: projection.slice(1),
          height: 245,
          series: [
            { key: "invested", label: "Principal Invested", color: "#6366f1" },
            { key: "gain", label: "Compounding Gains", color: "#10b981" }
          ]
        })
      ),

      // Milestone table
      h(
        "div",
        { className: "card" },
        h("div", { className: "card-header" },
          h("div", null,
            h("h2", { className: "card-title" }, "Wealth Milestones"),
            h("p", { className: "card-sub" }, "Simplified pre-tax estimates; market returns vary year to year.")
          )
        ),
        h("div", { className: "table-scroll" },
          h("table", { className: "data-table" },
            h("thead", null,
              h("tr", null,
                h("th", null, "Year"),
                h("th", null, "Total Invested"),
                h("th", null, "Compounding Gain"),
                h("th", null, "Rollover Corpus"),
                h("th", null, "20% Rule Corpus"),
                h("th", null, "Multiple")
              )
            ),
            h("tbody", null,
              milestoneYears.map((p) =>
                h("tr", { key: p.year, className: p.year === w.horizonYears ? "milestone-row" : undefined },
                  h("td", null, `Year ${p.year}`),
                  h("td", { className: "money" }, fmtINR(p.invested)),
                  h("td", { className: "money" }, fmtINR(p.gain)),
                  h("td", { className: "money", style: { fontWeight: 700 } }, fmtINR(p.rollover)),
                  h("td", { className: "money" }, fmtINR(p.rule20)),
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
            className: "btn btn-primary",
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

  // ---------------- Root App Component ----------------

  function App() {
    const [state, setState] = useState(loadState);
    const [toastMsg, setToastMsg] = useState("");
    const [showDataModal, setShowDataModal] = useState(false);
    const [showInstallModal, setShowInstallModal] = useState(false);
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const fileInputRef = useRef(null);
    const toastTimer = useRef(null);

    function toast(msg) {
      setToastMsg(msg);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToastMsg(""), 2400);
    }

    // Persist state
    useEffect(() => {
      saveState(state);
    }, [state]);

    // Resolve & apply theme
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

    // PWA install prompt listener
    useEffect(() => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
      setIsStandalone(standalone);
      function onBeforeInstall(e) {
        e.preventDefault();
        setInstallPrompt(e);
      }
      function onInstalled() {
        setInstallPrompt(null);
        setIsStandalone(true);
        toast("App installed!");
      }
      window.addEventListener("beforeinstallprompt", onBeforeInstall);
      window.addEventListener("appinstalled", onInstalled);
      return () => {
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
        window.removeEventListener("appinstalled", onInstalled);
      };
    }, []);

    // Derived budget calculations
    const calc = useMemo(() => {
      const emisTotal = state.loans.reduce((s, l) => s + Math.max(0, clampNum(l.emi, 0)), 0);
      const itemsNeeds = state.items.filter((i) => i.bucket === "needs").reduce((s, i) => s + Math.max(0, clampNum(i.amount, 0)), 0);
      const wantsRaw = state.items.filter((i) => i.bucket === "wants").reduce((s, i) => s + Math.max(0, clampNum(i.amount, 0)), 0);
      const wantsTotal = state.pauseWants ? 0 : wantsRaw;
      const needsTotal = emisTotal + itemsNeeds;
      const totalOutflow = needsTotal + wantsTotal;
      const surplus = state.income - totalOutflow;
      return { emisTotal, itemsNeeds, wantsRaw, wantsTotal, needsTotal, totalOutflow, surplus };
    }, [state.income, state.items, state.loans, state.pauseWants]);

    const currentIsDark =
      state.ui.theme === "dark" ||
      (state.ui.theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);

    const tabs = [
      { id: "budget", label: "Budget", icon: "wallet" },
      { id: "sim", label: "Prepay vs Invest", short: "Compare", icon: "scale" },
      { id: "payoff", label: "Dual-PL Payoff", short: "Payoff", icon: "flame" },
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
      downloadFile("savefirst-backup.json", JSON.stringify(state, null, 2), "application/json");
      toast("Backup JSON downloaded");
    }

    function importJsonFile(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          setState(deepMergeDefaults(parsed));
          setShowDataModal(false);
          toast("Backup restored!");
        } catch (err) {
          toast("Invalid JSON backup file");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    }

    function resetDefaults() {
      if (!window.confirm("Reset all values to defaults? Your local edits will be overwritten.")) return;
      setState(JSON.parse(JSON.stringify(DEFAULT_STATE)));
      setShowDataModal(false);
      toast("Reset to defaults");
    }

    function clearToBlank() {
      if (!window.confirm("Clear all rupee amounts to 0 (useful before screenshots or sharing)?")) return;
      setState((s) => ({
        ...s,
        income: 0,
        items: s.items.map((it) => ({ ...it, amount: 0 })),
        loans: s.loans.map((l) => ({ ...l, balance: 0, emi: 0 })),
        emergency: { ...s.emergency, current: 0 },
        wealth: { ...s.wealth, startingCorpus: 0 }
      }));
      setShowDataModal(false);
      toast("Cleared all amounts to ₹0");
    }

    return h(
      "div",
      { className: "app-shell" + (state.ui.privacy ? " privacy-blur" : "") },

      // Top Header + Desktop Tabs
      h(
        "header",
        { className: "topbar" },
        h(
          "div",
          { className: "topbar-inner" },
          h(
            "div",
            { className: "brand" },
            h("img", { src: "./icon.svg", alt: "SaveFirst Logo", className: "brand-logo" }),
            h(
              "div",
              { style: { minWidth: 0 } },
              h("div", { className: "brand-title" }, "SaveFirst Planner"),
              h("div", { className: "brand-sub tabular money" },
                `${fmtCompact(calc.surplus)}/mo surplus · Offline PWA`
              )
            )
          ),
          h(
            "div",
            { className: "topbar-actions" },
            !isStandalone
              ? h("button", { className: "btn btn-primary btn-sm", onClick: handleInstallClick, title: "Install App" },
                  h(Icon, { name: "smartphone", size: 15 }),
                  h("span", { className: "btn-install-label" }, "Install")
                )
              : null,
            h("button", {
              className: "icon-btn" + (state.ui.privacy ? " active" : ""),
              title: state.ui.privacy ? "Show Amounts" : "Blur Amounts (Privacy)",
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, privacy: !s.ui.privacy } }))
            }, h(Icon, { name: state.ui.privacy ? "eyeOff" : "eye", size: 16 })),
            h("button", {
              className: "icon-btn",
              title: "Toggle Dark / Light Theme",
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, theme: currentIsDark ? "light" : "dark" } }))
            }, h(Icon, { name: currentIsDark ? "sun" : "moon", size: 16 })),
            h("button", {
              className: "icon-btn",
              title: "Backup & Data Settings",
              onClick: () => setShowDataModal(true)
            }, h(Icon, { name: "settings", size: 16 }))
          )
        ),
        h(
          "nav",
          { className: "desktop-tabs", "aria-label": "Dashboard sections" },
          tabs.map((t) =>
            h("button", {
              key: t.id,
              className: "tab-btn" + (state.ui.tab === t.id ? " active" : ""),
              onClick: () => setState((s) => ({ ...s, ui: { ...s.ui, tab: t.id } }))
            }, h(Icon, { name: t.icon, size: 16 }), t.label)
          )
        )
      ),

      // Main content
      h(
        "main",
        { className: "main" },
        state.ui.tab === "budget" ? h(BudgetTab, { state, setState, calc, toast }) : null,
        state.ui.tab === "sim" ? h(SimulatorTab, { state, setState, calc, toast }) : null,
        state.ui.tab === "payoff" ? h(PayoffTab, { state, setState, calc, toast }) : null,
        state.ui.tab === "wealth" ? h(WealthTab, { state, setState, calc, toast }) : null,

        h("footer", { className: "footer-note" },
          "All calculations run locally in your browser. Data is stored only on this device (localStorage) — no server, no login, no tracking."
        )
      ),

      // Mobile Bottom Nav
      h(
        "nav",
        { className: "mobile-nav", "aria-label": "Mobile navigation" },
        tabs.map((t) =>
          h("button", {
            key: t.id,
            className: "mobile-nav-btn" + (state.ui.tab === t.id ? " active" : ""),
            onClick: () => {
              setState((s) => ({ ...s, ui: { ...s.ui, tab: t.id } }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }, h(Icon, { name: t.icon, size: 19 }), h("span", null, t.short || t.label))
        )
      ),

      // Hidden JSON restore input
      h("input", {
        ref: fileInputRef,
        type: "file",
        accept: "application/json,.json",
        style: { display: "none" },
        onChange: importJsonFile
      }),

      // Data / Backup Modal
      showDataModal
        ? h("div", { className: "modal-backdrop", onClick: (e) => { if (e.target === e.currentTarget) setShowDataModal(false); } },
            h("div", { className: "modal-card" },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
                h("h3", { style: { margin: 0, fontSize: "16px" } }, "Backup, Privacy & Data"),
                h("button", { className: "icon-btn", onClick: () => setShowDataModal(false) }, h(Icon, { name: "x", size: 16 }))
              ),
              h("div", { style: { fontSize: "12.5px", color: "var(--text-muted)", lineHeight: 1.5 } },
                "Every change saves automatically to your browser's localStorage. Export a JSON backup anytime to transfer between phone and laptop."
              ),
              h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
                h("button", { className: "btn btn-primary", onClick: exportJson }, h(Icon, { name: "download", size: 15 }), "Export JSON"),
                h("button", { className: "btn", onClick: () => fileInputRef.current && fileInputRef.current.click() }, h(Icon, { name: "upload", size: 15 }), "Import JSON")
              ),
              h("div", { className: "divider" }),
              h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" } },
                h("button", { className: "btn", onClick: clearToBlank }, "Clear to ₹0"),
                h("button", { className: "btn btn-danger", onClick: resetDefaults }, "Reset Defaults")
              )
            )
          )
        : null,

      // Install Help Modal (iOS / Manual)
      showInstallModal
        ? h("div", { className: "modal-backdrop", onClick: (e) => { if (e.target === e.currentTarget) setShowInstallModal(false); } },
            h("div", { className: "modal-card" },
              h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
                h("h3", { style: { margin: 0, fontSize: "16px" } }, "Install SaveFirst as an App"),
                h("button", { className: "icon-btn", onClick: () => setShowInstallModal(false) }, h(Icon, { name: "x", size: 16 }))
              ),
              h("div", { style: { display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "var(--text-muted)" } },
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "Android (Chrome / Edge): "), "Open the browser menu (⋮) and tap ", h("em", null, "Install app"), " or ", h("em", null, "Add to Home screen"), "."),
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "iPhone / iPad (Safari): "), "Tap the ", h("em", null, "Share"), " icon and choose ", h("em", null, "Add to Home Screen"), "."),
                h("div", null, h("strong", { style: { color: "var(--text)" } }, "Desktop (Chrome / Edge): "), "Click the install icon in the right side of the address bar.")
              ),
              h("button", { className: "btn btn-primary", onClick: () => setShowInstallModal(false) }, "Got it")
            )
          )
        : null,

      toastMsg ? h("div", { className: "toast" }, toastMsg) : null
    );
  }

  // Register Service Worker for offline PWA support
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
    rootEl.innerHTML = "<div style='padding:24px;font-family:sans-serif;text-align:center;'>Could not load React 18 CDN. Please check internet connection on first launch.</div>";
  }
})();
