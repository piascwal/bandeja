import type { Joueur, Partie } from '@core/types';
import { allureJoueur } from './animation';
import { choisitImage } from './animation-planche';
import type { Planche } from './planches';
import { TRAINEES } from './palette';
import { px } from './primitives';
import type { VueJoueurs } from './regard';
import { ECH_SPR, HAUT_JOUEUR, POSES, type SpritesEquipe } from './sprites';
import type { Vue } from './vue';

export function dessineJoueur(v: Vue, jeu: Partie, s: Joueur, sprites: SpritesEquipe, vj: VueJoueurs): void {
  const { g } = v;
  // le saut d'un joueur qui s'envole vers la balle (super coup) le lève au-dessus de son ombre
  const [sx, sy] = v.K.proj(s.x, s.y, s.saut);
  const f = vj.regard(s) > 0 ? 1 : -1;
  const a = allureJoueur(jeu, s, vj);
  const P = POSES[a.pose];
  const e = ECH_SPR * P.ech;
  const ancre = f > 0 ? P.tete : P.w - P.tete;
  const img = sprites[a.pose][f > 0 ? 0 : 1];
  const milieu = a.couche ? HAUT_JOUEUR / 2 : 0;
  g.save();
  g.translate(sx + a.dx * f, sy - a.haut - (a.couche ? 6 : 0));
  g.rotate(a.angle * f);
  // le demi-tour se voit : le dessin se referme puis s'ouvre de l'autre côté
  g.scale(a.ex * vj.ouverture(s), a.ey);
  g.drawImage(img, -ancre * e, milieu - (P.pied.y + 1) * e, P.w * e, P.h * e);
  g.restore();
  if (s.swing > 0 && s.plonge <= 0) arcRaquette(v, jeu, s, sx, sy, f);
}

/** Taille d'un personnage à planche, par rapport au joueur d'origine (il se tient fléchi : à peine plus grand). */
const TAILLE_PLANCHE = 1.14;

/** Un joueur qui a sa planche animée : chaque geste a ses propres dessins, on ne le déforme pas. */
export function dessineAnime(v: Vue, jeu: Partie, s: Joueur, p: Planche, vj: VueJoueurs): void {
  const { g } = v;
  const [sx, sy] = v.K.proj(s.x, s.y, s.saut);
  const f = vj.regard(s) > 0 ? 1 : -1;
  const { anim, i, haut } = choisitImage(p, jeu, s, vj);
  const im = p.anims[anim]!.images[i]!;
  const e = (HAUT_JOUEUR * TAILLE_PLANCHE) / p.hauteur;
  g.save();
  g.translate(sx, sy - haut);
  g.scale(f * vj.ouverture(s) * e, e);
  // la planche est plus fine que l'écran : réduite sans lissage, elle perdrait des pixels de contour
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(p.image, im.x, im.y, im.w, im.h, -im.ax, -im.ay, im.w, im.h);
  g.restore();
  // au sol, ses dessins montrent déjà la raquette qui passe ; d'en haut, le sillage donne sa force au coup
  if (s.swing > 0 && s.plonge <= 0 && s.poseCoup !== 'attente') arcRaquette(v, jeu, s, sx, sy, f);
}

/** Le sillage de la raquette : un croissant qui balaie devant le joueur, du dos vers l'avant. */
function arcRaquette(v: Vue, jeu: Partie, s: Joueur, sx: number, sy: number, f: number): void {
  const k = 1 - s.swing;
  if (k > 0.75) return;
  const { g } = v;
  const aerien = s.poseCoup !== 'attente';
  const tete = Math.min(1, k / 0.35);
  const queue = Math.max(0, (k - 0.15) / 0.6);
  // d'en haut : de derrière la tête jusque devant ; au sol : un balayage à hauteur de hanche
  const [a0, a1, cy, rx, ry] = aerien ? [-2.6, 0.5, 24, 17, 17] : [-2.9, 0.35, 17, 18, 8];
  const n = 26;
  const c = (jeu.balle.coup && TRAINEES[jeu.balle.coup]) || '#dff4ff';
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    if (p > tete || p < queue) continue;
    const frais = (p - queue) / Math.max(0.05, tete - queue);
    const a = a0 + (a1 - a0) * p;
    const epais = Math.max(1, Math.round(4 * frais * Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * p))));
    g.globalAlpha = (0.25 + 0.65 * frais) * (1 - k * 0.6);
    const x = sx + f * Math.cos(a) * rx;
    const y = sy - cy + Math.sin(a) * ry;
    px(g, x - epais / 2, y - epais / 2, epais, epais, frais > 0.6 ? '#ffffff' : c);
  }
  g.globalAlpha = 1;
}
