# 0009 - Conseiller tactique optionnel

## Contexte
Le rapport d'une mission est un texte fixe. On voudrait un texte plus vivant, écrit par un LLM, sans rendre le jeu dépendant d'un service externe.

## Décision
- Le domaine définit un port `BattleNarrator`. Deux adaptateurs : `TemplateNarrator` (texte par défaut) et `LlmNarrator`.
- Le LLM est optionnel. On l'active avec `ADVISOR_URL` et `ADVISOR_API_KEY`. Sans eux, on utilise le texte par défaut.
- Un seul appel, avec un timeout de 3 secondes (`ADVISOR_TIMEOUT_MS`), sans nouvelle tentative : le joueur attend la réponse.
- Si l'appel échoue (erreur, réponse vide, délai dépassé), le cas d'usage garde le texte par défaut et logge un warning. La mission n'échoue jamais à cause du conseiller.
- Format "chat completions" compatible OpenAI : il marche avec plusieurs fournisseurs et avec Ollama en local.
- La clé API reste dans le service mission et n'est jamais loggée.
- Le rapport est seulement un texte d'ambiance. Le résultat du combat (voir ADR 0007) reste calculé par le domaine, le LLM ne décide de rien.

## Alternatives écartées
- Appeler le LLM avec des nouvelles tentatives : le joueur attendrait trop longtemps.
- Un SDK propre à un fournisseur : une dépendance de plus et un seul fournisseur possible.
- Laisser le LLM décider du résultat : le jeu ne serait plus testable ni équitable.

## Conséquences
- Sans configuration, rien ne change et les tests n'ont pas besoin de réseau.
- Une requête de mission peut durer jusqu'à 3 secondes de plus quand le conseiller est lent.
- Le texte du LLM n'est pas prévisible : on le coupe à 500 caractères.
