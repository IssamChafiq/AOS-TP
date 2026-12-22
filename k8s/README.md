# Déploiement Kubernetes (kind)

Cette partie lance Polyvian dans un cluster Kubernetes local avec [kind](https://kind.sigs.k8s.io/). Les images sont construites sur la machine et chargées dans le cluster (pas de registre).

## Prérequis

- Docker
- `kind`
- `kubectl`

## Lancer

Depuis la racine du dépôt :

```bash
./scripts/k8s-up.sh
```

Le script crée le cluster `polyvian`, construit les 13 images (6 services, 6 jobs de migration, la gateway), les charge dans kind, crée les ConfigMaps à partir des fichiers de `infra/`, applique les manifestes et attend que tout soit prêt.

## Ports

| URL | Contenu |
|---|---|
| http://localhost:8080 | gateway (l'API) |
| http://localhost:9090 | Prometheus |
| http://localhost:3010 | Grafana (dashboard "Polyvian") |

## Fichiers

| Fichier | Rôle |
|---|---|
| `kind/kind-config.yaml` | config du cluster kind et ports ouverts |
| `00-namespace.yaml` | namespace `polyvian` |
| `01-config.yaml` | ConfigMap des variables partagées et Secret de dev |
| `10-postgres.yaml` | Postgres (volume de 1 Go) |
| `11-redis.yaml` | Redis |
| `20-<service>.yaml` | Job de migration, Deployment et Service de chaque service |
| `30-gateway.yaml` | gateway nginx (NodePort 30080) |
| `40-monitoring.yaml` | Prometheus (30090) et Grafana (30030) |

Les ConfigMaps `postgres-init`, `prometheus-config`, `grafana-provisioning` et `grafana-dashboards` ne sont pas dans ce dossier : `k8s-up.sh` les crée depuis `infra/`, pour garder une seule version des fichiers (la même que pour docker compose).

## Suivre

```bash
kubectl -n polyvian get pods
kubectl -n polyvian logs deployment/cart
kubectl -n polyvian get jobs
```

Les jobs de migration réessayent tant que Postgres n'est pas prêt, donc quelques échecs au début sont normaux.

## Supprimer

```bash
./scripts/k8s-down.sh
```

## Limites

- Les secrets sont des valeurs de dev, en clair dans `01-config.yaml`.
- Une seule réplique par service.
- Pas d'ingress : on passe par des NodePort.
- Images locales seulement (`imagePullPolicy: IfNotPresent`), à reconstruire avec `k8s-up.sh` après une modification du code.
- Si on relance `k8s-up.sh`, les Jobs déjà terminés ne sont pas rejoués (supprimer le cluster pour repartir de zéro).
