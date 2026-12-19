# Ombre Dorée — site statique (GitHub Pages)

Landing page d'un restaurant fictif : `index.html`, `style.css`, `script.js`, sans build. GitHub Pages publie la branche `main` à la racine.

## Avant chaque push (obligatoire)

1. **Code review** de la modification (`/code-review`), et corriger ce qui en ressort.
2. **Test visuel sur PC et mobile** : `npm run verif` (première fois : `npm install && npx playwright install chromium`).
   - Le script doit afficher `OK` pour chaque appareil : aucun élément qui dépasse l'écran, aucun texte coupé dans un bouton, aucune erreur JS.
   - Regarder les captures produites, PC et mobile, section par section.
3. Pousser seulement quand les deux étapes passent.
