# 🎟️ PromoCode

PromoCode est une application web pour générer des lots de codes de réduction uniques (pourcentage ou montant fixe), avec export CSV. *(English version: [README.en.md](README.en.md))*

- **100 % côté client** : pas de backend, pas de compte. Les codes générés sont stockés dans le `localStorage` du navigateur.
- **Génération fiable** : longueur, préfixe, quantité et jeu de caractères configurables, avec option pour éviter les caractères ambigus (`0`/`O`, `1`/`I`/`L`), unicité garantie au sein d'un même lot.
- **Pattern ou code exemple** : au lieu d'une longueur aléatoire, on peut décrire la forme du code avec un pattern (`AAAA-9999`) ou coller un code existant (`SAVE-2026`) dont la structure sera reproduite.
- **Bilingue** : interface disponible en français et en anglais (`/fr`, `/en`).

## Stack technique

- [Next.js](https://nextjs.org) (App Router, Turbopack) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com) pour le style
- [next-intl](https://next-intl.dev) pour l'internationalisation
- [Vitest](https://vitest.dev) pour les tests unitaires

## Démarrage

```bash
npm install
npm run dev
```

L'application tourne en local sur **http://localhost:3200** (port dédié pour éviter les conflits avec d'autres projets).

## Tests

```bash
npm test        # exécute la suite Vitest une fois
npm run test:watch
```

Les tests couvrent la logique de génération des codes (`src/lib/promoCode.ts`) : format, unicité sur un lot, jeu de caractères sans ambiguïté, génération par pattern/exemple, validation des valeurs de réduction et des dates d'expiration, export CSV.

## Build

```bash
npm run build
npm run start   # sert aussi sur le port 3200
```

## Fonctionnement

1. Renseigner le préfixe (optionnel), le type de réduction (pourcentage ou montant fixe) et sa valeur.
2. Choisir le nombre de codes à générer, puis leur forme : soit une longueur aléatoire, soit un pattern/exemple de code (avec aperçu en direct), et une date d'expiration optionnelle.
3. Cliquer sur **Générer** : les codes sont ajoutés en haut de la liste, mis en évidence brièvement, et sauvegardés dans le navigateur.
4. Copier un code individuellement, le supprimer, ou exporter tout le lot en CSV.

Toutes les données restent dans le navigateur : vider le stockage local ou changer de navigateur/appareil repart de zéro.

## Déploiement

L'application est déployée sur [Vercel](https://vercel.com).

## Licence

© 2026 Riadh MNASRI. Tous droits réservés.
