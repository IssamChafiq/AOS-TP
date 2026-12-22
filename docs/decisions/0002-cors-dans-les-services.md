# 0002 - CORS gere dans les services

## Contexte
Le front (http://localhost:5173) appelle l'API a travers la gateway nginx.
Il faut des en-tetes CORS sur les reponses et sur les requetes OPTIONS.

## Decision
Chaque service Express gere le CORS avec le middleware `cors`, en lisant la
variable `CORS_ORIGINS`. La gateway nginx ne fait que router, elle n'ajoute
aucun en-tete CORS.

## Consequences
- Les services le font deja et peuvent etre testes seuls, sans la gateway.
- On evite les en-tetes dupliques (nginx + service), que les navigateurs refusent.
- Chaque nouveau service doit penser a activer le CORS.
- Les erreurs renvoyees directement par nginx (404, 429) n'ont pas d'en-tete CORS.
