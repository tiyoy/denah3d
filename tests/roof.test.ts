import { describe, expect, it } from 'vitest';
import { V } from '../src/geometry/vec';
import { roofNormal, tileRoofGeometry } from '../src/geometry/roof';
import { ROOF_SHEET_TYPES, ROOF_TILE_TYPES, defaultRoofPitch, isBuildingRoofType, isPitchedRoof, isRoofTile, isRoofType, isSheetRoof, roofInfo, roofModeOf } from '../src/model/plan';
import { exportJSON, exportPlan, importJSON, migrate } from '../src/model/serialize';
import { addRoomFromInnerPolygon } from '../src/geometry/edit';
import { emptyPlan } from '../src/model/plan';

const rect = (w: number, h: number): V[] => [
  { x: 0, y: 0 },
  { x: w, y: 0 },
  { x: w, y: h },
  { x: 0, y: h },
];

describe('geometri atap genting', () => {
  it('persegi panjang: atap limas dengan bubungan di sisi panjang', () => {
    const g = tileRoofGeometry(rect(400, 300), 320, 30)!;
    const rise = 150 * Math.tan((30 * Math.PI) / 180);
    expect(g.rise).toBeCloseTo(rise);
    expect(g.faces).toHaveLength(4);
    expect(g.ridge).not.toBeNull();
    const len = Math.hypot(g.ridge!.b.x - g.ridge!.a.x, g.ridge!.b.y - g.ridge!.a.y);
    expect(len).toBeCloseTo(100); // 400 − 300
    expect(g.ridge!.a.z).toBeCloseTo(320 + rise);
    expect(g.apex.z).toBeCloseTo(320 + rise);
    // semua bidang miring dengan sudut yang sama (30°)
    for (const f of g.faces) {
      expect(roofNormal(f.pts).z).toBeCloseTo(Math.cos((30 * Math.PI) / 180));
      expect(f.down.z).toBeLessThan(0);
    }
  });

  it('persegi: bubungan menyatu jadi puncak (limas)', () => {
    const g = tileRoofGeometry(rect(300, 300), 300, 30)!;
    expect(g.ridge).toBeNull();
    expect(g.faces).toHaveLength(4);
    expect(g.rise).toBeCloseTo(150 * Math.tan((30 * Math.PI) / 180));
    expect(g.apex.z).toBeCloseTo(300 + g.rise);
    expect(roofNormal(g.faces[0].pts).z).toBeGreaterThan(0.8);
  });

  it('persegi panjang diputar: ukuran & kemiringan tetap sama', () => {
    const a = (30 * Math.PI) / 180;
    const poly = rect(400, 300).map((p) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }));
    const g = tileRoofGeometry(poly, 300, 30)!;
    expect(g.faces).toHaveLength(4);
    expect(g.ridge).not.toBeNull();
    expect(Math.hypot(g.ridge!.b.x - g.ridge!.a.x, g.ridge!.b.y - g.ridge!.a.y)).toBeCloseTo(100);
    for (const f of g.faces) expect(roofNormal(f.pts).z).toBeCloseTo(Math.cos((30 * Math.PI) / 180));
  });

  it('poligon tak beraturan: piramida dengan satu bidang per sisi', () => {
    const l: V[] = [
      { x: 0, y: 0 },
      { x: 400, y: 0 },
      { x: 400, y: 200 },
      { x: 200, y: 200 },
      { x: 200, y: 400 },
      { x: 0, y: 400 },
    ];
    const g = tileRoofGeometry(l, 300, 30)!;
    expect(g.ridge).toBeNull();
    expect(g.faces).toHaveLength(6);
    expect(g.rise).toBeGreaterThan(20);
    expect(g.apex.z).toBeCloseTo(300 + g.rise);
    for (const f of g.faces) expect(roofNormal(f.pts).z).toBeGreaterThan(0);
  });

  it('kemiringan dibatasi ke rentang aman', () => {
    const low = tileRoofGeometry(rect(400, 300), 300, 0)!;
    const high = tileRoofGeometry(rect(400, 300), 300, 90)!;
    expect(low.rise).toBeCloseTo(150 * Math.tan((5 * Math.PI) / 180));
    expect(high.rise).toBeCloseTo(150 * Math.tan((75 * Math.PI) / 180));
    expect(tileRoofGeometry(rect(400, 300), 300, NaN)!.rise).toBeCloseTo(150 * Math.tan((30 * Math.PI) / 180));
    expect(tileRoofGeometry([{ x: 0, y: 0 }, { x: 10, y: 0 }], 300, 30)).toBeNull();
  });

  it('jenis genting Indonesia tersedia dengan kemiringan bawaan', () => {
    expect(ROOF_TILE_TYPES.map((t) => t.value)).toEqual(['genting_beton', 'genting_keramik', 'genting_tanah', 'genting_metal', 'genting_aspal']);
    for (const t of ROOF_TILE_TYPES) {
      expect(isRoofType(t.value)).toBe(true);
      expect(isRoofTile(t.value)).toBe(true);
      expect(defaultRoofPitch(t.value)).toBe(t.pitch);
      expect(roofInfo(t.value).hint.length).toBeGreaterThan(10);
    }
    expect(isRoofTile('dak')).toBe(false);
    expect(defaultRoofPitch('dak')).toBe(30);
  });

  it('atap lembaran uPVC, asbes, spandek tersedia dengan kemiringan bawaan', () => {
    expect(ROOF_SHEET_TYPES.map((t) => t.value)).toEqual(['upvc', 'asbes', 'spandek']);
    for (const t of ROOF_SHEET_TYPES) {
      expect(isRoofType(t.value)).toBe(true);
      expect(isSheetRoof(t.value)).toBe(true);
      expect(isPitchedRoof(t.value)).toBe(true);
      expect(isRoofTile(t.value)).toBe(false);
      expect(isBuildingRoofType(t.value)).toBe(true);
      expect(defaultRoofPitch(t.value)).toBe(t.pitch);
      expect(roofInfo(t.value).label).toBe(t.label);
      expect(t.pitch).toBeLessThan(30);
    }
    expect(roofModeOf('genting_keramik')).toBe('genting');
    expect(roofModeOf('upvc')).toBe('upvc');
    expect(roofModeOf('dak')).toBe('dak');
    expect(isBuildingRoofType('kanopi')).toBe(false);
    expect(isBuildingRoofType('terbuka')).toBe(false);
    expect(isBuildingRoofType('dak')).toBe(true);
  });

  it('atap seluruh lantai (storeys[].buildingRoof) per lantai, ikut ekspor/impor & dimigrasi dari data lama', () => {
    const plan = emptyPlan();
    plan.lot = { polygon: [] };
    addRoomFromInnerPolygon(plan, rect(400, 300), 10);
    plan.storeys[0].buildingRoof = { type: 'spandek', pitch: 12 };
    const ex = exportPlan(plan) as unknown as { storeys: { buildingRoof?: { type: string; pitch?: number } }[] };
    expect(ex.storeys[0].buildingRoof).toEqual({ type: 'spandek', pitch: 12 });
    const back = importJSON(exportJSON(plan));
    expect(back.storeys[0].buildingRoof).toEqual({ type: 'spandek', pitch: 12 });

    // Dua lantai: atap seluruh bangunan hanya di lantai 2; lantai 1 tetap per ruangan.
    const two = emptyPlan();
    two.lot = { polygon: [] };
    addRoomFromInnerPolygon(two, rect(400, 300), 10);
    two.storeys.push({ id: 'lt2', name: 'Lantai 2', elevation: 350, data: { nodes: [], walls: [], rooms: [], openings: [], furniture: [] } });
    two.storeys[1].buildingRoof = { type: 'upvc' };
    const back2 = importJSON(exportJSON(two));
    expect(back2.storeys[0].buildingRoof).toBeUndefined();
    expect(back2.storeys[1].buildingRoof).toEqual({ type: 'upvc' });

    // Data lama: settings.buildingRoof (satu atap seluruh bangunan) dipindah ke lantai teratas yang berisi ruangan.
    const raw = JSON.parse(exportJSON(plan));
    delete raw.storeys[0].buildingRoof;
    raw.settings.buildingRoof = { type: 'genting_tanah', pitch: 33 };
    const mig = migrate(raw);
    expect(mig.storeys[0].buildingRoof).toEqual({ type: 'genting_tanah', pitch: 33 });
    expect((mig.settings as unknown as Record<string, unknown>).buildingRoof).toBeUndefined();

    // Validasi: tipe bukan atap bangunan (kanopi) dibuang; pitch di luar batas dibuang tapi tipenya tetap.
    const rawBad = JSON.parse(exportJSON(plan));
    rawBad.storeys[0].buildingRoof = { type: 'kanopi', pitch: 12 };
    expect(migrate(rawBad).storeys[0].buildingRoof).toBeUndefined();
    const rawPitch = JSON.parse(exportJSON(plan));
    rawPitch.storeys[0].buildingRoof = { type: 'genting_tanah', pitch: 200 };
    expect(migrate(rawPitch).storeys[0].buildingRoof).toEqual({ type: 'genting_tanah' });
  });

  it('atap genting & kemiringannya ikut ekspor/impor', () => {
    const plan = emptyPlan();
    plan.lot = { polygon: [] };
    addRoomFromInnerPolygon(plan, rect(400, 300), 10);
    plan.rooms[0].roof = 'genting_keramik';
    plan.rooms[0].roofPitch = 33;
    const ex = exportPlan(plan) as { rooms: { roof: string; roofPitch?: number }[] };
    expect(ex.rooms[0]).toMatchObject({ roof: 'genting_keramik', roofPitch: 33 });
    const back = importJSON(exportJSON(plan));
    expect(back.rooms[0].roof).toBe('genting_keramik');
    expect(back.rooms[0].roofPitch).toBe(33);
    // data rusak: atap tak dikenal kembali ke bawaan jenis ruangan, pitch di luar batas dibuang
    const raw = JSON.parse(exportJSON(plan));
    raw.rooms[0].roof = 'genting_aneh';
    raw.rooms[0].roofPitch = 200;
    const fixed = migrate(raw);
    expect(fixed.rooms[0].roof).toBe('dak');
    expect(fixed.rooms[0].roofPitch).toBeUndefined();
  });
});
