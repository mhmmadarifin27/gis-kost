'use client';

import { useEffect, useRef, useState } from 'react';
import type { SortOption, TipeKost } from '@/lib/types';
import { formatRupiah } from '@/lib/geo-utils';
import {
  Search,
  X,
  ChevronDown,
  SlidersHorizontal,
  MapPin,
  Wallet,
  Users,
  Check,
  RotateCcw,
  ArrowUpDown,
  BedDouble,
} from 'lucide-react';

export interface KecamatanOption {
  name: string;
  count: number;
}

interface FilterBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  selectedTipe: TipeKost | 'Semua';
  onTipeChange: (t: TipeKost | 'Semua') => void;
  tipeCounts: Record<TipeKost, number>;
  totalKostCount: number;
  selectedKecamatan: string;
  onKecamatanChange: (k: string) => void;
  kecamatanOptions: KecamatanOption[];
  pricePreset: string;
  minPrice: number;
  maxPrice: number;
  includeMissingPrice: boolean;
  onApplyPricePreset: (presetId: string, min: number, max: number, includeMissing: boolean) => void;
  onMaxPriceSliderChange: (val: number) => void;
  onToggleIncludeMissing: (v: boolean) => void;
  minRooms: number;
  onMinRoomsChange: (r: number) => void;
  sortBy: SortOption;
  onSortChange: (s: SortOption) => void;
  hasReferencePoint: boolean;
  filteredCount: number;
  activeFilterCount: number;
  onResetAll: () => void;
}

type OpenMenu = 'tipe' | 'harga' | 'area' | 'more' | 'sort' | null;

const PRICE_PRESETS = [
  { id: 'all', label: 'Semua Harga', desc: 'Seluruh tarif', min: 0, max: 3_000_000, includeMissing: true },
  { id: 'budget', label: '≤ Rp800 rb', desc: 'Hemat mahasiswa', min: 0, max: 800_000, includeMissing: false },
  { id: 'mid', label: '800rb – 1,2jt', desc: 'Menengah populer', min: 800_000, max: 1_200_000, includeMissing: false },
  { id: 'premium', label: '> Rp1,2 jt', desc: 'Fasilitas lengkap', min: 1_200_001, max: 3_000_000, includeMissing: false },
] as const;

const SORT_LABELS: Record<SortOption, string> = {
  nama: 'Nama A–Z',
  termurah: 'Termurah',
  termahal: 'Termahal',
  kamar: 'Kamar Terbanyak',
  terdekat: 'Terdekat',
};

