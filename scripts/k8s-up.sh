#!/usr/bin/env bash
# Cree le cluster kind, construit les images et deploie Polyvian.
# A lancer depuis la racine du depot.
set -euo pipefail

SERVICES="auth armory payment cart inventory mission"
NS=polyvian

for cmd in kind kubectl docker; do
  command -v "$cmd" >/dev/null || { echo "$cmd est introuvable, voir k8s/README.md"; exit 1; }
done

# Cluster
if ! kind get clusters | grep -qx polyvian; then
  kind create cluster --name polyvian --config k8s/kind/kind-config.yaml
fi

# Images
IMAGES="polyvian/gateway:local"
docker build -t polyvian/gateway:local ./gateway
for s in $SERVICES; do
  docker build -t "polyvian/$s:local" "./$s"
  docker build --target build -t "polyvian/$s-migrate:local" "./$s"
  IMAGES="$IMAGES polyvian/$s:local polyvian/$s-migrate:local"
done
# shellcheck disable=SC2086
kind load docker-image $IMAGES --name polyvian

# Namespace, puis ConfigMaps construits depuis les fichiers de infra/
kubectl apply -f k8s/00-namespace.yaml
kubectl -n $NS create configmap postgres-init --from-file=init.sql=infra/postgres/init.sql \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n $NS create configmap prometheus-config --from-file=prometheus.yml=infra/monitoring/prometheus.yml \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n $NS create configmap grafana-provisioning \
  --from-file=grafana-datasource.yml=infra/monitoring/grafana-datasource.yml \
  --from-file=grafana-dashboards.yml=infra/monitoring/grafana-dashboards.yml \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n $NS create configmap grafana-dashboards --from-file=polyvian.json=infra/monitoring/polyvian-dashboard.json \
  --dry-run=client -o yaml | kubectl apply -f -

# Manifests (kind-config.yaml est dans k8s/kind/, donc pas pris par -f k8s/)
kubectl apply -f k8s/

for d in postgres redis $SERVICES gateway prometheus grafana; do
  kubectl -n $NS rollout status "deployment/$d" --timeout=180s
done

echo
echo "Gateway    : http://localhost:8080"
echo "Prometheus : http://localhost:9090"
echo "Grafana    : http://localhost:3010"
