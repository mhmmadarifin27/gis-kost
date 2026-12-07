import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getAllKostSync } from '@/lib/kost-repository';
import KostExplorer from '@/components/map/KostExplorer';

export const metadata: Metadata = {
  title: 'SIG KOST — Sistem Informasi Geografis Kost Palembang',
  description:
    'WebGIS interaktif bergaya command-console dengan Leaflet.js untuk memetakan 154 lokasi kost di Kota Palembang lengkap dengan tarif, analisis radius, heatmap, dan ekspor GeoJSON.',
};

export default function HomePage() {
  const kosts = getAllKostSync();

  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-[#0d1620] text-sm text-slate-300">
          Menyiapkan Peta Interaktif SIG Kost Palembang...
        </div>
      }
    >
      <KostExplorer initialKosts={kosts} />
    </Suspense>
  );
}
