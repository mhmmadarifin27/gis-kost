import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SIANG_PATH = path.join(ROOT, 'data', 'raw', 'kelas_siang.json');
const PAGI_PATH = path.join(ROOT, 'data', 'raw', 'kelas_pagi.json');
const OUT_GEOJSON = path.join(ROOT, 'public', 'data', 'kost.geojson');
const OUT_SUMMARY = path.join(ROOT, 'src', 'data', 'summary.json');
const OUT_CLEAN_DIR = path.join(ROOT, 'data', 'clean');
const OUT_CLEAN_CSV = path.join(OUT_CLEAN_DIR, 'datakost_palembang_clean.csv');
const OUT_TEMPLATE_CSV = path.join(OUT_CLEAN_DIR, 'datakost_palembang_template_dosen.csv');
const OUT_CLEAN_JSON = path.join(OUT_CLEAN_DIR, 'datakost_palembang_clean.json');

const siangRaw = JSON.parse(fs.readFileSync(SIANG_PATH, 'utf8'));
const pagiRaw = JSON.parse(fs.readFileSync(PAGI_PATH, 'utf8'));

function normalizeCoord(raw, isLat) {
  let s = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!s) return { value: null, fixed: false, note: 'empty' };

  let fixed = false;
  let note = null;

  // Strip Google Maps URL zoom parameter accidentally pasted after longitude (e.g. "104.7778414,17.83")
  if (!isLat && /,\d{2}\.\d+$/.test(s)) {
    s = s.replace(/,\d{2}\.\d+$/, '');
    fixed = true;
    note = 'Hapus parameter zoom Google Maps yang ikut tersalin';
  }

  // Track if missing minus sign on latitude
  if (isLat && !s.startsWith('-')) {
    fixed = true;
    note = 'Tambahkan tanda minus (-) untuk Lintang Selatan Palembang';
  }

  // Standard WGS84 check before cleaning
  if (!/^-?\d+\.\d+$/.test(s)) {
    fixed = true;
    if (!note) note = 'Normalisasi pemisah desimal/ribuan locale Indonesia ke WGS84';
  }

  const digits = s.replace(/[^0-9]/g, '');
  if (!digits) return { value: null, fixed: true, note: 'no_digits' };

  let val;
  if (isLat) {
    if (digits[0] !== '2' && digits[0] !== '3') {
      throw new Error(`Invalid latitude prefix for Palembang: ${raw}`);
    }
    val = -parseFloat(`${digits[0]}.${digits.slice(1)}`);
  } else {
    if (!digits.startsWith('104')) {
      throw new Error(`Invalid longitude prefix for Palembang: ${raw}`);
    }
    val = parseFloat(`${digits.slice(0, 3)}.${digits.slice(3)}`);
  }

  val = Number(val.toFixed(6));

  // Verify Palembang & surrounding bounding box
  if (isLat && (val < -3.1 || val > -2.85)) {
    throw new Error(`Latitude out of Palembang bounds: ${raw} -> ${val}`);
  }
  if (!isLat && (val < 104.65 || val > 104.9)) {
    throw new Error(`Longitude out of Palembang bounds: ${raw} -> ${val}`);
  }

  return { value: val, fixed, note };
}

function normalizeTipe(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('putri')) return 'Putri';
  if (s.includes('putra')) return 'Putra';
  if (s.includes('campur')) return 'Campuran';
  return 'Campuran';
}

function parseHarga(raw, nama) {
  const s = String(raw ?? '').trim();
  if (!s) {
    return {
      min: null,
      max: null,
      flag: 'missing',
      note: 'Harga tidak tercantum pada data survei lapangan',
    };
  }

  // Handle "Rp.1-2 juta" / "Rp 2-3 juta"
  const jutaMatch = s.match(/(\d+)\s*[-–]\s*(\d+)\s*juta/i);
  if (jutaMatch) {
    const a = parseInt(jutaMatch[1], 10) * 1_000_000;
    const b = parseInt(jutaMatch[2], 10) * 1_000_000;
    return { min: Math.min(a, b), max: Math.max(a, b), flag: null, note: null };
  }

  // Strip trailing ",00" decimals
  const cleaned = s.replace(/,00\b/g, '');
  const nums = cleaned.match(/\d[\d.,]*/g) || [];
  const vals = nums
    .map((n) => parseInt(n.replace(/[^\d]/g, ''), 10))
    .filter((n) => !Number.isNaN(n) && n > 0);

  if (vals.length === 0) {
    return { min: null, max: null, flag: 'missing', note: 'Format harga tidak terbaca' };
  }

  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  let flag = null;
  let note = null;

  // Known outlier: Indah Kost Rp.10,000,000 (5 kamar Putri di 5 Ulu, indikasi typo 1 nol / harga tahunan)
  if (lo >= 5_000_000) {
    note = `Data mentah tertulis "${s}" (indikasi typo angka nol / tarif tahunan), dinormalisasi ke Rp1.000.000/bln`;
    lo = 1_000_000;
    hi = 1_000_000;
    flag = 'corrected_outlier';
  } else if (vals.length >= 2 && vals[0] > vals[1]) {
    note = `Rentang harga mentah terbalik ("${s}"), diurutkan otomatis menjadi min-maks`;
  }

  return { min: lo, max: hi, flag, note };
}

