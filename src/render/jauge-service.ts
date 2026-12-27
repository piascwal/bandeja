import { JAUGE_PARFAITE, ZONE_ACE } from '@core/constants';
import { jaugeVal } from '@core/service';
import type { Partie } from '@core/types';
import { dessineCurseur } from './curseur';
import type { Vue } from './vue';

/** Segments de la jauge de service : rouge (filet / long), jaune, vert (parfait). */
const SEGMENTS: [number, number, string][] = [
  [0, 0.25, '#c8344a'],
  [0.25, JAUGE_PARFAITE.min, '#d9a52b'],
  [JAUGE_PARFAITE.min, JAUGE_PARFAITE.max, '#35c47a'],
  [JAUGE_PARFAITE.max, 0.93, '#d9a52b'],
  [0.93, 1, '#c8344a'],
];

export function dessineJauge(v: Vue, jeu: Partie): void {
  const hum = jeu.humain;
  if (!hum || jeu.phase !== 'service' || jeu.serveur !== hum || !jeu.pret || !jeu.jauge) return;
  const jt = jeu.jauge.t;
  const w = 150;
  dessineCurseur(v.g, {
    x: Math.round(v.W / 2 - w / 2),
    y: v.H - 30,
    w,
    h: 11,
    valeur: jaugeVal(jt),
    ancienne: (dt) => jaugeVal(jt - dt),
    segments: SEGMENTS.map(([a, b, c]) => ({ a, b, c })),
    zone: [JAUGE_PARFAITE.min, JAUGE_PARFAITE.max],
    or: [ZONE_ACE.min, ZONE_ACE.max],
    temps: jeu.temps,
    titre: 'SERVICE',
  });
}
