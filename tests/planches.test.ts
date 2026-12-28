import { describe, expect, it } from 'vitest';
import { PAS } from '@core/constants';
import { pas } from '@core/partie';
import { coteCoup } from '../src/render/animation';
import { choisitImage } from '../src/render/animation-planche';
import { ANIMATIONS, lisFiche, PERSONNAGES } from '../src/render/planches';
import { VueJoueurs } from '../src/render/regard';
import { frappeurImmobile, partieTest } from './outils';

const FICHES = import.meta.glob('../public/anims/*/anims.json', { eager: true, import: 'default' });
const IMAGES = import.meta.glob('../public/anims/*/planche.png');
/** Une copie de la fiche, que le test peut abîmer. */
const lis = (p: string): unknown => structuredClone(FICHES[`../public/anims/${p}/anims.json`]);

describe('les planches animées', () => {
  it('chaque personnage déclaré a une planche et une fiche valides', () => {
    for (const p of PERSONNAGES) {
      if (!p) continue;
      expect(IMAGES).toHaveProperty([`../public/anims/${p}/planche.png`]);
      expect(lisFiche(lis(p)), p).not.toBeNull();
    }
  });

  it('une fiche incomplète ou abîmée est refusée : le repli prend le relais', () => {
    expect(lisFiche(null)).toBeNull();
    expect(lisFiche({ hauteur: 200, anims: {} })).toBeNull();
    const f = lis('mat') as { anims: Record<string, { images: { w: number }[] }> };
    f.anims.smash!.images[0]!.w = -1;
    expect(lisFiche(f)).toBeNull();
  });

  const dessines = PERSONNAGES.filter((p) => p !== null);
  it.each(dessines)(
    '%s : pendant un match entier, l’image choisie existe toujours et les gestes varient',
    (p) => {
      const fiche = lisFiche(lis(p))!;
      const jeu = partieTest({ mode: 'match', sieges: [0], aide: true }, 5);
      const vue = new VueJoueurs();
      const vus = new Set<string>();
      for (let i = 0; i < 100 / PAS; i++) {
        pas(jeu, PAS, () => frappeurImmobile(i));
        jeu.evenements.length = 0;
        if (i % 2) continue;
        vue.majTous(jeu);
        for (const s of jeu.joueurs) {
          const c = choisitImage(fiche, jeu, s, vue);
          if (!fiche.anims[c.anim].images[c.i]) throw new Error(`${c.anim} ${c.i}`);
          vus.add(c.anim);
        }
      }
      expect(ANIMATIONS.filter((a) => vus.has(a)).length).toBeGreaterThanOrEqual(10);
    },
  );
});

describe('coup droit ou revers', () => {
  it.each([0, 2])(
    'siège %i : la balle côté caméra se joue en coup droit, de l’autre côté en revers',
    (id) => {
      const jeu = partieTest({ mode: 'match', sieges: [0], aide: true }, 5);
      const s = jeu.joueurs[id]!;
      s.y = 5;
      jeu.balle.y = 6;
      expect(coteCoup(jeu, s)).toBe('droit');
      jeu.balle.y = 4;
      expect(coteCoup(jeu, s)).toBe('revers');
    },
  );
});
