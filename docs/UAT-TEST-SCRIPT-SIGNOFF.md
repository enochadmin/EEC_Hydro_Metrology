# User Acceptance Testing (UAT) Test Script & Formal Sign-Off Document
## EEC Basin & Hydrological Data Management System (`EEC-BHDMS`)

| Document Attribute | Value |
| :--- | :--- |
| **Document ID** | `EEC-BHDMS-UAT-001` |
| **Organization** | **Ethiopian Engineering Corporation (EEC)** |
| **Aligned SRS Baseline** | `EEC-BHDMS-SRS-001` (Codebase Version `0.8.0` / `Phase 8 — Excel transformation`) |
| **Target Environment** | Staging / UAT Instance (or Local Verification Environment) |
| **Test Window** | Start Date: `____-__-__` &nbsp;&nbsp;|&nbsp;&nbsp; End Date: `____-__-__` |
| **UAT Sign-Off Outcome** | `[ ] Approved` &nbsp;&nbsp; `[ ] Conditionally Approved` &nbsp;&nbsp; `[ ] Rejected` |

---

## 1. UAT Governance, Scope & Entry/Exit Criteria

### 1.1 Purpose
This User Acceptance Testing (UAT) Test Script validates that **EEC-BHDMS** fulfills every binding functional, security, data-integrity, geospatial, reporting, and operational requirement specified in [`SOFTWARE-REQUIREMENTS-SPECIFICATION.md`](./SOFTWARE-REQUIREMENTS-SPECIFICATION.md) prior to institutional sign-off.

### 1.2 Entry Criteria
- Target UAT environment deployed with Laravel migrations (`32` tables) and baseline seeders executed (`BasinSeeder` 12 basins, `SubBasinSeeder` 25 sub-basins, `StationCategorySeeder` 7 categories, `MeasurementUnitSeeder` 7 units, `ParameterSeeder` 7 parameters, `MonitoringStationSeeder` 61 stations, `RolePermissionSeeder` 7 roles / 35 permissions).
- Frontend production bundle compiled (`npm run build`) with Vite manifest present.
- System Settings (`/settings/system`) Branding `organisation` updated to **Ethiopian Engineering Corporation**.
- Test datasets staged: valid GeoJSON basin/river boundaries, sample `.xlsx` / `.csv` station registry file (with UTM & decimal coordinates), sample hydrological rainfall/temperature Excel workbooks (including `0`, missing `-`/`na`, formulas, negative rainfall, and duplicate cells).
- Dedicated UAT accounts provisioned per role (outside production, never reusing `UserSeeder` demo credentials in staging/production).

### 1.3 Exit Criteria
- **100%** of Critical/High priority UAT test cases executed.
- **0** unresolved Critical (Severity 1) or High (Severity 2) defects blocking data integrity, RBAC boundaries, or ingestion accuracy.
- Known architectural exceptions documented in SRS Section 9 either verified as accepted baseline behavior or logged as approved backlog items.
- Formal Sign-Off Sheet (Section 7) completed and dated by all designated stakeholders.

### 1.4 UAT Reference Test Accounts (`local` Environment Only — `UserSeeder`)
> **Security Note:** `UserSeeder` intentionally refuses to execute outside `APP_ENV=local`. For Staging/UAT environments, System Administrators must provision isolated non-local credentials via `/users`.

