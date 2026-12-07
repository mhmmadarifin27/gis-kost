'use client';

import type { ReferencePoint } from '@/lib/types';
import { PALEMBANG_LANDMARKS } from '@/lib/landmarks';
import {
  Crosshair,
  LocateFixed,
  Radar,
  Trash2,
  MapPin,
} from 'lucide-react';

interface BufferControlProps {
  referencePoint: ReferencePoint | null;
  onChangeReference: (pt: ReferencePoint | null) => void;
  radiusMeters: number | null;
  onChangeRadius: (radius: number | null) => void;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onLocateUser: () => void;
  geoLoading: boolean;
  geoError: string | null;
}

const RADIUS_OPTIONS = [
  { label: '500 m', value: 500 },
  { label: '1 km', value: 1000 },
  { label: '2 km', value: 2000 },
  { label: '3 km', value: 3000 },
  { label: '5 km', value: 5000 },
  { label: 'Semua', value: null },
];

export default function BufferControl({
  referencePoint,
  onChangeReference,
  radiusMeters,
  onChangeRadius,
  pickMode,
  onTogglePickMode,
  onLocateUser,
  geoLoading,
  geoError,
}: BufferControlProps) {
  return (
    <div className="space-y-4 p-4 text-slate-200">
      <div className="space-y-3.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
              <Radar className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">Analisis Radius (Buffer)</h3>
              <p className="text-[11px] text-slate-300">Ukur jarak Haversine &amp; kost terdekat</p>
            </div>
          </div>
          {referencePoint && (
            <button
              type="button"
              onClick={() => onChangeReference(null)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-slate-300">
            Titik Acuan Kampus / Landmark Palembang
          </label>
          <select
            value={
              referencePoint &&
              PALEMBANG_LANDMARKS.some((l) => l.id === referencePoint.id)
                ? referencePoint.id
                : ''
            }
            onChange={(e) => {
              const found = PALEMBANG_LANDMARKS.find((l) => l.id === e.target.value);
              if (found) {
                onChangeReference(found);
                if (!radiusMeters) onChangeRadius(2000);
              } else {
                onChangeReference(null);
              }
            }}
            className="w-full rounded-lg border border-white/15 bg-[#12151a] px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="">-- Pilih kampus / landmark --</option>
            <optgroup label="Kampus Utama Palembang">
              {PALEMBANG_LANDMARKS.filter((l) => l.category === 'kampus').map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Landmark Kota">
              {PALEMBANG_LANDMARKS.filter((l) => l.category === 'landmark').map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onTogglePickMode}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
              pickMode
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/15'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {pickMode ? 'Klik Peta...' : 'Pilih di Peta'}
          </button>

          <button
            type="button"
            onClick={onLocateUser}
            disabled={geoLoading}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition-all hover:bg-white/15 disabled:opacity-50"
          >
            <LocateFixed className={`h-3.5 w-3.5 ${geoLoading ? 'animate-spin' : ''}`} />
            {geoLoading ? 'Mencari...' : 'Lokasi GPS'}
          </button>
        </div>

        {geoError && (
          <p className="rounded-lg bg-red-500/20 px-2.5 py-1.5 text-[11px] text-red-200">
            {geoError}
          </p>
        )}

        {referencePoint && (
          <div className="rounded-lg border border-white/15 bg-black/35 p-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{referencePoint.label}</span>
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              {referencePoint.lat}, {referencePoint.lng}
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-slate-300">
            Radius Buffer Pencarian
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusMeters === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  disabled={!referencePoint}
                  onClick={() => onChangeRadius(opt.value)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    active && referencePoint
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-400">
        Tip: Pilih kampus/landmark atau klik <strong className="text-slate-200">Pilih di Peta</strong>,
        lalu klik titik mana saja di peta Palembang untuk mengukur jarak dan memfilter kost terdekat.
      </p>
    </div>
  );
}
