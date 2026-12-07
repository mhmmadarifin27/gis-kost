import type { ReferencePoint } from './types';

export const PALEMBANG_CENTER: [number, number] = [-2.9965, 104.7625];
export const PALEMBANG_DEFAULT_ZOOM = 13;

export const PALEMBANG_LANDMARKS: ReferencePoint[] = [
  {
    id: 'uin-b',
    label: 'UIN Raden Fatah Kampus B (Jakabaring)',
    category: 'kampus',
    lat: -3.01242,
    lng: 104.77368,
  },
  {
    id: 'uin-a',
    label: 'UIN Raden Fatah Kampus A (Sudirman)',
    category: 'kampus',
    lat: -2.95395,
    lng: 104.74957,
  },
  {
    id: 'unsri-bukit',
    label: 'Universitas Sriwijaya (Kampus Bukit)',
    category: 'kampus',
    lat: -2.98521,
    lng: 104.73222,
  },
  {
    id: 'polsri',
    label: 'Politeknik Negeri Sriwijaya (Polsri)',
    category: 'kampus',
    lat: -2.98188,
    lng: 104.73264,
  },
  {
    id: 'ump-plaju',
    label: 'Univ. Muhammadiyah Palembang (Plaju)',
    category: 'kampus',
    lat: -2.99513,
    lng: 104.78348,
  },
  {
    id: 'ampera',
    label: 'Jembatan Ampera / Pusat Kota',
    category: 'landmark',
    lat: -2.99167,
    lng: 104.76348,
  },
  {
    id: 'jsc',
    label: 'Jakabaring Sport City (JSC)',
    category: 'landmark',
    lat: -3.01781,
    lng: 104.79053,
  },
];
