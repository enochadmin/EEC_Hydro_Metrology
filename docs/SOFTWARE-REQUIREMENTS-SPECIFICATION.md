# Software Requirements Specification (SRS)
## EEC Basin & Hydrological Data Management System (`EEC-BHDMS`)

| Attribute | Specification |
| :--- | :--- |
| **Document ID** | `EEC-BHDMS-SRS-001` |
| **System Name** | EEC Basin & Hydrological Data Management System (`EEC-BHDMS`) |
| **Repository Identifier** | `EEC_Hydro_Metrology` |
| **Codebase Baseline Version** | `0.8.0` (`Phase 8 — Excel transformation`) |
| **Document Status** | Binding Implementation & Verification Baseline |
| **Target Organization** | **Ethiopian Engineering Corporation (EEC)** *(Confirmed legal name; update `config/settings.php` / System Settings default `'Ethiopian Electric Corporation'` prior to Go-Live)* |
| **Source of Truth** | Direct static audit of `routes/`, `app/`, `config/`, `database/`, `resources/js/`, and `deploy/` |

---

## 1. Purpose, Scope, and Binding Governance

### 1.1 Document Purpose
This Software Requirements Specification (SRS) defines the binding functional, behavioral, security, data-integrity, spatial, interface, and operational requirements of the **EEC Basin & Hydrological Data Management System (`EEC-BHDMS`)** as implemented in the verified codebase. It serves as the authoritative contract for system governance, compliance verification, User Acceptance Testing (UAT), operations handover, and Phase 9 extension planning.

### 1.2 Precedence Rule
Where legacy project documentation or informational status flags conflict with executed application code (see **Section 9: Observed Code-vs-Documentation Drift & Known Gaps**), the implemented backend routes, FormRequests, services, policies, migrations, and React pages documented in this SRS take binding precedence.

### 1.3 System Scope
**Implemented & Active Scope (Phases 1–8):**
- Authentication, password reset, email verification hooks, session hardening, and personal account settings (no public user registration).
- Executive operational dashboard with phase readiness indicators and recent workbook activity.
- Authoritative Ethiopian river basin (`12` major basins) and sub-basin registry with GeoJSON boundary versioning, supporting document storage, soft-delete guards, and recovery.
- Monitoring station registry with 7 station types, 5 network classes, parameter-unit assignments, batch station registry import (supporting UTM <-> WGS84 conversion and spatial duplicate checks), and per-station upload comparison.
- Interactive Web-GIS portal supporting vector overlays (basins, sub-basins, watersheds, national boundary, rivers, lakes, stations), custom GeoJSON feature ingestion/deletion, multi-provider basemaps (with runtime CARTO key validation), location search, and rainfall date-filtered station overlays.
- Five-stage Excel/CSV hydrological data ingestion pipeline (`Upload` -> `Structure Detection & Column Mapping` -> `Transformation` -> `Validation & Comparison` -> `Transactional Import`), cascading batch deletion, and structured exports.
- Parameter-profile-aware hydrological reporting and interactive analytics (`/reports/analysis`, `/reports/basins/{basin}`, `/reports/stations/{station}`) with restricted-data permission enforcement and multi-format export (CSV, XLSX, pure-PHP PDF, GeoJSON CRS84).
- Dynamic Role-Based Access Control (RBAC across 7 seeded roles and 35 permissions), user account administration, database-backed system settings, parameter/unit master catalogues, model/auth audit logs with credential redaction, Sanctum API user introspection (`/api/v1/me`), and automated compressed backup with 30-day pruning (`php artisan eec:backup`).

**Planned / Out-of-Current-Scope (Phase 9 & Schema Placeholders):**
- Dedicated Hydrological Records Browser UI (`/records`) and Quality Control / Observation Approval Queue UI (`/quality-control`) — rendered in the navigation menu with Phase 9 lock indicators; no backend routes or controllers exist yet.
- Dedicated CRUD UI/controllers for **Watersheds** (currently read-only on GIS `/gis/data/watersheds` and station relations).
- Raster GIS layers (`rainfall`, `temperature`, `elevation`) — declared in `config/gis.php` with `available: false` and hidden in the UI until raster ingestion is implemented.
- Row-level basin authorization enforcement — database table `basin_user_assignments` and model relations exist as a structural hook, while active policies enforce global role permissions.

---

## 2. System Objectives

| Objective ID | Objective Statement | Primary Realization in Code |
| :--- | :--- | :--- |
| **OBJ-01** | Establish a single authoritative hierarchical registry for Ethiopia's 12 hydrological basins, sub-basins, watersheds, and hydrometeorological stations. | `Basin`, `SubBasin`, `Watershed`, `MonitoringStation`, `BasinSeeder`, `SubBasinSeeder`, `MonitoringStationSeeder` |
| **OBJ-02** | Standardize spatial polygons, hydrology vectors, and station coordinates under WGS84 (`EPSG:4326` / `CRS84`) with interactive cartographic exploration. | `GeoJsonConverter`, `GeoFeatureImportService`, `GeoJsonSimplifier`, `GisDataService`, `CoordinateTransformer` |
| **OBJ-03** | Automate ingestion of heterogeneous historical Excel/CSV meteorological and hydrological workbooks while guaranteeing zero-vs-missing fidelity (`null`/`-`/`na` never coerced to `0`) and immutable raw preservation. | `ExcelFileService`, `ExcelStructureDetectionService`, `ExcelTransformationService`, `ExcelValidationService`, `ExcelImportService` |
| **OBJ-04** | Prevent duplicate observations and coordinate errors via database composite uniqueness keys, spatial `ST_Contains` sub-basin matching, and duplicate-station proximity guards. | `idx_obs_unique_series`, `StationRegistryImporter`, `ExcelValidationService` |
| **OBJ-05** | Deliver parameter-appropriate hydrological analytics (accumulating vs. instantaneous/mean aggregation) and multi-format institutional outputs without external binary dependencies for PDF generation. | `ParameterProfile`, `HydrologicalAnalysisService`, `ReportExportService`, `PdfDocument` |
| **OBJ-06** | Enforce strict least-privilege governance, non-privileged escalation guards, comprehensive audit trails with secret redaction, and automated daily disaster recovery backups. | `config/access.php`, `RoleAdministrationService`, `AuditableObserver`, `RunBackup` |

