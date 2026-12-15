import { Card, CardBody, CardHeader } from '@/Components/Card';
import { formatNumber } from '@/Utils/format';
import { CHART_COLORS, formatMetric, GRANULARITY_LABELS } from '@/Utils/reports';
import { router } from '@inertiajs/react';
import { BarChart3, CalendarDays, CloudRain } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    Brush,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

const inputClass =
    'w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] text-ink focus-ring disabled:opacity-60';
const labelClass = 'mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted';

function initialForm(report) {
    return {
        from: report?.filters?.from ?? '',
        to: report?.filters?.to ?? '',
        granularity: report?.filters?.granularity ?? 'daily',
        view: report?.filters?.view ?? 'amount',
    };
}

function addDays(dateValue, days) {
    const date = new Date(`${dateValue}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
}

function RainfallTooltip({ active, payload, label, unit, decimals, view }) {
    if (!active || !payload?.length) {
        return null;
    }

    const point = payload[0].payload;
    const value = payload[0].value;

    return (
        <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[11px] shadow-card">
            <p className="font-medium text-ink">{label}</p>
            <div className="mt-1 flex items-center justify-between gap-4">
                <span className="text-muted">{view === 'cumulative' ? 'Cumulative rainfall' : 'Rainfall'}</span>
                <span className="font-semibold tabular text-ink">{formatMetric(value, { unit, decimals })}</span>
            </div>
            {view === 'amount' && (
                <p className="mt-1 text-muted">
                    {formatNumber(point.records)} {point.records === 1 ? 'reading' : 'readings'} in this period
                </p>
            )}
        </div>
    );
}

function RainfallChart({ points, unit, decimals, view }) {
    const chartPoints = useMemo(() => {
        if (view !== 'cumulative') {
            return points;
        }

        let cumulative = 0;

        return points.map((point) => {
            cumulative += Number(point.value ?? 0);

            return { ...point, cumulative };
        });
    }, [points, view]);

    const showBrush = chartPoints.length > 60;
    const tooltip = <RainfallTooltip unit={unit} decimals={decimals} view={view} />;

    if (view === 'cumulative') {
        return (
            <ResponsiveContainer width="100%" height={330}>
                <AreaChart data={chartPoints} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
                    <defs>
                        <linearGradient id="station-rainfall-cumulative" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={CHART_COLORS.line} stopOpacity={0.28} />
                            <stop offset="95%" stopColor={CHART_COLORS.line} stopOpacity={0.02} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={28} />
                    <YAxis
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        tickLine={false}
                        axisLine={false}
                        width={58}
                        tickFormatter={(value) => Number(value).toLocaleString()}
                    />
                    <Tooltip content={tooltip} />
                    <Area
                        type="monotone"
                        dataKey="cumulative"
                        stroke={CHART_COLORS.line}
                        strokeWidth={2.5}
                        fill="url(#station-rainfall-cumulative)"
                        activeDot={{ r: 4 }}
                        isAnimationActive={false}
                    />
                    {showBrush && <Brush dataKey="label" height={22} stroke={CHART_COLORS.line} fill="#f1f5f9" travellerWidth={8} />}
                </AreaChart>
            </ResponsiveContainer>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={330}>
            <BarChart data={chartPoints} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={28} />
                <YAxis
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    width={58}
                    tickFormatter={(value) => Number(value).toLocaleString()}
                />
                <Tooltip content={tooltip} />
                <Bar dataKey="value" fill={CHART_COLORS.compare} maxBarSize={14} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                {showBrush && <Brush dataKey="label" height={22} stroke={CHART_COLORS.line} fill="#f1f5f9" travellerWidth={8} />}
            </BarChart>
        </ResponsiveContainer>
    );
}

function Metric({ icon: Icon, label, value, hint }) {
    return (
        <div className="rounded-xl border border-line/70 bg-canvas/60 p-3">
            <div className="flex items-center gap-1.5 text-muted">
                <Icon className="h-3.5 w-3.5 text-brand-700 dark:text-brand-300" strokeWidth={1.8} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em]">{label}</span>
            </div>
            <p className="mt-1.5 text-[18px] font-semibold tabular tracking-tight text-ink">{value}</p>
            {hint && <p className="mt-0.5 text-[10px] text-muted">{hint}</p>}
        </div>
    );
}

export default function StationRainfallReport({ station, report }) {
    const [form, setForm] = useState(() => initialForm(report));

    useEffect(() => {
        setForm(initialForm(report));
    }, [report?.filters?.from, report?.filters?.to, report?.filters?.granularity, report?.filters?.view]);

    if (!report) {
        return (
            <Card className="mt-4">
                <CardHeader icon={CloudRain} title="Rainfall vs date" description="Rainfall is not configured in the parameter catalogue." />
                <CardBody>
                    <p className="py-6 text-center text-[12px] text-muted">Add the Rainfall parameter to enable a station time-series report.</p>
                </CardBody>
            </Card>
        );
    }

    const { available, coverage, profile, series, peak } = report;
    const invalidRange = Boolean(form.from && form.to && form.from > form.to);
    const unit = profile.unit;
    const decimals = profile.decimals;
    const points = series.points ?? [];
    const observedDays = Number(coverage.observed_days ?? 0);
    const totalRainfall = series.summary.total;
    const averageObservedDay = totalRainfall !== null && observedDays > 0 ? totalRainfall / observedDays : null;
    const peakLabel = form.granularity === 'daily' ? 'Peak day' : `Peak ${GRANULARITY_LABELS[form.granularity]?.toLowerCase() ?? 'period'}`;

    const update = (key, value) => {
        setForm((current) => ({ ...current, [key]: value }));
    };

    const apply = (nextForm = form) => {
        if (nextForm.from && nextForm.to && nextForm.from > nextForm.to) {
            return;
        }

        router.get(
            window.location.pathname,
            {
                rainfall_from: nextForm.from,
                rainfall_to: nextForm.to,
                rainfall_granularity: nextForm.granularity,
                rainfall_view: nextForm.view,
            },
            { preserveScroll: true, preserveState: true, replace: true },
        );
    };

    const applyPreset = (days) => {
        if (!available.first_at || !available.last_at) {
            return;
        }

        const requestedFrom = days === null ? available.first_at : addDays(available.last_at, -(days - 1));
        const from = requestedFrom > available.first_at ? requestedFrom : available.first_at;
        const nextForm = {
            ...form,
            from,
            to: available.last_at,
            granularity: days === null || days > 1500 ? 'monthly' : 'daily',
        };

        setForm(nextForm);
        apply(nextForm);
    };

    const summaryItems = [
        {
            icon: CloudRain,
            label: 'Total rainfall',
            value: formatMetric(totalRainfall, { unit, decimals }),
            hint: `${formatNumber(series.summary.records)} approved readings`,
        },
        {
            icon: CalendarDays,
            label: 'Observed days',
            value: formatNumber(observedDays),
            hint: 'Dates with a stored reading',
        },
        {
            icon: BarChart3,
            label: peakLabel,
            value: peak ? formatMetric(peak.value, { unit, decimals }) : '—',
            hint: peak?.label ?? 'No rainfall in this range',
        },
        {
            icon: BarChart3,
            label: 'Average observed day',
            value: formatMetric(averageObservedDay, { unit, decimals }),
            hint: 'Recorded zero values are included',
        },
    ];

    return (
        <Card className="mt-4 overflow-hidden">
            <CardHeader
                icon={CloudRain}
                title="Rainfall vs date"
                description={`${station.code} · ${profile.name}${unit ? ` (${unit})` : ''} · approved observations`}
            />
            <CardBody className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryItems.map((item) => (
                        <Metric key={item.label} {...item} />
                    ))}
                </div>

                <div className="rounded-xl border border-line/70 bg-canvas/40 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Quick range</span>
                        {[
                            ['30 days', 30],
                            ['12 months', 365],
                            ['5 years', 1826],
                            ['Full record', null],
                        ].map(([label, days]) => (
                            <button
                                key={label}
                                type="button"
                                onClick={() => applyPreset(days)}
                                disabled={!available.records}
                                className="rounded-md border border-line bg-surface px-2.5 py-1 text-[10.5px] font-medium text-ink transition-colors hover:border-brand-300 hover:bg-brand-50 focus-ring disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-brand-950/30"
                            >
                                {label}
                            </button>
                        ))}
                        <span className="ml-auto text-[10px] text-muted">
                            Available: {available.first_at ?? '—'}{available.last_at ? ` to ${available.last_at}` : ''}
                        </span>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_0.9fr_1fr_auto]">
                        <div>
                            <label className={labelClass} htmlFor={`rainfall-from-${station.id}`}>From</label>
                            <input
                                id={`rainfall-from-${station.id}`}
                                type="date"
                                className={inputClass}
                                min={available.first_at ?? undefined}
                                max={available.last_at ?? undefined}
                                value={form.from}
                                onChange={(event) => update('from', event.target.value)}
                            />
                        </div>
                        <div>
                            <label className={labelClass} htmlFor={`rainfall-to-${station.id}`}>To</label>
                            <input
                                id={`rainfall-to-${station.id}`}
                                type="date"
                                className={inputClass}
                                min={available.first_at ?? undefined}
                                max={available.last_at ?? undefined}
                                value={form.to}
                                onChange={(event) => update('to', event.target.value)}
                            />
                        </div>
                        <div>
                            <label className={labelClass} htmlFor={`rainfall-granularity-${station.id}`}>Interval</label>
                            <select
                                id={`rainfall-granularity-${station.id}`}
                                className={inputClass}
                                value={form.granularity}
                                onChange={(event) => update('granularity', event.target.value)}
                            >
                                {Object.entries(GRANULARITY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass} htmlFor={`rainfall-view-${station.id}`}>Chart view</label>
                            <select
                                id={`rainfall-view-${station.id}`}
                                className={inputClass}
                                value={form.view}
                                onChange={(event) => update('view', event.target.value)}
                            >
                                <option value="amount">Rainfall per period</option>
                                <option value="cumulative">Cumulative rainfall</option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <button
                                type="button"
                                onClick={() => apply()}
                                disabled={invalidRange}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-brand-800 focus-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-brand-600 dark:hover:bg-brand-500"
                            >
                                <CalendarDays className="h-3.5 w-3.5" strokeWidth={2} />
                                Apply range
                            </button>
                        </div>
                    </div>
                    {invalidRange && <p className="mt-2 text-[10.5px] text-rose-700 dark:text-rose-300">Choose a start date on or before the end date.</p>}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50/70 px-3 py-2 text-[10.5px] text-brand-900 dark:bg-brand-950/25 dark:text-brand-200">
                    <span>{form.view === 'cumulative' ? 'The line accumulates rainfall across the selected periods.' : 'Bars show rainfall accumulated in each selected period.'}</span>
                    <span>Missing dates are left out; an uploaded 0 mm reading remains a valid zero.</span>
                </div>

                {points.length > 0 ? (
                    <RainfallChart points={points} unit={unit} decimals={decimals} view={form.view} />
                ) : (
                    <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
                        <p className="text-[12px] font-medium text-ink">No approved rainfall readings in this date range.</p>
                        <p className="mt-1 text-[10.5px] text-muted">Adjust the dates or choose another quick range to inspect this station’s uploaded data.</p>
                    </div>
                )}

                {series.truncated && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
                        The chart is limited to {formatNumber(report.point_limit)} points. Switch to a monthly or annual interval, or narrow the date range to see every daily reading.
                    </p>
                )}
            </CardBody>
        </Card>
    );
}
