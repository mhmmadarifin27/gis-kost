import fs from 'node:fs';
import path from 'node:path';
import type { DatasetSummary, KostFeatureCollection, KostProperties } from './types';
import summaryData from '@/data/summary.json';

/**
 * Abstraksi repositori data kost (Opsi A: Static GeoJSON).
 * Modular agar sewaktu-waktu mudah dialihkan ke Supabase / PostGIS jika dibutuhkan.
 */
export function getKostGeoJSONSync(): KostFeatureCollection {
  const filePath = path.join(process.cwd(), 'public', 'data', 'kost.geojson');
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as KostFeatureCollection;
}

export function getAllKostSync(): KostProperties[] {
  return getKostGeoJSONSync().features.map((f) => f.properties);
}

export function getDatasetSummary(): DatasetSummary {
  return summaryData as DatasetSummary;
}
