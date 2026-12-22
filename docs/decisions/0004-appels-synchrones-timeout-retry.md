# 0004 - Appels synchrones : timeout et retry

## Contexte
Certains services appellent directement d'autres services en HTTP : cart vers
armory, inventory vers armory et payment, mission vers inventory. Un service
lent ou arrêté ne doit pas bloquer les autres.

## Décision
Nous avons une fonction `fetchWithRetry` utilisée pour ces appels :
- un timeout par tentative avec AbortController (`HTTP_TIMEOUT_MS`, 2000 ms par
  défaut) ;
- `HTTP_RETRIES` nouvelles tentatives (2 par défaut) ;
- on réessaie en cas d'erreur réseau, de timeout ou de réponse 5xx ;
- on ne réessaie pas sur une réponse 4xx, car la requête est mauvaise ;
- on attend 100 ms multiplié par le numéro de la tentative entre deux essais.

Si le service appelé reste indisponible, on répond 503 au format problem+json.
Le paiement est idempotent sur (referenceId, userId), donc réessayer un
paiement ne débite pas deux fois.

## Alternatives écartées
- Pas de retry : une coupure très courte ferait échouer la requête.
- Circuit breaker : plus complexe que ce dont nous avons besoin.

## Conséquences
- Dans le pire cas, un appel peut durer environ 3 fois le timeout.
- Les routes appelées doivent pouvoir être répétées sans danger.
