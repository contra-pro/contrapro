# ContratPro — mot de passe du seul compte Auth Admin dédié

2026-11-30 UTC. **Paquet préparé localement, aucune requête distante ni mutation exécutée.** Le propriétaire autorise sur le principe le changement du mot de passe du compte indépendant déjà créé, mais demande la validation de cette procédure avant exécution. La connexion suivante est une opération séparée, explicitement autorisée, sans enrôlement MFA.

Paquet séparé : `scripts/stage-e-admin-password-v1/`, manifest SHA-256 `5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf`,50 bindings. V2 SHA`a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f` et ses36 bindings conservés byte-for-byte. Aucun nouveau framework, dépendance, migration ou adaptation de l'application.

## 1. Motif et portée exacte

Le propriétaire confirme dans les logs distants existants : HTTP400/invalid_credentials sur POST /token à2026-11-30T11:42:49Z. Compte dédié existant, e-mail confirmé, provider email, non banni, last_sign_in_at null. Ce diagnostic affine la capture `attempt-522381c29d3a4e72a62802f3658ebc1c`, dont l'erreur V2 masquait le code Auth. Le code400 ne prouve pas à lui seul que le mot de passe était incorrect ; le changement est une décision propriétaire explicite, pas une conclusion fabriquée sur l'ancien secret.

Ce compte est **le nouveau compte indépendant dédié**, pas le fondateur E2 ni un ancien compte dont la récupération a été annulée. Aucun autre compte créé/supprimé/modifié ; aucun mail recover/invite/OTP, aucun reset SQL d'encrypted_password, aucune lecture de hash de mot de passe, aucun changement Auth config/permissions/MFA/flags/serveur. La mise à jour utilise uniquement l'API officielle installée :

```javascript
await client.auth.admin.updateUserById(targetUuid, { password: newPassword });
```

Contrat vérifié dans le SDK officiel local @supabase/auth-js/@supabase/supabase-js2.119.0 : getUserById fait GET `/auth/v1/admin/users/{uuid}`, updateUserById fait PUT sur ce même chemin avec les seuls attributs fournis ; listFactors fait GET du sous-chemin factors. Le SDK installé est également exercé par un vrai appel de méthode avec fetch synthétique injecté. **Aucune consultation web ni requête Supabase n'est faite dans cette préparation.** Aucun retour `user`, en-tête ou corps HTTP brut n'est imprimé.

## 2. Autorité, identité et préconditions avant toute écriture

- Projet figé `gllsiklbvqpxzucvkehw`, origine HTTPSAPI `https://gllsiklbvqpxzucvkehw.supabase.co`, redirects refusés. Aucune origine libre ni autre projet accepté. La route SQL read-only, CA/hostname vérifiés, login/session/version et Node épinglés sont repris de V2. Le login SQL postgres est administratif/non least-privilege : son usage ici se limite à des transactions READ ONLY/ROLLBACK et doit être reconnu par le propriétaire ; aucun GRANT ou configuration durable.
- L'API Auth Admin exige une **autorité backend existante du même projet**, saisie masquée. Préférer une clé API secret existante compatible ; le format legacy service_role est accepté avec ref/role/expiration cohérents. Pas de clé publishable/anon ni de JWT normal du compte cible à la place de cette autorité. Aucune clé demandée dans le chat, découverte automatiquement, créée, enregistrée ou ajoutée à .env. La vérification locale d'un payload JWT n'est pas une preuve cryptographique de validité de clé : l'accès Admin sur le projet exact est établi par le GET réel ciblé. La capacité PUT n'est réellement confirmée qu'à son acquittement, pas déduite d'un test d'écriture sur un autre compte.
- Cette clé est plus privilégiée que la seule opération demandée ; les routes/méthodes du processus la limitent au compte lié, sans réduire intrinsèquement les droits de la clé hors de ce processus. Elle ne doit jamais atteindre le navigateur ou le serveur web actif. Elle est distincte du mot de passe SQL, du mot de passe à définir et du futur JWT/MFA de l'administrateur ContratPro.
- Le propriétaire relève **privément** l'UUID et l'e-mail du même compte que celui contrôlé dans authority_readiness. Prepare demande cet UUID deux fois et l'e-mail en saisie masquée. Une empreinte incluant projet/nom de cas/UUID/e-mail est stockée sous ACL privées ; **aucun UUID/e-mail brut ni hash de mot de passe/clé API n'est persisté**. Chaque opération redemande les valeurs privées et vérifie cette empreinte : changer d'UUID/e-mail ou mélanger des dossiers est refusé.
- Chaque phase distante vérifie fraîchement via SQL la cible agence E2, la différence avec son fondateur, l'absence d'adhésion active du candidat et l'absence de mapping plateforme. Les seules lectures SQL sont celles nécessaires à cette indépendance, pas une nouvelle collecte D1. Inspect/Reset font getUserById sur **un seul UUID**, exigent e-mail correspondant, role/audience authenticated, identité provider email, confirmation présente, absence de bannissement et zéro facteur MFA. Aucun listUsers, ajout/retrait de facteur ou accès à un autre compte.
- Si une condition a changé (MFA déjà créé, mapping ajouté, compte membre/fondateur, identité e-mail différente), arrêt ; ne pas supprimer/révoquer un objet pour faire passer le contrôle. Aucune étape de bootstrap n'est déclenchée par cet outil.
- Le propriétaire doit prendre connaissance des effets Auth normaux de cette mutation ciblée : audit, invalidation éventuelle des sessions de ce compte et notifications selon sa configuration existante. ProviderEffectsReviewed atteste cette prise de connaissance, **sans imposer un nouvel audit général des fournisseurs ni un changement de paramètre**. L'outil ne demande ni recovery ni envoi et n'active aucun service. Un effet inhabituel déjà connu qui dépasserait cette cible doit être traité avant exécution ; ne pas désactiver un garde pour le contourner. Pas d'édition concurrente du compte pendant la fenêtre ; les lectures SQL et API ne sont pas une transaction distribuée atomique.

