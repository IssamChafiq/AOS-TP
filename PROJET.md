# Polyvian : contenu du projet et lancement

Ce fichier résume ce qu'il y a dans le dépôt et comment le lancer. Le détail (architecture, événements, routes, décisions) est dans le [README](README.md).

## Ce qu'il y a dans le projet

Polyvian est un petit jeu de stratégie au tour par tour (inspiré de Hearts of Iron et Travian), découpé en micro-services Node/TypeScript. Le joueur achète des unités avec son or, attaque des territoires sur une carte 4x4 et gagne de l'or à chaque fin de tour.

| Dossier | Rôle |
|---|---|
| `auth/` | inscription, connexion, jeton JWT |
| `armory/` | catalogue des unités (public, lecture seule) |
| `cart/` | panier, validation (publie `cart.checked_out`) |
| `inventory/` | commandes, or, unités possédées (consomme les événements) |
| `payment/` | paiements (contrat de l'Annexe B) |
| `mission/` | carte, combats, tours |
| `gateway/` | passerelle nginx, seul point d'entrée sur le port 8080 |
| `infra/postgres/` | création d'une base par service |
| `docs/decisions/` | décisions d'architecture (ADR) |
| `scripts/demo.sh` | scénario de démo de bout en bout |
| `compose.yml` | la stack complète (Postgres, Redis, services, gateway) |
| `compose.swap.yml` | remplace notre payment par celui d'un autre groupe |
| `.github/workflows/ci.yml` | CI : lint, typecheck, tests, build des images |

Les services communiquent en HTTP (via des appels synchrones avec retry) et par événements dans un stream Redis (`polyshop:events`).

### Branches

Certaines parties sont sur des branches séparées, pas encore fusionnées dans `main` :

| Branche | Contenu |
|---|---|
| `main` | les 6 services, la gateway, compose, démo, CI |
| `front` | interface web Vue.js (dossier `front/`), servie sur le port 5173 |
| `conseiller-tactique` | rapport de bataille écrit par un LLM (optionnel, sinon texte par défaut) |
| `kubernetes-grafana` | route `/metrics`, Prometheus et Grafana, manifestes Kubernetes (kind) |

Pour changer de branche : `git checkout <branche>`.

## Lancer le projet

Prérequis : Docker (avec docker compose) et curl. Node 22 seulement pour lancer les tests ou le front en mode dev.

```bash
git clone https://github.com/IssamChafiq/AOS-TP.git
cd AOS-TP
docker compose up -d --build --wait
```

`--wait` attend que tous les conteneurs soient en bonne santé. L'API est ensuite sur http://localhost:8080/api/v1.

Deux variables utiles au lancement :

- `POSTGRES_HOST_PORT=5433` si un Postgres tourne déjà sur le port 5432 de la machine.
- `TURN_MIN_SECONDS=0` pour pouvoir finir les tours sans attendre 30 secondes (pratique pour la démo).

```bash
POSTGRES_HOST_PORT=5433 TURN_MIN_SECONDS=0 docker compose up -d --build --wait
```

La copie de `.env.example` en `.env` est facultative : compose a des valeurs par défaut.

Compte admin créé au démarrage : `admin@polyvian.fr` / `admin1234`.

### Documentation des API

Chaque service a son swagger derrière la gateway : http://localhost:8080/docs/auth/, `/docs/armory/`, `/docs/cart/`, `/docs/inventory/`, `/docs/payment/`, `/docs/mission/`.

### Démo

```bash
bash scripts/demo.sh
```

Le script crée un joueur, achète des unités, attaque un territoire, finit le tour, teste un paiement refusé et affiche les derniers événements. Il s'arrête à la première erreur.

### Voir les événements

```bash
docker compose exec redis redis-cli XRANGE polyshop:events - +
```

### Arrêter

```bash
docker compose down       # garde les données
docker compose down -v    # supprime aussi les données
```

## Lancer les tests

Les tests n'ont pas besoin de Docker (dépôts en mémoire, faux publisher). Pour un service :

```bash
cd cart
npm ci
npm test
```

Même chose pour `auth`, `armory`, `inventory`, `payment` et `mission`. `npm run lint` et `npm run typecheck` existent aussi.

## Lancer les parties sur les autres branches

### Front (branche `front`)

```bash
git checkout front
docker compose up -d --build --wait
```

Le front est sur http://localhost:5173 : écran titre, carte des territoires avec écran de bataille, caserne (recrutement), état-major et rapports de bataille. En mode dev, la stack doit tourner pour l'API :

```bash
cd front
npm install
npm run dev
```

### Conseiller tactique (branche `conseiller-tactique`)

Sans configuration, le rapport de bataille est un texte par défaut. Pour utiliser un LLM (API compatible OpenAI), on renseigne dans `.env` :

```bash
ADVISOR_URL=<url de l'API chat completions>
ADVISOR_API_KEY=<clé>
ADVISOR_MODEL=gpt-4o-mini
```

puis `docker compose up -d --build --wait`. En cas d'erreur ou de délai dépassé (3 s), on revient au texte par défaut.

### Supervision et Kubernetes (branche `kubernetes-grafana`)

Prometheus et Grafana avec docker compose :

```bash
git checkout kubernetes-grafana
docker compose --profile monitoring up -d --build --wait
```

- Prometheus : http://localhost:9090
- Grafana : http://localhost:3010 (dashboard "Polyvian")

Dans un cluster Kubernetes local (il faut `kind` et `kubectl`) :

```bash
./scripts/k8s-up.sh     # crée le cluster, construit et charge les images, applique les manifestes
./scripts/k8s-down.sh   # supprime le cluster
```

Le détail est dans `k8s/README.md` sur cette branche.
