<?php

namespace App\Http\Controllers\Reports;

use App\Http\Controllers\Controller;
use App\Models\MonitoringStation;
use App\Models\Parameter;
use App\Services\Reports\HydrologicalAnalysisService;
use App\Services\Reports\ReportDocumentBuilder;
use App\Services\Reports\ReportExportService;
use App\Services\Reports\ReportQueryService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Station report: identification, available parameters, coverage, missing data,
 * quality indicators and recent observations.
 */
class StationReportController extends Controller
{
    public function show(
        Request $request,
        MonitoringStation $station,
        ReportQueryService $queries,
        HydrologicalAnalysisService $analysis,
    ): Response {
        $report = $queries->station($station);

        $filters = $request->validate([
            'rainfall_from' => ['nullable', 'date_format:Y-m-d'],
            'rainfall_to' => ['nullable', 'date_format:Y-m-d'],
            'rainfall_granularity' => ['nullable', 'in:daily,monthly,annual'],
            'rainfall_view' => ['nullable', 'in:amount,cumulative'],
        ]);

        if (
            ! empty($filters['rainfall_from'])
            && ! empty($filters['rainfall_to'])
            && $filters['rainfall_from'] > $filters['rainfall_to']
        ) {
            throw ValidationException::withMessages([
                'rainfall_from' => 'The start date must be on or before the end date.',
            ]);
        }

        $rainfallReport = null;
        $rainfallParameter = Parameter::query()->where('code', 'rainfall')->first();

        if ($rainfallParameter !== null) {
            $stationFilters = [
                'parameter_id' => $rainfallParameter->id,
                'station_id' => $station->id,
                'quality' => 'approved',
            ];
            $availability = $analysis->coverage($stationFilters);
            $defaultTo = $availability['last_at'];
            $defaultFrom = $availability['first_at'];

            if ($defaultTo !== null && $defaultFrom !== null) {
                $lastYearStart = CarbonImmutable::parse($defaultTo)->subDays(364)->toDateString();
                $defaultFrom = max($defaultFrom, $lastYearStart);
            }

            $from = $filters['rainfall_from'] ?? $defaultFrom;
            $to = $filters['rainfall_to'] ?? $defaultTo;
            $granularity = $filters['rainfall_granularity'] ?? 'daily';
            $view = $filters['rainfall_view'] ?? 'amount';
            $seriesFilters = [
                ...$stationFilters,
                'from' => $from,
                'to' => $to,
            ];
            $series = $analysis->series($seriesFilters, $granularity);

            $rainfallReport = [
                'available' => [
                    'first_at' => $availability['first_at'],
                    'last_at' => $availability['last_at'],
                    'records' => $availability['records'],
                ],
                'filters' => [
                    'from' => $from,
                    'to' => $to,
                    'granularity' => $granularity,
                    'view' => $view,
                ],
                'profile' => $series['profile'],
                'series' => $series,
                'coverage' => $analysis->coverage($seriesFilters),
                'peak' => collect($series['points'])->sortByDesc('value')->first(),
                'point_limit' => (int) config('reports.max_points', 1500),
            ];
        }

        return Inertia::render('Reports/Station', [
            'report' => $report,
            'rainfallReport' => $rainfallReport,
            'abilities' => [
                'export' => $request->user()->can('export reports'),
                'export_restricted' => $request->user()->can('export restricted reports'),
            ],
        ]);
    }

    public function export(
        Request $request,
        MonitoringStation $station,
        string $format,
        ReportQueryService $queries,
        ReportDocumentBuilder $builder,
        ReportExportService $exports,
    ): BinaryFileResponse {
        if ($format === 'geojson') {
            $file = $exports->geoJson(
                $queries->stationFeatures($station),
                'station-'.$station->code.'-location'
            );

            return response()->download($file['path'], $file['name'])->deleteFileAfterSend(true);
        }

        $report = $queries->station($station);
        $quality = $report['quality'];
        $provisional = $quality['pending'] + $quality['flagged'] + $quality['rejected'];

        abort_unless(
            $provisional === 0 || $request->user()->can('export restricted reports'),
            403,
            'This report contains provisional observations. Exporting it requires the export restricted reports permission.'
        );

        $document = $builder->station($report);

        $file = match ($format) {
            'csv' => $exports->csv($document),
            'xlsx' => $exports->xlsx($document),
            'pdf' => $exports->pdf($document),
            default => abort(404),
        };

        return response()->download($file['path'], $file['name'])->deleteFileAfterSend(true);
    }
}
