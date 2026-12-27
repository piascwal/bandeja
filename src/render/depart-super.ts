import { anneauChoc, rayons } from './finale-feu';
import { clamp01, freine, h, lisse, melange, tremble } from './finale-outils';
import { C, COULEURS_SUPER, EQUIPES } from './palette';
import type { Planche } from './planches';
import { texte } from './police';
import { px } from './primitives';
import { POSES, type SpritesEquipe } from './sprites';
import type { Vue } from './vue';

/** Durée (s) de l'apparition du frappeur, de la frappe à la bande refermée. */
export const DEPART_S = 1.15;
const OUVERTURE_S = 0.12;
const FERMETURE_S = 0.18;
/** L'instant où sa raquette touche la balle, dans la bande. */
const IMPACT_S = 0.26;
/** Hauteur de la bande, et ce que penche chacun de ses bords (px par px de hauteur). */
const HAUT_BANDE = 70;
const PENTE = 0.45;
/** Hauteur (px) du personnage debout, en grand : la bande le coupe à la taille. */
const HAUT_GRAND = 108;

/** Qui vient de frapper un super coup, et depuis combien de temps. */
export interface DepartSuper {
  variante: number;
  nom: string;
  /** son siège, et son équipe */
  id: number;
  eq: 0 | 1;
  /** 1 : il est à gauche de l'écran et frappe vers la droite, -1 : l'inverse */
  sens: 1 | -1;
  t: number;
}

/** La hauteur de la bande à cet instant (0 → 1) : elle claque, tient, puis se referme. */
export const ouvertureBande = (t: number): number =>
  t < OUVERTURE_S ? freine(t / OUVERTURE_S) : 1 - lisse((t - (DEPART_S - FERMETURE_S)) / FERMETURE_S);

/** L'image du smash : l'armé jusqu'au contact, puis le geste qui se termine, sans jamais boucler. */
export function imageDepart(t: number, impact: number, n: number): number {
  const i = t < IMPACT_S ? impact - 1 : impact + Math.floor((t - IMPACT_S) / 0.34);
  return Math.max(0, Math.min(n - 1, Math.min(i, impact + 1)));
}

/** Un dessin plus haut que le personnage debout (saut, bras levé) descend d'autant : le visage reste dans la bande. */
const descente = (haut: number): number => Math.max(0, haut - HAUT_GRAND) * 0.9;

/** Le frappeur en grand, au contact de la balle. (x, bas) : le milieu de ses pieds, sous la bande. */
function frappeur(
  g: CanvasRenderingContext2D,
  d: DepartSuper,
  x: number,
  bas: number,
  planche: Planche | null,
  sprites: SpritesEquipe,
): void {
  g.save();
  g.translate(Math.round(x), Math.round(bas));
  g.scale(d.sens, 1);
  if (planche) {
    const { images, impact } = planche.anims.smash;
    const im = images[imageDepart(d.t, impact, images.length)]!;
    const e = HAUT_GRAND / planche.hauteur;
    g.translate(0, descente(im.ay * e));
    g.scale(e, e);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(planche.image, im.x, im.y, im.w, im.h, -im.ax, -im.ay, im.w, im.h);
  } else {
    const pose = d.t < IMPACT_S ? 'smash1' : 'smash2';
    const P = POSES[pose];
    const e = HAUT_GRAND / POSES.attente.h;
    g.translate(0, descente(P.pied.y * e));
    g.scale(e, e);
    g.drawImage(sprites[pose][0], -P.tete, -P.pied.y);
  }
  g.restore();
}

/**
 * Le départ d'un super coup : une bande en biais claque en travers de l'écran, le frappeur y apparaît en grand au
 * moment où il touche la balle, et le nom du coup tombe lettre à lettre.
 */
