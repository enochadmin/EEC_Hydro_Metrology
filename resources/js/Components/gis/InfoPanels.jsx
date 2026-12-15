import { dataStatusLabel } from '@/Utils/basins';
import { cn } from '@/Utils/cn';
import { formatArea, formatCoordinate, formatDate, formatElevation, formatNumber } from '@/Utils/format';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, CalendarClock, ChevronLeft, ChevronRight, CloudRain, MapPin, RadioTower, Waves } from 'lucide-react';

function StatTile({ label, value }) {
    return (
        <div className="rounded-lg border border-line bg-canvas/50 px-2.5 py-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
            <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink">{value}</p>
        </div>
    );
}

function DetailRow({ label, children }) {
    return (
        <div className="flex items-start justify-between gap-3 border-b border-line/70 py-1.5 last:border-0">
            <span className="shrink-0 text-[11px] text-muted">{label}</span>
            <span className="min-w-0 text-right text-[11.5px] font-medium text-ink">{children}</span>
        </div>
    );
}

function PanelLink({ href, children }) {
    return (
        <Link
            href={href}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-brand-800 focus-ring dark:bg-brand-600 dark:hover:bg-brand-500"
        >
            {children}
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
        </Link>
    );
}

export function BasinInfoPanel({ basin, filterActive = false, onClearFilter }) {
    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2.5">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: basin.color }} />
                <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight text-ink">{basin.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{basin.code}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <StatTile label="Area" value={formatArea(basin.area_km2)} />
                <StatTile label="Sub-basins" value={formatNumber(basin.sub_basins_count)} />
                <StatTile label="Stations" value={formatNumber(basin.stations_count)} />
                <StatTile label="Data status" value={dataStatusLabel(basin.data_status)} />
            </div>

            <div>
                <DetailRow label="Coordinates">
                    {basin.centroid_lat !== null && basin.centroid_lat !== undefined && basin.centroid_lng !== null && basin.centroid_lng !== undefined
                        ? `${formatCoordinate(basin.centroid_lat)}, ${formatCoordinate(basin.centroid_lng)}`
                        : 'Not recorded'}
                </DetailRow>
                <DetailRow label="Mean elevation">{formatElevation(basin.elevation_m)}</DetailRow>
                <DetailRow label="Alternative name">{basin.name_alt || 'Not recorded'}</DetailRow>
                <DetailRow label="Data source">{basin.data_source || 'Not recorded'}</DetailRow>
            </div>

            <p className="text-[10.5px] leading-relaxed text-muted">
                Sub-basin boundaries are drawn when a basin is selected. Hydrological readings stay off the map and load on demand.
            </p>

            {filterActive && (
                <button
                    type="button"
                    onClick={onClearFilter}
                    className="w-full rounded-lg border border-line bg-canvas/50 px-3 py-2 text-[11.5px] font-medium text-ink transition-colors hover:bg-canvas focus-ring"
                >
                    Show all basins and stations
                </button>
            )}

            <PanelLink href={basin.href}>Open full basin details</PanelLink>
        </div>
    );
}

export function SubBasinInfoPanel({ subBasin }) {
    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2.5">
                <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: subBasin.color }} />
                <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight text-ink">{subBasin.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{subBasin.code}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <StatTile label="Area" value={formatArea(subBasin.area_km2)} />
                <StatTile label="Mean elevation" value={formatElevation(subBasin.elevation_m)} />
                <StatTile label="Stations" value={formatNumber(subBasin.stations_count)} />
                <StatTile label="Data status" value={dataStatusLabel(subBasin.data_status)} />
            </div>

            <div>
                <DetailRow label="Parent basin">
                    {subBasin.basin ? `${subBasin.basin.code} — ${subBasin.basin.name}` : 'Not recorded'}
                </DetailRow>
                <DetailRow label="Coordinates">
                    {subBasin.centroid_lat !== null && subBasin.centroid_lat !== undefined && subBasin.centroid_lng !== null && subBasin.centroid_lng !== undefined
                        ? `${formatCoordinate(subBasin.centroid_lat)}, ${formatCoordinate(subBasin.centroid_lng)}`
                        : 'Not recorded'}
                </DetailRow>
                <DetailRow label="Alternative name">{subBasin.name_alt || 'Not recorded'}</DetailRow>
            </div>

            <PanelLink href={subBasin.href}>Open sub-basin details</PanelLink>
        </div>
    );
}

