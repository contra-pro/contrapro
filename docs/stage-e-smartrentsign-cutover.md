# SmartRentSign — même projet de développement, une seule bascule

Le propriétaire a confirmé que le build initial sert la landing à `https://dev.smartrentsign.com` derrière Cloudflare Access. La récupération du mot de passe a échoué et le build correctif est prêt dans un répertoire séparé. La marque publique est SmartRentSign. [Profil groupé](stage-e-resource-activation-profile.json).

## Relance corrective récupération du mot de passe

Le rechargement du relais a réussi sur le build correctif. Le chunk 6437 et les 118 ressources JavaScript sont vérifiés en HTTPS, ainsi que les quatre refus anonymes FR/AR par Access. Reprendre l'essai unique ci-dessous dans le profil navigateur du propriétaire. Le rendu authentifié et la connexion du fondateur restent à confirmer. [Preuves HTTPS](stage-e0-e1-managed-acceptance-report.md#https-verification-after-the-relay-restart).

### Rechargement du relais sur le build existant

L'autorisation de redémarrage du 5 décembre 2026 est acquise. Le relai et son enfant sont vérifiés avant l'invite. Le mode suivant réutilise l'artefact et les ressources déjà copiées. Le propriétaire l'exécute dans un nouveau PowerShell 7 privé.

```powershell
& 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\start-recovery.ps1' -RestartExisting -ExpectedBuildId 'Az4MpxcOroxqHpYSc4G0P'
```

À l'invite, faire Ctrl+C dans le terminal SmartRentSign actif, puis Entrée dans le nouveau terminal. Laisser le terminal du tunnel Cloudflare en service. Le lanceur attend la fin des deux processus SmartRentSign concernés et vérifie que les trois ports sont libérés avant redémarrage. Attendre `Ready` et les résultats du contrôle HTTPS des 118 ressources avant de reprendre la récupération.

### Procédure initiale de bascule conservée

Dans un **nouveau PowerShell 7 privé**, exécuter le bloc suivant. Le lanceur vérifie l'artefact, son identifiant, les chemins, les liaisons privées et les ports. Il prépare les ressources du nouveau build avant l'arrêt contrôlé. Au prompt, faire **Ctrl+C dans l'ancien terminal SmartRentSign**, puis **Entrée dans le nouveau**. Laisser le nouveau terminal ouvert après `Ready`.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& '.\scripts\stage-e-grouped\start-recovery.ps1' -ExpectedBuildId 'Az4MpxcOroxqHpYSc4G0P'
```

Le lanceur garde les trois interfaces en loopback et réutilise le relais et la configuration privée. Le diagnostic couvre seulement la demande et le callback de récupération sur l'origine de développement. En cas d'arrêt confirmé du nouveau runtime, l'ancien build est disponible avec la même commande et les arguments `-Previous -ExpectedBuildId '-kYhE1D_4CYF1jF81ZWv3'`. Examiner l'erreur avant de relancer un processus.

1. Dans le profil Chrome habituel, ouvrir la page FR `/fr/forgot-password` sur l'origine HTTPS, puis demander **un seul lien** pour le compte fondateur existant.
2. Ouvrir uniquement le nouveau lien dans ce profil. Si le formulaire s'affiche, saisir le nouveau mot de passe en privé et attendre le statut de réussite.
3. Se reconnecter une fois via `/fr/sign-in`, puis ouvrir `/fr/app` et confirmer l'agence attendue. Conserver les autres cas E1, notamment la récupération réelle AR, dans la campagne.
4. En cas de premier arrêt, conserver l'étape atteinte et le dernier événement `[contratpro-auth]` si présent. `callback_*` localise le retour avant échange ou le rejet de session, selon le champ `stage`. `pkce_code_verifier_not_found` localise la lecture du vérificateur avant le réseau. Un code de réponse Supabase à l'étape `pkce-exchange` localise le refus à l'échange. Ne transmettre aucune valeur d'identification ou de session.

Après réussite réelle de la récupération et de la connexion, reprendre E0–E11 par le contrôle de l'agence et des préconditions signataire et trial en lecture seule. Les 14 groupes gardent leurs autorisations de mutation et budgets distincts. [Campagne complète](stage-e-managed-acceptance-plan.md).

## 1. HTTPS/Access validé

**Checkpoint clos le 4 décembre 2026 UTC.** Les 24 contrôles associent les 19 résultats anonymes précédents aux cinq résultats opérateur confirmés par le propriétaire. `/fr/app`, `/ar/app`, `/fr/platform` et `/ar/platform` ont rendu HTTP 200 avec assertion Access présente. `/api/internal/maintenance/status` a rendu 404 avec assertion présente. Le bilan indique `signedOperatorSessionPassed:true`, `missingOperatorChecks:[]` et `backendStopped:true`. Le facteur MFA exposé a été remplacé et les anciennes sessions révoquées. Réutiliser ces preuves sur les routes et politiques approuvées.

Les anciens essais sur l'URL avec suivi ont testé le marqueur texte. La correction de la page groupée a été validée par le bilan opérateur final. Les sondes et la reconfiguration Cloudflare sont hors du chemin de bascule. Après démarrage autorisé, les tests SmartRentSign sur l'origine HTTPS vérifieront les cookies, l'authentification, les liens invités et les webhooks métier.

## 2. Intégrations confirmées par le propriétaire

- **Google Sheets.** Les deux callbacks HTTPS FR/AR sont enregistrés sur le client Web existant. Les callbacks Dev Tunnels ont été retirés. Le client, son secret et le compte Testing sont repris pour la campagne `drive.file`.
- **Storage.** `contract-documents` reste privé à 10 Mio avec les politiques RLS actuelles. Le propriétaire autorise l'usage de la clé serveur existante uniquement dans le chemin invité contrôlé. Les contrôles d'agences et de chemin restent nécessaires. [Contrôle d’accès Storage](https://supabase.com/docs/guides/storage/security/access-control).
- **Resend.** Domaine `mail.smartrentsign.com` confirmé Verified. L'expéditeur `SmartRentSign <notifications@mail.smartrentsign.com>` correspond au profil. Le propriétaire a configuré le webhook `https://dev.smartrentsign.com/api/delivery/resend` avec `email.sent`, `email.delivered`, `email.failed`, `email.bounced`, et dispose de son Signing Secret. La procédure locale distingue `re_…` de `whsec_…` et vérifie leurs formats. Le droit d'envoyer et celui de lire `GET /emails/:id` pour la réconciliation restent à vérifier dans la campagne autorisée. Une clé Sending access est limitée à l'envoi. Garder la clé existante et relever sa portée actuelle dans la fiche Resend. [Permissions Resend](https://resend.com/changelog/new-api-key-permissions) · [Signature du webhook](https://resend.com/changelog/managing-webhooks-via-api).

