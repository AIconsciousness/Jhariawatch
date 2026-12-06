# JhariaWatch Mobile — Project Audit (Phase 0)

**Repository:** `D:\JhariaWatch\MobilePlatform`
**Audited:** 3 December 2026
**Backend under test:** `https://jhariyawatch-backend.onrender.com/api` (WebPlatform Express + MongoDB Atlas)
**Status:** Audit complete, first UI slice implemented and verified running.

---

## 1. Actual stack (verified from source, not assumed)

| Concern | What the repo actually uses |
| --- | --- |
| Framework | Expo SDK ~58 / React Native 0.88 / React 19.3 |
| Language | TypeScript 6 (`strict: true`), path alias `@/*` → `./*` |
| Navigation | `expo-router` v58 (file-based, typed routes enabled) |
| Data layer | `axios` + `@tanstack/react-query` v5 |
| Client state | `zustand` v5 |
| Session storage | `expo-secure-store` (token + user JSON) |
| Networking extras | `@react-native-community/netinfo` |
| Maps | `react-native-maps` installed but **no screen used it**; see §7 |
| Vector graphics | `react-native-svg` (design-system icons + zone map) |
| Motion | `react-native-reanimated` v4 |
| i18n | `i18next` + `react-i18next` installed; **no catalogue existed** |
| Location / media | `expo-location`, `expo-image-picker` |
| Notifications | `expo-notifications` installed; **never wired** |

Build commands (from `package.json`): `npm start`, `npm run android`, `npm run ios`, `npm run web`.

### Important environment correction

The working directory of this session (`D:\JhariyaWatch`) is an **empty, abandoned folder**.
The live project is at **`D:\JhariaWatch`** (new brand spelling). All work happened there.
`D:\JhariyaWatch` should be deleted to avoid confusion.

---

## 2. Architecture as found

```mermaid
flowchart LR
  subgraph Mobile["MobilePlatform (Expo / expo-router)"]
    A["app/(tabs)"] --> B["src/hooks/useJhariaWatch"]
    B --> C["src/services/api (axios)"]
    C --> D["src/config/env.apiUrl"]
    E["src/stores/authStore"] --> C
    E --> F["src/storage/secureSession"]
  end
  C -->|"HTTPS + Bearer JWT"| G["WebPlatform backend (Express)"]
  G --> H[("MongoDB Atlas")]
  G --> I["Google Earth Engine"]
  G --> J["Firebase FCM / SMTP"]
```

`MobilePlatform/backend` contains **only a README** — there is no second backend and no duplicated
data model. `MobilePlatform/frontend` is a stale copy of an older mobile attempt (it imports files
that do not exist, e.g. `src/stores/preferencesStore`) and is excluded from typechecking.

---

## 3. Screen inventory

| Route | Before this pass | Now |
| --- | --- | --- |
| `/login` | Template form, legacy green palette | Rebuilt: dark brand hero + elevated sheet, design tokens |
| `/register` | Template form, legacy palette | Rebuilt on the same tokens, same backend contract |
| `/(tabs)` shell | Referenced `risk`, `report`, `profile` routes that **did not exist** | 5 real tabs: Home, Map, Alerts, Report, Profile |
| `/(tabs)/index` | Home with stale palette, no error/empty handling | Rebuilt: live status hero, metrics, top zones, actions, limitation note |
| `/(tabs)/map` | missing | New: SVG zone map, legend, tap-to-inspect panel, ranked zone list |
| `/(tabs)/alerts` | basic list | Rebuilt: severity treatment, evacuation flag, instructions, valid-until |
| `/(tabs)/report` | missing | New: type/urgency chips, camera photo, GPS capture, real multipart submit, my-reports list |
| `/(tabs)/profile` | missing | New: identity, account facts, EN/हिन्दी switch, about, sign out |
| `/(tabs)/two` | leftover template tab | Removed |

---

## 4. API inventory (derived from `WebPlatform/backend/src/routes/*`)

