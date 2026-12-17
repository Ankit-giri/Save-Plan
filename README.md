# SaveFirst Planner (GitHub Pages Ready PWA)

A zero-build **React 18** personal finance dashboard designed to deploy straight to **GitHub Pages** with **no local `npm` install or build step**.

## Included Features
1. **Budget Planner (50-30-20 → Save-First):** Editable take-home pay, rent, dual PL EMIs, family support, living expenses, custom line items, emergency fund tracker, donut & horizontal bar charts, plus one-click presets.
2. **Prepay vs. Invest Simulator:** Interactive multi-series line/area chart comparing 14% PL prepayment vs. 12% PL prepayment vs. post-tax equity SIP vs. post-tax FD benchmark, plus a **Prepayment Penalty + 18% GST Break-Even Calculator**.
3. **Dual-PL Payoff Roadmap:** Month-by-month Avalanche (`14% → 12%`), Balanced (keep SIP habit), and EMIs-Only Baseline simulations with freed-EMI rollover, payoff milestone dates, interactive balance charts, amortization schedule, and **CSV export**.
4. **Long-Term Wealth Projection:** Connects your loan closure dates directly to multi-year compounding (auto-rolling freed EMIs into SIPs), annual step-up %, post-tax LTCG estimate, stacked contribution vs. growth bars, and milestone table.
5. **PWA / Offline Ready:** Installable on Android, iOS, and Desktop (`Add to Home Screen`), dark/light mode, privacy blur toggle, automatic `localStorage` persistence, and JSON backup/restore.

## Deploy on GitHub Pages in 2 Minutes (Zero Local Setup)
1. Create a **new repository** on GitHub (e.g., `SaveFirst-Planner`).
2. Click **Add file → Upload files** and drag all files from this folder directly into the repo root (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `.nojekyll`, `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `README.md`).
3. Click **Commit changes**.
4. Open **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` and folder `/ (root)`
   - Click **Save**.
5. Wait ~30–60 seconds and open:
   `https://<your-username>.github.io/<repo-name>/`

## Install as an App
- **Android (Chrome/Edge):** Open the GitHub Pages URL and tap **Install** (top bar button or browser menu → *Install app*).
- **iPhone / iPad (Safari):** Tap **Share → Add to Home Screen**.
- **Desktop (Chrome/Edge):** Click the install icon in the address bar.

## Privacy Note for Public Repositories
Free personal GitHub Pages sites serve from **public** repositories. If you do not want default salary or EMI figures committed publicly in `app.js`, open `app.js` and edit the `DEFAULT_STATE` object at the top (or set numbers to `0`)—your own changes inside the app stay strictly in your device's browser `localStorage`.