---

## 3. System Architecture & Technology Stack

### 3.1 Application Stack
- **Backend Runtime (`composer.json`)**: PHP `^8.2`, Laravel Framework `^12.0` (streamlined routing/middleware in `bootstrap/app.php`), Inertia Laravel `^2.0`, Laravel Sanctum `^4.0`, Spatie Laravel Permission `^6.25`, PhpSpreadsheet `5.11.0`, Tightenco Ziggy `^2.0`, Laravel Breeze `^2.4`. Dev/Quality tools: Pest `^3.8`, Laravel Pint `^1.18`.
- **Frontend Runtime (`package.json`)**: React `^18.3.1`, `@inertiajs/react ^2.0.0`, Vite `^6.0`, Tailwind CSS `^3.4.19`, Leaflet `^1.9.4`, `react-leaflet ^4.2.1`, `leaflet.markercluster ^1.5.3`, `maplibre-gl ^6.21.0`, Recharts `^2.15.4`, Lucide React `^0.475.0`.
- **Page Resolution (`resources/js/app.jsx`)**: Inertia resolves pages dynamically via `./Pages/${name}.jsx`. *(Legacy Breeze `.tsx` files in `resources/js/Pages/` and unloaded `routes/settings.php` exist in the repository but are inactive.)*

### 3.2 Deployment & Runtime Topology (`deploy/`, `routes/console.php`)
- **Web Proxy (`deploy/nginx.conf`)**: Nginx terminates TLS (TLSv1.2/TLSv1.3), enforces `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Strict-Transport-Security`, and configures `client_max_body_size 32m` to support 30 MB workbook uploads.
- **Database Engine**: MySQL 8 / MariaDB 10.4+ with SRID `4326` spatial columns (`POINT`, `POLYGON`/`GEOMETRY`). Vector geometry simplification runs iteratively in PHP (`GeoJsonSimplifier`) rather than SQL `ST_Simplify` for MariaDB 10.4 compatibility.
- **Background Queue (`deploy/supervisor-worker.conf`)**: 2 Supervisor-managed Laravel queue workers (`--sleep=3 --tries=3 --max-time=3600 --timeout=1800`) handling heavy asynchronous/long-running tasks.
- **Scheduled Maintenance (`routes/console.php`)**: Laravel Scheduler executes `php artisan eec:backup` daily at `config('backup.schedule.time', '01:30')` with `withoutOverlapping()` and `onOneServer()`.
- **Storage Partitioning**: Uploaded station documents, basin boundaries, raw Excel workbooks, transformed staging artifacts (`validation.json`, `staged.jsonl`), and temporary GeoJSON report outputs reside on Laravel's private `local` disk (`storage/app/private`), never directly exposed over HTTP.

---

## 4. Actors, Roles & RBAC Binding Matrix

### 4.1 System Actors

| Actor / Role | Seeded / Classification | Primary Responsibilities & Scope |
| :--- | :--- | :--- |
| **Unauthenticated Guest** | External Actor | May only access `/login`, `/forgot-password`, `/reset-password/{token}`, and `/up` health check. Self-registration does not exist. |
| **Super Admin** | Seeded Role (Locked) | Holds full application-level bypass (`Gate::before`) across all 35 permissions. Only role authorized to create, assign, edit, or deactivate Super Admin accounts. Cannot be modified or deleted via UI/API. |
| **System Administrator** | Seeded Role (`16` perms) | Manages user accounts, roles/permissions (within own granted scope), system settings, activity logs, and view-only basin/station/data/report access plus restricted report flag. *(See Section 9.3 regarding `export reports`)* |
| **Basin Manager** | Seeded Role (`14` perms) | Full CRUD and boundary import over Basins and Sub-basins; read access to Dashboard, GIS Map, Stations, Hydrological Data, and Reports. |
| **GIS Officer** | Seeded Role (`8` perms) | Manages GIS map layers (`national_boundary`, `rivers`, `lakes`) and imports basin boundaries; read access to Dashboard, Basins, Sub-basins, GIS Map, and Stations. |
| **Data Manager** | Seeded Role (`16` perms) | Creates/edits Monitoring Stations; uploads, transforms, approves, deletes, and exports Hydrological Data batches; generates reports and holds `export restricted reports`. *(Cannot delete stations; see Section 9.3 regarding `export reports`)* |
| **Data Analyst** | Seeded Role (`11` perms) | Analyzes and generates hydrological reports, exports raw/transformed Excel data (`export data`), and exports both standard (`export reports`) and provisional/restricted reports (`export restricted reports`). Read-only on registry and GIS. |
| **Viewer** | Seeded Role (`7` perms) | Strictly read-only access to Dashboard, Basins, Sub-basins, GIS Map, Stations, Hydrological Data views, and Reports views. Cannot upload, mutate, or export. |
| **Custom Role** | Runtime Role (Up to 50) | Dynamic roles created by authorized administrators; start with 0 permissions and may only receive permissions held by the assigning administrator (unless Super Admin). |
| **System Scheduler / CLI Admin** | Non-Human Actor | Executes scheduled CLI jobs (`eec:backup`) and maintenance checks (`gis:basemap-key`) at OS/CLI level. |

### 4.2 Authoritative 35-Permission RBAC Matrix (`config/access.php`)

Legend: `✓` = Explicitly granted in `config/access.php`; `★` = Granted via `Gate::before` (`Super Admin` wildcard `*`); `—` = Not granted.

