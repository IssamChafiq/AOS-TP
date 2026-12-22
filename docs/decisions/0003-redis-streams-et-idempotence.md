# 0003 - Redis Streams et idempotence

## Contexte
Quand le panier est validé, inventory doit créer la commande, payer et livrer
les unités, sans que cart attende. Il faut un moyen d'envoyer des événements
qui ne se perdent pas si un service est arrêté.

## Décision
Nous utilisons un Redis Stream nommé `polyshop:events`.
- Chaque événement est une enveloppe `{id, type, occurredAt, requestId, payload}`.
- Le message est ajouté avec XADD, avec les champs `type` et `event` (l'enveloppe
  en JSON).
- Le service inventory lit avec un groupe de consommateurs. Il fait XACK
  seulement après avoir traité le message. Si le traitement échoue, le message
  reste en attente (pending).
- Une table `processed_events(eventId)` garde les événements déjà traités, pour
  ne pas les traiter deux fois.
- L'événement est marqué juste après le traitement. Si le service s'arrête entre
  les deux, le message peut être rejoué : nous acceptons ce petit risque.

## Alternatives écartées
- RabbitMQ ou Kafka : plus complets, mais plus lourds à installer et à
  expliquer pour ce projet.
- Pub/sub Redis : pas de stockage ni d'acquittement, un événement est perdu si
  personne n'écoute.

## Conséquences
- Un service arrêté retrouve ses messages au redémarrage.
- Les consommateurs doivent être idempotents.
- Le stream grossit : nous ne le nettoyons pas dans ce projet.
