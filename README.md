# Kasa

Application de location de logements entre particuliers : connexion, liste et fiche des logements, favoris, messagerie avec les hôtes et ajout d'un logement.

Ce dépôt est le front-end, réalisé avec Next.js (App Router) pour un projet OpenClassrooms. Il fonctionne de deux façons :

- **avec le backend** [kasa-backend](https://github.com/BloomingMadao/kasa-backend) (API Express + SQLite) ;
- **sans backend**, avec des données de démonstration en mémoire (mode « mock »), pratique en local sans lancer le backend.

> Site en ligne : [kasa-zeta-nine.vercel.app](https://kasa-zeta-nine.vercel.app) (front sur Vercel)
>
> API en ligne : [kasa-backend-jwrm.onrender.com](https://kasa-backend-jwrm.onrender.com/docs.html) (backend sur Render, avec la documentation de l'API)
>
> English version: see [English](#english).

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Lancer le projet](#lancer-le-projet)
- [Scripts](#scripts)
- [Tests](#tests)
- [Storybook](#storybook)
- [Architecture](#architecture)
- [Accessibilité et SEO](#accessibilité-et-seo)
- [Déploiement (Vercel et Render)](#déploiement-vercel-et-render)
- [English](#english)

## Fonctionnalités

| Page | Accès | Contenu |
| --- | --- | --- |
| `/login` | Visiteur | Connexion |
| `/signin` | Visiteur | Inscription (le compte créé est un compte propriétaire) |
| `/homepage` | Connecté | Liste des logements, ajout aux favoris |
| `/property/[slug]` | Connecté | Fiche d'un logement : photos, description, équipements, catégories, hôte et sa note, contact de l'hôte |
| `/property/add` | Connecté | Ajout d'un logement, avec l'envoi des photos |
| `/favorites` | Connecté | Logements favoris |
| `/messaging` | Connecté | Messagerie avec les hôtes |
| `/about` | Tout le monde | À propos de Kasa |

- Un visiteur qui ouvre une page réservée est envoyé vers `/login`. Un utilisateur connecté qui ouvre `/login` ou `/signin` est envoyé vers `/homepage` (`proxy.ts`).
- `/` redirige vers `/homepage`. Une adresse inconnue affiche la page 404 (un visiteur non connecté est d'abord envoyé vers `/login`, comme pour toute page réservée).
- Les **favoris** et la **messagerie** sont enregistrés dans le navigateur (localStorage, une liste par compte) : le backend n'a pas de messagerie, et le backlog demande un stockage local des favoris. La clé de chaque compte est une empreinte de son email (`accountStorageId` dans `app/lib/api.ts`), pas son id : le backend sur Render redonne les mêmes ids après chaque remise à zéro de sa base, et un nouveau compte retrouvait les favoris et les messages d'un ancien.
- Ajout d'un logement : si le « Nom de l'hôte » est celui du compte, le compte est l'hôte du logement. Une nouvelle « Photo de profil » devient alors la photo du compte (`PATCH /api/users/:id`). Avec un autre nom, le backend retrouve ou crée cet hôte.
- Les photos d'un logement sont envoyées une par une, dans l'ordre choisi : le backend les renvoie triées par heure d'arrivée.
- Avant d'ajouter un logement (page et formulaire), le site vérifie que le compte de la session existe encore dans le backend (`ensureSessionAccount`, `GET /api/users/:id`). Après une remise à zéro de la base de Render, le cookie reste valide : sans cette vérification, l'ajout échouait toujours (« Une erreur est survenue »), ou le logement partait au nouveau compte qui a reçu le même id. Le visiteur est renvoyé vers la connexion (« Votre session a expiré »).
- La messagerie d'un nouveau compte est vide : on écrit à un hôte avec « Contacter l'hôte » sur la fiche d'un logement. En mode mock, elle commence avec 5 conversations de démonstration.
- `/debug` est une page « bac à sable » pour essayer les composants avec `pnpm dev`. Elle ne fait pas partie du site : en production elle affiche la page 404, et elle n'est pas indexée (`robots.txt`).

## Technologies

- **Next.js 16** (App Router, Server Components, Server Actions, Route Handlers, `proxy.ts`, Turbopack) et **React 19**
- **TypeScript 5**
- **Tailwind CSS 4**
- **SVGR** : les icônes de `public/Icons` sont des composants React, leur couleur change en CSS
- **Vitest 5**, **React Testing Library** et **jsdom** : tests unitaires
- **Storybook 11** (`@storybook/nextjs-vite`) avec les addons Docs, Accessibility (axe) et Vitest (Playwright, Chromium)
- **ESLint 9** (`eslint-config-next`) et **JSDoc**
- **pnpm 12**

## Prérequis

- **Node.js 22.12 ou plus récent** (Vitest 5 demande au moins 22.12, le backend au moins 22.9)
- **pnpm 12** : voir [pnpm.io/installation](https://pnpm.io/installation). La version utilisée est fixée par le champ `packageManager` de `package.json`.
- Pour utiliser le backend : le dépôt [kasa-backend](https://github.com/BloomingMadao/kasa-backend), et npm (installé avec Node.js)

## Installation

```bash
git clone https://github.com/BloomingMadao/kasa.git
cd kasa
pnpm install
```

Créez ensuite le fichier `.env.local` à partir du modèle :

```bash
# macOS / Linux
cp .env.local.example .env.local

# Windows PowerShell
copy .env.local.example .env.local
```

`.env.local` est ignoré par Git : ne le committez jamais.

## Variables d'environnement

À définir dans `.env.local` en local, ou dans les réglages du projet sur Vercel. Next.js ne lit `.env.local` qu'au démarrage : relancez `pnpm dev` après un changement.

| Variable | Sans valeur | Rôle |
| --- | --- | --- |
| `USE_MOCK` | backend | `true` : données de démonstration en mémoire, aucun backend nécessaire. Autre valeur : le backend à l'adresse `URL_API` |
| `URL_API` | `http://localhost:8000` | Adresse du backend (seulement si `USE_MOCK` ne vaut pas `true`) |
| `MOCK_DELAY_MS` | `2000` | Délai de chaque réponse du mock, en millisecondes, pour voir les chargements. Mettez `0` avant une mesure Lighthouse |
| `SITE_URL` | adresse Vercel, sinon `http://localhost:3000` | Adresse du site, sans « / » final : liens de `sitemap.xml` et de `robots.txt` |

## Lancer le projet

### Sans backend (mode mock)

1. Dans `.env.local` : `USE_MOCK=true`
2. Lancez `pnpm dev`, puis ouvrez [http://localhost:3000](http://localhost:3000).

Les données reprennent celles du backend (les 20 logements et leurs 12 hôtes), plus 2 logements de démonstration et 3 comptes pour se connecter :

| Email | Rôle |
| --- | --- |
| `owner@kasa.fr` | Propriétaire : peut ajouter un logement |
| `client@kasa.fr` | Voyageur : l'ajout d'un logement est refusé |
| `admin@kasa.fr` | Administrateur |

Le mot de passe de ces comptes est la constante `MOCK_PASSWORD` de `app/lib/mock-data.ts`.

Tout ce qui change pendant que l'application tourne (inscription, nouveau logement, photos envoyées) reste en mémoire et disparaît quand le serveur redémarre.

### Avec le backend

Le backend écoute sur le port 3000 par défaut, comme Next.js : lancez-le sur un autre port, par exemple 8000.

1. Récupérez le backend et installez ses dépendances :
   ```bash
   git clone https://github.com/BloomingMadao/kasa-backend.git
   cd kasa-backend
   npm install
   ```
   Puis, dans ce dossier :
   - créez un fichier `.env` (ignoré par Git) qui contient :
     ```
     PORT=8000
     JWT_SECRET=un-secret-de-votre-choix
     ```
   - lancez-le : `npm start`. L'API répond sur [http://localhost:8000](http://localhost:8000), sa documentation est sur [http://localhost:8000/docs.html](http://localhost:8000/docs.html).
2. Dans le `.env.local` de ce projet : `USE_MOCK=false` et `URL_API=http://localhost:8000`
3. Lancez `pnpm dev`, puis ouvrez [http://localhost:3000](http://localhost:3000).

La base du backend ne contient aucun compte au départ : créez-en un avec la page d'inscription (`/signin`).

### Version de production en local

```bash
pnpm build
pnpm start
```

Avec `MOCK_DELAY_MS=0` pour mesurer le site avec Lighthouse.

Avec le backend local (`USE_MOCK=false`, `URL_API=http://localhost:8000`), les photos envoyées s'affichent aussi dans cette version : `next.config.ts` autorise alors `next/image` à lire les images d'une adresse locale (voir `isLocalBackend`).

## Scripts

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | Serveur de développement : [http://localhost:3000](http://localhost:3000) |
| `pnpm build` | Build de production (vérifie aussi les types TypeScript) |
| `pnpm start` | Lance le build de production |
| `pnpm lint` | ESLint |
| `pnpm test` | Tests unitaires |
| `pnpm test:watch` | Tests unitaires, relancés à chaque modification |
| `pnpm storybook` | Storybook : [http://localhost:6006](http://localhost:6006) |
| `pnpm build-storybook` | Version statique de Storybook, dans `storybook-static/` |
| `pnpm test-storybook` | Toutes les stories testées dans Chromium |

## Tests

### Tests unitaires : `pnpm test`

222 tests (Vitest, React Testing Library, jsdom). Chaque fichier de test est à côté du fichier qu'il teste (`Composant.test.tsx`, `actions.test.ts`…). Ils couvrent :

- les Server Actions (connexion, inscription, ajout d'un logement) et leurs messages d'erreur ;
- les appels au backend (`api.ts`) : envoi du token, logement introuvable, backend arrêté, session expirée ;
- les routes d'envoi et d'affichage des images, et les redirections de `proxy.ts` ;
- les composants : formulaires, favoris, galerie, messagerie, hôte… ;
- le SEO : `sitemap.xml`, `robots.txt` et les données structurées.

### Tests des stories : `pnpm test-storybook`

Les 80 stories de Storybook sont lancées comme des tests, dans un vrai navigateur (Chromium, avec l'addon Vitest de Storybook). Chaque story doit s'afficher sans erreur, sa fonction `play` (les interactions) doit réussir, et axe ne doit trouver aucun problème d'accessibilité.

La première fois, installez Chromium :

```bash
pnpm exec playwright install chromium
```

## Storybook

`pnpm storybook` ouvre le catalogue des composants sur [http://localhost:6006](http://localhost:6006). Chaque composant y est affiché seul, avec ses variantes, en mobile (390 px) ou desktop (1440 px).

- Les stories sont rangées par thème : Design system, Mise en page, Logements, Messagerie, Formulaires.
- La page « Docs » de chaque composant décrit ses props à partir de leurs commentaires JSDoc.
- Le panneau « Accessibility » vérifie chaque story avec axe.
- Les Server Actions sont remplacées par des fonctions factices (`app/lib/__mocks__/actions.ts`) : les formulaires fonctionnent sans serveur.

## Architecture

```
app/
├── (auth)/              connexion et inscription (sans en-tête, avec pied de page)
├── (protected)/         pages avec en-tête et pied de page
│   ├── homepage/
│   ├── property/[slug]/ fiche d'un logement
│   ├── property/add/    ajout d'un logement
│   ├── favorites/
│   ├── messaging/
│   └── about/
├── api/
│   ├── upload/                 envoi d'une image
│   └── mock-uploads/[name]/    images envoyées en mode mock
├── components/          un dossier par composant : .tsx, .test.tsx, .stories.tsx
├── context/             FavoritesContext (favoris partagés par toutes les pages)
├── lib/
│   ├── api.ts           seul accès aux données : mock ou backend selon USE_MOCK
│   ├── mock-api.ts      les routes du backend utilisées par le site, imitées
│   ├── mock-data.ts     les données de démonstration
│   ├── actions.ts       Server Actions des formulaires
│   └── …                types, validation, messages, données structurées
├── layout.tsx  not-found.tsx  sitemap.ts  robots.ts
proxy.ts                 redirections selon la connexion
public/Icons/            icônes SVG (composants React avec SVGR)
public/image/            logos et images
.storybook/              configuration de Storybook
```

Choix principaux :

- **Données** : les pages appellent uniquement `app/lib/api.ts`, qui choisit entre le mock et le backend. Le mock renvoie exactement ce que renvoie le backend (mêmes données, codes HTTP et messages d'erreur) : passer de l'un à l'autre ne change rien dans les pages.
- **Rendu** : les pages sont des Server Components, qui chargent les données sur le serveur. Seuls les éléments interactifs (formulaires, favoris, messagerie, menu mobile…) sont des Client Components.
- **Connexion** : le token JWT du backend est gardé dans un cookie `httpOnly` (le JavaScript du navigateur ne peut pas le lire). `proxy.ts` vérifie sa présence avant chaque page ; le backend vérifie le token lui-même à chaque appel.
- **Formulaires** : Server Actions avec `useActionState`. Les champs sont vérifiés sur le serveur, les erreurs s'affichent en français, et ce qui a été saisi reste dans les champs.
- **Images** : `next/image` pour toutes les photos. Les photos d'un nouveau logement passent par la route `app/api/upload`, car une Server Action n'accepte pas plus de 1 Mo.

## Accessibilité et SEO

- **Accessibilité** : HTML sémantique (`header`, `nav`, `main`, `footer`), un label pour chaque champ, messages d'erreur lus par les lecteurs d'écran (`role="alert"`), navigation au clavier, contrastes vérifiés et textes de 11 px au minimum. Vérifié avec axe (aucune erreur), WAVE et Lighthouse (score Accessibilité de 100 sur les pages mesurées), et dans Storybook pour chaque composant.
- **SEO** : titre et description sur chaque page (et pour chaque logement), `lang="fr"`, `sitemap.xml` et `robots.txt`, données structurées schema.org en JSON-LD (l'organisation Kasa sur `/about`, chaque logement et son prix sur sa fiche).

## Déploiement (Vercel et Render)

Le front est déployé sur Vercel et le backend sur Render, avec leurs offres gratuites.

### Backend (Render)

Service web créé à partir du dépôt [kasa-backend](https://github.com/BloomingMadao/kasa-backend), sans modifier son code :

| Réglage | Valeur |
| --- | --- |
| Branche | `main` |
| Build Command | `npm ci --build-from-source=sqlite3` |
| Start Command | `npm start` |
| Variable d'environnement | `JWT_SECRET` : une valeur longue et aléatoire |

- `--build-from-source=sqlite3` : Render compile `sqlite3` sur sa propre machine. Le binaire précompilé de `sqlite3` 6 demande une version de la bibliothèque C (`GLIBC_2.38`) que Render n'a pas : sans cette option, le serveur s'arrête dès le démarrage.
- Render fournit `PORT` et met `NODE_ENV=production`.
- Sans `JWT_SECRET`, le backend signe les tokens avec une valeur par défaut connue de tous : n'importe qui pourrait en fabriquer un.

### Front (Vercel)

Variables d'environnement à définir dans Vercel, avant le premier build :

```
USE_MOCK=false
URL_API=https://kasa-backend-jwrm.onrender.com
```

- `URL_API` doit exister au moment du build : `next.config.ts` la lit pour autoriser `next/image` à afficher les photos envoyées au backend.
- Région des fonctions (Settings → Functions) : la même que celle du backend sur Render, pour que les appels à l'API restent rapides.
- `SITE_URL` est facultatif : sans lui, l'adresse de production de Vercel est utilisée.
- Aucun réglage pour pnpm : Vercel lance pnpm 10 (d'après la version du `pnpm-lock.yaml`), qui passe tout seul à la version du champ `packageManager` (pnpm 12).

### Limites de l'offre gratuite de Render

- Le backend s'endort après 15 minutes sans requête et met environ une minute à se réveiller : pendant ce temps, la première page attend.
- Son disque n'est pas conservé : à chaque mise en veille ou redéploiement, la base revient aux 20 logements de départ. Les comptes, les logements ajoutés et les photos envoyées disparaissent.
- Les favoris et les messages sont enregistrés dans le navigateur : ils ne dépendent pas du backend.

## English

Kasa is a holiday rental web app: log in, browse the properties and their details, save favorites, message the hosts and add a property. This repository is the front-end, built with Next.js (App Router) for an OpenClassrooms project. It runs either with the [kasa-backend](https://github.com/BloomingMadao/kasa-backend) API (Express + SQLite), or without any backend, using demo data kept in memory ("mock" mode).

Online: the [site](https://kasa-zeta-nine.vercel.app) (front-end on Vercel) and the [API](https://kasa-backend-jwrm.onrender.com/docs.html) (backend on Render, with the API documentation).

### Features

- **Log in / sign up** (`/login`, `/signin`): a new account is an owner account.
- **Properties** (`/homepage`, `/property/[slug]`): list of properties, then the details of one property (pictures, description, amenities, categories, host and rating, contact the host).
- **Add a property** (`/property/add`), with picture upload.
- **Favorites** (`/favorites`) and **messaging** (`/messaging`): saved in the browser (localStorage, one list per account, keyed by a hash of the account's email: the Render backend gives the same ids again after each reset of its database). A new account starts with an empty messaging: the user writes to a host with "Contacter l'hôte" on a property page. In mock mode, it starts with 5 demo conversations.
- **About** (`/about`): the only page open to everyone. The other pages send visitors to `/login` (`proxy.ts`).

### Tech stack

Next.js 16 (App Router, Server Components, Server Actions, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, SVGR, Vitest 5 with React Testing Library, Storybook 11 (Docs, Accessibility and Vitest addons), ESLint 9, pnpm 12.

### Getting started

Requirements: Node.js 22.12 or later, and [pnpm 12](https://pnpm.io/installation).

```bash
git clone https://github.com/BloomingMadao/kasa.git
cd kasa
pnpm install
cp .env.local.example .env.local   # Windows PowerShell: copy .env.local.example .env.local
pnpm dev                           # http://localhost:3000
```

**Without a backend (mock mode)**: set `USE_MOCK=true` in `.env.local`. Three demo accounts can log in: `owner@kasa.fr` (owner), `client@kasa.fr` (traveler) and `admin@kasa.fr` (admin). Their password is the `MOCK_PASSWORD` constant in `app/lib/mock-data.ts`. Changes made while the app runs are lost when the server restarts.

**With the backend**: the backend listens on port 3000 by default, like Next.js, so run it on port 8000.

```bash
git clone https://github.com/BloomingMadao/kasa-backend.git
cd kasa-backend
npm install
```

Create a `.env` file there with `PORT=8000` and `JWT_SECRET=<your secret>`, then run `npm start` (API documentation: http://localhost:8000/docs.html). In this project's `.env.local`, set `USE_MOCK=false` and `URL_API=http://localhost:8000`. The backend database has no account at first: sign up on `/signin`.

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `USE_MOCK` | backend | `true`: demo data in memory, no backend needed |
| `URL_API` | `http://localhost:8000` | Address of the backend |
| `MOCK_DELAY_MS` | `2000` | Delay of each mock response, in milliseconds (`0` before a Lighthouse audit) |
| `SITE_URL` | Vercel address, else `http://localhost:3000` | Address used by `sitemap.xml` and `robots.txt` |

### Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build, then run it |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests (222 tests) |
| `pnpm test:watch` | Unit tests, run again on every change |
| `pnpm storybook` | Storybook on http://localhost:6006 |
| `pnpm build-storybook` | Static Storybook in `storybook-static/` |
| `pnpm test-storybook` | The 80 stories tested in Chromium: render, interactions and accessibility (axe). First run `pnpm exec playwright install chromium` |

### Deployment

The front-end is deployed on Vercel, and the [kasa-backend](https://github.com/BloomingMadao/kasa-backend) API on Render, both on free plans, without changing the backend's code.

- **Render** (backend): build command `npm ci --build-from-source=sqlite3` (Render compiles `sqlite3` itself: the prebuilt binary of `sqlite3` 6 needs `GLIBC_2.38`, which Render doesn't have), start command `npm start`, and a long random `JWT_SECRET`.
- **Vercel** (front-end): `USE_MOCK=false` and `URL_API=https://kasa-backend-jwrm.onrender.com`, set before the first build (`next.config.ts` reads `URL_API` to allow the backend's pictures). The functions run in the same region as the backend.
- **Free plan limits**: the backend sleeps after 15 minutes without requests and takes about a minute to wake up. Its disk isn't kept: on each sleep or redeploy, the database goes back to the 20 starting properties (accounts, new properties and uploaded pictures are lost). Favorites and messages stay in the browser.
