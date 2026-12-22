# Polyvian - front

Petit front Vue 3 (Vite + vue-router) pour utiliser l'API Polyvian via la gateway.

## Lancer

```
npm install
npm run dev
```

Le site est alors sur http://localhost:5173.

## Configuration

L'adresse de l'API se règle avec la variable `VITE_API_URL` (voir `.env.example`).
Par défaut : `http://localhost:8080/api/v1`.

## Docker

Le front a un `Dockerfile` : Vite construit le site, puis nginx le sert. `docker compose up` construit l'image et le site est sur http://localhost:5173. `VITE_API_URL` est un argument de build (il est écrit dans le site au moment du build, pas au lancement).

## Pages

- `/connexion` : connexion et inscription
- `/arsenal` : catalogue des unités, ajout au panier
- `/panier` : panier et validation de la commande
- `/polyvian` : or, unités possédées, commandes
- `/carte` : carte des territoires, attaques, fin du tour

Les pages Arsenal, Panier et Polyvian demandent d'être connecté. La carte est publique.
