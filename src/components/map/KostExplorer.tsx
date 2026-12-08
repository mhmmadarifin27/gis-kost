'use client';

import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type {
  BasemapId,
  KostProperties,
  KostWithDistance,
  ReferencePoint,
  SortOption,
  TipeKost,
} from '@/lib/types';
import {
  buildCSVFromKostList,
  buildGeoJSONFromKostList,
  formatDistance,
  formatRupiah,
  getTipeColor,
  haversineDistanceMeters,
  triggerFileDownload,
} from '@/lib/geo-utils';
import FilterBar from './FilterBar';
import KostDetailDrawer from './KostDetailDrawer';
import BufferControl from './BufferControl';
import LayerSwitcherWidget from './LayerSwitcherWidget';
import {
  Globe,
  ListFilter,
  CircleDot,
  Radar,
  BarChart3,
  Download,
  Info,
  MessageSquare,
  MapPin,
  BedDouble,
  Navigation,
  X,
  Search,
  Share2,
  FileJson,
  FileSpreadsheet,
  List,
} from 'lucide-react';

const KostMapClient = dynamic(() => import('./KostMapClient'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#0d1620] text-slate-300">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-sky-500 border-t-transparent" />
      <p className="text-sm font-medium">Memuat Peta Citra Satelit &amp; Data SIG Kost...</p>
    </div>
  ),
});

interface KostExplorerProps {
  initialKosts: KostProperties[];
}

type ActivePanel = 'list' | 'radius' | 'stats' | 'export' | null;

