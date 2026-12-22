# Cart

Service panier. Chaque utilisateur a un panier ouvert (`OPEN`). Quand il valide, le panier passe en `CHECKED_OUT`.

## Règles
- Toutes les routes demandent un JWT, le propriétaire du panier est le `sub` du jeton.
- Pour ajouter une unité, on appelle armory (`GET /api/v1/units/:id`) pour copier le nom et le prix.
- Appel armory : timeout et nouvelles tentatives (`HTTP_TIMEOUT_MS`, `HTTP_RETRIES`), voir `src/infrastructure/http/fetch-with-retry.ts`.
- Unité inconnue : 404. Armory injoignable : 503. Panier vide au checkout : 409.

## Routes
- `GET /api/v1/cart`
- `POST /api/v1/cart/items` avec `{ unitId, qty }`
- `DELETE /api/v1/cart/items/:unitId`
- `POST /api/v1/cart/checkout` avec `{ simulate?: "fail" }` (202)
- `/health`, `/ready`, `/docs`
- `/metrics` expose les métriques Prometheus (non routé par la gateway, lu directement par Prometheus).

## Événements
Publié dans le stream Redis `EVENTS_STREAM` : `cart.checked_out`.
Payload : `{ cartId, userId, items: [{ unitId, qty, price }], total, simulate? }`.
Si Redis échoue, le panier reste validé et l'erreur est loguée.

## Lancer
```
cp .env.example .env
npm install
npx prisma db push
npm run dev
npm test
```
