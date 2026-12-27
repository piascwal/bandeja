import { ascension } from './finale-ascension';
import { erreur } from './finale-erreur';
import { traitsRadiaux } from './finale-feu';
import { CRATERE_LUNE, lune } from './finale-lune';
import { orbite } from './finale-orbite';
import { clamp01, freine, h } from './finale-outils';
import { pise } from './finale-pise';
import { sphinx } from './finale-sphinx';
import { ASCENSION_FIN_S, CHOC_S, minutage, VOYAGE_FIN_S, type FinaleSuper } from './finale-super';
import { titanic } from './finale-titanic';
import { surToile } from './finale-toile';
import { volcan } from './finale-volcan';
import { voyage } from './finale-voyage';
import { C, COULEURS_SUPER } from './palette';
import { px } from './primitives';
import { boutonPasser, LARGEUR_PASSER, type ZoneBouton } from './ui';
import type { Vue } from './vue';

const OUVERTURE_S = 0.2;
/** L'iris se referme d'abord sur la vedette de la scène, s'y arrête un instant, puis se ferme tout à fait. */
const RAYON_ARRET = 0.17;
/** Où il se referme (fractions de l'écran), pour chaque super coup. */
const VEDETTES: readonly (readonly [number, number])[] = [
  [0.5, 0.5],
  [CRATERE_LUNE.x, CRATERE_LUNE.y - 0.04],
  [0.5, 0.2],
  [0.4, 0.45],
  [0.66, 0.45],
  [0.5, 0.52],
  [0.68, 0.45],
  [0.5, 0.5],
];

/** Le choc au sol, encore sur la piste : des braises montent, les bords rougeoient, tout converge vers l'impact. */
function choc(v: Vue, f: FinaleSuper): void {
  const { g, W, H } = v;
  if (f.t >= CHOC_S + OUVERTURE_S) return;
  const couleur = COULEURS_SUPER[f.variante] ?? C.or;
  const k = 1 - freine(f.t / CHOC_S) * 0.5;
  for (let i = 0; i < 9; i++) {
    g.globalAlpha = 0.34 * k * (1 - i / 9);
    px(g, i * 3, i * 3, W - i * 6, 3, couleur);
    px(g, i * 3, H - 3 - i * 3, W - i * 6, 3, couleur);
    px(g, i * 3, i * 3 + 3, 3, H - i * 6 - 6, couleur);
    px(g, W - 3 - i * 3, i * 3 + 3, 3, H - i * 6 - 6, couleur);
  }
  traitsRadiaux(g, W, H, f.x, f.y, f.t, k, '#ffffff');
  for (let i = 0; i < 70; i++) {
    const vie = (f.t * (0.8 + h(i + 1)) + h(i * 3)) % 1;
    g.globalAlpha = 1 - vie;
    const taille = i % 6 === 0 ? 3 : i % 2 ? 2 : 1;
    const x = f.x + (h(i * 3 + 2) - 0.5) * W * (0.25 + vie * 0.9);
    px(
      g,
      x,
      f.y - vie * (60 + 150 * h(i + 9)),
      taille,
      taille,
      i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? C.or : couleur,
    );
  }
  g.globalAlpha = 1;
}

/** La scène à montrer à cet instant. */
export function plan(f: FinaleSuper): (v: Vue, f: FinaleSuper) => void {
  if (f.variante === 2) return volcan;
  if (f.variante >= 4 && f.variante <= 6)
    return f.t >= VOYAGE_FIN_S ? [pise, sphinx, titanic][f.variante - 4]! : voyage;
  if (f.t >= ASCENSION_FIN_S) return f.variante === 3 ? orbite : lune;
  return ascension;
}

/** L'iris de la scène : il s'ouvre depuis l'impact, et se referme sur la vedette. */
export function iris(f: FinaleSuper, W: number, H: number): { x: number; y: number; r: number } {
  const plein = Math.hypot(W, H);
  const m = minutage(f.variante);
  if (f.t <= m.fondu) return { x: f.x, y: f.y, r: plein * clamp01((f.t - CHOC_S) / OUVERTURE_S) ** 1.6 };
  const [x, y] = VEDETTES[f.variante] ?? VEDETTES[0]!;
  const k = clamp01((f.t - m.fondu) / (m.fin - m.fondu));
  const arret = H * RAYON_ARRET;
  const r =
    k < 0.45
      ? arret + (plein - arret) * (1 - freine(k / 0.45))
      : k < 0.75
        ? arret
        : arret * (1 - (k - 0.75) / 0.25);
  return { x: W * x, y: H * y, r };
}

/**
 * La fin d'un super coup : le choc sur la piste, la montée ou le voyage, puis la scène de la variante. Seul le
 * bouton PASSER la coupe (en réseau, il faut que tous les joueurs l'aient touché).
 */
export function dessineFinale(
  v: Vue,
  f: FinaleSuper,
  zones: ZoneBouton[],
  onPasse: () => void,
  attend = false,
): void {
  if (!f.actif) return;
  const { g, W, H } = v;
  choc(v, f);
  // l'erreur 404 reste sur l'image du jeu : la balle vient fissurer la vitre de la caméra
  if (f.t >= CHOC_S)
    if (f.variante === 7) erreur(v, f);
    else surToile(v, f, { ...iris(f, W, H), c: COULEURS_SUPER[f.variante] ?? C.or }, plan(f));
  // les barres noires du cinéma, qui se retirent avec l'iris
  const b = Math.round(9 * clamp01(f.t / 0.3) * clamp01((minutage(f.variante).fin - f.t) / 0.3));
  px(g, 0, 0, W, b, '#000000');
  px(g, 0, H - b, W, b, '#000000');
  boutonPasser(g, zones, W - LARGEUR_PASSER - 6, H - 28, onPasse, attend);
}
