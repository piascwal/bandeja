import { changePossible } from '@core/humain';
import type { Bouton, Partie } from '@core/types';

/**
 * Disposition des commandes tactiles, en pixels logiques : partagée par la
 * lecture des appuis (input) et leur dessin (render).
 */

export const RAYON_JOY = 22;
/** Le joystick occupe la partie gauche de l'écran. */
export const PART_JOYSTICK = 0.45;

export interface Rond {
  x: number;
  y: number;
  r: number;
}

export type ToucheEcran = Bouton;

/** Ce qui change la disposition des boutons : CHANGE n'existe qu'à un seul humain, et le service n'a que deux boutons. */
export interface OptionsBoutons {
  change: boolean;
  service: boolean;
}

/** FRAPPE, le bouton qu'on touche sans cesse, est un peu plus grand que les autres. */
export const R_FRAPPE = 23;
const R_BOUTON = 18;
const R_SUPER = 20;
/** Distance entre le centre de FRAPPE et celui des boutons qui l'entourent. */
const ECART = 58;

/** La disposition qui convient à cette partie, pour cet écran. */
export const optionsBoutons = (jeu: Partie): OptionsBoutons => ({
  change: changePossible(jeu),
  service: jeu.phase === 'service' && !!jeu.humain && jeu.serveur === jeu.humain,
});

/**
 * Les boutons en éventail autour du pouce : FRAPPE dans le coin en bas à droite, CHANGE à sa gauche (seul humain
 * face au CPU), AMORTI en diagonale, LOBE au-dessus, et SUPER (le SMASH choisit seul entre smash, víbora et
 * bandeja) tout en haut. Sans CHANGE (deux humains), AMORTI descend prendre sa place. Au service il ne reste que
 * PLAT (dans le coin) et COUPE (au-dessus), CHANGE restant à gauche.
 */
export function zonesBoutons(W: number, H: number, o: OptionsBoutons): Partial<Record<ToucheEcran, Rond>> {
  const x = W - 31;
  const y = H - 31;
  const gauche: Rond = { x: x - ECART, y: y + 5, r: R_BOUTON };
  const diagonale: Rond = { x: x - 43, y: y - 43, r: R_BOUTON };
  const dessus: Rond = { x: x + 5, y: y - ECART, r: R_BOUTON };
  const z: Partial<Record<ToucheEcran, Rond>> = { plat: { x, y, r: R_FRAPPE } };
  if (o.change) z.change = gauche;
  if (o.service) {
    z.amorti = dessus;
    return z;
  }
  z.lobe = dessus;
  z.amorti = o.change ? diagonale : gauche;
  z.smash = { x: x + 3, y: y - ECART - R_BOUTON - R_SUPER - 9, r: R_SUPER };
  return z;
}

export const zonePause = (W: number) => ({ x: W - 26, y: 4, w: 19, h: 15 });

/** Le bouton le plus proche de l'appui : pas besoin de viser juste. */
export function boutonProche(
  W: number,
  H: number,
  x: number,
  y: number,
  o: OptionsBoutons,
): ToucheEcran | null {
  const z = zonesBoutons(W, H, o);
  let best: ToucheEcran | null = null;
  let dmin = Infinity;
  for (const k of Object.keys(z) as ToucheEcran[]) {
    const rond = z[k]!;
    const d = Math.hypot(x - rond.x, y - rond.y) - rond.r;
    if (d < dmin) {
      dmin = d;
      best = k;
    }
  }
  return best && dmin < 30 ? best : null;
}
