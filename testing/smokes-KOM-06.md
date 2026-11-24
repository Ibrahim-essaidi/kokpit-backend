# Smokes · KOM-06 · Authentification · backend

> Ces scénarios sont écrits **avant** l'implémentation (test-first) mais s'exécutent **après**, serveur lancé sur la vraie base. Ils suivent les paquets et l'ordre de `testing/inventaire-KOM-06.md`.

## Mise en place commune

Les commandes sont écrites pour **Git Bash** (dans PowerShell, `curl` est un alias d'`Invoke-WebRequest` et les guillemets du JSON ne passent pas tels quels).

```bash
# Préfixe des routes Better Auth. /api/auth est le basePath par défaut de Better Auth :
# à ajuster si le montage dans routes/ en choisit un autre.
AUTH_URL=http://localhost:3000/api/auth
ORIGIN=http://localhost:5173
JAR=./smoke-cookies.txt
# Suffixe unique pour pouvoir relancer les smokes sans tomber sur un email déjà pris.
RUN=$(date +%s)
```

Lancer le serveur avec `pnpm dev`. Si une route répond **404** au lieu du résultat attendu, ce n'est pas un échec de la règle : le handler Better Auth n'est pas monté (ou pas sous `AUTH_URL`). Si elle répond **403** avec une erreur d'origine, `http://localhost:5173` manque dans `trustedOrigins`.

Le contrat (`src/types/apiContract.ts`) fixe le `code` et la forme `{ code, message }`, pas le statut HTTP des erreurs métier. Pour celles-ci, le résultat attendu est donc « un 4xx, jamais un 5xx » plus le `code` exact.

### Paquet 1 : Cas nominaux : création, connexion, déconnexion

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM8 | 🔴 | Un signup valide crée le compte et pose une session que `/get-session` retrouve | Signup depuis l'origine du front, puis `/get-session` avec le cookie reçu |
| RM12 | 🔴 | Un signin valide pose une session réelle, retrouvée par `/get-session` | Signin avec le compte de RM8, puis `/get-session` |
| RM5 | 🔴 | Après `/sign-out`, `/get-session` renvoie `null` | Signout avec le cookie de RM12, puis `/get-session` |

---

#### RM8 : signup valide, connecté automatiquement

> ✅ **Ce qu'on vérifie :**
> - Un signup avec un prénom, un email non utilisé et un mot de passe valide crée le compte et connecte l'utilisateur : la requête suivante, avec le cookie reçu, retrouve la session.
> - Se teste à la main parce que c'est Better Auth qui crée le compte et pose le cookie, et que le réglage cross-origin (CORS `credentials: true`, `trustedOrigins`, cookie Lax par défaut) décide si la session tient. Le mocker reviendrait à mocker ce qu'on teste.

**Préconditions** : serveur lancé, variables de la mise en place définies, aucun compte avec `smoke-$RUN@x.com`.

**Étapes**

1. Signup depuis l'origine du front, cookies enregistrés dans `$JAR` :
   ```bash
   rm -f "$JAR"
   curl -i -c "$JAR" -X POST "$AUTH_URL/sign-up/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\"smoke-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```
2. Lire la session avec le cookie reçu :
   ```bash
   curl -i -b "$JAR" "$AUTH_URL/get-session" -H "Origin: $ORIGIN"
   ```

**Résultat attendu**

- Étape 1 : `200`. En-têtes `Access-Control-Allow-Origin: http://localhost:5173` et `Access-Control-Allow-Credentials: true`. Un `Set-Cookie` de session Better Auth (`better-auth.session_token=…`) avec `SameSite=Lax`.
- Étape 2 : `200`, corps avec `user.name` = `"Marc"` et `user.email` = `"smoke-$RUN@x.com"` (forme `SessionUser` du contrat : `id`, `name`, `email`). Pas `null`.

- [ ] RM8 exécuté et conforme

---

#### RM12 : signin valide, connecté

> ✅ **Ce qu'on vérifie :**
> - Un signin avec un email et un mot de passe corrects pose une session réelle, retrouvée par `/get-session`.
> - Même raison que RM8 : c'est le comportement réel de Better Auth et du réglage cross-origin qui est en jeu.

**Préconditions** : RM8 exécuté (le compte `smoke-$RUN@x.com` existe, même shell pour garder `$RUN`).

**Étapes**

1. Signin avec un pot de cookies vide (pour ne pas réutiliser la session de RM8) :
   ```bash
   rm -f "$JAR"
   curl -i -c "$JAR" -X POST "$AUTH_URL/sign-in/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"email\":\"smoke-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```
2. Lire la session :
   ```bash
   curl -i -b "$JAR" "$AUTH_URL/get-session" -H "Origin: $ORIGIN"
   ```

**Résultat attendu**

- Étape 1 : `200`, mêmes en-têtes CORS que RM8, un `Set-Cookie` de session en `SameSite=Lax`.
- Étape 2 : `200`, `user.email` = `"smoke-$RUN@x.com"`, `user.name` = `"Marc"`.

- [ ] RM12 exécuté et conforme

---

#### RM5 : signout, session fermée

> ✅ **Ce qu'on vérifie :**
> - Après `/sign-out`, la session est fermée : `/get-session` renvoie `null`.
> - Se teste à la main parce que la fermeture de session est faite par Better Auth, sans logique à nous à isoler.

**Préconditions** : RM12 exécuté, `$JAR` contient le cookie de session du signin.

**Étapes**

1. Signout avec le cookie, en mettant à jour `$JAR` avec la réponse :
   ```bash
   curl -i -b "$JAR" -c "$JAR" -X POST "$AUTH_URL/sign-out" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" -d "{}"
   ```
2. Lire la session :
   ```bash
   curl -i -b "$JAR" "$AUTH_URL/get-session" -H "Origin: $ORIGIN"
   ```

**Résultat attendu**

- Étape 1 : `200`, un `Set-Cookie` qui vide le cookie de session (valeur vide ou `Max-Age=0`).
- Étape 2 : `200`, corps `null` (le `Session` du contrat vaut `null` quand personne n'est connecté).

- [ ] RM5 exécuté et conforme

### Paquet 2 : Valeurs refusées

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM10 | 🟢 | Email mal formé, mot de passe < 8 ou > 128 refusés en `VALIDATION_ERROR` | Aucun smoke, couvert en unitaire |
| RM11 | 🟢 | Signup sans prénom refusé en `VALIDATION_ERROR` | Aucun smoke, couvert en unitaire |
| RM20 | 🟢 | Prénom d'espaces seulement refusé comme RM11 | Aucun smoke, couvert en unitaire |

### Paquet 3 : Unicité de l'email

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM9 | 🟠 | Signup avec un email déjà pris → `EMAIL_ALREADY_EXISTS`, jamais 500, un seul compte en base | Complément smoke : 2 signups avec le même email |
| RM21 | 🟠 | ` MARC@x.com ` refusé si `marc@x.com` existe, email stocké en minuscules | Complément smoke : signup en minuscules puis en majuscules avec espaces |

---

#### RM9 : email déjà utilisé, EMAIL_ALREADY_EXISTS

> ✅ **Ce qu'on vérifie :**
> - Un 2e signup avec un email déjà utilisé répond `EMAIL_ALREADY_EXISTS` (message « Un compte avec cet email existe déjà »), jamais 500, et aucun 2e compte n'est créé.
> - Le mapping est testé en unitaire, mais sur une forme d'erreur de Prisma et de Better Auth mockée. Ce smoke confirme que la vraie erreur de doublon est bien celle que le mapping reconnaît.

**Préconditions** : serveur lancé, variables de la mise en place définies.

**Étapes**

1. Créer le compte :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-up/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\"doublon-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```
2. Rejouer exactement la même commande.
3. Compter les comptes en base (Prisma Studio via `pnpm prisma studio`, table `user`, filtre sur l'email, ou en SQL) :
   ```sql
   SELECT count(*) FROM "user" WHERE email = 'doublon-<RUN>@x.com';
   ```

**Résultat attendu**

- Étape 1 : `200`.
- Étape 2 : un 4xx (jamais 5xx), corps exactement de la forme `{ "code": "EMAIL_ALREADY_EXISTS", "message": "Un compte avec cet email existe déjà" }`, sans champ brut de Better Auth (pas de `USER_ALREADY_EXISTS…` visible).
- Étape 3 : `1`.

- [ ] RM9 exécuté et conforme

---

#### RM21 : unicité insensible à la casse et aux espaces

> ✅ **Ce qu'on vérifie :**
> - Si `marc@x.com` existe, un signup avec ` MARC@x.com ` (majuscules, espaces autour) est refusé en `EMAIL_ALREADY_EXISTS`, et l'email stocké est en minuscules sans espaces.
> - La normalisation est testée en unitaire, mais le refus réel dépend de 2 choses hors de notre fonction : que la valeur normalisée soit bien celle transmise à Better Auth et stockée, et que la contrainte `UNIQUE` arbitre. Le smoke de RM9 utilise un email identique et ne couvre pas cette variante.

**Préconditions** : serveur lancé, variables de la mise en place définies.

**Étapes**

1. Créer le compte en minuscules :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-up/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\"marc-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```
2. Rejouer avec l'email en majuscules et entouré d'espaces :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-up/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"name\":\"Marc\",\"email\":\" MARC-$RUN@X.COM \",\"password\":\"motdepasse123\"}"
   ```
3. Lister les comptes qui correspondent, sans tenir compte de la casse :
   ```sql
   SELECT email FROM "user" WHERE lower(trim(email)) = 'marc-<RUN>@x.com';
   ```

**Résultat attendu**

- Étape 1 : `200`.
- Étape 2 : un 4xx (jamais 5xx), `{ "code": "EMAIL_ALREADY_EXISTS", "message": "Un compte avec cet email existe déjà" }`.
- Étape 3 : une seule ligne, `marc-<RUN>@x.com` en minuscules et sans espaces.

- [ ] RM21 exécuté et conforme

### Paquet 4 : Gestion des erreurs et pannes

| Règle | Inventaire | Ce qu'on vérifie | Scénario |
|---|---|---|---|
| RM13 | 🟠 | Signin avec un mot de passe faux ou un email inconnu → `INVALID_CREDENTIALS`, même message dans les 2 cas | Complément smoke : 2 signins ratés, réponses comparées |
| RM18, RM19 | 🟠 | Une panne ressort en `ApiError` `INTERNAL_ERROR` en français, jamais le corps brut | Complément smoke : base injoignable, puis signin |
| RM2 | 🟢 | Requête sans session sur une route protégée → 401 | Aucun smoke, couvert en unitaire |

---

#### RM13 : identifiants incorrects, INVALID_CREDENTIALS

> ✅ **Ce qu'on vérifie :**
> - Un signin avec un mot de passe faux et un signin avec un email inconnu répondent tous les 2 `INVALID_CREDENTIALS`, avec le même message : la réponse ne dit pas lequel des 2 est faux.
> - Le mapping est testé en unitaire, mais sur une forme d'erreur de Better Auth mockée. Ce smoke confirme la forme réelle.

**Préconditions** : un compte existe (celui de RM8, `smoke-$RUN@x.com`, ou n'importe quel compte connu).

**Étapes**

1. Mot de passe faux :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-in/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"email\":\"smoke-$RUN@x.com\",\"password\":\"mauvaismotdepasse\"}"
   ```
2. Email inconnu :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-in/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"email\":\"inconnu-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```

**Résultat attendu**

- Les 2 réponses : même statut 4xx (jamais 5xx), corps `{ "code": "INVALID_CREDENTIALS", "message": "…" }` avec un message en français **identique** dans les 2 cas, aucun `Set-Cookie` de session, aucun champ brut de Better Auth.

- [ ] RM13 exécuté et conforme

---

#### RM18, RM19 : panne, INTERNAL_ERROR distinct du métier

> ✅ **Ce qu'on vérifie :**
> - Quand la base est injoignable, un signin ressort en `ApiError` `{ "code": "INTERNAL_ERROR", "message": "…" }` avec un message en français, distinct des codes métier, jamais le corps brut de Better Auth ou de Prisma.
> - Le repli vers `INTERNAL_ERROR` est testé en unitaire, mais Better Auth peut renvoyer lui-même une réponse 500 au lieu de lever une erreur : que notre ré-emballage l'intercepte vraiment ne se voit qu'en panne réelle.

**Préconditions** : la base est sur Neon, on ne peut pas l'arrêter. Simuler la panne en lançant le serveur avec une base injoignable : arrêter `pnpm dev`, puis le relancer avec un `DATABASE_URL` qui pointe vers un port fermé, sans toucher au `.env` :
```bash
DATABASE_URL="postgresql://user:password@localhost:1/dbname" pnpm dev
```
Si le serveur refuse de démarrer sans base, le scénario ne peut pas s'exécuter tel quel : le noter dans la case.

**Étapes**

1. Signin :
   ```bash
   curl -i -X POST "$AUTH_URL/sign-in/email" \
     -H "Origin: $ORIGIN" -H "Content-Type: application/json" \
     -d "{\"email\":\"smoke-$RUN@x.com\",\"password\":\"motdepasse123\"}"
   ```
2. Relancer ensuite `pnpm dev` normalement.

**Résultat attendu**

- Étape 1 : un `500`, corps exactement de la forme `{ "code": "INTERNAL_ERROR", "message": "…" }`, message en français, et rien d'autre : pas de stack, pas de texte Prisma (`PrismaClientInitializationError`, `Can't reach database server`…), pas de corps Better Auth en anglais. Le code n'est pas `INVALID_CREDENTIALS` (la panne ne doit pas se faire passer pour une erreur d'identifiants). Si la réponse n'arrive pas en quelques secondes, c'est que le timeout n'est pas ré-emballé : à noter comme échec.

- [ ] RM18, RM19 exécuté et conforme
