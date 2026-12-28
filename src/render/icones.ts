import type { Bouton } from '@core/types';
import { px } from './primitives';

/**
 * Les icônes des boutons, dessinées au pixel : `#` trait clair, `o` balle, `.` vide.
 * Une image par geste, lisible sans son nom.
 */
const DESSINS: Record<Bouton | 'coupe', readonly string[]> = {
  // une raquette de padel qui frappe
  plat: [
    '...####......',
    '..#.#.##.....',
    '.##.#.#.#..oo',
    '.#.#.#.##..oo',
    '.##.#.#.#....',
    '.#.#.#.##.#..',
    '..#.#.##...#.',
    '...####......',
    '....##.......',
    '....##.......',
    '....##.......',
  ],
  // la balle passe par-dessus
  lobe: [
    '....###....',
    '..##...##..',
    '.#.......#.',
    '.#.......oo',
    '#........oo',
    '#..........',
    '#....#.....',
    '.....#.....',
  ],
  // la balle meurt derrière le filet
  amorti: [
    '..##.......',
    '.#..#......',
    '#....#.#...',
    '.....#.#...',
    '.....#.#.oo',
    '.....#..#oo',
    '.....#.....',
    '###########',
  ],
  // deux flèches qui s'échangent
  change: [
    '.......#...',
    '.......##..',
    '.########..',
    '.......##..',
    '...#...#...',
    '..##.......',
    '..########.',
    '..##.......',
    '...#.......',
  ],
  smash: [
    '......#......',
    '......#......',
    '.....###.....',
    '.....###.....',
    '#############',
    '..#########..',
    '...#######...',
    '...#######...',
    '..####.####..',
    '..##.....##..',
    '.#.........#.',
  ],
  // une balle qui tourne sur elle-même
  coupe: [
    '...####....',
    '..#....#...',
    '.#..oo..#..',
    '.#..oo..#.#',
    '.#......###',
    '..#......#.',
    '...###.....',
  ],
};

/** Dessine une icône centrée sur (cx, cy), avec son ombre d'un pixel. */
export function icone(
  g: CanvasRenderingContext2D,
  nom: Bouton | 'coupe',
  cx: number,
  cy: number,
  trait: string,
  ombre: string,
  /** taille d'un pixel du dessin */
  e = 1,
): void {
  const d = DESSINS[nom];
  const x0 = Math.round(cx - (d[0]!.length * e) / 2);
  const y0 = Math.round(cy - (d.length * e) / 2);
  for (const passe of [1, 0]) {
    d.forEach((ligne, j) => {
      for (let i = 0; i < ligne.length; i++) {
        const c = ligne[i];
        if (c === '.') continue;
        px(g, x0 + i * e, y0 + j * e + passe, e, e, passe ? ombre : c === 'o' ? '#e4ff3a' : trait);
      }
    });
  }
}
