import { melange } from './finale-outils';
import { C, EQUIPES } from './palette';
import { PERSONNAGES, personnage, type Equipes } from './personnages';
import type { ImageAnim, Planche } from './planches';
import { texte } from './police';
import { canvas, px } from './primitives';
import { ellipse } from './repere';
import { bouton, type ZoneBouton } from './ui';
import type { Vue } from './vue';

/** Ce que montre l'écran de choix des équipes. */
export interface VueEquipes {
  equipes: Equipes;
  /** le siège qu'on est en train de remplir */
  siege: number;
  /** première case visible de la rangée des personnages */
  debut: number;
  /** depuis quand (s) chaque siège a son personnage */
  depuis: readonly number[];
  planche: (id: string) => Planche | null;
  onSiege: (s: number) => void;
  onPersonnage: (id: string) => void;
  onPage: (debut: number) => void;
  onHasard: () => void;
  onJoue: () => void;
  onRetour: () => void;
}

const ROUGE = { couleur: '#d12f4c', clair: '#ff7a90', fonce: '#8c1b3a' };
const NUIT = { couleur: '#232a58', clair: '#4a58a8', fonce: '#141939' };
/** Où se tient chaque siège (fraction de la largeur) : comme sur la piste, votre équipe est à droite. */
const PLACES = [0.645, 0.87, 0.355, 0.13];
const ROLES = ['VOUS', 'EQUIPIER', 'CPU', 'CPU'];
const CASE = 36;
const PAS_CASE = CASE + 3;
const BAS = 6;
const LARGEUR_JOUER = 92;
/** Combien de temps (s) un nouveau venu fête son arrivée. */
const FETE_S = 0.9;

/** Les cases visibles de la rangée : de `de` à `a` (exclu), avec des flèches si tout ne tient pas. */
export function pageCases(
  n: number,
  large: number,
  debut: number,
): { de: number; a: number; fleches: boolean } {
  const tout = Math.floor((large + 3) / PAS_CASE);
  if (n <= tout) return { de: 0, a: n, fleches: false };
  const parPage = Math.max(1, Math.floor((large - 40 + 3) / PAS_CASE));
  const de = Math.max(0, Math.min(debut, n - parPage));
  return { de, a: de + parPage, fleches: true };
}

/** Les deux camps face à face, séparés par une diagonale, avec des bandes qui défilent. */
function fond(v: Vue, t: number): void {
  const { g, W, H } = v;
  const teintes = ([1, 0] as const).map((eq) => [
    melange(EQUIPES[eq].maillot, '#0b0e2c', 0.72),
    melange(EQUIPES[eq].maillot, '#0b0e2c', 0.62),
  ]);
  for (let y = 0; y < H; y++) {
    const milieu = Math.round(W / 2 + (H / 2 - y) * 0.28);
    px(g, 0, y, milieu, 1, teintes[0]![0]!);
    px(g, milieu, y, W - milieu, 1, teintes[1]![0]!);
    // des bandes penchées avancent vers le centre ; leurs bords sont tramés
    for (let k = -1; k * 64 < W; k++) {
      const file = (t * 14) % 64;
      const g0 = k * 64 + file + (H - y) * 0.28;
      const d0 = W - (k * 64 + file) - 26 + (H - y) * 0.28;
      const frange = y % 2 ? 0 : 2;
      const xg = Math.max(0, g0 + frange);
      const lg = Math.min(milieu, g0 + 26 - frange) - xg;
      if (lg > 0) px(g, xg, y, lg, 1, teintes[0]![1]!);
      const xd = Math.max(milieu, d0 + frange);
      const ld = Math.min(W, d0 + 26 - frange) - xd;
      if (ld > 0) px(g, xd, y, ld, 1, teintes[1]![1]!);
    }
    px(g, milieu - 1, y, 3, 1, C.contour);
    px(g, milieu, y, 1, 1, C.blanc);
  }
  px(g, 0, H - CASE - BAS * 2, W, CASE + BAS * 2, C.nuit);
  px(g, 0, H - CASE - BAS * 2, W, 1, '#4a58a8');
}

