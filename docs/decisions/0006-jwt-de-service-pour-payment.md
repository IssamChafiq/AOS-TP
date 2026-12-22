# 0006 - JWT de service pour appeler payment

## Contexte
Le service payment exige un jeton JWT (contrat de l'Annexe B). Mais inventory
traite un événement : il n'y a pas de requête d'un utilisateur, donc pas de
jeton à transmettre.

## Décision
Inventory signe lui-même un JWT court : `sub` est l'identifiant du joueur, le
rôle est `user`, la durée est de 5 minutes. Il utilise le même secret et le
même issuer que le service auth. Payment reste exactement conforme à l'Annexe B
et voit le bon propriétaire du paiement.

## Alternatives écartées
- Une clé d'API entre les services : le contrat de payment ne la prévoit pas,
  et un autre groupe ne la comprendrait pas.
- Payment sans authentification : il ne respecterait plus le contrat et
  n'importe qui pourrait créer des paiements.

## Conséquences
- Le secret JWT est partagé entre auth et inventory.
- Un paiement d'un autre groupe fonctionne sans changement.
- Le jeton ne vit que 5 minutes, le risque est limité.
