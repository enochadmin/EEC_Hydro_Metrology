# Business Blueprint Document (BBD)
## EEC Basin & Hydrological Data Management System (`EEC-BHDMS`)

| Document Attribute | Value |
| :--- | :--- |
| **Document ID** | `EEC-BHDMS-BBD-001` |
| **Legal Organization** | **Ethiopian Engineering Corporation (EEC)** |
| **System Name** | EEC Basin & Hydrological Data Management System (`EEC-BHDMS`) |
| **Codebase Baseline** | `0.8.0` (`Phase 8 — Excel transformation`) |
| **Companion Specifications** | [`SOFTWARE-REQUIREMENTS-SPECIFICATION.md`](./SOFTWARE-REQUIREMENTS-SPECIFICATION.md) (`EEC-BHDMS-SRS-001`), [`UAT-TEST-SCRIPT-SIGNOFF.md`](./UAT-TEST-SCRIPT-SIGNOFF.md) (`EEC-BHDMS-UAT-001`) |
| **Document Status** | Draft Business Baseline *(Sections marked `[Business Input Required]` await institutional sign-off)* |
| **Effective Scope** | Phases 1–8 Live Operational Capabilities + Phase 9 Roadmap Transition |

---

## 1. Executive Summary & Purpose

### 1.1 Purpose of This Business Blueprint
While the **Software Requirements Specification (SRS)** defines *what the software system enforces and executes technically*, this **Business Blueprint Document (BBD)** defines **how the organization operates its hydrological, geospatial, and basin governance processes using `EEC-BHDMS`**. It aligns real-world institutional stewardship, Standard Operating Procedures (SOPs), role accountability (RACI), master data governance, fit-gap decisions, and production cutover readiness with the verified capabilities of `EEC-BHDMS v0.8.0`.

### 1.2 Open Institutional Decisions Required Before Final Lock
Code inspection confirms technical workflows and system constraints, but organizational policies outside the repository require confirmation from business stakeholders:

| Decision ID | Topic | Observed Baseline in System | Decision / Input Needed |
| :--- | :--- | :--- | :--- |
| **`BIZ-OPEN-01`** | Legal Organization Name | **Confirmed:** Legal name is **Ethiopian Engineering Corporation (EEC)**. Code default in `config/settings.php` (`eec.organisation`) currently reads `Ethiopian Electric Corporation`. | **Action:** Update System Settings (`/settings/system`) / `config/settings.php` to `Ethiopian Engineering Corporation` prior to Go-Live. |
| **`BIZ-OPEN-02`** | As-Is Legacy SOPs | Current manual spreadsheet, station logbook, and desktop GIS exchange steps are inferred rather than stored in code. | Validate/adjust the As-Is descriptions in **Section 3** against current directorate practice. |
| **`BIZ-OPEN-03`** | Departmental Mapping & SLAs | System defines 7 technical RBAC roles (`Super Admin`, `System Administrator`, `Basin Manager`, `GIS Officer`, `Data Manager`, `Data Analyst`, `Viewer`). | Assign internal job titles/directorates and target SLA turnaround windows in **Section 5**. |
| **`BIZ-OPEN-04`** | Report Export & Phase 9 Priority | `Data Manager` & `System Administrator` currently hold `export restricted reports` without `export reports`; `/records` & `/quality-control` are Phase 9 items. | Confirm whether to grant `export reports` to `Data Manager` now and confirm Phase 9 schedule (**Section 7**). |

---

## 2. Organizational Scope, Business Drivers & Success KPIs

### 2.1 Core Business Drivers
1. **Single Authoritative National Registry**: Consolidate basin boundaries, sub-basin hierarchies, watershed geometry, and meteorological/river-gauge station inventories across Ethiopia's **12 major hydrological basins** (`BH-01` Abbay through `BH-12` Mereb) into one governed repository.
2. **Elimination of Silent Spreadsheet Corruption**: Historical hydrological spreadsheets arrive in heterogeneous layouts (`monthly_daily_columns`, `multi_header_matrix`, `daily_series`) where blank cells, `-`, `na`, invalid dates (`Feb 30`), formulas, or coordinate swaps frequently corrupt downstream models. `EEC-BHDMS` prevents raw alteration and separates true zero measurements (`0`) from missing observations.
3. **Geospatial Standardization & Visual Verification**: Unify hydrological and boundary geometries under `WGS84` (`EPSG:4326` / `CRS84`), automatically normalize `UTM Zone 37N` field coordinates, and connect spatial rainfall/station telemetry on an interactive Web-GIS workspace.
4. **Auditable Governance & Institutional Continuity**: Enforce least-privilege separation of duties across **7 roles / 35 permissions**, track every registry change and authentication event with secret redaction, and protect accumulated institutional records with automated daily backups and 30-day retention pruning.

