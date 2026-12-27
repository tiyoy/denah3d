// Pola tekstur atap genting (kanvas) untuk tampilan 3D: satu "petak" = 2 ubin × 2 baris.
import type { RoofPitchedType, RoofSheetType } from '../model/types';

/** Acak berbiji supaya pola sama tiap kali digambar. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

const W = 256;
const H = 256;
const TW = W / 2;
const TH = H / 2;

/** Ubin bergaya "kodok"/gelombang dengan tepi bawah melengkung. */
function drawCurvedTile(g: CanvasRenderingContext2D, x: number, y: number, color: string, glossy: boolean, rand: () => number) {
  const dark = shade(color, 0.72);
  const light = shade(color, 1.12);
  const base = shade(color, 0.92 + rand() * 0.14);
  g.beginPath();
  g.moveTo(x + 2, y);
  g.lineTo(x + 2, y + TH - 18);
  g.quadraticCurveTo(x + 2, y + TH, x + TW / 2, y + TH);
  g.quadraticCurveTo(x + TW - 2, y + TH, x + TW - 2, y + TH - 18);
  g.lineTo(x + TW - 2, y);
  g.closePath();
  if (glossy) {
    const gr = g.createLinearGradient(x, y, x + TW, y);
    gr.addColorStop(0, shade(base, 0.72));
    gr.addColorStop(0.18, light);
    gr.addColorStop(0.34, shade(base, 1.32));
    gr.addColorStop(0.55, base);
    gr.addColorStop(0.86, light);
    gr.addColorStop(1, dark);
    g.fillStyle = gr;
  } else {
    const gr = g.createLinearGradient(0, y, 0, y + TH);
    gr.addColorStop(0, light);
    gr.addColorStop(0.25, base);
    gr.addColorStop(0.86, shade(base, 0.86));
    gr.addColorStop(1, dark);
    g.fillStyle = gr;
  }
  g.fill();
  g.strokeStyle = shade(color, 0.5);
  g.lineWidth = 2;
  g.stroke();
  // kilap tipis di puncak lengkungan (keramik)
  if (glossy) {
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + TW * 0.28, y + 14);
    g.lineTo(x + TW * 0.28, y + TH * 0.55);
    g.stroke();
  }
}

/** Lembaran atap menerus: rusuk memanjang menuruni atap (uPVC, asbes bergelombang, spandek). */
function drawSheet(g: CanvasRenderingContext2D, type: RoofSheetType, color: string, rand: () => number) {
  for (let x = 0; x < W; x++) {
    let f: number;
    if (type === 'upvc') {
      // Panel uPVC berongga: rusuk tipis mengkilap tiap ±12,5 cm.
      const t = (x % 16) / 16;
      f = 0.8 + 0.3 * Math.sin(Math.PI * t);
    } else if (type === 'asbes') {
      // Gelombang asbes/semen serat halus tiap ±6 cm.
      f = 0.86 + 0.2 * Math.sin((2 * Math.PI * x) / 8);
    } else {
      // Spandek: rusuk tegas (trapezoid) tiap ±25 cm.
      const t = (x % 32) / 32;
      f = t < 0.18 ? 0.9 : t < 0.34 ? 1.34 : t < 0.68 ? 0.86 : t < 0.84 ? 0.6 : 0.96;
    }
    g.fillStyle = shade(color, f);
    g.fillRect(x, 0, 1, H);
  }
  // Cahaya lembut dari atas + sambungan lembaran mendatar tiap satu panjang lembar.
  const vg = g.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(255,255,255,0.1)');
  vg.addColorStop(0.5, 'rgba(255,255,255,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const seam = type === 'upvc' ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.32)';
  for (const y of [0, H / 2, H]) {
    g.fillStyle = seam;
    g.fillRect(0, y - 2, W, 6);
    g.fillStyle = type === 'upvc' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.14)';
    g.fillRect(0, y - 4, W, 1.5);
  }
  if (type === 'asbes') {
    for (let i = 0; i < 260; i++) {
      g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      g.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 1.5);
    }
  }
}

