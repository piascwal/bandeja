import type { Joueur, Partie } from '@core/types';
import { rayons } from './finale-feu';
import { clamp01, freine, h } from './finale-outils';
import { C } from './palette';
import { anneau, disque, px } from './primitives';
import type { Vue } from './vue';

/** Au bout de ce temps (s) d'approche, la nuit est tombée sur la piste et la caméra est arrivée. */
const MONTEE_S = 0.3;
const ZOOM_CHARGE = 0.16;

/** Où en est la charge (0 → 1). */
const charge = (jeu: Partie): number => (jeu.approche ? freine(jeu.approche.t / MONTEE_S) : 0);

/** Le zoom de la caméra vers la balle figée, pendant que le joueur la rejoint. */
export const zoomCharge = (jeu: Partie): number => 1 + ZOOM_CHARGE * charge(jeu);

/**
 * La charge d'un super coup : tout est figé, la piste s'éteint sauf autour du joueur, qui fonce vers la balle en
 * laissant ses fantômes derrière lui, et l'énergie converge vers elle. `joueur` et `balle` les redessinent
 * par-dessus la nuit.
 */
export function dessineCharge(v: Vue, jeu: Partie, joueur: (s: Joueur) => void, balle: () => void): void {
  const a = jeu.approche;
  const s = a && jeu.joueurs[a.id];
  if (!a || !s) return;
  const { g, W, H, K } = v;
  const k = charge(jeu);
  const [bx, by] = K.proj(jeu.balle.x, jeu.balle.y, jeu.balle.z);
  const [sx, sy] = K.proj(s.x, s.y, 0);
  g.globalAlpha = 0.66 * k;
  px(g, -40, -40, W + 80, H + 80, '#070a26');
  rayons(g, bx, by, 190, a.t * 2, C.or, 0.28 * k, 11);
  // le rond de lumière au sol, sous le joueur
  g.globalAlpha = 0.3 * k;
  for (let dy = -7; dy <= 7; dy++) {
    const l = Math.round(24 * Math.sqrt(1 - (dy / 7.5) ** 2));
    px(g, sx - l, sy + dy, l * 2, 1, '#ffe9a8');
  }
  // les traits d'énergie convergent vers la balle
  for (let i = 0; i < 44; i++) {
    const vie = (a.t * (2 + h(i)) + h(i + 11)) % 1;
    const angle = h(i + 30) * Math.PI * 2;
    const r = 8 + (1 - vie) ** 1.6 * (60 + 90 * h(i + 50));
    g.globalAlpha = vie * k;
    for (let q = 0; q < 6; q++)
      px(
        g,
        bx + Math.cos(angle) * (r + q * 2),
        by + Math.sin(angle) * (r + q * 2),
        1,
        1,
        q < 3 ? '#ffffff' : C.or,
      );
  }
  // ses fantômes, sur le chemin qu'il vient de parcourir
  for (const [recul, alpha] of [
    [0.075, 0.18],
    [0.05, 0.3],
    [0.025, 0.45],
  ] as const) {
    if (Math.hypot(s.vx, s.vy) < 0.5) break;
    g.globalAlpha = alpha;
    joueur({ ...s, x: s.x - s.vx * recul, y: s.y - s.vy * recul, saut: s.saut * 0.8, swing: 0 });
  }
  g.globalAlpha = 1;
  joueur(s);
  const pouls = 0.5 + 0.5 * Math.sin(a.t * 40);
  g.globalAlpha = 0.45 * k;
  disque(g, bx, by, 6 + Math.round(3 * pouls), C.or);
  g.globalAlpha = 1;
  balle();
  // deux anneaux se resserrent sur la balle, jusqu'à la frappe
  for (let i = 0; i < 2; i++) {
    const c = clamp01(1 - ((a.t * 2.6 + i / 2) % 1));
    anneau(g, bx, by, 5 + c * 34, i ? C.or : '#ffffff', k * (1 - c), 1);
  }
}
