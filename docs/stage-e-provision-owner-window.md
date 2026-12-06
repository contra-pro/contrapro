# ContratPro — fenêtre propriétaire MFA, bootstrap et provisionnement V2

**Suite actuelle : [runbook hybride unique](stage-e-hybrid-owner-runbook.md).** Conserver les preuves et les composants V2 ; les branches TOTP/BootstrapAdmin restent réutilisables avec captures neuves. La branche Run ci-dessous est désormais historique et ne doit pas être exécutée après les étapes SQL/privées séparées. Catalogue corrigé et Gateways/Trial/Signer sont préparés dans le paquet hybride, sans modification des36 bindings V2. Pas de nouvelle autorisation distante dans ce document.

2026-11-30 UTC. **Préparation documentaire seulement. Les commandes mutatrices ci-dessous ne sont pas encore autorisées.** Aucun nouveau compte Auth à créer. Aucun changement du paquet V2 : SHA-256 `a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f`,36 bindings. Cette procédure complète le runbook V2 existant sans nouvel exécuteur ni migration.

## 1. Évidence réelle et verdict des préconditions

Le propriétaire a choisi explicitement l'option B et **créé manuellement un compte Auth dédié indépendant**. C'est une création rapportée par le propriétaire, distincte du fondateur E2 ; elle remplace l'ancien état « identité humaine non désignée ». Aucun e-mail/UUID Auth n'est publié ici. Le nombre total actuel d'utilisateurs Auth n'a pas été mesuré : ne pas transformer cette création en total supposé. Les autres comptes restent conservés ; le budget de nouvelles créations par l'opérateur reste0.

Assess : AUTHORITY_ASSESSED_NO_MUTATION, activeAdminMappings=0, ownerTargetResolved=true, adminAal2Verified=false, requiresBootstrap=true. Capture conservée :

`C:\Users\lenovo\AppData\Local\ContratPro-E-provision-v2\attempt-5d0553f3f01143a582983fafc0190ec7`

Revue locale des seuls champs non secrets de receipt.json et operator-exit.json : hash exact V2, action Assess, statut correspondant, fin2026-11-30T10:38:04.303Z ; PID22432, exited=true, exitCode=0, stderrCharacters=0, automaticRetry=false. Lecture initiale refusée dans le sandbox ; lecture ponctuelle ensuite autorisée hors sandbox, sans changement d'ACL, de fichier ou de policy. Aucun raw diagnostic ni secret lu/affiché. Aucun nouvel Assess exécuté.

Résultat authority_readiness fourni par le propriétaire, non recollecté par l'agent :

| Groupe | Valeurs observées |
|---|---|
| Binding/candidat/cible | binding_matches=true ; candidate_selected=true ; target_agency_count=1 ; candidate_auth_user_count=1 |
| Indépendance | candidate_is_test_founder=false ; candidate_active_agency_membership_count=0 |
| Plateforme | all_mapping_count=0 ; active_mapping_count=0 ; platform_identity_count=0 ; candidate_mapping_count=0 ; candidate_active_mapping_count=0 |
| Anomalies | unmapped_platform_identity_count=0 ; active_mapping_without_auth_count=0 |
| MFA | candidate_factor_count=0 ; candidate_verified_totp_count=0 ; candidate_pending_factor_count=0 |
| Preuve/autorisation | current_jwt_aal2_verified=false ; authorization_to_bootstrap_or_provision=false |

**Concordance PASS dans cette portée** : les deux snapshots séparés comptent zéro mapping actif ; aucune identité/mapping désactivé ou orphelin n'est à réconcilier dans les champs remontés. Un candidat Auth existant, non fondateur et sans adhésion active est disponible. EnrollAdminTotp puis BootstrapAdmin sont donc les branches justifiées pour ce candidat, sous autorisation spécifique. La preuve vivante aal2 et le mapping actif sont encore PENDING, pas déduits des métadonnées. L'autorisation de préparation n'est pas celle des mutations.

**Binding humain à conserver** : utiliser à chaque invite admin le même compte dédié que celui choisi pour authority_readiness. Confirmer privément sa correspondance e-mail↔UUID au Dashboard, sans copier ces données dans le rapport. V2 vérifie getUser/getClaims/sujet/issuer/audience/role/expiration et l'indépendance à chaque opération, mais ne compare pas automatiquement le sujet à l'UUID privé saisi dans la précédente requête SQL. Si le propriétaire ne peut garantir ce choix identique, STOP avant mutation ; ne pas supposer qu'un autre compte indépendant est autorisé.

