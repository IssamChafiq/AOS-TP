# 0010 - Supervision (Prometheus, Grafana) et déploiement Kubernetes local

## Contexte
On veut voir comment les services se comportent (requêtes par seconde, latence, erreurs, mémoire) et montrer que la stack peut aussi tourner sur Kubernetes, pas seulement avec docker compose.

## Décision
- Chaque service expose `GET /metrics` avec `prom-client`, dans son propre registre, avec le label `service`. On y trouve un histogramme `http_request_duration_seconds` et les métriques par défaut du processus. La gateway ne route pas `/metrics` : c'est interne.
- Prometheus lit les 6 services avec leurs noms (`auth:3000`, `cart:3000`, etc.). Ces noms marchent dans compose et dans un namespace Kubernetes où les Services ont les mêmes noms, donc un seul `prometheus.yml`.
- Grafana est provisionné par des fichiers (datasource, fournisseur de dashboards, un dashboard JSON "Polyvian"). Rien à configurer à la main.
- Dans `compose.yml`, Prometheus et Grafana sont dans le profil `monitoring` : `docker compose up` reste léger, et on ajoute la supervision avec `--profile monitoring`.
- Pour Kubernetes, on utilise kind avec des images construites en local et chargées dans le cluster (`imagePullPolicy: IfNotPresent`). Les manifestes sont du YAML simple, sans Helm ni kustomize.
- Les ConfigMaps (`postgres-init`, `prometheus-config`, `grafana-provisioning`, `grafana-dashboards`) sont générés par `scripts/k8s-up.sh` à partir des fichiers de `infra/`. Il n'y a qu'une seule version de chaque fichier.

## Alternatives écartées
- Helm ou kustomize : plus d'outils à apprendre pour un projet de cette taille.
- Un registre d'images : inutile en local, `kind load` suffit.
- Copier les fichiers de config dans les manifestes : deux versions à garder à jour.

## Conséquences
- On peut voir le trafic et les erreurs de chaque service dans Grafana.
- Les secrets Kubernetes sont des valeurs de dev en clair, une seule réplique, pas d'ingress : c'est suffisant pour une démo locale, pas pour de la production.
- Après un changement de code, il faut reconstruire et recharger les images (relancer `k8s-up.sh`).
- Chaque nouveau service doit exposer `/metrics` et être ajouté dans `prometheus.yml`.
