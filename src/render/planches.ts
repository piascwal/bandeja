/**
 * Les planches animées d'un personnage : une image qui rassemble tous ses dessins (`planche.png`) et sa fiche
 * (`anims.json`), un dossier par personnage dans `public/anims/`. Un personnage sans planche garde les poses fixes
 * de `sprites.ts`. Le nombre d'images par animation est libre : il se lit toujours dans la fiche.
 */
export const ANIMATIONS = [
  'attente',
  'course',
  'recul',
  'coup-droit',
  'revers',
  'lobe',
  'bandeja',
  'vibora',
  'smash',
  'service',
  'amorti',
  'vitre',
  'plongeon',
  'victoire',
  'deception',
] as const;
export type NomAnim = (typeof ANIMATIONS)[number];

/** Les coups en fente, quand la balle passe loin du corps : facultatifs, sans eux on joue le coup normal. */
export const FENTES = ['coup-droit-fente', 'revers-fente', 'bandeja-fente', 'smash-fente'] as const;
export type NomFente = (typeof FENTES)[number];

/** Une image : son rectangle dans la planche et son point d'appui (milieu des pieds, ligne du sol). */
export interface ImageAnim {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export interface Anim {
  images: ImageAnim[];
  fps: number;
  boucle: boolean;
  /** l'image où la raquette touche la balle (0 pour ce qui n'est pas un coup) */
  impact: number;
}

export interface FicheAnims {
  /** hauteur (px de la planche) du personnage debout */
  hauteur: number;
  anims: Record<NomAnim, Anim> & Partial<Record<NomFente, Anim>>;
}

export interface Planche extends FicheAnims {
  image: CanvasImageSource;
}

/** Le personnage de chaque siège (0 et 1 : votre équipe) ; null : le joueur dessiné d'origine, à la couleur de l'équipe. */
export const PERSONNAGES: readonly (string | null)[] = ['mat', 'roro', 'mar-1', 'lolo'];
/** La taille des personnages qui ne sont pas des adultes (1 : un adulte). */
const TAILLES: Record<string, number> = { 'mar-1': 0.8 };

const nombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function lisImage(o: unknown): ImageAnim | null {
  const i = o as ImageAnim;
  if (![i?.x, i?.y, i?.w, i?.h, i?.ax, i?.ay].every(nombre) || i.w <= 0 || i.h <= 0) return null;
  return { x: i.x, y: i.y, w: i.w, h: i.h, ax: i.ax, ay: i.ay };
}

/** Lit une animation ; null si elle manque ou si une valeur est abîmée. */
function lisAnim(a: Partial<Anim> | undefined): Anim | null {
  if (!a || !Array.isArray(a.images) || a.images.length === 0) return null;
  const images = a.images.map(lisImage);
  if (images.some((i) => i === null)) return null;
  return {
    images: images as ImageAnim[],
    fps: nombre(a.fps) && a.fps > 0 ? a.fps : 10,
    boucle: a.boucle === true,
    impact: nombre(a.impact) ? Math.min(images.length - 1, Math.max(0, Math.floor(a.impact))) : 0,
  };
}

/** Lit une fiche ; null s'il manque une animation ou si une valeur est abîmée (le repli prend alors le relais). */
export function lisFiche(o: unknown): FicheAnims | null {
  const f = o as { hauteur?: unknown; anims?: Record<string, Partial<Anim> | undefined> } | null;
  if (!f || !nombre(f.hauteur) || f.hauteur <= 0 || !f.anims) return null;
  const anims = {} as FicheAnims['anims'];
  for (const nom of ANIMATIONS) {
    const a = lisAnim(f.anims[nom]);
    if (!a) return null;
    anims[nom] = a;
  }
  for (const nom of FENTES) {
    const a = lisAnim(f.anims[nom]);
    if (a) anims[nom] = a;
  }
  return { hauteur: f.hauteur, anims };
}

async function chargePlanche(dossier: string, taille: number): Promise<Planche | null> {
  try {
    const rep = await fetch(`${dossier}anims.json`);
    if (!rep.ok) return null;
    const fiche = lisFiche(await rep.json());
    if (!fiche) return null;
    const image = new Image();
    image.src = `${dossier}planche.png`;
    await image.decode();
    return { ...fiche, hauteur: fiche.hauteur / taille, image };
  } catch {
    return null; // hors ligne ou fichier absent : les poses fixes suffisent
  }
}

/** Les planches de chaque siège, null pour ceux qui gardent les poses fixes. */
export async function chargePlanches(base: string): Promise<(Planche | null)[]> {
  return Promise.all(
    PERSONNAGES.map((p) => (p ? chargePlanche(`${base}anims/${p}/`, TAILLES[p] ?? 1) : null)),
  );
}
