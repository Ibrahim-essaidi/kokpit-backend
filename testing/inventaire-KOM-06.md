# Inventaire des tests · KOM-06 · Authentification · backend

Source : ticket KOM-06 (Notion), règles métier et contraintes techniques. Doctrine appliquée : `docs/testing-strategy.md`. Paquets et ordre repris du ticket.

### Paquet 1 : Cas nominaux : création, connexion, déconnexion

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM8 | Un signup valide crée vraiment le compte et pose une session que le front retrouve à la requête suivante (`/get-session` renvoie l'utilisateur) | 🔴 | C'est Better Auth qui crée le compte et pose le cookie, et la contrainte cross-origin (CORS `credentials: true`, `trustedOrigins`, cookie Lax par défaut) décide si la session tient. Le mocker reviendrait à mocker ce qu'on teste | Manuel (smoke), requête avec `Origin: http://localhost:5173`, puis `/get-session` avec le cookie reçu |
| RM12 | Un signin valide pose une session réelle, retrouvée par `/get-session` | 🔴 | Même raison que RM8 : comportement réel de Better Auth et du réglage cross-origin | Manuel (smoke) |
| RM5 | Après `/sign-out`, la session est fermée : `/get-session` renvoie `null` | 🔴 | La fermeture de session est faite par Better Auth, aucune logique à nous à isoler | Manuel (smoke) |

### Paquet 2 : Valeurs refusées

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM10 | Le schéma Zod refuse un email mal formé, un mot de passe < 8 et > 128 caractères, en `VALIDATION_ERROR` ; le minimum 8 vient d'une seule constante, aussi utilisée par la config Better Auth | 🟢 | Validation à nous, fonction pure. Le refus a lieu avant l'appel à Better Auth, donc aucun compte n'est créé | Unitaire, test-first |
| RM11 | Le schéma Zod refuse un signup sans prénom (`name` absent ou vide), en `VALIDATION_ERROR` | 🟢 | Validation à nous, fonction pure | Unitaire, test-first |
| RM20 | Le schéma Zod refuse un prénom fait seulement d'espaces (trim puis vide), avec la même réponse que RM11 | 🟢 | Le trim et le refus sont dans notre schéma | Unitaire, test-first |

### Paquet 3 : Unicité de l'email

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM9 | L'erreur de doublon (violation `UNIQUE` Prisma ou erreur « user already exists » de Better Auth) est convertie en `EMAIL_ALREADY_EXISTS`, jamais en 500 ; aucun 2e compte n'est créé | 🟠 | Le mapping est à nous, mais le test unitaire mocke la forme de l'erreur de Prisma et de Better Auth. La contrainte technique impose de ré-emballer ces erreurs, et aucun smoke ne confirme leur forme réelle | Unitaire (mapping) + smoke manuel |
| RM21 | Le schéma normalise l'email (trim + minuscules) avant contrôle d'unicité ; ` MARC@x.com ` est refusé si `marc@x.com` existe | 🟠 | La normalisation est à nous (unitaire), mais le refus réel dépend de 2 choses hors de notre fonction : que la valeur normalisée soit bien celle transmise à Better Auth et stockée, et que la contrainte `UNIQUE` arbitre. Le smoke de RM9 utilise un email identique et ne couvre pas cette variante | Unitaire (normalisation) + smoke manuel |

### Paquet 4 : Gestion des erreurs et pannes

| Règle | Ce qu'on vérifie | Testable unitaire ? | Pourquoi | Comment |
|---|---|---|---|---|
| RM13 | L'erreur de signin de Better Auth (email inconnu ou mot de passe faux) est convertie en `INVALID_CREDENTIALS`, avec le même message dans les 2 cas | 🟠 | Le mapping est à nous, mais il repose sur la forme de l'erreur de Better Auth, mockée en unitaire et confirmée par aucun smoke | Unitaire (mapping) + smoke manuel |
| RM18, RM19 | Toute erreur non reconnue ressort en `INTERNAL_ERROR` (`ApiError { code, message }`, message en français), distinct des codes métier, jamais le corps brut de Better Auth ou de Prisma | 🟠 | Le repli vers `INTERNAL_ERROR` est notre code (unitaire). Mais Better Auth peut renvoyer lui-même une réponse 500 au lieu de lever une erreur : que notre ré-emballage l'intercepte vraiment ne se voit qu'en panne réelle | Unitaire (repli) + smoke manuel |
| RM2 | Une requête sans session sur une route protégée reçoit 401 | 🟢 | La décision « session `null` → 401 » est dans notre middleware ; la lecture de session se mocke. La lecture réelle du cookie est déjà couverte par les smokes RM8 et RM12 | Unitaire, test-first |

## Points à signaler

- **RM2 et le contrat** : `src/types/apiContract.ts` ne définit aucun code `ApiError` pour un 401 (pas de `UNAUTHORIZED`). Le test unitaire de RM2 a besoin de savoir quel `code` attendre : à trancher avant d'écrire le test (ajout au contrat ou décision explicite).
- **Mot de passe à 8 caractères en 3 endroits** : la config Better Auth et le message d'erreur sont côté back (couverts par RM10). L'indication affichée avant validation est côté front, hors de ce ticket.
- **ESLint (imports en `@/`)** : contrainte d'outillage, pas une règle métier. Elle n'a pas de ligne dans l'inventaire : elle se vérifie en lançant le linter.

## Récap

**Test unitaire automatisé (→ `unit-test-writer`)**
- RM10 : schéma Zod, email mal formé, mot de passe < 8 et > 128, constante du minimum partagée avec la config Better Auth.
- RM11 : schéma Zod, prénom absent ou vide.
- RM20 : schéma Zod, prénom d'espaces seulement, même réponse que RM11.
- RM2 : middleware de route protégée, session `null` → 401.

**Couverture partielle 🟠 (unitaire + smoke manuel)**
- RM9 : unitaire sur le mapping doublon → `EMAIL_ALREADY_EXISTS`. Smoke à faire : signup 2 fois avec le même email, la 2e réponse est `EMAIL_ALREADY_EXISTS` (pas 500) et la base ne contient qu'un compte.
- RM21 : unitaire sur la normalisation trim + minuscules. Smoke à faire : signup `marc@x.com`, puis signup ` MARC@x.com `, refus en `EMAIL_ALREADY_EXISTS`, et l'email stocké est `marc@x.com`.
- RM13 : unitaire sur le mapping → `INVALID_CREDENTIALS`. Smoke à faire : signin avec un mot de passe faux, puis avec un email inconnu, même code et même message dans les 2 cas.
- RM18, RM19 : unitaire sur le repli → `INTERNAL_ERROR`. Smoke à faire : Postgres arrêté, signin, la réponse est une `ApiError` `INTERNAL_ERROR` en français, sans corps brut de Better Auth ou de Prisma.

**Vérification manuelle (→ `smoke-test-writer`)**
- RM8 : signup valide depuis l'origine `http://localhost:5173`, le cookie reçu permet à `/get-session` de renvoyer l'utilisateur (`name`, `email`).
- RM12 : signin valide depuis la même origine, puis `/get-session` renvoie l'utilisateur.
- RM5 : signout, puis `/get-session` renvoie `null`.
