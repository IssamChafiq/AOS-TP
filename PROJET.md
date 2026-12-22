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
| `front` | tout `main` + le front Vue.js en forme de jeu (dossier `front/`), servi sur le port 5173 |
| `conseiller-tactique` | rapport de bataille écrit par un LLM (optionnel, sinon texte par défaut) |
| `kubernetes-grafana` | route `/metrics`, Prometheus et Grafana, manifestes Kubernetes (kind) |

Pour changer de branche : `git checkout <branche>`.

Chaque branche part de `main` : sur une branche, on a tout le projet plus la partie en question.

## Lancer tout le projet pas à pas

### 1. Prérequis

- Docker avec docker compose (Docker Desktop sur Windows ou Mac).
- git et curl.
- Node 22, seulement pour lancer les tests ou le front en mode dev.

Ports utilisés sur la machine : 8080 (gateway), 5173 (front), 3001 à 3006 (services, pour le debug), 5432 (Postgres), 6379 (Redis).

### 2. Récupérer le code

```bash
git clone https://github.com/IssamChafiq/AOS-TP.git
cd AOS-TP
```

Pour jouer dans le navigateur, on se place sur la branche du front :

```bash
git checkout front
```

Sur `main`, tout marche aussi, mais sans interface web (on joue alors avec l'API ou le script de démo).

### 3. Démarrer la stack

```bash
TURN_MIN_SECONDS=0 docker compose up -d --build --wait
```

- Le premier lancement construit toutes les images, ça prend quelques minutes.
- `--wait` rend la main quand tous les conteneurs sont en bonne santé. Les conteneurs `*-migrate` créent les tables et les données de départ, puis s'arrêtent : c'est normal.
- `TURN_MIN_SECONDS=0` permet de finir les tours sans attendre (sinon 30 secondes minimum entre deux fins de tour).
- Si un Postgres tourne déjà sur le port 5432 de la machine, on ajoute `POSTGRES_HOST_PORT=5433` devant la commande.
- La copie de `.env.example` en `.env` est facultative : compose a des valeurs par défaut.

Pour vérifier que tout tourne :

```bash
docker compose ps
```

Tous les services doivent être `healthy`.

### 4. Jouer (branche `front`)

On ouvre http://localhost:5173.

1. Sur l'écran titre, onglet « Engagement » : on crée un compte (email et mot de passe d'au moins 8 caractères). Chaque joueur commence avec 1000 pièces d'or.
2. Onglet **Recrutement** : on ajoute des unités à l'ordre de réquisition (le panier), puis « Signer l'ordre ». La commande est traitée en arrière-plan (paiement, livraison) et le résultat s'affiche après une ou deux secondes.
3. Onglet **Carte** : on clique sur un territoire pour voir sa défense, son revenu et la chance de victoire, puis « Lancer l'assaut ». Pour commencer, 10 Fantassins prennent « Colline 304 » (en haut à gauche) à coup sûr.
4. Bouton **Fin du tour** (en haut) : on touche le revenu de base plus celui des territoires tenus, et les attaques sont remises à 2.
5. Onglets **Armée** et **Rapports** : état de l'armée, commandes passées, historique des batailles.

Pour voir un paiement refusé, on coche « Simuler un refus de paiement » avant de signer l'ordre : la commande passe en « ANNULÉ ».

Compte admin créé au démarrage : `admin@polyvian.fr` / `admin1234`.

### 5. Utiliser l'API directement

L'API est sur http://localhost:8080/api/v1. Chaque service a son swagger derrière la gateway : http://localhost:8080/docs/auth/, `/docs/armory/`, `/docs/cart/`, `/docs/inventory/`, `/docs/payment/`, `/docs/mission/`.

### 6. Lancer la démo automatique

```bash
bash scripts/demo.sh
```

Le script crée un joueur, achète des unités, attaque un territoire, finit le tour, teste un paiement refusé et affiche les derniers événements. Il s'arrête à la première erreur. La stack doit être lancée avec `TURN_MIN_SECONDS=0`.

### 7. Voir les événements et les logs

```bash
docker compose exec redis redis-cli XRANGE polyshop:events - +
docker compose logs inventory --tail 50
```

### 8. Arrêter

```bash
docker compose down       # garde les données
docker compose down -v    # supprime aussi les données (comptes, parties)
```

## Lancer les tests

Les tests n'ont pas besoin de Docker (dépôts en mémoire, faux publisher). Pour un service :

```bash
cd cart
npm ci
npm test
```

Même chose pour `auth`, `armory`, `inventory`, `payment` et `mission`. `npm run lint` et `npm run typecheck` existent aussi. La CI GitHub Actions lance tout ça à chaque push sur `main`.

## Développer le front sans Docker (branche `front`)

La stack doit tourner pour l'API, puis :

```bash
cd front
npm install
npm run dev
```

Le front de dev est sur http://localhost:5173 (arrêter d'abord le conteneur `front` avec `docker compose stop front`, sinon le port est pris). L'adresse de l'API se règle avec `VITE_API_URL` (par défaut `http://localhost:8080/api/v1`).

## Les bonus sur les autres branches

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

## Problèmes courants

| Problème | Solution |
|---|---|
| `port is already allocated` sur 5432 | lancer avec `POSTGRES_HOST_PORT=5433` |
| un conteneur reste `unhealthy` | `docker compose logs <service> --tail 50`, puis relancer `docker compose up -d --wait` |
| la commande reste « en cours » | vérifier que `inventory` tourne : `docker compose logs inventory --tail 50` |
| « Fin du tour » refusée | la stack a été lancée sans `TURN_MIN_SECONDS=0` : attendre 30 s |
| le front affiche des erreurs réseau | vérifier que la gateway répond : `curl http://localhost:8080/health` |
