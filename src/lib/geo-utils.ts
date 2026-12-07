import type { KostFeatureCollection, KostProperties, TipeKost } from './types';

/**
 * Menghitung jarak geodesik antar dua titik koordinat WGS84 menggunakan rumus Haversine (meter).
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}

export function formatRupiah(value: number): string {
  return 'Rp' + value.toLocaleString('id-ID');
}

export function getTipeColor(tipe: TipeKost): {
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
} {
  switch (tipe) {
    case 'Putri':
      return {
        hex: '#f43f5e',
        bgClass: 'bg-rose-500/15',
        textClass: 'text-rose-300',
        borderClass: 'border-rose-400/30',
        dotClass: 'bg-rose-400',
      };
    case 'Putra':
      return {
        hex: '#3b82f6',
        bgClass: 'bg-blue-500/15',
        textClass: 'text-blue-300',
        borderClass: 'border-blue-400/30',
        dotClass: 'bg-blue-400',
      };
    case 'Campuran':
    default:
      return {
        hex: '#14b8a6',
        bgClass: 'bg-teal-500/15',
        textClass: 'text-teal-300',
        borderClass: 'border-teal-400/30',
        dotClass: 'bg-teal-400',
      };
  }
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function buildGoogleMapsInfoUrl(
  namaKost: string,
  kecamatan: string,
  lat: number,
  lng: number
): string {
  const query = `${namaKost}, ${kecamatan}, Palembang`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&center=${lat},${lng}`;
}

export function buildGeoJSONFromKostList(items: KostProperties[]): KostFeatureCollection {
  return {
    type: 'FeatureCollection',
    metadata: {
      name: 'SIG Kost Palembang (Export Filter)',
      generatedAt: new Date().toISOString(),
      crs: 'EPSG:4326 (WGS84)',
      totalFeatures: items.length,
    },
    features: items.map((p) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [p.longitude, p.latitude],
      },
      properties: p,
    })),
  };
}

export function buildCSVFromKostList(items: KostProperties[]): string {
  const headers = [
    'id',
    'nama_kost',
    'tipe_kost',
    'harga_min',
    'harga_max',
    'harga_display',
    'jumlah_kamar',
    'kecamatan',
    'alamat',
    'latitude',
    'longitude',
    'sumber_kelas',
  ];

  const escapeCsv = (val: unknown) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [headers.join(',')];
  for (const item of items) {
    lines.push(
      [
        item.id,
        item.namaKost,
        item.tipeKost,
        item.hargaMin ?? '',
        item.hargaMax ?? '',
        item.hargaDisplay,
        item.jumlahKamar,
        item.kecamatan,
        item.alamat,
        item.latitude,
        item.longitude,
        item.sumberKelas.join(' & '),
      ]
        .map(escapeCsv)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