Préconditions Auth restant à confirmer privément avant la première tentative : propriétaire en possession du mot de passe du compte dédié et du fondateur ; identité e-mail utilisable, confirmation requise satisfaite et absence de bannissement pour le compte dédié ; authenticator TOTP disponible. candidate_auth_user_count=1 ne prouve pas une connexion par mot de passe possible. Aucun login supplémentaire n'est demandé dans cette préparation ; un refus de connexion dans la future phase doit arrêter la séquence, sans reset, nouvel utilisateur, mail de récupération ou changement de paramètre Auth automatique.

## 2. Autorisation groupée à obtenir avant exécution

Une seule décision peut autoriser conditionnellement les trois phases sur ce candidat et cette seule agence, avec checkpoints obligatoires entre elles. Liste exacte des effets à approuver :

1. **EnrollAdminTotp** : connexions Auth privées sur le compte dédié existant, création d'un facteur TOTP, création/vérification du challenge, établissement de la session aal2 et révocation possible des autres sessions de ce compte lors de l'activation MFA. QR/secret TOTP généré par Supabase, conservé uniquement dans la capture privée et l'authenticator propriétaire. Aucune création Auth, SMS, récupération ou modification MFA des anciens comptes.
2. **BootstrapAdmin** : nouvelle connexion du même compte, nouveau challenge TOTP et validation du vrai JWT aal2 ; insertion transactionnelle d'une identité active dans platform.admin_identities et d'un mapping app_private.billing_admin_subjects vers le sujet Auth existant. Aucune appartenance d'agence ajoutée à l'admin, aucun GRANT SQL, aucun privilège plateforme donné au fondateur. Arrêt si l'état vide a changé ou si un mapping conflictuel existe.
3. **Run — clés** : génération locale de11 clés CSPRNG32 octets distinctes ; écriture exclusive du coffre chiffré ; provisionnement initial des7 singleton gateway keys (A1, renderer, signing, delivery, sheets, billing, maintenance) dans une transaction et comparaison paramétrée des7 valeurs. Pas de rotation/écrasement. Quatre clés auxiliaires : chiffrement Delivery, dérivation Delivery, chiffrement Sheets, bearer Maintenance.
4. **Run — habilitations agence** : rôle additionnel dev_acceptance_operator_v1 dans la seule agence ContratPro E2 TEST 01 ; cinq permissions billing.view, billing.manage, contracts.deliver, sheets.view, sheets.manage ; un lien au seul fondateur existant. Owner/agency.manage conservés, aucune permission globale ni nouveau membership/Auth.
5. **Run — plan/quotas** : création du catalogue technique contratpro_dev_acceptance_v1/version1 s'il est absent, par RPC administrateur aal2 ; sinon réutilisation seulement si policy strictement identique. Catalogue global dans le modèle existant, **attribution à la seule agence test**. Trial14jours/montant0 via RPC du fondateur avec billing.manage, avec historique/reçus/audit normaux. Limites finies : contracts50, vehicles20, team6, templates12, documents200, signatures100, email50, sheets1, storage268435456 octets. Aucun paiement, faux règlement, compteur remis à zéro/prérempli ni quota désactivé. Les compteurs futurs relèvent des mécanismes d'admission existants.
6. **Run — signataire** : signer-grant par RPC A1 authentifiée/signée pour le seul membership fondateur, avec version courante ; rôle protégé/habilitation contracts.sign, inscription du signataire enabled et versions/reçus/événements associés par les transitions existantes. Pas d'INSERT manuel de ces habilitations.
7. **Artifacts/fermeture** : journaux/reçus privés exclusifs, fichier runtime.env de10 variables protégé par ACL mais en clair, après postchecks ; logout local des seules sessions CLI, fermeture SQL et terminaison du processus enfant. Aucun chargement de runtime.env dans le serveur actif.

L'autorisation devra préciser que **Run ne peut démarrer qu'après le GO de sa section5**. Elle ne couvre pas : nouveau compte, rôle/donnée d'un autre tenant, configuration backend Storage invité, installation/conversion DOCX, HTTPS/proxy/Auth Redirect settings, providers/envois/OAuth/synchronisation, fixtures interagences, worker/cleanup/rotation, flags, build ou restart. Ces décisions peuvent être regroupées à l'avance, mais leurs effets ne sont pas inclus implicitement dans ces trois switches.

