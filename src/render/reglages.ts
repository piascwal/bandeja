import { C } from './palette';
import { texte } from './police';
import { bouton, panneau, voile, type ZoneBouton } from './ui';
import type { Vue } from './vue';

export interface EtatReglages {
  son: boolean;
  aide: boolean;
  bandeCommandes: boolean;
  secoussesReduites: boolean;
  /** le pseudo montré aux autres joueurs en réseau */
  nom: string;
  onNom: () => void;
  onSon: () => void;
  onAide: () => void;
  onBande: () => void;
  onSecousses: () => void;
  onCommandes: () => void;
  onRetour: () => void;
}

/** Hauteur d'une ligne (px) : assez pour le doigt. */
const PAS = 21;

/**
 * Réglages avancés, comme dans Face-Off : un réglage par ligne, le nom à
 * gauche et sa valeur (qu'on touche pour la changer) à droite ; les commandes
 * ont leur propre écran.
 */
export function dessineReglages(v: Vue, zones: ZoneBouton[], e: EtatReglages): void {
  const { g, W, H } = v;
  voile(g, W, H, 0.88);
  const cx = Math.round(W / 2);
  texte(g, 'REGLAGES', cx, 5, C.blanc, 1, 'c');
  const lignes: [string, string, () => void][] = [
    ['PSEUDO', e.nom, e.onNom],
    ['SON', e.son ? 'OUI' : 'NON', e.onSon],
    ['AIDE AU DEPLACEMENT', e.aide ? 'OUI' : 'NON', e.onAide],
    ['COMMANDES HORS TERRAIN', e.bandeCommandes ? 'OUI' : 'NON', e.onBande],
    ['SECOUSSES ECRAN', e.secoussesReduites ? 'REDUITES' : 'NORMALES', e.onSecousses],
  ];
  const pw = 250;
  const ph = lignes.length * PAS + 8;
  const py = Math.max(16, Math.round((H - ph - 44) / 2));
  panneau(g, cx - pw / 2, py, pw, ph);
  lignes.forEach(([k, val, act], i) => {
    const y = py + 5 + i * PAS;
    texte(g, k, cx - pw / 2 + 10, y + 6, C.blanc, 1, 'g');
    bouton(g, zones, `< ${val} >`, cx + pw / 2 - 106, y, 96, 18, act, { couleur: '#232a58' });
  });
  bouton(g, zones, '< RETOUR', cx - 124, py + ph + 8, 120, 22, e.onRetour, { couleur: '#232a58', e: 1 });
  bouton(g, zones, 'COMMANDES', cx + 4, py + ph + 8, 120, 22, e.onCommandes, { couleur: '#2d3a8c', e: 1 });
}
