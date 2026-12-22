# 0002 - Une base de données par service

## Contexte
Chaque service possède ses propres données. Il faut décider comment les
héberger sur un ordinateur portable sans le surcharger.

## Décision
Nous utilisons un seul conteneur `postgres:17-alpine`. Le script
`infra/postgres/init.sql` crée une base par service (auth, armory, cart,
inventory, payment, mission). Chaque service ne connaît que sa variable
`DATABASE_URL` et ne lit jamais la base d'un autre.

## Alternatives écartées
- Un conteneur Postgres par service : isolation plus forte, mais 6 conteneurs
  de plus, trop lourd pour un portable.
- Une base partagée par tous les services : il suffit alors de faire une
  jointure entre services, ce qui crée un couplage fort sur les tables.

## Conséquences
- Un seul serveur à démarrer, peu de mémoire utilisée.
- Les services s'échangent des données uniquement par l'API ou par événement.
- Si le serveur Postgres tombe, tous les services sont touchés.