## 3. Règles de capture et bloc commun futur

Ne pas réutiliser la capture Assess : elle est consommée et doit rester inchangée. Créer **trois nouvelles captures** avec Prepare, une par action. Aucune copie/réutilisation d'authorization.json, used.json, events, QR, receipt ou coffre. Chaque fenêtre est limitée à15min ; un arrêt/échec ne donne pas droit à une nouvelle tentative. Préserver toute capture partielle, ne rien supprimer ni réinitialiser.

Terminal propriétaire PowerShell7 privé, distinct du terminal serveur. Aucun transcript, debugger, capture ou partage. NODE_OPTIONS/policies conservés : absent/blanc autorisé ou exact --dns-result-order=ipv4first, aucun preload/loader/mix ajouté. Ne pas contourner un refus de policy. TLS/session pooler/CA/Node restent ceux du V2. Le SQL postgres est administratif, non least-privilege ; chaque switch ci-dessous est une confirmation réelle, pas une réduction de ces privilèges.

**Les blocs suivants sont à exécuter seulement après autorisation. Copier un bloc à la fois, jamais la page entière.**

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
$paquetE='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f'
$operateurE='C:\Users\lenovo\contratpro\scripts\stage-e-provision-v2\operator.ps1'

function New-ContratProEAttempt {
    $sortiePreparationE = & $operateurE -Action Prepare -PackageSha256 $paquetE -PrivateTerminal
    $preparationPriveeE = $sortiePreparationE | ConvertFrom-Json
    if($preparationPriveeE.status -cne 'PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION'){
        throw 'Prepare non valide; conserver la capture et arreter'
    }
    return [string]$preparationPriveeE.capture
}

# Lecture locale seulement. Ce controle ne relance aucune action.
function Assert-ContratProEPhase {
    param([string]$Capture,[string]$ActionAttendue,[string]$StatutAttendu,[int]$SessionsAttendues)
    $recuPhaseE=Get-Content -LiteralPath (Join-Path $Capture 'receipt.json') -Encoding UTF8 -Raw | ConvertFrom-Json
    $finPhaseE=Get-Content -LiteralPath (Join-Path $Capture 'operator-exit.json') -Encoding UTF8 -Raw | ConvertFrom-Json
    if($recuPhaseE.packageHash -cne $paquetE -or $recuPhaseE.action -cne $ActionAttendue -or $recuPhaseE.status -cne $StatutAttendu){
        throw 'Binding/statut inattendu; conserver les preuves et arreter'
    }
    if($finPhaseE.exited -ne $true -or $finPhaseE.exitCode -ne 0 -or $finPhaseE.stderrCharacters -ne 0 -or $finPhaseE.automaticRetry -ne $false){
        throw 'Fermeture/diagnostic non accepte; arreter sans retry'
    }
    $evenementsPhaseE=@(Get-Content -LiteralPath (Join-Path $Capture 'events.jsonl') -Encoding UTF8 | ConvertFrom-Json)
    $sessionsFermeesE=@($evenementsPhaseE | Where-Object { $_.stage -eq 'private-session-disposed' })
    $sessionsEnErreurE=@($sessionsFermeesE | Where-Object { $_.ok -ne $true })
    $fermeturesIncertainesE=@($evenementsPhaseE | Where-Object { $_.stage -in @('private-session-disposal-unconfirmed','sql-connection-close-unconfirmed') })
    if($sessionsFermeesE.Count -ne $SessionsAttendues -or $sessionsEnErreurE.Count -ne 0 -or $fermeturesIncertainesE.Count -ne 0){
        throw 'Fermeture privee non prouvee; ne pas poursuivre'
    }
    Write-Host ('Checkpoint accepte : '+$ActionAttendue+' ; capture : '+$Capture)
}
```

Ces helpers documentaires ne modifient pas V2. Les champs de fermeture sont lus localement, sans afficher journaux/subjects/factor IDs. Le statut de provisioning ne doit pas masquer un logout privé non confirmé : ce contrôle impose l'arrêt avant la phase suivante. Une erreur après commit ne permet jamais de conclure que toute la phase a été annulée.

### Phase A — EnrollAdminTotp et première preuve aal2

```powershell
$captureTotpE=New-ContratProEAttempt
Write-Host ('Capture TOTP : '+$captureTotpE)
& $operateurE -Action EnrollAdminTotp -PackageSha256 $paquetE -CaptureDirectory $captureTotpE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizeMfaEnrollment -MfaSessionRevocationAcknowledged

