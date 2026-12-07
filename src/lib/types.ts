export type TipeKost = 'Putra' | 'Putri' | 'Campuran';

export interface KostContributor {
  nim: string;
  nama: string;
  kelas: 'Kelas Siang' | 'Kelas Pagi';
}

export interface KostProperties {
  id: string;
  namaKost: string;
  alamat: string;
  kecamatan: string;
  latitude: number;
  longitude: number;
  jumlahKamar: number;
  tipeKost: TipeKost;
  hargaMin: number | null;
  hargaMax: number | null;
  hargaDisplay: string;
  hargaFlag: 'missing' | 'corrected_outlier' | null;
  sumberKelas: ('Kelas Siang' | 'Kelas Pagi')[];
  pendata: KostContributor[];
  mergedFrom: number;
  catatanData: string | null;
}

export interface KostFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  properties: KostProperties;
}

export interface KostFeatureCollection {
  type: 'FeatureCollection';
  metadata: {
    name: string;
    generatedAt: string;
    crs: string;
    totalFeatures: number;
  };
  features: KostFeature[];
}

export interface KostWithDistance extends KostProperties {
  distanceMeters?: number;
}

export interface ReferencePoint {
  id: string;
  label: string;
  category: 'kampus' | 'landmark' | 'gps' | 'custom';
  lat: number;
  lng: number;
}

export interface DatasetSummary {
  totalRawRows: number;
  rawSiangRows: number;
  rawPagiRows: number;
  skippedEmptyRows: number;
  duplicatesRemoved: number;
  duplicateGroupsMerged: number;
  totalUniqueKost: number;
  totalKamar: number;
  totalContributors: number;
  tipeCounts: Record<TipeKost, number>;
  hargaStats: {
    min: number;
    max: number;
    avg: number;
    median: number;
    missingCount: number;
    correctedOutliers: number;
  };
  priceBrackets: { label: string; count: number }[];
  kecamatanRanked: { nama: string; count: number }[];
  cleaningAudit: {
    coordFormatNormalized: number;
    missingMinusFixed: number;
    zoomSuffixFixed: number;
    mergeLog: {
      key: string;
      namaKost: string;
      mergedRows: number;
      detail: string;
    }[];
  };
}

export type BasemapId = 'osm' | 'street' | 'satellite';

export type SortOption = 'nama' | 'termurah' | 'termahal' | 'kamar' | 'terdekat';
