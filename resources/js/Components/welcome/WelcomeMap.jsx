import { GIS_STAGES, WELCOME_BASINS, WELCOME_BASINS_GEOJSON, WELCOME_STATIONS, WELCOME_STATIONS_GEOJSON } from '@/data/welcomeGis';
import { cn } from '@/Utils/cn';
import { LocateFixed, Mountain, Satellite, X } from 'lucide-react';
import { AttributionControl, Map, Marker, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';

const TERRAIN_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const TERRARIUM_DEM_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

function interpolateCamera(progress) {
    const p = clamp(progress, 0, 1);
    const stage0 = GIS_STAGES[0].camera;
    const stage1 = GIS_STAGES[1].camera;
    const stage2 = GIS_STAGES[2].camera;

    if (p <= 0.5) {
        const t = smoothstep(p / 0.5);

        return {
            center: [lerp(stage0.center[0], stage1.center[0], t), lerp(stage0.center[1], stage1.center[1], t)],
            zoom: lerp(stage0.zoom, stage1.zoom, t),
            pitch: lerp(stage0.pitch, stage1.pitch, t),
            bearing: lerp(stage0.bearing, stage1.bearing, t),
        };
    }

    const t = smoothstep((p - 0.5) / 0.5);

    return {
        center: [lerp(stage1.center[0], stage2.center[0], t), lerp(stage1.center[1], stage2.center[1], t)],
        zoom: lerp(stage1.zoom, stage2.zoom, t),
        pitch: lerp(stage1.pitch, stage2.pitch, t),
        bearing: lerp(stage1.bearing, stage2.bearing, t),
    };
}

function getBasemapModeWeights(progress, basemapOverride) {
    if (basemapOverride === 'terrain') {
        return { satelliteOpacity: 0, terrainOpacity: 1 };
    }

    if (basemapOverride === 'satellite') {
        return { satelliteOpacity: 1, terrainOpacity: 0 };
    }

    // Auto mode: cross-fade from topographic relief to satellite imagery between 58% and 82% scroll.
    const sat = smoothstep(clamp((progress - 0.58) / 0.24, 0, 1));

    return {
        satelliteOpacity: sat,
        terrainOpacity: 1,
    };
}

export default function WelcomeMap({ progress = 0, activeStageIndex = 0, onSelectStage, className }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const mapReadyRef = useRef(false);
    const basinMarkersRef = useRef([]);
    const stationMarkersRef = useRef([]);
    const userFocusedRef = useRef(false);

    const [mapReady, setMapReady] = useState(false);
    const [basemapOverride, setBasemapOverride] = useState('auto');
    const [selectedBasin, setSelectedBasin] = useState(null);
    const [selectedStation, setSelectedStation] = useState(null);
    const [currentAltitudeKm, setCurrentAltitudeKm] = useState('1,420 km');

    // Initialize MapLibre GL with 3D DEM terrain, Esri Topo + Satellite layers, and basin/station GeoJSON.
    useEffect(() => {
        if (!containerRef.current || mapRef.current) {
            return;
        }

        const initialCam = GIS_STAGES[0].camera;

        const map = new Map({
            container: containerRef.current,
            center: initialCam.center,
            zoom: initialCam.zoom,
            pitch: initialCam.pitch,
            bearing: initialCam.bearing,
            minZoom: 4,
            maxZoom: 14,
            maxPitch: 75,
            attributionControl: false,
            style: {
                version: 8,
                sources: {
                    'terrain-tiles': {
                        type: 'raster',
                        tiles: [TERRAIN_TILES],
                        tileSize: 256,
                        maxzoom: 18,
                        attribution: 'Tiles &copy; Esri, HERE, Garmin, USGS',
                    },
                    'satellite-tiles': {
                        type: 'raster',
                        tiles: [SATELLITE_TILES],
                        tileSize: 256,
                        maxzoom: 18,
                        attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
                    },
                    'dem-tiles': {
                        type: 'raster-dem',
                        tiles: [TERRARIUM_DEM_TILES],
                        tileSize: 256,
                        maxzoom: 15,
                        encoding: 'terrarium',
                    },
                    basins: {
                        type: 'geojson',
                        data: WELCOME_BASINS_GEOJSON,
                    },
                    stations: {
                        type: 'geojson',
                        data: WELCOME_STATIONS_GEOJSON,
                    },
                },
                layers: [
                    {
                        id: 'terrain-layer',
                        type: 'raster',
                        source: 'terrain-tiles',
                        paint: {
                            'raster-opacity': 1,
                        },
                    },
                    {
                        id: 'satellite-layer',
                        type: 'raster',
                        source: 'satellite-tiles',
                        paint: {
                            'raster-opacity': 0,
                        },
                    },
                    {
                        id: 'basins-extrude',
                        type: 'fill-extrusion',
                        source: 'basins',
                        paint: {
                            'fill-extrusion-color': ['get', 'color'],
                            'fill-extrusion-height': ['get', 'extrudeHeight'],
                            'fill-extrusion-base': 0,
                            'fill-extrusion-opacity': 0.48,
                        },
                    },
                    {
                        id: 'basins-outline',
                        type: 'line',
                        source: 'basins',
                        paint: {
                            'line-color': ['case', ['get', 'isFeatured'], '#0e7490', ['get', 'color']],
                            'line-width': ['case', ['get', 'isFeatured'], 2.2, 1.3],
                            'line-opacity': 0.9,
                        },
                    },
                ],
            },
        });

        // Keep page scroll dedicated to the scrollytelling choreography.
        map.scrollZoom.disable();
        map.addControl(new NavigationControl({ showCompass: true, visualizePitch: true }), 'bottom-right');
        map.addControl(new AttributionControl({ compact: true }), 'bottom-right');

        map.on('load', () => {
            map.setTerrain({ source: 'dem-tiles', exaggeration: 1.45 });

            if (typeof map.setSky === 'function') {
                try {
                    map.setSky({
                        'sky-color': '#cbd5e1',
                        'sky-horizon-blend': 0.5,
                        'horizon-color': '#f1f5f9',
                        'horizon-fog-blend': 0.65,
                        'fog-color': '#e2e8f0',
                        'fog-ground-blend': 0.2,
                    });
                } catch {
                    // Sky API is optional across MapLibre builds.
                }
            }

            // Basin centroid labels (rendered as crisp HTML badges so no external glyph server is needed).
            basinMarkersRef.current = WELCOME_BASINS.map((basin) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'welcome-3d-basin-badge';
                button.innerHTML = `<span class="welcome-3d-basin-dot" style="background:${basin.color}"></span><span>${basin.name}</span>`;
                button.addEventListener('click', (event) => {
                    event.stopPropagation();
                    userFocusedRef.current = true;
                    setSelectedStation(null);
                    setSelectedBasin(basin);
                    map.flyTo({
                        center: basin.center,
                        zoom: 7.0,
                        pitch: 50,
                        bearing: 12,
                        duration: 900,
                    });
                });

                const marker = new Marker({ element: button, anchor: 'center' }).setLngLat(basin.center).addTo(map);

                return { basin, marker, element: button };
            });

            // Seven representative station survey pins (revealed in Stage 3 over satellite terrain).
            stationMarkersRef.current = WELCOME_STATIONS.map((station) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'welcome-3d-station-pin';
                button.setAttribute('aria-label', `${station.name} (${station.stationClass})`);
                button.innerHTML = `
                    <span class="welcome-3d-station-card">
                        <span class="welcome-3d-station-name">${station.name}</span>
                        <span class="welcome-3d-station-elev">${station.elevationM.toLocaleString()} m</span>
                    </span>
                    <span class="welcome-3d-station-stem"></span>
                    <span class="welcome-3d-station-anchor"></span>
                `;
                button.style.opacity = '0';
                button.style.pointerEvents = 'none';

                button.addEventListener('click', (event) => {
                    event.stopPropagation();
                    userFocusedRef.current = true;
                    setSelectedBasin(null);
                    setSelectedStation(station);
                    map.flyTo({
                        center: station.coordinates,
                        zoom: 10.6,
                        pitch: 64,
                        bearing: 32,
                        duration: 950,
                    });
                });

                const marker = new Marker({ element: button, anchor: 'bottom' }).setLngLat(station.coordinates).addTo(map);

                return { station, marker, element: button };
            });

            map.on('click', 'basins-extrude', (event) => {
                const feature = event.features?.[0];
                if (!feature) {
                    return;
                }

                const match = WELCOME_BASINS.find((b) => b.code === feature.properties?.code);
                if (match) {
                    userFocusedRef.current = true;
                    setSelectedStation(null);
                    setSelectedBasin(match);
                    map.flyTo({
                        center: match.center,
                        zoom: 7.0,
                        pitch: 50,
                        bearing: 12,
                        duration: 900,
                    });
                }
            });

            map.on('mouseenter', 'basins-extrude', () => {
                map.getCanvas().style.cursor = 'pointer';
            });

            map.on('mouseleave', 'basins-extrude', () => {
                map.getCanvas().style.cursor = '';
            });

            mapReadyRef.current = true;
            setMapReady(true);
        });

        mapRef.current = map;

        return () => {
            basinMarkersRef.current.forEach(({ marker }) => marker.remove());
            stationMarkersRef.current.forEach(({ marker }) => marker.remove());
            basinMarkersRef.current = [];
            stationMarkersRef.current = [];
            mapReadyRef.current = false;
            setMapReady(false);
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Synchronize camera, 3D basin extrusion, satellite cross-fade, and station pins with scroll progress.
    useEffect(() => {
        const map = mapRef.current;

        if (!map || !mapReadyRef.current) {
            return;
        }

        if (!userFocusedRef.current) {
            const cam = interpolateCamera(progress);
            map.jumpTo(cam);

            const altKm = Math.round(1450 * Math.pow(0.45, cam.zoom - 5));
            setCurrentAltitudeKm(`${altKm.toLocaleString()} km`);
        }

        // Cross-fade Terrain <-> Satellite imagery.
        const { satelliteOpacity, terrainOpacity } = getBasemapModeWeights(progress, basemapOverride);

        if (map.getLayer('terrain-layer')) {
            map.setPaintProperty('terrain-layer', 'raster-opacity', terrainOpacity);
        }

        if (map.getLayer('satellite-layer')) {
            map.setPaintProperty('satellite-layer', 'raster-opacity', satelliteOpacity);
        }

        // Morph 3D basin extrusions across Stage 1 -> Stage 2 -> Stage 3.
        if (map.getLayer('basins-extrude')) {
            const stage1To2 = smoothstep(clamp((progress - 0.25) / 0.3, 0, 1));
            const stage2To3 = smoothstep(clamp((progress - 0.58) / 0.22, 0, 1));

            const otherHeightScale = (1 - stage1To2) * (1 - stage2To3);
            const featuredHeightScale = (1 - stage1To2 * 0.72) * (1 - stage2To3);

            map.setPaintProperty('basins-extrude', 'fill-extrusion-height', [
                'case',
                ['get', 'isFeatured'],
                ['*', ['get', 'extrudeHeight'], featuredHeightScale],
                ['*', ['get', 'extrudeHeight'], otherHeightScale],
            ]);

            const extrusionOpacity = lerp(0.62, 0.32, stage1To2) * (1 - stage2To3);
            map.setPaintProperty('basins-extrude', 'fill-extrusion-opacity', extrusionOpacity);
        }

        if (map.getLayer('basins-outline')) {
            const stage2To3 = smoothstep(clamp((progress - 0.65) / 0.25, 0, 1));
            map.setPaintProperty('basins-outline', 'line-opacity', lerp(0.95, 0.55, stage2To3));
        }

        // Show basin badges in Stages 1–2, fade out in Stage 3.
        const basinBadgeOpacity = 1 - smoothstep(clamp((progress - 0.52) / 0.2, 0, 1));
        basinMarkersRef.current.forEach(({ basin, element }) => {
            const isAbbay = basin.code === 'BH-01';
            const op = isAbbay ? Math.max(basinBadgeOpacity, 0) : basinBadgeOpacity * (1 - smoothstep(clamp((progress - 0.3) / 0.2, 0, 1)));
            element.style.opacity = String(op.toFixed(2));
            element.style.pointerEvents = op > 0.25 ? 'auto' : 'none';
        });

        // Reveal the 7 sample stations in Stage 3 (never mutate element.style.transform, which MapLibre owns).
        const stationOpacity = smoothstep(clamp((progress - 0.68) / 0.18, 0, 1));
        stationMarkersRef.current.forEach(({ element }) => {
            element.style.opacity = String(stationOpacity.toFixed(2));
            element.style.pointerEvents = stationOpacity > 0.3 ? 'auto' : 'none';
        });
    }, [progress, basemapOverride, mapReady]);

    const handleReset = () => {
        userFocusedRef.current = false;
        setSelectedBasin(null);
        setSelectedStation(null);

        if (mapRef.current) {
            const cam = interpolateCamera(progress);
            mapRef.current.flyTo({ ...cam, duration: 750 });
        }
    };

    const currentStage = GIS_STAGES[activeStageIndex] ?? GIS_STAGES[0];

    return (
        <div className={cn('eec-map-shell relative overflow-hidden rounded-2xl border border-line bg-surface shadow-lift', className)}>
            <div ref={containerRef} className="h-[460px] w-full sm:h-[540px] lg:h-[600px]" />

            {/* Top-left HUD: Minimal telemetry pill */}
            <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between gap-3">
                <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-line/85 bg-surface/92 px-3 py-1.5 text-[10.5px] font-medium shadow-lg backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                    <span className="font-semibold text-ink">{currentStage.kicker}</span>
                    <span className="text-line">|</span>
                    <span className="tabular text-muted">ALT {currentAltitudeKm}</span>
                </div>

                {/* Top-right controls: Basemap override & Reset */}
                <div className="pointer-events-auto flex items-center gap-1.5">
                    <div
                        role="group"
                        aria-label="Basemap mode"
                        className="flex items-center gap-0.5 rounded-lg border border-line/85 bg-surface/92 p-1 shadow-lg backdrop-blur"
                    >
                        {[
                            { id: 'auto', label: 'Auto' },
                            { id: 'terrain', label: 'Relief', icon: Mountain },
                            { id: 'satellite', label: 'Satellite', icon: Satellite },
                        ].map((mode) => {
                            const Icon = mode.icon;
                            const active = basemapOverride === mode.id;

                            return (
                                <button
                                    key={mode.id}
                                    type="button"
                                    onClick={() => setBasemapOverride(mode.id)}
                                    aria-pressed={active}
                                    className={cn(
                                        'focus-ring inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors',
                                        active ? 'bg-brand-700 text-white shadow-sm' : 'text-muted hover:bg-canvas hover:text-ink',
                                    )}
                                >
                                    {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />}
                                    <span>{mode.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={handleReset}
                        title="Sync camera to scroll stage"
                        className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-line/85 bg-surface/92 text-muted shadow-lg backdrop-blur transition-colors hover:text-ink"
                    >
                        <LocateFixed className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                </div>
            </div>

            {/* Bottom-left: Stage selector pills + Selected feature card */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col items-start gap-2 sm:right-auto">
                {selectedBasin && (
                    <div className="pointer-events-auto w-[min(270px,calc(100vw-3rem))] animate-pop-in rounded-lg border border-line bg-surface/95 p-3 shadow-xl backdrop-blur">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: selectedBasin.color }} />
                                    {selectedBasin.code} · Major basin
                                </p>
                                <p className="mt-1 text-[13px] font-semibold text-ink">
                                    {selectedBasin.name}
                                    {selectedBasin.nameAlt ? ` (${selectedBasin.nameAlt})` : ''}
                                </p>
                                <p className="text-[11px] text-muted">{selectedBasin.region}</p>
                            </div>
                            <button
                                type="button"
                                onClick={handleReset}
                                aria-label="Close basin details"
                                className="focus-ring rounded p-1 text-muted transition-colors hover:text-ink"
                            >
                                <X className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                        </div>
                        <dl className="mt-2.5 grid grid-cols-2 gap-2 border-t border-line pt-2 text-[10.5px]">
                            <div>
                                <dt className="text-muted">Catchment area</dt>
                                <dd className="tabular font-semibold text-ink">{selectedBasin.areaKm2.toLocaleString()} km²</dd>
                            </div>
                            <div>
                                <dt className="text-muted">Mean elevation</dt>
                                <dd className="tabular font-semibold text-ink">{selectedBasin.elevationM.toLocaleString()} m</dd>
                            </div>
                        </dl>
                    </div>
                )}

                {selectedStation && (
                    <div className="pointer-events-auto w-[min(280px,calc(100vw-3rem))] animate-pop-in rounded-lg border border-line bg-surface/95 p-3 shadow-xl backdrop-blur">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">
                                    {selectedStation.id} · {selectedStation.basin}
                                </p>
                                <p className="mt-1 text-[13px] font-semibold text-ink">{selectedStation.name}</p>
                                <p className="text-[11px] text-muted">{selectedStation.stationClass}</p>
                            </div>
                            <button
                                type="button"
                                onClick={handleReset}
                                aria-label="Close station details"
                                className="focus-ring rounded p-1 text-muted transition-colors hover:text-ink"
                            >
                                <X className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                        </div>
                        <dl className="mt-2.5 grid grid-cols-2 gap-2 border-t border-line pt-2 text-[10.5px]">
                            <div>
                                <dt className="text-muted">Elevation</dt>
                                <dd className="tabular font-semibold text-ink">{selectedStation.elevationM.toLocaleString()} m</dd>
                            </div>
                            <div>
                                <dt className="text-muted">Coordinates</dt>
                                <dd className="tabular font-semibold text-ink">
                                    {selectedStation.coordinates[1].toFixed(2)}°N, {selectedStation.coordinates[0].toFixed(2)}°E
                                </dd>
                            </div>
                        </dl>
                        <p className="mt-2 border-t border-line pt-1.5 text-[10px] text-muted">{selectedStation.note}</p>
                    </div>
                )}

                {/* Stage quick-jump bar */}
                <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-line/85 bg-surface/92 p-1 shadow-lg backdrop-blur">
                    {GIS_STAGES.map((stage, index) => {
                        const active = index === activeStageIndex;

                        return (
                            <button
                                key={stage.id}
                                type="button"
                                onClick={() => {
                                    userFocusedRef.current = false;
                                    setSelectedBasin(null);
                                    setSelectedStation(null);
                                    onSelectStage?.(index);
                                }}
                                className={cn(
                                    'focus-ring inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors',
                                    active ? 'bg-brand-700 text-white shadow-sm' : 'text-muted hover:bg-canvas hover:text-ink',
                                )}
                            >
                                <span className="tabular text-[10px] opacity-75">{stage.step}</span>
                                <span className="hidden sm:inline">
                                    {index === 0 ? 'Basins (3D)' : index === 1 ? 'Abbay Focus' : 'Satellite & Stations'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
