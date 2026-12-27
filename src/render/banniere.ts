import type { Banniere } from './effets';
import { C } from './palette';
import { texte } from './police';
import type { Vue } from './vue';

/** Au-delà de cette longueur, le titre s'écrit un cran plus petit. */
const LONG_TITRE = 13;
const INCLINAISON = 0.5;

/** Une bande en biais, pixel par pixel. */
function bande(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c;
  for (let k = 0; k < h; k++) g.fillRect(Math.round(x + (h - k) * INCLINAISON), y + k, Math.round(w), 1);
}

/**
 * L'annonce (point, jeu, faute...) : une bande en biais traverse la tribune, au-dessus de la piste pour ne jamais
 * cacher le jeu ; les lettres tombent une à une, puis tout file de l'autre côté.
 */
export function dessineBanniere(v: Vue, b: Banniere): void {
  const { g, W, K } = v;
  const age = b.max - b.vie;
  const e = b.txt.length > LONG_TITRE ? 2 : 3;
  const h = 7 * e + (b.sous ? 17 : 8);
  const cx = Math.round(W / 2);
  // sous le tableau et sa jauge, au-dessus du bandeau lumineux ; sur un écran bas, elle mord un peu sur la piste
  const y = Math.round(Math.max(33, (33 + K.yF - 12) / 2 - h / 2));
  const entree = 1 - (1 - Math.min(1, age * 5)) ** 3;
  const sortie = Math.max(0, 1 - b.vie * 5) ** 2;
  const w = 6 * e * b.txt.length + 70;
  const l = Math.max(w, b.sous ? b.sous.length * 6 + 60 : 0);
  const glisse = (1 - entree) * -W + sortie * W;
  bande(g, cx - l / 2 - 14 + glisse * 1.25, y - 3, l + 20, h + 6, b.c);
  bande(g, cx - l / 2 - 6 + glisse * 1.1, y - 1, l + 2, h + 2, C.contour);
  bande(g, cx - l / 2 - 5 + glisse, y, l, h, '#131a3c');
  const pas = 6 * e;
  const x0 = cx - (b.txt.length * pas - e) / 2 + glisse;
  for (let i = 0; i < b.txt.length; i++) {
    // chaque lettre tombe, s'écrase, rebondit
    const t = (age - 0.12 - i * 0.025) * 5;
    if (t <= 0) continue;
    const dy = t < 1 ? -14 * (1 - t) * (1 - t) : t < 1.6 ? -3 * Math.sin(((t - 1) / 0.6) * Math.PI) : 0;
    texte(g, b.txt[i]!, x0 + i * pas, y + 4 + Math.round(dy), t < 1.2 ? C.blanc : b.c, e, 'g');
  }
  if (b.sous && age > 0.25) texte(g, b.sous, cx + glisse, y + 7 * e + 7, C.blanc, 1, 'c');
}