function formatRupiah(num) {
  return 'Rp' + num.toLocaleString('id-ID');
}

function formatHargaDisplay(min, max) {
  if (min == null) return 'Harga belum tercantum';
  if (max == null || min === max) return `${formatRupiah(min)}/bln`;
  return `${formatRupiah(min)} – ${formatRupiah(max)}/bln`;
}

const PRESERVE_UPPER = new Set([
  'RD', '3D', 'HH', 'HS', 'AP', 'RR', 'PSE', 'ARNI', 'D\'CIA', 'B', 'A', 'C', 'II', 'III', 'IV', 'V',
]);

function cleanNamaKost(raw) {
  let s = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (/^kots\b/i.test(s)) {
    s = s.replace(/^kots\b/i, 'Kost');
  }
  const isAllUpper = s === s.toUpperCase() && /[A-Z]{4,}/.test(s);
  return s
    .split(' ')
    .map((w) => {
      if (!w) return w;
      const up = w.toUpperCase();
      if (PRESERVE_UPPER.has(up)) return up;
      if (/^[A-Z][a-z]+[A-Z]/.test(w)) return w; // e.g. FredyDewi
      if (/^[a-z]/.test(w) || isAllUpper) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      }
      return w;
    })
    .join(' ');
}

function cleanAlamat(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bLecamatan\b/gi, 'Kecamatan')
    .replace(/\bNo\.mor\b/gi, 'No.')
    .replace(/\bAbastar,i\b/gi, 'H. Bastari')
    .replace(/\bUSaha\b/g, 'Usaha')
    .replace(/\bKec\.\s*SU\s*1\b/gi, 'Kec. Seberang Ulu I')
    .replace(/\bKecamatan\s*Seberang\s*Ulu\s*1\b/gi, 'Kecamatan Seberang Ulu I')
    .replace(/\bKec\s*Seberang\s*Ulu\s*1\b/gi, 'Kec. Seberang Ulu I')
    .replace(/,\s*$/, '');
}

