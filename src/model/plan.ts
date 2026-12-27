import type { BuildingRoofType, FenceSpec, FenceStyle, FloorMaterial, Lot, OpeningType, Plan, RoofPitchedType, RoofSheetType, RoofTileType, RoofType, RoomType } from './types';
import { type LandSource, applyLand } from './lands';
import { tr } from '../i18n/i18n';

export const SCHEMA_VERSION = 4;

export const ROOM_TYPES: { value: RoomType; label: string }[] = [
  { value: 'kamar', label: 'Kamar' },
  { value: 'ruang_bersama', label: 'Ruang bersama' },
  { value: 'dapur_servis', label: 'Dapur/servis' },
  { value: 'km_wc', label: 'Kamar mandi/WC' },
  { value: 'tangga', label: 'Tangga' },
  { value: 'luar', label: 'Luar/teras/carport' },
  { value: 'sumur_cahaya', label: 'Sumur cahaya' },
];

export const roomTypeLabel = (t: RoomType) => ROOM_TYPES.find((r) => r.value === t)?.label ?? t;

/** Tinggi bawaan pagar (cm) bila tinggi tembok kosong. */
export const FENCE_HEIGHT = 150;
export const DEFAULT_FENCE: FenceSpec = { style: 'besi', plinth: 60 };
export const FENCE_STYLES: { value: FenceStyle; label: string }[] = [
  { value: 'besi', label: 'Besi (jeruji)' },
  { value: 'bata_besi', label: 'Bata + besi' },
  { value: 'kayu', label: 'Kayu (bilah)' },
];

/** Bahan lantai: label, warna bawaan, ukuran ubin/papan bawaan (cm; 0 = tanpa pola ubin). */
export const FLOOR_MATERIALS: { value: FloorMaterial; label: string; color: string; tile: number }[] = [
  { value: 'keramik', label: 'Keramik', color: '#e9e4da', tile: 40 },
  { value: 'granit', label: 'Granit', color: '#d6d1c8', tile: 60 },
  { value: 'kayu', label: 'Kayu/parket', color: '#b5875a', tile: 15 },
  { value: 'vinyl', label: 'Vinyl motif kayu', color: '#c9a67c', tile: 18 },
  { value: 'beton', label: 'Acian/beton', color: '#b9b6b0', tile: 0 },
  { value: 'rumput', label: 'Rumput', color: '#6aa84f', tile: 0 },
  { value: 'koral', label: 'Batu koral/sikat', color: '#c7bfae', tile: 0 },
  { value: 'paving', label: 'Paving blok', color: '#a89f94', tile: 20 },
  { value: 'batu_alam', label: 'Batu alam', color: '#8f8a80', tile: 30 },
  { value: 'karpet', label: 'Karpet', color: '#9c7a6f', tile: 0 },
  { value: 'tanah', label: 'Tanah', color: '#8b6b4a', tile: 0 },
];
export const floorMaterialInfo = (m: FloorMaterial) => FLOOR_MATERIALS.find((x) => x.value === m) ?? FLOOR_MATERIALS[0];
export const isFloorMaterial = (v: unknown): v is FloorMaterial => FLOOR_MATERIALS.some((x) => x.value === v);
/** Warna dinding bawaan (cat putih tulang), untuk tampilan pemilih warna. */
export const DEFAULT_WALL_COLOR = '#f3f0ea';
export const isHexColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

export interface RoofTileInfo {
  value: RoofPitchedType;
  /** Label lengkap (dipakai di daftar/ekspor). */
  label: string;
  /** Label pendek untuk tombol pilihan. */
  short: string;
  /** Warna dasar ubin (#rrggbb). */
  color: string;
  /** Warna bubungan (lebih gelap). */
  ridge: string;
  /** Kemiringan bawaan (derajat). */
  pitch: number;
  /** Batas kemiringan yang masuk akal (derajat). */
  minPitch: number;
  maxPitch: number;
  roughness: number;
  metalness: number;
  /** Ukuran satu ubin (lebar × panjang, cm) untuk skala tekstur. */
  tileW: number;
  tileL: number;
  /** Keterangan singkat jenis genting. */
  hint: string;
}

