# 0005 - Inventory remplace le service Order

## Contexte
Le sujet de base prévoit un service de commandes séparé. Dans notre jeu, une
commande débite de l'or et ajoute des unités au joueur.

## Décision
Il n'y a pas de service Order. Le service inventory est le service central :
- il garde les commandes (PENDING, puis PAID, puis DELIVERED, ou CANCELLED) ;
- il garde le portefeuille d'or du joueur ;
- il garde les unités possédées.

Débiter l'or et ajouter les unités se fait dans une seule transaction de base
de données. Le prix d'une unité est en pièces d'or. Pour le paiement,
`amountCents` est le total en or (1 pièce d'or = 1 unité du contrat).

## Alternatives écartées
- Un service Order séparé de l'inventaire : il faudrait coordonner deux services
  pour une seule action (or et unités ensemble), avec le risque d'un état
  incohérent.

## Conséquences
- La cohérence or / unités est garantie par la transaction.
- Inventory a plus de responsabilités que les autres services.
- Le service payment reçoit un montant en or, même si son contrat parle de
  centimes.