/** Kanvas pola atap miring (genting/lembaran). Ukuran satu petak = 2 ubin/panel × 2 baris. */
export function roofTilePattern(type: RoofPitchedType, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const rand = rng(type.length * 7919 + parseInt(color.slice(1), 16));
  g.fillStyle = shade(color, 0.55);
  g.fillRect(0, 0, W, H);

  if (type === 'upvc' || type === 'asbes' || type === 'spandek') {
    drawSheet(g, type, color, rand);
    return c;
  }

  const speckle = (n: number, size: number, lo: number, hi: number) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(color, lo + rand() * (hi - lo));
      const s = size * (0.5 + rand());
      g.fillRect(rand() * W, rand() * H, s, s);
    }
  };

  for (let row = 0; row < 2; row++) {
    const y = row * TH;
    if (type === 'genting_metal') {
      // Lembaran metal: sambungan tegak sejajar + celah horizontal tiap satu panel.
      const gr = g.createLinearGradient(0, 0, TW, 0);
      gr.addColorStop(0, shade(color, 0.66));
      gr.addColorStop(0.06, shade(color, 1.12));
      gr.addColorStop(0.2, shade(color, 1.35));
      gr.addColorStop(0.35, shade(color, 0.96));
      gr.addColorStop(0.88, shade(color, 0.88));
      gr.addColorStop(1, shade(color, 0.58));
      for (let i = 0; i < 2; i++) {
        const x = i * TW;
        const vg = g.createLinearGradient(0, y, 0, y + TH);
        vg.addColorStop(0, 'rgba(255,255,255,0.16)');
        vg.addColorStop(0.18, 'rgba(255,255,255,0)');
        vg.addColorStop(0.9, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = gr;
        g.fillRect(x, y, TW, TH);
        g.fillStyle = vg;
        g.fillRect(x, y, TW, TH);
        // rusuk sambungan
        g.fillStyle = shade(color, 1.75);
        g.fillRect(x + 4, y, 3, TH);
        g.fillStyle = shade(color, 0.45);
        g.fillRect(x, y, 3, TH);
      }
      const vg = g.createLinearGradient(0, y, 0, y + TH);
      vg.addColorStop(0, 'rgba(255,255,255,0.18)');
      vg.addColorStop(0.25, 'rgba(255,255,255,0)');
      vg.addColorStop(0.92, 'rgba(0,0,0,0.12)');
      vg.addColorStop(1, 'rgba(0,0,0,0.35)');
      g.fillStyle = vg;
      g.fillRect(0, y, W, TH);
      continue;
    }

    const off = row % 2 ? TW / 2 : 0;
    const cols = Math.ceil(W / TW) + 2;
    for (let i = -1; i < cols - 1; i++) {
      const x = i * TW + off;
      if (type === 'genting_beton') {
        // Ubin beton datar bersambung (interlock), matte, tebal.
        const pr = rand();
        const base = shade(color, 0.9 + pr * 0.16);
        const vg = g.createLinearGradient(0, y, 0, y + TH);
        vg.addColorStop(0, shade(color, 1.1));
        vg.addColorStop(0.16, base);
        vg.addColorStop(0.84, shade(color, 0.86));
        vg.addColorStop(0.96, shade(color, 0.68));
        vg.addColorStop(1, shade(color, 0.5));
        g.fillStyle = vg;
        g.fillRect(x, y, TW, TH);
        // alur sambungan vertikal
        g.fillStyle = shade(color, 0.58);
        g.fillRect(x, y, 3, TH);
        g.fillStyle = shade(color, 1.16);
        g.fillRect(x + 3, y + 4, 2, TH - 12);
        // bibir bawah
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(x, y + TH - 5, TW, 5);
        // tonjolan pengunci kecil
        g.fillStyle = shade(color, 0.72);
        g.fillRect(x + TW * 0.46, y + TH - 16, TW * 0.08, 10);
      } else if (type === 'genting_keramik') {
        drawCurvedTile(g, x, y, color, true, rand);
      } else if (type === 'genting_tanah') {
        drawCurvedTile(g, x, y, color, false, rand);
        // serat & bintik tanah liat
        g.fillStyle = shade(color, 0.7 + rand() * 0.3);
        g.globalAlpha = 0.35;
        g.fillRect(x + 6 + rand() * (TW - 12), y + 10 + rand() * (TH - 36), 3, 2);
        g.globalAlpha = 1;
      } else {
        // genting aspal: sirap persegi berselang-seling, berpasir.
        const base = shade(color, 0.86 + rand() * 0.3);
        g.fillStyle = base;
        g.fillRect(x + 1, y + 1, TW - 2, TH - 3);
        g.fillStyle = 'rgba(255,255,255,0.08)';
        g.fillRect(x + 1, y + 1, TW - 2, 5);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(x, y + TH - 4, TW, 4);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(x, y, 2, TH);
        // butiran pasir
        for (let k = 0; k < 26; k++) {
          g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.25)';
          g.fillRect(x + 3 + rand() * (TW - 7), y + 4 + rand() * (TH - 9), 1 + rand() * 1.5, 1 + rand() * 1.5);
        }
      }
    }
  }
  if (type === 'genting_beton' || type === 'genting_tanah') speckle(180, 1.5, 0.8, 1.2);
  return c;
}
