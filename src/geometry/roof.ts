// Geometri atap genting sederhana: atap limas (hip) untuk ruangan persegi panjang,
// dan atap piramida bertitik puncak untuk poligon lain. Semua satuan cm; z = tinggi.
import { V, cross, dist, dot, left, len, norm, sub } from './vec';
import { centroid, pointInPolygon, polygonArea, signedArea } from './polygon';

export interface RoofPt {
  x: number;
  y: number;
  z: number;
}

/** Satu bidang atap: titik-titik (eave → bubungan), acuan puncak untuk UV, arah sisi & arah turun ke eave. */
export interface RoofFace {
  pts: RoofPt[];
  /** Titik acuan di bagian atas bidang (bubungan / puncak). */
  top: RoofPt;
  /** Arah mendatar sepanjang eave (vektor satuan denah). */
  along: V;
  /** Arah menuruni bidang dari puncak ke eave (vektor satuan 3D). */
  down: RoofPt;
}

export interface TileRoof {
  /** Tinggi eave (cm, sama dengan z input). */
  eaveZ: number;
  /** Tinggi puncak/bubungan di atas eave (cm). */
  rise: number;
  faces: RoofFace[];
  /** Garis bubungan; null bila atap menyatu jadi piramida (puncak tunggal). */
  ridge: { a: RoofPt; b: RoofPt } | null;
  /** Titik puncak / tengah bubungan. */
  apex: RoofPt;
}

const MIN_PITCH = 5;
const MAX_PITCH = 75;

const add3 = (a: RoofPt, b: RoofPt): RoofPt => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub3 = (a: RoofPt, b: RoofPt): RoofPt => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale3 = (a: RoofPt, s: number): RoofPt => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const norm3 = (a: RoofPt): RoofPt => {
  const l = Math.hypot(a.x, a.y, a.z);
  return l < 1e-9 ? { x: 0, y: 0, z: 1 } : { x: a.x / l, y: a.y / l, z: a.z / l };
};

/** Normal poligon 3D (metode Newell). */
export function roofNormal(pts: RoofPt[]): RoofPt {
  let nx = 0;
  let ny = 0;
  let nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    nx += (a.y - b.y) * (a.z + b.z);
    ny += (a.z - b.z) * (a.x + b.x);
    nz += (a.x - b.x) * (a.y + b.y);
  }
  return norm3({ x: nx, y: ny, z: nz });
}

