# 🕵️ JhariaWatch — Technical & Scientific Audit Report

**Audited by:** Senior Developer / Professional Tester
**Date:** 20 August 2026
**Scope:** Full-stack (backend + frontend), scientific validity of the subsidence prediction, production-readiness.

---

## 1. Executive Summary (TL;DR)

| Question | Verdict |
|---|---|
| Does the app **run**? | ✅ Yes — frontend boots on `:5000`; backend boots **only when MongoDB Atlas is reachable** (it was **not** reachable from this test machine, so the backend hung on DB connect — no graceful fallback). |
| Does it **really predict ground subsidence**? | ❌ **No.** The platform displays **simulated/mock values** as if they were live PS-InSAR measurements. |
| Is there **any** real satellite data? | ⚠️ **Partially** — the backend successfully authenticates to Google Earth Engine and fetches **real Sentinel-1 GRD *backscatter amplitude* (VV/VH in dB)**. But backscatter amplitude is **physically incapable** of measuring ground displacement. |
| Is the UI honest about this? | ❌ **No.** UI labels data as "Real-Time Data", "Verified", "Derived directly from ESA Sentinel-1 SAR", confidence "92%", and charts are labeled "Data Source: Sentinel-1 PS-InSAR". These labels are **factually incorrect**. |
| Is it production-ready for public safety? | ❌ **Absolutely not.** Using it to issue evacuation guidance would be **dangerous and scientifically indefensible**. |

---

## 2. What Actually Happens (Data Flow Verified in Code + Live Test)

### 2.1 The core scientific flaw
The entire "subsidence prediction" chain is built on the wrong remote-sensing product:

```
Google Earth Engine → COPERNICUS/S1_GRD   ← backscatter INTENSITY (dB), i.e. surface roughness / moisture
                        ↓
      "subsidence_indicator" = 25 / 15 / 5   ← arbitrary dB→mm heuristic (geeService.js:123-131)
                        ↓
      subsidenceRate = |backscatter trend| × 50   ← arbitrary scale factor (geeService.js:459-473)
```

**Fact:** Ground deformation (subsidence/uplift) can only be measured with InSAR **interferometric phase** from **SLC** (Single Look Complex) data, or from pre-computed displacement products (e.g., COMET/LiCSAR, ESA GMS, JPL/ARIA). The amplitude of a GRD image changes with vegetation, soil moisture, rain, and surface roughness — a farmer tilling a field produces a bigger "signal" than a mine collapsing. **Amplitude ≠ displacement.**

**Live test proof** (ran `geeService` directly against the real GEE account):
- GEE auth: ✅ succeeded (`useRealData: true`)
- Real response for Jharia bbox: `vv_mean: -7.52 dB, vh_mean: -14.94 dB, subsidence_indicator: 5`
- `getSubsidenceForLocation()` returned `{ rate: 10, level: 'moderate', distance: 0 }` for **every** location — because the real-data path returns **no** `zones[]` array, so `findNearestZone()` falls back to a **hardcoded constant** (`geeService.js:203`).
- A synthetic backscatter trend fed into `calculateSubsidenceFromTimeSeries()` produced a "subsidence rate" of **365 mm/year** from a made-up scale factor — the number is a function of the arbitrary constant, not physics.

### 2.2 Where the numbers users see actually come from

| UI element | Real source | Verdict |
|---|---|---|
| Risk zones on map | `seedData.js` — hand-typed constants (27/28/20 mm/yr etc.) with label "Sentinel-1 PSInSAR (2018–2021)" | **Static mock** — frozen 5-year-old numbers, never updated |
| `/api/risk/check` result | `RiskZone` collection (MongoDB) — same static seed | **Static mock** |
| "Location risk" in SatelliteData page | `googleEarthEngine.js` `getMockRiskAssessment()` — **IDW interpolation of the hardcoded `jhariaPlaces` baseSubsidenceRate values**, labeled `source: 'live-geospatial-proxy'` | **Interpolation of hardcoded data** presented as "live" |
| Subsidence charts (RiskCheck page) | `generatePlaceTimeSeries()` — `Math.random()` around hardcoded base rate | **Pure random noise** |
| "Data Confidence 92%" | hardcoded fallback in `RiskCheck.jsx:328` and `SatelliteData.jsx:189` | **Hardcoded** |
| "Real-Time Data" badge | static text | **Misleading** |
| Auto email "risk report" | triggered on every risk check; body filled from the above synthetic values | **Misleading** |
| 6-day "satellite processing cycle" | `satelliteProcessingService.js` — on real GEE computes backscatter trend × fake constant; otherwise `getMockAdvancedSubsidence()` = `15 + Math.random()*30` mm/yr | **Not subsidence** |

### 2.3 The project's own docs admit it
`WebPlatform/frontend/docs/SATELLITE_DATA_GUIDE.md` states verbatim:

