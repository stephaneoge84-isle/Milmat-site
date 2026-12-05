# MILMAT OS — application web

Première fondation applicative de MILMAT OS, isolée dans `apps/web`.

## Prérequis

- Node.js 20.9 ou supérieur
- npm

## Démarrage local

Depuis ce dossier :

```bash
npm install
npm run dev
```

Ouvrir ensuite http://localhost:3000.

## Contrôles

```bash
npm run typecheck
npm run lint
npm run build
```

## Périmètre actuel

- Next.js App Router
- TypeScript strict
- Interface d'accueil de démonstration
- Authentification locale Better Auth en cours d'intégration (voir prisma/AUTHENTICATION.md)\n- Comptes créés par un administrateur MILMAT ; inscription publique désactivée
- Aucune base de données connectée
- Aucune donnée client réelle

Les modules affichés sont des espaces prévus, pas des fonctionnalités déjà opérationnelles.

## Base de données

Le schéma PostgreSQL est défini dans `prisma/schema.prisma`.
Voir `prisma/README.md` pour les principes de cloisonnement et les étapes
d'initialisation locale. Copier `.env.example` vers `.env` uniquement après
avoir créé une base locale ; ne jamais committer le fichier `.env`.