### 2.2 Measurable Business Quality Targets (`config/settings.php`)
*All thresholds below are dynamically configurable under System Settings (`manage settings`):*

| KPI / Target Area | Default Baseline Target | Configurable Range | Business Governance Owner |
| :--- | :--- | :--- | :--- |
| **Approved Observation Target** | `95%` approved observations | `50% – 100%` | Lead Hydrologist / Data Manager `[Business Input Required]` |
| **Missing Data Warning Threshold** | `20%` missing rate alert ceiling | `0% – 100%` | Data Manager / QA Lead `[Business Input Required]` |
| **Session Inactivity Security Timeout** | `120` minutes | Fixed env/config | IT / Security Administrator |
| **Disaster Recovery Backup Cadence** | Daily at `01:30`, `30`-day archive retention | Env `BACKUP_RETENTION_DAYS` | IT / Infrastructure Operations |
| **Max Workbook Upload Ceiling** | `30 MB` (`30,720 KB`) | `1 MB – 100 MB` (`1,024–102,400 KB`) | System Administrator |

---

## 3. As-Is vs. To-Be Process Comparison

> **Note:** Entries in the **As-Is (Current Legacy State)** column reflect standard engineering spreadsheet/GIS practices inferred during system design and require confirmation under **`BIZ-OPEN-02`**.

| Business Capability | As-Is (Legacy Process) `[Business Input Required]` | To-Be (`EEC-BHDMS` Implemented Process) | Business Benefit |
| :--- | :--- | :--- | :--- |
| **Basin & Boundary Governance** | Polygon files and catchment notes maintained in disconnected desktop GIS folders without centralized version or status tracking. | Centralized 12-basin / sub-basin registry with `pending`/`verified` lifecycle gates, versioned `EPSG:4326` GeoJSON polygons, supporting document storage, and recoverable soft-deletes. | Prevents accidental deletion of basins with active stations and maintains a single official geometry version. |
| **Station Onboarding** | Station lists maintained in regional spreadsheets with mixed UTM Easting/Northing and decimal degrees; duplicate stations created manually. | Guided CRUD + 4-step batch registry importer supporting automatic UTM Zone 37N (`39°E`) conversion, Ethiopia bounds verification, and `1,000 m` proximity duplicate screening. | Eliminates out-of-country coordinates, swapped Lat/Lng axes, and duplicate station records. |
| **Hydrological Data Ingestion** | Analysts manually reformat monthly cross-tabs (`Days 1–31`) and copy-paste into master sheets; blanks or hyphens occasionally become `0`. | 5-stage auditable pipeline keeps the original workbook intact, auto-detects structure, classifies `0` (`valid`) vs `-`/`na`/blank (`missing`) vs formulas (`invalid`), and commits atomically at `09:00 EAT`. | Preserves forensic source lineage and guarantees zero hydrological values are never inflated or zero-filled falsely. |
| **Verification & Upload Audit** | Re-submitted station spreadsheets manually diffed by visual inspection. | Intra-batch cell comparison (`/excel/batches/{batch}/compare`), cross-batch station date comparison (`/stations/{station}/compare`), and immutable `data_import_errors` logs. | Rapid detection of revised historical files before or after database commit. |
| **Spatial Visualization** | Static shapefile exports or manual desktop GIS overlays needed to check station rainfall coverage. | Interactive Web-GIS portal with simplified vector overlays, layer uploads (`rivers`, `lakes`, `national_boundary`), search, and date-range/single-day rainfall marker shading. | Immediate spatial decision support for non-GIS hydrologists and managers. |
| **Reporting & Distribution** | Manual Excel pivot tables where temperatures or river levels could be mistakenly summed instead of averaged. | `ParameterProfile`-driven analytics automatically summing accumulations (rainfall, sunshine) while averaging state parameters (temperature, streamflow, water level), exporting CSV/XLSX/PDF/GeoJSON with restricted-data permission checks. | Scientifically consistent institutional summaries with controlled release of provisional observations. |

---

## 4. End-to-End To-Be Business Process Flows & SOPs

