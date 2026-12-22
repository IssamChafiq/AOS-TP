# Service mission

Service de Polyvian qui garde la carte des territoires, les attaques (missions) et les tours de jeu.
Pour attaquer, il lit les unités du joueur dans le service inventory (appel HTTP avec timeout et nouvelles tentatives).

## Règles

- La carte est une grille de 16 territoires (4x4). Plus on s'éloigne du coin (0,0), plus la défense et le revenu sont grands.
- Chaque joueur a `ATTACKS_PER_TURN` attaques par tour. Son état est créé la première fois qu'on le voit.
- Combat : puissance = somme (quantité x attaque). On gagne si `puissance x jet >= défense`, le jet est tiré entre 0.8 et 1.2.
- Victoire : 10 % des unités perdues (arrondi bas) et le butin en or. Défaite : 30 % perdues (arrondi haut), pas de butin.
- Fin de tour : revenu = `BASE_INCOME` + revenu des territoires possédés. Il faut attendre `TURN_MIN_SECONDS` entre deux fins de tour.

## Routes (préfixe `/api/v1`)

| Méthode | Route | Description |
|---|---|---|
| GET | `/territories?page&pageSize&sort` | Liste publique (`sort` = `position`, `name`, `defense` ou `income`) |
| GET | `/territories/:id` | Un territoire (public) |
| POST | `/missions` | Attaquer un territoire (`{ "territoryId": "..." }`), JWT |
| GET | `/missions?page&pageSize` | Mes missions, JWT |
| GET | `/missions/:id` | Une mission (propriétaire ou admin), JWT |
| GET | `/players/me` | Tour, attaques restantes, territoires, revenu, JWT |
| POST | `/turns/end` | Finir mon tour, JWT |

Aussi : `/health`, `/ready` et la documentation sur `/docs`.

## Événements publiés

- `mission.resolved` : `{ missionId, userId, territoryId, success, losses, loot }`
- `turn.ended` : `{ userId, turn, income }`

C'est le service inventory qui les consomme pour retirer les unités perdues et ajouter l'or.

## Variables d'environnement

Voir `.env.example` : `PORT`, `DATABASE_URL`, `REDIS_URL`, `EVENTS_STREAM`, `JWT_SECRET` (32 caractères minimum), `JWT_ISSUER`, `CORS_ORIGINS`, `LOG_LEVEL`, `INVENTORY_URL`, `HTTP_TIMEOUT_MS`, `HTTP_RETRIES`, `ATTACKS_PER_TURN`, `BASE_INCOME`, `TURN_MIN_SECONDS`.

## Avec docker compose

Le service est dans `compose.yml` (port 3006) et passe par la gateway : `http://localhost:8080/api/v1/...`, swagger sur `http://localhost:8080/docs/mission/`.
`TURN_MIN_SECONDS` vaut 30 par défaut, on peut le mettre à 0 : `TURN_MIN_SECONDS=0 docker compose up -d`.

## Lancer

```
npm install
npm run db:generate
npm run db:seed
npm test
npm run dev
```

Le seed crée les 16 territoires. On peut le relancer sans perdre les conquêtes.
Les tests utilisent des dépôts en mémoire : ni base de données, ni Docker, ni Redis.

## Conseiller tactique (optionnel)

Le champ `report` d'une mission peut être écrit par un LLM. Le résultat du combat reste calculé par le domaine : le LLM ne décide de rien, il raconte seulement la bataille.

| Variable | Rôle |
|---|---|
| `ADVISOR_URL` | URL d'une API "chat completions" compatible OpenAI. Vide = désactivé |
| `ADVISOR_API_KEY` | Clé envoyée en `Authorization: Bearer` |
| `ADVISOR_MODEL` | Modèle demandé (`gpt-4o-mini` par défaut) |
| `ADVISOR_TIMEOUT_MS` | Délai maximum de l'appel (3000 par défaut) |

Le conseiller est utilisé seulement si `ADVISOR_URL` et `ADVISOR_API_KEY` sont remplis. Il y a un seul appel, sans nouvelle tentative. En cas d'erreur, de réponse vide ou de délai dépassé, on garde le texte par défaut et la mission réussit quand même (un warning est loggé, sans la clé).

Exemples :

```
ADVISOR_URL=https://api.openai.com/v1/chat/completions ADVISOR_API_KEY=... docker compose up -d
# Ollama en local (la clé peut être n'importe quel texte)
ADVISOR_URL=http://host.docker.internal:11434/v1/chat/completions ADVISOR_API_KEY=ollama ADVISOR_MODEL=llama3.2 docker compose up -d
```