Assert-ContratProEPhase -Capture $captureTotpE -ActionAttendue 'EnrollAdminTotp' `
    -StatutAttendu 'INDEPENDENT_TOTP_VERIFIED_NO_PLATFORM_MAPPING_CREATED' -SessionsAttendues 1
```

Confirmation exacte : **E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT**. Invites masquées : mot de passe SQL, e-mail/mot de passe du compte admin dédié, puis TOTP6chiffres. Aucun mot de passe fondateur ou de coffre à cette phase. V2 recontrôle l'absence de facteur avant d'en créer un.

À l'affichage du chemin mfa-enrollment.html, l'ouvrir **manuellement et localement** pendant que le terminal attend le TOTP. Scanner le QR dans l'authenticator privé du propriétaire et saisir le code courant. Ne pas ouvrir une URL de récupération ni partager QR/URI/secret, screenshot/photo ou fichier. L'HTML contient le secret TOTP en clair : il reste dans le dossier à ACL privées, sans upload ni suppression. Conserver le facteur dans l'authenticator ; les phases suivantes emploieront ce même facteur, pas un nouveau QR.

La première preuve aal2 est faite **dans EnrollAdminTotp**, après challengeAndVerify/getClaims ; ce n'est pas une quatrième commande séparée. Le statut attendu ne crée pas encore le mapping plateforme. Le logout local ferme la session CLI ; cela n'est pas une acceptation du logout E1 de l'application. Si l'enrôlement ou sa vérification échoue, un facteur peut déjà exister : ne pas ré-enrôler/supprimer ou relancer automatiquement.

### Phase B — BootstrapAdmin, seulement après checkpoint A accepté

```powershell
$captureBootstrapE=New-ContratProEAttempt
Write-Host ('Capture bootstrap : '+$captureBootstrapE)
& $operateurE -Action BootstrapAdmin -PackageSha256 $paquetE -CaptureDirectory $captureBootstrapE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizePlatformAdminBootstrap

Assert-ContratProEPhase -Capture $captureBootstrapE -ActionAttendue 'BootstrapAdmin' `
    -StatutAttendu 'INDEPENDENT_AAL2_PLATFORM_MAPPING_POSTCHECK_PASSED' -SessionsAttendues 1
