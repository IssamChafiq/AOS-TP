# Armory

Service qui expose le catalogue des unités militaires du jeu (infanterie, blindés, aviation, soutien).
Il est public et en lecture seule : pas de JWT, pas de route d'écriture.

## Routes

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/v1/units` | Liste paginée : `page`, `pageSize` (20 par défaut, 100 max), `q`, `sort` (`name`, `price`, `attack`), `category` |
| GET | `/api/v1/units/:id` | Détail d'une unité (ETag, 304 avec `If-None-Match`) |
| GET | `/health` | Le service tourne |
| GET | `/ready` | La base répond (503 sinon) |
| GET | `/metrics` | Métriques Prometheus (non routé par la gateway, lu directement par Prometheus) |
| GET | `/docs` | Documentation Swagger |

Une unité : `{ id, name, category, attack, price, description }`. Le prix est en pièces d'or.
Les erreurs sont au format RFC 7807 (`application/problem+json`).

## Lancer

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate   # crée la table dans PostgreSQL
npm run db:seed      # insère les 10 unités (peut être relancé)
npm run dev
```

## Tests

```bash
npm test
```

Les tests n'ont pas besoin de Docker : ils utilisent un repository en mémoire.

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | 3000 | Port d'écoute |
| `DATABASE_URL` | `postgresql://polyshop:polyshop@localhost:5432/armory` | Connexion PostgreSQL |
| `CORS_ORIGINS` | `*` | Origines autorisées, séparées par des virgules |
| `LOG_LEVEL` | `info` | Niveau des logs |
