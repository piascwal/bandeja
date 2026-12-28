# Bandeja — notes pour Claude

Lire le README (architecture, conventions) avant toute modification.

- Avant de proposer un changement : `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build`.
- `src/core/` reste pur (pas de DOM, pas de `Math.random` : `jeu.rng`) ; les effets passent par `jeu.evenements`.
- Aucun fichier TypeScript au-delà de 300 lignes de code (ESLint `max-lines`) : découper par responsabilité.
- `public/reference/` contient le POC gelé : ne jamais le modifier.
- Tout en français (code, commentaires, commits). Incrémenter `version` dans `package.json` à chaque évolution visible.

## Carte blanche

Ces règles protègent le code, pas le style. Pour l'image, l'animation, la mise en scène et le ressenti, le README décrit
l'état actuel du jeu, pas une limite : on peut repartir de zéro, changer un scénario, une durée ou une palette si c'est
plus beau, plus clair ou plus fort. Deux repères seulement : on reste en pixel art (matière tramée, contours nets, pas
d'aplats lisses ni de dégradés), et on comprend ce qui se passe sans texte.
