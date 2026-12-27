import { describe, expect, it } from 'vitest';
import { lanceApproche } from '@core/approche';
import { zoomCharge } from '../src/render/charge-super';
import { DEPART_S, imageDepart, ouvertureBande, type DepartSuper } from '../src/render/depart-super';
import { Effets } from '../src/render/effets';
import { instantsAPreparer } from '../src/render/finale-prechauffe';
import { FinaleSuper, minutage } from '../src/render/finale-super';
import { iris } from '../src/render/finale-vue';
import { partieTest } from './outils';

const depart = (): DepartSuper => ({ variante: 1, nom: 'METEORE !', id: 0, eq: 0, sens: 1, t: 0 });

describe('le départ d’un super coup', () => {
  it('la bande s’ouvre, tient, puis se referme, et le frappeur disparaît avec elle', () => {
    expect(ouvertureBande(0)).toBe(0);
    expect(ouvertureBande(DEPART_S / 2)).toBe(1);
    expect(ouvertureBande(DEPART_S)).toBeCloseTo(0);
    const fx = new Effets();
    fx.depart = depart();
    fx.maj(0.5);
    expect(fx.depart).not.toBeNull();
    fx.maj(DEPART_S);
    expect(fx.depart).toBeNull();
  });

  it('elle laisse la place dès que la scène finale s’ouvre', () => {
    const fx = new Effets();
    fx.depart = depart();
    fx.finale.declenche(1, 10, 10);
    fx.maj(0.02);
    expect(fx.depart).toBeNull();
  });

  it('le geste va de l’armé au contact, et reste dans la planche', () => {
    expect(imageDepart(0, 3, 6)).toBe(2);
    expect(imageDepart(0.3, 3, 6)).toBe(3);
    expect(imageDepart(DEPART_S, 3, 6)).toBe(4);
    expect(imageDepart(0, 0, 1)).toBe(0);
    expect(imageDepart(DEPART_S, 0, 1)).toBe(0);
  });

  it('la caméra ne s’approche que pendant la charge', () => {
    const jeu = partieTest();
    expect(zoomCharge(jeu)).toBe(1);
    lanceApproche(jeu, jeu.joueurs[0]!);
    jeu.approche!.t = 0.5;
    expect(zoomCharge(jeu)).toBeGreaterThan(1.1);
  });
});

describe('les scènes de super coup', () => {
  it('l’iris s’ouvre depuis l’impact, couvre l’écran, puis se ferme tout à fait', () => {
    for (let v = 1; v <= 6; v++) {
      const f = new FinaleSuper();
      f.declenche(v, 100, 120);
      f.t = 0.56;
      expect(iris(f, 476, 215)).toMatchObject({ x: 100, y: 120 });
      f.t = minutage(v).fondu;
      expect(iris(f, 476, 215).r).toBeGreaterThanOrEqual(Math.hypot(476, 215));
      f.t = minutage(v).fin;
      expect(iris(f, 476, 215).r).toBeCloseTo(0);
    }
  });

  it('on prépare chaque scène qui a un décor, sans dépasser sa fin', () => {
    const l = instantsAPreparer();
    expect(new Set(l.map((i) => i.variante))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    for (const { variante, t } of l) expect(t).toBeLessThan(minutage(variante).fin);
  });
});
