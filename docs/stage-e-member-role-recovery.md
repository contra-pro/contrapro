# Régression E2 des affectations de rôles

Le 5 décembre 2026 UTC, le propriétaire a confirmé la désignation réelle de `Signataire synthétique E2 01` sur `ContratPro E2 TEST 01`. SmartRentSign a affiché « Opération enregistrée », Owner, Actif et Signataire autorisé. Le postcheck confirme un reçu et un audit de désignation, la conservation de l’empreinte de sécurité hors E2 et l’absence d’abonnement et de trial. La révision est passée de 0 à 2. Le rôle `dev_acceptance_operator_v1` et les permissions `billing.manage`, `billing.view`, `contracts.deliver`, `sheets.manage` et `sheets.view` ont disparu des affectations du fondateur. **E2 et le trial sont bloqués.**

## Cause confirmée par les reçus réels

La branche `member-role` du RPC déployé `public.contratpro_a1(text,text)` efface toutes les affectations ordinaires du membre dans l’agence, puis assigne le seul rôle choisi. Le choix d’Owner peut donc retirer une habilitation indépendante même si Owner était déjà attribué. L’interface historique envoie cette action dès le changement de sélection. Une séquence comportant une sélection d’Owner et une désignation produit exactement la perte de droits et deux incréments. La branche de désignation positive ajoute l’affectation `authorized_signer`. Elle conserve les autres affectations et incrémente une seule fois, comme chaque mutation réelle dans ce groupe de branches. Une répétition avec le même identifiant et la même entrée retourne le reçu existant. Le postcheck historique de désignation filtre ses compteurs sur `signer-grant` et ne compte donc pas un éventuel `member-role`.

Le propriétaire a confirmé `member-role` avec sélection d’Owner et transition 0 → 1, puis `signer-grant` avec `enabled=true` et transition 1 → 2. Chaque reçu correspond à un audit. Le résultat établit l’enchaînement des actions, sans identifier le geste précis qui a déclenché la sélection. La définition unique du rôle additif et ses cinq permissions subsistent. Le rattachement du signataire est actif et conforme, avec les deux rôles et les deux permissions restantes. L’historique contient 31 entrées, 0031 est absent et l’autorité de remplacement est disponible. L’empreinte A1 est `4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be`. L’empreinte de sécurité hors E2 est `1b3969125b31531493297a8b2f9efb41c36c57f415c6e021bc5058e5862f7614`. Aucun abonnement ni trial. Conserver le JSON de [la requête de rapprochement](../supabase/verification/stage-e-member-role-incident.readonly.sql) comme preuve avant intervention.

## Portée du correctif

| Parcours | Comportement et garantie |
| --- | --- |
| Désignation et retrait explicite du signataire | Le RPC d’origine ajoute ou retire uniquement `authorized_signer`. Le retrait continue d’annuler les sessions de signature ouvertes du membre dans cette agence. |
| Affectation de rôle | Une action distincte `member-role-set` exige un ajout ou un retrait explicite d’un seul rôle de l’agence. Le formulaire attend une soumission. L’ancien serveur SQL refuse la nouvelle action. Le SQL corrigé refuse toute nouvelle requête historique `member-role` et conserve la lecture de son reçu idempotent déjà enregistré. |
| Désactivation et réactivation du membre | Le parcours conserve les rôles ordinaires, désactive l’autorisation de signer et retire aussi son affectation `authorized_signer`. La réactivation laisse la signature désactivée jusqu’à une nouvelle désignation autorisée. |
| Modification de la définition d’un rôle | `role-save` remplace les permissions du seul rôle édité. Cette modification s’applique à ses membres et est distincte des affectations. Owner, `authorized_signer` et l’ajout générique de `contracts.sign` restent protégés. |