## 3. Confidentialité et bornes

PowerShell7 Core obligatoire, avec test local des API StandardInputEncoding/ArgumentList **avant** dossier/confirmation/saisie. Aucun retour sous Windows PowerShell5.1 pour les étapes privées. Les runtime guards V2 sont réutilisés sans modification : DNS-only exact permis, preloads/debug/proxy/TLS/variables de credentials conflictuels refusés, jamais effacés/écrasés. Utiliser un terminal privé sans transcript, debugger, export/capture/HAR, distinct du terminal serveur. Un refus lean-ctx/policy impose l'arrêt, sans allowlist globale/ExecutionPolicyBypass/autre shell de contournement.

Les secrets passent uniquement de Read-Host -AsSecureString vers le STDIN du PID Node possédé, via UTF-8/base64. BSTR/buffers nettoyés ; pas d'argv/env/presse-papiers/fichier de mots de passe. Les chaînes managées ne garantissent pas un effacement physique complet de la mémoire ; le poste/processus doivent être de confiance. Le mot de passe clair est nécessaire en mémoire puis dans le corps HTTPS destiné à Auth ; seul le provider gère son hash. **L'outil ne conserve aucune forme du mot de passe ou de la clé API**, chiffrée ou non. Les logs du fournisseur et sa politique de redaction sont hors contrôle local et doivent rester compatibles avec cette utilisation.

Nouveau mot de passe saisi deux fois :16–128 unités UTF-16, sans NUL/CR/LF ; aucune normalisation/trim du secret, Unicode conservé. Minimum plus strict que le minimum applicatif12, sans assouplir les politiques du provider, qui restent appliquées. Ne pas réutiliser la clé API ou le mot de passe SQL. Aucun générateur de mot de passe réel lancé et aucune demande de l'ancien mot de passe, puisqu'il ne permet pas actuellement la connexion.

Racine privée dédiée `%LOCALAPPDATA%\ContratPro-AuthAdmin-password-v1\case-<32hex>`. ACL propriétaire/SYSTEM, héritage désactivé, protections reparse/junction/symlink/confinement et créations exclusives reprises du composant filesystem V2. Un cas contient binding opaque et quatre sous-répertoires immuables prepare/inspect/reset/verifylogin ; une seule exécution de chaque phase, une seule mutation PUT possible par cas. Aucun dossier V2 repris. Ne pas créer un autre cas pour contourner un échec : nouvelle tentative exige revue/autorisation, jamais de retry automatique. Aucun nettoyage autorisé.

Fenêtre15min par phase, HTTP15s, réponse256Kio, inspect2 requêtes Admin maximum ; Reset5 maximum (deux GET avant, un PUT, deux GET après), VerifyLogin6 maximum. SQL statement5s/lock1s/idle30s/connect/query10s. Aucun timeout/output limit augmenté pour réussir. Les seuls endpoints de VerifyLogin sont password grant, getUser, JWKS et logout local, avec client **public neuf distinct** ; pas de clé Admin dans ce client, ni MFA/recovery/signup/Storage/Email/Sheets. Les traces gardent seulement étape, route symbolique sans UUID, méthode, statut HTTP et codes/classes autorisés ; aucun message d'erreur brut, corps, en-tête, longueur ou hash de secret.

## 4. Commandes exactes pour revue propriétaire

