# 0001 - Découpage en services

## Contexte
Polyvian est un jeu de stratégie au tour par tour. Le sujet demande une
architecture en micro-services derrière une seule porte d'entrée. Il faut
découper le projet selon les différents domaines métier (contextes).

## Décision
Nous avons 7 services, un par contexte :
- gateway : nginx, seul point d'entrée, il route vers les autres services ;
- auth : le compte (inscription, connexion, jeton JWT) ;
- armory : le catalogue des unités (attaque, prix) ;
- cart : le panier et la validation de l'achat ;
- inventory : le service central, avec les commandes, l'or et les unités
  possédées ;
- payment : le paiement, qui respecte le contrat de l'Annexe B pour pouvoir
  être remplacé par celui d'un autre groupe ;
- mission : le jeu (territoires, attaques, tours).

## Alternatives écartées
- Un seul service (monolithe) : plus simple, mais ce n'est pas le but du TP.
- Un service par table ou par fonction (par exemple un service "commande"
  séparé) : trop de services pour une petite équipe.

## Conséquences
- Chaque service a son code, ses tests et son Dockerfile.
- Les services communiquent par HTTP (appels directs) et par des événements.
- Il y a plus de configuration (compose, variables d'environnement) qu'avec
  un monolithe.
