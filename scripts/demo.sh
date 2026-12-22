#!/usr/bin/env bash
# Démo de bout en bout : tout passe par la gateway.
# Utilisation : bash scripts/demo.sh   (la stack doit tourner)
set -euo pipefail

cd "$(dirname "$0")/.."

API="${API:-http://localhost:8080/api/v1}"
GATEWAY="${GATEWAY:-http://localhost:8080}"
EMAIL="joueur-$(date +%s)@polyvian.fr"
PASSWORD="motdepasse123"
TOKEN=""

titre() {
  echo
  echo "== $1 =="
}

erreur() {
  echo "ERREUR : $1" >&2
  exit 1
}

# Appel HTTP : api METHODE CHEMIN [CORPS_JSON] [STATUT_ATTENDU]
# Affiche le corps de la réponse, sort en erreur si le statut n'est pas celui attendu.
api() {
  local methode="$1" chemin="$2" corps="${3:-}" attendu="${4:-200}"
  local args=(-sS -X "$methode" -o /tmp/demo-body.$$ -w '%{http_code}' "$API$chemin")
  [ -n "$TOKEN" ] && args+=(-H "Authorization: Bearer $TOKEN")
  [ -n "$corps" ] && args+=(-H 'Content-Type: application/json' -d "$corps")
  local statut
  statut=$(curl "${args[@]}") || { rm -f /tmp/demo-body.$$; erreur "$methode $chemin : le serveur ne répond pas"; }
  local reponse
  reponse=$(cat /tmp/demo-body.$$)
  rm -f /tmp/demo-body.$$
  if [ "$statut" != "$attendu" ]; then
    echo "$reponse" >&2
    erreur "$methode $chemin : statut $statut au lieu de $attendu"
  fi
  echo "$reponse"
}

# Attend que la dernière commande soit terminée (DELIVERED ou CANCELLED) et affiche la commande.
attendre_commande() {
  local commande="" statut=""
  for _ in $(seq 1 20); do
    commande=$(api GET "/orders?page=1&pageSize=1")
    statut=$(echo "$commande" | jq -r '.items[0].status')
    if [ "$statut" = "DELIVERED" ] || [ "$statut" = "CANCELLED" ]; then
      echo "$commande" | jq '.items[0]'
      return 0
    fi
    sleep 0.5
  done
  erreur "la commande n'est pas terminée (dernier statut : $statut)"
}

titre "1. État de la gateway"
curl -sS --fail-with-body "$GATEWAY/health" || erreur "la gateway ne répond pas, la stack est-elle lancée ?"
echo

titre "2. Catalogue des unités"
CATALOGUE=$(api GET "/units?pageSize=100")
echo "Nombre d'unités : $(echo "$CATALOGUE" | jq '.items | length')"
UNIT_ID=$(echo "$CATALOGUE" | jq -r '.items[] | select(.name == "Fantassin") | .id')
[ -n "$UNIT_ID" ] || erreur "Fantassin introuvable dans le catalogue"
echo "Fantassin : id $UNIT_ID, $(echo "$CATALOGUE" | jq -r '.items[] | select(.name == "Fantassin") | "attaque \(.attack), prix \(.price)"')"

titre "3. Inscription et connexion"
api POST /auth/register "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" 201 > /dev/null
TOKEN=$(api POST /auth/login "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" 200 | jq -r '.accessToken')
[ -n "$TOKEN" ] && [ "$TOKEN" != "null" ] || erreur "pas de jeton reçu"
echo "Joueur : $EMAIL"
echo "Jeton reçu (${#TOKEN} caractères)"

titre "4. Profil (auth/me)"
api GET /auth/me | jq -c '.'

titre "5. Ajout de 10 Fantassins au panier"
api POST /cart/items "{\"unitId\":\"$UNIT_ID\",\"qty\":10}" 200 > /dev/null
api GET /cart | jq -c '.'

titre "6. Validation du panier (checkout)"
api POST /cart/checkout '{}' 202 | jq -c '.'

titre "7. Attente de la commande"
COMMANDE=$(attendre_commande)
echo "$COMMANDE" | jq -c '{id, status, total}'
[ "$(echo "$COMMANDE" | jq -r '.status')" = "DELIVERED" ] || erreur "la commande devrait être DELIVERED"

titre "8. Inventaire après achat"
api GET /inventory/me | jq -c '{gold, attackPower, units}'

titre "9. Territoires"
TERRITOIRES=$(api GET /territories)
echo "Nombre de territoires : $(echo "$TERRITOIRES" | jq '.items | length')"
TERRITOIRE_ID=$(echo "$TERRITOIRES" | jq -r '.items[] | select(.name == "Colline 304") | .id')
[ -n "$TERRITOIRE_ID" ] || erreur "Colline 304 introuvable"
echo "Cible : Colline 304 (id $TERRITOIRE_ID)"

titre "10. Mission d'attaque"
MISSION=$(api POST /missions "{\"territoryId\":\"$TERRITOIRE_ID\"}" 201)
echo "$MISSION" | jq -c '{success, roll, losses, loot}'
echo "$MISSION" | jq -r '.report'

titre "11. État du joueur"
api GET /players/me | jq -c '{turn, attacksLeft, incomePerTurn, territoires: (.territories | length)}'

titre "12. Fin de tour"
GOLD_AVANT=$(api GET /inventory/me | jq -r '.gold')
api POST /turns/end '' | jq -c '.'

titre "13. Or après la fin de tour"
sleep 1
GOLD_APRES=$(api GET /inventory/me | jq -r '.gold')
echo "Or avant : $GOLD_AVANT, après : $GOLD_APRES"

titre "14. Cas d'échec : paiement refusé"
api POST /cart/items "{\"unitId\":\"$UNIT_ID\",\"qty\":1}" 200 > /dev/null
api POST /cart/checkout '{"simulate":"fail"}' 202 > /dev/null
COMMANDE=$(attendre_commande)
echo "$COMMANDE" | jq -c '{status, reason}'
[ "$(echo "$COMMANDE" | jq -r '.status')" = "CANCELLED" ] || erreur "la commande devrait être CANCELLED"

titre "15. Résumé des commandes"
api GET /orders/me/summary | jq -c '.'

titre "16. Événements Redis"
echo "Nombre d'événements : $(docker compose exec -T redis redis-cli XLEN polyshop:events)"
echo "Derniers types :"
docker compose exec -T redis redis-cli XREVRANGE polyshop:events + - COUNT 10 \
  | grep -E '^[a-z]+\.[a-z_]+' | sed 's/^/  /'

echo
echo "Démo terminée : tout s'est bien passé."