export function dessineDepart(v: Vue, d: DepartSuper, planche: Planche | null, sprites: SpritesEquipe): void {
  const { g, W } = v;
  const couleur = COULEURS_SUPER[d.variante] ?? C.or;
  const demi = Math.round((HAUT_BANDE / 2) * ouvertureBande(d.t));
  if (demi < 1) return;
  // sous le tableau des scores, au-dessus de la jauge de parade et du bouton STOP
  const milieu = 37 + HAUT_BANDE / 2;
  const biais = (dy: number) => Math.round(-dy * PENTE * d.sens);
  const lignes = (marge: number, c: string) => {
    for (let dy = -demi - marge; dy < demi + marge; dy++) {
      const bord = Math.abs(dy) >= demi - 1;
      px(g, 0, milieu + dy, W, 1, bord ? c : C.contour);
    }
  };
  lignes(3, couleur);
  g.save();
  g.beginPath();
  g.rect(0, milieu - demi + 1, W, demi * 2 - 2);
  g.clip();
  const [dx, dy] = tremble(d.t, d.t > IMPACT_S ? 5 * (1 - clamp01((d.t - IMPACT_S) / 0.25)) : 0);
  g.translate(dx, dy);
  fond(g, W, milieu, d, couleur, biais);
  // il entre en trombe, puis dérive à peine
  const cote = W * 0.24;
  const x0 = d.sens > 0 ? cote : W - cote;
  const x = x0 - d.sens * ((1 - freine(d.t / 0.2)) * W * 0.4 - d.t * 9);
  const contact = d.t - IMPACT_S;
  const bx = x + d.sens * 26;
  const by = milieu - 20;
  if (contact > 0) rayons(g, bx, by, 150, d.t, '#ffffff', 0.5 * (1 - clamp01(contact / 0.5)), 14);
  frappeur(g, d, x, milieu + 74, planche, sprites);
  if (contact > 0) {
    anneauChoc(g, bx, by, 6 + contact * 420, 1, contact / 0.4, '#ffffff', 7);
    anneauChoc(g, bx, by, 4 + contact * 260, 1, contact / 0.5, couleur, 6);
    if (contact < 0.05) px(g, -9, milieu - demi, W + 18, demi * 2, '#ffffff');
  }
  nom(g, W, milieu, d, couleur);
  g.restore();
}

/** Le fond de la bande : la couleur du coup, en facettes penchées, et des traits de vitesse qui filent. */
function fond(
  g: CanvasRenderingContext2D,
  W: number,
  milieu: number,
  d: DepartSuper,
  couleur: string,
  biais: (dy: number) => number,
): void {
  const moitie = HAUT_BANDE / 2;
  const sombre = melange(couleur, '#0b0e2c', 0.72);
  const moyen = melange(couleur, '#141a4a', 0.5);
  px(g, -9, milieu - moitie - 6, W + 18, HAUT_BANDE + 12, sombre);
  g.fillStyle = moyen;
  const debut = d.sens > 0 ? -60 : W * 0.52;
  for (let y = -moitie; y < moitie; y++) g.fillRect(debut + biais(y), milieu + y, W * 0.48 + 60, 1);
  for (let i = 0; i < 46; i++) {
    const vite = 500 + 900 * h(i + 7);
    const long = 24 + 90 * h(i + 21);
    const place = (h(i) * (W + long) + d.t * vite) % (W + long);
    const y = milieu - moitie + Math.floor(h(i + 40) * HAUT_BANDE);
    g.globalAlpha = 0.25 + 0.5 * h(i + 60);
    px(g, d.sens > 0 ? place - long : W - place, y, long, i % 7 === 0 ? 2 : 1, i % 3 ? couleur : '#ffffff');
  }
  g.globalAlpha = 1;
}

/** Le nom du coup : chaque lettre arrive énorme et s'écrase à sa place, avec une ombre à la couleur de l'équipe. */
function nom(g: CanvasRenderingContext2D, W: number, milieu: number, d: DepartSuper, couleur: string): void {
  const place = W * 0.56;
  const e = Math.min(5, Math.max(3, Math.floor(place / (d.nom.length * 6))));
  const large = d.nom.length * 6 * e;
  const x0 = Math.round(
    (d.sens > 0 ? W * 0.41 + (place - large) / 2 : W * 0.03 + (place - large) / 2) + d.sens * d.t * 7,
  );
  const y = milieu - Math.round(3.5 * e) + 4;
  for (let i = 0; i < d.nom.length; i++) {
    const k = (d.t - 0.1 - i * 0.03) / 0.12;
    if (k <= 0) continue;
    const gros = e + Math.round(4 * (1 - clamp01(k)));
    const x = x0 + i * 6 * e - Math.round(((gros - e) * 5) / 2);
    const yy = y - Math.round(((gros - e) * 7) / 2);
    const lettre = d.nom[i]!;
    texte(g, lettre, x + 2, yy + 3, EQUIPES[d.eq].maillot, gros, 'g');
    texte(g, lettre, x, yy, k < 1.8 ? '#ffffff' : couleur, gros, 'g');
  }
  if (d.t > 0.2) texte(g, 'SUPER COUP', x0 + large / 2, y - 14, C.blanc, 1, 'c');
}