| Group | Permission Key | Super Admin | System Admin | Basin Manager | GIS Officer | Data Manager | Data Analyst | Viewer |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Dashboard** | `view dashboard` | ★ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Basin** | `view basins` | ★ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Basin** | `create basins` | ★ | — | ✓ | — | — | — | — |
| **Basin** | `edit basins` | ★ | — | ✓ | — | — | — | — |
| **Basin** | `delete basins` | ★ | — | ✓ | — | — | — | — |
| **Basin** | `import basin boundaries` | ★ | — | ✓ | ✓ | — | — | — |
| **Sub-basin** | `view sub-basins` | ★ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Sub-basin** | `create sub-basins` | ★ | — | ✓ | — | — | — | — |
| **Sub-basin** | `edit sub-basins` | ★ | — | ✓ | — | — | — | — |
| **Sub-basin** | `delete sub-basins` | ★ | — | ✓ | — | — | — | — |
| **GIS** | `view map` | ★ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **GIS** | `manage map layers` | ★ | — | — | ✓ | — | — | — |
| **GIS** | `manage geographic boundaries` | ★ | — | — | ✓ | — | — | — |
| **Stations** | `view stations` | ★ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| **Stations** | `create stations` | ★ | — | — | — | ✓ | — | — |
| **Stations** | `edit stations` | ★ | — | — | — | ✓ | — | — |
| **Stations** | `delete stations` | ★ | — | — | — | — | — | — |
| **Data** | `view data` | ★ | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| **Data** | `upload data` | ★ | — | — | — | ✓ | — | — |
| **Data** | `transform data` | ★ | — | — | — | ✓ | — | — |
| **Data** | `approve data` | ★ | — | — | — | ✓ | — | — |
| **Data** | `delete data` | ★ | — | — | — | ✓ | — | — |
| **Data** | `export data` | ★ | — | — | — | ✓ | ✓ | — |
| **Reports** | `view reports` | ★ | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| **Reports** | `generate reports` | ★ | — | — | — | ✓ | ✓ | — |
| **Reports** | `export reports` | ★ | — | — | — | — | ✓ | — |
| **Reports** | `export restricted reports` | ★ | ✓ | — | — | ✓ | ✓ | — |
| **Users** | `view users` | ★ | ✓ | — | — | — | — | — |
| **Users** | `create users` | ★ | ✓ | — | — | — | — | — |
| **Users** | `edit users` | ★ | ✓ | — | — | — | — | — |
| **Users** | `deactivate users` | ★ | ✓ | — | — | — | — | — |
| **Users** | `assign roles` | ★ | ✓ | — | — | — | — | — |
| **System** | `manage settings` | ★ | ✓ | — | — | — | — | — |
| **System** | `view activity logs` | ★ | ✓ | — | — | — | — | — |
| **System** | `manage permissions` | ★ | ✓ | — | — | — | — | — |
| **Total Granted** | **35 Unique Permissions** | **35 (Bypass)** | **16** | **14** | **8** | **16** | **11** | **7** |

### 4.3 Binding Authorization Governance Rules
1. **Privilege Escalation Prevention (`RoleAdministrationService`, `UserAccountService`)**:
   - Non-`Super Admin` actors cannot view, assign, create, edit, or deactivate `Super Admin` role assignments or accounts holding `Super Admin`.
   - When modifying role permissions, a non-`Super Admin` cannot add or retain permissions outside their own effective permission set.
   - An administrator cannot revoke `manage permissions` from a role they currently hold (`RoleController`).
2. **Account Continuity Protections**:
   - No user may deactivate their own account.
   - The system MUST block deactivation of the final active `Super Admin` user.
   - A role with one or more assigned users MUST NOT be deleted.
   - Non-`Super Admin` users are bounded by a system limit of `50` custom/modifiable roles (`config/access.php` / `RoleAdministrationService`).

---

## 5. Functional Requirements

### FR-01: Authentication, Session Lifecycle & Account Profile
- **FR-01.1 Login & Throttling**: `POST /login` (`LoginRequest`, `AuthenticatedSessionController`) MUST authenticate active users by `email` and `password`. Failed attempts are rate-limited to `5` attempts per minute keyed by `lowercase(email)|ip`. Inactive accounts (`is_active === false`) MUST be rejected at login and increment the throttle counter.
- **FR-01.2 Per-Request Active Session Enforcement**: `EnsureUserIsActive` middleware runs on all authenticated web and Sanctum API routes (`/api/v1/me`). If an active user is deactivated mid-session, their next request MUST immediately log them out, invalidate the session, regenerate the CSRF token, and redirect to `/login` with an error message (or return HTTP `403` for API requests).
- **FR-01.3 Password Reset & No Public Signup**: `routes/auth.php` exposes forgot-password (`POST /forgot-password`) and token reset (`POST /reset-password`) for existing users. No `/register` route is permitted.
- **FR-01.4 Root Redirects**: `GET /` redirects authenticated users to `/dashboard` and guests to `/login`.
- **FR-01.5 Account Self-Service**: Authenticated users MAY update their profile (`/settings/profile`), change their password requiring current password verification (`/settings/password`), and toggle light/dark appearance (`/settings/appearance`). Users with `Super Admin` / email verification rules follow standard Breeze verification hooks.

### FR-02: Executive Dashboard & Phase Visibility
- **FR-02.1 Operational Summary (`/dashboard`)**: Requires `view dashboard`. Displays live database counts for registered basins, sub-basins, monitoring stations, Excel import batches, stored hydrological observations, unresolved data quality issues, and recent workbook uploads.
- **FR-02.2 Navigation Guardrails**: Sidebar navigation dynamically hides routes without matching permissions and displays Phase 9 roadmap links (`/records`, `/quality-control`) in a locked non-navigable state until implemented.