function extractKecamatan(alamat, lat, lng) {
  const a = alamat.toLowerCase();

  if (a.includes('pemulutan')) return 'Pemulutan (Ogan Ilir)';
  if (a.includes('rambutan') || a.includes('sungai kedukan') || a.includes('pangkalan gelebak') || a.includes('taman ogan permai')) {
    return 'Rambutan (Banyuasin)';
  }
  if (a.includes('seberang ulu ii') || a.includes('seberang ulu 2') || a.includes('9/10 ulu') || a.includes('13 ulu') || a.includes('14 ulu') || a.includes('16 ulu') || a.includes('banten')) {
    return 'Seberang Ulu II';
  }
  if (a.includes('ilir barat ii') || a.includes('ilir bar. ii') || a.includes('30 ilir') || a.includes('makrayu')) {
    return 'Ilir Barat II';
  }
  if (a.includes('ilir barat i') || a.includes('ilir bar. i') || a.includes('ilir barat 1') || a.includes('bukit lama') || a.includes('bukit baru') || a.includes('lorok pakjo') || a.includes('demang lebar daun') || a.includes('siring agung')) {
    return 'Ilir Barat I';
  }
  if (a.includes('ilir timur') || a.includes('ilir tim.') || a.includes('sungai pangeran')) {
    return 'Ilir Timur I';
  }
  if (a.includes('bukit kecil') || a.includes('talang semut') || a.includes('24 ilir') || a.includes('26 ilir') || a.includes('puncak sekuning')) {
    return 'Bukit Kecil';
  }
  if (a.includes('sukarami') || a.includes('kebun bunga') || a.includes('talang jambe') || a.includes('sukabangun')) {
    return 'Sukarami';
  }
  if (a.includes('plaju')) return 'Plaju';
  if (a.includes('kemuning') || a.includes('sekip') || a.includes('pahlawan')) return 'Kemuning';
  if (a.includes('kertapati')) return 'Kertapati';
  if (a.includes('jakabaring') && !a.includes('seberang ulu')) return 'Jakabaring';
  if (
    a.includes('seberang ulu i') ||
    a.includes('seberang ulu 1') ||
    a.includes('5 ulu') ||
    a.includes('7 ulu') ||
    a.includes('8 ulu') ||
    a.includes('15 ulu') ||
    a.includes('silaberanti') ||
    a.includes('panca usaha') ||
    a.includes('jaka permai') ||
    a.includes('jakapermai') ||
    a.includes('tangga panjang') ||
    a.includes('sei aur') ||
    a.includes('kha azhari') ||
    a.includes('bungaran')
  ) {
    return 'Seberang Ulu I';
  }

  // Spatial fallback if address is very brief
  if (lat < -3.025 && lng > 104.782) return 'Rambutan (Banyuasin)';
  if (lat < -2.992 && lng >= 104.76 && lng <= 104.782) return 'Seberang Ulu I';
  return 'Palembang Lainnya';
}

// Parse all non-empty rows from both sheets
const rawRecords = [];
let skippedEmptyRows = 0;
let coordFixCount = 0;
let missingMinusFixed = 0;
let zoomSuffixFixed = 0;

function ingest(rows, kelasLabel) {
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i].map((c) => String(c ?? '').trim());
    while (r.length < 9) r.push('');
    const [rawLat, rawLng, rawNama, rawAlamat, rawKamar, rawTipe, rawHarga, nim, mhs] = r;

    if (!rawNama) {
      skippedEmptyRows++;
      continue;
    }

    const latRes = normalizeCoord(rawLat, true);
    const lngRes = normalizeCoord(rawLng, false);
    if (latRes.fixed || lngRes.fixed) coordFixCount++;
    if (latRes.note?.includes('minus')) missingMinusFixed++;
    if (lngRes.note?.includes('zoom')) zoomSuffixFixed++;

    const hargaRes = parseHarga(rawHarga, rawNama);
    const alamat = cleanAlamat(rawAlamat);
    const kamar = parseInt(rawKamar, 10) || 0;

    rawRecords.push({
      uid: `${kelasLabel === 'Kelas Siang' ? 'S' : 'P'}-${i + 1}`,
      kelas: kelasLabel,
      rawNama,
      namaKost: cleanNamaKost(rawNama),
      lat: latRes.value,
      lng: lngRes.value,
      rawLat,
      rawLng,
      alamat,
      kecamatan: extractKecamatan(alamat, latRes.value, lngRes.value),
      jumlahKamar: kamar,
      tipeKost: normalizeTipe(rawTipe),
      hargaMin: hargaRes.min,
      hargaMax: hargaRes.max,
      hargaFlag: hargaRes.flag,
      rawHarga,
      notes: [...new Set([
        latRes.note?.includes('Normalisasi pemisah') ? null : latRes.note,
        lngRes.note?.includes('Normalisasi pemisah') ? null : lngRes.note,
        hargaRes.note,
      ].filter(Boolean))],
      pendata: { nim, nama: mhs },
    });
  }
}

ingest(siangRaw, 'Kelas Siang');
ingest(pagiRaw, 'Kelas Pagi');

