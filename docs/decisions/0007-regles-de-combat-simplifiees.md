# 0007 - Règles de combat simplifiées

## Contexte
Il faut des règles de jeu simples, faciles à tester et à expliquer.

## Décision
- La puissance d'attaque est la somme de `qty * attack` sur toutes les unités.
- Un jet (`roll`) est tiré entre 0,8 et 1,2. Le hasard est injecté dans le
  code, donc les tests donnent un résultat connu.
- L'attaque réussit si `puissance * roll >= défense`.
- Pertes : 10 % des unités (arrondi vers le bas) en cas de victoire, 30 %
  (arrondi vers le haut) en cas de défaite.
- En cas de victoire, le joueur prend le butin du territoire.
- Si le territoire appartient à un autre joueur, on utilise quand même la défense
  du territoire. Les unités du défenseur sont ignorées.
- Un tour permet `ATTACKS_PER_TURN` attaques (2 par défaut). Finir le tour donne
  `BASE_INCOME` (100 par défaut) plus le revenu des territoires. Deux fins de tour
  doivent être séparées d'au moins `TURN_MIN_SECONDS` secondes (30 par défaut).

## Alternatives écartées
- Simuler un vrai combat avec les unités du défenseur : trop long à écrire pour
  le projet.
- Un combat sans hasard : le jeu serait trop prévisible.

## Conséquences
- La fonction de combat est pure et facile à tester.
- Les règles se règlent avec les variables d'environnement.
- Défendre n'apporte rien au joueur propriétaire d'un territoire.