Le correctif conserve le JWT canonique, la vérification HMAC, la portée d’agence, RLS, le verrou de transaction par agence, le verrou de ligne et la comparaison de révision. Le dernier propriétaire actif reste protégé. La révision reste stable lorsqu’une demande valide ne modifie pas le rôle choisi. Une demande répétée avec le même identifiant et la même entrée conserve son résultat. Une réutilisation avec une autre entrée ou une révision dépassée est refusée.

Les 18 tests de l’espace Opérations, la suite SQL A1 en mémoire, TypeScript, ESLint ciblé et la vérification syntaxique de la requête en lecture seule passent. La suite reproduit la perte de rôle avec l’ancien RPC, applique le candidat 0031 sur des données synthétiques, puis teste la restauration, les deux sens de l’affectation, le rejeu, la révision périmée, le dernier Owner et les refus interagences. Le test de concurrence porte sur deux demandes fondées sur la même révision. La contention entre sessions PostgreSQL et la capacité DDL du projet Supabase restent à vérifier dans leur environnement réel.

## Arrêt réel de 0031 v1 et reprise proposée

Le propriétaire a signalé `P0001 / 0031_EXACT_ADAPTATION_ANCHOR_MISMATCH` à la ligne 70 du bloc `DO` sur [0031 v1](../supabase/migration-candidates/sql-editor-0031-team-roles/20261205003100_preserve_member_roles.sql), SHA-256 `b2fc306bf617e35092ab934c6d8936196f467decc2930827bb89d09127213079`. Aucun rejeu. L’erreur intervient après la vérification du SHA-256 du corps d’origine normalisé en LF. Le corps utilisé par la fixture et le corps distant normalisé ont donc la même empreinte. L’ancre `member_role_replacement` est la seule entrée sur deux lignes, le `DELETE` des rôles ordinaires suivi de l’`INSERT`. La v1 normalise la définition lue dans `pg_proc`, mais compare l’ancre dollar-quotée telle que reçue. Envoyer la v1 en CRLF reproduit exactement l’erreur et la ligne 70 sur la fixture PostgreSQL. Les cinq autres ancres restent présentes et le même bloc accepté en LF atteint l’étape suivante. Les octets de la requête distante n’ont pas été capturés.

Le `RAISE` précède le changement temporaire d’autorité, le DDL et l’écriture dans l’historique. Le postcheck réel confirme `0031_STOP_RECONCILE_NO_REPLAY`, `history_rows=31`, `fix_history_recorded=false`, `founder_revision=2` et l’empreinte d’origine `4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be`. Tous les contrôles de préservation et de sécurité sont vrais, sans abonnement ni trial. Le propriétaire confirme l’absence de nouvelle mutation et autorise l’application de la v2 au SHA-256 ci-dessous sur le projet de développement actuel.

La [v2](../supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql) normalise uniquement `CRLF` vers `LF` sur chaque ancre et remplacement. Toute ancre absente ou dupliquée arrête toujours l’exécution, avec le nom de l’ancre et son nombre d’occurrences. Les deux empreintes de corps, les six remplacements métier, les contrôles d’autorité et la même version d’historique sont conservés. SHA-256 du fichier v2 `974952169421c197f0b8f144420160fa041783b5c0cb932bc6479d3aa4baccee`.

La suite PostgreSQL embarquée vérifie l’échec exact de v1 et son rollback, identifie l’unique ancre incompatible, exécute v2 en LF avec rollback et en CRLF jusqu’au commit, puis vérifie l’historique exact et le SHA-256 du corps corrigé. Un changement d’ancre et un changement dans le corps produit déclenchent toujours leurs gardes respectives avant mutation. Les scénarios de préservation des rôles, d’idempotence et d’isolation restent verts. Ces exécutions synthétiques ne produisent pas de preuve de commit sur le projet Supabase.

### Exécution 0031 close

Le propriétaire a confirmé le postcheck réel de la v2 avec `0031_POSTCHECK_PASSED_ROLE_REPAIR_PENDING`, 32 versions, l’empreinte A1 attendue et les 16 contrôles de sécurité et de préservation vrais. Révision 2, Owner et signataire conservés. Quatre utilisateurs Auth, un bucket, zéro objet, aucun abonnement ni trial. Les commandes de copie SQL plus bas documentent l’exécution passée. Passer à la bascule du formulaire.