export default function KostExplorer({ initialKosts }: KostExplorerProps) {
  const searchParams = useSearchParams();

  // Console state: starts clean full-bleed map
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [railExpanded, setRailExpanded] = useState(false);
  const [legendOpen, setLegendOpen] = useState(true);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchText, setQuickSearchText] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [layoutSignal, setLayoutSignal] = useState(0);

  // Map layer & basemap state (Satellite default, clustering & labels off by default)
  const [basemap, setBasemap] = useState<BasemapId>('satellite');
  const [showSatelliteLabels, setShowSatelliteLabels] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [enableClustering, setEnableClustering] = useState(false);
  const [fitBoundsSignal, setFitBoundsSignal] = useState(0);

  // Filters
  const [query, setQuery] = useState('');
  const [selectedTipe, setSelectedTipe] = useState<TipeKost | 'Semua'>('Semua');
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('Semua');
  const [pricePreset, setPricePreset] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(3_000_000);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [minRooms, setMinRooms] = useState<number>(0);
  const [includeMissingPrice, setIncludeMissingPrice] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<SortOption>('nama');

  // Selection & Spatial Buffer
  const [selectedKostId, setSelectedKostId] = useState<string | null>(null);
  const [referencePoint, setReferencePoint] = useState<ReferencePoint | null>(null);
  const [radiusMeters, setRadiusMeters] = useState<number | null>(2000);
  const [pickMode, setPickMode] = useState<boolean>(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const quickInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2400);
  }, []);

  // Listen to Navbar header events (hamburger & Quick Search)
  useEffect(() => {
    const onToggleRail = () => {
      setRailExpanded((v) => !v);
      setLayoutSignal((n) => n + 1);
    };
    const onQuickSearch = () => {
      setQuickSearchOpen(true);
      window.setTimeout(() => quickInputRef.current?.focus(), 60);
    };
    window.addEventListener('sig-toggle-rail', onToggleRail);
    window.addEventListener('sig-open-quick-search', onQuickSearch);
    return () => {
      window.removeEventListener('sig-toggle-rail', onToggleRail);
      window.removeEventListener('sig-open-quick-search', onQuickSearch);
    };
  }, []);

  // Sync URL params on mount
  useEffect(() => {
    const q = searchParams.get('q');
    const tipe = searchParams.get('tipe');
    const kec = searchParams.get('kecamatan');
    const max = searchParams.get('max');
    const qs = searchParams.get('quicksearch');

    if (qs === '1') {
      setQuickSearchOpen(true);
      window.history.replaceState(null, '', '/');
    }
    if (q) {
      setQuery(q);
      setActivePanel('list');
    }
    if (tipe === 'Putri' || tipe === 'Putra' || tipe === 'Campuran') {
      setSelectedTipe(tipe);
      setActivePanel('list');
    }
    if (kec) {
      setSelectedKecamatan(kec);
      setActivePanel('list');
    }
    if (max) {
      const parsed = parseInt(max, 10);
      if (!Number.isNaN(parsed)) {
        setMaxPrice(parsed);
        setPricePreset(parsed <= 800_000 ? 'budget' : 'custom');
        setIncludeMissingPrice(false);
        setActivePanel('list');
      }
    }
  }, [searchParams]);

  const tipeCounts = useMemo<Record<TipeKost, number>>(() => {
    const c: Record<TipeKost, number> = { Campuran: 0, Putri: 0, Putra: 0 };
    for (const k of initialKosts) c[k.tipeKost]++;
    return c;
  }, [initialKosts]);

  const kecamatanOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const k of initialKosts) {
      counts.set(k.kecamatan, (counts.get(k.kecamatan) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }, [initialKosts]);

  const filteredKosts = useMemo<KostWithDistance[]>(() => {
    const q = query.trim().toLowerCase();

    const result: KostWithDistance[] = [];
    for (const k of initialKosts) {
      if (selectedTipe !== 'Semua' && k.tipeKost !== selectedTipe) continue;
      if (selectedKecamatan !== 'Semua' && k.kecamatan !== selectedKecamatan) continue;
      if (minRooms > 0 && k.jumlahKamar < minRooms) continue;

      if (k.hargaMin == null) {
        if (!includeMissingPrice) continue;
      } else {
        const effMax = k.hargaMax ?? k.hargaMin;
        if (k.hargaMin > maxPrice) continue;
        if (effMax < minPrice) continue;
      }

      if (q) {
        const hay = `${k.namaKost} ${k.alamat} ${k.kecamatan} ${k.tipeKost}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      let distanceMeters: number | undefined;
      if (referencePoint) {
        distanceMeters = haversineDistanceMeters(
          referencePoint.lat,
          referencePoint.lng,
          k.latitude,
          k.longitude
        );
        if (radiusMeters && radiusMeters > 0 && distanceMeters > radiusMeters) {
          continue;
        }
      }

      result.push({ ...k, distanceMeters });
    }

    result.sort((a, b) => {
      if (sortBy === 'terdekat' && referencePoint) {
        return (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity);
      }
      if (sortBy === 'termurah') {
        return (a.hargaMin ?? Infinity) - (b.hargaMin ?? Infinity);
      }
      if (sortBy === 'termahal') {
        return (b.hargaMax ?? b.hargaMin ?? -1) - (a.hargaMax ?? a.hargaMin ?? -1);
      }
      if (sortBy === 'kamar') {
        return b.jumlahKamar - a.jumlahKamar;
      }
      return a.namaKost.localeCompare(b.namaKost, 'id');
    });

    return result;
  }, [
    initialKosts,
    query,
    selectedTipe,
    selectedKecamatan,
    minPrice,
    maxPrice,
    minRooms,
    includeMissingPrice,
    referencePoint,
    radiusMeters,
    sortBy,
  ]);

  const quickSearchMatches = useMemo(() => {
    const q = quickSearchText.trim().toLowerCase();
    if (!q) return initialKosts.slice(0, 6);
    return initialKosts
      .filter((k) => `${k.namaKost} ${k.alamat} ${k.kecamatan}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [initialKosts, quickSearchText]);

  const selectedKost = useMemo(
    () => filteredKosts.find((k) => k.id === selectedKostId) ?? null,
    [filteredKosts, selectedKostId]
  );

  const liveStats = useMemo(() => {
    const rooms = filteredKosts.reduce((sum, k) => sum + k.jumlahKamar, 0);
    const priced = filteredKosts.filter((k) => k.hargaMin != null);
    const avg =
      priced.length > 0
        ? Math.round(
            priced.reduce(
              (sum, k) => sum + ((k.hargaMin ?? 0) + (k.hargaMax ?? k.hargaMin ?? 0)) / 2,
              0
            ) / priced.length
          )
        : null;
    const byTipe = { Campuran: 0, Putri: 0, Putra: 0 };
    const byKec = new Map<string, number>();
    for (const k of filteredKosts) {
      byTipe[k.tipeKost]++;
      byKec.set(k.kecamatan, (byKec.get(k.kecamatan) || 0) + 1);
    }
    const topKec = [...byKec.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    return { count: filteredKosts.length, rooms, avg, byTipe, topKec };
  }, [filteredKosts]);

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (selectedTipe !== 'Semua' ? 1 : 0) +
    (selectedKecamatan !== 'Semua' ? 1 : 0) +
    (minPrice > 0 || maxPrice < 3_000_000 || !includeMissingPrice ? 1 : 0) +
    (minRooms > 0 ? 1 : 0) +
    (referencePoint ? 1 : 0);

  const handleResetFilters = () => {
    setQuery('');
    setSelectedTipe('Semua');
    setSelectedKecamatan('Semua');
    setPricePreset('all');
    setMinPrice(0);
    setMaxPrice(3_000_000);
    setMinRooms(0);
    setIncludeMissingPrice(true);
    setReferencePoint(null);
    setPickMode(false);
    setSortBy('nama');
    setSelectedKostId(null);
    setFitBoundsSignal((n) => n + 1);
  };

  const handleSelectReference = useCallback((pt: ReferencePoint | null) => {
    setReferencePoint(pt);
    setPickMode(false);
    if (pt) {
      setSortBy('terdekat');
    } else {
      setSortBy((prev) => (prev === 'terdekat' ? 'nama' : prev));
    }
  }, []);

  const handleMapPickPoint = useCallback(
    (lat: number, lng: number) => {
      setReferencePoint({
        id: 'custom-pin',
        label: `Titik Peta (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        category: 'custom',
        lat,
        lng,
      });
      setPickMode(false);
      setSortBy('terdekat');
      showToast('Titik pusat radius berhasil ditentukan');
    },
    [showToast]
  );

  const handleLocateUser = useCallback(() => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Browser tidak mendukung fitur Geolocation GPS.');
      showToast('GPS tidak didukung browser');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setReferencePoint({
          id: 'gps-user',
          label: 'Lokasi Saya (GPS)',
          category: 'gps',
          lat,
          lng,
        });
        if (!radiusMeters) setRadiusMeters(2000);
        setSortBy('terdekat');
        showToast('Lokasi GPS ditemukan');
      },
      () => {
        setGeoLoading(false);
        setGeoError('Izin lokasi ditolak atau GPS tidak tersedia.');
        showToast('Gagal mengakses GPS');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [radiusMeters, showToast]);

  const handleExportGeoJSON = () => {
    const fc = buildGeoJSONFromKostList(filteredKosts);
    triggerFileDownload(
      JSON.stringify(fc, null, 2),
      `sig-kost-palembang-${filteredKosts.length}.geojson`,
      'application/geo+json'
    );
    showToast(`GeoJSON (${filteredKosts.length} kost) diunduh`);
  };

  const handleExportCSV = () => {
    const csv = buildCSVFromKostList(filteredKosts);
    triggerFileDownload(
      csv,
      `sig-kost-palembang-${filteredKosts.length}.csv`,
      'text/csv;charset=utf-8'
    );
    showToast(`CSV (${filteredKosts.length} kost) diunduh`);
  };

  const handleShare = async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedTipe !== 'Semua') params.set('tipe', selectedTipe);
    if (selectedKecamatan !== 'Semua') params.set('kecamatan', selectedKecamatan);
    if (maxPrice < 3_000_000) params.set('max', String(maxPrice));
    const url = `${window.location.origin}/${params.toString() ? `?${params.toString()}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Tautan tampilan peta tersalin!');
    } catch {
      showToast('Salin tautan dari address bar browser');
    }
  };

  const togglePanel = (panel: ActivePanel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  return (
    <div className="relative flex h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#0d1620]">
      {/* ================= LEFT CHARCOAL VERTICAL ICON RAIL (OVERLAY ON EXPAND, NEVER PUSHES MAP) ================= */}
      <aside
        className={`absolute inset-y-0 left-0 z-[600] flex h-full flex-col justify-between border-r border-white/10 bg-[#1b1d21] text-slate-300 shadow-2xl select-none ${
          railExpanded ? 'w-48' : 'w-[52px]'
        }`}
      >
        <div className="flex flex-col">
          {/* 1. Peta Penuh */}
          <button
            type="button"
            onClick={() => {
              setActivePanel(null);
              setLegendOpen(false);
            }}
            className={`flex h-12 items-center gap-3 px-4 transition-colors ${
              activePanel === null
                ? 'bg-[#1557a0] text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Peta Penuh"
          >
            <Globe className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Peta Penuh</span>}
          </button>

          {/* 2. Daftar & Filter Kost */}
          <button
            type="button"
            onClick={() => togglePanel('list')}
            className={`relative flex h-12 items-center gap-3 px-4 transition-colors ${
              activePanel === 'list'
                ? 'bg-[#1557a0] text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Daftar & Filter Kost"
          >
            <ListFilter className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Filter &amp; Daftar</span>}
            {activeFilterCount > 0 && !railExpanded && (
              <span className="absolute right-2 top-2.5 h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          {/* 3. Peta Kepadatan Toggle */}
          <button
            type="button"
            onClick={() => {
              setShowHeatmap((v) => {
                const next = !v;
                showToast(next ? 'Layer Kepadatan Kost aktif' : 'Layer Kepadatan dimatikan');
                return next;
              });
            }}
            className={`flex h-12 items-center gap-3 px-4 transition-colors ${
              showHeatmap
                ? 'bg-sky-500/25 text-sky-300'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Toggle Peta Kepadatan Kost"
          >
            <CircleDot className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Kepadatan</span>}
          </button>

          {/* 4. Analisis Radius / Buffer */}
          <button
            type="button"
            onClick={() => togglePanel('radius')}
            className={`relative flex h-12 items-center gap-3 px-4 transition-colors ${
              activePanel === 'radius'
                ? 'bg-[#1557a0] text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Analisis Radius / Buffer"
          >
            <Radar className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Analisis Radius</span>}
            {referencePoint && !railExpanded && (
              <span className="absolute right-2 top-2.5 h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          {/* 5. Statistik Live */}
          <button
            type="button"
            onClick={() => togglePanel('stats')}
            className={`flex h-12 items-center gap-3 px-4 transition-colors ${
              activePanel === 'stats'
                ? 'bg-[#1557a0] text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Ringkasan Statistik Dataset"
          >
            <BarChart3 className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Statistik SIG</span>}
          </button>

          {/* 6. Ekspor GeoJSON / CSV */}
          <button
            type="button"
            onClick={() => togglePanel('export')}
            className={`flex h-12 items-center gap-3 px-4 transition-colors ${
              activePanel === 'export'
                ? 'bg-[#1557a0] text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title="Unduh Data GeoJSON & CSV"
          >
            <Download className="h-5 w-5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Unduh Data</span>}
          </button>

          {/* 7. Bagikan Tautan Peta */}
          <button
            type="button"
            onClick={handleShare}
            className="flex h-12 items-center gap-3 px-4 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            title="Salin tautan tampilan peta"
          >
            <Share2 className="h-4.5 w-4.5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Bagikan Peta</span>}
          </button>
        </div>

        {/* Bottom Rail Shortcuts: About & Contact */}
        <div className="flex flex-col border-t border-white/10">
          <Link
            href="/about"
            className="flex h-11 items-center gap-3 px-4 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            title="Tentang & Metodologi SIG"
          >
            <Info className="h-4.5 w-4.5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Tentang SIG</span>}
          </Link>
          <Link
            href="/contact"
            className="flex h-11 items-center gap-3 px-4 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            title="Kontak & Feedback"
          >
            <MessageSquare className="h-4.5 w-4.5 shrink-0" />
            {railExpanded && <span className="truncate text-xs font-semibold">Kontak</span>}
          </Link>
        </div>
      </aside>

      {/* ================= MAIN FULL-BLEED MAP CANVAS + FLOATING HUD ================= */}
      <main className="relative h-full min-w-0 flex-1 pl-[52px]">
        <KostMapClient
          kosts={filteredKosts}
          totalKostCount={initialKosts.length}
          totalRooms={liveStats.rooms}
          selectedKost={selectedKost}
          onSelectKost={(k) => setSelectedKostId(k?.id ?? null)}
          basemap={basemap}
          showSatelliteLabels={showSatelliteLabels}
          referencePoint={referencePoint}
          radiusMeters={radiusMeters}
          pickMode={pickMode}
          onMapPickPoint={handleMapPickPoint}
          onLocateUser={handleLocateUser}
          geoLoading={geoLoading}
          showHeatmap={showHeatmap}
          enableClustering={enableClustering}
          fitBoundsSignal={fitBoundsSignal}
          flyTarget={null}
          layoutSignal={layoutSignal}
        />

        {/* ================= LEFT SLIDE-OVER CONSOLE DRAWER ================= */}
        {activePanel && (
          <div
            className={`absolute bottom-3 top-3 z-[520] flex w-[calc(100%-1.5rem)] max-w-[375px] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#161920]/95 text-slate-100 shadow-2xl backdrop-blur-md ${
              railExpanded ? 'left-[152px]' : 'left-3'
            }`}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-black/30 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                  {activePanel === 'list' && 'Jelajah & Filter Kost'}
                  {activePanel === 'radius' && 'Analisis Radius (Buffer)'}
                  {activePanel === 'stats' && 'Statistik Real-Time'}
                  {activePanel === 'export' && 'Ekspor Dataset SIG'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Tutup panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Panel Body: Filter & Kost List */}
            {activePanel === 'list' && (
              <div className="flex flex-1 flex-col overflow-hidden">
                <FilterBar
                  query={query}
                  onQueryChange={setQuery}
                  selectedTipe={selectedTipe}
                  onTipeChange={setSelectedTipe}
                  tipeCounts={tipeCounts}
                  totalKostCount={initialKosts.length}
                  selectedKecamatan={selectedKecamatan}
                  onKecamatanChange={setSelectedKecamatan}
                  kecamatanOptions={kecamatanOptions}
                  pricePreset={pricePreset}
                  minPrice={minPrice}
                  maxPrice={maxPrice}
                  includeMissingPrice={includeMissingPrice}
                  onApplyPricePreset={(id, min, max, includeMissing) => {
                    setPricePreset(id);
                    setMinPrice(min);
                    setMaxPrice(max);
                    setIncludeMissingPrice(includeMissing);
                  }}
                  onMaxPriceSliderChange={(val) => {
                    setMaxPrice(val);
                    setMinPrice(0);
                    setPricePreset(val === 3_000_000 ? 'all' : 'custom');
                  }}
                  onToggleIncludeMissing={setIncludeMissingPrice}
                  minRooms={minRooms}
                  onMinRoomsChange={setMinRooms}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  hasReferencePoint={Boolean(referencePoint)}
                  filteredCount={filteredKosts.length}
                  activeFilterCount={activeFilterCount}
                  onResetAll={handleResetFilters}
                />

                <div className="flex-1 space-y-2 overflow-y-auto p-3 custom-scrollbar">
                  {filteredKosts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-black/20 px-4 py-10 text-center">
                      <MapPin className="mx-auto h-7 w-7 text-slate-500" />
                      <p className="mt-2 text-xs font-bold text-slate-200">Tidak ada kost cocok</p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-3 rounded-lg bg-[#1557a0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d66b8]"
                      >
                        Reset Filter
                      </button>
                    </div>
                  ) : (
                    filteredKosts.map((kost) => {
                      const badge = getTipeColor(kost.tipeKost);
                      const isSelected = selectedKostId === kost.id;
                      const priceParts = kost.hargaDisplay.split('/bln');
                      return (
                        <button
                          key={kost.id}
                          type="button"
                          onClick={() => setSelectedKostId(kost.id)}
                          className={`group relative w-full overflow-hidden rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-sky-400/70 bg-white/12 shadow-lg'
                              : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.09]'
                          }`}
                        >
                          <span
                            className="absolute bottom-0 left-0 top-0 w-1"
                            style={{ backgroundColor: badge.hex }}
                          />
                          <div className="py-2.5 pl-3.5 pr-3">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="line-clamp-1 text-[13px] font-bold text-white group-hover:text-sky-300">
                                {kost.namaKost}
                              </h3>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
                                {kost.tipeKost}
                              </span>
                            </div>

                            <p className="mt-1 line-clamp-1 text-[11px] text-slate-300/80">
                              {kost.alamat}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                                {kost.kecamatan}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                                <BedDouble className="h-3 w-3 text-slate-400" />
                                {kost.jumlahKamar} kmr
                              </span>
                              {kost.distanceMeters != null && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  <Navigation className="h-2.5 w-2.5" />
                                  {formatDistance(kost.distanceMeters)}
                                </span>
                              )}
                            </div>

                            <div className="mt-2 flex items-baseline justify-between border-t border-white/10 pt-1.5">
                              <div>
                                <span className="text-[13px] font-extrabold text-emerald-400">
                                  {priceParts[0]}
                                </span>
                                {priceParts.length > 1 && (
                                  <span className="ml-0.5 text-[10px] text-slate-400">/bln</span>
                                )}
                              </div>
                              <span className="text-[10.5px] font-semibold text-slate-400 group-hover:text-white">
                                Fokus peta →
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Panel Body: Radius / Buffer */}
            {activePanel === 'radius' && (
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                <BufferControl
                  referencePoint={referencePoint}
                  onChangeReference={handleSelectReference}
                  radiusMeters={radiusMeters}
                  onChangeRadius={setRadiusMeters}
                  pickMode={pickMode}
                  onTogglePickMode={() => setPickMode((v) => !v)}
                  onLocateUser={handleLocateUser}
                  geoLoading={geoLoading}
                  geoError={geoError}
                />
              </div>
            )}

            {/* Panel Body: Live Stats */}
            {activePanel === 'stats' && (
              <div className="flex-1 space-y-4 overflow-y-auto p-4 custom-scrollbar">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[10.5px] uppercase text-slate-400">Kost Aktif</p>
                    <p className="mt-1 text-xl font-extrabold text-white">{liveStats.count}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[10.5px] uppercase text-slate-400">Total Kamar</p>
                    <p className="mt-1 text-xl font-extrabold text-sky-300">
                      {liveStats.rooms.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                    <p className="text-[10.5px] uppercase text-emerald-300">Rata-rata Tarif / Bulan</p>
                    <p className="mt-1 text-lg font-extrabold text-emerald-200">
                      {liveStats.avg ? formatRupiah(liveStats.avg) : '—'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Kategori Kost
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-teal-500/15 p-2">
                      <p className="text-base font-extrabold text-teal-300">{liveStats.byTipe.Campuran}</p>
                      <p className="text-[10px] text-teal-200">Campuran</p>
                    </div>
                    <div className="rounded-lg bg-rose-500/15 p-2">
                      <p className="text-base font-extrabold text-rose-300">{liveStats.byTipe.Putri}</p>
                      <p className="text-[10px] text-rose-200">Putri</p>
                    </div>
                    <div className="rounded-lg bg-blue-500/15 p-2">
                      <p className="text-base font-extrabold text-blue-300">{liveStats.byTipe.Putra}</p>
                      <p className="text-[10px] text-blue-200">Putra</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Top Kecamatan
                  </p>
                  <div className="space-y-2">
                    {liveStats.topKec.map(([nama, count]) => (
                      <div key={nama}>
                        <div className="mb-1 flex justify-between text-[11px]">
                          <span className="text-slate-200">{nama}</span>
                          <span className="font-bold text-white">{count}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-400"
                            style={{ width: `${(count / Math.max(1, liveStats.count)) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Panel Body: Export */}
            {activePanel === 'export' && (
              <div className="flex-1 space-y-3 p-4">
                <p className="text-xs leading-relaxed text-slate-300">
                  Unduh <strong className="text-white">{filteredKosts.length} lokasi kost</strong> yang
                  sedang tampil pada peta dalam format terbuka WGS84 (EPSG:4326):
                </p>
                <button
                  type="button"
                  disabled={filteredKosts.length === 0}
                  onClick={handleExportGeoJSON}
                  className="flex w-full items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-left transition-colors hover:bg-emerald-500/25 disabled:opacity-40"
                >
                  <span className="flex items-center gap-3">
                    <FileJson className="h-5 w-5 text-emerald-300" />
                    <span>
                      <span className="block text-xs font-bold text-white">Export GeoJSON</span>
                      <span className="block text-[11px] text-emerald-200/80">Siap buka di QGIS / ArcGIS</span>
                    </span>
                  </span>
                  <Download className="h-4 w-4 text-emerald-300" />
                </button>

                <button
                  type="button"
                  disabled={filteredKosts.length === 0}
                  onClick={handleExportCSV}
                  className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition-colors hover:bg-white/10 disabled:opacity-40"
                >
                  <span className="flex items-center gap-3">
                    <FileSpreadsheet className="h-5 w-5 text-sky-300" />
                    <span>
                      <span className="block text-xs font-bold text-white">Export CSV (Excel)</span>
                      <span className="block text-[11px] text-slate-300/80">Tabel lengkap UTF-8</span>
                    </span>
                  </span>
                  <Download className="h-4 w-4 text-slate-300" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= FLOATING QUICK SEARCH MODAL ================= */}
        {quickSearchOpen && (
          <div className="absolute left-1/2 top-11 z-[580] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-white/20 bg-[#161920]/95 p-3 text-white shadow-2xl backdrop-blur-md">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-sky-400" />
              <input
                ref={quickInputRef}
                type="text"
                value={quickSearchText}
                onChange={(e) => setQuickSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setQuickSearchOpen(false);
                }}
                placeholder="Quick Search: nama kost, jalan, atau kecamatan..."
                className="w-full rounded-lg border border-white/15 bg-black/40 py-2 pl-9 pr-8 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                className="absolute right-2 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-2 max-h-60 space-y-1 overflow-y-auto custom-scrollbar">
              {quickSearchMatches.map((k) => {
                const badge = getTipeColor(k.tipeKost);
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      setSelectedKostId(k.id);
                      setQuickSearchOpen(false);
                      setQuickSearchText('');
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{k.namaKost}</p>
                      <p className="truncate text-[10.5px] text-slate-400">{k.kecamatan} • {k.alamat}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${badge.bgClass} ${badge.textClass} ${badge.borderClass}`}
                      >
                        {k.tipeKost}
                      </span>
                      <p className="mt-0.5 text-[10.5px] font-bold text-emerald-400">{k.hargaDisplay}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TOP-RIGHT GREEN CIRCULAR LEGEND BUTTON ================= */}
        <div className="absolute right-3.5 top-3.5 z-[500] flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-300/60 bg-emerald-600/85 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-105 hover:bg-emerald-500"
            title="Legenda & Ringkasan Peta"
            aria-label="Legenda peta"
          >
            <List className="h-5 w-5" />
          </button>

          {legendOpen && (
            <div className="w-56 rounded-xl border border-white/15 bg-[#161920]/92 p-3.5 text-white shadow-2xl backdrop-blur-md">
              <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                  Keterangan Warna Kost
                </p>
                <button
                  type="button"
                  onClick={() => setLegendOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-3 w-3 rounded-full bg-teal-400 ring-2 ring-white/40" />
                    Kost Campuran
                  </span>
                  <span className="font-bold text-slate-300">{liveStats.byTipe.Campuran}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-3 w-3 rounded-full bg-rose-500 ring-2 ring-white/40" />
                    Kost Putri
                  </span>
                  <span className="font-bold text-slate-300">{liveStats.byTipe.Putri}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-3 w-3 rounded-full bg-blue-500 ring-2 ring-white/40" />
                    Kost Putra
                  </span>
                  <span className="font-bold text-slate-300">{liveStats.byTipe.Putra}</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-2">
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="h-3 w-3 rounded-full bg-blue-600 ring-2 ring-sky-400/60" />
                    Klaster Kepadatan
                  </span>
                  <span className="text-[10.5px] text-slate-400">Zoom in</span>
                </div>
                {referencePoint && (
                  <div className="flex items-center justify-between text-amber-300">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white/50" />
                      Titik Buffer
                    </span>
                    <span className="text-[10.5px]">Aktif</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setLegendOpen(false);
                  setActivePanel('list');
                }}
                className="mt-3 w-full rounded-lg bg-[#1557a0] py-1.5 text-[11px] font-semibold text-white hover:bg-[#1d66b8]"
              >
                Buka Daftar Lengkap ({filteredKosts.length})
              </button>
            </div>
          )}
        </div>

        {/* ================= BOTTOM-LEFT GOOGLE MAPS-STYLE "LAPISAN" WIDGET ================= */}
        <LayerSwitcherWidget
          basemap={basemap}
          onChangeBasemap={setBasemap}
          enableClustering={enableClustering}
          onToggleClustering={() => setEnableClustering((v) => !v)}
          showHeatmap={showHeatmap}
          onToggleHeatmap={() => setShowHeatmap((v) => !v)}
          showSatelliteLabels={showSatelliteLabels}
          onToggleSatelliteLabels={() => setShowSatelliteLabels((v) => !v)}
          shiftRight={Boolean(activePanel)}
        />

        {/* Toast Notification */}
        {toastMsg && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 z-[620] -translate-x-1/2 rounded-full border border-white/20 bg-[#12161d]/95 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur">
            {toastMsg}
          </div>
        )}

        {/* Selected Kost Detail Floating Panel */}
        <KostDetailDrawer
          kost={selectedKost}
          onClose={() => setSelectedKostId(null)}
          referenceLabel={referencePoint?.label}
        />
      </main>
    </div>
  );
}
