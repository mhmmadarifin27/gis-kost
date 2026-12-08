import type { Metadata } from 'next';
import Link from 'next/link';
import { getDatasetSummary } from '@/lib/kost-repository';
import { formatRupiah } from '@/lib/geo-utils';
import Footer from '@/components/layout/Footer';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  BedDouble,
  Wallet,
  Users,
  Database,
  CheckCircle2,
  GitMerge,
  MapPin,
  Layers,
  Code2,
  Compass,
  Download,
  FileCheck2,
  ChevronDown,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Tentang & Metodologi — TelusuriKost Palembang',
  description:
    'Informasi sistem, statistik sebaran 154 kost Palembang, metodologi pembersihan koordinat WGS84, deduplikasi spasial, dan teknologi WebGIS Leaflet.js.',
};

export default function AboutPage() {
  const summary = getDatasetSummary();
  const maxKec = Math.max(...summary.kecamatanRanked.map((k) => k.count));
  const maxBracket = Math.max(...summary.priceBrackets.map((b) => b.count));

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50">
      <main className="flex-1">
        {/* Deep Royal-Blue Cartographic Hero */}
        <section
          className="relative overflow-hidden pb-24 pt-8 text-white"
          style={{
            background: 'linear-gradient(135deg, #071d3a 0%, #0e3a6e 52%, #1557a0 100%)',
          }}
        >
          {/* Subtle Latitude/Longitude Grid Overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-white/35 hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Kembali ke Peta Interaktif
            </Link>

            <div className="mt-7 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  <Compass className="h-3.5 w-3.5" />
                  WebGIS • EPSG:4326 (WGS84) • Leaflet.js
                </div>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  Tentang TelusuriKost Palembang
                </h1>
                <p className="mt-3.5 text-sm leading-relaxed text-slate-200/90 sm:text-base">
                  <strong className="text-white">TelusuriKost</strong> adalah Sistem Informasi Geografis berbasis web untuk memetakan sebaran lokasi, tarif
                  bulanan, kategori hunian, dan kapasitas kamar kost di Kota Palembang &amp;
                  sekitarnya—dibangun dari gabungan survei lapangan yang telah diaudit dan
                  dinormalisasi secara spasial.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2.5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#0b2f5b] shadow-lg shadow-black/20 transition-all hover:bg-sky-50"
                >
                  <Compass className="h-4 w-4 text-[#1557a0]" />
                  Jelajahi Peta
                </Link>
                <a
                  href="/data/kost.geojson"
                  download="sig-kost-palembang.geojson"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                >
                  <Download className="h-4 w-4 text-sky-300" />
                  Unduh GeoJSON
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Container (Overlaps Hero Cleanly) */}
        <div className="relative z-10 mx-auto -mt-14 max-w-6xl space-y-8 px-4 pb-16 sm:px-6 lg:px-8">
          {/* Overlapping 4-Card KPI Bento Strip */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Kost Unik Tervalidasi',
                value: summary.totalUniqueKost.toString(),
                sub: `Gabungan ${summary.totalRawRows} baris survei`,
                icon: Building2,
                tone: 'bg-blue-50 text-[#1557a0]',
              },
              {
                label: 'Total Kapasitas',
                value: `${summary.totalKamar.toLocaleString('id-ID')}`,
                sub: 'Kamar di 12 kecamatan',
                icon: BedDouble,
                tone: 'bg-sky-50 text-sky-700',
              },
              {
                label: 'Rata-rata Tarif/Bulan',
                value: formatRupiah(summary.hargaStats.avg),
                sub: `Median ${formatRupiah(summary.hargaStats.median)}`,
                icon: Wallet,
                tone: 'bg-emerald-50 text-emerald-700',
              },
              {
                label: 'Kontributor Survei',
                value: `${summary.totalContributors} orang`,
                sub: `Siang (${summary.rawSiangRows}) & Pagi (${summary.rawPagiRows})`,
                icon: Users,
                tone: 'bg-indigo-50 text-indigo-700',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg shadow-slate-900/5 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}>
                    <stat.icon className="h-4.5 w-4.5" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
              </div>
            ))}
          </section>

          {/* Visual Analytics Bento Grid */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Left: Kecamatan Distribution */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1557a0]">
                    Distribusi Wilayah
                  </p>
                  <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                    Sebaran Kost per Kecamatan
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Klik nama kecamatan untuk langsung memfilter lokasi kost pada peta interaktif.
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1557a0]">
                  {summary.kecamatanRanked.length} Area
                </span>
              </div>

              <div className="mt-6 space-y-3.5">
                {summary.kecamatanRanked.map((k, index) => {
                  const pct = Math.round((k.count / summary.totalUniqueKost) * 100);
                  return (
                    <Link
                      key={k.nama}
                      href={`/?kecamatan=${encodeURIComponent(k.nama)}`}
                      className="group block rounded-xl p-2 -mx-2 transition-colors hover:bg-slate-50"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-slate-800 group-hover:text-[#1557a0]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-500 group-hover:bg-blue-100 group-hover:text-[#1557a0]">
                            {index + 1}
                          </span>
                          {k.nama}
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">{pct}%</span>
                          <span className="font-bold text-slate-900">{k.count} kost</span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0e3a6e] via-[#1557a0] to-sky-400 transition-all"
                          style={{ width: `${(k.count / maxKec) * 100}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right: Price & Tipe Breakdown */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* Tipe Kost Card */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1557a0]">
                  Kategori Hunian
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  Komposisi Tipe Kost
                </h2>

                {/* Segmented visual bar */}
                <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="bg-teal-500"
                    style={{
                      width: `${(summary.tipeCounts.Campuran / summary.totalUniqueKost) * 100}%`,
                    }}
                  />
                  <div
                    className="bg-rose-500"
                    style={{
                      width: `${(summary.tipeCounts.Putri / summary.totalUniqueKost) * 100}%`,
                    }}
                  />
                  <div
                    className="bg-blue-600"
                    style={{
                      width: `${(summary.tipeCounts.Putra / summary.totalUniqueKost) * 100}%`,
                    }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {[
                    {
                      label: 'Campuran',
                      count: summary.tipeCounts.Campuran,
                      cls: 'border-teal-200/80 bg-teal-50/70 text-teal-800',
                      dot: 'bg-teal-500',
                    },
                    {
                      label: 'Putri',
                      count: summary.tipeCounts.Putri,
                      cls: 'border-rose-200/80 bg-rose-50/70 text-rose-800',
                      dot: 'bg-rose-500',
                    },
                    {
                      label: 'Putra',
                      count: summary.tipeCounts.Putra,
                      cls: 'border-blue-200/80 bg-blue-50/70 text-blue-800',
                      dot: 'bg-blue-600',
                    },
                  ].map((t) => (
                    <Link
                      key={t.label}
                      href={`/?tipe=${t.label}`}
                      className={`rounded-2xl border p-3.5 text-center transition-transform hover:-translate-y-0.5 ${t.cls}`}
                    >
                      <div className={`mx-auto mb-1.5 h-2 w-2 rounded-full ${t.dot}`} />
                      <p className="text-xl font-extrabold">{t.count}</p>
                      <p className="mt-0.5 text-xs font-bold">{t.label}</p>
                      <p className="text-[10.5px] opacity-75">
                        {Math.round((t.count / summary.totalUniqueKost) * 100)}%
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Price Distribution Card */}
              <div className="flex-1 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1557a0]">
                  Analisis Tarif
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  Distribusi Harga Bulanan
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Rentang tarif {formatRupiah(summary.hargaStats.min)} –{' '}
                  {formatRupiah(summary.hargaStats.max)} / bulan.
                </p>

                <div className="mt-5 space-y-3.5">
                  {summary.priceBrackets.map((b) => (
                    <div key={b.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{b.label}</span>
                        <span className="font-bold text-slate-900">{b.count} kost</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-slate-700 to-[#1557a0]"
                          style={{ width: `${(b.count / maxBracket) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Metodologi Pipeline Data Cleaning */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-[#1557a0]">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1557a0]">
                    Transparansi Pengolahan Data
                  </p>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Metodologi Validasi &amp; Pembersihan Spasial
                  </h2>
                </div>
              </div>
              <span className="self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 sm:self-auto">
                100% Koordinat Terverifikasi WGS84
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                {
                  step: '01',
                  icon: MapPin,
                  title: 'Normalisasi Koordinat WGS84',
                  body: `Seluruh ${summary.cleaningAudit.coordFormatNormalized} baris data mentah dinormalisasi dari pemisah desimal/ribuan lokal Indonesia ke derajat desimal standar EPSG:4326, termasuk koreksi ${summary.cleaningAudit.missingMinusFixed} tanda minus Lintang Selatan (Kos Santai) dan pembersihan ${summary.cleaningAudit.zoomSuffixFixed} parameter zoom URL.`,
                },
                {
                  step: '02',
                  icon: GitMerge,
                  title: 'Verifikasi & Deduplikasi Spasial',
                  body: `Sebanyak ${summary.duplicatesRemoved} baris duplikat identik pada ${summary.duplicateGroupsMerged} kost digabungkan berdasarkan kedekatan koordinat & alamat. Kost bernama mirip di lokasi berbeda (seperti dua Kost Bahagia berjarak 4,96 km) tetap dipertahankan terpisah.`,
                },
                {
                  step: '03',
                  icon: CheckCircle2,
                  title: 'Standarisasi Tarif & Kategori',
                  body: `Menyeragamkan seluruh format harga bulanan, mengurutkan rentang harga terbalik (Kos Vape Store), menangani ${summary.hargaStats.missingCount} entri tanpa tarif, serta menormalisasi ${summary.hargaStats.correctedOutliers} outlier tarif (Indah Kost) dan enum Putra/Putri/Campuran.`,
                },
                {
                  step: '04',
                  icon: Database,
                  title: 'Arsitektur GeoJSON Cepat Tanpa Database',
                  body: `Dataset ${summary.totalUniqueKost} titik disimpan sebagai berkas GeoJSON standar agar peta memuat instan tanpa ketergantungan server database eksternal dan siap diekspor ke QGIS maupun spreadsheet.`,
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 transition-colors hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                      <item.icon className="h-4 w-4 text-[#1557a0]" />
                      {item.title}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-slate-300">
                      {item.step}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.body}</p>
                </div>
              ))}
            </div>

            <details className="group mt-6 rounded-2xl border border-slate-200 bg-slate-50/80">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-xs font-bold text-slate-800 hover:text-[#1557a0]">
                <span>
                  Lihat Daftar {summary.cleaningAudit.mergeLog.length} Kost Duplikat Identik yang
                  Digabungkan
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t border-slate-200 px-4 py-3.5">
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {summary.cleaningAudit.mergeLog.map((m) => (
                    <li
                      key={m.key}
                      className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white p-2.5 text-xs text-slate-600"
                    >
                      <span className="mt-0.5 shrink-0 rounded-md bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1557a0]">
                        {m.mergedRows}→1
                      </span>
                      <span>
                        <strong className="text-slate-900">{m.namaKost}:</strong> {m.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </section>

          {/* Tech Stack Showcase */}
          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Teknologi yang Digunakan</h2>
                <p className="text-xs text-slate-500">
                  Pustaka pemetaan open-source dan framework web modern
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { name: 'Next.js (App Router)', role: 'Framework Web React & Routing SSR/Static' },
                { name: 'Leaflet.js + MarkerCluster', role: 'Mesin Peta Interaktif, Marker & Clustering' },
                { name: 'GeoJSON (EPSG:4326)', role: 'Format Standar Pertukaran Data Spasial' },
                { name: 'Canvas Density & Haversine', role: 'Peta Kepadatan & Analisis Radius Buffer' },
                { name: 'Esri Satelit & OpenStreetMap', role: 'Peta Dasar Citra Satelit & Jalan Tanpa API Key' },
                { name: 'TypeScript & Tailwind CSS', role: 'Keamanan Tipe Data & Antarmuka Responsif' },
              ].map((tech) => (
                <div
                  key={tech.name}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#1557a0] shadow-2xs">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{tech.name}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{tech.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