## 3. Saisie privée terminée

Le propriétaire a obtenu `SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START`. La lecture locale du statut a confirmé le hash du runtime, la présence du fichier privé et zéro valeur manquante. Reprendre à l'étape 4.

Ouvrir un terminal **PowerShell 7 privé**, distinct de celui d'un serveur et d'une session enregistrée. Exécuter le bloc suivant. Il vérifie Node, les ACL et le hash du runtime, récupère les valeurs utilisables de la configuration locale du même projet, puis masque uniquement les champs manquants. Utiliser les valeurs existantes, en particulier la clé serveur déjà utilisée par Platform Admin et la clé serveur déjà autorisée pour les parcours invités.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& '.\scripts\stage-e-grouped\prepare-private-cutover.ps1' -PrivateTerminal
```

La préparation vérifie les saisies avant de créer `smartrentsign-private.env` dans le dossier privé existant sous `%LOCALAPPDATA%`. Le fichier reste lisible par vous et SYSTEM, hors du dépôt. Le script réutilise un fichier existant validé sans l'écraser. La configuration de l'application et le `runtime.env` source sont repris en lecture seule. Aucun secret n'est affiché. La clé Supabase `NEXT_PUBLIC` est vérifiée comme publique. Le fichier doit rester dans le dossier privé.

Attendre `SMARTRENTSIGN_CUTOVER_ENV_PRESENT_NO_START`. Seul ce résultat est à communiquer. Le contrôle valide la présence et le format des clés et les 17 flags. Leur autorité réelle et le bon fonctionnement SaaS seront vérifiés dans la campagne.

Le bloc suivant est appliqué par le préparateur au fichier privé du futur runtime. La configuration existante du poste ne nécessite aucune copie manuelle de ces flags. A5 rend le module disponible lors de la future bascule. L'exécution des workers reçoit son propre accord.

```dotenv
CONTRATPRO_AUTH_ACCESS_VERIFIED=true
CONTRATPRO_CANONICAL_PROVISIONING_VERIFIED=true
CONTRATPRO_AGENCY_WRITES_VERIFIED=true
CONTRATPRO_CLIENTS_VERIFIED=true
CONTRATPRO_VEHICLES_VERIFIED=true
CONTRATPRO_RENTALS_VERIFIED=true
CONTRATPRO_DOCUMENTS_VERIFIED=true
CONTRATPRO_A1_VERIFIED=true
CONTRATPRO_A2_VERIFIED=true
CONTRATPRO_SIGNING_VERIFIED=true
CONTRATPRO_DELIVERY_VERIFIED=true
CONTRATPRO_RESEND_VERIFIED=true
CONTRATPRO_A3_VERIFIED=true
CONTRATPRO_SHEETS_VERIFIED=true
CONTRATPRO_BILLING_VERIFIED=true
CONTRATPRO_A4_VERIFIED=true
CONTRATPRO_A5_VERIFIED=true
CONTRATPRO_STORAGE_CLEANUP_VERIFIED=false
```

## 4. Démarrage de l’artefact standalone déjà compilé

Le 4 décembre 2026 UTC, le build webpack a compilé, validé TypeScript, généré 13 pages statiques et produit l'artefact standalone avec le code de sortie 0. L'identifiant du build est `-kYhE1D_4CYF1jF81ZWv3`. Aucune compilation supplémentaire n'est nécessaire. Utiliser un terminal PowerShell 7 propriétaire privé et le laisser ouvert. Le bloc vérifie l'identité de l'artefact, prépare les ressources et lance la version compilée. La copie a été refusée dans la console agent et n'a pas eu d'effet.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$srsNode = 'C:\Program Files\nodejs\node.exe'
$srsPublicProfile = Get-Content -Raw -LiteralPath '.\docs\stage-e-resource-activation-profile.json' | ConvertFrom-Json
$srsRuntime = Get-Content -Raw -LiteralPath $srsPublicProfile.runtimeProfile | ConvertFrom-Json
$srsPrivate = Join-Path (Split-Path -Parent $srsPublicProfile.runtimeProfile) 'smartrentsign-private.env'
$srsRuntimeHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $srsRuntime.runtimeFile).Hash
if ($srsRuntime.projectRef -ne 'gllsiklbvqpxzucvkehw' -or $srsRuntimeHash -ne $srsRuntime.runtimeSha256 -or
    !(Test-Path -LiteralPath $srsPrivate -PathType Leaf)) { throw 'Préparation privée non reconnue.' }
$srsApp = Join-Path (Get-Location).Path 'apps\web'
$srsOut = Join-Path $srsApp '.next-srs-dev'
$srsStandalone = Join-Path $srsOut 'standalone\apps\web'
$srsStandaloneDist = Join-Path $srsStandalone '.next-srs-dev'
foreach ($srsPath in @($srsApp, $srsOut, (Join-Path $srsOut 'standalone'), (Join-Path $srsOut 'standalone\apps'),
        $srsStandalone, $srsStandaloneDist, (Join-Path $srsApp 'public'), (Join-Path $srsOut 'static'),
        (Join-Path $srsStandalone 'public'), (Join-Path $srsStandaloneDist 'static'))) {
    if (Test-Path -LiteralPath $srsPath) {
        $srsItem = Get-Item -Force -LiteralPath $srsPath
        if (!$srsItem.PSIsContainer -or ($srsItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Chemin de ressource standalone invalide ou redirigé.'
        }
    }
}
if ((Get-Content -Raw -LiteralPath (Join-Path $srsOut 'BUILD_ID')).Trim() -cne '-kYhE1D_4CYF1jF81ZWv3' -or
    !(Test-Path -LiteralPath (Join-Path $srsStandalone 'server.js') -PathType Leaf)) {
    throw 'Artefact standalone attendu absent ou différent.'
}
if (@(Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000,3001,3010).Count -gt 0) {
    throw 'Un port de bascule est occupé. Laisser le processus existant en place.'
}
Copy-Item -LiteralPath (Join-Path $srsApp 'public') -Destination $srsStandalone -Recurse -Force
Copy-Item -LiteralPath (Join-Path $srsOut 'static') -Destination $srsStandaloneDist -Recurse -Force
$env:NEXT_TELEMETRY_DISABLED = '1'
& $srsNode "--env-file=$($srsRuntime.runtimeFile)" "--env-file=$srsPrivate" '.\scripts\stage-e-grouped\cloudflare-start.mjs' StartAfterAccessProof
if ($LASTEXITCODE -ne 0) { throw 'Lancement interrompu. Conserver le diagnostic avant toute reprise.' }
```