> *"For Hackathon (Pre-processed Data): Since InSAR processing requires specialized software (SARPROZ, SNAP), use: (1) Research paper data, (2) Static GeoJSON with known subsidence points, (3) **Mock API returning realistic values**."*

The seed rates (Alkusa 27–29, Ena 10–28, Bera-Dobari 28, etc.) are copied from research papers — **legitimate as static reference data, illegitimate when presented as live real-time monitoring.**


---

## 3. What HAS Been Built (Genuinely Working)

**Backend (Express/Mongoose/Node)**
- ✅ Full JWT auth (register/login/profile) with bcrypt
- ✅ Mongo models: User, RiskZone, Alert, Report, SatelliteData, SubsidenceTimeSeries, AnalyticsEvent
- ✅ Geo-spatial risk zone lookup (`$geoIntersects`) + nearest-zone distance fallback
- ✅ Alert management (admin) + incident reports (crowdsourced) + image upload via Multer/Cloudinary
- ✅ **Real Google Earth Engine auth & backscatter fetch** (service account key works)
- ✅ Firebase Admin push notifications (FCM) + **real email** (Hostinger SMTP + nodemailer + Resend) with templates; weekly digest cron
- ✅ Rate limiting, helmet, CORS, morgan, error handling
- ✅ node-cron schedulers (6-day "processing", Monday 9AM weekly email)

**Frontend (React 18 / Vite / Tailwind / Leaflet / Recharts)**
- ✅ Multi-page SPA: Landing, Home, RiskCheck, SatelliteData, Alerts, Report, Safety, Emergency, Profile, Auth
- ✅ Bilingual i18n (English/Hindi), dark mode, PWA install prompt, cookie consent
- ✅ Interactive Leaflet risk map, recharts subsidence/time-series charts (visually polished)
- ✅ Firebase web auth + FCM web push; `npm run build` passes clean
- ✅ Production build output in `frontend/dist`

**Infrastructure**
- ✅ Deploy guides (Render/Vercel/Netlify), Firebase project, GEE service account, custom domain `jhariawatch.chakravega.com`

---

## 4. Critical Issues Found (Senior-Review Findings)

### 🔴 P0 — Scientific validity
1. **Backscatter amplitude ≠ displacement.** The whole detection pipeline measures the wrong physical quantity. Any "mm/yr" number generated this way is fabricated.
2. **RiskCheck defaults to Alkusa** on geolocation failure, then shows "CRITICAL — consider evacuation" to anyone whose GPS is off — a false-alarm machine.
3. **No temporal baseline / no coherence threshold** in the static zones (coherence values are typed constants), no atmospheric-error handling, no ground-truth validation (`validation.groundTruthComparison` never set).
4. **Confidence values are cosmetic** (hardcoded 92% / random 70–100%).

### 🔴 P0 — Safety & honesty
5. UI presents mock data as "Real-Time Data / Verified / derived directly from ESA Sentinel-1" and auto-sends **email risk reports with fabricated subsidence rates** to end users. For a public-safety product this is ethically indefensible.
6. `risk/check` returns `stable`/score 15 for anything outside a seed polygon, including points directly over an active mine shaft not in the seed list.

### 🟠 P1 — Reliability / Architecture
7. **No graceful degradation:** server `process.exit(1)`s if MongoDB is down (even though GEE/mock could serve data).
8. Backend requires 6+ external services to start (MongoDB Atlas, GEE, Firebase, SMTP, Resend, Cloudinary) — brittle for a demo; on this machine the backend simply hung when Atlas was unreachable.
9. `updateRiskZones()` in `satelliteProcessingService.js` writes fields (`subsidenceRate`, `historicalRates`) that **don't exist in the RiskZone schema** (`subsidenceData`) — silent schema drift; Mongoose strict mode drops them.
10. Frontend falls back to in-browser IDW of hardcoded values whenever backend `subsidenceRate` is missing — and the backend `/api/gee/risk` response shape (`risk_assessment.subsidence_rate`) **never matches** the frontend check (`data.subsidenceRate`), so **the backend GEE result is effectively never used by the SatelliteData page**.
11. Two competing scheduler services (`satelliteScheduler.js` and `satelliteProcessingService.js`) both schedule the same work.

### 🟠 P1 — Security
12. **Secrets live in plain text** in `backend/.env` and `frontend/.env` on disk (MongoDB Atlas password, Gmail/SMTP password, Hostinger SMTP `Kamlesh@#2005`, Cloudinary API secret, Resend key, Firebase private keys, GEE key, JWT secret). The `.env` files are gitignored (good), but if the folder is zipped/shared or a machine is compromised, **every account is exposed** — rotate all of them. The Firebase admin JSON and GEE key are also in the working tree.
13. API keys in the frontend bundle are public by design (Vite) but the Cloudinary **API_SECRET** must never be in a client bundle (it is) — anyone can delete/overwrite uploads.
14. CORS is effectively `allow all` in non-production and also in production due to the final `callback(null, true)` fallback.

