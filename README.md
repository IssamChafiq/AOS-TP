# Polyvian

Polyvian est un jeu de stratégie au tour par tour, inspiré de Hearts of Iron IV et de Travian. On achète des unités dans l'armurerie (le catalogue), on les met dans un panier, puis on valide l'achat. Le paiement se fait avec l'or de notre caisse de guerre (1000 pièces au départ, `STARTING_GOLD`). Les unités arrivent dans l'inventaire.

Avec ces unités, on attaque des territoires sur une carte de 4x4 cases. Une attaque compare notre puissance d'attaque (somme de quantité x attaque de chaque unité) multipliée par un jet entre 0.8 et 1.2 à la défense du territoire.

- Victoire : on prend le territoire, on récupère un butin en or et on perd 10 % des unités (arrondi bas).
- Défaite : on perd 30 % des unités (arrondi haut).
- Fin de tour : on touche `BASE_INCOME` (100) plus le revenu de chaque territoire possédé.

Le projet est écrit en micro-services Node/TypeScript. Tout passe par une passerelle nginx sur `http://localhost:8080`. Il n'y a pas encore de front : on utilise l'API (swagger, curl ou le script de démo).

## Architecture

| Service | Port hôte | Rôle |
|---|---|---|
| gateway (nginx) | 8080 | Point d'entrée unique, rate limit, request-id |
| auth | 3001 | Comptes et jetons JWT |
| armory | 3002 | Catalogue des unités (public, lecture seule) |
| cart | 3003 | Panier et validation de l'achat (checkout) |
| inventory | 3004 | Service central : commandes, portefeuille d'or, unités possédées |
| payment | 3005 | Paiement simulé (contrat de l'Annexe B) |
| mission | 3006 | Territoires, attaques et tours de jeu |

Il y a aussi un `postgres:17-alpine` (un seul serveur, une base par service, créées par `infra/postgres/init.sql`) et un `redis:7-alpine` pour le stream d'événements `polyshop:events`. Le groupe de consommateurs s'appelle `inventory`.

```mermaid
flowchart LR
  client[Front / client] --> gw[gateway nginx]
  gw --> auth
  gw --> armory
  gw --> cart
  gw --> inventory
  gw --> payment
  gw --> mission

  cart -- "GET unit (sync)" --> armory
  inventory -- "GET unit (sync)" --> armory
  inventory -- "POST /payments, JWT de service (sync)" --> payment
  mission -- "GET /inventory/me, jeton transmis (sync)" --> inventory

  cart -- "XADD cart.checked_out" --> redis[(Redis stream polyshop:events)]
  payment -- "XADD payment.succeeded / failed" --> redis
  inventory -- "XADD order.created / paid / cancelled" --> redis
  mission -- "XADD mission.resolved / turn.ended" --> redis
  redis -- "cart.checked_out, mission.resolved, turn.ended" --> inventory

  auth --- dbauth[(auth)]
  armory --- dbarmory[(armory)]
  cart --- dbcart[(cart)]
  inventory --- dbinv[(inventory)]
  payment --- dbpay[(payment)]
  mission --- dbmission[(mission)]
```

Chaque service a sa propre base de données : aucun service ne lit la base d'un autre. Pour savoir quelque chose, il appelle l'autre service (HTTP) ou écoute ses événements (Redis).

### Pourquoi ce découpage

Chaque service correspond à un domaine métier avec ses propres données et ses propres règles : comptes, catalogue, panier, paiement, inventaire, missions. On peut donc les tester, les changer ou les remplacer séparément. Le paiement est par exemple remplaçable par celui d'un autre groupe (voir Interopérabilité). Les détails sont dans les décisions d'architecture (`docs/decisions/`) :

- `0001-decoupage-en-services.md` : le découpage en services
- `0002-une-base-par-service.md` : une base par service
- `0003-redis-streams-et-idempotence.md` : Redis Streams et idempotence
- `0004-appels-synchrones-timeout-retry.md` : timeout et retry des appels synchrones
- `0005-inventory-remplace-order.md` : inventory remplace le service Order
- `0006-jwt-de-service-pour-payment.md` : JWT de service pour appeler payment
- `0007-regles-de-combat-simplifiees.md` : règles de combat simplifiées
- `0008-cors-dans-les-services.md` : CORS géré dans les services

## Flux d'un achat

1. `POST /cart/checkout` : cart répond tout de suite 202 et publie `cart.checked_out`.
2. inventory lit l'événement, vérifie chaque unité auprès d'armory (existence et prix), crée la commande (`PENDING`) et publie `order.created`. Ensuite il vérifie qu'il y a assez d'or.
3. inventory appelle payment (`POST /payments`) avec un JWT de service. payment publie `payment.succeeded` ou `payment.failed`.
4. Si le paiement passe : la commande devient `PAID` (`order.paid`), l'or est débité, les unités sont ajoutées, puis la commande devient `DELIVERED`.
5. Sinon : la commande devient `CANCELLED` (`order.cancelled`) avec une raison : `UNKNOWN_UNIT`, `PRICE_MISMATCH`, `INSUFFICIENT_GOLD` ou `PAYMENT_FAILED`.

Le checkout est asynchrone : le client interroge `GET /orders` pour voir le statut final.

## Événements

Tous les événements sont dans le stream Redis `polyshop:events`. Une entrée est ajoutée avec `XADD` et deux champs : `type` et `event` (le JSON de l'enveloppe). L'enveloppe est :

```json
{ "id": "...", "type": "order.paid", "occurredAt": "...", "requestId": "...", "payload": { } }
```

| Type | Publié par | Consommé par | Payload |
|---|---|---|---|
| `cart.checked_out` | cart | inventory | `{ cartId, userId, items: [{ unitId, qty, price }], total, simulate? }` |
| `order.created` | inventory | - | `{ orderId, userId, total }` |
| `order.paid` | inventory | - | `{ orderId, userId, total, paymentId }` |
| `order.cancelled` | inventory | - | `{ orderId, userId, reason }` |
| `payment.succeeded` / `payment.failed` | payment | - | `{ paymentId, referenceId, userId, amountCents, reason? }` |
| `mission.resolved` | mission | inventory | `{ missionId, userId, territoryId, success, losses: [{ unitId, qty }], loot }` |
| `turn.ended` | mission | inventory | `{ userId, turn, income }` |

Comment inventory consomme le stream :

- Il lit avec un consumer group (`inventory`), donc chaque message est donné à un seul consommateur.
- Il envoie `XACK` seulement après le traitement. Si armory ou payment sont injoignables, le message n'est pas acquitté.
- Les types qu'il ne gère pas (par exemple `order.paid`) sont acquittés et ignorés.
- L'idempotence vient de la table `processed_events` : si l'id d'un événement y est déjà, on ne le traite pas une deuxième fois.

## Routes

Toutes les routes passent par la gateway avec le préfixe `/api/v1`.

| Service | Méthode et route | Accès |
|---|---|---|
| auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | `me` demande un JWT |
| armory | `GET /units`, `GET /units/:id` | public |
| cart | `GET /cart`, `POST /cart/items`, `DELETE /cart/items/:unitId`, `POST /cart/checkout` | JWT |
| payment | `POST /payments`, `GET /payments`, `GET /payments/:id` | JWT |
| inventory | `GET /orders`, `GET /orders/me/summary`, `GET /orders/:id`, `GET /inventory/me` | JWT |
| mission | `GET /territories`, `GET /territories/:id` | public |
| mission | `POST /missions`, `GET /missions`, `GET /missions/:id`, `GET /players/me`, `POST /turns/end` | JWT |

Chaque service expose aussi `/health` (il tourne) et `/ready` (ses dépendances répondent) sur son port. La gateway a son propre `/health`.

La documentation swagger de chaque service est sur `http://localhost:8080/docs/<service>/` (par exemple `http://localhost:8080/docs/cart/`, le slash final est utile).

## Conventions communes

- **Erreurs** au format `application/problem+json` (RFC 7807).
- **Pagination** : `?page=1&pageSize=20`, réponse `{ items, page, pageSize, total }`.
- **Request-id** : la gateway génère un `X-Request-Id` s'il est absent. Les services le renvoient et le propagent : cart vers armory, inventory vers armory et payment, mission vers inventory. Les événements le gardent dans le champ `requestId`.
- **Logs** en JSON avec pino.
- **Rate limit** : nginx limite à 20 requêtes par seconde par IP (rafale de 40, au-delà : 429). Les services ont aussi une limite de 300 requêtes par minute.
- **Sécurité** : helmet dans chaque service, CORS limité à `CORS_ORIGINS` (voir l'ADR 0008), corps JSON limité à 100 ko.
- **Appels synchrones** : une fonction `fetchWithRetry` met un timeout (`HTTP_TIMEOUT_MS`, 2000 ms par défaut) et refait l'appel en cas d'échec (`HTTP_RETRIES`, 2 par défaut).

## Lancer

Il faut Docker et Docker Compose. Le fichier `.env` est facultatif : `compose.yml` a des valeurs par défaut. On peut partir de `.env.example` pour les changer.

```bash
cp .env.example .env          # facultatif
docker compose up -d --build --wait
docker compose ps
```

- Si le port 5432 est déjà pris sur la machine : `POSTGRES_HOST_PORT=5433 docker compose up -d --build --wait`.
- Pour la démo, on met `TURN_MIN_SECONDS=0` (par défaut il faut attendre 30 secondes entre deux fins de tour) : `TURN_MIN_SECONDS=0 docker compose up -d --build --wait`.
- Pour arrêter : `docker compose down`. Pour effacer aussi les données (Postgres et Redis) : `docker compose down -v`.

## Supervision (Prometheus et Grafana)

Chaque service expose `GET /metrics` (format Prometheus). Cette route est interne : la gateway ne la route pas. Prometheus et Grafana sont dans un profil de `compose.yml`, donc ils ne démarrent pas avec un simple `docker compose up`.

```bash
docker compose --profile monitoring up -d --build --wait
```

- Prometheus : http://localhost:9090 (voir `Status > Targets`, les 6 services doivent être `UP`).
- Grafana : http://localhost:3010 (accès anonyme en lecture, compte `admin` avec `GRAFANA_ADMIN_PASSWORD`, `admin` par défaut).

Le dashboard "Polyvian" est chargé automatiquement. Il affiche 4 graphiques par service : requêtes par seconde, latence p95, erreurs 5xx par seconde et mémoire. Les fichiers sont dans `infra/monitoring/` (voir l'ADR 0010). Pour arrêter : `docker compose --profile monitoring down`.

## Déploiement Kubernetes (kind)

La stack peut aussi tourner dans un cluster Kubernetes local avec kind : `./scripts/k8s-up.sh`, puis `./scripts/k8s-down.sh` pour tout supprimer. Les prérequis, les ports et les limites sont dans [k8s/README.md](k8s/README.md).

## Tester

Chaque service a ses tests, sans Docker (dépôts en mémoire, faux publisher d'événements). Par exemple pour cart :

```bash
cd cart
npm ci
npm test
npm run lint
npm run typecheck
```

C'est la même chose pour `auth`, `armory`, `inventory`, `payment` et `mission`.

## Intégration continue

Le workflow `.github/workflows/ci.yml` tourne à chaque push sur `main` et à chaque pull request. Pour chacun des 6 services Node (en parallèle), il installe les dépendances, génère le client Prisma, puis lance le lint, le typecheck, les tests et le build. Ensuite, si tout est vert, il construit les images Docker des 6 services et de la gateway (sans les publier).

## Scénario de démo

Quand la stack tourne :

```bash
TURN_MIN_SECONDS=0 docker compose up -d --build --wait
./scripts/demo.sh
```

Le script a besoin de `curl` et `jq`. Il passe par la gateway et s'arrête à la première erreur. Ses étapes :

1. état de la gateway et catalogue des unités
2. inscription et connexion d'un nouveau joueur, puis profil
3. ajout de 10 Fantassins au panier et checkout
4. attente de la commande (`DELIVERED`) puis lecture de l'inventaire
5. liste des territoires et attaque de Colline 304
6. état du joueur, fin de tour, et or avant / après
7. cas d'échec : un checkout avec `simulate: "fail"` donne une commande `CANCELLED`
8. résumé des commandes et lecture des événements dans Redis

Les mêmes appels à la main :

```bash
API=http://localhost:8080/api/v1

curl -s -X POST $API/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"moi@polyvian.fr","password":"motdepasse123"}'

TOKEN=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"moi@polyvian.fr","password":"motdepasse123"}' | jq -r .accessToken)

UNIT_ID=$(curl -s "$API/units?pageSize=100" | jq -r '.items[] | select(.name=="Fantassin") | .id')

curl -s -X POST $API/cart/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"unitId\":\"$UNIT_ID\",\"qty\":10}"

curl -s -X POST $API/cart/checkout -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{}'

curl -s $API/orders -H "Authorization: Bearer $TOKEN"
curl -s $API/inventory/me -H "Authorization: Bearer $TOKEN"

TERRITOIRE_ID=$(curl -s $API/territories | jq -r '.items[] | select(.name=="Colline 304") | .id')
curl -s -X POST $API/missions -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"territoryId\":\"$TERRITOIRE_ID\"}"

curl -s -X POST $API/turns/end -H "Authorization: Bearer $TOKEN"
```

Un compte admin est créé par le seed : `admin@polyvian.fr` / `admin1234`.

## Observer les événements

```bash
docker compose exec redis redis-cli XRANGE polyshop:events - +
docker compose exec redis redis-cli XLEN polyshop:events
docker compose exec redis redis-cli XINFO GROUPS polyshop:events
```

`XINFO GROUPS` montre le groupe `inventory` : s'il y a des messages en attente (`pending`), un événement n'a pas été acquitté.

## Logs corrélés

On envoie son propre request-id, puis on le cherche dans les logs des services (avec `$API`, `$TOKEN` et `$UNIT_ID` de l'exemple précédent) :

```bash
curl -s -X POST $API/cart/items -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"unitId\":\"$UNIT_ID\",\"qty\":1}"

curl -s -X POST $API/cart/checkout \
  -H "Authorization: Bearer $TOKEN" -H "X-Request-Id: demo-123" \
  -H 'Content-Type: application/json' -d '{}'

docker compose logs cart armory payment | grep demo-123
docker compose exec redis redis-cli XRANGE polyshop:events - + | grep demo-123
```

On retrouve le même id dans les logs de cart (la requête), puis d'armory et de payment : inventory le lit dans l'enveloppe de l'événement `cart.checked_out` et le renvoie dans l'en-tête `X-Request-Id` de ses appels synchrones. Les événements `order.*` et `payment.*` portent aussi ce `requestId`.

## Interopérabilité

Le service payment respecte le contrat de l'Annexe B. On peut donc le remplacer par celui d'un autre groupe sans changer le reste. Une pièce d'or correspond à une unité de `amountCents` (voir l'ADR 0005).

1. Copier le dépôt de l'autre groupe dans `vendor/<groupe>-payment` (le contenu de `vendor/` n'est pas versionné).
2. Adapter le chemin `build` dans `compose.swap.yml` (il vaut `./vendor/autre-groupe-payment`).
3. Lancer avec les deux fichiers :

```bash
docker compose -f compose.yml -f compose.swap.yml up -d --build
```

Le service du groupe doit écouter sur le port 3000, exposer `/health` et lire les mêmes variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_ISSUER`, `REDIS_URL`). Il garde le nom `payment`, donc `PAYMENT_URL` ne change pas. Ensuite `./scripts/demo.sh` permet de vérifier que tout marche.

## Limites connues

- Un seul serveur Postgres pour toutes les bases (une base par service, mais pas une instance par service).
- Les messages du stream qui restent en attente (non acquittés) ne sont pas repris automatiquement par un autre consommateur.
- inventory marque un événement dans `processed_events` après le traitement : en cas de crash entre les deux, l'événement peut être rejoué.
- Si Redis est en panne au moment du checkout, le panier est validé mais l'événement n'est pas publié (l'erreur est loguée).
- Le combat est simplifié (voir l'ADR 0007) : un seul jet de dé par attaque.
- Pas de front pour l'instant : on joue avec l'API.

## Structure du dépôt

```
.
├── auth/            # comptes et JWT
├── armory/          # catalogue des unités
├── cart/            # panier et checkout
├── inventory/       # commandes, or, unités possédées
├── payment/         # paiement simulé
├── mission/         # territoires, attaques, tours
├── gateway/         # nginx (routes, rate limit, request-id)
├── infra/postgres/  # init.sql (création des bases)
├── infra/monitoring/ # config Prometheus et Grafana, dashboard
├── k8s/             # manifestes Kubernetes (kind)
├── docs/decisions/  # décisions d'architecture (ADR 0001 à 0008 et 0010)
├── scripts/demo.sh  # scénario de démo de bout en bout
├── scripts/k8s-up.sh    # déploie sur kind
├── scripts/k8s-down.sh  # supprime le cluster kind
├── vendor/          # code des autres groupes (non versionné)
├── compose.yml      # la stack complète
├── compose.swap.yml # remplace payment par celui d'un autre groupe
└── .env.example     # variables d'environnement
```

Chaque service contient son propre `README.md`, son `Dockerfile`, un `docs/openapi.yaml` et ses tests.
