# SaveFirst Planner v2 — Universal GitHub Pages PWA

A **zero-build React 18** personal finance dashboard made for **anyone** to use on phone, tablet, or desktop. No `npm`, Node, or build step required — upload straight to GitHub Pages and install it as an app.

## What's New in v2
* **General & Private by Default:** Starts blank (configurable currency, defaults to `₹ INR`) with zero personal data inside the repo. Includes a one-click **Load Demo** button so anyone can explore instantly, plus `localStorage` auto-save and JSON backup/restore.
* **Fully Responsive Mobile-First Layout:** Fixed phone alignment across KPI grids, input controls, forms, charts, and schedules — with non-overlapping mobile chart tap readouts and automatic **Cards view on phones** (`< 720px`) plus a manual **Cards | Table** toggle.
* **Header-Level Take-Home & Working Budget Modes:** Enter your monthly in-hand salary right at the top of the **Budget** page and switch cleanly between **Balanced**, **Conservative**, and **Max-Save** modes (each visibly highlights and recalculates emergency fund target, living buffer, discretionary wants, savings allocation, and recommendations).
* **Loans (Interest + Tenure + EMI), Credit Card Bills & Active SIPs:**
  * **Loans:** Add 0 to any number of loans (Personal, Home, Car, Education, Two-Wheeler, Other). Choose **Interest + Tenure + EMI** (auto-computes remaining Principal & total interest), **Interest + Tenure + Principal** (auto-computes EMI), or **Principal + Interest + EMI** (auto-computes remaining Tenure). Optional after-tax deduction flag for eligible loans.
  * **Credit Card Bills (This Month):** Add 0 to any number of cards — tag each as **Essential (Need)**, **Lifestyle (Want)**, or **Unpaid / Revolving APR** (automatically prioritized #1 in payoff & recommendations).
  * **Current SIPs + Smart Recommendations:** Enter existing SIPs (with category & expected return). If you have no SIPs — or extra unallocated cash in savings mode — the planner builds a **Recommended Starter SIP Allocation** tailored to your selected mode with a 1-click **Apply Recommended SIPs** button.
* **All 4 Tabs Synced:** **Budget**, **Prepay vs. Invest** (with GST penalty break-even + What-If mode if you have no loans), **Loan & Debt Payoff** (Avalanche / Snowball / Balanced + dynamic CSV export), and **Wealth Projection** (active SIPs + rollover of freed EMIs/card cash + post-tax estimate + CSV export).

## Deploy on GitHub Pages in 2 Minutes
1. Create or open a GitHub repository (e.g., `SaveFirst-Planner`).
2. Click **Add file → Upload files** and drag all 12 files from this folder directly into the repo root (replace older v1 files if updating; include `.nojekyll`).
3. Click **Commit changes**.
4. Go to **Settings → Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`, folder `/ (root)`
   - Click **Save**.
5. Open `https://<your-username>.github.io/<repo-name>/` (existing v1 installs update automatically via service worker `savefirst-v2.0.0`).

## Install as an App
* **Android (Chrome/Edge):** Tap **Install** in the top bar (or menu `⋮` → *Install app*).
* **iPhone / iPad (Safari):** Tap **Share → Add to Home Screen**.
* **Desktop (Chrome/Edge):** Click the install icon in the address bar.
