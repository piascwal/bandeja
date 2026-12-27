import { FinaleSuper, minutage } from './finale-super';
import { surToile } from './finale-toile';
import { plan } from './finale-vue';
import type { Vue } from './vue';

/** Les scènes tirent leurs décors d'un calcul fait une seule fois : on parcourt chacune à ce pas (s de scène). */
const PAS_SCENE = 0.12;
/** Une image sur tant : la préparation ne se remarque pas dans les menus. */
const UNE_SUR = 4;
/** L'erreur 404 (7) se dessine sur l'image du jeu : elle n'a pas de décor à préparer. */
const A_PREPARER = [1, 2, 3, 4, 5, 6];

/** Les instants à dessiner pour préparer toutes les scènes, dans l'ordre. */
export function instantsAPreparer(): { variante: number; t: number }[] {
  return A_PREPARER.flatMap((variante) => {
    const debut = 0.6;
    const n = Math.floor((minutage(variante).fin - debut) / PAS_SCENE);
    return Array.from({ length: n }, (_, i) => ({ variante, t: debut + i * PAS_SCENE }));
  });
}

const reste = { taille: '', file: [] as { variante: number; t: number }[], image: 0 };

/**
 * Prépare les décors des scènes de super coup hors écran, un instant à la fois, pendant que rien ne se joue (menus,
 * entre deux points) : la scène part ensuite sans à-coup. À rappeler à chaque image ; ne fait plus rien une fois fini.
 */
export function prechauffe(v: Vue): void {
  const taille = `${v.W}x${v.H}`;
  if (reste.taille !== taille) Object.assign(reste, { taille, file: instantsAPreparer() });
  if (!reste.file.length || reste.image++ % UNE_SUR) return;
  const { variante, t } = reste.file.shift()!;
  const f = new FinaleSuper();
  f.declenche(variante, v.W / 2, v.H * 0.6, 0.5);
  f.t = t;
  surToile(v, f, { x: 0, y: 0, r: Infinity, c: '' }, plan(f), false);
}

/** Combien d'instants restent à préparer. */
export const resteAPreparer = (): number => reste.file.length;
