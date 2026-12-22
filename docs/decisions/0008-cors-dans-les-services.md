# 0008 - CORS géré dans les services

## Contexte
Le front (http://localhost:5173) appelle l'API à travers la gateway nginx. Il
faut des en-têtes CORS sur les réponses et sur les requêtes OPTIONS.

## Décision
Chaque service Express gère le CORS avec le middleware `cors`, en lisant la
variable `CORS_ORIGINS`. La gateway nginx ne fait que router, elle n'ajoute
aucun en-tête CORS.

## Alternatives écartées
- Gérer le CORS dans nginx : un seul endroit à configurer, mais les services ne
  pourraient plus être testés seuls, et on risquerait des en-têtes en double
  si les services le font aussi.

## Conséquences
- Les services le font déjà et peuvent être testés sans la gateway.
- On évite les en-têtes dupliqués (nginx et service), que les navigateurs
  refusent.
- Chaque nouveau service doit penser à activer le CORS.
- Les erreurs renvoyées directement par nginx (404, 429) n'ont pas d'en-tête
  CORS.
