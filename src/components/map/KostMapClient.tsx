'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import type { BasemapId, KostWithDistance, ReferencePoint } from '@/lib/types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsInfoUrl,
  formatDistance,
  getTipeColor,
} from '@/lib/geo-utils';
import { PALEMBANG_CENTER, PALEMBANG_DEFAULT_ZOOM } from '@/lib/landmarks';
import { CanvasHeatmapLayer } from './HeatmapLayer';
import { Plus, Minus, MapPin, Crosshair, Maximize2 } from 'lucide-react';

interface KostMapClientProps {
  kosts: KostWithDistance[];
  totalKostCount: number;
  totalRooms: number;
  selectedKost: KostWithDistance | null;
  onSelectKost: (kost: KostWithDistance | null) => void;
  basemap: BasemapId;
  showSatelliteLabels: boolean;
  referencePoint: ReferencePoint | null;
  radiusMeters: number | null;
  pickMode: boolean;
  onMapPickPoint: (lat: number, lng: number) => void;
  onLocateUser: () => void;
  geoLoading: boolean;
  showHeatmap: boolean;
  enableClustering: boolean;
  fitBoundsSignal: number;
  flyTarget: { lat: number; lng: number; zoom?: number; ts: number } | null;
  layoutSignal: number;
}

const BASEMAPS: Record<
  BasemapId,
  { name: string; url: string; attribution: string; maxZoom: number }
> = {
  satellite: {
    name: 'Esri Citra Satelit',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
  osm: {
    name: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  street: {
    name: 'Esri Street Map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; DeLorme, NAVTEQ, TomTom',
    maxZoom: 19,
  },
};

const SATELLITE_LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

function createKostMarkerIcon(tipe: KostWithDistance['tipeKost'], isSelected: boolean): L.DivIcon {
  const { hex } = getTipeColor(tipe);
  const size = isSelected ? 36 : 28;
  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      ${
        isSelected
          ? `<span style="position:absolute;inset:-6px;border-radius:9999px;background:${hex};opacity:0.35;animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;"></span>`
          : ''
      }
      <svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 6px rgba(0,0,0,0.65));">
        <path d="M18 3C11.3726 3 6 8.37258 6 15C6 22.875 18 33 18 33C18 33 30 22.875 30 15C30 8.37258 24.6274 3 18 3Z" fill="${hex}" stroke="#FFFFFF" stroke-width="${isSelected ? 2.6 : 2.1}"/>
        <circle cx="18" cy="14.5" r="4.5" fill="#FFFFFF"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html,
    className: `kost-pin-wrapper ${isSelected ? 'kost-pin-selected' : ''}`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size - 2],
    popupAnchor: [0, -(size - 6)],
  });
}

