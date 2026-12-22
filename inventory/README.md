# Service inventory

Service central de Polyvian. Il garde les commandes, le portefeuille d'or et les unités possédées par chaque joueur.
Il lit aussi le Redis Stream `polyshop:events` (consumer group `inventory`) et gère l'achat complet.

## Routes (préfixe `/api/v1`, JWT obligatoire)

| Méthode | Route | Description |
|---|---|---|
| GET | `/orders?page&pageSize&sort` | Mes commandes, paginées (`sort` = `createdAt` ou `total`) |
| GET | `/orders/me/summary` | Nombre de commandes par statut et total dépensé |
| GET | `/orders/:id` | Une commande (propriétaire ou admin) |
| GET | `/inventory/me` | Or, unités possédées et puissance d'attaque |

Aussi : `/health`, `/ready` et la documentation sur `/docs`.

`/metrics` expose les métriques Prometheus (non routé par la gateway, lu directement par Prometheus).

## Événements

Consommés :
- `cart.checked_out` : crée la commande, vérifie les unités auprès d'armory (prix, existence), vérifie l'or, appelle payment (JWT de service), puis débite l'or et livre les unités
- `mission.resolved` : retire les unités perdues (jamais sous 0) et ajoute le butin en or
- `turn.ended` : ajoute le revenu en or

Publiés : `order.created`, `order.paid`, `order.cancelled` (raison : `UNKNOWN_UNIT`, `PRICE_MISMATCH`, `INSUFFICIENT_GOLD`, `PAYMENT_FAILED`).

Un événement est acquitté (XACK) seulement après un traitement réussi. La table `processed_events` évite de traiter deux fois le même événement. Si armory ou payment sont injoignables, l'événement n'est pas acquitté.

## Variables d'environnement

Voir `.env.example` : `PORT`, `DATABASE_URL`, `JWT_SECRET` (32 caractères minimum), `JWT_ISSUER`, `CORS_ORIGINS`, `LOG_LEVEL`, `REDIS_URL`, `EVENTS_STREAM`, `ARMORY_URL`, `PAYMENT_URL`, `HTTP_TIMEOUT_MS`, `HTTP_RETRIES`, `STARTING_GOLD` (1000 par défaut).

## Lancer

```
npm install
npm run db:generate
npm test
npm run dev
```

Les tests utilisent des dépôts en mémoire : ni base de données, ni Docker, ni Redis.
