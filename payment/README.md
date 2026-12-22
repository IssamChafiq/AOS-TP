# Payment

Service de paiement simulé. Il ne parle à aucune vraie banque.

## Règles
- Le résultat est déterministe : `SUCCEEDED` par défaut, `FAILED` si `simulate: "fail"`.
- Idempotent sur `(referenceId, userId)` : un deuxième appel renvoie le même paiement (200) sans nouvel événement.
- Toutes les routes demandent un JWT (le service ne crée pas de jeton).

## Routes
- `POST /api/v1/payments`
- `GET /api/v1/payments/:id` (propriétaire ou admin)
- `GET /api/v1/payments?referenceId=&page=&pageSize=`
- `/health`, `/ready`, `/docs`
- `/metrics` expose les métriques Prometheus (non routé par la gateway, lu directement par Prometheus).

## Événements
Publiés dans le stream Redis `EVENTS_STREAM` : `payment.succeeded` et `payment.failed`.
Payload : `{ paymentId, referenceId, userId, amountCents, reason? }`.
Si Redis échoue, le paiement reste enregistré et l'erreur est loguée.

## Lancer
```
cp .env.example .env
npm install
npx prisma db push
npm run dev
npm test
```
