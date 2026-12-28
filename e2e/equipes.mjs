/**
 * Le choix des équipes : JOUER ouvre l'écran deux contre deux, toucher un visage le met à la place en cours (et
 * échange si besoin), le match part avec ces personnages et le choix est gardé.
 */
export default async function (env) {
  const { page: p } = await env.appareil('joueur', { pseudo: 'EQUIPE' });
  const touche = (cherche) =>
    p.evaluate((w) => {
      const app = window.bandeja;
      app.boutons.filter((b) => b.w === w.w)[w.rang].act();
    }, cherche);
  await p.evaluate(() => {
    window.bandeja.attenteDemarrage = false;
    window.bandeja.choixEquipes.ouvre();
  });
  env.verifie(
    await env.attendsQue(p, () => window.bandeja.boutons.length > 8),
    "l'écran des équipes s'affiche",
  );
  // la place en cours est la vôtre ; le quatrième visage est LOLO, jusque-là chez les adversaires
  await touche({ w: 38, rang: 3 });
  const equipes = await p.evaluate(() => window.bandeja.pref.equipes.join(' '));
  env.verifie(equipes === 'lolo roro mar-1 mat', `LOLO et MAT échangent leur place (${equipes})`);
  await env.capture(p, 'equipes');
  await touche({ w: 92, rang: 0 });
  env.verifie(await env.attendsQue(p, () => window.bandeja.ecranUI === 'jeu'), 'JOUER lance le match');
  env.verifie(
    await p.evaluate(() => JSON.parse(localStorage.getItem('padel-arcade-v1')).equipes[0] === 'lolo'),
    'le choix est gardé pour la prochaine fois',
  );
}