### FR-03: Basin & Sub-Basin Registry Management
- **FR-03.1 Basin CRUD (`/basins/*`)**:
  - Requires `view basins` (index/show), `create basins` (create/store), `edit basins` (edit/update/restore), and `delete basins` (destroy).
  - **Code Uniqueness & Normalization**: `code` (`max:20`) MUST be automatically uppercased and unique across ALL rows in `basins`, including soft-deleted rows (`deleted_at IS NOT NULL`).
  - **Verification Gate**: Setting `data_status = 'verified'` MUST fail validation unless `area_km2`, `centroid_lat`, and `centroid_lng` are all provided and non-null.
  - **Deletion Guard & Recovery**: `DELETE /basins/{basin}` MUST fail cleanly if any child `sub_basins` or `monitoring_stations` exist. Deleted basins MAY be restored via `POST /basins/{basin}/restore`.
- **FR-03.2 Sub-Basin CRUD (`/sub-basins/*`)**:
  - Mirrors Basin authorization (`view sub-basins`, `create sub-basins`, `edit sub-basins`, `delete sub-basins`) and uppercase unique `code` validation (including soft-deleted rows), parent `basin_id` requirement, `verified` completeness gate (`area_km2`, `centroid_lat`, `centroid_lng`), deletion block if child stations exist, and soft-delete restore (`POST /sub-basins/{subBasin}/restore`).
- **FR-03.3 Basin Boundary Import (`POST /basins/{basin}/boundary`)**:
  - Requires `import basin boundaries`.
  - `ImportBoundaryRequest` + `GeoJsonConverter` MUST validate: file extension in `.geojson,.json,.txt`, size `<= 20 MB` (`20480 KB`), valid GeoJSON `Polygon` or `MultiPolygon` (or single-feature `FeatureCollection` / `Feature`), max `20,000` coordinate positions, max `500` rings, closed linear rings (`>= 4` positions with first == last), and WGS84 coordinate bounds (`lng -180..180`, `lat -90..90`).
  - Accepted geometries are persisted as versioned `basin_boundaries` (SRID `4326`) and mirrored into `basins.boundary` when marked `is_primary = true`.
- **FR-03.4 Supporting Documents (`POST/GET/DELETE /basins/{basin}/documents/*`)**:
  - Permitted extensions: `pdf,doc,docx,xls,xlsx,csv,txt,geojson,zip,png,jpg,jpeg`, max size `10 MB` (`10240 KB`), stored on private `local` disk, streamed for download with `delete` restricted to `edit basins`.

### FR-04: Monitoring Station Registry & Batch Station Import
- **FR-04.1 Station CRUD & Classification (`/stations/*`)**:
  - Requires `view stations`, `create stations`, `edit stations`, `delete stations`.
  - Supported `station_type` values (7 categories backed by `station_categories`): `river_gauge`, `rainfall`, `meteorological`, `water_quality`, `reservoir`, `spring`, `other`.
  - Supported `station_class` values (5 network classes in `config/stations.php`): `synoptic`, `principal`, `ordinary`, `precipitation`, `other`.
  - `basin_id` is nullable (stations may exist unassigned prior to spatial attribution).
  - Setting `data_status = 'verified'` MUST require both `latitude` and `longitude`.
  - Parameter bindings are stored via pivot `station_parameters` with associated measurement units, active status, sensor reference, depth, and start/end dates.
  - Station supporting documents follow the same `10 MB` private `local` disk contract (`StoreStationDocumentRequest`).
- **FR-04.2 Batch Station Registry Import (`/stations/import/*`)**:
  - Requires `create stations`.
  - Accepts `.xlsx`, `.xls`, `.csv` up to `20 MB` and `20,000` data rows (`config/stations.php`).
  - Stages normalized rows into NDJSON (`station-imports/{uuid}/staged.jsonl`) tracked by `station_import_batches`.
  - **Coordinate Transformation (`CoordinateTransformer`)**: Supports explicit WGS84 decimal degrees (`degrees`), UTM projected coordinates (`projected`, default UTM Zone `37N` / `39°E` on WGS84 ellipsoid series expansion), or `auto` detection (`looksProjected`). `resolveAxes` validates normalized coordinates against Ethiopia spatial bounds (`latitude 3.0..15.5`, `longitude 32.5..48.5`).
  - **Duplicate Detection**: Flags both within-file duplicates (`DUPLICATE_IN_FILE`) and matches against existing stations sharing lowercase normalized name within `1,000` meters (`duplicate_distance_m = 1000`, `distanceMetres` Haversine check) or matching existing `code`. Persists up to `2,000` row issues per batch.
  - **Transactional Commit**: Commits all `ready` rows inside a single DB transaction in chunks of `200`, attaches selected default parameters in chunks of `400`, logs `stations.imported` audit event, and marks batch `imported`.

### FR-05: Interactive Web-GIS Map & Geospatial Features
- **FR-05.1 Map Workspace (`/gis`)**: Requires `view map`. Initializes Leaflet map (`leaflet.markercluster`, `react-leaflet`) centered at Ethiopia (`lat 9.145`, `lng 40.489673`, default zoom `6`, GIS interactive `min_zoom: 3`, `max_zoom: 18` via `GisController`).
- **FR-05.2 Basemap Switching & Runtime Verification (`BasemapRegistry`, `CheckBasemapKey`)**:
  - Unconditionally available providers: **Terrain** (`Esri World_Topo_Map`), **Satellite** (`Esri World_Imagery`), **Streets** (`OpenStreetMap`).
  - Optional CARTO styles (**Light** `light_all`, **Dark** `dark_all`, **Voyager** `rastertiles/voyager`) are ONLY exposed to `/gis` when `CARTO_BASEMAPS_KEY` is configured and passes byte-comparison validation (`php artisan gis:basemap-key` compares tile payload against Esri/OSM fallback watermarks).
- **FR-05.3 Vector Layers & Simplification (`/gis/data/{layer}`)**:
  - Active vector layers: `basins`, `sub_basins` (alias `sub-basins`), `watersheds`, `national_boundary`, `rivers`, `lakes`, `stations`. Planned raster layers (`rainfall`, `temperature`, `elevation`) report `available: false` and remain inactive.
  - `GeoJsonSimplifier` performs iterative Douglas–Peucker geometry simplification in PHP with configurable tolerance clamped to `0.0..0.05` (default `0.0015`; `/gis` overview loads at `0.01`, detail overlay at `0.0015`).
  - Geographic search endpoint `GET /gis/data/search` searches registered spatial entities for quick map zoom-to-feature.