/** Jenis genting yang umum dijual di Indonesia. */
export const ROOF_TILE_TYPES: RoofTileInfo[] = [
  {
    value: 'genting_beton',
    label: 'Genteng beton',
    short: 'Beton',
    color: '#964431',
    ridge: '#6f2f22',
    pitch: 30,
    minPitch: 20,
    maxPitch: 40,
    roughness: 0.9,
    metalness: 0,
    tileW: 34,
    tileL: 33,
    hint: 'Beton: tebal & berat, peredam suara dan panas baik; kemiringan umum 25–35°.',
  },
  {
    value: 'genting_keramik',
    label: 'Genteng keramik',
    short: 'Keramik',
    color: '#5e3b32',
    ridge: '#3f2620',
    pitch: 30,
    minPitch: 20,
    maxPitch: 40,
    roughness: 0.32,
    metalness: 0.05,
    tileW: 30,
    tileL: 32,
    hint: 'Keramik (glasir): mengkilap, warna awet, ringan; kemiringan umum 25–35°.',
  },
  {
    value: 'genting_tanah',
    label: 'Genteng tanah liat',
    short: 'Tanah liat',
    color: '#b8542f',
    ridge: '#8c3c20',
    pitch: 30,
    minPitch: 25,
    maxPitch: 40,
    roughness: 0.95,
    metalness: 0,
    tileW: 24,
    tileL: 29,
    hint: 'Tanah liat (terakota): tradisional (kodok, palentong, morando), menyerap panas; kemiringan umum 30°.',
  },
  {
    value: 'genting_metal',
    label: 'Genteng metal',
    short: 'Metal',
    color: '#4f565d',
    ridge: '#363c42',
    pitch: 20,
    minPitch: 12,
    maxPitch: 35,
    roughness: 0.42,
    metalness: 0.35,
    tileW: 35,
    tileL: 40,
    hint: 'Metal: ringan, bentang lebar, minim bocor; kemiringan umum 15–25°.',
  },
  {
    value: 'genting_aspal',
    label: 'Genteng aspal',
    short: 'Aspal',
    color: '#3a3d42',
    ridge: '#27292d',
    pitch: 15,
    minPitch: 10,
    maxPitch: 30,
    roughness: 0.98,
    metalness: 0,
    tileW: 34,
    tileL: 30,
    hint: 'Aspal (bitumen): ringan, kedap air, cocok untuk atap landai; kemiringan umum 10–20°.',
  },
];

/** Atap lembaran/panel yang umum dijual di Indonesia. */
export const ROOF_SHEET_TYPES: RoofTileInfo[] = [
  {
    value: 'upvc',
    label: 'Atap uPVC',
    short: 'uPVC',
    color: '#93a9b8',
    ridge: '#748b9c',
    pitch: 12,
    minPitch: 5,
    maxPitch: 30,
    roughness: 0.5,
    metalness: 0.05,
    tileW: 100,
    tileL: 300,
    hint: 'uPVC: ringan, tahan karat & rayap, peredam panas; kemiringan umum 10–20°.',
  },
  {
    value: 'asbes',
    label: 'Atap asbes',
    short: 'Asbes',
    color: '#b7b9b4',
    ridge: '#94968f',
    pitch: 15,
    minPitch: 10,
    maxPitch: 30,
    roughness: 0.95,
    metalness: 0,
    tileW: 100,
    tileL: 180,
    hint: 'Asbes/semen serat: murah, tahan panas & korosi; kemiringan umum 10–20°.',
  },
  {
    value: 'spandek',
    label: 'Atap spandek',
    short: 'Spandek',
    color: '#98a3ac',
    ridge: '#7a858e',
    pitch: 10,
    minPitch: 5,
    maxPitch: 30,
    roughness: 0.35,
    metalness: 0.55,
    tileW: 100,
    tileL: 200,
    hint: 'Spandek (seng gelombang): ringan, kuat, pemasangan cepat; kemiringan umum 5–20°.',
  },
];