1. Le rapprochement de la v1 est clos. Le premier bloc PowerShell ci-dessous vérifie le SHA-256 de la v2 et copie le fichier.
2. Dans le [SQL Editor du projet de développement](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/sql/new), ouvrir une nouvelle requête sous `postgres`. Exécuter le fichier complet une seule fois, de `BEGIN` à `COMMIT`. Le remplacement du RPC et l’enregistrement de `20261205003100` restent atomiques.
3. Après exécution, relancer uniquement le postcheck indépendant. Attendre `0031_POSTCHECK_PASSED_ROLE_REPAIR_PENDING`, `passed=true`, 32 versions exactes, l’empreinte A1 corrigée `b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a`, la révision 2 et les contrôles de préservation. Le postcheck contrôle les dépendances JWT, les ACL et RLS. L’exécution authentifiée reste à vérifier après mise en service. En cas d’erreur ou d’ambiguïté, arrêter les mutations et rapprocher le résultat en lecture seule.
4. Après postcheck PASS et autorisation de mise en service, compiler une fois hors du répertoire du runtime actif avec les valeurs Auth publiques du profil vérifié. Préserver l’artefact de récupération actif et conserver le tunnel. Vérifier le `BUILD_ID`, la copie des ressources et la disponibilité de l’interface FR/AR avant l’action métier suivante. Ne pas utiliser le sélecteur historique pour réparer l’affectation.
5. Avec le fondateur E2 authentifié et l’agence sélectionnée côté serveur, recharger l’écran Équipe et retrouver son adhésion active. Vérifier Owner, Signataire autorisé, la révision 2 et l’absence du rôle additif. Sur sa ligne, choisir « Opérateur acceptation TEST UNIQUEMENT » (`dev_acceptance_operator_v1`), sélectionner « Ajouter ce rôle », puis cliquer une seule fois sur « Enregistrer ». Utiliser la soumission métier pour produire un reçu et un audit. Aucune nouvelle désignation du signataire.
6. Relire la [requête de rapprochement](../supabase/verification/stage-e-member-role-incident.readonly.sql) après la réparation. Attendre un seul nouveau `member-role-set` positif pour le rôle choisi, un audit correspondant et la révision 3. Les rôles attendus sont `authorized_signer`, `dev_acceptance_operator_v1` et `owner`. Les sept permissions attendues sont `agency.manage`, `billing.manage`, `billing.view`, `contracts.deliver`, `contracts.sign`, `sheets.manage` et `sheets.view`. Le signataire reste actif avec son libellé d’origine. L’empreinte hors E2 et les compteurs de trial restent inchangés. Vérifier ensuite les droits du JWT fondateur par les parcours de lecture métier et le refus d’accès interagences, sans déclencher d’envoi, d’export ni de paiement.
7. Demander une autorisation distincte pour le trial technique de 14 jours à 0 MAD après validation des droits effectifs. Reprendre les 14 groupes de la [campagne E0–E11](stage-e-managed-acceptance-plan.md).