// =========================================================================
// VERIFIED EXACT-DUPLICATE MERGE RULES
// Each group was forensically verified by coordinate proximity, street/house
// number, room count, and name. Distinct kosts with similar names (e.g.
// Kost Bahagia SU II vs IB I, Kost Assalam 5 Ulu vs Bukit Lama, Kost Sheva
// 918m apart, Kost Barokah vs Barokah 3, Kostanisa vs 2.0, FredyDewi A/B/C)
// are intentionally KEPT SEPARATE.
// =========================================================================
const VERIFIED_MERGE_GROUPS = [
  {
    key: 'kost-jeni',
    label: 'Kost Jeni (1,1 m apart, Jl. Panca Usaha)',
    match: (r) =>
      (r.kelas === 'Kelas Siang' && r.rawNama === 'Kost Jeni') ||
      (r.kelas === 'Kelas Pagi' && r.rawNama === 'Kos Jeni'),
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
    override: { namaKost: 'Kost Jeni' },
  },
  {
    key: 'kost-barokah-3',
    label: 'Kost Barokah 3 (2,0 m apart, Jaka Permai Blok C No.10)',
    match: (r) => r.rawNama.toLowerCase() === 'kost barokah 3',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kostanisa',
    label: 'Kostanisa / Kos Anisa (2,4 m apart, Jl. Panca Usaha No.2489)',
    match: (r) =>
      (r.kelas === 'Kelas Siang' && r.rawNama === 'Kostanisa') ||
      (r.kelas === 'Kelas Pagi' && r.rawNama === 'Kos Anisa'),
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kost-fredydewi-a',
    label: 'Kost FredyDewi A (3 entri identik, Jl. Panca Usaha Lrg. Halim I, 14 kamar)',
    match: (r) =>
      r.rawNama.toLowerCase().includes('fredydewi a'),
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
    override: {
      namaKost: 'Kost FredyDewi A',
      alamat: 'Jl. Panca Usaha Lorong Halim I, RT.49/RW.10, 5 Ulu, Kecamatan Seberang Ulu I, Kota Palembang, Sumatera Selatan',
      tipeKost: 'Putri', // 2 dari 3 survei mencatat Putri
    },
  },
  {
    key: 'kost-sukau',
    label: 'Kost Sukau (3,9 m apart, Jl. Panca Usaha, 7 kamar)',
    match: (r) => r.rawNama.toLowerCase() === 'kost sukau',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kost-rizki-5ulu',
    label: 'Kost Rizki (4,5 m apart, Jl. Panca Usaha 5 Ulu, Putri 5 kamar)',
    match: (r) => r.rawNama.toLowerCase() === 'kost rizki',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Pagi'), // Alamat Pagi lebih lengkap (No. 2142 RT.59/10)
  },
  {
    key: 'zuya-kost-putri',
    label: 'Zuya Kost Putri / ZUYA KOST (6,2 m apart, 5 Ulu)',
    match: (r) => r.rawNama.toLowerCase().includes('zuya'),
    pickPrimary: (items) => items.find((x) => x.rawNama === 'Zuya Kost Putri'),
  },
  {
    key: 'nakawali-kost',
    label: 'Nakawali Kost (14,7 m apart, Jl. Gub H Bastari 8 Ulu)',
    match: (r) => r.rawNama.toLowerCase() === 'nakawali kost',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'athiera-kost',
    label: 'Athiera Kost (29,8 m apart, Perum Taman Ogan Permai No.4)',
    match: (r) => r.rawNama.toLowerCase() === 'athiera kost',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kost-fatimah',
    label: 'Kost Fatimah / Fatimah Kos (34,0 m apart, Lrg. Datuk Arip 15 Ulu)',
    match: (r) =>
      r.rawNama.toLowerCase() === 'kost fatimah' ||
      r.rawNama.toLowerCase() === 'fatimah kos',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
    override: { namaKost: 'Kost Fatimah' },
  },
  {
    key: 'kost-adith',
    label: 'Kost Adith / Kost Adit (alamat identik Lrg. Usaha 2 No.2172)',
    match: (r) =>
      r.rawNama.toLowerCase() === 'kost adith' ||
      r.rawNama.toLowerCase() === 'kost adit',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kontrakan-wijaya',
    label: 'Kontrakan Wijaya (alamat identik Jl. Harapan No.32 RT.22/RW.05; pakai koordinat Pagi yang sejajar Jl. Harapan)',
    match: (r) => r.rawNama.toLowerCase() === 'kontrakan wijaya',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Pagi'),
    override: {
      alamat: 'Jl. Harapan No.32, RT.22/RW.05, Silaberanti, Kecamatan Seberang Ulu I, Kota Palembang, Sumatera Selatan 30252',
    },
  },
  {
    key: 'kost-tige-behadeng',
    label: 'Kost Tige Behadeng (nama unik sama di Lrg. Usaha I / Jl. Panca Usaha 5 Ulu)',
    match: (r) => r.rawNama.toLowerCase() === 'kost tige behadeng',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
    override: {
      alamat: 'Jl. Panca Usaha, Lrg. Usaha I, 5 Ulu, Kecamatan Seberang Ulu I, Kota Palembang, Sumatera Selatan 30267',
    },
  },
  {
    key: 'sister-kost',
    label: 'Sister Kost (koordinat Pagi typo kelebihan 1 digit "7", pakai koordinat Siang yang bersebelahan dengan Nakawali Kost)',
    match: (r) => r.rawNama.toLowerCase() === 'sister kost',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Siang'),
  },
  {
    key: 'kost-reni',
    label: 'Kost Reni / Kos Reni (Jl. Pangeran Ratu Pemulutan; pakai koordinat Pagi karena Siang tercampur zoom URL)',
    match: (r) =>
      r.rawNama.toLowerCase() === 'kos reni' ||
      r.rawNama.toLowerCase() === 'kost reni',
    pickPrimary: (items) => items.find((x) => x.kelas === 'Kelas Pagi'),
    override: { namaKost: 'Kost Reni' },
  },
];