- **FR-05.4 Vector Feature Layer Ingestion (`/gis/features/*`)**:
  - Requires `manage map layers` or `manage geographic boundaries`.
  - Supports importing GeoJSON files into `national_boundary` (single Polygon/MultiPolygon), `rivers` (LineString/MultiLineString), and `lakes` (Polygon/MultiPolygon).
  - `GeoFeatureImportService` + `GeoJsonFeatureReader` reject Shapefile/KML formats, enforce `<= 5,000` features, `<= 20,000` coordinate positions, `EPSG:4326` / `CRS84` CRS only, non-zero ring area for polygons, and compute SHA-256 `content_hash` to block duplicate file re-imports.
- **FR-05.5 Station Rainfall & Date Filtering (`/gis/data/stations/rainfall`, `/gis/data/stations/{station}/series`)**:
  - Allows filtering map station markers by date range / single day with color-coded rainfall intensity, and renders paginated (`20` rows/page) station daily series inspection in the side panel.

### FR-06: Excel Ingestion & 5-Stage Hydrological Transformation Pipeline
- **FR-06.1 Stage 1 — Upload & Bounded Preview (`/excel/upload`, `/stations/{station}/data-imports/upload`, `/excel/batches/{batch}/preview`)**:
  - Requires `upload data` (and `view data` to browse `/excel`, `/excel/history`, and previews).
  - Accepts `.xlsx`, `.xls`, `.csv` up to dynamically configured `max_upload_kb` (`1,024..102,400 KB`, default `30,720 KB` / 30 MB).
  - Stores untouched raw workbook on private `local` disk with SHA-256 checksum tracked in `data_import_batches`.
  - Reads bounded preview grid via PhpSpreadsheet read filter (`preview_rows` `10..200`, default `40`; `preview_columns` max `60`, default `40`).
- **FR-06.2 Stage 2 — Structure Detection & Column Mapping (`/excel/batches/{batch}/mapping`)**:
  - `ExcelStructureDetectionService` auto-detects worksheet structure across 3 supported layouts:
    1. `monthly_daily_columns`: Station/Year/Month headers with days `1..31` across columns.
    2. `multi_header_matrix`: Multi-row hierarchical headers mapping parameters/stations/dates.
    3. `daily_series`: Row-wise observation records (`date`, `station`, `parameter`, `value`).
  - Users with `transform data` configure explicit sheet selection, layout choice, parameter mapping, station mapping, and date/header row offsets via `SaveExcelMappingRequest`.
- **FR-06.3 Stage 3 — Deterministic Cell Classification & Transformation (`/excel/batches/{batch}/transform`)**:
  - Requires `transform data`.
  - **Strict Cell Classification Rules (`ExcelTransformationService`)**:
    - `valid`: Finite numeric values, explicitly INCLUDING numeric `0` (zero rainfall/flow MUST remain `0`).
    - `missing`: `null`, empty string `''`, hyphen `-`, em-dash `—`, `'na'`, `'n/a'` (case-insensitive). Missing cells MUST NEVER be coerced to `0`.
    - `invalid`: Excel formulas (`=...`, EXCEPT single-cell matrix reference `=A1` resolved in `daily_series`), non-numeric text, or invalid calendar dates (e.g., Feb 30, month `> 12`).
- **FR-06.4 Stage 4 — Domain Validation & Source Comparison (`/excel/batches/{batch}/validate`, `/excel/batches/{batch}/compare`)**:
  - Requires `transform data`.
  - Validates: negative rainfall values (`NEGATIVE_RAINFALL`), unmapped/unknown parameters, station scope mismatches on station-scoped uploads, out-of-range coordinates, and intra-file duplicates (`DUPLICATE_OBSERVATION` on `station|date|parameter`).
  - Persists up to `5,000` row errors in `data_import_errors`, full validation payload in private `validation.json`, and summarized issues in `data_quality_issues` (`missing`, `duplicate`, `other`).
  - `ExcelComparisonService` displays side-by-side transformed output vs. original source spreadsheet cells.
