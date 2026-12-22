# Gateway

Point d'entree unique (nginx), expose sur http://localhost:8080.

## Routes

| Chemin | Service |
|---|---|
| `/api/v1/auth/*` | auth |
| `/api/v1/units*` | armory |
| `/api/v1/payments*` | payment |
| `/api/v1/cart*` | cart |
| `/api/v1/orders*`, `/api/v1/inventory*` | inventory |
| `/api/v1/territories*`, `/api/v1/missions*`, `/api/v1/players*`, `/api/v1/turns*` | mission |
| `/docs/auth/` | swagger de auth |
| `/docs/armory/` | swagger de armory |
| `/docs/payment/` | swagger de payment |
| `/docs/cart/` | swagger de cart |
| `/docs/inventory/` | swagger de inventory |
| `/docs/mission/` | swagger de mission |
| `/health` | reponse de la gateway elle-meme |
| autre `/api/*` | 404 `application/problem+json` |

## Rate limit
20 requetes par seconde et par IP, avec une rafale de 40. Au dela : 429.

## Request-id
Si le client envoie `X-Request-Id`, on le garde, sinon nginx en genere un.
Il est transmis aux services, qui le renvoient dans la reponse.

## Logs et CORS
Les logs d'acces sont en JSON sur stdout. Le CORS est gere par les services
(voir `docs/decisions/0008-cors-dans-les-services.md`).
