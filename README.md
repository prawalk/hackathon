# HarvestWindow — Post-Harvest Timing, Mill Coordination & 6-Hour Spoilage Router

**HarvestWindow** is a zero-dependency static web application built with **pure HTML5, CSS3, Vanilla JavaScript, and Chart.js (CDN)** to help Nepali farming cooperatives reduce post-harvest grain and produce losses using transparent, deterministic lookup tables and village-level coordination.

> **Zero build step. Zero Node/npm runtime required.** Open `index.html` directly in any browser or deploy straight to Vercel as a static site.

---

## 1. The Problem

Up to one-third of harvested food is lost **after** it is ready in the field due to three coordination failures:
1. **Cutting without a 3-day dry window:** Grains and pulses harvested right before rain or high humidity mold in storage.
2. **Simultaneous harvest rushes at cooperative mills:** When every farmer watches the same sunny forecast, trucks queue for days outside mills and wet grain rots in transit.
3. **Blind market routing in the first 6 hours:** Perishable vegetables deteriorate rapidly under heat, yet farmers lack quick net-profit comparisons between selling immediately at a local *Haat* market versus transporting to a cold store / regional hub.

---

## 2. Core Modules & Deterministic Logic

Instead of opaque neural networks, every verdict and chart is computed from auditable lookup tables in [`app.js`](app.js):

### Module 1: Three Dry Days (Field Harvest & Drying Advisor)
- **Inputs:** Crop (`Paddy (Rice)`, `Wheat`, `Lentils (Pulses)`, `Maize`), Field Yield (`1.0–20.0 MT`), and interactive 5-Day Weather Forecast strip (adjustable daily Rain % sliders).
- **Logic:** Checks whether 3 consecutive days satisfy the crop's maximum rain probability (`≤ 25%–35%`) and minimum drying temperature (`≥ 21°C–25°C`).
- **Outputs:**
  - Color-coded verdict badge: **`HARVEST NOW`** (Green), **`WAIT 1–2 DAYS FOR DRY WINDOW`** (Amber), or **`HARVEST & DRY ARTIFICIALLY`** (Red).
  - **Chart.js Grouped Bar Chart** comparing usable dry grain across **18 Nepali village plots** (Chitwan, Kavre, and Jhapa) under the **3-Day Rule** vs. **Traditional Fixed-Date Harvesting**.

### Module 2: Mill Queue Coordinator (Staggered Harvest Scheduler)
- **Inputs:** Daily Cooperative Mill Capacity slider (`10–50 Tons/Day`) and mode toggle (**Without Coordination** vs. **With Staggered Schedule**).
- **Dataset:** 12 realistic Nepali farm plots (`Aarav Adhikari`, `Binita Gurung`, `Chirag Thapa`, `Deepa Shrestha`, etc.).
- **Logic:**
  - *Without Coordination:* Harvests cluster on Days 1–3, overflowing mill capacity and accumulating queue wait hours and wet-grain spoilage.
  - *With Staggered Schedule:* Greedy balanced scheduler assigns each plot across a 14-day window so daily intake stays at or below mill capacity with zero queue spoilage.
- **Outputs:** **Chart.js Bar + Threshold Line Chart** (`14-day intake` vs. red capacity line), queue KPIs, and a scrollable farmer harvest schedule table.

### Module 3: The Six Hours After Harvest (Spoilage & Market Router)
- **Inputs:** Crop (`Tomatoes`, `Leafy Greens`, `Potatoes`, `Pulses`), Ambient Temperature (`15°C–42°C`), Local *Haat* travel hours, and Cold Store / Regional Hub travel hours.
- **Formula:**
  - `Spoilage % = Crop Base Hourly Rate × Temperature Multiplier × Transit Hours` (cold-chain factor applied after initial 1.5h field loading on the Cold Store route).
  - `Net Profit (NPR) = (1 - Spoilage%) × Yield (kg) × Market Price (NPR/kg) - Transport & Cold Fee (NPR)`.
- **Outputs:** Actionable dispatch banner with exact **NPR** net profit lift and a **Chart.js Line Chart** plotting the `0–72 hour` cumulative spoilage risk curve.

---

## 3. Built-In Demo Scenarios

Use the **Demo Scenario** dropdown in the top header to synchronize all 3 modules instantly:

| Scenario | Weather Pattern | Mill Pressure | Market Routing Highlight |
| :--- | :--- | :--- | :--- |
| **Normal Harvest Season** | Days 1–3 dry (`HARVEST NOW`) | `18 T/Day` capacity | Cold Store Hub yields higher net NPR |
| **Incoming Monsoon / Rain Alert** | Heavy rain Days 2–5 (`HARVEST & DRY ARTIFICIALLY`) | `16 T/Day` + `16%` wet queue rot | Heat + long haul favors immediate Local Market sale |
| **Peak Harvest Mill Bottleneck** | Days 1–2 wet, Days 3–5 dry (`WAIT 2 DAYS`) | Tight `12 T/Day` bottleneck | Cold Store Hub protects high-value Tomatoes |

---

## 4. Project Structure

```text
hackathon/
├── index.html      # Semantic HTML5 layout + Chart.js CDN
├── style.css       # Responsive agri-tech UI theme (#1b4332 & #d97706)
├── app.js          # Lookup tables, 18+12 Nepali plots, models & Chart.js
├── vercel.json     # Static site configuration ({ "cleanUrls": true })
└── README.md       # Project documentation
```

---

## 5. Run Locally

### Option A: Open Directly
Double-click `index.html` (or open it in Chrome, Edge, Firefox, or Safari).

### Option B: Any Lightweight Static Server
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

---

## 6. Deploy to Vercel (Zero Configuration)

1. Push this repository to GitHub (`main` branch).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Leave **Framework Preset** as `Other` and **Build Command** empty (no build step needed).
4. Click **Deploy** — [`vercel.json`](vercel.json) enables clean URLs automatically.

---

## 7. Team

- Prawal Khatiwada
- Bipin Paudel
- Shaishab Dahal
- Pusphak Hathi

