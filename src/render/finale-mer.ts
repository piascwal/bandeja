import { espace } from './finale-ciel';
import { voile, volutes } from './finale-feu';
import { petiteLune } from './finale-globe';
import { encre, garde, h, peint, relief, trame } from './finale-outils';
import { px } from './primitives';

/** La nuit sur l'Atlantique nord : ciel étoilé, lune et son halo, mer noire qui ondule et chemin de lune. */
const FLOTS = ['#030a1e', '#061736', '#0b2850', '#143f70', '#2a639a'].map(encre);

export function nuitEnMer(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  hy: number,
  t: number,
  o: { lune: number; dx?: number; avance?: number },
): void {
  const M = 40; // la marge autour de l'image, pour les tremblements et le roulis
  const dx = o.dx ?? 0;
  g.save();
  g.translate(0, hy - H);
  espace(g, W, H, t, dx * 0.15);
  g.restore();
  px(g, -M, hy - H - M, W + M * 2, M + Math.max(0, H - hy), '#02030a');
  // une brume bleue au ras de l'horizon, tramée
  for (let i = 0; i < 7; i++) {
    g.fillStyle = voile(g, '#1c4a86', 0.42 - i * 0.055);
    g.fillRect(-M, hy - (i + 1) * 7, W + M * 2, 7);
  }
  const ly = hy - H * 0.32;
  for (const [r, a] of [
    [30, 0.12],
    [22, 0.25],
  ] as const) {
    g.fillStyle = voile(g, '#c8d8ff', a);
    g.beginPath();
    g.arc(Math.round(o.lune), Math.round(ly), r, 0, Math.PI * 2);
    g.fill();
  }
  g.drawImage(petiteLune(12), Math.round(o.lune) - 12, Math.round(ly) - 12);
  const bas = H - hy + M;
  const large = W + 240;
  const mer = garde(`mer:${W}:${bas}`, () =>
    peint(large, bas, (x, y) => {
      const k = y / bas;
      const crete = relief(x / (9 + k * 46), y / (1.6 + k * 7));
      const l = 0.62 - k * 0.42 + (crete - 0.5) * 1.35;
      return FLOTS[Math.max(0, Math.min(4, Math.floor(l * 4.4 + trame(x, y) * 0.7 - 0.35)))]!;
    }),
  );
  // la houle : chaque bande glisse à son rythme, d'autant plus qu'elle est proche
  for (let y = 0; y < bas; y += 2) {
    const k = y / bas;
    const vague = Math.sin(t * 1.7 + y * 0.16) * (2 + k * 9) + Math.sin(t * 0.9 + y * 0.05) * 5;
    const file = ((dx * (0.35 + k * 0.9)) % 120) + 60;
    g.drawImage(mer, 0, y, large, 2, Math.round(-M - 40 - file + vague), hy + y, large, 2);
  }
  px(g, -M, hy, W + M * 2, 1, '#3a6ea8');
  for (let i = 0; i < 46; i++) {
    const y = hy + 2 + i * ((H - hy) / 44);
    const l = 2 + i * 0.5;
    if (h(i + Math.floor(t * 7)) < 0.3) continue;
    px(
      g,
      o.lune - l + (h(i + 5 + Math.floor(t * 6)) - 0.5) * (6 + i * 0.5),
      y,
      l * 1.5,
      1,
      i % 3 ? '#e8dcb4' : '#fff8dc',
    );
  }
  // en marche avant, l'écume file vers nous
  if (o.avance)
    for (let i = 0; i < 34; i++) {
      const vie = (t * o.avance * (0.5 + h(i + 3)) + h(i)) % 1;
      const p = vie * vie;
      const x = W / 2 + (h(i + 40) - 0.5) * W * (0.3 + p * 2.6);
      px(g, x, hy + 3 + p * (H - hy), 3 + p * 22, 1 + Math.round(p), h(i + 70) < 0.5 ? '#6fa0d0' : '#a8cdee');
    }
}

/** Des paquets d'écume au ras de l'eau, de part et d'autre d'un point. */
export function ecume(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  large: number,
  t: number,
  force = 1,
): void {
  if (force <= 0.05) return;
  const o = { large, r: 3 + 2.4 * force, clair: '#ffffff', sombre: '#8fbce6' };
  volutes(g, x, y, t * 2.6, { ...o, n: Math.round(6 + large / 9), haut: 5 * force });
  for (let i = 0; i < 24 * force; i++) {
    const a = (t * (1.1 + h(i + 9)) + h(i)) % 1;
    const s = i % 4 ? 1 : 2;
    px(
      g,
      x + (h(i + 20) - 0.5) * large * (0.7 + a * 0.6),
      y - Math.sin(a * Math.PI) * 11 * force * h(i + 3),
      s,
      s,
      '#e4f2ff',
    );
  }
}