```

Confirmation exacte : **E2-BOOTSTRAP-ONE-INDEPENDENT-AAL2-ADMIN**. Invites : SQL, même compte admin et code TOTP courant. Cette nouvelle session est revalidée getUser/getClaims/aal2 avant écriture ; elle ne réutilise pas un token de la phase A. Le V2 vérifie encore zéro mapping actif et absence de conflit, prend un verrou et insère l'identité/mapping en transaction, puis postcheck RO indépendant.

Si le statut est EXISTING_PLATFORM_MAPPING_VERIFIED_NO_CHANGE, l'état a changé par rapport aux contrôles fournis : aucune nouvelle mutation n'est attestée par ce statut, mais le checkpoint documentaire strict s'arrête pour revue. Ne pas forcer le statut attendu ni rejouer un bootstrap déjà commis. Un résultat de COMMIT inconnu exige une lecture de checkpoint, pas un retry. Le trial n'a pas commencé à cette phase.

## 4. Confidentialité et conservation

Tout mot de passe/e-mail/TOTP/passphrase est saisi aux seules invites masquées du processus propriétaire. Aucun secret dans le chat, arguments, variables de transport, presse-papiers, journal, rapport ou captures partagées. Le transport STDIN est UTF-8/base64, sans impression des valeurs ; base64 est un encodage de transport, pas un chiffrement du disque. Les tokens restent dans la mémoire de sessions CLI sans persistance. Le code vérifie issuer, subject UUID concordant, audience/role authenticated, expiration avec marge120s, aal2 pour l'admin ; aucun faux claim ni service-role Billing.

Run demandera une **nouvelle passphrase de coffre**, indépendante du mot de passe SQL/Auth, du secret TOTP et de la passphrase de backup, >=24 caractères, confirmée. Ne pas afficher/générer les11 clés manuellement ; le V2 les produit seulement après ses préflights et revalidation JWT. gateway-vault.enc est chiffré via le composant AES-GCM/PBKDF2 existant et fsync avant mutations. runtime.env contient10 clés **en clair sous ACL privées**, pas les11 du coffre : six gateways consommées +quatre auxiliaires. La clé Billing n'a pas de variable applicative actuelle et reste au coffre/DB. Aucun fichier .env actif n'est modifié. Préserver coffre, passphrase dans un gestionnaire privé, HTML TOTP, journaux et reçus ; aucune suppression/rotation autorisée par ce document.

## 5. Porte avant Run : ne pas démarrer le trial prématurément

Run regroupe rôle agence, sept gateways, catalogue, trial et signataire. **Il n'existe pas de sous-action Run permettant de reporter seulement le trial.** Ne pas exécuter le lot pour « tester les clés », interrompre volontairement avant l'essai ou remplacer la RPC par du SQL direct.

| Prérequis | État réel / décision avant Run |
|---|---|
| Compte admin indépendant, zéro mapping/facteur initial | Métadonnées PASS et création propriétaire confirmée ; MFA/mapping à obtenir par A/B |
| Même identité à chaque phase, comptes admin/fondateur contrôlés et utilisables, authenticator et coffre privé disponibles | Confirmation propriétaire privée requise avant chaque switch AccountsControlled ; count Auth1 ne prouve pas le mot de passe/confirmation ; pas de changement de compte silencieux |
| Schéma history29/0000–0028, owner/manage, membership unique, abonnement0, rôle additif absent,7 clés0, absence ancien ciphertext, catalogue absent ou identique | Vérifiés fraîchement par préflight Run avant génération ; les résultats d'autorité n'ont pas recollecté tous ces états |
| Plan technique14jours/0MAD/neuf limites finies et désignation signer | Orientations approuvées ; exécution à autoriser explicitement, droits et quota jamais contournés |
| LibreOffice/font/FR-AR/Storage/documentation | Dernier constat : LibreOffice Windows standard absent, adaptateur actuel conteneur ; installation/adaptation/confinement/ressources/licence et conversion synthétique non attestés. Police : couverture échantillon existante, licence/Linux/shaping/rendu restant. Ressources à mesurer à nouveau avant tests, pas réutiliser les anciennes mesures comme réservation |
| Storage invité et signatures | Autorité backend CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY à décider/provisionner séparément côté serveur, jamais au navigateur ; accès invité/rendu final non accepté. Run ne crée ni ne récupère cette clé privilégiée |
| HTTPS/Email/Sheets/WhatsApp | Origine HTTPS et adaptation versionnée de lancement si incluse ; credentials/callbacks/domaines/scopes/destinations/budgets à figer avant l'unique build. Aucun provider activé par Run |
| Fixtures interagences, workers et campagne | Deuxième agence/affectations et effets externes à autoriser séparément, pas de nouveau Auth implicite ; budgets/allowlist/arrêt à fixer. Worker budget actuel0, cleanup/rotation off |
| Bascule | Profil final, fichiers privés et ressources prêts, même origine retenue pour la campagne ; nouvelle autorisation arrêt/build/restart uniquement après postchecks |

**Verdict présent : préparation A/B justifiée sous autorisation ; Run NO-GO pour le profil MVP maximal tant que ces conditions restent non satisfaites.** Préparer ressources/providers/fixtures en parallèle des phases A/B ne consomme pas le trial. Une autorisation groupée peut couvrir A/B puis Run **conditionné à cette porte** ; aucun besoin de réautoriser entre checkpoints réussis dans ce périmètre, mais une erreur/drift ne vaut pas permission de recommencer. Si le propriétaire décide explicitement de démarrer l'essai malgré un retard de ressources, les14jours commenceront quand même : aucune suspension/réinitialisation/extension automatique prévue.

### Phase C — Run, seulement après A/B et porte Run validés

```powershell
$captureProvisionE=New-ContratProEAttempt
Write-Host ('Capture provisioning : '+$captureProvisionE)
& $operateurE -Action Run -PackageSha256 $paquetE -CaptureDirectory $captureProvisionE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizeProvisioning

Assert-ContratProEPhase -Capture $captureProvisionE -ActionAttendue 'Run' `
    -StatutAttendu 'TEST_AGENCY_PROVISIONING_POSTCHECK_PASSED' -SessionsAttendues 2
```

Confirmation exacte : **E2-PROVISION-TEST-AGENCY-KEYS-PLAN-SIGNER**. Invites : SQL, même admin+TOTP courant, **compte fondateur E2 existant distinct**, puis nouvelle passphrase de coffre et confirmation. Le JWT admin est revalidé aal2 et son mapping actif avant toute clé ; celui du fondateur doit correspondre à la cible serveur. Pas de session héritée de B ni de saisie d'une clé fournisseur/Storage dans cette action.

## 6. Postchecks, échecs et clôture de la fenêtre

Run exécute déjà le postcheck RO indépendant V1 : binding/cible/membership uniques, owner/manage conservés, cinq droits explicites, abonnement unique/plan/features/limites exacts, trial actif et intervalle14jours, signataire fondateur enabled unique et contracts.sign, sept présences de clés. Les7 valeurs ont été comparées en privé avant le commit du lot gateways. Résultat attendu : keysMatched=7, ownerPreserved=true, trialDays=14, signerDesignated=true, activeFlagsChanged=false, serverRestarted=false.

Vérifier localement ces champs sans recopier de secret :

```powershell
$recuProvisionE=Get-Content -LiteralPath (Join-Path $captureProvisionE 'receipt.json') -Encoding UTF8 -Raw | ConvertFrom-Json
if($recuProvisionE.keysMatched -ne 7 -or $recuProvisionE.ownerPreserved -ne $true -or $recuProvisionE.trialDays -ne 14 -or
   $recuProvisionE.signerDesignated -ne $true -or $recuProvisionE.activeFlagsChanged -ne $false -or $recuProvisionE.serverRestarted -ne $false){
    throw 'Postcheck provisioning inattendu; arreter sans retry'
}
```

Pas de nouveau SQL Editor/Assess obligatoire après ces postchecks réussis, pas de rejeu de rôle/gateway/trial/signer. Ils ne prouvent pas la concordance du **serveur actif**, qui n'a pas chargé runtime.env, ni JWT/RLS interagences, conversions/signatures/providers ou acceptation visuelle. Cela reste dans la campagne après bascule unique.

Sur toute erreur : arrêter les phases suivantes, conserver tous les dossiers ; aucun DELETE/facteur retiré/clé écrasée/history repair/rollback compensatoire improvisé. Plusieurs transactions/HTTP distincts : les phases précédentes peuvent déjà être commises, même si la sortie finale est un échec. Lire reçus/journal localement avant de proposer une continuation bornée ; ne pas relancer Run dans un nouveau dossier pour contourner le checkpoint. Un échec de fermeture privée exige revue même si les postchecks DB passent. Le package ne doit arrêter que son enfant ; ne jamais toucher au serveur propriétaire.

À transmettre ensuite : statuts non secrets des trois phases réellement exécutées, chemins des nouvelles captures, résultats des checkpoints/fin PID/exit et écarts éventuels. Ne pas transmettre QR/HTML, runtime.env, coffre/passphrase, e-mail/UUID, tokens ni logs bruts. Aucun nouveau compte, flag/provider/worker/build/restart/migration/commit/push/déploiement n'est inclus. Maintenir tous les parcours MVP, E1/E2 restant, négatifs interagences, fidélité FR/AR/RTL/mobile/accessibilité et production/recovery/legal/commercial différés.

## 7. Vérification de cette préparation

Sources operator/auth/workflow/runner V2 relues ; noms d'actions, switches, confirmations, statuts et nombres de sessions concordants. Intégrité V2/36 bindings vérifiée localement, aucun fichier du paquet modifié. Aucune exécution d'EnrollAdminTotp, BootstrapAdmin ou Run, aucun secret réel généré, aucun nouvel accès distant. Les blocs PowerShell documentaires et leurs lectures postchecks n'ont pas été exécutés ; l'ancienne preuve Check et la preuve réelle Assess ne valent pas test des futures branches. Les39+5 tests ciblés antérieurs restent leur preuve historique, pas un nouveau run de tests/build. Git diff whitespace PASS sur les documents ciblés et contrôle direct des espaces de fin du nouveau document PASS. Aucun besoin démontré de modifier V2.
