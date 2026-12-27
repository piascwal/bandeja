import { comete, FLAMMES } from './finale-balle';
import { espace, nuage } from './finale-ciel';
import { globe } from './finale-globe';
import { clamp01, freine, h, lisse } from './finale-outils';
import { CHOC_S, VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { anneau, px } from './primitives';
import type { Vue } from './vue';

/**
 * Le VOYAGE de Pise, du Sphinx et du Titanic : la caméra tourne autour de la vraie Terre avec la balle, partie
 * d'Amérique. Elle passe l'Atlantique et plonge sur sa destination, à travers les nuages.
 */
const DEPART: readonly [number, number] = [-98, 22];
const DESTINATIONS: Record<number, readonly [number, number]> = {
  4: [10.4, 43.7], // Pise
  5: [31, 30], // Gizeh
  6: [-50, 41.7], // l'Atlantique nord
};
const PLONGEE_S = 0.32;

export function voyage(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  const duree = VOYAGE_FIN_S - CHOC_S;
  const tau = f.t - CHOC_S;
  const k = clamp01(tau / (duree - 0.12)); // l'avancée de la balle
  const plonge = clamp01((tau - (duree - PLONGEE_S)) / PLONGEE_S);
  const [lon1, lat1] = DESTINATIONS[f.variante]!;
  const avance = 0.75 * k + 0.25 * lisse(k);
  const lon = (q: number) => DEPART[0] + (lon1 - DEPART[0]) * q;
  const lat = (q: number) => DEPART[1] + (lat1 - DEPART[1]) * q + Math.sin(q * Math.PI) * 9;
  // la Terre tourne un peu moins vite que la balle : elle traverse aussi l'image
  const face = lon(avance) + 26 * (1 - 2 * avance) * -1;
  const R = Math.round(H * 0.58);
  const cx = W / 2;
  const cy = H * 0.68;
  // le Titanic navigue de nuit : le soleil est passé derrière
  const terre = globe(R, 24, f.variante === 6 ? [-1, 0.45, -0.12] : [-0.6, 0.6, 0.75]);
  const place = (q: number, alt: number): [number, number] => {
    const p = terre.place(lon(q), lat(q), alt, face);
    return [cx + p.x, cy + p.y];
  };
  const [tx, ty] = place(1, 0);
  espace(g, W, H, f.t, tau * 60);
  g.save();
  const zoom = 1 + plonge * plonge * plonge * 7;
  const e = lisse(plonge);
  g.translate(tx + (cx - tx) * e, ty + (H / 2 - ty) * e);
  g.scale(zoom, zoom);
  g.translate(-tx, -ty);
  terre.dessine(g, cx, cy, face, f.t * 9);
  // la destination : une cible qui bat
  const bat = (f.t * 2.6) % 1;
  if (terre.place(lon1, lat1, 0, face).z > 0) {
    anneau(g, tx, ty, 3 + bat * 11, bat < 0.6 ? '#ff4a4a' : '#ffb0a0');
    px(g, tx - 1, ty - 1, 3, 3, '#ff4a4a');
    px(g, tx, ty, 1, 1, '#ffffff');
  }
  // l'arc de la balle au-dessus de l'océan, et son ombre sur les flots
  const alt = (q: number) => Math.sin(Math.PI * Math.min(1, q * 0.96 + 0.04)) * 0.42;
  const [ox, oy] = place(avance, 0);
  px(g, ox - 3, oy - 1, 7, 2, '#081838');
  const q1 = (q: number) => Math.max(0, avance - q * 1.1);
  for (let i = 60; i >= 0; i--) {
    const q = avance * (1 - i / 60);
    const [x, y] = place(q, alt(q));
    g.globalAlpha = 0.6 * (1 - i / 60);
    if (i % 2) px(g, x, y, 1, 1, '#ffffff');
  }
  g.globalAlpha = 1;
  comete(g, (q) => place(q1(q), alt(q1(q))), 6 / Math.sqrt(zoom), f.t, FLAMMES[f.variante]!, 0.2);
  g.restore();
  traversee(g, W, H, lisse((plonge - 0.45) / 0.55), 0);
}

/** On traverse la couche de nuages : `k` de 0 (rien) à 1 (tout est blanc). `sens` 1 : on en sort. */
export function traversee(g: CanvasRenderingContext2D, W: number, H: number, k: number, sens: 0 | 1): void {
  if (k <= 0) return;
  for (let i = 0; i < 20; i++) {
    const a = h(i + 400) * Math.PI * 2;
    // ils arrivent des bords vers nous, ou s'écartent quand on en sort
    const d = (sens ? 1 - k : 1 - freine(k)) * W * 0.75 + h(i + 440) * W * 0.32;
    const w = W * (0.35 + 0.4 * h(i + 420));
    nuage(g, W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d * 0.55, w, i % 4, [
      '#ffffff',
      '#f4f8ff',
      '#dfeaff',
    ]);
  }
  if (k > 0.75) {
    g.globalAlpha = (k - 0.75) * 4;
    px(g, 0, 0, W, H, '#ffffff');
    g.globalAlpha = 1;
  }
}
