import { describe, expect, it } from 'vitest';
import { PAS } from '@core/constants';
import { pas } from '@core/partie';
import { coteCoup } from '../src/render/animation';
import { choisitImage } from '../src/render/animation-planche';
import { enFente, passage, seFend } from '../src/render/fente';
import { ANIMATIONS, FENTES, lisFiche } from '../src/render/planches';
import { EQUIPES_DEFAUT, lisEquipes, PERSONNAGES, place, tireEquipes } from '../src/render/personnages';
import { pageCases } from '../src/render/equipes-vue';
import { VueJoueurs } from '../src/render/regard';
import { frappeurImmobile, partieTest } from './outils';

const FICHES = import.meta.glob('../public/anims/*/anims.json', { eager: true, import: 'default' });
const IMAGES = import.meta.glob('../public/anims/*/planche.png');
/** Une copie de la fiche, que le test peut abîmer. */
const lis = (p: string): unknown => structuredClone(FICHES[`../public/anims/${p}/anims.json`]);

describe('les planches animées', () => {
  it('chaque personnage déclaré a une planche et une fiche valides', () => {
    for (const { id: p } of PERSONNAGES) {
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

  const dessines = PERSONNAGES.map((p) => p.id);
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
          if (!fiche.anims[c.anim]!.images[c.i]) throw new Error(`${c.anim} ${c.i}`);
          vus.add(c.anim);
        }
      }
      expect(ANIMATIONS.filter((a) => vus.has(a)).length).toBeGreaterThanOrEqual(10);
      // les fentes de sa planche servent en match, et celui qui n'en a pas joue le coup normal
      expect(FENTES.some((a) => vus.has(a))).toBe(FENTES.some((a) => fiche.anims[a]));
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

describe('la fente', () => {
  const balleVers = (ecart: number) => {
    const jeu = partieTest({ mode: 'match', sieges: [0], aide: true }, 5);
    const s = jeu.joueurs[0]!;
    jeu.phase = 'jeu';
    Object.assign(s, { x: 5, y: 5, vx: 0, vy: 0, saut: 0 });
    Object.assign(jeu.balle, { x: 6, y: 5 + ecart, vx: -8, vy: 0, camp: 0, service: false });
    return { jeu, s };
  };

  it('mesure à quelle distance du corps la balle va passer', () => {
    const { jeu, s } = balleVers(0.8);
    expect(passage(jeu, s)).toBeCloseTo(0.8);
    jeu.balle.x = 12; // encore loin : trop tôt pour juger
    expect(passage(jeu, s)).toBe(0);
  });

  it('se fend si la balle passe loin, pas si elle vient sur lui', () => {
    const loin = balleVers(0.8);
    const pres = balleVers(0.2);
    expect(seFend(loin.jeu, loin.s, false)).toBe(true);
    expect(seFend(pres.jeu, pres.s, false)).toBe(false);
  });

  it('une planche sans fente joue le coup normal', () => {
    expect(enFente(lisFiche(lis('mat'))!, 'revers', true)).toBe('revers-fente');
    expect(enFente(lisFiche(lis('mar-1'))!, 'revers', true)).toBe('revers');
    expect(enFente(lisFiche(lis('mat'))!, 'lobe', true)).toBe('lobe');
  });
});

describe('le choix des équipes', () => {
  it('prendre un personnage déjà placé échange les deux places', () => {
    expect(place(['mat', 'roro', 'mar-1', 'lolo'], 0, 'lolo')).toEqual(['lolo', 'roro', 'mar-1', 'mat']);
    expect(place(['mat', 'roro', 'mar-1', 'lolo'], 1, 'roro')).toEqual(['mat', 'roro', 'mar-1', 'lolo']);
  });

  it('le hasard donne quatre personnages différents', () => {
    let g = 1;
    const rng = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 50; i++) expect(new Set(tireEquipes(rng)).size).toBe(4);
  });

  it('des équipes abîmées reviennent à celles d’origine', () => {
    for (const v of [undefined, ['mat'], ['mat', 'mat', 'roro', 'lolo'], ['mat', 'roro', 'mar-1', 'x']])
      expect(lisEquipes(v)).toEqual(EQUIPES_DEFAUT);
    expect(lisEquipes(['lolo', 'mat', 'roro', 'mar-1'])).toEqual(['lolo', 'mat', 'roro', 'mar-1']);
  });

  it('la rangée tourne les pages quand il y a plus de personnages que de cases', () => {
    expect(pageCases(4, 200, 0)).toEqual({ de: 0, a: 4, fleches: false });
    const p = pageCases(14, 300, 99);
    expect(p.fleches).toBe(true);
    expect(p.a).toBe(14);
    expect(pageCases(14, 300, 0).de).toBe(0);
  });
});