function createReferenceIcon(): L.DivIcon {
  return L.divIcon({
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:-7px;border-radius:9999px;background:#f59e0b;opacity:0.3;"></span>
        <div style="width:16px;height:16px;border-radius:9999px;background:#f59e0b;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.6);"></div>
      </div>
    `,
    className: 'kost-pin-wrapper',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPopupHtml(kost: KostWithDistance): string {
  const { hex } = getTipeColor(kost.tipeKost);
  const gmapsUrl = buildGoogleMapsDirectionsUrl(kost.latitude, kost.longitude);
  const gmapsInfoUrl = buildGoogleMapsInfoUrl(
    kost.namaKost,
    kost.kecamatan,
    kost.latitude,
    kost.longitude
  );
  const distanceHtml =
    kost.distanceMeters != null
      ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#fde68a;background:rgba(245,158,11,0.22);border:1px solid rgba(251,191,36,0.35);padding:2px 8px;border-radius:9999px;">${formatDistance(kost.distanceMeters)}</span>`
      : '';

  return `
    <div class="kost-popup-card">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;padding-right:22px;">
        <span style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:${hex};padding:2px 8px;border-radius:9999px;">${escapeHtml(kost.tipeKost)}</span>
        <span class="kost-popup-room-badge">${kost.jumlahKamar} kamar</span>
        ${distanceHtml}
      </div>
      <div class="kost-popup-title">${escapeHtml(kost.namaKost)}</div>
      <div class="kost-popup-price">${escapeHtml(kost.hargaDisplay)}</div>
      <div class="kost-popup-addr">${escapeHtml(kost.alamat)}</div>
      <div style="display:flex;gap:6px;">
        <a href="${gmapsInfoUrl}" target="_blank" rel="noopener noreferrer" class="kost-popup-detail-btn" style="text-align:center;text-decoration:none;display:inline-block;">Detail</a>
        <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;text-decoration:none;background:#1557a0;color:#ffffff;font-size:11.5px;font-weight:600;padding:6px 8px;border-radius:8px;">Rute Maps</a>
      </div>
    </div>
  `;
}

export default function KostMapClient({
  kosts,
  totalKostCount,
  totalRooms,
  selectedKost,
  onSelectKost,
  basemap,
  showSatelliteLabels,
  referencePoint,
  radiusMeters,
  pickMode,
  onMapPickPoint,
  onLocateUser,
  geoLoading,
  showHeatmap,
  enableClustering,
  fitBoundsSignal,
  flyTarget,
  layoutSignal,
}: KostMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const labelLayerRef = useRef<L.TileLayer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const refLayerRef = useRef<L.LayerGroup | null>(null);
  const heatLayerRef = useRef<CanvasHeatmapLayer | null>(null);

  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPickPoint);
  const onSelectRef = useRef(onSelectKost);
  pickModeRef.current = pickMode;
  onMapPickRef.current = onMapPickPoint;
  onSelectRef.current = onSelectKost;

  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: PALEMBANG_CENTER[0],
    lng: PALEMBANG_CENTER[1],
  });

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: PALEMBANG_CENTER,
      zoom: PALEMBANG_DEFAULT_ZOOM,
      zoomControl: false,
      minZoom: 10,
      maxZoom: 19,
    });

    L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 115 }).addTo(map);

    const cfg = BASEMAPS.satellite;
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);

    refLayerRef.current = L.layerGroup().addTo(map);
    heatLayerRef.current = new CanvasHeatmapLayer([]);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onMapPickRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    });

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      labelLayerRef.current = null;
      markerLayerRef.current = null;
      refLayerRef.current = null;
      heatLayerRef.current = null;
      markersByIdRef.current.clear();
    };
  }, []);

  // Re-measure Leaflet map size instantaneously via ResizeObserver without lag/jump
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el) return;
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false, pan: false });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Cursor hint when pickMode active
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.style.cursor = pickMode ? 'crosshair' : '';
    }
  }, [pickMode]);

  // Switch basemap & satellite labels overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      map.removeLayer(labelLayerRef.current);
      labelLayerRef.current = null;
    }

    const cfg = BASEMAPS[basemap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();

    if (basemap === 'satellite' && showSatelliteLabels) {
      labelLayerRef.current = L.tileLayer(SATELLITE_LABELS_URL, {
        maxZoom: 19,
        opacity: 0.88,
      }).addTo(map);
    }
  }, [basemap, showSatelliteLabels]);

  // Render Kost markers (with or without clustering)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markerLayerRef.current) {
      map.removeLayer(markerLayerRef.current);
      markerLayerRef.current = null;
    }
    markersByIdRef.current.clear();

    const layerGroup: L.LayerGroup = enableClustering
      ? L.markerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 46,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          iconCreateFunction: (cluster) => {
            const count = cluster.getChildCount();
            const sizeClass =
              count >= 30
                ? 'kost-cluster-lg'
                : count >= 10
                  ? 'kost-cluster-md'
                  : 'kost-cluster-sm';
            const dim = count >= 30 ? 46 : count >= 10 ? 40 : 34;
            return L.divIcon({
              html: `<div class="kost-cluster-bubble ${sizeClass}">${count}</div>`,
              className: 'kost-cluster-icon',
              iconSize: [dim, dim],
            });
          },
        })
      : L.layerGroup();

    for (const kost of kosts) {
      const isSelected = selectedKost?.id === kost.id;
      const marker = L.marker([kost.latitude, kost.longitude], {
        icon: createKostMarkerIcon(kost.tipeKost, isSelected),
        zIndexOffset: isSelected ? 600 : 0,
      });

      marker.bindPopup(buildPopupHtml(kost), { maxWidth: 295 });

      marker.on('popupopen', (ev) => {
        const el = ev.popup.getElement();
        if (!el) return;
        const btn = el.querySelector<HTMLButtonElement>('[data-detail-id]');
        if (btn) {
          btn.onclick = () => {
            onSelectRef.current(kost);
          };
        }
      });

      marker.on('click', () => {
        if (!pickModeRef.current) {
          onSelectRef.current(kost);
        }
      });

      layerGroup.addLayer(marker);
      markersByIdRef.current.set(kost.id, marker);
    }

    layerGroup.addTo(map);
    markerLayerRef.current = layerGroup;
  }, [kosts, enableClustering, selectedKost?.id]);

  // Sync Heatmap layer
  useEffect(() => {
    const map = mapRef.current;
    const heat = heatLayerRef.current;
    if (!map || !heat) return;

    const pts: [number, number, number][] = kosts.map((k) => [
      k.latitude,
      k.longitude,
      Math.min(1.6, Math.max(0.75, (k.jumlahKamar || 8) / 14)),
    ]);
    heat.setPoints(pts);

    if (showHeatmap) {
      if (!map.hasLayer(heat)) heat.addTo(map);
    } else if (map.hasLayer(heat)) {
      map.removeLayer(heat);
    }
  }, [kosts, showHeatmap]);

  // Render Reference Point + Buffer Circle
  useEffect(() => {
    const map = mapRef.current;
    const group = refLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (!referencePoint) return;

    const center: [number, number] = [referencePoint.lat, referencePoint.lng];

    if (radiusMeters && radiusMeters > 0) {
      L.circle(center, {
        radius: radiusMeters,
        color: '#f59e0b',
        weight: 2,
        dashArray: '6 6',
        fillColor: '#f59e0b',
        fillOpacity: 0.14,
      }).addTo(group);
    }

    const refMarker = L.marker(center, {
      icon: createReferenceIcon(),
      zIndexOffset: 700,
    }).addTo(group);

    refMarker.bindTooltip(
      `<strong>Titik Acuan:</strong> ${escapeHtml(referencePoint.label)}${
        radiusMeters ? ` (Radius ${formatDistance(radiusMeters)})` : ''
      }`,
      { direction: 'top', offset: [0, -14] }
    );

    if (radiusMeters && radiusMeters > 0) {
      const bounds = L.latLng(center).toBounds(radiusMeters * 2.25);
      map.flyToBounds(bounds, { padding: [48, 48], duration: 0.7 });
    } else {
      map.flyTo(center, 14, { duration: 0.7 });
    }
  }, [referencePoint, radiusMeters]);

  // Focus selected kost smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedKost) return;

    const marker = markersByIdRef.current.get(selectedKost.id);
    if (!marker) return;

    const layer = markerLayerRef.current;
    if (enableClustering && layer && 'zoomToShowLayer' in layer) {
      (layer as L.MarkerClusterGroup).zoomToShowLayer(marker, () => {
        map.panTo(marker.getLatLng(), { animate: true });
        marker.openPopup();
      });
    } else {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.55 });
      marker.openPopup();
    }
  }, [selectedKost, enableClustering]);

  // Fit bounds signal
  useEffect(() => {
    if (fitBoundsSignal === 0) return;
    const map = mapRef.current;
    if (!map) return;

    if (kosts.length === 0) {
      map.flyTo(PALEMBANG_CENTER, PALEMBANG_DEFAULT_ZOOM, { duration: 0.6 });
      return;
    }

    const bounds = L.latLngBounds(kosts.map((k) => [k.latitude, k.longitude] as [number, number]));
    map.flyToBounds(bounds, { padding: [54, 54], maxZoom: 15, duration: 0.65 });
  }, [fitBoundsSignal, kosts]);

  // Manual flyTo target (from LOKASI dock preset)
  useEffect(() => {
    if (!flyTarget || !mapRef.current) return;
    mapRef.current.flyTo([flyTarget.lat, flyTarget.lng], flyTarget.zoom ?? 15, { duration: 0.7 });
  }, [flyTarget]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1620]">
      <div ref={containerRef} className="z-0 h-full w-full" />

      {/* Top-Center NASA FIRMS-Style Telemetry Strip */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-[450] hidden -translate-x-1/2 sm:block">
        <div className="flex items-center gap-5 rounded-b-lg border border-t-0 border-white/15 bg-[#12161d]/80 px-5 py-1.5 text-[11px] font-medium tracking-wide text-slate-200 shadow-lg backdrop-blur-md">
          <span className="font-mono text-slate-100">
            Lat: {cursorCoords.lat.toFixed(4)}°, Lon: {cursorCoords.lng.toFixed(4)}°
          </span>
          <span className="h-3 w-px bg-white/20" />
          <span className="font-semibold uppercase tracking-wider text-slate-100">
            KOST PALEMBANG:{' '}
            <span className="text-sky-300">
              {kosts.length === totalKostCount
                ? `${totalKostCount} LOKASI`
                : `${kosts.length} / ${totalKostCount} LOKASI`}
            </span>{' '}
            <span className="text-slate-400">({totalRooms.toLocaleString('id-ID')} KAMAR)</span>
          </span>
        </div>
      </div>

      {/* Pick Mode Floating Banner */}
      {pickMode && (
        <div className="pointer-events-none absolute left-1/2 top-11 z-[500] -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-600/95 px-4 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur">
            <Crosshair className="h-4 w-4 animate-pulse" />
            Klik sembarang lokasi di peta untuk menentukan titik pusat radius
          </div>
        </div>
      )}

      {/* Top-Left FIRMS Translucent Zoom (+) (-) & GPS Pin Buttons */}
      <div className="absolute left-3.5 top-3.5 z-[450] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-md border border-white/20 bg-[#181c23]/75 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-8 w-8 items-center justify-center border-b border-white/15 text-white transition-colors hover:bg-white/15"
            title="Perbesar peta"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-8 w-8 items-center justify-center text-white transition-colors hover:bg-white/15"
            title="Perkecil peta"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onLocateUser}
          disabled={geoLoading}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-[#181c23]/75 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15 disabled:opacity-50"
          title="Temukan lokasi GPS saya"
          aria-label="Lokasi GPS saya"
        >
          <MapPin className={`h-4 w-4 ${geoLoading ? 'animate-bounce text-amber-300' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => {
            const map = mapRef.current;
            if (!map) return;
            if (kosts.length > 0) {
              const bounds = L.latLngBounds(
                kosts.map((k) => [k.latitude, k.longitude] as [number, number])
              );
              map.flyToBounds(bounds, { padding: [54, 54], maxZoom: 15, duration: 0.6 });
            } else {
              map.flyTo(PALEMBANG_CENTER, PALEMBANG_DEFAULT_ZOOM, { duration: 0.6 });
            }
          }}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-[#181c23]/75 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15"
          title="Sesuaikan peta ke seluruh hasil kost"
          aria-label="Fit peta"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