### Copie vérifiée pour SQL Editor

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
function Copy-Verified0031Sql([string]$Path, [string]$Sha256) {
    $resolved = (Resolve-Path -LiteralPath $Path -ErrorAction Stop).Path
    if ((Get-FileHash -LiteralPath $resolved -Algorithm SHA256 -ErrorAction Stop).Hash -ine $Sha256) {
        throw 'Empreinte inattendue. Arrêter avant toute exécution SQL.'
    }
    Set-Clipboard -Value ([IO.File]::ReadAllText($resolved)) -ErrorAction Stop
}
Copy-Verified0031Sql 'supabase\migration-candidates\sql-editor-0031-team-roles-v2\20261205003100_preserve_member_roles.sql' '974952169421c197f0b8f144420160fa041783b5c0cb932bc6479d3aa4baccee'
```

Coller et exécuter la v2 dans SQL Editor. Après le résultat de cette tentative, copier le postcheck en lecture seule dans le même PowerShell et l’exécuter dans une requête séparée. En cas d’échec ou de résultat ambigu, ce postcheck sert uniquement à rapprocher l’état réel avant toute autre mutation.

```powershell
Copy-Verified0031Sql 'supabase\verification\stage-e-0031-postcheck.readonly.sql' 'f8ae5b3017fa2fcded81baec9868a2d2720f71b64deee0c9cba341def31d991c'
```

## Bascule du formulaire et restauration

Le build unique webpack `etoXCqd-JKQhVpB35aQW8` a réussi avec TypeScript et 13 pages statiques. L’artefact séparé `.next-srs-team-roles-dev` correspond au `BUILD_ID` standalone. Les 118 ressources JavaScript sont présentes, les références des écrans concernés se résolvent et la paire Auth publique validée est intégrée. L’empreinte de l’artefact de récupération actif est restée identique pendant le build. Les correctifs de récupération, PKCE et du relais sont conservés. Les 18 tests Opérations et les 11 tests du lanceur Node et du relais passent. La bascule effective reste à confirmer.

1. Ouvrir un **nouveau PowerShell 7 privé** et exécuter le bloc ci-dessous. Attendre `TEAM_ROLES_STATIC_COPY_VERIFIED JavaScript=118` et l’invite. Faire alors Ctrl+C dans le **terminal SmartRentSign actif uniquement**. Laisser le tunnel Cloudflare en service. Confirmer avec Entrée dans le nouveau terminal et laisser ce terminal ouvert après `Ready`.

   ```powershell
   & 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\start-recovery.ps1' `
       -TeamRoles -ExpectedBuildId 'etoXCqd-JKQhVpB35aQW8'
   ```

2. Depuis un autre PowerShell, vérifier les écoutes `127.0.0.1` sur 3000, 3001 et 3010, puis les deux ressources statiques encodées et les redirections Access des routes Équipe FR/AR. Attendre `TEAM_ROLES_HTTPS_VERIFIED`. Le test ne déclenche ni connexion Supabase Auth, ni demande de récupération.

   ```powershell
   Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
   Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000,3001,3010 |
       Sort-Object LocalPort | Select-Object LocalAddress,LocalPort,OwningProcess
   & 'C:\Program Files\nodejs\node.exe' '.\scripts\stage-e-grouped\check-team-roles-live.mjs' 'etoXCqd-JKQhVpB35aQW8'
   if ($LASTEXITCODE -ne 0) { throw 'Vérification HTTPS non concluante. Arrêter avant la restauration.' }
   ```

3. Ouvrir [Équipe](https://dev.smartrentsign.com/fr/app/team) avec la session du fondateur E2. Confirmer l’agence `ContratPro E2 TEST 01`, puis la ligne active Owner et « Signataire synthétique E2 01 ». Dans l’onglet Réseau du navigateur, filtrer `operations-action` pour conserver le résultat authentifié. Sur cette seule ligne choisir « Opérateur acceptation TEST UNIQUEMENT », puis « Ajouter ce rôle », et cliquer une seule fois sur « Enregistrer ». Attendre « Opération enregistrée ». En cas d’erreur ou d’ambiguïté, établir l’état par lecture avant toute autre action.
4. Dans la réponse au `member-role-set`, vérifier `ok=true` et `value.revision=3`. Dans la réponse au `team` qui suit automatiquement, vérifier `value.canManage=true`. Sur le membre fondateur, vérifier `revision=3`, `state=active`, `signer=true` et `eligible=true`. Sous `value.roles`, vérifier que les rôles assignés Owner et `dev_acceptance_operator_v1` portent respectivement `agency.manage` et les cinq permissions additives. Le RPC calcule `eligible` à partir du droit `contracts.sign`, de l’identité active et de la désignation active. Cette réponse réutilise le JWT réel du fondateur dans l’agence sélectionnée. Communiquer seulement les booléens, la révision et les clés de permission. La campagne vérifiera ensuite les fonctions métier associées.
5. Exécuter la [lecture ciblée de l’incident et de la restauration](../supabase/verification/stage-e-member-role-incident.readonly.sql). Attendre les trois rôles et sept permissions, une seule transition `member-role-set` 2 → 3 avec son audit, les deux anciens reçus et audits conservés, la même empreinte hors E2 `1b3969125b31531493297a8b2f9efb41c36c57f415c6e021bc5058e5862f7614`, aucun abonnement et aucun trial. Après ces preuves, préparer la demande distincte d’activation du plan technique `contratpro_dev_acceptance_v1` au prix de 0 MAD pour 14 jours.

## Restauration réelle close · lecture JWT restante

Le propriétaire confirme le build actif `etoXCqd-JKQhVpB35aQW8` et `TEAM_ROLES_HTTPS_VERIFIED` avec deux ressources encodées, Access FR/AR et les ports 3000, 3001 et 3010 exclusivement sur `127.0.0.1`. Les deux rôles ordinaires figurent ensemble sur la ligne du fondateur, avec le signataire toujours autorisé. Le postcheck réel confirme 32 versions, 0031 enregistrée, une agence cible, un fondateur actif, le signataire activé au nom attendu, zéro abonnement et zéro trial. Le `member-role-set` sur Owner a produit une révision 2 → 2 avec un audit. L’ajout du rôle additif a produit une révision 2 → 3 avec son propre audit.

Les trois rôles sont `authorized_signer`, `dev_acceptance_operator_v1` et `owner`. Les sept permissions sont `agency.manage`, `billing.manage`, `billing.view`, `contracts.deliver`, `contracts.sign`, `sheets.manage` et `sheets.view`. Le SHA-256 A1 est `b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a`. Le SHA-256 de sécurité hors E2 est inchangé à `1b3969125b31531493297a8b2f9efb41c36c57f415c6e021bc5058e5862f7614`. La restauration est close.

Pour la preuve effective sous JWT réel, réutiliser uniquement le résultat `team` déjà chargé après la restauration. Dans le navigateur, l’aperçu Réseau de ce résultat doit montrer `ok=true`, `canManage=true`, le fondateur actif, la révision 3, `signer=true`, `eligible=true` et les définitions de rôles assignées. La combinaison de `canManage`, `eligible` et des cinq permissions du rôle additif vérifie la projection authentifiée des sept droits. Si la trace n’est plus présente, lire l’écran Équipe encore ouvert. La ligne du fondateur doit afficher « Actif · Disponible pour signer ». Dans « Créer ou modifier un rôle », sélectionner le rôle additif dans le menu de définition et lire les cinq autorisations déjà cochées. Cette sélection est locale. Ne pas soumettre le formulaire, recharger la page, ni cliquer sur Actualiser. Le RPC `team` peut expirer des invitations pendantes si appelé de nouveau. Communiquer uniquement les booléens et clés attendus. Les parcours métier et les refus interagences restent couverts par la campagne d’acceptation.

Après le PASS JWT et une autorisation distincte, l’action prévue se fait dans [Facturation](https://dev.smartrentsign.com/fr/app/billing), sur le fondateur et la seule agence `ContratPro E2 TEST 01`. Sélectionner le plan existant `contratpro_dev_acceptance_v1` version 1, vérifier 0 MAD, 14 jours et les quotas finis déjà approuvés, puis cliquer une fois sur « Démarrer l’essai configuré ». Attendre un seul abonnement `trialing`, une seule entrée d’historique d’essai, la date de fin à 14 jours et aucun paiement. En cas de résultat ambigu, constater l’état avant toute autre action. Les 14 groupes E0–E11 restent au programme et les effets fournisseurs conservent leurs propres autorisations.

## Trial technique autorisé · exécution en attente

**PASS JWT selon le critère manuel convenu.** Dans la session authentifiée du fondateur E2, le propriétaire a confirmé le rôle `Opérateur acceptation TEST UNIQUEMENT` avec « Gérer l’abonnement SaaS », « Consulter la facturation SaaS », « Gérer la livraison des contrats », « Gérer Google Sheets » et « Consulter la synchronisation ». Le maintien d’Owner avec les contrôles du propriétaire et le membre actif disponible pour signer couvrent `agency.manage` et `contracts.sign` dans la projection Équipe. La lecture SQL indépendante confirme les sept clés, les trois rôles et la révision 3. La preuve est l’observation UI authentifiée et le postcheck SQL. Aucune réponse Réseau n’a été relevée.

Le propriétaire autorise un démarrage unique sur `ContratPro E2 TEST 01`, catalogue `contratpro_dev_acceptance_v1` v1, 14 jours et 0 MAD. Dans la session du fondateur, vérifier le nom d’agence dans [Facturation](https://dev.smartrentsign.com/fr/app/billing) et l’état « Aucun abonnement ». La carte attendue est « ContratPro — acceptation technique uniquement · Version 1 » avec `0 MAD`, 14 jours d’essai et des quotas finis. Cliquer une seule fois sur « Démarrer l’essai configuré » sur cette carte. Arrêter si l’agence, la carte ou l’état ne correspond pas. L’autre bouton « Demander l’abonnement » est hors périmètre.

Dans une nouvelle requête du [SQL Editor du projet de développement](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/sql/new), exécuter le [postcheck indépendant](../supabase/verification/stage-e-trial-postcheck.readonly.sql) complet. Il utilise une transaction `REPEATABLE READ READ ONLY`, des délais bornés et un `ROLLBACK`. Attendre `E2_TRIAL_POSTCHECK_PASSED`, `passed=true`, `state=trialing`, tous les contrôles vrais, un abonnement, une entrée d’historique, un reçu et un audit de démarrage rattachés au fondateur, zéro paiement et la fin d’essai exactement 14 jours après le début. Si l’interface signale un échec ou si la réponse est ambiguë, utiliser ce même postcheck pour établir l’état. Un état incomplet ou `E2_TRIAL_NO_COMMIT_OBSERVED_NO_RETRY` impose un arrêt avant toute autre tentative.

```powershell
$e2TrialSql = 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-trial-postcheck.readonly.sql'
if ((Get-FileHash -LiteralPath $e2TrialSql -Algorithm SHA256 -ErrorAction Stop).Hash -ine '1b07ed4338544fc4e85c8b66d2e1a13fa23c4e289fac43f0cbd00a306e3aaf83') {
    throw 'Empreinte inattendue. Arrêter avant exécution dans SQL Editor.'
}
Set-Clipboard -Value ([IO.File]::ReadAllText($e2TrialSql)) -ErrorAction Stop
```

Le parseur SQL et PostgreSQL embarqué ont validé la transaction en lecture seule et les cas absence, état incomplet, essai conforme et dérive de plan, durée, acteur ou paiement. La fixture de paiement d’une autre agence reste hors du résultat E2.

Après preuve de l’essai, reprendre les scénarios métier dans l’ordre E0–E11, avec les budgets de fixtures précédemment convenus. Garder les autorisations distinctes des envois réels, de l’OAuth, des workers et de la seconde agence. La préparation et le contrôle SQL hors ligne établissent la procédure. Le résultat réel du trial reste à constater.

### Activation réelle close

Le propriétaire a confirmé `E2_TRIAL_POSTCHECK_PASSED`, `passed=true`, `state=trialing` et les huit contrôles vrais. Le postcheck constate un abonnement, une ligne d’historique, un reçu et un audit, avec zéro paiement. La période court du `2026-12-05T23:57:27.521929+00:00` au `2026-12-19T23:57:27.521929+00:00`. Le démarrage et son postcheck sont clos. La prochaine étape est le [premier dossier client E3](stage-e-managed-acceptance-plan.md#next-action).