/** Un personnage en pied, les pieds en (x, sol), tourné vers le centre. */
function enPied(
  g: CanvasRenderingContext2D,
  p: Planche,
  x: number,
  sol: number,
  haut: number,
  sens: 1 | -1,
  t: number,
  depuis: number,
): void {
  const fete = depuis < FETE_S;
  const a = p.anims[fete ? 'victoire' : 'attente'];
  const i = Math.floor((fete ? depuis : t) * a.fps) % a.images.length;
  const im = a.images[i]!;
  // il tombe sur sa place, s'écrase un peu, puis se redresse
  const chute = Math.max(0, 1 - depuis / 0.14);
  const tasse = depuis > 0.14 && depuis < 0.26 ? 0.92 : 1;
  const e = haut / p.hauteur;
  g.save();
  g.translate(Math.round(x), Math.round(sol - chute * 60));
  g.scale((sens * e) / tasse, e * tasse);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(p.image, im.x, im.y, im.w, im.h, -im.ax, -im.ay, im.w, im.h);
  g.restore();
}

function siege(v: Vue, zones: ZoneBouton[], e: VueEquipes, i: number, t: number): void {
  const { g, W, H } = v;
  const x = Math.round(W * PLACES[i]!);
  const sol = H - CASE - BAS * 2 - 22;
  const haut = Math.min(108, sol - 46);
  const eq = i < 2 ? 0 : 1;
  const actif = e.siege === i;
  const large = Math.round(W * 0.2);
  const y0 = sol - haut - 22;
  if (actif) {
    // le siège à remplir : une lumière tramée monte du sol, entre quatre coins dorés
    for (let y = y0; y < sol + 18; y += 2) {
      const pas = 4 + 2 * Math.floor(((sol + 18 - y) / (sol + 18 - y0)) * 7);
      const debut = ((y - y0) / 2) % 2 ? pas / 2 : 0;
      for (let k = debut; k < large; k += pas) px(g, x - large / 2 + k, y, 1, 1, C.or);
    }
    for (const sx of [-1, 1])
      for (const [cy, sy] of [
        [y0, 1],
        [sol + 18, -1],
      ] as const) {
        const cx = x + (sx * large) / 2;
        px(g, sx > 0 ? cx - 8 : cx, sy > 0 ? cy : cy - 2, 8, 2, C.or);
        px(g, sx > 0 ? cx - 2 : cx, sy > 0 ? cy : cy - 8, 2, 8, C.or);
      }
  }
  ellipse(g, x, sol, 26, 6, EQUIPES[eq].maillot);
  ellipse(g, x, sol, 22, 4.6, C.contour);
  const id = e.equipes[i]!;
  const p = e.planche(id);
  if (p) enPied(g, p, x, sol, haut, eq === 0 ? -1 : 1, t + i * 0.4, e.depuis[i]!);
  const role = ROLES[i]!;
  const lr = role.length * 6 + 7;
  px(g, x - lr / 2, y0 + 4, lr, 11, C.contour);
  px(g, x - lr / 2 + 1, y0 + 5, lr - 2, 9, i === 0 ? C.or : EQUIPES[eq].maillot);
  texte(g, role, x, y0 + 6, i === 0 ? C.contour : C.blanc, 1, 'c', null);
  const { nom } = personnage(id);
  texte(g, nom, x, sol + 3, C.blanc, nom.length * 12 < large ? 2 : 1, 'c');
  if (actif) {
    const saut = Math.round(Math.abs(Math.sin(t * 5)) * 3);
    for (let k = 0; k < 5; k++) px(g, x - 4 + k, y0 - 8 + k - saut, 9 - 2 * k, 1, C.or);
  }
  zones.push({ x: x - large / 2, y: y0 - 4, w: large, h: sol + 20 - y0, act: () => e.onSiege(i) });
}

