# vendor

Ce dossier sert à mettre le code d'un autre groupe, par exemple son service
de paiement. Son contenu n'est pas versionné (voir `.gitignore`), seul ce
fichier est gardé.

## Utilisation

1. Copier le dépôt de l'autre groupe dans `vendor/<groupe>-payment`.
2. Changer le chemin `build` dans `compose.swap.yml`.
3. Lancer la stack avec les deux fichiers :

```
docker compose -f compose.yml -f compose.swap.yml up -d --build
```

Le service doit respecter le contrat de l'Annexe B, écouter sur le port 3000
et exposer `/health`. Le script `scripts/demo.sh` permet ensuite de vérifier
que tout fonctionne avec ce nouveau paiement.
