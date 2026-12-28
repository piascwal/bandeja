import { describe, expect, it } from 'vitest';
import {
  BANDEAU_S,
  dureeScene,
  FINALE_FIN_S,
  FinaleSuper,
  minutage,
  RYTHME_FINALE,
} from '../src/render/finale-super';
import { Effets } from '../src/render/effets';
import { DUREE_POINT_SUPER, FINALE_SUPER_S, RALENTI_CLIP, RALENTI_RYTHME } from '@core/constants';

describe('fin spectaculaire du super coup', () => {
  it('le bandeau du point attend la fin de la scène', () => {
    const fx = new Effets();
    fx.finale.declenche(1, 100, 80);
    fx.differe('METEORE !', null, '#fff');
    for (let t = 0; fx.finale.t < BANDEAU_S - 0.2; t += 0.05) fx.maj(0.05);
    expect(fx.banniere).toBeNull();
    for (let t = 0; t < 0.6 / RYTHME_FINALE; t += 0.05) fx.maj(0.05);
    expect(fx.banniere).not.toBeNull();
  });

  it('un appui passe la scène : le bandeau tombe aussitôt', () => {
    const fx = new Effets();
    fx.finale.declenche(2, 10, 10);
    fx.differe('VOLCAN !', null, '#fff');
    fx.maj(0.1);
    expect(fx.banniere).toBeNull();
    fx.finale.arrete();
    fx.maj(0.1);
    expect(fx.banniere).not.toBeNull();
  });

  it('le zoom retombe, et le point dure assez pour la scène puis le ralenti', () => {
    const fx = new Effets();
    fx.finale.declenche(3, 0, 0);
    fx.maj(0.1);
    expect(fx.finale.zoom).toBeGreaterThan(1.3);
    for (let t = 0; t < dureeScene(3) + 0.3; t += 0.05) fx.maj(0.05);
    expect(fx.finale.actif).toBe(false);
    expect(fx.finale.zoom).toBe(1);
    expect(DUREE_POINT_SUPER).toBeGreaterThan(FINALE_SUPER_S + RALENTI_CLIP / RALENTI_RYTHME);
    // la scène (temps réel) tient dans l'attente du ralenti (temps de simulation, à 0,8 du réel)
    expect(FINALE_SUPER_S / 0.8).toBeGreaterThanOrEqual(dureeScene(3));
    // elle dure plus longtemps qu'avant (3,8 s)
    expect(FINALE_FIN_S / RYTHME_FINALE).toBeGreaterThan(5);
  });
});

describe('le temps de chaque scène', () => {
  it('le Titanic et l’erreur 404 durent plus longtemps, mais tiennent avant le ralenti', () => {
    for (const v of [6, 7]) {
      const m = minutage(v);
      expect(m.fin).toBeGreaterThan(FINALE_FIN_S);
      expect(m.bandeau).toBeLessThan(m.fin);
      expect(m.fondu).toBeLessThanOrEqual(m.fin);
      // la scène (temps réel) tient dans le délai maximal avant le ralenti (temps de simulation, à 0,8 du réel)
      expect(FINALE_SUPER_S / 0.8).toBeGreaterThanOrEqual(dureeScene(v));
      const fx = new Effets();
      fx.finale.declenche(v, 0, 0);
      for (let t = 0; t < dureeScene(v) - 0.2; t += 0.05) fx.maj(0.05);
      expect(fx.finale.actif).toBe(true);
      for (let t = 0; t < 0.5; t += 0.05) fx.maj(0.05);
      expect(fx.finale.actif).toBe(false);
    }
  });

  it('les autres scènes gardent le minutage de base', () => {
    for (const v of [1, 2, 3, 4, 5]) expect(minutage(v).fin).toBe(FINALE_FIN_S);
  });
});

describe('cap de la montée', () => {
  it('garde le cap donné, borné entre -1 et 1', () => {
    const f = new FinaleSuper();
    f.declenche(1, 10, 10, 0.4);
    expect(f.cap).toBe(0.4);
    f.declenche(1, 10, 10, -7);
    expect(f.cap).toBe(-1);
    f.declenche(1, 10, 10);
    expect(f.cap).toBe(0);
  });
});

describe('le rythme des scènes', () => {
  it.each([1, 2, 3, 4, 5, 6, 7])('variante %i : la durée annoncée est celle qui se joue vraiment', (v) => {
    const f = new FinaleSuper();
    f.declenche(v, 0, 0);
    let t = 0;
    for (; f.actif && t < 30; t += 1 / 240) f.maj(1 / 240);
    expect(Math.abs(t - dureeScene(v))).toBeLessThan(0.1);
  });

  it('le Titanic prend son temps, les autres scènes restent courtes', () => {
    expect(dureeScene(6)).toBeGreaterThan(12);
    for (const v of [1, 2, 3, 4, 5, 7]) expect(dureeScene(v)).toBeLessThan(9);
  });
});