const usedUids = new Set();
const finalRecords = [];
const mergeLog = [];

for (const group of VERIFIED_MERGE_GROUPS) {
  const members = rawRecords.filter((r) => !usedUids.has(r.uid) && group.match(r));
  if (members.length < 2) {
    throw new Error(`Expected >= 2 members for merge group ${group.key}, got ${members.length}`);
  }
  members.forEach((m) => usedUids.add(m.uid));

  const primary = group.pickPrimary(members);
  if (!primary) throw new Error(`No primary selected for ${group.key}`);

  // Combine valid price range across merged observations (except Kost Jeni/Kostanisa where Pagi row was generic)
  const validMins = members.map((m) => m.hargaMin).filter((v) => v != null);
  const validMaxs = members.map((m) => m.hargaMax).filter((v) => v != null);
  const usePrimaryPriceOnly = group.key === 'kost-jeni' || group.key === 'kostanisa';
  const hargaMin = usePrimaryPriceOnly ? primary.hargaMin : (validMins.length ? Math.min(...validMins) : null);
  const hargaMax = usePrimaryPriceOnly ? primary.hargaMax : (validMaxs.length ? Math.max(...validMaxs) : null);

  const maxKamar = Math.max(...members.map((m) => m.jumlahKamar));
  const kelasSet = [...new Set(members.map((m) => m.kelas))];
  const pendata = members.map((m) => ({
    nim: m.pendata.nim,
    nama: m.pendata.nama,
    kelas: m.kelas,
  }));

  const merged = {
    namaKost: group.override?.namaKost ?? primary.namaKost,
    lat: primary.lat,
    lng: primary.lng,
    alamat: group.override?.alamat ?? primary.alamat,
    kecamatan: extractKecamatan(group.override?.alamat ?? primary.alamat, primary.lat, primary.lng),
    jumlahKamar: maxKamar,
    tipeKost: group.override?.tipeKost ?? primary.tipeKost,
    hargaMin,
    hargaMax,
    hargaFlag: primary.hargaFlag,
    sumberKelas: kelasSet,
    pendata,
    mergedCount: members.length,
    catatanData: `Digabung dari ${members.length} entri survei identik (${kelasSet.join(' & ')})`,
  };

  finalRecords.push(merged);
  mergeLog.push({
    key: group.key,
    namaKost: merged.namaKost,
    mergedRows: members.length,
    detail: group.label,
  });
}

// Add all remaining unique records
for (const r of rawRecords) {
  if (usedUids.has(r.uid)) continue;
  finalRecords.push({
    namaKost: r.namaKost,
    lat: r.lat,
    lng: r.lng,
    alamat: r.alamat,
    kecamatan: r.kecamatan,
    jumlahKamar: r.jumlahKamar,
    tipeKost: r.tipeKost,
    hargaMin: r.hargaMin,
    hargaMax: r.hargaMax,
    hargaFlag: r.hargaFlag,
    sumberKelas: [r.kelas],
    pendata: [{ nim: r.pendata.nim, nama: r.pendata.nama, kelas: r.kelas }],
    mergedCount: 1,
    catatanData: r.notes.length > 0 ? r.notes.join('; ') : null,
  });
}

// Sort deterministically by namaKost
finalRecords.sort((a, b) => a.namaKost.localeCompare(b.namaKost, 'id'));