export default function FilterBar({
  query,
  onQueryChange,
  selectedTipe,
  onTipeChange,
  tipeCounts,
  totalKostCount,
  selectedKecamatan,
  onKecamatanChange,
  kecamatanOptions,
  pricePreset,
  minPrice,
  maxPrice,
  includeMissingPrice,
  onApplyPricePreset,
  onMaxPriceSliderChange,
  onToggleIncludeMissing,
  minRooms,
  onMinRoomsChange,
  sortBy,
  onSortChange,
  hasReferencePoint,
  filteredCount,
  activeFilterCount,
  onResetAll,
}: FilterBarProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [areaSearch, setAreaSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggle = (menu: OpenMenu) => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const isPriceActive = minPrice > 0 || maxPrice < 3_000_000 || !includeMissingPrice;
  const pricePillLabel =
    pricePreset === 'budget'
      ? '≤ Rp800 rb'
      : pricePreset === 'mid'
        ? '800rb–1,2jt'
        : pricePreset === 'premium'
          ? '> Rp1,2 jt'
          : maxPrice < 3_000_000
            ? `≤ ${(maxPrice / 1_000_000).toFixed(1).replace('.', ',')} jt`
            : 'Harga';

  const tipePillStyle =
    selectedTipe === 'Putri'
      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
      : selectedTipe === 'Putra'
        ? 'border-blue-400/50 bg-blue-500/20 text-blue-200'
        : selectedTipe === 'Campuran'
          ? 'border-teal-400/50 bg-teal-500/20 text-teal-200'
          : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10';

  const filteredAreas = kecamatanOptions.filter((k) =>
    k.name.toLowerCase().includes(areaSearch.trim().toLowerCase())
  );

  return (
    <div
      ref={wrapperRef}
      className="relative z-30 border-b border-white/10 bg-[#181b21] px-3.5 pb-2.5 pt-3"
    >
      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Cari nama kost, jalan, atau kecamatan..."
          className="w-full rounded-lg border border-white/15 bg-black/35 py-2 pl-9 pr-8 text-xs font-medium text-white placeholder:text-slate-400 focus:border-sky-400/70 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Hapus pencarian"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown Filter Pills */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => toggle('tipe')}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${tipePillStyle}`}
        >
          <Users className="h-3 w-3 opacity-80" />
          <span>{selectedTipe === 'Semua' ? 'Tipe' : selectedTipe}</span>
          <ChevronDown
            className={`h-3 w-3 transition-transform ${openMenu === 'tipe' ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={() => toggle('harga')}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
            isPriceActive
              ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10'
          }`}
        >
          <Wallet className="h-3 w-3 opacity-80" />
          <span>{pricePillLabel}</span>
          <ChevronDown
            className={`h-3 w-3 transition-transform ${openMenu === 'harga' ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={() => toggle('area')}
          className={`inline-flex max-w-[130px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
            selectedKecamatan !== 'Semua'
              ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10'
          }`}
        >
          <MapPin className="h-3 w-3 shrink-0 opacity-80" />
          <span className="truncate">
            {selectedKecamatan === 'Semua' ? 'Kecamatan' : selectedKecamatan}
          </span>
          <ChevronDown
            className={`h-3 w-3 shrink-0 transition-transform ${openMenu === 'area' ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={() => toggle('more')}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
            minRooms > 0
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10'
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>{minRooms > 0 ? `≥${minRooms} kmr` : 'Kamar'}</span>
        </button>
      </div>

      {/* Result Summary + Reset + Sort */}
      <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">
            Menampilkan <strong className="text-white">{filteredCount}</strong> kost
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setOpenMenu(null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-red-300 hover:bg-red-500/30"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset ({activeFilterCount})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggle('sort')}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ArrowUpDown className="h-3 w-3 text-slate-400" />
          <span>{SORT_LABELS[sortBy]}</span>
          <ChevronDown
            className={`h-3 w-3 text-slate-400 transition-transform ${openMenu === 'sort' ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* ================= FLOATING POPOVERS ================= */}

      {openMenu === 'tipe' && (
        <div className="absolute left-3 right-3 top-full z-40 mt-1.5 rounded-xl border border-white/15 bg-[#1d2129] p-2 shadow-2xl">
          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Pilih Kategori Kost
          </p>
          <div className="space-y-1">
            {(
              [
                { value: 'Semua', label: 'Semua Tipe', count: totalKostCount, dot: 'bg-slate-400' },
                { value: 'Campuran', label: 'Kost Campuran', count: tipeCounts.Campuran, dot: 'bg-teal-400' },
                { value: 'Putri', label: 'Kost Putri', count: tipeCounts.Putri, dot: 'bg-rose-400' },
                { value: 'Putra', label: 'Kost Putra', count: tipeCounts.Putra, dot: 'bg-blue-400' },
              ] as const
            ).map((item) => {
              const active = selectedTipe === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    onTipeChange(item.value);
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                    active ? 'bg-[#1557a0] text-white' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                    {item.label}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10.5px] font-bold text-slate-300">
                      {item.count}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-white" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openMenu === 'harga' && (
        <div className="absolute left-3 right-3 top-full z-40 mt-1.5 max-h-[60vh] space-y-3 overflow-y-auto rounded-xl border border-white/15 bg-[#1d2129] p-3.5 shadow-2xl custom-scrollbar">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Tarif Bulanan
            </p>
            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
              {minPrice > 0
                ? `${formatRupiah(minPrice)} – ${formatRupiah(maxPrice)}`
                : `≤ ${formatRupiah(maxPrice)}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRICE_PRESETS.map((p) => {
              const active = pricePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onApplyPricePreset(p.id, p.min, p.max, p.includeMissing)}
                  className={`rounded-lg border p-2 text-left transition-all ${
                    active
                      ? 'border-sky-400 bg-[#1557a0] text-white'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <p className="text-xs font-bold">{p.label}</p>
                  <p className="mt-0.5 text-[10px] text-slate-300/80">{p.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 rounded-lg bg-black/30 p-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span>Batas maksimal</span>
              <span className="font-bold text-emerald-400">{formatRupiah(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={500_000}
              max={3_000_000}
              step={100_000}
              value={maxPrice}
              onChange={(e) => onMaxPriceSliderChange(parseInt(e.target.value, 10))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-sky-500"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>Rp500 rb</span>
              <span>Rp1,5 jt</span>
              <span>Rp3 jt</span>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-300">
            <input
              type="checkbox"
              checked={includeMissingPrice}
              onChange={(e) => onToggleIncludeMissing(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-sky-500"
            />
            Sertakan kost tanpa info harga
          </label>

          <button
            type="button"
            onClick={() => setOpenMenu(null)}
            className="w-full rounded-lg bg-[#1557a0] py-2 text-xs font-semibold text-white hover:bg-[#1d66b8]"
          >
            Tampilkan {filteredCount} Kost
          </button>
        </div>
      )}

      {openMenu === 'area' && (
        <div className="absolute left-3 right-3 top-full z-40 mt-1.5 rounded-xl border border-white/15 bg-[#1d2129] p-2.5 shadow-2xl">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={areaSearch}
              onChange={(e) => setAreaSearch(e.target.value)}
              placeholder="Cari kecamatan..."
              className="w-full rounded-lg border border-white/15 bg-black/35 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-sky-400/60 focus:outline-none"
            />
          </div>

          <div className="max-h-56 space-y-0.5 overflow-y-auto custom-scrollbar">
            <button
              type="button"
              onClick={() => {
                onKecamatanChange('Semua');
                setAreaSearch('');
                setOpenMenu(null);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                selectedKecamatan === 'Semua'
                  ? 'bg-[#1557a0] text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <span>Semua Kecamatan</span>
              <span className="text-[11px] text-slate-300">{totalKostCount}</span>
            </button>

            {filteredAreas.map((k) => {
              const active = selectedKecamatan === k.name;
              return (
                <button
                  key={k.name}
                  type="button"
                  onClick={() => {
                    onKecamatanChange(k.name);
                    setAreaSearch('');
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                    active ? 'bg-[#1557a0] text-white' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">{k.name}</span>
                  <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10.5px] font-bold text-slate-300">
                    {k.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openMenu === 'more' && (
        <div className="absolute left-3 right-3 top-full z-40 mt-1.5 space-y-2.5 rounded-xl border border-white/15 bg-[#1d2129] p-3.5 shadow-2xl">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            <BedDouble className="h-3.5 w-3.5" />
            Minimum Jumlah Kamar
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { value: 0, label: 'Semua' },
              { value: 10, label: '≥ 10 Kmr' },
              { value: 20, label: '≥ 20 Kmr' },
            ].map((opt) => {
              const active = minRooms === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onMinRoomsChange(opt.value);
                    setOpenMenu(null);
                  }}
                  className={`rounded-lg border py-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-sky-400 bg-[#1557a0] text-white'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openMenu === 'sort' && (
        <div className="absolute right-3 top-full z-40 mt-1.5 w-48 rounded-xl border border-white/15 bg-[#1d2129] p-1.5 shadow-2xl">
          {(
            [
              'nama',
              'termurah',
              'termahal',
              'kamar',
              ...(hasReferencePoint ? (['terdekat'] as const) : []),
            ] as SortOption[]
          ).map((opt) => {
            const active = sortBy === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onSortChange(opt);
                  setOpenMenu(null);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${
                  active ? 'bg-[#1557a0] text-white' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <span>{SORT_LABELS[opt]}</span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