```mermaid
flowchart LR
    B["BPD-01: Basin and Boundary Stewardship (Basin Mgr / GIS Officer)"] --> S["BPD-02: Station Network Onboarding (Data Manager)"]
    S --> I["BPD-03: 5-Stage Excel Ingestion (Data Manager)"]
    B --> G["BPD-04: Interactive GIS Governance (GIS Officer / Consumers)"]
    S --> G
    I --> G
    I --> R["BPD-05: Hydrological Analysis and Exports (Data Analyst / Viewers)"]
    G --> R
    SEC["BPD-06: RBAC, Audit and Daily Backup (Super Admin / System Admin / Scheduler)"] -.-> B
    SEC -.-> S
    SEC -.-> I
    SEC -.-> R
```

### `BPD-01`: River Basin, Sub-Basin & Boundary Stewardship
- **Trigger**: Creation or revision of a national basin, sub-basin catchment, or official boundary shapefile/GeoJSON.
- **Process Steps**:
  1. **Basin Manager** creates/updates record with permanently reserved uppercase `code` (`<= 20` chars) and supporting attachments (`<= 10 MB`). Initial state saves as `pending` until metrics (`area_km2`, `centroid_lat`, `centroid_lng`) exist for `verified` promotion.
  2. **GIS Officer** (or Basin Manager) uploads boundary GeoJSON (`<= 20 MB`, `Polygon`/`MultiPolygon`, `<= 20,000` positions, closed rings) and flags the official authoritative record `is_primary = true`.
  3. **Exception / Governance Rule**: Parent deletion is automatically refused while child sub-basins or stations remain linked; archived records can be restored while reserving historical codes.

### `BPD-02`: Monitoring Station Network Onboarding
- **Trigger**: Commissioning of a new meteorological, rainfall, river gauge, water quality, reservoir, or spring station, or bulk ingestion of a regional registry spreadsheet.
- **Process Steps**:
  1. **Single Entry**: **Data Manager** registers station type (7 categories), optional network class (5 classes), coordinates (required for `verified` status), parameter-unit bindings, and supporting documentation. Unattributed stations may save with `basin_id = null` until spatial assignment.
  2. **Bulk Registry Onboarding**: **Data Manager** uploads `.xlsx`/`.xls`/`.csv` (`<= 20 MB`, `<= 20,000` rows), previews `CoordinateTransformer` conversions (`auto`/`projected` UTM Zone 37N -> WGS84) inside Ethiopia bounds (`3.0–15.5°N`, `32.5–48.5°E`), resolves `DUPLICATE_IN_FILE` or `<= 1,000 m` proximity matches, and atomically commits `ready` stations.

### `BPD-03`: 5-Stage Hydrological Workbook Ingestion & Cleansing
- **Trigger**: Receipt of periodic or historical hydrological Excel/CSV sheets from field operators or regional offices.
- **Process Steps**:
  1. **Stage 1 — Immutable Upload**: **Data Manager** uploads workbook (general `/excel/upload` or station-scoped `/stations/{station}/data-imports/upload`). Untouched raw binary is checksummed (SHA-256) and stored on private disk.
  2. **Stage 2 — Structure Mapping**: Detector classifies worksheet layout (`monthly_daily_columns`, `multi_header_matrix`, or `daily_series`); **Data Manager** confirms parameter, date, and station mappings.
  3. **Stage 3 — Deterministic Transformation**: Engine normalizes daily cells while strictly preserving `0` as `valid`, classifying blank/`-`/`—`/`na` as `missing`, and flagging formulas/text/impossible dates as `invalid`.
  4. **Stage 4 — Validation & Source Comparison**: Engine checks negative rainfall (`NEGATIVE_RAINFALL`), unmapped parameters, station mismatches, and intra-file duplicates (`DUPLICATE_OBSERVATION`), persisting up to `5,000` searchable errors and `data_quality_issues`, and displays cell-by-cell comparison against the untouched source workbook.
  5. **Stage 5 — Transactional Commit / Safe Rollback**: User with `approve data` commits `valid` observations (`09:00 Africa/Addis_Ababa`, `series_no = 1`, duplicate composite timestamps safely ignored via `insertOrIgnore`), optionally creating new stations auto-linked to `sub_basins` via `ST_Contains`. If a batch must be retracted, batch deletion removes all linked observations and staging files while **retaining created stations**.