// Build GeoJSON FeatureCollection
const features = finalRecords.map((rec, idx) => ({
  type: 'Feature',
  geometry: {
    type: 'Point',
    coordinates: [rec.lng, rec.lat], // GeoJSON standard: [lon, lat]
  },
  properties: {
    id: `kost-${String(idx + 1).padStart(3, '0')}`,
    namaKost: rec.namaKost,
    alamat: rec.alamat,
    kecamatan: rec.kecamatan,
    latitude: rec.lat,
    longitude: rec.lng,
    jumlahKamar: rec.jumlahKamar,
    tipeKost: rec.tipeKost,
    hargaMin: rec.hargaMin,
    hargaMax: rec.hargaMax,
    hargaDisplay: formatHargaDisplay(rec.hargaMin, rec.hargaMax),
    hargaFlag: rec.hargaFlag ?? null,
    sumberKelas: rec.sumberKelas,
    pendata: rec.pendata,
    mergedFrom: rec.mergedCount,
    catatanData: rec.catatanData,
  },
}));

const geojson = {
  type: 'FeatureCollection',
  metadata: {
    name: 'SIG Kost Palembang',
    generatedAt: new Date().toISOString(),
    crs: 'EPSG:4326 (WGS84)',
    totalFeatures: features.length,
  },
  features,
};

// Compute summary statistics for Landing & About pages
const tipeCounts = { Campuran: 0, Putri: 0, Putra: 0 };
const kecamatanCounts = {};
const validPrices = [];
let totalKamar = 0;

for (const f of features) {
  const p = f.properties;
  tipeCounts[p.tipeKost] = (tipeCounts[p.tipeKost] || 0) + 1;
  kecamatanCounts[p.kecamatan] = (kecamatanCounts[p.kecamatan] || 0) + 1;
  totalKamar += p.jumlahKamar;
  if (p.hargaMin != null) {
    validPrices.push((p.hargaMin + (p.hargaMax ?? p.hargaMin)) / 2);
  }
}

validPrices.sort((a, b) => a - b);
const avgHarga = Math.round(validPrices.reduce((s, v) => s + v, 0) / validPrices.length);
const medianHarga = validPrices[Math.floor(validPrices.length / 2)];
const minHarga = Math.min(...features.map((f) => f.properties.hargaMin).filter((v) => v != null));
const maxHarga = Math.max(...features.map((f) => f.properties.hargaMax).filter((v) => v != null));

const priceBrackets = [
  { label: '< Rp800 rb', count: features.filter((f) => f.properties.hargaMin != null && f.properties.hargaMin < 800_000).length },
  { label: 'Rp800 rb – Rp1 jt', count: features.filter((f) => f.properties.hargaMin != null && f.properties.hargaMin >= 800_000 && f.properties.hargaMin <= 1_000_000).length },
  { label: 'Rp1 jt – Rp1,5 jt', count: features.filter((f) => f.properties.hargaMin != null && f.properties.hargaMin > 1_000_000 && f.properties.hargaMin <= 1_500_000).length },
  { label: '> Rp1,5 jt', count: features.filter((f) => f.properties.hargaMin != null && f.properties.hargaMin > 1_500_000).length },
  { label: 'Belum tercantum', count: features.filter((f) => f.properties.hargaMin == null).length },
];

const kecamatanRanked = Object.entries(kecamatanCounts)
  .map(([nama, count]) => ({ nama, count }))
  .sort((a, b) => b.count - a.count);

const uniqueNims = new Set(
  rawRecords.map((r) => r.pendata.nim).filter(Boolean)
);

const summary = {
  totalRawRows: rawRecords.length,
  rawSiangRows: siangRaw.length - 1,
  rawPagiRows: pagiRaw.length - 1 - skippedEmptyRows,
  skippedEmptyRows,
  duplicatesRemoved: rawRecords.length - features.length,
  duplicateGroupsMerged: mergeLog.length,
  totalUniqueKost: features.length,
  totalKamar,
  totalContributors: uniqueNims.size,
  tipeCounts,
  hargaStats: {
    min: minHarga,
    max: maxHarga,
    avg: avgHarga,
    median: medianHarga,
    missingCount: features.filter((f) => f.properties.hargaFlag === 'missing').length,
    correctedOutliers: features.filter((f) => f.properties.hargaFlag === 'corrected_outlier').length,
  },
  priceBrackets,
  kecamatanRanked,
  cleaningAudit: {
    coordFormatNormalized: coordFixCount,
    missingMinusFixed,
    zoomSuffixFixed,
    mergeLog,
  },
};

