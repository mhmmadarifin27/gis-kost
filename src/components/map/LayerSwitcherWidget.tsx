'use client';

import { useEffect, useRef, useState } from 'react';
import type { BasemapId } from '@/lib/types';
import { Layers, Grid2x2, CircleDot, Tag, X } from 'lucide-react';

interface LayerSwitcherWidgetProps {
  basemap: BasemapId;
  onChangeBasemap: (b: BasemapId) => void;
  enableClustering: boolean;
  onToggleClustering: () => void;
  showHeatmap: boolean;
  onToggleHeatmap: () => void;
  showSatelliteLabels: boolean;
  onToggleSatelliteLabels: () => void;
  shiftRight?: boolean;
  railExpanded?: boolean;
}

// Real Palembang tile (z=13, x=6479, y=4164) for authentic Google Maps-style thumbnails
const LAYER_CARDS: { id: BasemapId; label: string; thumb: string }[] = [
  {
    id: 'satellite',
    label: 'Satelit',
    thumb:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/4164/6479',
  },
  {
    id: 'osm',
    label: 'Default (OSM)',
    thumb: 'https://tile.openstreetmap.org/13/6479/4164.png',
  },
  {
    id: 'street',
    label: 'Street',
    thumb:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/13/4164/6479',
  },
];

export default function LayerSwitcherWidget({
  basemap,
  onChangeBasemap,
  enableClustering,
  onToggleClustering,
  showHeatmap,
  onToggleHeatmap,
  showSatelliteLabels,
  onToggleSatelliteLabels,
  shiftRight = false,
  railExpanded = false,
}: LayerSwitcherWidgetProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Show opposite preview thumbnail on the main button (just like Google Maps!)
  const mainPreviewThumb =
    basemap === 'satellite' ? LAYER_CARDS[1].thumb : LAYER_CARDS[0].thumb;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const leftClass = shiftRight
    ? 'md:left-[400px] left-4'
    : railExpanded
      ? 'left-[156px]'
      : 'left-4';

  return (
    <div
      ref={rootRef}
      className={`absolute bottom-4 z-[510] flex items-end gap-2.5 ${leftClass}`}
    >
      {/* Google Maps-Style Square Thumbnail Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`group relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border-[2.5px] bg-slate-800 shadow-[0_4px_18px_rgba(0,0,0,0.45)] transition-all hover:scale-[1.03] active:scale-[0.98] ${
          open ? 'border-sky-400 ring-2 ring-sky-400/40' : 'border-white'
        }`}
        title="Ganti lapisan peta (Satelit, OSM, Street)"
        aria-label="Lapisan peta"
      >
        <img
          src={mainPreviewThumb}
          alt="Pratinjau Lapisan Peta"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-1.5 flex items-center justify-center gap-1 px-1 text-white drop-shadow">
          <Layers className="h-3.5 w-3.5 shrink-0 stroke-[2.4]" />
          <span className="text-[11px] font-bold tracking-tight">Lapisan</span>
        </div>
      </button>

      {/* Expandable Google Maps-Style Layer Picker Drawer */}
      {open && (
        <div className="w-[272px] rounded-2xl border border-slate-200/95 bg-white p-3 text-slate-900 shadow-[0_12px_36px_rgba(15,23,42,0.3)] sm:w-[292px]">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Jenis Peta
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup panel lapisan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 3 Visual Basemap Thumbnails */}
          <div className="grid grid-cols-3 gap-2">
            {LAYER_CARDS.map((card) => {
              const active = basemap === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onChangeBasemap(card.id)}
                  className="group flex flex-col items-center gap-1.5 text-center"
                >
                  <div
                    className={`relative h-14 w-full overflow-hidden rounded-xl border-2 transition-all ${
                      active
                        ? 'border-[#1557a0] ring-2 ring-blue-500/25'
                        : 'border-slate-200 group-hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={card.thumb}
                      alt={card.label}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <span
                    className={`text-[11px] font-semibold leading-tight ${
                      active ? 'font-bold text-[#1557a0]' : 'text-slate-600'
                    }`}
                  >
                    {card.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detail Peta / Overlay Toggles */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Detail Peta
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onToggleClustering}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[10.5px] font-semibold transition-colors ${
                  enableClustering
                    ? 'border-[#1557a0] bg-blue-50 text-[#1557a0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Grid2x2 className="h-4 w-4" />
                <span>Klaster</span>
              </button>

              <button
                type="button"
                onClick={onToggleHeatmap}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[10.5px] font-semibold transition-colors ${
                  showHeatmap
                    ? 'border-[#1557a0] bg-blue-50 text-[#1557a0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <CircleDot className="h-4 w-4" />
                <span>Kepadatan</span>
              </button>

              <button
                type="button"
                disabled={basemap !== 'satellite'}
                onClick={onToggleSatelliteLabels}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[10.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  basemap === 'satellite' && showSatelliteLabels
                    ? 'border-[#1557a0] bg-blue-50 text-[#1557a0]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
                title="Tampilkan label wilayah di peta satelit"
              >
                <Tag className="h-4 w-4" />
                <span>Label</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