| Method | Path | Auth | Used by |
| --- | --- | --- | --- |
| POST | `/auth/register` | – | register screen |
| POST | `/auth/login` | – | login screen |
| GET | `/auth/profile` | JWT | profile refresh |
| PUT | `/auth/profile` | JWT | available, not wired |
| POST | `/auth/fcm-token` | JWT | available, push not wired |
| GET | `/risk/statistics` | – | Home hero + metric tiles |
| GET | `/risk/zones` | – | Map, Home top zones |
| GET | `/risk/zones/:zoneId` | – | available, not wired |
| GET | `/risk/check?lat&lng` | – | available, hook ready |
| GET | `/alerts` | – | Home banner + Alerts screen |
| POST | `/alerts` | JWT | admin only — not exposed |
| POST | `/reports` | JWT | Report screen (multipart `photos`) |
| GET | `/reports` | JWT | My reports list |
| GET | `/reports/:reportId` | – | not wired |
| PATCH | `/reports/:reportId/status` | JWT | admin only — not exposed |
| GET | `/satellite/status` | – | hook exists, screen pending |
| GET | `/satellite/latest` | – | pending |

Envelope is always `{ success, data }` or `{ success: false, error: { code, message: { en, hi } } }`.
`src/services/api.ts` already parses that shape. **No endpoint was invented.**

Live smoke test on 3 Dec 2026:

```
GET /risk/statistics -> 200
{"totalZones":10,"byRiskLevel":{"critical":3,"high":3,"moderate":3,"low":1,"stable":0},
 "totalAffectedArea":4.34,"totalPopulationAtRisk":47500,
 "maxSubsidenceRate":29,"avgSubsidenceRate":13.7}
GET /alerts            -> 200 {"alerts":[],"totalActive":0}
GET /satellite/status  -> 200 completed, zonesProcessed: 0
```

---

## 5. Authentication flow (unchanged, reused)

1. `POST /auth/login` → `{ token, user }`, JWT signed with `JWT_SECRET`, 7-day expiry.
2. Token is kept in memory (`setSessionToken`) **and** `expo-secure-store`.
3. Every request attaches `Authorization: Bearer <token>`.
4. Any `401` triggers `setUnauthorizedHandler` → `authStore.logout()` → secure store cleared →
   tabs redirect to `/login`.

---

## 6. Data honesty rules applied

- Metrics, zone names, rates, populations and alert copy come **only** from API responses.
- Missing values render as `—`, never as `0`.
- The map draws geometry from `GET /risk/zones`, projected to Mercator with a real scale bar, and is
  labelled "schematic geometry, not survey-grade".
- Every screen carries the limitation note: informational aid, not an emergency authority.
- No sample readings, demo users or seeded values were added to release paths.


---

## 7. Decisions taken (and why)

1. **Design system first.** `src/theme/tokens.ts` is now the only source of colour, spacing, radii,
   type and elevation. Palette follows the brief: deep navy structure, teal/cyan data accent,
   amber/red reserved for real warnings. No glassmorphism, no gradients beyond the two hero panels.
2. **Icons without a new dependency.** `@expo/vector-icons` is *not* installed, and `expo-symbols`
   only renders on iOS. `src/components/ui/Icon.tsx` draws a 21-glyph stroke set with
   `react-native-svg`, so icons are identical on Android, iOS and web.
3. **Map = SVG, not tiles (for now).** `react-native-maps` has no web implementation and needs a
   Google Maps key on Android. A projected SVG map of the real zone polygons works on every
   platform, needs no key, works offline, and keeps the design language. A tile basemap can be
   layered underneath later without changing the screen contract.
4. **i18n without a framework reset.** `src/i18n/index.ts` is a typed EN/हिन्दी catalogue plus a
   persisted `language` in `src/stores/settingsStore.ts`. `i18next` remains installed for a later
   migration; nothing in the screens depends on it.
5. **No fabricated screens.** History/time-series charts were deliberately **not** built because the
   backend does not return a validated per-zone time series to mobile yet
   (`/satellite/status` reports `zonesProcessed: 0`). A chart would have to invent values.

## 8. Known gaps / risks