fs.mkdirSync(path.dirname(OUT_GEOJSON), { recursive: true });
fs.mkdirSync(path.dirname(OUT_SUMMARY), { recursive: true });
fs.mkdirSync(OUT_CLEAN_DIR, { recursive: true });
fs.writeFileSync(OUT_GEOJSON, JSON.stringify(geojson, null, 2), 'utf8');
fs.writeFileSync(OUT_SUMMARY, JSON.stringify(summary, null, 2), 'utf8');

// Export clean JSON array & CSV files (Excel/Google Sheets friendly with UTF-8 BOM)
const escapeCsv = (val) => {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

const cleanJsonRecords = features.map((f) => f.properties);
fs.writeFileSync(OUT_CLEAN_JSON, JSON.stringify(cleanJsonRecords, null, 2), 'utf8');

const cleanCsvHeader = [
  'id',
  'latitude',
  'longitude',
  'nama_kost',
  'alamat',
  'kecamatan',
  'jlh_kamar',
  'tipe_kost',
  'harga_min',
  'harga_max',
  'harga_display',
  'sumber_kelas',
  'nim',
  'mhs',
  'catatan_data',
];
const cleanCsvLines = [cleanCsvHeader.join(',')];
for (const p of cleanJsonRecords) {
  cleanCsvLines.push(
    [
      p.id,
      p.latitude,
      p.longitude,
      p.namaKost,
      p.alamat,
      p.kecamatan,
      p.jumlahKamar,
      p.tipeKost,
      p.hargaMin ?? '',
      p.hargaMax ?? '',
      p.hargaDisplay,
      p.sumberKelas.join(' & '),
      p.pendata.map((d) => d.nim).filter(Boolean).join('; '),
      p.pendata.map((d) => d.nama).filter(Boolean).join('; '),
      p.catatanData ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );
}
fs.writeFileSync(OUT_CLEAN_CSV, '\uFEFF' + cleanCsvLines.join('\r\n'), 'utf8');

// Export exact 9-column lecturer template CSV (matching tab "Petunjuk")
const tplHeader = ['latitude', 'longitude', 'nama_kost', 'alamat', 'jlh_kamar', 'tipe_kost', 'harga', 'nim', 'mhs'];
const tplLines = [tplHeader.join(',')];
for (const p of cleanJsonRecords) {
  const hargaCell =
    p.hargaMin == null
      ? ''
      : p.hargaMax && p.hargaMax !== p.hargaMin
        ? `${p.hargaMin} - ${p.hargaMax}`
        : String(p.hargaMin);
  tplLines.push(
    [
      p.latitude,
      p.longitude,
      p.namaKost,
      p.alamat,
      p.jumlahKamar,
      p.tipeKost,
      hargaCell,
      p.pendata.map((d) => d.nim).filter(Boolean).join('; '),
      p.pendata.map((d) => d.nama).filter(Boolean).join('; '),
    ]
      .map(escapeCsv)
      .join(',')
  );
}
fs.writeFileSync(OUT_TEMPLATE_CSV, '\uFEFF' + tplLines.join('\r\n'), 'utf8');

console.log('=== ETL CLEANING COMPLETE ===');
console.log(`Raw Kost Rows      : ${summary.totalRawRows} (Siang: ${summary.rawSiangRows}, Pagi: ${summary.rawPagiRows}, Empty skipped: ${summary.skippedEmptyRows})`);
console.log(`Duplicates Merged  : ${summary.duplicatesRemoved} redundant rows across ${summary.duplicateGroupsMerged} verified identical kosts`);
console.log(`Final Unique Kost  : ${summary.totalUniqueKost}`);
console.log(`Total Rooms        : ${summary.totalKamar}`);
console.log(`Tipe Breakdown     :`, summary.tipeCounts);
console.log(`Harga Range        : ${formatRupiah(minHarga)} - ${formatRupiah(maxHarga)} (avg ${formatRupiah(avgHarga)})`);
console.log(`Kecamatan Breakdown:`, kecamatanRanked);
console.log(`Written GeoJSON    : ${OUT_GEOJSON} (${(fs.statSync(OUT_GEOJSON).size / 1024).toFixed(1)} KB)`);
console.log(`Written Summary    : ${OUT_SUMMARY}`);
