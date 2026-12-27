import { ellipse } from './repere';
import { anneau, px } from './primitives';
import type { Vue } from './vue';

/** Une onde d'impact : au sol (ellipse couchée) ou en l'air (étoile de contact, choc sur la vitre). */
export interface Onde {
  genre: 'sol' | 'frappe' | 'vitre';
  x: number;
  y: number;
  /** rayon final (px) */
  r: number;
  c: string;
  age: number;
  duree: number;
}

const vite = (k: number): number => 1 - (1 - k) * (1 - k);

function etoile(g: CanvasRenderingContext2D, o: Onde, k: number): void {
  // huit rais qui jaillissent du point de contact, un sur deux plus long
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const long = o.r * (i % 2 ? 0.6 : 1);
    const de = long * vite(k) * 0.55;
    const a2 = long * vite(Math.min(1, k * 1.5));
    for (let d = de; d < a2; d++)
      px(g, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 1, 1, d < a2 - 2 ? '#ffffff' : o.c);
  }
  if (k < 0.3) {
    const t = Math.max(2, Math.round(o.r * 0.45));
    px(g, o.x - t / 2, o.y - t / 2, t, t, '#ffffff');
  }
}

function eclatVitre(g: CanvasRenderingContext2D, o: Onde, k: number): void {
  anneau(g, o.x, o.y, Math.max(1, Math.round(o.r * vite(k))), o.c);
  if (o.r < 9) return;
  // la vitre vibre : deux anneaux et des reflets en croix
  anneau(g, o.x, o.y, Math.max(1, Math.round(o.r * 0.6 * vite(k))), '#ffffff');
  for (let d = 2; d < o.r * (1 - k); d += 2) {
    px(g, o.x + d, o.y - d, 1, 1, '#ffffff');
    px(g, o.x - d, o.y + d, 1, 1, '#ffffff');
  }
}

/** Les ondes en cours : celles du sol sous les joueurs, les autres par-dessus. */
export function dessineOndes(v: Vue, ondes: readonly Onde[], couche: 'sol' | 'air'): void {
  const { g } = v;
  for (const o of ondes) {
    if ((o.genre === 'sol') !== (couche === 'sol')) continue;
    const k = Math.min(1, o.age / o.duree);
    g.globalAlpha = 1 - k;
    if (o.genre === 'sol') {
      const r = 2 + (o.r - 2) * vite(k);
      ellipse(g, o.x, o.y, r, r * 0.42, o.c);
    } else if (o.genre === 'frappe') etoile(g, o, k);
    else eclatVitre(g, o, k);
  }
  g.globalAlpha = 1;
}
