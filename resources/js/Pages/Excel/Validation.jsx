import Badge from '@/Components/Badge';
import Button from '@/Components/Button';
import { Card, CardBody, CardHeader } from '@/Components/Card';
import { Field, inputClasses, selectClasses } from '@/Components/FormField';
import PageHeader from '@/Components/PageHeader';
import { useAuthorization } from '@/Hooks/useAuthorization';
import AppLayout from '@/Layouts/AppLayout';
import { severityTone, structureLabel } from '@/Utils/excel';
import { formatNumber } from '@/Utils/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, ChevronLeft, ChevronRight, ClipboardCheck, Columns3, Download, MapPin, RadioTower, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function Validation({ batch, report = {}, stations = [], existingStations = [], basins = [], subBasins = [] }) {
    const { can } = useAuthorization();
    const summary = report.summary ?? {};
    const issues = report.issues ?? [];
    const issueCounts = summary.issue_counts ?? {};
    const [severityFilter, setSeverityFilter] = useState('all');
    const [codeFilter, setCodeFilter] = useState('');
    const [issueSearch, setIssueSearch] = useState('');
    const [issuePage, setIssuePage] = useState(1);
    const issuePageSize = 50;

    const filteredIssues = useMemo(() => {
        const query = issueSearch.trim().toLowerCase();

        return issues.filter((issue) => {
            if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
            if (codeFilter && issue.code !== codeFilter) return false;

            if (!query) return true;

            return [
                issue.code,
                issue.message,
                issue.station,
                issue.date,
                issue.column,
                issue.source_sheet,
                issue.source_cell,
                issue.raw_value,
            ].some((value) => String(value ?? '').toLowerCase().includes(query));
        });
    }, [issues, severityFilter, codeFilter, issueSearch]);

    const issuePageCount = Math.max(1, Math.ceil(filteredIssues.length / issuePageSize));
    const visiblePage = Math.min(issuePage, issuePageCount);
    const pageIssues = filteredIssues.slice((visiblePage - 1) * issuePageSize, visiblePage * issuePageSize);
    const issueCategories = Object.entries(issueCounts).sort(([, first], [, second]) => second.count - first.count);

    const initialMap = useMemo(() => {
        const map = {};

        stations.forEach((station) => {
            const saved = batch.station_map?.[station.name];

            if (batch.station) {
                map[station.name] = {
                    mode: 'existing',
                    station_id: String(batch.station.id),
                    code: '',
                    basin_id: '',
                    sub_basin_id: '',
                };

                return;
            }

            if (saved) {
                map[station.name] = {
                    mode: saved.mode ?? 'existing',
                    station_id: saved.station_id ? String(saved.station_id) : '',
                    code: saved.code ?? '',
                    basin_id: saved.basin_id ? String(saved.basin_id) : '',
                    sub_basin_id: saved.sub_basin_id ? String(saved.sub_basin_id) : '',
                };

                return;
            }

            map[station.name] = {
                mode: station.suggested_station_id ? 'existing' : 'create',
                station_id: station.suggested_station_id ? String(station.suggested_station_id) : '',
                code: '',
                basin_id: '',
                sub_basin_id: '',
            };
        });

        return map;
    }, [stations, batch.station_map, batch.station]);

    const { data, setData, post, processing, errors } = useForm({ station_map: initialMap });
    const [busy, setBusy] = useState(false);

    const update = (name, key, value) => {
        setData('station_map', {
            ...data.station_map,
            [name]: { ...data.station_map[name], [key]: value },
        });
    };

    const canImport = batch.station
        ? stations.length > 0
            && (summary.station_mismatches ?? 0) === 0
            && (summary.station_parameter_errors ?? 0) === 0
            && (summary.unknown_parameter_errors ?? 0) === 0
        : stations.length > 0 && stations.every((station) => {
        const entry = data.station_map[station.name];

        if (!entry) return false;
        if (entry.mode === 'existing') return Boolean(entry.station_id);

        return Boolean(entry.code && entry.basin_id);
        });

    const runValidation = () => {
        setBusy(true);
        router.post(`/excel/${batch.uuid}/validate`, {}, { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    const importData = () => {
        post(`/excel/${batch.uuid}/import`, { preserveScroll: true });
    };

    const imported = batch.stage === 'imported';

    return (
        <AppLayout breadcrumbs={batch.station
            ? [{ label: 'Monitoring stations', href: '/stations' }, { label: batch.station.code, href: `/stations/${batch.station.id}` }, { label: batch.file_name }, { label: 'Validation' }]
            : [{ label: 'Excel', href: '/excel' }, { label: batch.file_name, href: `/excel/${batch.uuid}/preview?sheet=${encodeURIComponent(batch.sheet_name ?? '')}` }, { label: 'Validation' }]}>
            <Head title="Validation" />

            <PageHeader
                title="Validation and import"
                description={`${batch.sheet_name} · ${structureLabel(batch.structure_type)}. Missing values stay missing; invalid rows are excluded from import but remain in the report.`}
                actions={
                    <>
                        <Button variant="secondary" size="sm" href={`/excel/${batch.uuid}/transformation`}>
                            <Columns3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Review transformed rows
                        </Button>
                        {can('export data') && (
                            <Button variant="secondary" size="sm" onClick={() => window.location.assign(`/excel/${batch.uuid}/export/column-based`)}>
                                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                                Download column-based
                            </Button>
                        )}
                        <Button variant="secondary" size="sm" onClick={() => window.location.assign(`/excel/${batch.uuid}/export/errors`)}>
                            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Error report
                        </Button>
                        {imported && (
                            <Button variant="secondary" size="sm" onClick={() => window.location.assign(`/excel/${batch.uuid}/export/geojson`)}>
                                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                                Export GeoJSON
                            </Button>
                        )}
                        <Button size="sm" onClick={runValidation} disabled={busy}>
                            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                            {busy ? 'Validating…' : summary.rows ? 'Re-run validation' : 'Validate dataset'}
                        </Button>
                    </>
                }
            />

            {imported && (
                <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12.5px] text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                    <div>
                        <span className="font-semibold">Import Complete:</span> {formatNumber(batch.imported_rows)} observations committed to the database.
                    </div>
                    <Link
                        href="/gis?from=1973-01-01&to=2022-12-31&parameter=rainfall"
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-emerald-800 transition-colors shrink-0 shadow-sm"
                    >
                        <MapPin className="h-3.5 w-3.5" />
                        View on GIS Map →
                    </Link>
                </div>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                {[
                    ['Rows', summary.rows],
                    ['Valid', summary.valid_rows, 'text-emerald-600 dark:text-emerald-400'],
                    ['Missing', summary.missing_rows, 'text-amber-600 dark:text-amber-400'],
                    ['Invalid', summary.invalid_rows, 'text-rose-600 dark:text-rose-400'],
                    ['Duplicates', summary.duplicate_rows],
                    ['Warnings', summary.warnings],
                    ['Errors', summary.errors, 'text-rose-600 dark:text-rose-400'],
                ].map(([label, value, tone]) => (
                    <Card key={label} className="px-4 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
                        <p className={`mt-1 text-xl font-semibold tabular ${tone ?? 'text-ink'}`}>{formatNumber(value ?? 0)}</p>
                    </Card>
                ))}
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
                <Card className="overflow-hidden">
                    <CardHeader
                        icon={AlertTriangle}
                        title="Validation findings"
                        description={`Showing ${formatNumber(pageIssues.length)} of ${formatNumber(filteredIssues.length)} matching findings · ${formatNumber(report.issues_total ?? issues.length)} total.`}
                    />
                    <CardBody className="space-y-3">
                        {issueCategories.length > 0 && (
                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Count by issue type</p>
                                    <button
                                        type="button"
                                        onClick={() => { setCodeFilter(''); setSeverityFilter('all'); setIssuePage(1); }}
                                        className="text-[10px] font-medium text-brand-700 hover:underline dark:text-brand-300"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                                <div className="grid gap-1.5 sm:grid-cols-2">
                                    {issueCategories.map(([code, category]) => (
                                        <button
                                            key={code}
                                            type="button"
                                            onClick={() => { setCodeFilter(codeFilter === code ? '' : code); setIssuePage(1); }}
                                            className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${codeFilter === code ? 'border-brand-400 bg-brand-50 dark:border-brand-500/50 dark:bg-brand-500/10' : 'border-line bg-canvas/30 hover:bg-canvas'}`}
                                            aria-pressed={codeFilter === code}
                                        >
                                            <Badge tone={severityTone(category.severity)} size="sm">{category.severity}</Badge>
                                            <span className="min-w-0 flex-1 truncate text-[10.5px] font-medium text-ink" title={category.message}>
                                                {code.replaceAll('_', ' ')}
                                            </span>
                                            <span className={`shrink-0 text-[12px] font-semibold tabular ${category.severity === 'error' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}`}>
                                                {formatNumber(category.count)}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                                <input
                                    value={issueSearch}
                                    onChange={(event) => { setIssueSearch(event.target.value); setIssuePage(1); }}
                                    placeholder="Search station, date, cell, issue…"
                                    aria-label="Search validation findings"
                                    className="h-9 w-full rounded-lg border-line bg-surface pl-8 pr-3 text-[11.5px] text-ink placeholder:text-muted focus:border-brand-500 focus:ring-brand-500"
                                />
                            </div>
                            <select
                                value={severityFilter}
                                onChange={(event) => { setSeverityFilter(event.target.value); setIssuePage(1); }}
                                aria-label="Filter findings by severity"
                                className="h-9 rounded-lg border-line bg-surface px-2.5 text-[11.5px] text-ink"
                            >
                                <option value="all">All severities</option>
                                <option value="error">Errors only</option>
                                <option value="warning">Warnings only</option>
                            </select>
                        </div>

                        {issues.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[12px] text-muted">No findings yet. Run validation to build the report.</p>
                        ) : filteredIssues.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[12px] text-muted">No findings match these filters.</p>
                        ) : (
                            <>
                                <div className="eec-scrollbar max-h-[560px] overflow-auto rounded-lg border border-line">
                                    <table className="w-full min-w-[850px] text-left text-[11px]">
                                        <thead className="sticky top-0 bg-canvas text-[9.5px] uppercase tracking-wide text-muted">
                                            <tr>
                                                <th className="px-3 py-2">Where</th>
                                                <th className="px-3 py-2">Station · Date</th>
                                                <th className="px-3 py-2">Issue</th>
                                                <th className="px-3 py-2">Details</th>
                                                <th className="px-3 py-2">Uploaded value</th>
                                                <th className="px-3 py-2">Severity</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {pageIssues.map((issue, index) => {
                                                const source = [issue.source_sheet, issue.source_cell].filter(Boolean).join(' · ')
                                                    || issue.column
                                                    || (issue.row_number ? `Row ${issue.row_number}` : 'Station metadata');

                                                return (
                                                    <tr
                                                        key={`${issue.code}-${issue.row_number}-${issue.source_cell ?? ''}-${index}`}
                                                        className={`align-top hover:bg-canvas/50 ${issue.severity === 'error' ? 'bg-rose-50/40 dark:bg-rose-500/[0.04]' : 'bg-amber-50/30 dark:bg-amber-500/[0.03]'}`}
                                                    >
                                                        <td className={`border-l-2 px-3 py-2.5 ${issue.severity === 'error' ? 'border-rose-400' : 'border-amber-400'}`}>
                                                            <code className="whitespace-nowrap rounded bg-surface px-1.5 py-1 font-mono text-[10px] font-semibold text-ink">{source}</code>
                                                            <p className="mt-1 text-[9.5px] text-muted">
                                                                {issue.row_number ? `Row ${issue.row_number}` : 'Station-level'}{issue.column ? ` · ${issue.column}` : ''}
                                                            </p>
                                                        </td>
                                                        <td className="max-w-[150px] px-3 py-2.5">
                                                            <p className="truncate font-medium text-ink" title={issue.station || ''}>{issue.station || '—'}</p>
                                                            <p className="mt-0.5 whitespace-nowrap tabular text-muted">{issue.date || '—'}</p>
                                                        </td>
                                                        <td className="px-3 py-2.5 font-mono text-[10px] font-semibold text-ink">{issue.code}</td>
                                                        <td className="min-w-[210px] px-3 py-2.5 leading-relaxed text-muted">{issue.message}</td>
                                                        <td className="max-w-[130px] break-all px-3 py-2.5 font-mono text-[10px] text-ink">{issue.raw_value ?? '—'}</td>
                                                        <td className="px-3 py-2.5"><Badge tone={severityTone(issue.severity)} size="sm">{issue.severity}</Badge></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex flex-col gap-2 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
                                    <span>
                                        {formatNumber((visiblePage - 1) * issuePageSize + 1)}–{formatNumber(Math.min(visiblePage * issuePageSize, filteredIssues.length))} of {formatNumber(filteredIssues.length)} findings
                                        {(report.issues_stored_total ?? issues.length) < (report.issues_total ?? issues.length) && ` · ${formatNumber(report.issues_stored_total ?? issues.length)} detailed rows saved of ${formatNumber(report.issues_total)} total`}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={visiblePage <= 1}
                                            onClick={() => setIssuePage((page) => Math.max(1, page - 1))}
                                            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1.5 font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronLeft className="h-3.5 w-3.5" /> Previous
                                        </button>
                                        <span className="tabular">Page {visiblePage} of {issuePageCount}</span>
                                        <button
                                            type="button"
                                            disabled={visiblePage >= issuePageCount}
                                            onClick={() => setIssuePage((page) => Math.min(issuePageCount, page + 1))}
                                            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1.5 font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Next <ChevronRight className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardBody>
                </Card>

                <Card className="overflow-hidden">
                    <CardHeader
                        icon={RadioTower}
                        title={batch.station ? 'Selected station' : 'Station matching'}
                        description={batch.station
                            ? 'This workbook is bound to the selected station. Rows naming another station are blocked from import.'
                            : 'Existing stations are matched by name. Create a station only when it is genuinely new; parameters are never created automatically.'}
                    />
                    <CardBody className="space-y-3">
                        {errors.station_map && <p className="text-[12px] text-rose-600 dark:text-rose-400">{errors.station_map}</p>}
                        {errors.parameter_map && <p className="text-[12px] text-rose-600 dark:text-rose-400">{errors.parameter_map}</p>}

                        {stations.length === 0 && <p className="text-[12px] text-muted">No station names were found in the transformed rows.</p>}

                        {batch.station ? (
                            <div className="space-y-2 rounded-lg border border-line bg-canvas/40 p-3">
                                <p className="text-[12.5px] font-semibold text-ink">{batch.station.code} — {batch.station.name}</p>
                                <p className="text-[10.5px] text-muted">Station identified in workbook:</p>
                                {stations.map((sourceStation) => (
                                    <div key={sourceStation.name} className="flex items-center justify-between gap-2 text-[11px]">
                                        <span className="truncate text-ink">{sourceStation.name} · {formatNumber(sourceStation.rows)} rows</span>
                                        <Badge tone={(summary.station_mismatches ?? 0) === 0 ? 'success' : 'danger'} size="sm">
                                            {(summary.station_mismatches ?? 0) === 0 ? 'Matches selected station' : 'Check validation finding'}
                                        </Badge>
                                    </div>
                                ))}
                                {(summary.station_mismatches ?? 0) > 0 && (
                                    <p className="pt-1 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                                        Resolve station mismatches by correcting the workbook and uploading it again.
                                    </p>
                                )}
                            </div>
                        ) : stations.map((station) => {
                            const entry = data.station_map[station.name] ?? { mode: 'existing', station_id: '' };
                            const filteredSubBasins = subBasins.filter((sub) => String(sub.basin_id) === String(entry.basin_id));

                            return (
                                <div key={station.name} className="rounded-lg border border-line p-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-[12.5px] font-medium text-ink">{station.name}</p>
                                            <p className="text-[10.5px] text-muted">
                                                {station.latitude !== null && station.longitude !== null
                                                    ? `${Number(station.latitude).toFixed(5)}, ${Number(station.longitude).toFixed(5)}`
                                                    : 'No coordinates in file'}
                                                {' · '}{formatNumber(station.rows)} rows
                                            </p>
                                        </div>
                                        <select
                                            value={entry.mode}
                                            onChange={(event) => update(station.name, 'mode', event.target.value)}
                                            className="h-8 rounded-md border-line bg-surface py-0 pl-2 pr-7 text-[11px] text-ink"
                                            aria-label={`Match mode for ${station.name}`}
                                        >
                                            <option value="existing">Use existing</option>
                                            <option value="create">Create station</option>
                                        </select>
                                    </div>

                                    {entry.mode === 'existing' ? (
                                        <Field label="Registered station" htmlFor={`station-${station.name}`} className="mt-2">
                                            <select
                                                id={`station-${station.name}`}
                                                value={entry.station_id}
                                                onChange={(event) => update(station.name, 'station_id', event.target.value)}
                                                className={`${selectClasses} py-1.5 text-[11.5px]`}
                                            >
                                                <option value="">Select a station…</option>
                                                {existingStations.map((existing) => (
                                                    <option key={existing.id} value={existing.id}>
                                                        {existing.code} — {existing.name}{existing.basin ? ` (${existing.basin.code})` : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                    ) : (
                                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                            <Field label="New station code" htmlFor={`code-${station.name}`}>
                                                <input
                                                    id={`code-${station.name}`}
                                                    value={entry.code}
                                                    onChange={(event) => update(station.name, 'code', event.target.value.toUpperCase())}
                                                    placeholder="e.g. ARB-01"
                                                    className={`${inputClasses} py-1.5 text-[11.5px]`}
                                                />
                                            </Field>
                                            <Field label="Basin" htmlFor={`basin-${station.name}`}>
                                                <select
                                                    id={`basin-${station.name}`}
                                                    value={entry.basin_id}
                                                    onChange={(event) => {
                                                        setData('station_map', {
                                                            ...data.station_map,
                                                            [station.name]: {
                                                                ...entry,
                                                                basin_id: event.target.value,
                                                                sub_basin_id: '',
                                                            },
                                                        });
                                                    }}
                                                    className={`${selectClasses} py-1.5 text-[11.5px]`}
                                                >
                                                    <option value="">Select basin…</option>
                                                    {basins.map((basin) => (
                                                        <option key={basin.id} value={basin.id}>{basin.code} — {basin.name}</option>
                                                    ))}
                                                </select>
                                            </Field>
                                            <Field label="Sub-basin (optional)" htmlFor={`sub-${station.name}`} className="sm:col-span-2">
                                                <select
                                                    id={`sub-${station.name}`}
                                                    value={entry.sub_basin_id}
                                                    onChange={(event) => update(station.name, 'sub_basin_id', event.target.value)}
                                                    className={`${selectClasses} py-1.5 text-[11.5px]`}
                                                    disabled={!entry.basin_id}
                                                >
                                                    <option value="">No sub-basin</option>
                                                    {filteredSubBasins.map((sub) => (
                                                        <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>
                                                    ))}
                                                </select>
                                            </Field>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {can('approve data') && (
                            <Button className="w-full" onClick={importData} disabled={processing || imported || !canImport || !summary.rows}>
                                <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
                                {processing ? 'Importing…' : imported ? 'Already imported' : 'Approve and import observations'}
                            </Button>
                        )}

                        <p className="text-[10.5px] leading-relaxed text-muted">
                            Only rows with status <span className="font-medium text-ink">valid</span> are written. Duplicate station/date/parameter keys are skipped and counted.
                        </p>
                    </CardBody>
                </Card>
            </div>
        </AppLayout>
    );
}
