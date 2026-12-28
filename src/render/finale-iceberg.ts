import { bruit, encre, garde, h, peint, relief, trame } from './finale-outils';

/** La glace, du creux bleu nuit à l'arête en pleine lune. */
const GLACE = ['#0c2348', '#1b4272', '#33689c', '#5c95c2', '#93c0df', '#c6e2f2', '#f4fcff'].map(encre);

/** Le profil de l'iceberg (0 → 1 en largeur, donne une hauteur 0 → 1) : un pic, un épaulement, des ressauts. */
function profil(u: number): number {
  const pic = Math.max(0, 1 - Math.abs(u - 0.44) / 0.3) ** 0.8;
  const epaule = 0.62 * Math.max(0, 1 - Math.abs(u - 0.7) / 0.26) ** 0.6;
  const pied = 0.3 * Math.max(0, 1 - Math.abs(u - 0.5) / 0.5) ** 0.35;
  const cassures = (Math.floor(bruit(u * 17, 3) * 6) / 6 - 0.5) * 0.16 + (bruit(u * 60, 8) - 0.5) * 0.05;
  return Math.max(pic, epaule, pied) * (1 + cassures) * Math.min(1, u * 14, (1 - u) * 14);
}

/** La facette de glace sous un pixel : chaque éclat a son orientation, donc sa lumière ; `bord` : près d'une arête. */
function facette(x: number, y: number, maille: number): { lumiere: number; bord: number } {
  let d1 = 9;
  let d2 = 9;
  let lumiere = 0;
  const cx = Math.floor(x / maille);
  const cy = Math.floor(y / (maille * 1.5));
  for (let j = cy - 1; j <= cy + 1; j++)
    for (let i = cx - 1; i <= cx + 1; i++) {
      const n = i * 57 + j * 131;
      const d = Math.hypot(x / maille - i - h(n), y / (maille * 1.5) - j - h(n + 7));
      if (d < d1) {
        d2 = d1;
        d1 = d;
        lumiere = h(n + 19);
      } else if (d < d2) d2 = d;
    }
  return { lumiere, bord: d2 - d1 };
}

/** L'iceberg, taillé en facettes, éclairé par la lune (à gauche), creusé et bleui au ras de l'eau. */
export function iceberg(l: number, haut: number): HTMLCanvasElement {
  const L = Math.max(8, Math.round(l));
  const ht = Math.max(8, Math.round(haut));
  return garde(`iceberg:${L}:${ht}`, () => {
    const cime = Array.from({ length: L + 6 }, (_, x) => ht * (1 - profil(x / L)));
    const maille = Math.max(5, L / 15);
    return peint(L, ht, (x, y) => {
      const haute = cime[x]!;
      if (y < haute) return 0;
      const { lumiere, bord } = facette(x, y, maille);
      const fine = facette(x + 400, y * 0.8, maille * 0.42);
      const pente = (cime[x + 5]! - cime[Math.max(0, x - 5)]!) / 10; // ce flanc regarde-t-il la lune ?
      const eau = (ht - y) / ht;
      let v =
        0.5 +
        (lumiere - 0.5) * 0.5 +
        (fine.lumiere - 0.5) * 0.26 -
        pente * 0.16 +
        (relief(x / 9, y / 13) - 0.5) * 0.35;
      if (y - haute < 2) v += 0.35;
      if (bord < 0.09 && lumiere > 0.45) v += 0.2;
      if (eau < 0.07) v -= 0.4;
      return GLACE[Math.max(0, Math.min(6, Math.floor(v * 6.2 + trame(x, y) * 0.8)))]!;
    });
  });
}
