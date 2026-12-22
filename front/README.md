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

- `/connexion` : écran titre, connexion et inscription
- `/carte` : carte des territoires (SVG), fiche du territoire, chance de victoire, assaut avec écran de bataille
- `/recrutement` : caserne (catalogue des unités) et ordre de réquisition (le panier, validation de la commande)
- `/armee` : état-major (trésor, forces armées, territoires tenus, registre des commandes)
- `/rapports` : rapports de bataille (historique des missions)

Une barre en haut affiche l'or, la puissance, le tour, les attaques restantes et le revenu, avec le bouton « Fin du tour ».

Les pages Arsenal, Panier et Polyvian demandent d'être connecté. La carte est publique.
