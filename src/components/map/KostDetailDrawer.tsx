'use client';

import { useState } from 'react';
import type { KostWithDistance } from '@/lib/types';
import {
  buildGoogleMapsDirectionsUrl,
  formatDistance,
  getTipeColor,
} from '@/lib/geo-utils';
import {
  X,
  MapPin,
  BedDouble,
  Navigation,
  Copy,
  Check,
  Compass,
} from 'lucide-react';

interface KostDetailDrawerProps {
  kost: KostWithDistance | null;
  onClose: () => void;
  referenceLabel?: string | null;
}

export default function KostDetailDrawer({
  kost,
  onClose,
  referenceLabel,
}: KostDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!kost) return null;

  const badge = getTipeColor(kost.tipeKost);
  const coordsText = `${kost.latitude}, ${kost.longitude}`;
  const gmapsUrl = buildGoogleMapsDirectionsUrl(kost.latitude, kost.longitude);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coordsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="absolute bottom-20 left-3 right-3 z-[550] max-h-[68vh] overflow-y-auto rounded-xl border border-white/15 bg-[#161920]/95 text-slate-100 shadow-2xl backdrop-blur-md custom-scrollbar sm:bottom-auto sm:left-auto sm:right-3.5 sm:top-16 sm:w-[355px] sm:max-h-[calc(100%-6.5rem)]">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#161920]/95 px-4 py-3.5 backdrop-blur">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
              Kost {kost.tipeKost}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-200">
              {kost.kecamatan}
            </span>
          </div>
          <h3 className="text-base font-bold leading-snug text-white">
            {kost.namaKost}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Tutup detail kost"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-3.5 p-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-300">
              Tarif Bulanan
            </p>
            <p className="mt-1 text-sm font-extrabold text-emerald-200">
              {kost.hargaDisplay}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
              Kapasitas
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-white">
              <BedDouble className="h-4 w-4 text-slate-400" />
              {kost.jumlahKamar} Kamar
            </p>
          </div>
        </div>

        {kost.distanceMeters != null && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-amber-200">
              <Compass className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="truncate font-medium">
                Jarak dari {referenceLabel || 'Titik Acuan'}
              </span>
            </div>
            <span className="shrink-0 font-bold text-amber-300">
              {formatDistance(kost.distanceMeters)}
            </span>
          </div>
        )}

        <div className="space-y-1">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            Alamat Lengkap
          </p>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-200">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <span>{kost.alamat}</span>
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            Koordinat Geografis (WGS84)
          </p>
          <div className="flex items-center justify-between rounded-lg border border-white/15 bg-black/35 px-3 py-2">
            <code className="font-mono text-xs text-slate-200">{coordsText}</code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Salin
                </>
              )}
            </button>
          </div>
        </div>

        <a
          href={gmapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1557a0] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#1d66b8]"
        >
          <Navigation className="h-4 w-4" />
          Buka Rute di Google Maps
        </a>
      </div>
    </div>
  );
}