### `BPD-04`: Interactive GIS Mapping & Hydrography Layers
- **Trigger**: Spatial verification, catchment drill-down, national/river/lake overlay maintenance, or daily rainfall spatial inspection.
- **Process Steps**:
  1. **GIS Officer** uploads curated `EPSG:4326` GeoJSON overlays (`rivers`, `lakes`, `national_boundary`) validated against SHA-256 `content_hash` deduplication (`<= 5,000` features).
  2. All permitted roles inspect simplified vector overlays (`0.01` overview / `0.0015` detail tolerance), search basins/stations, switch basemaps (`Terrain`, `Satellite`, `Streets`, plus CARTO if runtime key check `gis:basemap-key` passes), and shade station markers by date-filtered rainfall totals.

### `BPD-05`: Hydrological Analysis, Reporting & Dissemination
- **Trigger**: Periodic basin assessment, station data review, or stakeholder reporting request.
- **Process Steps**:
  1. **Data Analyst** selects Parameter, Basin/Station filters, aggregation window (`daily`/`monthly`/`annual`), and quality scope (`approved` default; `all` provisional/flagged requires `generate reports`).
  2. System computes scientific summaries via `ParameterProfile` (totals for accumulations; avg/min/max with `'Not applicable'` total for state parameters) across 5 charts (`<= 1,500` time-series points).
  3. Exports render in **CSV** (UTF-8 BOM), **XLSX**, pure-PHP A4 **PDF**, or **GeoJSON (`CRS84`)**. Provisional datasets enforce dual-permission verification (`export reports` + `export restricted reports`).

### `BPD-06`: Access Governance, Auditing & Disaster Recovery
- **Trigger**: Staff onboarding/offboarding, role revisions, system threshold tuning, or automated nightly backup window.
- **Process Steps**:
  1. **System Administrator** provisions accounts (no self-signup) and custom roles (`<= 50`) without exceeding own permissions and without touching `Super Admin` accounts. Deactivated accounts terminate active sessions immediately via `EnsureUserIsActive`.
  2. **AuditableObserver** logs auth lifecycle and registry changes into `/activity-logs` while stripping 9 credential/token fields.
  3. System Scheduler executes `php artisan eec:backup` daily at `01:30` using consistent non-locking `mysqldump` (`MYSQL_PWD`) + asset ZIP archives with 30-day pruning.

---

## 5. Business Organizational Alignment & RACI Governance

### 5.1 Institutional Role Mapping *(Confirm Organizational Titles)*

| System RBAC Role | Seeded Permission Count | Functional Mandate in `EEC-BHDMS` | Mapped Institutional Title / Directorate `[Business Input Required]` | Target Operational SLA `[Business Input Required]` |
| :--- | :---: | :--- | :--- | :--- |
| **Super Admin** | All `35` (Bypass) | Break-glass governance, Super Admin lifecycle, infrastructure escalation | `[e.g., Head of ICT / Platform Owner]` | Emergency / As needed |
| **System Administrator** | `16` | User lifecycle, roles/permissions, system settings, activity log audit | `[e.g., Enterprise Systems Admin]` | `[e.g., < 1 business day]` |
| **Basin Manager** | `14` | Official basin/sub-basin master records, boundary & document stewardship | `[e.g., Basin Planning Directorate]` | `[e.g., < 3 business days]` |
| **GIS Officer** | `8` | GIS reference layers (`rivers`, `lakes`, `national_boundary`), basin polygons | `[e.g., GIS & Remote Sensing Unit]` | `[e.g., < 2 business days]` |
| **Data Manager** | `16` | Station onboarding, 5-stage Excel ingestion, validation & batch approval | `[e.g., Hydrology Data Operations]` | `[e.g., Monthly / Batch SLA]` |
| **Data Analyst** | `11` | Hydrological analytics, QA review, multi-format standard & restricted exports | `[e.g., Senior Hydrologist / Analyst]` | `[e.g., On-demand / Monthly]` |
| **Viewer** | `7` | Read-only executive/research visibility (no export/mutation rights) | `[e.g., Directorate Reviewers / External Partners]` | N/A (Read-only) |

### 5.2 Cross-Functional RACI Matrix

*(Legend: **R** = Responsible [executes work], **A** = Accountable [final owner], **C** = Consulted, **I** = Informed)*