export const roofTileInfo = (t: RoofTileType): RoofTileInfo => ROOF_TILE_TYPES.find((x) => x.value === t) ?? (ROOF_TILE_TYPES[0] as RoofTileInfo);
export const roofSheetInfo = (t: RoofSheetType): RoofTileInfo => ROOF_SHEET_TYPES.find((x) => x.value === t) ?? (ROOF_SHEET_TYPES[0] as RoofTileInfo);
export const roofInfo = (t: RoofPitchedType): RoofTileInfo => (isRoofTile(t) ? roofTileInfo(t) : roofSheetInfo(t));
export const isRoofTile = (v: unknown): v is RoofTileType => ROOF_TILE_TYPES.some((x) => x.value === v);
export const isSheetRoof = (v: unknown): v is RoofSheetType => ROOF_SHEET_TYPES.some((x) => x.value === v);
export const isPitchedRoof = (v: unknown): v is RoofPitchedType => isRoofTile(v) || isSheetRoof(v);
export const defaultRoofTile = (): RoofTileType => 'genting_beton';
/** Kemiringan atap bawaan (derajat): bawaan jenis atap miring, atau 30° untuk jenis lain. */
export const defaultRoofPitch = (t: RoofType): number => (isPitchedRoof(t) ? roofInfo(t).pitch : 30);

export type RoofMode = 'dak' | 'genting' | 'upvc' | 'asbes' | 'spandek' | 'kanopi' | 'terbuka';

/** Pilihan kategori atap di panel (genting punya pilihan jenis sendiri). */
export const ROOF_MODES: { value: RoofMode; label: string }[] = [
  { value: 'dak', label: 'Dak/plafon' },
  { value: 'genting', label: 'Genting' },
  { value: 'upvc', label: 'uPVC' },
  { value: 'asbes', label: 'Asbes' },
  { value: 'spandek', label: 'Spandek' },
  { value: 'kanopi', label: 'Kanopi bening' },
  { value: 'terbuka', label: 'Terbuka' },
];

/** Pilihan atap untuk seluruh bangunan (tanpa kanopi/terbuka). */
export const BUILDING_ROOF_MODES = ROOF_MODES.filter((m) => m.value !== 'kanopi' && m.value !== 'terbuka');

export const ROOF_TYPES: { value: RoofType; label: string }[] = [
  { value: 'dak', label: 'Dak/plafon' },
  ...ROOF_TILE_TYPES.map((t) => ({ value: t.value as RoofType, label: t.label })),
  ...ROOF_SHEET_TYPES.map((t) => ({ value: t.value as RoofType, label: t.label })),
  { value: 'kanopi', label: 'Kanopi bening' },
  { value: 'terbuka', label: 'Terbuka' },
];

export const roofTypeLabel = (t: RoofType) => ROOF_TYPES.find((x) => x.value === t)?.label ?? t;

/** Kategori tampilan atap (genting_* → 'genting'). */
export const roofModeOf = (t: RoofType): RoofMode => (isRoofTile(t) ? 'genting' : (t as RoofMode));

/** Penutup atas bawaan menurut jenis ruangan. */
export const defaultRoof = (t: RoomType): RoofType => (t === 'luar' || t === 'sumur_cahaya' ? 'terbuka' : 'dak');
export const isRoofType = (v: unknown): v is RoofType => ROOF_TYPES.some((x) => x.value === v);
export const isBuildingRoofType = (v: unknown): v is BuildingRoofType => v === 'dak' || isPitchedRoof(v);

/** Batasi kemiringan atap ke rentang aman (derajat). */
export const clampRoofPitch = (v: number) => Math.max(5, Math.min(75, Number.isFinite(v) ? v : 30));

export interface OpeningDefaults {
  label: string;
  width: number;
  sill: number;
  head: number;
  leaves: number;
}