Le contrôleur instancie les deux relais en loopback et le backend isolé en loopback 3010 en premier plan, avec un secret d'attestation éphémère en mémoire. Aucun changement aux clés existantes. Ctrl+C dans ce même terminal ferme les relais et arrête le processus enfant. En cas de problème, conserver l'ancien serveur hors tunnel, arrêter la nouvelle session et couper les routes exposées. Vérifier un accès propriétaire FR/AR, les cookies Secure, les callbacks sur l'hôte canonique, le refus de l'Origin inattendue et le refus 401 du webhook sans signature avant la campagne.

### Contrôles en lecture après Ready

- Ouvrir les pages invité `/fr/sign`, `/ar/sign`, `/fr/contract` et `/ar/contract` sans jeton. Relever le rendu localisé et le refus attendu en l'absence d'un lien valide. La consommation d'une vraie invitation appartient à E6.
- Dans les sessions opérateur existantes, ouvrir `/fr/app`, `/ar/app`, `/fr/platform` et `/ar/platform`. Relever la page visible et l'état d'authentification. Si la preuve Platform Admin est expirée, reporter le contrôle authentifié jusqu'à l'autorisation d'un OTP réel.
- Dans la session du fondateur et l'agence **ContratPro E2 TEST 01**, consulter `/fr/app/team`. Vérifier le membre actif et la disponibilité de l'action de signataire A1. Le trial ne conditionne pas cette action. Attendre l'accord de mutation avant de l'utiliser.
- Dans `/fr/app/billing`, vérifier le catalogue `contratpro_dev_acceptance_v1` v1 à 0 MAD, le trial de 14 jours encore inutilisé et les quotas finis. Attendre le feu vert distinct après vérification des ressources et des identités de campagne.