| Business Activity | Super Admin | System Admin | Basin Mgr | GIS Officer | Data Mgr | Data Analyst | Viewer |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| User Provisioning, Deactivation & Role Policy | A | R | C | C | C | I | — |
| System Thresholds, Parameters & Measurement Units | A | R | C | — | C | C | I |
| Basin & Sub-Basin Registry Creation / Verification | I | — | A / R | C | I | I | I |
| Official Basin Boundary & National/River GIS Layers | I | — | A (Basin) | R (All GIS) | I | I | I |
| Station Registry CRUD & Batch Station Onboarding | I | — | C | C | A / R | I | I |
| 5-Stage Excel Data Upload, Cleansing & Approval | I | — | I | — | A / R | C | — |
| Hydrological Analysis & Cross-Batch Upload Compare | — | — | I | — | C | A / R | I |
| Standard & Provisional Report Export *(See GAP-01)* | A | *(Blocked)* | I | — | *(Blocked)* | R | — |
| Scheduled Database/Storage Backups & Audit Review | A | R (Logs) | — | — | — | — | — |

---

## 6. Master Data Governance Standards

| Master Data Domain | Authoritative Identifier / Standard | Binding Governance Rules Enforced by System |
| :--- | :--- | :--- |
| **Hydrological Basins (`12`)** | `BH-01` (Abbay) through `BH-12` (Mereb) | Codes auto-uppercased, globally permanent (never reused even after soft-delete); `verified` requires area & centroid coordinates. |
| **Sub-Basins (`25` seeded)** | Parent `basin_id` + uppercase `code` | Fixed parent hierarchy at creation; deletion blocked if stations exist. |
| **Monitoring Stations (`61` seeded)** | Unique `code` + 7 `station_type`s + 5 `station_class`es | `basin_id` nullable for early onboarding; `verified` requires valid WGS84 `latitude` and `longitude`; auto-matched to sub-basin via `ST_Contains` on Excel import. |
| **Coordinate Reference System** | `EPSG:4326` / `CRS84` (WGS84 Decimal Degrees) | UTM Zone 37N (`39°E`) normalized automatically during station import; Ethiopia bounds (`3.0–15.5°N`, `32.5–48.5°E`); non-GeoJSON formats (Shapefile/KML) rejected at web ingestion. |
| **Parameters (`7`) & Units (`7`)** | `rainfall` (`mm`), `temperature` (`°C`), `relative_humidity` (`%`), `wind_speed` (`m/s`), `sunshine_duration` (`h`), `streamflow` (`m³/s`), `water_level` (`m`) | `Parameter.value_type` is immutable once created (`SystemSettingsController`); referenced parameters/units cannot be deleted. |
| **Observation Integrity Key** | `(monitoring_station_id, parameter_id, measured_at, series_no)` | Daily Excel records standardize to `09:00 EAT` converted cleanly to UTC; `0` stays `valid`, missing indicators never coerce to `0`, duplicates skipped via `insertOrIgnore`. |

---

## 7. Business Fit-Gap Analysis & Resolution Roadmap

| Gap ID | Business Requirement / Expectation | Current System Fit Status | Operational Impact & Resolution Path | Priority / Target |
| :--- | :--- | :--- | :--- | :--- |
| **`GAP-01`** | **Data Manager & System Admin Report Download**: Operational data leads and system admins expect to export reports matching their `export restricted reports` grant. | **Partial Gap (`config/access.php`)** | Both roles hold `export restricted reports` without `export reports`, causing HTTP `403` on `/reports/*/export`. **Action (`BIZ-OPEN-04`)**: Grant `export reports` to `Data Manager` (and optionally `System Administrator`) or confirm strict Analyst-only export SOP. | **High** (Pre-Go-Live Decision) |
| **`GAP-02`** | **Record-Level Review & Approval Queue**: Hydrologists need a standalone UI to search individual raw observations (`/records`) and promote/reject single records (`/quality-control`). | **Future Scope (Phase 9 Locked UI)** | Navigation shows locked Phase 9 items; no backend routes exist yet. **Interim SOP**: Stage 4 workbook validation + batch rollback (`DELETE /excel/batches/{batch}`) governs quality before/after import. | **Phase 9** |
| **`GAP-03`** | **Basin-Scoped Data Isolation**: Restrict specific `Basin Manager` or `Data Manager` accounts to assigned river basins only. | **Schema Hook Only (`basin_user_assignments`)** | Table & Eloquent relationships exist, but Policies currently enforce global role permissions. **Interim Governance**: Rely on global role permissions and audit logging until Phase 9 policy rollout. | **Phase 9** |
| **`GAP-04`** | **Watershed Management & Raster GIS Maps**: Editable sub-catchment (`Watershed`) CRUD and gridded rainfall/temperature/elevation GIS overlays. | **Read-Only / Inactive (`config/gis.php`)** | Watersheds display read-only on GIS & station links; raster layers are marked `available: false`. **Interim SOP**: Manage boundaries at Basin/Sub-Basin tiers and visualize rainfall at station point level. | **Phase 9** |
| **`GAP-05`** | **Minor Attribute & Spatial Sync Gaps**: Direct UI persistence of `basins.annual_runoff` and spatial `POINT` sync during bulk station imports. | **Technical Drift (SRS 9.4–9.5)** | `annual_runoff` is omitted from `Basin::$fillable`/`BasinRequest`; `StationRegistryImporter::commit()` sets lat/lng without `location` column. Logged as Low-severity UAT baseline defects (`DEF-002`, `DEF-003`). | **Low** (Maintenance Patch) |
| **`GAP-06`** | **Config/Doc Alignment Before Handover**: `config/eec.php` lists `stations` as `planned`, `docs/API.md` misses active endpoints, and legacy `.tsx` stubs remain. | **Documentation Drift (SRS 9.1–9.2, 9.7–9.8)** | Clean up stale flags, update API documentation, and set `eec.organisation` to **Ethiopian Engineering Corporation** (`BIZ-OPEN-01`) prior to production freeze. | **Medium** (Cutover Prep) |