**Ne pas exécuter les phases distantes avant validation de ce paquet/procédure.** Check est purement local. Le principe du reset de cette cible est autorisé ; Inspect/Reset nécessitent la fenêtre privée validée et les bindings réels. La connexion VerifyLogin doit être autorisée séparément. Copier un bloc à la fois, contrôler les reçus avant le suivant.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
$paquetMotDePasseE='5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf'
$operateurMotDePasseE='C:\Users\lenovo\contratpro\scripts\stage-e-admin-password-v1\operator.ps1'
& $operateurMotDePasseE -Action Check -PackageSha256 $paquetMotDePasseE
```

Attendu : PASSWORD_PACKAGE_CHECKED_NO_CONNECTION. Pas de credential ni connexion dans Check. Son succès ne remplace pas les phases réelles suivantes.

### A. Binding privé, sans connexion

```powershell
$sortieBindingE = & $operateurMotDePasseE -Action Prepare -PackageSha256 $paquetMotDePasseE `
    -PrivateTerminal -AccountsControlled
$bindingPriveE=$sortieBindingE | ConvertFrom-Json
if($bindingPriveE.status -cne 'PRIVATE_TARGET_BOUND_NO_CONNECTION'){throw 'Binding non valide; arreter'}
$casMotDePasseE=$bindingPriveE.caseDirectory
```

Confirmation **AUTH-PASSWORD-BIND-EXISTING-TARGET**. Saisir privément UUID exact, e-mail exact, puis confirmation UUID. Ne saisir aucun token ou mot de passe dans ces champs. Un échec ne permet pas la réutilisation de prepare.

### B. Préconditions ciblées, aucune modification de compte

```powershell
& $operateurMotDePasseE -Action Inspect -PackageSha256 $paquetMotDePasseE -CaseDirectory $casMotDePasseE `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged `
    -AuthorizeAdminRead
```

Confirmation **AUTH-PASSWORD-INSPECT-ONLY**. Invites masquées : même UUID/e-mail, mot de passe SQL, clé API Auth Admin existante du projet. Attendu : TARGET_INSPECTED_NO_CHANGE avec targetMatches/confirmed/emailProvider/independent=true, factorCount=0, platformMappingCount=0. Inspect ne demande pas de nouveau mot de passe ni de login du compte cible.

### C. Un seul updateUserById, après revue B

```powershell
& $operateurMotDePasseE -Action Reset -PackageSha256 $paquetMotDePasseE -CaseDirectory $casMotDePasseE `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged `
    -AuthorizePasswordUpdate -ProviderEffectsReviewed
```

Confirmation **AUTH-ADMIN-UPDATE-PASSWORD-ONE-ACCOUNT**. Même binding/SQL/clé Admin saisis de nouveau, sans rétention entre processus. Reset exige le reçu B du même cas/hash et une fin propre ; il refait les préchecks frais. L'ancienne inspection n'est pas utilisée comme substitut à l'état actuel. Ensuite seulement : nouveau mot de passe +confirmation masqués. À l'avis TARGET_PRECHECK_PASSED_NO_MUTATION, saisir **UPDATE-PASSWORD-ONLY** à l'invite dédiée pour le seul PUT. Le propriétaire ne doit pas confirmer si l'identité choisie n'est pas certaine.

Payload autorisé strictement `{password: ...}`. Aucun email_confirm, e-mail, phone, ban_duration, role, app_metadata, user_metadata ou attribut additionnel. Réponse attendue : PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED, sameIdentity=true, identityAttributesPreserved=true, independent=true, factorCount=0, loginTested=false, mfaEnrolled=false.

### D. Connexion séparée, seulement après autorisation explicite

```powershell
& $operateurMotDePasseE -Action VerifyLogin -PackageSha256 $paquetMotDePasseE -CaseDirectory $casMotDePasseE `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged `
    -AuthorizeLogin
```

Confirmation **AUTH-PASSWORD-VERIFY-LOGIN-NO-MFA**. Même UUID/e-mail, SQL readonly puis nouveau mot de passe du compte cible, jamais clé Admin. Un seul signInWithPassword via un client public séparé ; getUser/getClaims concordants, issuer du projet/audience/role authenticated, expiration valide et aal1 attendu ; nouvelle vérification d'indépendance, logout local, aucun MFA automatique. Cette connexion crée normalement une session et met à jour les métadonnées normales de connexion de ce seul compte ; elle est distincte de la mutation password.

Attendu : LOGIN_AND_JWT_VERIFIED_NO_MFA, authenticated=true, jwtValidated=true, mfaEnrolled=false. Aucun JWT n'est affiché. Aucun appel d'enrôlement, bootstrap ou V2 Run ne suit automatiquement. Cette validation CLI n'accepte pas les tests E1 browser/logout/révocation ni le MFA aal2 qui restent séparés.

## 5. Contrôles après chaque phase et gestion d'échec

