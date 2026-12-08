import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/layout/Navbar';

export const metadata: Metadata = {
  title: 'TelusuriKost — Sistem Informasi Geografis Kost Palembang',
  description:
    'WebGIS interaktif berbasis Leaflet.js untuk memetakan lokasi, tipe (Putra/Putri/Campuran), jumlah kamar, dan harga kost di Kota Palembang & sekitarnya.',
  icons: {
    icon: '/logo.jpg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#f4f5f7] text-slate-900 antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