### 🟡 P2 — Quality
15. No automated tests (no test script in either package.json).
16. Frontend chunk >1 MB (no code splitting); a 1.07 MB JS chunk on cheap phones in Jharia = slow.
17. Dead `nul` files in repo root/backend/frontend (Windows `>nul` artifacts) — committed.
18. Stray console.log debug noise in axios interceptors (leaks full API responses in browser console).


---

## 5. What Must Be Built to Make It a Real, Practical Subsidence-Warning System

### Phase A — Replace the fake engine with a real one (Science Core)
1. **Real InSAR displacement source.** Replace `COPERNICUS/S1_GRD` amplitude with one of:
   - **COMET LiCSAR** (hosted on GEE as `projects/nceo-gee/...` / LiCS Alert) — global Sentinel-1 InSAR velocity & 12-day time-series. *Best low-effort path.*
   - **ESA Geohazards Exploitation Platform (GEP)** or **JPL-ARIA Sentinel-1 Interferograms** (GEE `ARIA` collection).
   - Run own **SNAP / ISCE** processing stack for the 8 sub-regions if budget permits.
2. **Proper processing chain** per zone: unwrapped phase → LOS displacement time-series → velocity (mm/yr) → **atmospheric correction, coherence threshold (≥0.4), spike filtering** → standard deviation & confidence from real statistics.
3. **Validate against ground truth:** BCCL survey markers, DGPS/leveling, and the research-paper values. Compute RMSE. Store per-zone `validation` records. Only then can numbers be called "verified".
4. **Redesign schemas** so `SatelliteData.zones[].subsidence` is the single source of truth and risk zones are updated **from it**, not from seeds.

### Phase B — Make the product usable & honest
5. **Honest labeling:** show `dataSource`, `acquisitionDate`, `processingEngine`, plus a disclaimer "model output — not an official evacuation order". Remove "Real-Time / Verified / 92%" when unearned.
6. **Offline-safe backend:** don't `process.exit` on DB failure; serve from cache/fallback and surface a `degraded` status to the UI.
7. **Sensor fusion:** ingest **IoT ground sensors** (crack meters, tilt meters, piezometers) via MQTT/HTTP ingestion API. The crowdsourced "cracks report" feature already exists and is genuinely useful — give it a verification workflow.
8. **Per-user zone subscriptions + risk thresholds:** alerts currently go to all registered users; make them zone-based (the model already has `subscribedZones`).
9. **Official escalation path:** integrate district administration / BCCL control-room workflow so alerts are *confirmed* before broadcast (prevent false mass-evacuation).
10. **Mobile app (React Native)** — already planned in `MobilePlatform/` — with offline-first risk cards and local-language push.

### Phase C — Engineering hardening
11. Secrets → **env vars / secret manager**; rotate all leaked credentials; remove Cloudinary `API_SECRET` from the client bundle.
12. Automated tests: unit tests for processing math and thresholds, API integration tests, and a **golden-dataset test** asserting known values (Alkusa ≈ 27 mm/yr) within tolerance.
13. CI (GitHub Actions): build + test + deploy; code-split the bundle; remove debug logging.
14. Monitoring: error tracking (Sentry), uptime checks, and a **data-freshness SLA** ("last successful InSAR run < 12 days ago") shown on the dashboard.

---

## 6. Practical Recommendation

1. **Right now:** this is a **demo / hackathon-grade prototype** with a beautiful UI and a working GEE account — use it for pitches and UI validation only.
2. **Do not** send real residents risk emails from mock numbers until Phase A-3 validation is done.
3. **Fastest path to real utility (≈ 4–6 weeks, 1 engineer):**
   - Swap `COPERNICUS/S1_GRD` → **COMET LiCSAR** displacement product (free, already on GEE),
   - Re-run the 8 sub-regions and store real time-series,
   - Update seeds from real velocities,
   - Turn on honest data-source labels + disclaimers.
   That transforms this from "shows mock data" into **real satellite subsidence monitoring for Jharia** — a genuinely ambitious and defensible system.

---

*Appendix — files central to this audit: `backend/src/services/geeService.js`, `backend/src/data/seedData.js`, `backend/src/routes/riskRoutes.js`, `backend/src/services/satelliteProcessingService.js`, `frontend/src/services/googleEarthEngine.js`, `frontend/src/data/jhariaPlaces.js`, `frontend/src/pages/RiskCheck.jsx`, `frontend/src/pages/SatelliteData.jsx`, `frontend/docs/SATELLITE_DATA_GUIDE.md`.*
