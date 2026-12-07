# kokpit-backend

API Express et TypeScript du projet Kokpit, avec Prisma et PostgreSQL. Les règles de l'équipe (architecture, nommage, imports, tests) sont dans `.claude/rules/`.

## Arborescence

À mettre à jour à chaque fois que le repo évolue (nouveau dossier, fichier déplacé ou supprimé).

```
kokpit-backend/
├── CLAUDE.md          # ce fichier
├── .claude/
│   ├── settings.json  # config Claude Code du projet (hooks)
│   ├── agents/        # agents du projet
│   ├── hooks/         # scripts des hooks (lint.sh au Stop)
│   ├── rules/         # règles de l'équipe
│   └── skills/        # skills du projet
├── docs/
│   ├── TECH.md                    # stack technique
│   ├── testing-strategy.md        # doctrine de test
│   └── workflow-ticket-backend.md # workflow d'un ticket
├── prisma/
│   ├── migrations/    # migrations SQL générées par Prisma
│   └── schema.prisma  # schéma de la base (modèles de Better Auth)
├── src/
│   ├── index.ts       # démarrage du serveur
│   ├── app.ts         # assemblage de l'app Express
│   ├── config/        # configuration (env, infos du package, origines autorisées)
│   ├── middlewares/   # CORS, 404, gestion d'erreur, ApiError, validateBody, requireSession
│   ├── routes/        # déclaration des routes
│   ├── controllers/   # handlers
│   ├── services/      # logique métier
│   ├── repositories/  # accès aux données (clients Prisma et Better Auth)
│   └── types/         # contrat de l'API partagé avec le front
├── testing/           # inventaires et scénarios de smoke par ticket
├── .env.example       # variables d'environnement attendues
├── eslint.config.js   # config du linter (imports en @/)
├── package.json
├── pnpm-lock.yaml
├── prisma.config.ts   # config du CLI Prisma
├── pnpm-workspace.yaml
├── tsconfig.json
└── vitest.config.ts   # config des tests (alias @/)
```
