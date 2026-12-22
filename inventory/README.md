# Service inventory

Service central de Polyvian. Il garde les commandes, le portefeuille d'or et les unités possédées par chaque joueur.
Pour l'instant il expose seulement l'API de lecture (le traitement des événements viendra ensuite).

## Routes (préfixe `/api/v1`, JWT obligatoire)

| Méthode | Route | Description |
|---|---|---|
| GET | `/orders?page&pageSize&sort` | Mes commandes, paginées (`sort` = `createdAt` ou `total`) |
| GET | `/orders/me/summary` | Nombre de commandes par statut et total dépensé |
| GET | `/orders/:id` | Une commande (propriétaire ou admin) |
| GET | `/inventory/me` | Or, unités possédées et puissance d'attaque |

Aussi : `/health`, `/ready` et la documentation sur `/docs`.

## Variables d'environnement

Voir `.env.example` : `PORT`, `DATABASE_URL`, `JWT_SECRET` (32 caractères minimum), `JWT_ISSUER`, `CORS_ORIGINS`, `LOG_LEVEL`, `STARTING_GOLD` (1000 par défaut).

## Lancer

```
npm install
npm run db:generate
npm test
npm run dev
```

Les tests utilisent des dépôts en mémoire : ni base de données, ni Docker, ni Redis.
