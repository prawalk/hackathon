# AgriPulse National Exchange (कृषि तथा बजार सूचना प्रणाली)

**AgriPulse National Exchange** is an institutional-grade commercial Agri-Trade & Crop Intelligence Platform designed with the authoritative, data-rich structure of global portals (WHO / FAO) to connect verified Nepali farming cooperatives and commercial wholesale buyers.

---

## 1. System Architecture

```text
hackathon/
├── api/
│   └── index.py          # FastAPI app, SQLAlchemy ORM, JWT auth, B2B Exchange, Valuation & AI Pathology API
├── public/
│   ├── index.html        # Official WHO/FAO-style institutional portal, live market ticker & modals
│   ├── style.css         # Institutional navy (#0f2942) & emerald (#047857) commercial styling
│   └── app.js            # Auth state, B2B bids, Valuation Chart.js & TensorFlow.js MobileNet scanner
├── requirements.txt      # fastapi, uvicorn, sqlalchemy, pydantic, passlib[bcrypt], python-jose, psycopg2-binary
├── vercel.json           # Routes /api/* to api/index.py and serves static assets from public/
└── README.md             # System architecture, database schema, ML pipeline & deployment docs
```

---

## 2. Database Schema (SQLAlchemy: PostgreSQL / NeonDB + SQLite Fallback)

- Automatically connects to **PostgreSQL / NeonDB** (`pool_pre_ping=True`) when `DATABASE_URL` is configured.
- Falls back seamlessly to **SQLite** (`./agripulse.db` locally, `/tmp/agripulse.db` on Vercel serverless) and auto-seeds verified cooperatives, wholesale buyers, active harvest lots, hub prices, trade bids, and diagnostic reports on first boot.

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `users` | Verified Farmers & Commercial Buyers | `id`, `full_name`, `organization_name`, `email`, `password_hash`, `role`, `district`, `citizenship_or_pan_verified`, `phone`, `created_at` |
| `crop_listings` | Active & Sold Commercial Harvest Lots | `id`, `farmer_id`, `crop_name`, `variety`, `quantity_kg`, `asking_price_npr`, `harvest_date`, `quality_grade`, `district`, `image_data`, `status`, `created_at` |
| `trade_offers` | B2B Direct Purchase Bids & Contracts | `id`, `listing_id`, `buyer_id`, `offered_price_npr`, `quantity_kg`, `transport_included`, `status`, `created_at` |
| `market_prices` | Multi-Hub Daily Wholesale Rates | `id`, `crop_name`, `hub_name`, `min_price_npr`, `max_price_npr`, `modal_price_npr`, `demand_index`, `updated_at` |
| `ai_diagnoses` | Farmer Leaf Pathology History | `id`, `farmer_id`, `crop_name`, `detected_condition`, `confidence_score`, `severity`, `treatment_plan`, `created_at` |

---

## 3. Core Portals & Hybrid ML Pipeline

1. **Market Exchange (Farmer ↔ Buyer B2B Network)**
   - **1-Click Demo Login** (`Login as Verified Farmer` / `Login as Commercial Buyer/Wholesaler`) or full registration via `POST /api/auth/register`.
   - **Buyers** filter verified harvest lots by crop, district, grade, and minimum quantity, and submit direct purchase contracts (`POST /api/offers`).
   - **Farmers** publish new harvest lots (`POST /api/listings`) with auto-suggested fair market valuation, and **Accept / Counter-Offer / Reject** incoming bids (`PATCH /api/offers/{id}`).

2. **Live Crop Valuation & Price Intelligence (`GET /api/market-rates`)**
   - Live scrolling wholesale ticker across **Kalimati, Chitwan, Jhapa, Biratnagar, and Pokhara**.
   - Calculates fair wholesale NPR/kg by quality grade, plots a 7-day trend curve (Chart.js), ranks hubs by net realized NPR after transport & 6-hour spoilage risk, and displays the 3-Dry-Day harvest timing advisory.

