import { motif } from './finale-outils';

/** Les figurants de l'espace : astronautes, module lunaire, satellite. */
const COMBI = {
  o: '#1c2036',
  w: '#ffffff',
  g: '#c4cce0',
  d: '#8a94b4',
  v: '#e8a030',
  y: '#ffe08a',
  r: '#e0404a',
  b: '#3a6ae0',
};

const ASTRO = [
  '   ooooo   ',
  '  owwwwgo  ',
  ' owvvvvvgo ',
  ' owvyyvvgo ',
  ' owvvvvvgo ',
  '  owwwwgo  ',
  ' oowwwggoo ',
  'owowrwbgogo',
  'owowwwggogo',
  'owooggggogo',
  ' o owwggo o',
  '   owoogo  ',
  '   owoogo  ',
  '  oddoodd  ',
];

const ASTRO_BRAS = [
  'o  ooooo  o',
  'owowwwwgogo',
  'owwvvvvvggo',
  ' owvyyvvgo ',
  ' owvvvvvgo ',
  '  owwwwgo  ',
  '  owwwggo  ',
  '  owrwbgo  ',
  '  owwwggo  ',
  '  oggggo   ',
  '  owwggo   ',
  ' owoo ogo  ',
  ' owo  ogo  ',
  'odd    odd ',
];

/** Un astronaute, centré en (x, y), qui peut tournoyer (`angle`) ; `affole` : les bras en l'air. */
export function astronaute(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  o: { angle?: number; affole?: boolean; e?: number } = {},
): void {
  const im = motif(o.affole ? 'astro-bras' : 'astro', o.affole ? ASTRO_BRAS : ASTRO, COMBI);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (o.angle) g.rotate(o.angle);
  const e = o.e ?? 1;
  g.drawImage(
    im,
    Math.round((-im.width / 2) * e),
    Math.round((-im.height / 2) * e),
    im.width * e,
    im.height * e,
  );
  g.restore();
}

const MODULE = [
  '          o          ',
  '          o  ooo     ',
  '      ooooooowwgo    ',
  '     owwwwwwoggo     ',
  '    owwgggggoddo     ',
  '    owgoooogwddo     ',
  '    owgovyogwddo     ',
  '    owgoooogwddo     ',
  '     owwwwwwddo      ',
  '   ooooooooooooooo   ',
  '   ovyvyvvvvvvvvvo   ',
  '   ovvyvvovvovvvvo   ',
  '  oovvvvvovvovvvvoo  ',
  '  o ooooooooooooo o  ',
  ' o   o   odo   o   o ',
  ' o  o   odddo   o  o ',
  'o  o    ooooo    o  o',
  'oooo             oooo',
];
export const moduleLunaire = (): HTMLCanvasElement =>
  motif('module', MODULE, { ...COMBI, v: '#c8862a', y: '#ffd890' });

const SATELLITE = [
  '                      o                      ',
  '                    ooooo                    ',
  '                   owwwgdo                   ',
  '                    ooooo                    ',
  ' ooooooooooooooo     odo     ooooooooooooooo ',
  ' obbcbbcbbcbbcbo   ooooooo   obbcbbcbbcbbcbo ',
  ' obbcbbcbbcbbcbo  owwwwwggo  obbcbbcbbcbbcbo ',
  ' occcccccccccccoooowrwwwggooooccccccccccccco ',
  ' obbcbbcbbcbbcbodddwwwvvggdddobbcbbcbbcbbcbo ',
  ' obbcbbcbbcbbcboooowwwvvggooooobbcbbcbbcbbco ',
  ' occcccccccccccoo owwwwwgdo oocccccccccccco ',
  ' obbcbbcbbcbbcbo  ogggggddo  obbcbbcbbcbbcbo ',
  ' ooooooooooooooo   ooooooo   ooooooooooooooo ',
  '                    odddo                    ',
  '                     ooo                     ',
];
export const satellite = (): HTMLCanvasElement =>
  motif('satellite', SATELLITE, { ...COMBI, b: '#2446c0', c: '#7fa4ff' });

const PANNEAU = SATELLITE.slice(4, 13).map((l) => l.slice(1, 16));
/** Un panneau solaire arraché. */
export const panneau = (): HTMLCanvasElement =>
  motif('panneau', PANNEAU, { ...COMBI, b: '#2446c0', c: '#7fa4ff' });
