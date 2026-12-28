import { volutes } from './finale-feu';
import { ecume } from './finale-mer';
import { navire } from './finale-navire';
import { h } from './finale-outils';
import { px } from './primitives';

/** Le paquebot en marche : reflets dorés sur l'eau, sillage, fumée. (x, wl) : sa poupe, à la flottaison. */
export function paquebot(
  g: CanvasRenderingContext2D,
  x: number,
  wl: number,
  l: number,
  t: number,
  fete = false,
): void {
  const n = navire(l);
  const tangage = Math.round(Math.sin(t * 1.3));
  reflets(g, x, wl, n.L, t, 1);
  fumee(g, x, wl + tangage, n.L, t, 1);
  g.save();
  g.beginPath();
  g.rect(-60, -60, 4000, wl + 61);
  g.clip();
  g.drawImage(n.img, Math.round(x), wl + tangage - n.haut);
  g.restore();
  passagers(g, x, wl + tangage, n.L, t, fete);
  // la moustache d'écume à l'étrave, et le sillage
  ecume(g, x + n.L * 0.975, wl, 16, t, 1);
  for (let i = 0; i < 60; i++) {
    const a = (t * 0.5 + h(i)) % 1;
    px(
      g,
      x + n.L * (0.95 - a * 1.25),
      wl + (h(i + 7) - 0.3) * 5 * (1 + a),
      3 + a * 9,
      1,
      a < 0.4 ? '#e4f2ff' : '#6fa0d0',
    );
  }
}

export function reflets(
  g: CanvasRenderingContext2D,
  x: number,
  wl: number,
  L: number,
  t: number,
  force: number,
): void {
  for (let i = 0; i < 120 * force; i++) {
    const n = i + Math.floor(t * 6 + h(i)) * 7;
    if (h(n) < 0.35) continue;
    const y = h(i + 540) ** 1.6;
    px(
      g,
      x + L * (0.06 + 0.88 * h(i + 510)) + (h(n + 3) - 0.5) * 6,
      wl + 2 + y * 26,
      2 + h(i + 550) * 5,
      1,
      y > 0.55 ? '#8a5a2c' : i % 3 ? '#e8a84a' : '#ffe2a0',
    );
  }
}

function fumee(
  g: CanvasRenderingContext2D,
  x: number,
  wl: number,
  L: number,
  t: number,
  force: number,
): void {
  if (force <= 0) return;
  for (const c of [0.3, 0.42, 0.54])
    volutes(g, x + L * c, wl - L * 0.27, t + c * 9, {
      n: 7,
      large: 6,
      haut: L * 0.12,
      r: L * 0.028,
      clair: '#5e6684',
      sombre: '#22273e',
      vent: -L * 0.2,
      force,
    });
}

/** Tout ce petit monde accoudé au pont : quelques pixels, mais ils sautent de joie quand l'iceberg est passé. */
function passagers(
  g: CanvasRenderingContext2D,
  x: number,
  wl: number,
  L: number,
  t: number,
  fete: boolean,
): void {
  for (let i = 0; i < 44; i++) {
    const u = 0.25 + (i / 44) * 0.5;
    const saut = fete ? Math.abs(Math.sin(t * 9 + i * 1.7)) * 4 : 0;
    const qx = x + L * u;
    const y = wl - Math.round(L * 0.151) - saut;
    px(g, qx, y - 5, 2, 4, ['#e9e4d6', '#d9483f', '#4c8fd0', '#e8b83a', '#1a1c2c'][i % 5]!);
    px(g, qx, y - 7, 2, 2, '#f2c9a2');
    if (fete) {
      px(g, qx - 1, y - 9, 1, 3, '#f2c9a2');
      px(g, qx + 2, y - 9, 1, 3, '#f2c9a2');
      if (i % 4 === 0) px(g, qx, y - 13 - saut * 3, 3, 1, '#1a1c2c'); // les chapeaux volent
    }
  }
}
