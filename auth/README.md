# Auth

Service d'authentification. Il crée les comptes, vérifie les mots de passe (Argon2) et délivre les jetons JWT. Les autres services vérifient ces jetons avec le même `JWT_SECRET` et le même `JWT_ISSUER`.

## Routes (préfixe `/api/v1/auth`)

| Méthode | Route | Description |
|---|---|---|
| POST | `/register` | Crée un compte `{ email, password }` (201) |
| POST | `/login` | Renvoie `{ accessToken }` |
| GET | `/me` | Profil du compte connecté (JWT) |

Aussi : `/health`, `/ready` et la documentation sur `/docs`.

`/metrics` expose les métriques Prometheus (non routé par la gateway, lu directement par Prometheus).

## Seed

`npm run db:seed` crée (ou met à jour) un compte admin : `admin@polyvian.fr` / `admin1234`. Avec docker compose, le seed est lancé par le conteneur `auth-migrate`.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | Port d'écoute (3000) |
| `DATABASE_URL` | Connexion PostgreSQL |
| `JWT_SECRET` | Secret de signature, 32 caractères minimum |
| `JWT_ISSUER` | Émetteur des jetons |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules |
| `LOG_LEVEL` | Niveau des logs |

## Lancer les tests

```bash
npm ci
npm test
```

Les tests n'ont pas besoin de Docker. `npm run lint` et `npm run typecheck` existent aussi.