---

## 8. Cutover, Data Migration & Training Readiness

### 8.1 Recommended Cutover Sequence
1. **Configuration Lock**: Apply confirmed legal entity name **`Ethiopian Engineering Corporation`** (`BIZ-OPEN-01`) in System Settings / `config/settings.php`, resolve `BIZ-OPEN-04` (`export reports` permission decision), and verify `CARTO_BASEMAPS_KEY` (if CARTO basemaps are desired, verified via `php artisan gis:basemap-key`).
2. **Environment Hardening**: Deploy Nginx TLS (`client_max_body_size 32m`), confirm `APP_ENV=production` / staging (ensuring local `UserSeeder` is blocked), start 2 Supervisor queue workers (`--timeout=1800`), verify Laravel Scheduler runs `php artisan eec:backup` daily at `01:30`, and confirm initial backup archive & restore drill.
3. **Master & Legacy Data Migration Sequencing**:
   - *Wave 1 — Geographies*: Verify the 12 seeded Basins & 25 Sub-Basins; import authoritative primary GeoJSON boundaries (`BPD-01`) and national/river/lake layers (`BPD-04`).
   - *Wave 2 — Station Network*: Reconcile the 61 seeded baseline stations and execute batch station registry onboarding (`BPD-02`) for remaining historical stations.
   - *Wave 3 — Historical Workbooks*: Batch-ingest historical Excel workbooks through the 5-stage cleansing pipeline (`BPD-03`) starting with rainfall and priority basins (`[Business Input Required: Specify Priority Basins]`).
4. **Role-Based Training & UAT Sign-Off**: Execute [`UAT-TEST-SCRIPT-SIGNOFF.md`](./UAT-TEST-SCRIPT-SIGNOFF.md) (`56` test cases) using role-specific training guides based on [`USER-MANUAL.md`](./USER-MANUAL.md) and [`ADMINISTRATOR-GUIDE.md`](./ADMINISTRATOR-GUIDE.md).
5. **Hypercare Window (`[Business Input Required: e.g., 2–4 Weeks Post-Cutover]`)**: Monitor `/activity-logs`, queue failed jobs, and automated daily backup logs before closing operational transition.

---

## 9. Business Blueprint Acceptance & Sign-Off

### Pending Business Confirmations Summary
Before finalizing Version `1.0` of this BBD (`BIZ-OPEN-01` is confirmed as **Ethiopian Engineering Corporation**), stakeholders should complete and attach written responses for **`BIZ-OPEN-02`**, **`BIZ-OPEN-03`**, **`BIZ-OPEN-04`**, and hypercare duration in **Section 8**.

### Formal Blueprint Approval

| Stakeholder Role | Printed Name | Directorate / Title | Approval Decision (`Approved` / `Approved w/ Revisions`) | Signature | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Executive Sponsor / Business Owner** | | | | | |
| **Director of Hydrology / Basin Planning** | | | | | |
| **GIS & Spatial Governance Lead** | | | | | |
| **Hydrological Data Operations Lead** | | | | | |
| **IT & Information Security Lead** | | | | | |