/** Buang titik ganda & segaris, lalu pastikan urutan berlawanan jarum jam. */
function cleanPolygon(poly: V[]): V[] {
  const out: V[] = [];
  for (const p of poly) if (!out.length || dist(p, out[out.length - 1]) > 0.5) out.push({ x: p.x, y: p.y });
  if (out.length > 1 && dist(out[0], out[out.length - 1]) < 0.5) out.pop();
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      const ab = sub(b, a);
      const bc = sub(c, b);
      if (len(ab) < 0.5 || len(bc) < 0.5) continue;
      if (Math.abs(cross(norm(ab), norm(bc))) < 0.005 && dot(ab, bc) > 0) {
        out.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  if (out.length >= 3 && signedArea(out) < 0) out.reverse();
  return out;
}

function isRectangle(p: V[]): boolean {
  if (p.length !== 4) return false;
  const e = p.map((a, i) => sub(p[(i + 1) % 4], a));
  if (e.some((v) => len(v) < 1)) return false;
  const n = e.map(norm);
  const tol = 0.02; // ~1,1°
  if (Math.abs(dot(n[0], n[1])) > tol || Math.abs(dot(n[1], n[2])) > tol) return false;
  return Math.abs(len(e[0]) - len(e[2])) <= 0.02 * Math.max(len(e[0]), len(e[2])) && Math.abs(len(e[1]) - len(e[3])) <= 0.02 * Math.max(len(e[1]), len(e[3]));
}

function makeFace(raw: RoofPt[], along: V, top: RoofPt, eaveZ: number): RoofFace {
  let pts = raw;
  if (roofNormal(pts).z < 0) pts = [...pts].reverse();
  const eavePts = pts.filter((p) => Math.abs(p.z - eaveZ) < 1e-6);
  const eaveMid = eavePts.length ? scale3(eavePts.reduce(add3, { x: 0, y: 0, z: 0 }), 1 / eavePts.length) : pts[0];
  return { pts, top, along, down: norm3(sub3(eaveMid, top)) };
}

/**
 * Hitung bidang atap genting untuk poligon denah (pusat tembok).
 * - Persegi panjang: atap limas dengan bubungan di tengah sisi panjang, semua sisi miring sama.
 * - Poligon lain: atap piramida ke titik puncak di atas pusat poligon.
 */
export function tileRoofGeometry(poly: V[], eaveZ: number, pitchDeg: number): TileRoof | null {
  const p = cleanPolygon(poly);
  if (p.length < 3 || polygonArea(p) < 1) return null;
  const pitch = (Math.max(MIN_PITCH, Math.min(MAX_PITCH, Number.isFinite(pitchDeg) ? pitchDeg : 30)) * Math.PI) / 180;
  const tan = Math.tan(pitch);

  if (isRectangle(p)) {
    const e0 = sub(p[1], p[0]);
    const e1 = sub(p[2], p[1]);
    const alongX = len(e0) >= len(e1);
    const u = norm(alongX ? e0 : e1);
    const v = left(u);
    const L = alongX ? len(e0) : len(e1);
    const S = alongX ? len(e1) : len(e0);
    const c = { x: (p[0].x + p[2].x) / 2, y: (p[0].y + p[2].y) / 2 };
    const at = (a: number, b: number, z = eaveZ): RoofPt => ({ x: c.x + u.x * a + v.x * b, y: c.y + u.y * a + v.y * b, z });
    const rise = (S / 2) * tan;
    const zTop = eaveZ + rise;
    const hr = Math.max(0, L / 2 - S / 2);
    const eAL = at(-L / 2, S / 2);
    const eAR = at(L / 2, S / 2);
    const eBL = at(-L / 2, -S / 2);
    const eBR = at(L / 2, -S / 2);
    const rA = at(-hr, 0, zTop);
    const rB = at(hr, 0, zTop);
    const ridge = hr > 0.5;
    const faces: RoofFace[] = [];
    if (ridge) {
      const mid: RoofPt = { x: (rA.x + rB.x) / 2, y: (rA.y + rB.y) / 2, z: zTop };
      faces.push(makeFace([eAL, eAR, rB, rA], u, mid, eaveZ));
      faces.push(makeFace([eBR, eBL, rA, rB], u, mid, eaveZ));
      faces.push(makeFace([eBR, eAR, rB], v, rB, eaveZ));
      faces.push(makeFace([eAL, eBL, rA], v, rA, eaveZ));
      const apex: RoofPt = { x: c.x, y: c.y, z: zTop };
      return { eaveZ, rise, faces, ridge: { a: rA, b: rB }, apex };
    }
    const apex = at(0, 0, zTop);
    faces.push(makeFace([eAL, eAR, apex], u, apex, eaveZ));
    faces.push(makeFace([eBR, eBL, apex], u, apex, eaveZ));
    faces.push(makeFace([eBR, eAR, apex], v, apex, eaveZ));
    faces.push(makeFace([eAL, eBL, apex], v, apex, eaveZ));
    return { eaveZ, rise, faces, ridge: null, apex };
  }

  // Poligon umum: piramida dari setiap sisi ke puncak di atas pusat.
  let c = centroid(p);
  if (!pointInPolygon(c, p)) {
    const xs = p.map((q) => q.x);
    const ys = p.map((q) => q.y);
    c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }
  // Jarak terdekat pusat ke sisi = perkiraan setengah lebar atap (menjaga puncak tidak terlalu tinggi).
  let r = Infinity;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const ab = sub(b, a);
    const t = Math.max(0, Math.min(1, dot(sub(c, a), ab) / Math.max(1e-9, dot(ab, ab))));
    r = Math.min(r, dist(c, { x: a.x + ab.x * t, y: a.y + ab.y * t }));
  }
  const rise = Math.max(20, Number.isFinite(r) ? r : 100) * tan;
  const apex: RoofPt = { x: c.x, y: c.y, z: eaveZ + rise };
  const faces: RoofFace[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const along = norm(sub(b, a));
    if (len(sub(b, a)) < 0.5) continue;
    faces.push(makeFace([{ ...a, z: eaveZ }, { ...b, z: eaveZ }, apex], along, apex, eaveZ));
  }
  if (!faces.length) return null;
  return { eaveZ, rise, faces, ridge: null, apex };
}