Avant de passer à la phase suivante, lire **localement** receipt.json et operator-exit.json du sous-dossier concerné, uniquement les champs non sensibles. Exiger hash du nouveau paquet exact, action/statut attendus, exited=true/exitCode0/stderrCharacters0/automaticRetry=false. Le runner vérifie automatiquement ces conditions et le binding du cas pour les dépendances B→C et C→D ; ne pas recopier un reçu d'un autre cas ni modifier les marqueurs. En cas d'interruption, conserver tous les fichiers, même sans reçu.

Reset vérifie après l'API : même UUID/e-mail/identités/provider, role/audience et métadonnées utilisateur/app inchangés, confirmation/création/phone/last_sign_in_at conservés, facteurs0 et indépendance toujours vraie. updated_at peut changer normalement. Les données avant/après sont comparées **en mémoire uniquement**, pas enregistrées. La comparaison porte sur les champs explicitement présents dans preserved() ; il ne s'agit pas d'un backup complet Auth ni d'une preuve de l'absence de toute activité concurrente sur le projet.

L'acquittement Admin et ces postchecks ne prouvent pas encore que la connexion accepte le nouveau mot de passe : d'où D séparée. Le SDK logout local sans erreur n'est pas à lui seul une preuve de révocation distante complète. Le journal enregistre la route symbolique/status du logout si une requête a eu lieu ; ne pas transformer cette preuve en acceptation générale de sessions.

Si le PUT a été envoyé et son acquittement est perdu : passwordUpdateOutcome=UNKNOWN. Ne pas répéter l'update ni supposer un rollback. Si ACKNOWLEDGED mais postcheck échoue, le mot de passe peut déjà avoir été changé : arrêter également. Ne pas rétablir l'ancien mot de passe, modifier un facteur, lancer recovery ou créer un autre compte comme compensation. Les erreurs conservent l'étape initiale, classe/statut HTTP/code Auth reconnus/SQLSTATE connu, sans texte brut ; les erreurs de fermeture sont enregistrées séparément. Un échec de connexion D ne justifie pas un deuxième reset.

## 6. Résultats de préparation et décision

-17 tests du nouveau paquet +18 tests V2 = **35 PASS** sous garde réseau/environnement de vérification. Contrat payload du SDK officiel réellement exercé avec fetch synthétique ; contrôles ciblés/states DB simulés et SQL généré parsé, pas SQL exécuté. Unicode testé via un vrai sous-processus Node isolé, stdout sans secret et pipe fermé.
- Refus testés : autre UUID/projet/e-mail, fondateur/membership/mapping, mauvais provider/confirmation/ban, facteur existant, mauvaise policy/confirmation, permissions/routes additionnelles, deuxième PUT, trop grosse réponse, perte d'acquittement, drift postcheck, login refusé et fermeture incertaine. Aucune donnée réelle de credential employée.
- Syntaxe Node runner/package PASS. Les nouveaux blocs PowerShell ont été relus mais **pas exécutés par l'agent** ; pwsh/AST sont bloqués par les règles lean-ctx déjà constatées, aucun contournement. Le propriétaire doit valider Check dans sa console7.7 Core avant toute saisie privée ; le transport réel PowerShell→nouveau Node n'est pas encore déclaré PASS.
- L'intégrité du nouveau paquet/50 bindings et celle de V2/36 bindings sont vérifiées. Check Node réel sous garde d'isolation : PASSWORD_PACKAGE_CHECKED_NO_CONNECTION, sans lecture .env ni connexion. Whitespace Git et contrôle direct du nouveau document PASS. Les premières erreurs de syntaxe du double de test ont été corrigées localement avant pin ; aucune attente de sécurité assouplie.

**GO pour revue propriétaire/Check local. Aucune exécution distante à ce stade.** Prérequis d'exécution : Check Core7 réussi, UUID/e-mail exacts privés/cas lié, autorité Auth Admin existante du bon projet, route SQL/TLS valide, prise de connaissance des effets Auth normaux, fenêtre propriétaire validée pour B/C, puis autorisation séparée D. Aucun nouveau compte ni clé à créer. Sans autorité backend disponible/validée ou si un précheck échoue : NO-GO, ne pas remplacer la méthode par SQL direct.

Le serveur actif, flags et .env restent intacts ; aucune installation/build/redémarrage/migration/permission/business data/commit/push/déploiement. Les anciens comptes restent inchangés, récupération du premier compte annulée/NOT TESTED avant production. Le plan MVP complet, E1/E2 restant, interagences, redesign FR/AR et production/recovery/legal/commercial restent au tracker. Après D PASS seulement, préparer séparément la reprise MFA/bootstrap V2 dans de nouvelles captures, sans rejouer les captures échouées.
