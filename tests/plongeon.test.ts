import { describe, expect, it } from 'vitest';
import { PAS, PORTEE } from '@core/constants';
import { pas } from '@core/partie';
import { DUREE_PLONGEON, peutPlonger, PORTEE_PLONGEON } from '@core/plongeon';
import { beauPoint } from '@core/regles';
import { RALENTI_COUPS } from '@core/constants';
import type { Balle, Commande } from '@core/types';
import { partieTest } from './outils';

const VIDE: Commande = { dx: 0, dy: 0, appuis: [] };

/** Un humain en (4.6, 4) ; la balle, déjà rebondie, retombe à `ecart` mètres de lui. */
function balleQuiMeurt(ecart: number, balle: Partial<Balle> = {}) {
  const jeu = partieTest({ mode: 'match', sieges: [0] }, 3);
  const s = jeu.joueurs[0]!;
  Object.assign(s, { x: 4.6, y: 4, vx: 0, vy: 0, cd: 0 });
  Object.assign(jeu.joueurs[1]!, { x: 8, y: 9 });
  jeu.phase = 'jeu';
  jeu.evenements.length = 0;
  Object.assign(jeu.balle, {
    x: 4.6 - ecart,
    y: 4,
    z: 0.4,
    vx: 0,
    vy: 0,
    vz: -0.5,
    camp: 0,
    eqF: 1,
    sol: 1,
    rebonds: 1,
    service: false,
    coup: 'plat',
    ...balle,
  });
  return { jeu, s };
}

describe('le plongeon', () => {
  it('seulement au dernier moment, hors de portée de raquette mais pas trop loin', () => {
    const peut = (ecart: number, balle?: Partial<Balle>) => {
      const { jeu, s } = balleQuiMeurt(ecart, balle);
      return peutPlonger(jeu, s);
    };
    expect(peut(2)).toBe(true);
    expect(peut(PORTEE - 0.1)).toBe(false); // à portée : un coup normal
    expect(peut(PORTEE_PLONGEON + 0.1)).toBe(false); // trop loin
    expect(peut(2, { z: 1.8, vz: 0 })).toBe(false); // il a encore le temps de courir
    expect(peut(2, { sol: 0 })).toBe(false); // elle n'a pas encore rebondi
    expect(peut(1.5, { vx: 6 })).toBe(false); // elle vient toute seule à portée
  });

  it('un appui sauve la balle : elle repart chez l’adversaire, et le joueur reste au sol un instant', () => {
    const { jeu, s } = balleQuiMeurt(2);
    const types: string[] = [];
    let frappe = false;
    pas(jeu, PAS, () => ({ ...VIDE, appuis: ['plat'] }));
    expect(s.plonge).toBeGreaterThan(0);
    for (let i = 0; i < 0.3 / PAS; i++) {
      pas(jeu, PAS, () => VIDE);
      for (const e of jeu.evenements.splice(0)) {
        types.push(e.type);
        if (e.type === 'frappe' && e.humain) {
          frappe = true;
          expect(e.q).toBeLessThanOrEqual(3); // un sauvetage, pas un beau coup
        }
      }
    }
    expect(types).toContain('plongeon');
    expect(frappe).toBe(true);
    expect(jeu.balle.camp).toBe(1);
    // au sol, le joystick ne le dirige plus
    s.vx = 0;
    s.vy = 0;
    const x = s.x;
    pas(jeu, PAS, () => ({ dx: 1, dy: 0, appuis: [] }));
    expect(s.x).toBeCloseTo(x, 3);
    for (let i = 0; i < (DUREE_PLONGEON * 1.5) / PAS; i++) pas(jeu, PAS, () => VIDE);
    expect(s.plonge).toBe(0);
  });

  it('sans appui, il ne plonge pas', () => {
    const { jeu, s } = balleQuiMeurt(2);
    pas(jeu, PAS, () => VIDE);
    expect(s.plonge).toBe(0);
  });
});

describe('les points rejoués au ralenti', () => {
  it('un long échange, un por ou la balle de match ; pas un point ordinaire', () => {
    const jeu = partieTest({ mode: 'match', jeux: 1, sieges: [0] }, 3);
    jeu.tPhase = 6;
    jeu.echange = 8;
    expect(beauPoint(jeu, 0, 'POINT')).toBe(false);
    expect(beauPoint(jeu, 0, 'POR TRES !')).toBe(true);
    jeu.pts = [3, 1];
    expect(beauPoint(jeu, 0, 'POINT')).toBe(false);
    jeu.jeux = [jeu.jeuxCible - 1, 0];
    expect(beauPoint(jeu, 0, 'POINT')).toBe(true);
    expect(beauPoint(jeu, 1, 'POINT')).toBe(false);
    jeu.echange = RALENTI_COUPS;
    expect(beauPoint(jeu, 1, 'POINT')).toBe(true);
    jeu.tPhase = 1;
    expect(beauPoint(jeu, 1, 'POINT')).toBe(false);
  });
});