| Role Under Test | Local Demo Account Email | Local Password | Primary UAT Modules Covered |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@eec-bhdms.local` | `Password@123` | Full bypass, Super Admin account rules, CLI/ops checks |
| **System Administrator** | `sysadmin@eec-bhdms.local` | `Password@123` | Users, Roles/Permissions, System Settings, Audit Logs |
| **Basin Manager** | `basin.manager@eec-bhdms.local` | `Password@123` | Basins, Sub-Basins, Boundary Import, Documents |
| **GIS Officer** | `gis.officer@eec-bhdms.local` | `Password@123` | GIS Layers, National/River/Lake GeoJSON Import, Basemaps |
| **Data Manager** | `data.manager@eec-bhdms.local` | `Password@123` | Stations, Batch Station Import, 5-Stage Excel Import/Delete |
| **Data Analyst** | `data.analyst@eec-bhdms.local` | `Password@123` | Reports, Time Series/Histogram Analysis, CSV/XLSX/PDF/GeoJSON Exports |
| **Viewer** | `viewer@eec-bhdms.local` | `Password@123` | Read-only verification & negative mutation/export denial checks |

---

## 2. Requirements Traceability Matrix (RTM)

| SRS Requirement | Module / Capability | Linked UAT Test Case IDs |
| :--- | :--- | :--- |
| **FR-01** | Authentication, Rate Limiting, Session Termination, Account Settings | `UAT-AUTH-01` to `UAT-AUTH-05` |
| **FR-02** | Dashboard KPIs & Phase 9 Navigation Guardrails | `UAT-DASH-01` to `UAT-DASH-02` |
| **FR-03** | Basin & Sub-Basin Registry, Boundaries, Documents, Restore | `UAT-BASIN-01` to `UAT-BASIN-06`, `UAT-SUB-01` to `UAT-SUB-03` |
| **FR-04** | Monitoring Stations, Classes/Parameters, Batch Registry Import (UTM) | `UAT-STN-01` to `UAT-STN-06` |
| **FR-05** | GIS Map Workspace, Vector Layers, GeoJSON Import, Rainfall Filter | `UAT-GIS-01` to `UAT-GIS-06` |
| **FR-06** | 5-Stage Excel Ingestion, Zero-vs-Missing, Validation, Exports, Delete | `UAT-XLS-01` to `UAT-XLS-08` |
| **FR-07** | Station Two-Batch Data Upload Comparison | `UAT-CMP-01` |
| **FR-08** | Reports Hub, Analysis Charts, Restricted Export Guards, CSV/XLSX/PDF/GeoJSON | `UAT-RPT-01` to `UAT-RPT-05` |
| **FR-09** | User Administration & Dynamic RBAC Escalation Guards | `UAT-RBAC-01` to `UAT-RBAC-06` |
| **FR-10** | System Settings Cache & Parameter/Unit Catalogues | `UAT-ADM-01` to `UAT-ADM-03` |
| **FR-11** | Activity Logs & 9-Field Secret Redaction | `UAT-ADM-04` to `UAT-ADM-05` |
| **FR-12** | Daily CLI Backup/Retention & Sanctum API `/api/v1/me` | `UAT-OPS-01` to `UAT-OPS-03` |

---

## 3. UAT Checklist Execution Scripts

*(Instructions: For every test case below, mark Status as **Pass**, **Fail**, **Blocked**, or **N/A**, record Tester Initials and Date, and log any Failed/Blocked outcome in **Section 5: Defect Log**.)*

### Module A: Authentication, Session Security & Dashboard (`FR-01`, `FR-02`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-AUTH-01** | `FR-01.1` `FR-01.3` | Guest | 1. Navigate to `/`.<br>2. Confirm no `/register` link exists and visiting `/register` returns `404`.<br>3. Log in at `/login` with valid `Viewer` credentials. | Unauthenticated `/` redirects to `/login`. Public self-registration does not exist. Valid login redirects to `/dashboard`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-AUTH-02** | `FR-01.1` | Guest | 1. Enter wrong password `5` consecutive times at `/login` for the same email/IP.<br>2. Attempt a `6`th login. | Attempts 1–5 fail cleanly; 6th attempt triggers throttle lockout message per `email\|ip` limit (`5/min`). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-AUTH-03** | `FR-01.2` | System Admin + Viewer | 1. Log in as `Viewer` in Browser A.<br>2. Log in as `System Admin` in Browser B and deactivate that `Viewer` at `/users`.<br>3. Click any page link in Browser A, then attempt login with deactivated account. | Browser A immediately terminates session on next request (`EnsureUserIsActive`) and redirects to `/login` with error; subsequent login attempt is denied. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-AUTH-04** | `FR-01.5` | Any Auth | 1. Visit `/settings/profile`, update display name.<br>2. Visit `/settings/password`, enter wrong current password, then correct current password + new password.<br>3. Toggle appearance theme. | Profile saves; password rejects wrong current password and updates on valid input; dark/light mode persists across navigation. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-AUTH-05** | `FR-01.3` | Guest | 1. Click Forgot Password (`/forgot-password`), submit valid account email.<br>2. Inspect reset flow / token link at `/reset-password/{token}`. | Password reset request generates token notification and allows resetting password cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-DASH-01** | `FR-02.1` | Viewer | 1. Open `/dashboard`.<br>2. Compare displayed counts with seeded database (`12` basins, `25` sub-basins, `61` stations) and recent workbook card. | Accurate counts shown without console errors; recent workbook table renders uploaded stage badges properly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-DASH-02** | `FR-02.2` | Data Manager | 1. Inspect left sidebar navigation.<br>2. Check "Hydrological records" and "Quality control" entries. | Both Phase 9 entries display locked status badge and are non-clickable; unauthorized links (e.g., `/users` for Data Manager) are hidden. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module B: User Administration, RBAC Governance, System Settings & Audit Logs (`FR-09`, `FR-10`, `FR-11`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-RBAC-01** | `FR-09.1` | System Admin | 1. Navigate to `/users`.<br>2. Create a new active user assigned role `Data Analyst`.<br>3. Edit user and trigger Admin Password Reset. | User created, role persisted, password reset succeeds cleanly without showing plain credentials in activity log. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RBAC-02** | `4.3` `FR-09.1` | System Admin | 1. As `System Administrator` (not `Super Admin`), inspect `/users` and `/access-control/roles`.<br>2. Attempt to view/edit/deactivate `Super Admin` user or assign `Super Admin` role. | `Super Admin` user/role management is blocked for non-`Super Admin`; edits or escalation requests are rejected. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RBAC-03** | `FR-09.2` | System Admin | 1. Navigate to `/access-control/roles`.<br>2. Create custom role `Field Observer` (0 initial perms).<br>3. Edit role and attempt to grant a permission NOT held by System Admin (e.g., `create basins`), vs. held permissions (e.g., `view stations`). | Role starts with `0` permissions; granting unheld permissions fails server-side escalation validation (`RoleAdministrationService`); held permissions save cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RBAC-04** | `4.3` | Super Admin & System Admin | 1. Attempt to deactivate own logged-in user account.<br>2. With only 1 active `Super Admin`, attempt to deactivate that `Super Admin`.<br>3. Attempt to remove `manage permissions` from own active role. | All three actions are explicitly blocked with clear validation error messages preventing system lockout. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RBAC-05** | `4.3` | System Admin | 1. Attempt to delete a role with >= 1 assigned user (e.g., `Viewer`).<br>2. Delete the newly created empty `Field Observer` role. | Role with members is protected from deletion; empty custom role deletes cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RBAC-06** | `4.2` | Viewer | 1. Attempt direct URL navigation or POST to `/basins/create`, `/stations/create`, `/excel/upload`, `/users`, `/settings/system`, `/reports/analysis/export`. | All unauthorized views/actions return HTTP `403 Forbidden` (route middleware + policies enforced). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-ADM-01** | `FR-10.1` | System Admin | 1. Open `/settings/system`.<br>2. Update organization/support email, `preview_rows` (`50`), `max_upload_kb` (`20480`), and quality targets (`90%`).<br>3. Save and reload page + inspect `/excel/upload`. | Changes persist in `system_settings`, invalidate `eec.system-settings` cache immediately, and new limits reflect on Excel Upload / Preview behavior. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-ADM-02** | `FR-10.2` | System Admin | 1. In `/settings/system`, create a new Parameter with `value_type = instantaneous`.<br>2. Edit that parameter and attempt to change `value_type` to `daily_total`. | Parameter creation succeeds; subsequent update ignores/blocks `value_type` change (remains immutable post-creation). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-ADM-03** | `FR-10.2` | System Admin | 1. Attempt to delete Parameter `rainfall` (having linked observations) and Measurement Unit `mm` (referenced by `rainfall`). | Deletion is blocked with dependency message protecting observational history integrity. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-ADM-04** | `FR-11.1` `FR-11.2` | System Admin | 1. Perform user login, logout, station creation, and password reset.<br>2. Open `/activity-logs` and filter by actor/action. | All `auth.login`, `auth.logout`, and model CRUD actions appear chronologically with actor and subject metadata. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-ADM-05** | `FR-11.1` | System Admin | 1. Inspect activity log metadata JSON for user creation / password reset / login events. | Sensitive keys (`password`, `password_confirmation`, `current_password`, `remember_token`, `api_token`, `token`, `secret`, `key`, `authorization`) are redacted/absent. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module C: Basin & Sub-Basin Registry (`FR-03`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-BASIN-01** | `FR-03.1` | Basin Manager | 1. Navigate to `/basins` -> Create.<br>2. Enter lowercase code `uat-01`, name `UAT Test Basin`, `data_status = pending`.<br>3. Save. | Basin saves with `code` automatically normalized to uppercase `UAT-01`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-BASIN-02** | `FR-03.1` | Basin Manager | 1. Edit `UAT-01`, set `data_status = verified` leaving `area_km2` or centroid coordinates blank.<br>2. Submit.<br>3. Fill `area_km2`, `centroid_lat`, `centroid_lng` and resubmit. | Submission without metrics is rejected; submission with valid area and centroid coordinates saves as `verified`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-BASIN-03** | `FR-03.1` | Basin Manager | 1. Attempt to delete seeded Basin `BH-01` (Abbay), which has child sub-basins and stations.<br>2. Delete standalone `UAT-01`. | Deleting `BH-01` is cleanly blocked due to dependent children; `UAT-01` soft-deletes cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-BASIN-04** | `FR-03.1` | Basin Manager | 1. Attempt to create a new basin with code `UAT-01` (currently soft-deleted).<br>2. Instead trigger Restore (`POST /basins/{id}/restore`) on `UAT-01`. | Duplicate code reuse against soft-deleted row is blocked; Restore reactivates the original `UAT-01` basin. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-BASIN-05** | `FR-03.3` | GIS Officer / Basin Mgr | 1. On Basin Show (`/basins/{id}`), upload an invalid GeoJSON (e.g., `LineString` or unclosed ring or >20 MB).<br>2. Upload valid WGS84 `Polygon`/`MultiPolygon` GeoJSON (`is_primary = true`). | Invalid geometry is rejected with descriptive error; valid polygon stores versioned `basin_boundaries` record and displays boundary on basin & GIS map. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-BASIN-06** | `FR-03.4` | Basin Manager | 1. Upload `.pdf` supporting document (`<= 10 MB`) on Basin Show.<br>2. Attempt `.exe` upload or `> 10 MB` file.<br>3. Download and then delete the valid `.pdf`. | Valid doc saves on private `local` disk, downloads cleanly, and deletes properly; disallowed extension or oversized upload fails validation. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-SUB-01** | `FR-03.2` | Basin Manager | 1. Open `/sub-basins` -> Create under `UAT-01`, enter code `sub-uat-1`, status `verified` with area & centroid.<br>2. Save, edit, soft-delete, and restore via `/sub-basins/{id}/restore`. | Uppercase code `SUB-UAT-1` enforced, unique across soft deletes, restore restores record cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-SUB-02** | `FR-03.2` | Basin Manager | 1. Assign a station to a Sub-basin, then attempt to delete that Sub-basin. | Deletion is blocked cleanly while child station remains linked. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-SUB-03** | `4.2` | Viewer | 1. View `/basins` and `/sub-basins` Index & Show pages. | List, search, details, and document download work cleanly; Create/Edit/Delete/Boundary Upload controls are absent/forbidden. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module D: Monitoring Station Registry & Batch Station Import (`FR-04`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-STN-01** | `FR-04.1` | Data Manager | 1. Open `/stations` -> Create.<br>2. Verify all 7 station types (`river_gauge`..`other`) & 5 network classes (`synoptic`..`other`) appear.<br>3. Create station without Basin assigned (`basin_id = null`), `data_status = pending`. | Station saves successfully even with null `basin_id` (pending attribution). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-STN-02** | `FR-04.1` | Data Manager | 1. Edit station, set `data_status = verified` with blank lat/lng.<br>2. Provide lat/lng, attach `Rainfall` & `Temperature` parameters, and save. | Missing coordinates fail `verified` gate; with coordinates saved, parameters bind via `station_parameters`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-STN-03** | `4.2` | Data Manager & Super Admin | 1. As `Data Manager`, verify Station Delete button/route is unavailable (`403` on DELETE).<br>2. As `Super Admin`, verify station soft-delete succeeds. | Matches `config/access.php` contract (`Data Manager` has create/edit but NOT `delete stations`). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-STN-04** | `FR-04.2` | Data Manager | 1. Open `/stations/import`.<br>2. Upload `.xlsx` file containing mixed decimal degrees and UTM Zone 37N projected coordinates (Ethiopia bounds `3.0..15.5°N`, `32.5..48.5°E`) + 1 out-of-bounds row.<br>3. Inspect `/stations/import/{batch}` preview. | `CoordinateTransformer` converts UTM 37N to WGS84 decimal degrees (`lat`/`lng`); out-of-bounds row flags error; staged rows saved in `staged.jsonl`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-STN-05** | `FR-04.2` | Data Manager | 1. Include in import file: (a) 1 row matching an existing station's lowercase name within `1,000 m`, and (b) 2 identical duplicate rows inside the file.<br>2. Preview and toggle coordinate mode (`auto`/`projected`).<br>3. Click Commit Import. | Nearby/intra-file duplicates flagged (`duplicate` status / `DUPLICATE_IN_FILE`) and skipped; only `ready` rows commit atomically with selected default parameters and audit log `stations.imported`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-STN-06** | `FR-03.4` | Data Manager | 1. Open Station Show (`/stations/{id}`), upload supporting document (`<= 10 MB`), download it, and delete it. | Document upload, private download, and deletion succeed cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module E: Interactive Web-GIS Map & Geospatial Feature Management (`FR-05`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-GIS-01** | `FR-05.1` `FR-05.3` | Viewer | 1. Open `/gis`.<br>2. Inspect initial map center (`Ethiopia ~9.145, 40.49`), marker clustering, and layer toggles (`Basins`, `Sub-basins`, `Watersheds`, `Stations`).<br>3. Toggle off/on layers and click basin/station features. | Map renders smoothly; clicking entities opens side InfoPanel; planned raster layers (`rainfall`, `temperature`, `elevation`) are hidden/unavailable. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-GIS-02** | `FR-05.2` | Viewer & CLI Admin | 1. Switch basemap between `Terrain`, `Satellite`, and `Streets`.<br>2. Run `php artisan gis:basemap-key` in CLI and confirm CARTO availability matches `CARTO_BASEMAPS_KEY` validation state. | Terrain/Satellite/Streets load cleanly; CARTO styles only appear if `gis:basemap-key` passes probe check. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-GIS-03** | `FR-05.3` | Viewer | 1. Use GIS Search bar (`/gis/data/search`) to find `Abbay` or a seeded station code.<br>2. Select result. | Map pans/zooms to matching geometry/station and populates info panel. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-GIS-04** | `FR-05.4` | GIS Officer | 1. Attempt to import a `.shp`/`.kml` file or duplicate GeoJSON already imported (`content_hash`).<br>2. Import valid `EPSG:4326` GeoJSON into `rivers` (`LineString`) and `lakes` (`Polygon` with non-zero area). | Non-GeoJSON formats and duplicate `content_hash` files are rejected cleanly; valid `rivers` & `lakes` render on `/gis` and can be deleted cleanly via `/gis/features/{layer}/{feature}`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-GIS-05** | `FR-05.5` | Viewer / Analyst | 1. On `/gis`, activate Rainfall & Date filter, choose a date range containing imported rainfall data, then select a single specific date.<br>2. Click a shaded station and inspect daily series table pagination (`20/page`). | Station markers recolor dynamically by single-day rainfall volume; side panel fetches `/gis/data/stations/{id}/series` paginated at 20 rows/page. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-GIS-06** | `FR-05.4` | Basin Manager | 1. Log in as `Basin Manager` and attempt to upload or delete a `rivers` or `lakes` GeoJSON feature on `/gis`. | Feature upload/delete UI is hidden and direct POST/DELETE returns `403` (`Basin Manager` lacks `manage map layers` / `manage geographic boundaries`). | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module F: Excel Data Ingestion, 5-Stage Pipeline & Station Comparison (`FR-06`, `FR-07`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-XLS-01** | `FR-06.1` | Data Manager | 1. Navigate to `/excel/upload`.<br>2. Attempt unsupported file (`.txt`/`.pdf`) or file exceeding `max_upload_kb` (`30 MB` default).<br>3. Upload valid `.xlsx` workbook (`daily_series` or `monthly_daily_columns`). | Invalid files rejected cleanly; valid upload saves unmodified raw file on private disk with SHA-256 checksum and redirects to `/excel/batches/{batch}/preview`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-02** | `FR-06.2` | Data Manager | 1. Preview bounded spreadsheet rows (`preview_rows`).<br>2. Proceed to `/mapping` for each of the 3 formats: `monthly_daily_columns` (Days 1–31), `multi_header_matrix`, and `daily_series`.<br>3. Save mapping configuration. | Structure detector identifies layout accurately (or permits manual override); mapping persists to batch JSON. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-03** | `FR-06.3` | Data Manager | 1. Run Transformation (`/transform`) on workbook containing: `0`, blank cell, `-`, `—`, `na`, `N/A`, Excel formula `=SUM(A1:B1)`, text `"bad"`, and date `Feb 30`. | `0` is preserved strictly as `valid` (`0`); blank/`-`/`—`/`na`/`n/a` classify as `missing` (NEVER coerced to `0`); complex formula, text, and invalid calendar dates classify as `invalid`. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-04** | `FR-06.4` | Data Manager | 1. Run Validation (`/validate`) on transformed batch containing negative rainfall (`-2.5`), unknown parameter, and duplicate `(station, date, parameter)` rows.<br>2. Inspect `/compare`. | Validation flags `NEGATIVE_RAINFALL`, unknown parameter, and `DUPLICATE_OBSERVATION`, generates `data_quality_issues` + `validation.json`, and `/compare` displays cell-by-cell alignment with source workbook. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-05** | `FR-06.5` | Data Manager | 1. Perform Station-Scoped Upload from `/stations/{id}` (`POST /stations/{id}/data-imports/upload`) using a file containing a different station's code.<br>2. Validate. | Validation catches station mismatch before allowing contaminated observation import. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-06** | `FR-06.5` | Data Manager | 1. Trigger Import (`/import`) on validated batch (test both existing station + opt-in new station missing `sub_basin`).<br>2. Re-import overlapping `(station, parameter, date)` workbook. | Observations bulk-insert at `09:00 EAT` (`series_no = 1`, `quality_status = 'approved'`), new station auto-matches `sub_basin` via `ST_Contains`, and duplicate timestamp rows are safely skipped via `insertOrIgnore` (`idx_obs_unique_series`). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-07** | `FR-06.5` | Data Manager | 1. Export Transformed `.xlsx`, Matrix `.xlsx`, Validation Errors `.csv`, and Batch Stations `.geojson`.<br>2. Delete the imported batch (`DELETE /excel/batches/{batch}`).<br>3. Check `hydrological_observations` and `monitoring_stations`. | All 4 exports download cleanly; batch deletion removes batch, errors, quality issues, private storage files, and linked observations **while retaining any created Monitoring Stations**. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-XLS-08** | `4.2` | Data Analyst | 1. Log in as `Data Analyst`, navigate to `/excel/history` and an existing batch.<br>2. Verify export access vs. upload/transform/approve/delete controls. | `Data Analyst` can view batches and download exports (`export data`), while `Upload`, `Transform`, `Approve Import`, and `Delete Batch` return `403`/are hidden. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-CMP-01** | `FR-07.1` | Data Analyst | 1. Import 2 transformed batches containing overlapping dates for the same station.<br>2. Open `/stations/{station}/compare` and select Batch A vs. Batch B. | Dates align side-by-side displaying value matches and numerical deltas cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module G: Hydrological Reports, Analytics & Restricted Exports (`FR-08`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-RPT-01** | `FR-08.1` `FR-08.2` | Data Analyst | 1. Open `/reports` -> `/reports/analysis`.<br>2. Filter by accumulating parameter (`Rainfall`, `daily_total`) and check total vs. average.<br>3. Filter by state parameter (`Temperature` or `Streamflow`, `instantaneous`). | Rainfall displays cumulative **SUM** total + avg/min/max; Temperature/Streamflow displays avg/min/max and explicitly reports `'Not applicable'` for cumulative totals (`ParameterProfile`). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RPT-02** | `FR-08.3` | Data Analyst | 1. Switch Time Series granularity across `daily`, `monthly`, and `annual`.<br>2. Inspect Seasonal Monthly Profile, 12-bin Distribution Histogram, Top-15 Station Comparison, and Basin Comparison charts. | All 5 charts render accurately via Recharts with daily points bounded cleanly (`<= 1,500` pts). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RPT-03** | `FR-08.4` | Data Analyst | 1. Open a Basin Report (`/reports/basins/{basin}`) and Station Report (`/reports/stations/{station}`) with rainfall data (`StationRainfallReport`). | Basin coverage, station breakdown, quality percentages, and station monthly/annual rainfall tables load without error. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RPT-04** | `FR-08.5` | Data Analyst | 1. On `/reports/analysis`, `/reports/basins/{basin}`, and `/reports/stations/{station}`, export each supported format: **CSV**, **XLSX**, **PDF**, and **GeoJSON**. | CSV opens in Excel with UTF-8 BOM & clean special characters; XLSX loads properly; pure-PHP PDF renders readable A4 Landscape tables; GeoJSON conforms to `CRS84` and leaves no orphaned temp files. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-RPT-05** | `FR-08.3` `FR-08.5` | Data Analyst vs Data Mgr | 1. As `Viewer` (lacks `generate reports`), try selecting Quality = `All` on `/reports/analysis`.<br>2. As `Data Analyst` (holds `export reports` + `export restricted reports`), export report containing provisional (`pending`/`flagged`) data.<br>3. As `Data Manager` or `System Admin` *(Baseline Check — SRS Section 9.3)*, attempt `/reports/*/export`. | Viewer cannot switch to `All` quality scope; `Data Analyst` exports provisional report cleanly; `Data Manager`/`System Admin` receive `403` per current `config/access.php` split unless `export reports` is explicitly assigned (record outcome under Section 5/6). | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

### Module H: Operations, Backup CLI & Sanctum API (`FR-12`)

| Test ID | SRS Ref | Role | Scenario & Steps | Expected Result | Status | Tester / Date / Defect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UAT-OPS-01** | `FR-12.1` | CLI Admin | 1. Run `php artisan eec:backup` in server shell.<br>2. Verify database `.sql` dump (`--single-transaction --routines --default-character-set=utf8mb4`) and private/public storage ZIP creation.<br>3. Test `--prune-only` against aged test files (`> 30 days`). | Backup completes with exit code `0`, zero plain password leakage in `ps` args (`MYSQL_PWD`), and files older than retention window are pruned cleanly. | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-OPS-02** | `FR-12.2` | Super Admin / API Client | 1. Issue Sanctum Bearer token for an active user and call `GET /api/v1/me`.<br>2. Deactivate that user and call `GET /api/v1/me` again with the same token. | Active user returns JSON identity/roles/permissions (`200 OK`); deactivated user immediately fails `EnsureUserIsActive` (`403`). | `[ ] Pass [ ] Fail [ ] Blocked` | |
| **UAT-OPS-03** | `3.2` | CLI Admin | 1. Hit `GET /up` health endpoint.<br>2. Confirm Laravel Scheduler lists `eec:backup` (`php artisan schedule:list`) at `01:30`. | `/up` returns `200 OK`; daily `eec:backup` schedule registered with `withoutOverlapping` and `onOneServer`. | `[ ] Pass [ ] Fail [ ] Blocked` | |

---

## 4. Test Execution Summary

| Module | Total Cases | Passed | Failed | Blocked | N/A | Pass Rate (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A. Authentication, Session Security & Dashboard** | 7 | | | | | |
| **B. User Admin, RBAC, Settings & Audit Logs** | 11 | | | | | |
| **C. Basin & Sub-Basin Registry** | 9 | | | | | |
| **D. Station Registry & Batch Station Import** | 6 | | | | | |
| **E. Interactive Web-GIS Map & Features** | 6 | | | | | |
| **F. Excel 5-Stage Pipeline & Upload Compare** | 9 | | | | | |
| **G. Hydrological Reports, Analysis & Exports** | 5 | | | | | |
| **H. Operations, Backup CLI & Sanctum API** | 3 | | | | | |
| **TOTAL** | **56** | | | | | |

---

## 5. Defect & Observation Log

| Defect ID | Related Test ID | Severity (`Critical`/`High`/`Medium`/`Low`) | Summary of Actual vs. Expected Behavior | Assigned To | Resolution Status (`Open`/`Fixed`/`Accepted Baseline`) | Retest Date / Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `DEF-001` | *(Pre-logged SRS 9.3)* | `Medium` | `Data Manager` and `System Administrator` hold `export restricted reports` in `config/access.php` without `export reports`, preventing download from `/reports/*/export`. Confirm policy intent. | Product / Eng | `[ ] Fixed [ ] Accepted` | |
| `DEF-002` | *(Pre-logged SRS 9.4)* | `Low` | `basins.annual_runoff` is displayed on Basin Show/Edit but excluded from `Basin::$fillable` and `BasinRequest`. | Engineering | `[ ] Fixed [ ] Accepted` | |
| `DEF-003` | *(Pre-logged SRS 9.5)* | `Low` | Batch Station Importer saves decimal `latitude`/`longitude` without populating spatial `monitoring_stations.location` column. | Engineering | `[ ] Fixed [ ] Accepted` | |
| | | | | | | |
| | | | | | | |

---

## 6. Known Baseline Exclusions Confirmed by Stakeholders

By signing Section 7, stakeholders acknowledge that the following items belong to **Phase 9** and are intentionally excluded from current Phase 8 UAT Pass/Fail gating:
1. Dedicated Hydrological Records Browser (`/records`) and Quality Control Approval UI (`/quality-control`).
2. Dedicated CRUD UI for `Watersheds` (currently read-only GIS overlay & station linkage).
3. Raster GIS overlays (`rainfall`, `temperature`, `elevation`).
4. Row-level per-basin enforcement via `basin_user_assignments` (currently enforced globally per role/permission).

---

## 7. Formal UAT Stakeholder Sign-Off

### Decision
Based on the UAT results recorded in Section 3, Section 4, and Section 5 above, the **EEC Basin & Hydrological Data Management System (`EEC-BHDMS v0.8.0`)** is hereby:

- `[ ]` **APPROVED FOR PRODUCTION RELEASE** — All Critical/High requirements passed verification; no blocking defects remain.
- `[ ]` **CONDITIONALLY APPROVED** — Approved subject to closure of the open Medium/Low items listed in Section 5 by `____-__-__`.
- `[ ]` **REJECTED / HOLD** — Critical or High defects remain open; re-execution required prior to release.

### Authorized Signatures

| Stakeholder Role | Printed Name | Organization / Title | Decision (`Approve` / `Hold`) | Signature | Date |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Project Sponsor / Business Owner** | | | | | |
| **Lead Hydrologist / Data Owner** | | | | | |
| **GIS & Geospatial Lead** | | | | | |
| **IT / Security Administrator** | | | | | |
| **QA / UAT Coordinator** | | | | | |
