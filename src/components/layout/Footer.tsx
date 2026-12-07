import Link from 'next/link';
import { MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1557a0] text-white">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">SIG KOST — Palembang</p>
              <p className="mt-0.5 max-w-md text-xs text-slate-500">
                Sistem Informasi Geografis pemetaan lokasi, tarif bulanan, dan kapasitas kost
                di Kota Palembang &amp; sekitarnya berbasis Next.js, GeoJSON (WGS84), dan Leaflet.js.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <Link href="/" className="transition-colors hover:text-[#1557a0]">
              Peta Kost
            </Link>
            <Link href="/about" className="transition-colors hover:text-[#1557a0]">
              Tentang SIG
            </Link>
            <Link href="/contact" className="transition-colors hover:text-[#1557a0]">
              Kontak &amp; Feedback
            </Link>
            <a
              href="/data/kost.geojson"
              download="sig-kost-palembang.geojson"
              className="font-semibold text-[#1557a0] hover:underline"
            >
              Unduh GeoJSON
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} SIG Kost Palembang — WebGIS Pemetaan Kost Kota Palembang.</p>
          <p>Data peta oleh Esri ArcGIS Online &amp; OpenStreetMap • Proyeksi EPSG:4326</p>
        </div>
      </div>
    </footer>
  );
}