3. **AI Crop Doctor (`TensorFlow.js MobileNet` + `Canvas Vision` + `POST /api/ai/diagnose`)**
   - Accepts mobile camera capture (`capture="environment"`), image upload, or quick test leaf samples.
   - Extracts real RGB/HSV pixel features (`green_vitality`, `yellowing_ratio`, `necrotic_density`, `rust_spot_ratio`, `blight_texture`) on an HTML5 `224×224` Canvas alongside TensorFlow.js MobileNet v2 embeddings.
   - Python pathology classifier diagnoses *Late Blight*, *Rice Blast*, *Fungal Leaf Rust*, *N/K Chlorosis*, or *Healthy Crop*, computes yield saved (`kg` & `NPR`), and persists reports in `ai_diagnoses`.

4. **Post-Harvest Logistics (`GET /api/logistics`, `POST /api/logistics/book`)**
   - District 5-day drying windows, cooperative mill queue slot reservations, and `0–72h` spoilage curves.

---

## 4. Problems
1. **Unfare pricing by brokers.
   - Many farmers who dont know the real time market price of the crop get tricked by the brokers offering low prices and         are treated unfairly.
   - Many famers are unable to detect the diseases in the crops which leads to rotten crops and more biowaste.
   - Many farmers expect the market price to go high without analysing the market
     

## 5. What the Website Does?
1. Creates Connection Between Buyer and Farmer to ensure fair pricing
2. Farmers can add their production once they login  
3. Buyer can get the inforamtion of crops and buy the crops if they want once they login
4. AI crop doctor detects the disease of plants
5. Tells the market prices to farmers though graph and calculations of a week
6. Tells the weather forecast of 3 days so that farmers could plan accordingly
7. Available in both english and Nepali

### Demo Accounts
- **Verified Farmer:** `farmer@agripulse.gov.np` / `AgriPulse2026!`
- **Commercial Buyer:** `buyer@agripulse.gov.np` / `AgriPulse2026!`

---

## 6. Deploy to Vercel

1. Push repository to GitHub (`main`).
2. Import into [Vercel](https://vercel.com/new) and optionally add `DATABASE_URL` (PostgreSQL / NeonDB) and `JWT_SECRET_KEY` in Environment Variables.
3. Deploy — `vercel.json` routes `/api/*` to `api/index.py` and serves `public/` statically.

---

## 7. API Used
1. adityathebe/kalimati-rate -- Used for verfying Kalimati Bazar prices.
2. kindwise-api-client -- Used for detecting the diseases in Plants.
3. fastapi -- Used for Fast production and backend service.
4. Httpx -- Used for making Api Request.
5. Open-Metro Weather Forecast API -- Used to Track real time and 3-Day weather forecast data.

## 8. Packages Used
1. uvicorn: The ASGI web server that actually runs the FastAPI application.
2. sqlalchemy: An Object-Relational Mapper (ORM) used to interact with your database using Python objects instead of raw SQL.
3. pydantic: A data validation library used by FastAPI to define the expected structure (schemas) of API requests and responses.
4. psycopg2-binary & psycopg[binary]: PostgreSQL database adapters that allow Python/SQLAlchemy to communicate with a PostgreSQL database (note: you generally only need one of these, as psycopg is the newer v3 version of psycopg2).
5. passlib[bcrypt]: A security library used for hashing and verifying user passwords.
6. python-jose: A library for creating and verifying JSON Web Tokens (JWT) for user authentication.
7. python-multipart: Allows FastAPI to handle form data and file uploads.
8. python-dotenv: Loads environment variables (like API keys and database passwords) from a .env file.
9. beautifulsoup4: A web scraping library used to parse HTML and XML documents.

## 9. AI Used
1. Gemini: Research, price analysis, API inspection
2. Antigravity (Hydrogen): Coding, integrating API
3. Google Search Engine: Collecting General data (Finding API's, collecting information about API's 

## 10. Team
- Leader:- Bipin Paudel
- Coder:- Prawal Khatiwada
- Presenter:- Shaishab Dahal
- Researcher:- Pusphak Hathi