export function StationInfoPanel({ detail, onSeriesPageChange }) {
    const station = detail.station;
    const availability = detail.availability ?? { records: 0 };
    const parameters = detail.parameters ?? [];
    const series = detail.series ?? [];
    const seriesPagination = detail.seriesPagination ?? {};
    const seriesUnit = parameters.find((parameter) => parameter.code === detail.rainfallFilter?.parameter)?.unit ?? detail.seriesUnit ?? '';
    const maxDailyValue = Math.max(1, ...series.map((entry) => Number(entry.total) || 0));

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2.5">
                <span
                    className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-white"
                    style={{ backgroundColor: station.color }}
                >
                    <RadioTower className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight text-ink">{station.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{station.code}</p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white" style={{ backgroundColor: station.color }}>
                    {station.type_label}
                </span>
                {station.class_label && (
                    <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-medium text-ink">
                        {station.class_label}
                    </span>
                )}
                <span
                    className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-medium',
                        station.is_active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
                    )}
                >
                    {station.is_active ? 'Active' : 'Inactive'}
                </span>
            </div>

            {detail.reading && (!detail.rainfallFilter || detail.rainfallFilter.date) && (
                <div className="rounded-xl border border-sky-200/70 bg-sky-50/70 p-2.5 dark:border-sky-900/40 dark:bg-sky-950/30">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-300">
                        {detail.reading.parameter_name} · {formatDate(detail.reading.date)}
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
                        {detail.reading.has_value
                            ? `${formatNumber(detail.reading.value)} ${detail.reading.unit ?? ''}`.trim()
                            : 'No reading'}
                    </p>
                    {detail.reading.has_value ? (
                        <p className="mt-0.5 text-[10.5px] text-muted">
                            Recorded {detail.reading.readings_on_day} time{detail.reading.readings_on_day === 1 ? '' : 's'} on this day
                            {detail.reading.quality_status ? ` · ${detail.reading.quality_status}` : ''}
                        </p>
                    ) : (
                        <p className="mt-0.5 text-[10.5px] text-muted">
                            Nothing recorded for this parameter on that day.
                        </p>
                    )}
                </div>
            )}
            <div>
                <DetailRow label="Coordinates">
                    {station.latitude === null
                        ? 'Not recorded'
                        : `${formatCoordinate(station.latitude)}, ${formatCoordinate(station.longitude)}`}
                </DetailRow>
                {station.name_alt && <DetailRow label="Alternative name">{station.name_alt}</DetailRow>}
                <DetailRow label="Parent basin">{station.basin ? `${station.basin.code} — ${station.basin.name}` : 'Not recorded'}</DetailRow>
                <DetailRow label="Sub-basin">{station.sub_basin ? station.sub_basin.name : 'Not assigned'}</DetailRow>
                <DetailRow label="Watershed">{station.watershed ? station.watershed.name : 'Not assigned'}</DetailRow>
                <DetailRow label="Elevation">{formatElevation(station.elevation_m)}</DetailRow>
                <DetailRow label="Installed">{station.established_on ? formatDate(station.established_on) : 'Not recorded'}</DetailRow>
                <DetailRow label="Operator">{station.operator || 'Not recorded'}</DetailRow>
                <DetailRow label="Data status">{dataStatusLabel(station.data_status)}</DetailRow>
                <DetailRow label="Data source">{station.data_source || 'Not recorded'}</DetailRow>
            </div>

            <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                    <Waves className="h-3.5 w-3.5 text-brand-700 dark:text-brand-300" strokeWidth={1.75} />
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">Available parameters</p>
                </div>

                {parameters.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line px-2.5 py-2 text-[11px] text-muted">
                        No parameter has been configured for this station yet.
                    </p>
                ) : (
                    <ul className="space-y-1">
                        {parameters.map((parameter) => (
                            <li key={`${parameter.code}-${parameter.id}`} className="rounded-md bg-canvas/60 px-2.5 py-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate text-[11.5px] font-medium text-ink">{parameter.name}</span>
                                    <span className="shrink-0 text-[10.5px] text-muted">{parameter.unit || parameter.code}</span>
                                </div>
                                {parameter.observation_count > 0 ? (
                                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-muted">
                                        {formatDate(parameter.first_observed_at)} – {formatDate(parameter.last_observed_at)}
                                        {' · '}{formatNumber(parameter.observation_count)} readings
                                    </p>
                                ) : (
                                    <p className="mt-0.5 text-[9.5px] text-muted">Configured; no readings uploaded.</p>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {detail.rainfallFilter && (
                <div className="overflow-hidden rounded-xl border border-sky-200 bg-sky-50/50 dark:border-sky-900/50 dark:bg-sky-950/20">
                    <div className="flex items-start justify-between gap-2 border-b border-sky-200/80 px-3 py-2.5 dark:border-sky-900/60">
                        <div>
                            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-sky-800 dark:text-sky-300">
                                <CloudRain className="h-3.5 w-3.5" />
                                {detail.rainfallFilter.parameter === 'rainfall' ? 'Daily rainfall' : `Daily ${detail.reading?.parameter_name ?? 'observations'}`} by date
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted">{detail.rainfallFilter.from} → {detail.rainfallFilter.to}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[9.5px] font-medium tabular text-muted">
                            {formatNumber(seriesPagination.total ?? 0)} days
                        </span>
                    </div>

                    {series.length === 0 ? (
                        <p className="px-3 py-4 text-center text-[11px] text-muted">No readings for this station in the selected dates.</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-[1fr_auto] gap-x-3 border-b border-sky-100 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wide text-muted dark:border-sky-900/40">
                                <span>Date</span><span>{detail.rainfallFilter.parameter === 'rainfall' ? 'Daily total' : 'Daily value'} {seriesUnit ? `(${seriesUnit})` : ''}</span>
                            </div>
                            <div className="eec-scrollbar max-h-56 overflow-y-auto">
                                {series.map((entry) => (
                                    <div key={entry.date} className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-b border-sky-100/80 px-3 py-1.5 last:border-0 dark:border-sky-900/30">
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-medium tabular text-ink">{entry.date}</p>
                                            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-sky-100 dark:bg-sky-900/50">
                                                <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.max(3, (Number(entry.total) / maxDailyValue) * 100)}%` }} />
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[11.5px] font-semibold tabular text-sky-900 dark:text-sky-200">
                                                {formatNumber(entry.total, { maximumFractionDigits: 2 })}{seriesUnit ? ` ${seriesUnit}` : ''}
                                            </p>
                                            {entry.readings > 1 && <p className="text-[9px] text-muted">{entry.readings} readings</p>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center justify-between border-t border-sky-200/80 px-2.5 py-2 dark:border-sky-900/50">
                                <button
                                    type="button"
                                    disabled={(seriesPagination.current_page ?? 1) <= 1}
                                    onClick={() => onSeriesPageChange?.(station.id, (seriesPagination.current_page ?? 1) - 1)}
                                    className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-3 w-3" /> Newer
                                </button>
                                <span className="text-[9.5px] tabular text-muted">
                                    Page {seriesPagination.current_page ?? 1} of {seriesPagination.last_page ?? 1}
                                </span>
                                <button
                                    type="button"
                                    disabled={(seriesPagination.current_page ?? 1) >= (seriesPagination.last_page ?? 1)}
                                    onClick={() => onSeriesPageChange?.(station.id, (seriesPagination.current_page ?? 1) + 1)}
                                    className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Older <ChevronRight className="h-3 w-3" />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            <div className="rounded-lg border border-line bg-canvas/50 px-2.5 py-2">
                <div className="flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-brand-700 dark:text-brand-300" strokeWidth={1.75} />
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">Data availability</p>
                </div>

                {availability.records > 0 ? (
                    <p className="mt-1 text-[11.5px] leading-relaxed text-ink">
                        {formatNumber(availability.records)} records
                        {availability.first_at ? ` · ${formatDate(availability.first_at)} → ${formatDate(availability.last_at)}` : ''}
                    </p>
                ) : (
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">
                        No observations stored for this station yet. Readings are loaded only when data exists.
                    </p>
                )}
            </div>

            {station.basin && (
                <Link
                    href={`/basins/${station.basin.id}`}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-brand-700 hover:underline dark:text-brand-300"
                >
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Open {station.basin.code} basin record
                </Link>
            )}

            <PanelLink href={station.href}>Open station details</PanelLink>
        </div>
    );
}