const TETES = new WeakMap<Planche, HTMLCanvasElement>();
/** Son visage, découpé dans sa première image d'attente : on cherche le haut du crâne, et on cadre dessous. */
function tete(p: Planche): HTMLCanvasElement {
  const deja = TETES.get(p);
  if (deja) return deja;
  const im: ImageAnim = p.anims.attente.images[0]!;
  const [corps, gc] = canvas(im.w, im.h);
  gc.drawImage(p.image, im.x, im.y, im.w, im.h, 0, 0, im.w, im.h);
  const { data } = gc.getImageData(0, 0, im.w, im.h);
  let somme = 0;
  let n = 0;
  for (let y = 0; y < im.h * 0.12; y++)
    for (let x = 0; x < im.w; x++)
      if (data[(y * im.w + x) * 4 + 3]! > 128) {
        somme += x;
        n++;
      }
  const cote = Math.round(p.hauteur * 0.29);
  const [vignette, gv] = canvas(cote, cote);
  gv.drawImage(corps, Math.round((n ? somme / n : im.w / 2) - cote / 2), -2, cote, cote, 0, 0, cote, cote);
  TETES.set(p, vignette);
  return vignette;
}

function caseTete(v: Vue, zones: ZoneBouton[], e: VueEquipes, id: string, x: number, y: number): void {
  const { g } = v;
  const pris = e.equipes.indexOf(id);
  const ici = pris === e.siege;
  const bord = ici ? C.or : pris < 0 ? '#4a58a8' : EQUIPES[pris < 2 ? 0 : 1].maillot;
  px(g, x, y + 1, CASE, CASE - 2, bord);
  px(g, x + 1, y, CASE - 2, CASE, bord);
  const fondCase = pris < 0 ? '#1a2148' : melange(EQUIPES[pris < 2 ? 0 : 1].maillot, '#0b0e2c', 0.55);
  px(g, x + 2, y + 2, CASE - 4, CASE - 4, fondCase);
  const p = e.planche(id);
  if (p) {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(tete(p), x + 2, y + 2, CASE - 4, CASE - 4);
    g.imageSmoothingEnabled = false;
  }
  zones.push({ x: x - 1, y: y - 3, w: CASE + 2, h: CASE + 6, act: () => e.onPersonnage(id) });
}

/** Deux contre deux : on touche une place, puis un visage. */
export function dessineEquipes(v: Vue, zones: ZoneBouton[], e: VueEquipes, t: number): void {
  const { g, W, H } = v;
  fond(v, t);
  for (const i of [3, 1, 2, 0]) siege(v, zones, e, i, t);
  const cy = Math.round((H - CASE) * 0.42);
  texte(g, 'VS', Math.round(W / 2) + 2, cy + 2, C.contour, 4, 'c');
  texte(g, 'VS', Math.round(W / 2), cy, C.or, 4, 'c');

  const y = H - CASE - BAS;
  const xJouer = W - LARGEUR_JOUER - 8;
  const xHasard = xJouer - 58;
  const place = xHasard - 16;
  const { de, a, fleches } = pageCases(PERSONNAGES.length, place, e.debut);
  let x = 8;
  if (fleches) {
    if (de > 0) bouton(g, zones, '<', x, y, 17, CASE, () => e.onPage(de - (a - de)), NUIT);
    x += 20;
  }
  for (const p of PERSONNAGES.slice(de, a)) {
    caseTete(v, zones, e, p.id, x, y);
    x += PAS_CASE;
  }
  if (fleches && a < PERSONNAGES.length) bouton(g, zones, '>', x, y, 17, CASE, () => e.onPage(a), NUIT);
  bouton(g, zones, 'JOUER', xJouer, y, LARGEUR_JOUER, CASE, e.onJoue, { ...ROUGE, e: 2 });
  bouton(g, zones, '< MENU', 6, 5, 52, 18, e.onRetour, NUIT);
  bouton(g, zones, 'HASARD', xHasard, y, 52, CASE, e.onHasard, NUIT);
}