| # | Gap | Impact |
| --- | --- | --- |
| 1 | `/satellite/latest` returns `zonesProcessed: 0` | No time-series chart can be honest yet |
| 2 | `POST /reports` requires ≥1 photo (`multer`); no Cloudinary path in mobile | Report submit fails without a photo — the screen enforces it |
| 3 | `POST /alerts` and `PATCH /reports/:id/status` are `authMiddleware` only (any logged-in user) with no admin role check | Server-side authorization hole, pre-existing; mobile does **not** call them |
| 4 | No push registration wired (`expo-notifications` unused) | Alert delivery to phones is not end-to-end |
| 5 | No offline cache yet (`netinfo` installed, unused) | Field users with weak signal see the inline error state only |
| 6 | `MobilePlatform/frontend` stale copy | Excluded from typecheck; should be deleted |
| 7 | `MobilePlatform/.claude`, `.vscode/.vscode`, `.claude/.claude` nested junk folders | Cosmetic; safe to delete |

## 9. Verification performed

```
npx tsc --noEmit                  -> clean (0 errors)
npx expo start --web --port 8081  -> Metro + router-server bundle OK
GET /  /login /register /map /alerts /report /profile -> all HTTP 200, no render errors
GET https://jhariyawatch-backend.onrender.com/api/risk/statistics -> 200, live data (10 zones)
```

Preview URL while the dev server runs: <http://localhost:8081>
Sign in with an existing website account, or create one in-app (registration is open on the backend).

## 10. Recommended next slices

- **Slice 2:** `/risk/check` location card on Map (permission → coords → nearest zone + distance).
- **Slice 3:** zone detail route `zone/[zoneId]` fed by `/risk/zones/:zoneId`, with `psinsar` metadata
  rendered only when present.
- **Slice 4:** push notification registration via `POST /auth/fcm-token` + deep link `/alerts`.
- **Slice 5:** offline cache with explicit "last updated" timestamps and a cached-vs-live badge.
- **Slice 6:** real basemap under the SVG polygons (MapLibre or `react-native-maps`) once a key and
  tile policy are agreed.


---

## 11. Slice 2 — location risk check (delivered)

`GET /api/risk/check?lat&lng` was verified live and its **real** payload is richer than the earlier
route reading suggested:

```jsonc
// inside a zone (23.7625, 86.3915)
{
  "riskAssessment": {
    "isInRiskZone": true,
    "zone": { "zoneId": "alkusa_critical_01", "zoneName": { "en": "...", "hi": "..." },
              "riskLevel": "critical", "riskScore": 95 },
    "subsidenceData": { "averageRate": 27, "maxRate": 29, "cumulativeDisplacement": 90,
                        "dataSource": "Sentinel-1 PSInSAR (2018-2021)",
                        "measurementPeriod": { "start": "2018-01-01", "end": "2021-12-31" } },
    "psinsar": { "coherence": 0.85, "velocityStdDev": 2.1, "temporalBaseline": 1095, "spatialBaseline": 120 },
    "riskDescription": { "en": "...", "hi": "..." }
  },
  "safetyRecommendations": { "en": [...], "hi": [...] },
  "nearestSafeZone": { "zoneId": "dhanbad_safe_01", "distance": 5.2, "name": { "en": "Dhanbad City Center" } }
}

// outside all zones (23.90, 86.60) -> stable + nearest monitored zone 24.3 km
```

Implemented:

| File | Purpose |
| --- | --- |
| `src/hooks/useDeviceLocation.ts` | Owns the permission lifecycle; GPS is requested **only** on tap, never at launch |
| `src/components/LocationRiskCard.tsx` | Presentational assessment card: level badge, zone name, localized description, avg/peak/cumulative rates, **data provenance** (`Sentinel-1 PSInSAR · 2018–2021`), nearest monitored zone + distance, nearest safe area, safety recommendations, coordinates + GPS accuracy, refresh |
| `app/(tabs)/map.tsx` | Wires the hook + `useRiskCheck`, renders the card above the map |
| `src/components/ZoneMap.tsx` | New `userLocation` prop: the position is added to the projection bounds and drawn as a cyan pulse marker |

States handled: idle, locating, permission denied, GPS failure, request error, loading skeleton,
inside-zone, outside-zone (stable), and no-nearest-zone.

Typecheck after the slice: **0 errors**. All 7 routes still return HTTP 200 and `app/(tabs)/map.tsx`
renders server-side without warnings.

## 12. Suggested Slice 3

Zone detail route `app/zone/[zoneId].tsx` using `GET /risk/zones/:zoneId`, rendering `psinsar`
coherence / velocity σ / baselines **only when present**, plus the same provenance block. This reuses
the components already built and needs no backend change.