## 5. Campagne fonctionnelle

Utiliser le [plan de preuves E0–E11](stage-e-managed-acceptance-plan.md) comme registre unique. Chaque ligne reste ouverte jusqu'à preuve réelle. Regrouper dans l'accord de campagne les identités et agences de test, les écritures synthétiques permises, les destinataires et le tableur contrôlés, les budgets d'effets et les règles d'arrêt.

| Ordre | À valider dans la même campagne |
| --- | --- |
| E0–E2 | Origine applicative canonique, cookies Secure, compte agence et Admin, JWT, refresh, logout, expiration, onboarding, équipe/RBAC, sélection et isolation entre deux agences. Pour accepter l'inscription réelle dans ce même build, fournir la version juridique effectivement approuvée et faire valider sa liaison avant build. `approvedLegalRelease` est actuellement `null`. Préparer le signataire fondateur dans `/fr/app/team`. |
| E3–E6 | Après l'accord distinct sur le trial non commercial, couvrir Clients/conducteurs, Véhicules, cycle complet de location et comptabilité location, branding/paramètres, modèles FR/AR PDF/DOCX, clauses/champs, prévisualisation, génération et Storage privé. Vérifier signatures agence puis client, typed/drawn, consentement, preuve, récupération et PDF final. |
| E7–E8 | Email métier signé et webhook, stipulations sur les codes séparés, WhatsApp manuel, rappels/reprise, Sheets OAuth FR/AR, portée `drive.file`, même ligne et idempotence, révocation et erreurs de fournisseur. Contrôler les destinataires, le tableur et les budgets avant les effets réels. |
| E9–E11 | Archives et recherche, facturation technique, quotas/entitlements, workers bornés et arrêt propre, concurrence et reprise, tests négatifs JWT/RLS/Storage/cross-tenant, audit FR/AR RTL desktop/mobile et accessibilité. |

Le trial de 14 jours démarre dans `/fr/app/billing` uniquement après disponibilité réelle et consentement distinct. Le worker autorisé utilise sa configuration de développement et `CONTRATPRO_WORKER_ORIGIN=http://127.0.0.1:3010` dans son propre processus. Le backend reste en mode production et exige le jeton de maintenance sur les routes internes. Paiement commercial, qualification de production et toutes les obligations du [tracker MVP](mvp-tracker.md) restent suivis.