export const OPENING_TYPES: Record<OpeningType, OpeningDefaults> = {
  pintu: { label: 'Pintu', width: 80, sill: 0, head: 210, leaves: 1 },
  jendela: { label: 'Jendela', width: 100, sill: 90, head: 210, leaves: 2 },
  ventilasi: { label: 'Ventilasi (jalusi)', width: 60, sill: 210, head: 240, leaves: 0 },
  roster: { label: 'Roster (blok berlubang)', width: 80, sill: 150, head: 210, leaves: 0 },
  glass_block: { label: 'Glass block', width: 60, sill: 150, head: 210, leaves: 0 },
  bukaan: { label: 'Bukaan tanpa daun', width: 90, sill: 0, head: 210, leaves: 0 },
  pintu_lipat: { label: 'Pintu lipat', width: 160, sill: 0, head: 210, leaves: 4 },
  pintu_geser: { label: 'Pintu geser kaca', width: 180, sill: 0, head: 220, leaves: 2 },
  pintu_geser_biasa: { label: 'Pintu geser (daun penuh)', width: 90, sill: 0, head: 210, leaves: 1 },
  lekukan: { label: 'Lekukan (ceruk/tonjolan)', width: 11, sill: 0, head: 40, leaves: 0 },
  exhaust: { label: 'Exhaust fan', width: 25, sill: 200, head: 225, leaves: 0 },
};

export const OPENING_TYPE_LIST = Object.keys(OPENING_TYPES) as OpeningType[];

/** Garis depan kavling miring (data uji jalan): x = y / 7.5 (berlaku sama dalam meter maupun cm). */
export const lotFrontX = (y: number) => y / 7.5;

/** Kavling miring untuk tes: lebar 768 cm (y 0..768), dalam ±1290 cm, garis depan miring. */
export function sampleLot(): Lot {
  return {
    polygon: [
      [0, 0],
      [1290, 0],
      [1290, 768],
      [lotFrontX(768), 768],
    ],
  };
}

/** Kavling bawaan proyek baru: persegi panjang 10 × 15 m. */
export function defaultLot(): Lot {
  return rectLot(1000, 1500);
}

/** Denah kosong (kavling bawaan 10 × 15 m). */
export function emptyPlan(): Plan {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    unit: 'cm',
    meta: { name: 'Rumah saya', created: now, updated: now, notes: '' },
    settings: { defaultCeilingHeight: 320, slabThickness: 12, defaultWallThickness: 10 },
    lot: defaultLot(),
    road: null,
    storeys: [{ id: 'lt1', name: tr('Lantai 1'), elevation: 0 }],
    activeStorey: 'lt1',
    nodes: [],
    walls: [],
    rooms: [],
    openings: [],
    furniture: [],
  };
}

/** Kavling persegi panjang lebar (x, cm) × dalam (y, cm) dari titik (0, 0). */
export function rectLot(width: number, depth: number): Lot {
  return {
    polygon: [
      [0, 0],
      [width, 0],
      [width, depth],
      [0, depth],
    ],
  };
}

export interface SandboxOptions {
  name: string;
  /** Ukuran kavling (cm). null = tanpa kavling. */
  lot: { width: number; depth: number } | null;
  /** Tanah tersimpan / tanah proyek lain: menggantikan lot persegi (kavling + jalan disalin). */
  land?: LandSource | null;
  ceilingHeight?: number;
  wallThickness?: number;
}

/** Denah kosong mode sandbox: kavling bebas atau tanpa kavling. */
export function sandboxPlan(o: SandboxOptions): Plan {
  const p = emptyPlan();
  p.meta.name = o.name;
  p.lot = o.lot ? rectLot(o.lot.width, o.lot.depth) : { polygon: [] };
  if (o.land) applyLand(p, o.land);
  if (o.ceilingHeight && o.ceilingHeight > 0) p.settings.defaultCeilingHeight = o.ceilingHeight;
  if (o.wallThickness && o.wallThickness > 0) p.settings.defaultWallThickness = o.wallThickness;
  return p;
}

/** Format panjang cm untuk tampilan: 285 → "285", 285.46 → "285,5". */
export function fmtCm(v: number): string {
  const r = Math.round(v * 10) / 10;
  return String(r === 0 ? 0 : r).replace('.', ',');
}

/** Luas dari cm² ke teks m² dengan 2 desimal (pembulatan aman): 76950 → "7,70". */
export function fmtArea(cm2: number): string {
  const m2 = Math.round(cm2 / 100 + 1e-7) / 100;
  return m2.toFixed(2).replace('.', ',');
}
