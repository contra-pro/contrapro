# ContratPro — saisies privées corrigeables et reprise Reset V2

## État courant — Password terminé, login/JWT privé réel PASS

2026-11-30 UTC : revue locale de VerifyLogin `attempt-3558061d4d2542c88735c0c54c2e2a86` : LOGIN_AND_JWT_VERIFIED_NO_MFA, authenticated/jwtValidated=true, mfaEnrolled=false. Bindings de paquet/source/cible et référence au Reset réussi concordants ; un login POST200, /user200, JWKS200, logout local204, fermeture session/SQL positive. PID2848 terminé/code0/stderr0/sans retry. Verrou PUT conservé et marqueur login lié à cette capture. **Les commandes Password ci-dessous sont désormais historiques : ne répéter ni Prepare, Inspect, Reset ni VerifyLogin.** Le succès est celui du client CLI réel ; l'acceptation E1 du navigateur et l'AAL2 ne sont pas déduits.

Suite : [section4 du runbook hybride](stage-e-hybrid-owner-runbook.md#4-totp-et-premier-administrateur-plateforme), paquet existant stage-e-provision-v2/36 bindings revalidé, nouvelle capture locale puis EnrollAdminTotp manuel du même compte indépendant. Aucun nouveau paquet nécessaire. Aucun appel distant ni mutation par l'agent dans cette revue ; aucun MFA/BootstrapAdmin exécuté automatiquement. Les sections suivantes conservent la préparation et les preuves historiques.

2026-11-30 UTC. **Préparation locale seulement : aucune connexion, mutation, réinitialisation ou connexion Auth réelle exécutée dans ce lot.** Ce guide remplace l'enchaînement V1 Prepare/Inspect/Reset pour la reprise précise ci-dessous. V1, ses50 bindings, toutes les captures et le paquet hybride/69 bindings restent inchangés.

## État réel ultérieur — Reset propriétaire réussi, connexion encore à tester

2026-11-30 UTC : le propriétaire a exécuté Reset. Revue locale du reçu de `C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v2\attempt-504b2c5ee8ff42b5810d4b75cd8b1a83` : statut attendu, ACKNOWLEDGED, même identité/attributs/indépendance préservés, facteurs0, loginTested=false/mfaEnrolled=false. Bindings du paquet/source/cible/autorisation/used concordants ; un PUT HTTP200, pré/postchecks GET200, verrou permanent lié à cette capture avant le PUT, fermeture SQL ok. PID15408 terminé/code0/stderr0/sans retry, aucun failure.json. Le marqueur VerifyLogin de cette capture n'existe pas au moment de la revue. Aucune nouvelle connexion distante par l'agent pour ce contrôle ; paquet60 et captures non modifiés. **Ne plus suivre le bloc Reset historique ci-dessous : il est terminé.**

La seule prochaine commande distante propriétaire est celle-ci, dans PowerShell7 Core ; aucune nouvelle préparation/inspection/réinitialisation :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core requis'}
$operateurRecuperation='C:\Users\lenovo\contratpro\scripts\stage-e-admin-password-v2\operator.ps1'
$paquetRecuperation='b78fb013c3488279f9aef916c3cea41608ce4d8bb1396e5c015aeff7c2c61664'
$captureResetV2='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v2\attempt-504b2c5ee8ff42b5810d4b75cd8b1a83'
& $operateurRecuperation -Action VerifyLogin -PackageSha256 $paquetRecuperation `
    -ResetAttemptDirectory $captureResetV2 `
    -PrivateTerminal -AccountsControlled `
    -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeLogin
```

Confirmation `AUTH-PASSWORD-V2-VERIFY-LOGIN-NO-MFA`. Invites masquées : même UUID/e-mail existants, mot de passe SQL pour les gardes READ ONLY, nouveau mot de passe Auth. Aucune clé API Admin ni TOTP. L'outil crée une capture VerifyLogin neuve, conserve la capture Reset et son verrou PUT, vérifie le JWT réel aal1 et ferme la session locale. Exiger LOGIN_AND_JWT_VERIFIED_NO_MFA/authenticated=true/jwtValidated=true/mfaEnrolled=false et operator-exit code0/stderr0. Arrêter ensuite : aucun MFA/bootstrap automatique, aucun second login si erreur. La session CLI ne remplace pas les tests navigateur E1.

## Verdict des preuves locales

Source privée : `C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v1\case-e631a12887b84cb9aef5168b1705f306`.

- Inspect : TARGET_INSPECTED_NO_CHANGE, cible confirmée/email/indépendance positifs, facteurs0/mapping0.
- Reset : lectures SQL READ ONLY/ROLLBACK puis GET target-user-read200 et GET target-factors-read200 ; arrêt local new-password-private-input/P_PASSWORD_POLICY/NOT_ATTEMPTED ; aucun PUT, aucune confirmation d'écriture atteinte.
- Fermeture SQL ok=true ; processus sorti/code1/stderr0/automaticRetry=false. Le mot de passe n'a pas été modifié par cette tentative. La longueur n'est pas enregistrée :12caractères est une hypothèse du propriétaire, pas une mesure récupérée.
- V1 a consommé Reset avant ces saisies. Ne pas le rejouer, renommer son dossier ou copier ses reçus dans un autre cas.

V2 vérifie et épingle14 fichiers de métadonnées existants, leurs hashes, le même binding de cible, les reçus/fin des processus et la trace prouvant l'absence de PUT. Les anciennes preuves sont réutilisées **en lecture seule**, par un adaptateur explicite ; aucun faux reçu V1 ni modification de ses gardes. Le script V1 Inspect n'est pas relancé.

## Paquet et changement minimal

Entrée : `scripts/stage-e-admin-password-v2/operator.ps1`.

SHA-256 du manifeste V2/60 bindings :

```text
b78fb013c3488279f9aef916c3cea41608ce4d8bb1396e5c015aeff7c2c61664
```

Parent V1/50 bindings : `5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf`.

Le noyau V1 execute/targetFetch est réutilisé : même projet/UUID/e-mail, indépendance du fondateur, absence de mapping/MFA, TLS/CA/hostname/Node liés, timeouts, réponse bornée, autorité API backend ciblée, payload password seul, pré/postchecks de préservation et fermeture. Aucun nouvel SQL métier, migration, appelant Auth fournisseur ou dépendance.

Amélioration : toutes les saisies normales sont collectées et validées **avant** used.json et avant toute connexion. UUID/e-mail/binding, mot de passe SQL non vide, format de la clé Admin et paire nouveau mot de passe/confirmation disposent de **trois essais au total par groupe (deux corrections)**, dans la même fenêtre15minutes. Une erreur locale est annoncée par un message fixe, sans valeur ni longueur de secret. Une erreur de protocole, UTF-8, taille, fin de saisie ou expiration reste fatale, sans boucle de récupération.

Exigences annoncées avant saisie : **16 à128 caractères selon la politique V1 existante (unités UTF-16), confirmation identique, aucun NUL/retour ligne, distinct des secrets SQL/API ;24+ recommandés**. Aucune nouvelle règle commerciale ni affaiblissement du minimum. Les formats de clé sont ceux de V1 ; validation locale de format ne signifie pas authentification de la clé. Un mot de passe SQL erroné ou une clé bien formée mais refusée à distance provoquent l'arrêt, pas une boucle réseau.

Après validation locale : consommation de la phase, puis **une seule** séquence de préchecks frais V1. Le reçu Inspect historique évite un nouveau cycle Inspect ; il ne remplace pas ces contrôles courants. L'API fait normalement GET utilisateur +GET facteurs avant PUT, puis les deux GET de préservation après PUT, soit5requêtes maximum ; les vérifications SQL restent READ ONLY/ROLLBACK.

Juste avant l'invocation updateUserById, un **verrou durable exclusif par cible** est enregistré dans la racine V2, puis un marqueur mutation-intent.json. Aucun verrou n'est supprimé automatiquement. Toute réponse perdue, refus après PUT, crash ou issue inconnue interdit un nouveau PUT via ce paquet, même depuis une autre tentative neuve. La réservation précède le réseau : si le réseau n'a finalement pas été atteint, elle peut bloquer de manière conservatrice ; seul un diagnostic séparé pourra décider de la suite, jamais un effacement de marqueur pour réessayer.

La confirmation finale `UPDATE-PASSWORD-ONLY` reste obligatoire après les préchecks réels. Elle n'a pas de correction automatique. Les erreurs locales épuisées avant réseau n'ont pas consommé used.json ; leurs captures restent conservées. Une nouvelle invocation manuelle crée néanmoins une tentative neuve, sans écrasement ni reprise silencieuse de la précédente. Le reçu Inspect source reste réutilisable si ses bindings sont toujours valides et aucun intent de PUT n'a été réservé.

## Procédure propriétaire la plus courte : Check → Reset

Console privée **PowerShell7 Core**, sans transcript/debug/capture. Ne pas utiliser Windows PowerShell5.1. Respecter les execution policies existantes, ne pas effacer NODE_OPTIONS, ne pas changer l'allowlist lean-ctx. Ne transmettre aucun UUID, e-mail, clé, mot de passe ou contenu de reçu privé au chat.

**Premier bloc, local uniquement :**

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core requis'}
$operateurRecuperation='C:\Users\lenovo\contratpro\scripts\stage-e-admin-password-v2\operator.ps1'
$paquetRecuperation='b78fb013c3488279f9aef916c3cea41608ce4d8bb1396e5c015aeff7c2c61664'
& $operateurRecuperation -Action Check -PackageSha256 $paquetRecuperation
```

Attendu : **PASSWORD_V2_AND_PRE_PUT_EVIDENCE_VERIFIED_NO_CONNECTION**. Ce Check vérifie également les sources privées/ACL et les ressources. Il ne demande aucun secret, ne lit pas .env.local et ne crée pas de tentative/clé/verrou. Ne pas poursuivre après un échec.

**Deuxième bloc, future reprise distante propriétaire uniquement après Check positif et autorisation de la fenêtre ciblée :**

```powershell
$resultatReset = & $operateurRecuperation -Action Reset -PackageSha256 $paquetRecuperation `
    -PrivateTerminal -AccountsControlled `
    -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged `
    -AuthorizePasswordUpdate -ProviderEffectsReviewed | ConvertFrom-Json

if($resultatReset.status -cne 'PASSWORD_UPDATE_ACKNOWLEDGED_LOGIN_NOT_TESTED'){
    throw 'Arret : examiner les preuves privees, aucun retry'
}
$captureResetV2=$resultatReset.attemptDirectory
```

Confirmation exacte : **AUTH-PASSWORD-V2-RECOVER-ONE-NO-PUT-ATTEMPT**. Saisir privément le même UUID/e-mail de la cible, le mot de passe SQL, la clé API Auth Admin backend existante du même projet, puis le nouveau mot de passe et sa confirmation. Pas de clé publique/anon ni de mot de passe SQL dans le champ clé API. Après les préchecks réels, confirmer seulement la cible certaine par **UPDATE-PASSWORD-ONLY**.

La capture est créée automatiquement sous `%LOCALAPPDATA%\ContratPro-AuthAdmin-password-v2\attempt-<32hex>` ; aucun nouveau Prepare/Inspect, aucune copie ni modification du cas V1. Ancêtres/reparse/junction/symlink contrôlés ; ACL propriétaire/SYSTEM seulement, fichiers exclusifs. Les clés et mots de passe passent uniquement dans le STDIN privé UTF-8/base64 du PID possédé, jamais arguments/env/presse-papiers/fichiers/logs. BSTR/buffers effacés ; pas de garantie d'effacement physique complet des chaînes managées en mémoire. stderr reste privé et seule sa taille est enregistrée.

Arrêt obligatoire après Reset. Vérifier le reçu source/projet/hash/cible, ACKNOWLEDGED, sameIdentity/identityAttributesPreserved/independent=true, factorCount0, loginTested=false, mfaEnrolled=false ; operator-exit exited=true/exitCode0/stderr0/automaticRetry=false. En cas d'erreur, ne pas effacer le verrou ni relancer V1 dans un autre cas : si un intent existe, tout résultat antérieur doit d'abord être établi. NOT_ATTEMPTED dans une nouvelle invocation ne signifie pas qu'une invocation précédente verrouillée n'a pas commis.

## Connexion séparée, après résultat Reset positif et autorisation spécifique

V2 permet la suite sans fabriquer un reçu V1 Reset. Elle vérifie le reçu V2, le même binding source, l'intent durable, la préservation, le journal et la fin du PID. Une seule connexion publique, JWT aal1, puis logout local ; aucune clé Admin ni MFA. Un marqueur exclusif interdit la répétition automatique du login lui aussi.

```powershell
& $operateurRecuperation -Action VerifyLogin -PackageSha256 $paquetRecuperation `
    -ResetAttemptDirectory $captureResetV2 `
    -PrivateTerminal -AccountsControlled `
    -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeLogin
```

Confirmation : **AUTH-PASSWORD-V2-VERIFY-LOGIN-NO-MFA**. Attendu : LOGIN_AND_JWT_VERIFIED_NO_MFA. Ne pas l'exécuter automatiquement après Reset. La suite MFA/bootstrap plateforme du runbook hybride reste soumise à ses autorisations ; aucune modification du rôle Admin, des permissions ou des flags par cet outil.

## Vérification hors ligne et limites

- **52 tests PASS** sous garde réseau A6 :17nouveaux +17V1 +18provisionnement V2. Saisie12→correction, minimum16/confirmation/Unicode/vide, limites de corrections, absence de consommation/réseau avant validation, preuve Inspect réutilisée, préchecks frais uniques, rejet distant terminal, PUT unique/ambiguïté/refus, verrou réel exclusif/concurrent, pipe Node réel sans fuite, SDK installé avec fetch synthétique et séquence GET/GET/PUT/GET/GET, Check Node réel/hash invalide, login séparé et preuve post-Reset.
- Manifestes : V1/50 et hybride/69 vérifiés intacts ; nouveau V2/60 vérifié avec la source locale épinglée. SQL/Auth distants, tests navigateur et MFA réels non exécutés.
- **PowerShell natif reste à vérifier par le propriétaire via Check** : pwsh est bloqué côté agent par lean-ctx, refus permanent déjà constaté, non retenté et non contourné. Analyse des gardes/transport par tests de source +véritable Node/STDIN ne vaut pas PASS d'exécution PowerShell.
- Aucun build, installation, suppression/cleanup, démarrage serveur, secret réel créé, changement d'environnement/policy/Supabase, commit/push. Les fixtures de tests synthétiques `.tmp/password-v2-synthetic-*` sont conservées.

Fichiers nouveaux : core.mjs/input.mjs/evidence.mjs/runner.mjs/operator.ps1/reset.test.mjs/secret-probe.mjs/package.mjs/recovery.json/manifest.json. Aucun fichier du paquet V1 modifié ; les14 hashes de métadonnées sources ne contiennent pas de mots de passe, tokens ou identité brute et ne changent pas les captures.

**Verdict : GO préparation locale ; reprise Reset conditionnelle au Check propriétaire et aux autorisations ; NO-GO à toute reprise après intent PUT/issue ambiguë.** Tous les besoins Stage E/MVP, MFA/AAL2 futurs, E1/E2 restants, isolation interagences, documents/providers/UI/UX et production demeurent inchangés ; aucune activation groupée ni trial déclenché.
