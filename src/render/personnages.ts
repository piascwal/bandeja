/**
 * Les personnages jouables et leur répartition sur les quatre sièges. Sièges 0 et 1 : votre équipe (0 : vous),
 * 2 et 3 : les adversaires. Pour en ajouter un : sa planche dans `public/anims/<id>/`, puis une ligne ici.
 */
export interface Personnage {
  /** son dossier dans `public/anims/` */
  id: string;
  nom: string;
  /** sa taille (1 : un adulte) */
  taille: number;
}

export const PERSONNAGES: readonly Personnage[] = [
  { id: 'mat', nom: 'MAT', taille: 1 },
  { id: 'roro', nom: 'RORO', taille: 1 },
  { id: 'mar-1', nom: 'MAR-1', taille: 0.8 },
  { id: 'lolo', nom: 'LOLO', taille: 1 },
  { id: 'bubu', nom: 'BUBU', taille: 1 },
];

export const personnage = (id: string): Personnage => PERSONNAGES.find((p) => p.id === id) ?? PERSONNAGES[0]!;

/** L'identifiant du personnage de chaque siège. */
export type Equipes = readonly string[];

/** Au premier lancement, et en réseau (chaque écran doit montrer les mêmes). */
export const EQUIPES_DEFAUT: Equipes = PERSONNAGES.slice(0, 4).map((p) => p.id);

/** Relit des équipes sauvegardées : quatre personnages connus et différents, sinon celles d'origine. */
export function lisEquipes(v: unknown): Equipes {
  const ok =
    Array.isArray(v) &&
    v.length === 4 &&
    new Set(v).size === 4 &&
    v.every((id) => PERSONNAGES.some((p) => p.id === id));
  return ok ? (v as string[]) : EQUIPES_DEFAUT;
}

/** Met ce personnage sur ce siège ; s'il jouait déjà ailleurs, les deux échangent leur place. */
export function place(equipes: Equipes, siege: number, id: string): Equipes {
  const avant = equipes[siege]!;
  return equipes.map((p, i) => (i === siege ? id : p === id ? avant : p));
}

/** Quatre personnages tirés au sort. */
export function tireEquipes(rng: () => number): Equipes {
  const reste = PERSONNAGES.map((p) => p.id);
  return Array.from({ length: 4 }, () => reste.splice(Math.floor(rng() * reste.length), 1)[0]!);
}