- **FR-06.5 Stage 5 — Atomic Observation Import, Exports & Batch Deletion (`/excel/batches/{batch}/import`)**:
  - **Import**: Requires `approve data`. Optionally provisions opted-in unregistered stations inside the transaction and automatically resolves parent `sub_basin_id` using spatial `ST_Contains` when omitted.
  - Inserts `valid` transformed rows into `hydrological_observations` in chunks of `500` (configurable `100..5000`) using `insertOrIgnore` protected by unique key `idx_obs_unique_series` (`monitoring_station_id`, `parameter_id`, `measured_at`, `series_no`), defaulting `series_no = 1`, `record_type = 'observed'`, `quality_status = 'approved'`, and timestamping daily records to `09:00` Ethiopia local time (`Africa/Addis_Ababa`) normalized to UTC.
  - **Exports (`export data`)**: Downloads Transformed `.xlsx`, Column-based Matrix `.xlsx` (enforcing Excel's max `16,381` period columns limit), Validation Errors `.csv`, and Batch Stations `.geojson`.
  - **Cascading Deletion (`DELETE /excel/batches/{batch}`, `delete data`)**: `ExcelImportBatchDeletionService` deletes the batch record, its `data_import_errors`, `data_quality_issues`, all `hydrological_observations` linked to `data_import_batch_id`, and all private batch storage files, **while preserving any created Monitoring Stations**.

### FR-07: Per-Station Upload Comparison
- **FR-07.1 Cross-Batch Station Comparison (`GET /stations/{station}/compare`)**: Requires `view data` + `view stations`. Allows selecting two transformed import batches linked to the same station and aligning observations side-by-side by observation date to detect discrepancies before or after import (`StationDataComparisonService`).

### FR-08: Hydrological Reports, Analytics & Restricted Exports
- **FR-08.1 Reports Hub (`/reports`)**: Requires `view reports`. Links to multi-dimensional Analysis, Basin Reports, and Station Reports.
- **FR-08.2 Parameter-Profile-Aware Aggregation (`ParameterProfile`)**:
  - Accumulating parameters (`value_type` in `daily_total`, `monthly_total`, `annual_total`, e.g., Rainfall `rainfall`, Sunshine Duration `sunshine_duration`) compute cumulative **SUM** totals alongside mean, min, and max.
  - State/rate parameters (`value_type` in `instantaneous`, `daily_mean`, e.g., Temperature, Relative Humidity, Wind Speed, Streamflow, Water Level) compute **AVG**, **MIN**, and **MAX**, explicitly reporting `'Not applicable'` for cumulative totals.
- **FR-08.3 Multi-Series Analysis (`/reports/analysis`)**:
  - Requires `view reports`. Provides 5 interactive visualizations capped for responsiveness: Time Series (`daily`, `monthly`, or `annual` resolution, max `1,500` points), Seasonal Monthly Profile (Jan–Dec climatology), Distribution Histogram (`12` equal-width bins), Station Comparison (top `15` stations by observation count), and Basin Comparison.
  - **Quality Filter Enforcement (`AnalysisFilterRequest`)**: Defaults strictly to `quality_status = 'approved'`. Selecting `'all'` (including `pending`, `flagged`, `rejected`) requires `generate reports`.
- **FR-08.4 Basin & Station Reports (`/reports/basins/{basin}`, `/reports/stations/{station}`)**:
  - Requires `view reports`. Summarizes hydrological coverage, station availability, parameter summaries, data quality breakdowns, and station-specific rainfall annual/monthly profiles (`StationRainfallReport.jsx`).
- **FR-08.5 Report Exports & Dual-Permission Guard (`/reports/*/export`)**:
  - Route middleware requires `export reports`.
  - Additionally, controller/service logic MUST return HTTP `403` if the requested export scope is `'all'` or the target basin/station contains non-approved provisional records (`pending`, `flagged`, `rejected`) AND the user lacks `export restricted reports`.
  - Supported formats: **CSV** (with UTF-8 BOM `\xEF\xBB\xBF` for Excel compatibility), **XLSX** (PhpSpreadsheet), **PDF** (custom dependency-free `PdfDocument` generating A4 landscape Helvetica documents), and **GeoJSON** (`CRS84`, written to `storage/app/private/reports` and served via `deleteFileAfterSend`).

### FR-09: User & Role Administration
- **FR-09.1 User Management (`/users/*`)**: Requires `view users`, `create users`, `edit users`, `deactivate users`, `assign roles`. Supports search/filter, user creation with immediate role assignment, activation/deactivation toggles, and admin password resets.
- **FR-09.2 Role & Permission Management (`/access-control/roles/*`)**: Requires `manage permissions`. Lists all roles with user counts and grouped permission totals, allows creating roles (`CreateRoleForm`), editing non-locked role permissions grouped across 9 functional categories (`Grant all` / `Clear group`), and deleting empty custom roles.

### FR-10: System Settings & Reference Catalogues
- **FR-10.1 System Settings (`/settings/system/*`)**: Requires `manage settings`. Manages 4 persistent setting groups cached for `3,600` seconds under `eec.system-settings` and applied dynamically at boot (`SystemSettingService::apply()`):
  1. **Branding**: `app_name`, `organisation`, `support_email`.
  2. **Geographic Defaults**: `map_center_lat`, `map_center_lng`, `map_zoom`, `default_basemap`.
  3. **Import Limits**: `max_upload_kb` (`1,024..102,400`), `preview_rows` (`10..200`), `import_chunk` (`100..5,000`).
  4. **Quality Targets**: `approved_target_percent` (`50..100`), `missing_warning_percent` (`0..100`).
- **FR-10.2 Parameters & Measurement Units CRUD**:
  - Managed under System Settings (`manage settings`).
  - `Parameter`: once created, `value_type` MUST remain immutable (`SystemSettingsController:134`). Parameters with linked `hydrological_observations` cannot be deleted.
  - `MeasurementUnit`: units referenced by parameters or observations cannot be deleted.

### FR-11: Audit Trail & Activity Logs
- **FR-11.1 Automatic Model & Auth Auditing (`AuditableObserver`, `AppServiceProvider`, `ActivityLogger`)**:
  - Automatically records `created`, `updated`, `deleted`, and `restored` lifecycle events for: `Basin`, `SubBasin`, `MonitoringStation`, `Parameter`, `MeasurementUnit`, `Document`, and `DataImportBatch`.
  - Records authentication `auth.login` and `auth.logout` events and domain workflow actions (e.g., `stations.imported`, user/role changes, system setting updates).
  - **Secret Redaction**: ActivityLogger MUST strip/redact values for the 9 sensitive keys: `password`, `password_confirmation`, `current_password`, `remember_token`, `api_token`, `token`, `secret`, `key`, `authorization`.
- **FR-11.2 Activity Log Viewer (`/activity-logs`)**: Requires `view activity logs`. Supports filtering by action, actor, date range, and subject metadata.

### FR-12: Automated Backup & External API
- **FR-12.1 Backup CLI & Retention (`RunBackup`, `php artisan eec:backup`)**:
  - Supports `--keep=` (defaults to `BACKUP_RETENTION_DAYS` / `30` days) and `--prune-only`.
  - Executes `mysqldump --single-transaction --quick --skip-lock-tables --routines --default-character-set=utf8mb4` passing the database password safely via `MYSQL_PWD` environment variable (never exposed in process arguments).
  - Archives `storage/app/private` and `storage/app/public` into timestamped ZIP archive(s) and prunes archives older than retention window.
- **FR-12.2 Authenticated Introspection Endpoint (`GET /api/v1/me`)**:
  - Guarded by `auth:sanctum` and `EnsureUserIsActive`; returns active user identity, roles, and resolved permissions JSON.

---

## 6. External & Internal Interface Contracts

### 6.1 Primary Web & JSON Route Contracts
*(All routes require `auth` + `EnsureUserIsActive` unless marked Public/Guest; CSRF token validation applies to all state-changing web routes.)*

| Domain | Endpoints (Methods & Paths) | Required Permission Middleware / Guard |
| :--- | :--- | :--- |
| **Public / Auth** | `GET /up`, `GET /login`, `POST /login`, `GET/POST /forgot-password`, `GET/POST /reset-password` | Public / `guest` |
| **Account & Dash** | `POST /logout`, `GET /dashboard`, `GET/PATCH /settings/profile`, `PUT /settings/password`, `PATCH /settings/appearance` | `auth` (+ `view dashboard` for `/dashboard`) |
| **Basins** | `GET/POST /basins`, `GET /basins/{basin}`, `GET/PATCH/DELETE /basins/{basin}`, `POST /basins/{basin}/restore`, `POST /basins/{basin}/boundary`, `POST/GET/DELETE /basins/{basin}/documents/*` | `view basins`, `create basins`, `edit basins`, `delete basins`, `import basin boundaries` |
| **Sub-Basins** | `GET/POST /sub-basins`, `GET/PATCH/DELETE /sub-basins/{subBasin}`, `POST /sub-basins/{subBasin}/restore`, `POST/GET/DELETE /sub-basins/{subBasin}/documents/*` | `view sub-basins`, `create sub-basins`, `edit sub-basins`, `delete sub-basins` |
| **Stations** | `GET/POST /stations`, `GET/PATCH/DELETE /stations/{station}`, `POST/GET/DELETE /stations/{station}/documents/*`, `GET /stations/{station}/compare` | `view stations`, `create stations`, `edit stations`, `delete stations` (+ `view data` on compare) |
| **Station Import** | `GET /stations/import`, `POST /stations/import`, `GET /stations/import/{batch}`, `POST /stations/import/{batch}/preview`, `POST /stations/import/{batch}/commit` | `create stations` |
| **GIS & Vectors** | `GET /gis`, `GET /gis/data/{layer}`, `GET /gis/data/search`, `GET /gis/data/stations/rainfall`, `GET /gis/data/stations/{station}/series`, `POST /gis/features/{layer}`, `DELETE /gis/features/{layer}/{feature}` | `view map`; feature write/delete requires `manage map layers` or `manage geographic boundaries` |
| **Excel Pipeline** | `GET /excel`, `/excel/history`, `GET/POST /excel/upload`, `POST /stations/{station}/data-imports/upload`, `/excel/batches/{batch}/preview`, `GET/POST .../mapping`, `.../transform`, `.../validate`, `.../compare`, `.../import`, `.../export/*`, `DELETE /excel/batches/{batch}` | `view data`, `upload data`, `transform data`, `approve data`, `export data`, `delete data` |
| **Reports** | `GET /reports`, `GET /reports/analysis`, `GET /reports/basins/{basin}`, `GET /reports/stations/{station}`, `GET /reports/*/export` | `view reports`; exports require `export reports` (+ `export restricted reports` if non-approved included) |
| **Administration** | `Resource /users/*`, `POST /users/{user}/reset-password`, `POST /users/{user}/toggle-active`, `Resource /access-control/roles/*`, `GET /activity-logs`, `GET/PUT /settings/system`, Parameters & Units CRUD | `view/create/edit/deactivate users`, `assign roles`, `manage permissions`, `view activity logs`, `manage settings` |
| **Sanctum API** | `GET /api/v1/me` | `auth:sanctum` + `EnsureUserIsActive` |

### 6.2 Artisans CLI Contracts
- `php artisan eec:backup [--keep=30] [--prune-only]` — Executes consistent MariaDB/MySQL dump + private/public asset ZIP archive + aged backup pruning.
- `php artisan gis:basemap-key` — Executes live tile-probe byte comparison to verify whether `CARTO_BASEMAPS_KEY` yields valid CARTO tiles prior to exposing CARTO layers in GIS.

---

## 7. Data Architecture & Seeded Baseline Contract

### 7.1 Database Schema Overview (`32` Migrations)
- **Identity & RBAC**: `users` (`is_active`, `deactivated_at`), `password_reset_tokens`, `sessions`, `personal_access_tokens`, Spatie `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`.
- **Geography & Spatial Registry**: `basins` (SRID 4326 `boundary`), `basin_boundaries` (versioned authoritative polygons + `is_primary`), `sub_basins` (SRID 4326 `boundary`), `watersheds` (hierarchical `parent_id`, SRID 4326 `boundary`), `geo_features` (`national_boundary`, `rivers`, `lakes` + `content_hash`), `basin_user_assignments` (Phase 2 readiness hook).
- **Station & Master Catalogues**: `data_sources`, `measurement_units`, `parameters` (`value_type` enum/category), `station_categories`, `monitoring_stations` (SRID 4326 `location`, `latitude`/`longitude`, `station_type`, `station_class`), `station_parameters` (sensor/unit/date range pivot).
- **Hydrological Ingestion & Observations**: `station_import_batches`, `station_import_errors`, `data_import_batches` (stage, mapping/summary/validation/comparison/station_map JSON), `data_import_errors`, `data_quality_issues`, `hydrological_observations` (composite unique `idx_obs_unique_series` on `monitoring_station_id, parameter_id, measured_at, series_no`).
- **Documents & Governance**: `documents` (polymorphic `documentable`), `system_settings`, `activity_logs` (polymorphic subject & causer), `cache`, `jobs`, `failed_jobs`.

### 7.2 Seeded Initial Data Contract (`DatabaseSeeder`)
- **Measurement Units (`7`)**: `mm`, `m`, `degc` (°C), `pct` (%), `mps` (m/s), `hr` (h), `m3s` (m³/s).
- **Parameters (`7`)**: `rainfall` (`daily_total`, mm), `temperature` (`instantaneous`, °C), `relative_humidity` (`instantaneous`, %), `wind_speed` (`instantaneous`, m/s), `sunshine_duration` (`daily_total`, h), `streamflow` (`instantaneous`, m³/s), `water_level` (`instantaneous`, m).
- **Hydrological Basins (`12`)**: `BH-01` Abbay through `BH-12` Mereb.
- **Sub-Basins (`25`)**: Seeded across major basins (`SubBasinSeeder`).
- **Station Categories (`7`) & Monitoring Stations (`61`)**: Seeded national baseline stations (`StationCategorySeeder`, `MonitoringStationSeeder`).
- **Roles (`7`) & Permissions (`35`)**: Provisioned via `RolePermissionSeeder` from `config/access.php`.
- **Demonstration User Accounts (`7`, Local Environment Only)**: `UserSeeder` provisions one demo user per role (all with initial password `Password@123`) and explicitly aborts outside `app()->environment('local')`.

---

## 8. Non-Functional Requirements

| ID | Category | Binding Requirement |
| :--- | :--- | :--- |
| **NFR-01** | **Security & Privacy** | Sessions MUST use the `database` driver with `120`-minute lifetime, `http_only = true`, and `same_site = lax`. Nine secret/credential fields MUST be scrubbed before persisting `activity_logs`. Uploaded files and exported GeoJSON intermediates MUST live exclusively on private disk outside public webroot. |
| **NFR-02** | **Data Integrity** | Numeric zero (`0`) MUST always persist as valid observational measurement; `null`, empty string, `-`, `—`, `na`, `n/a` MUST map to `missing` and never default to `0`. Duplicate observations matching `(monitoring_station_id, parameter_id, measured_at, series_no)` MUST be safely ignored via `insertOrIgnore` without corrupting existing records. |
| **NFR-03** | **Throughput & Resource Bounds** | Uploads bounded to `20 MB` (boundaries/station registries), `10 MB` (documents), `30 MB` default / `100 MB` configurable ceiling (Excel workbooks). Preview reads capped at `10..200` rows x `60` columns. Geometries bounded to `20,000` positions (`500` rings, `5,000` vector features). Matrix exports bounded to `16,381` period columns. Analysis time series capped at `1,500` points. Supervisor queues run 2 workers with `1,800s` job timeout. |
| **NFR-04** | **Backup & Recovery** | Automated backup runs daily at `01:30` without server/process overlap, uses `--single-transaction` non-locking UTF-8mb4 dump via `MYSQL_PWD`, zips private/public storage, and retains `30` days (`BACKUP_RETENTION_DAYS`). |
| **NFR-05** | **Spatial & Temporal Precision** | Geospatial storage MUST enforce `EPSG:4326` / `CRS84`. Ethiopia bounding checks apply `3.0–15.5°N`, `32.5–48.5°E` when resolving projected/axis coordinates. Daily Excel imports default timestamps to `09:00 Africa/Addis_Ababa` stored consistently under UTC application timezone configuration. |
| **NFR-06** | **Maintainability & Testing** | Application styling conforms to Laravel Pint; test coverage runs on Pest 3; all permissions and defaults remain configuration-driven (`config/access.php`, `config/settings.php`). |

---

## 9. Observed Code-vs-Documentation Drift & Known Gaps

During codebase verification, the following exact discrepancies and pending gaps were confirmed and MUST be tracked before final Phase 9 handover:

1. **Stale `config/eec.php` Module Status Flags**: `config/eec.php` (lines 91–116) lists `stations`, `records`, and `quality` as `status => 'planned'`, whereas full Monitoring Stations CRUD, batch station import, and station comparison are live and marked `available: true` in `resources/js/Utils/navigation.js`. Only `/records` and `/quality-control` remain Phase 9 planned items.
2. **Stale `docs/API.md` Route Inventory**: `docs/API.md` omits `/gis/data/watersheds`, `/gis/data/stations/rainfall`, `/gis/data/stations/{station}/series`, `/gis/features/*`, `/stations/import/*`, `/stations/{station}/data-imports/upload`, `/stations/{station}/compare`, and `/api/v1/me`. Additionally, `docs/API.md` cites `/gis/data/features` (actual route: `/gis/features/{layer}` / `/gis/data/{layer}`) and `/gis/search` (actual route: `/gis/data/search`).
3. **Report Export Permission Split (`config/access.php`)**: `System Administrator` and `Data Manager` hold `export restricted reports` WITHOUT `export reports`. Because `/reports/*/export` routes require `permission:export reports` middleware, both roles receive `403 Forbidden` when downloading reports unless `export reports` is explicitly granted.
4. **Basin `annual_runoff` Schema vs. Mass-Assignment Gap**: Migration `2026_11_22_1200` added `annual_runoff` to `basins` and `BasinController` includes it in `Show`/`Edit` payloads, but `annual_runoff` is absent from `Basin::$fillable` and `BasinRequest` validation rules, so user edits cannot persist `annual_runoff`.
5. **Station Batch Import Spatial Column Gap**: `StationRegistryImporter::commit()` bulk-inserts `latitude` and `longitude` into `monitoring_stations` via `DB::table('monitoring_stations')->insert($chunk)` without populating the spatial `location` `POINT` column.
6. **Per-Basin Policy Hook Inactive**: Table `basin_user_assignments` exists in schema and `Basin` / `User` models, but `BasinPolicy` and `MonitoringStationPolicy` currently authorize purely via global permissions without row-level basin filtering.
7. **Legacy Breeze Artifacts**: Unused TypeScript pages (`resources/js/Pages/dashboard.tsx`, `Auth/*.tsx`, `Settings/*.tsx`) and unloaded `routes/settings.php` remain in the repository alongside active `.jsx` Inertia pages and `routes/web.php`.
8. **Organization Default Setting**: `config/settings.php` (`eec.organisation`) still defaults to `'Ethiopian Electric Corporation'` in code; update via System Settings (`/settings/system`) or configuration to **`Ethiopian Engineering Corporation`** prior to production launch.
