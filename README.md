# SIG Kost Palembang — WebGIS Pemetaan Kost

Aplikasi Sistem Informasi Geografis (SIG) berbasis web menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Leaflet.js**, dan dataset **GeoJSON (EPSG:4326 / WGS84)** tanpa database eksternal.

## Ringkasan Data
- **Sumber:** Gabungan survei lapangan mahasiswa Kelas Siang (93 baris) & Kelas Pagi (77 baris).
- **Hasil Cleaning:** **154 lokasi kost unik** (1.995 kamar) di 12 kecamatan Kota Palembang & sekitarnya.
- **Perbaikan Otomatis:** Normalisasi format koordinat lokal ke WGS84, koreksi tanda minus Lintang Selatan (`Kos Santai`), pembersihan zoom URL (`Kos Reni`), verifikasi & penggabungan 16 baris duplikat identik (15 kost), serta standarisasi tarif bulanan & kategori.

## Fitur Utama
- **Peta Interaktif (`/`)**:
  - 3 Basemap tanpa API key (OpenStreetMap, Esri World Street Map, Esri Citra Satelit)
  - Marker berkode warna (Campuran / Putri / Putra), Marker Clustering, dan Canvas Heatmap Kepadatan
  - Filter pill dropdown modern (pencarian teks, tipe kost, batas harga, kecamatan, jumlah kamar, pengurutan)
  - Analisis Buffer/Radius jarak terdekat (rumus Haversine) dari Kampus/Landmark Palembang, GPS, atau klik titik di peta
  - Detail kost lengkap, salin koordinat WGS84, rute langsung Google Maps, dan ekspor hasil filter ke GeoJSON / CSV
- **Tentang & Metodologi (`/about`)**: Visualisasi statistik, transparansi pipeline data cleaning & daftar duplikat yang digabungkan.
- **Kontak (`/contact`)**: Info proyek, peta mini area Palembang, dan formulir pelaporan/usulan data kost.

## Menjalankan Proyek

```bash
# 1. Instal dependensi
npm install

# 2. (Opsional) Jalankan ulang pipeline cleaning dari data mentah di data/raw/
npm run clean-data

# 3. Jalankan server pengembangan
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.
