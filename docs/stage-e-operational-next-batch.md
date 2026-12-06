# Stage E — après catalogue et gateways, lot ressources/runtime/activation

## Mise à jour du2026-12-03 — préparation runtime close

Résultat réel propriétaire RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION,7matches/10variables/6sources, font/LO non liés, aucune activation/trial/signataire/restart/provider. Profil privé prepared-5b3eb3c497a1479a852881be0e74814f conservé. **Le bloc Prepare ci-dessous est désormais historique et ne doit pas être relancé.** Le [runbook ressources/bascule courant](stage-e-resources-and-single-cutover.md) remplace les étapes suivantes : police officielle/OFL préparée, sources qualifiées structurellement et PDF embarqué testé, raccordement natif request+worker réalisé mais fermé jusqu'à qualification. V1 native et tous pins préservés. Compilation/LO/visuel et choix Storage/HTTPS/providers restent ouverts ; ne pas confondre tests simulés avec qualification réelle. Aucun serveur/clés/flag modifié.

2026-12-03 UTC, résultat réel reçu du propriétaire : **CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL**. Catalogue et sept gateways ACKNOWLEDGED,11clés générées par le séquenceur validé, keysMatched7/historyRows31/preservationVerifiedtrue, Email OTP envoyé/vérifié ACKNOWLEDGED ; trialStartedfalse/signerDesignatedfalse/flagsChangedfalse/serverRestartedfalse. **Ce provisioning est clos.** Ne rejouer ni Check/Prepare/Provision de génération, catalogue, gateways, founder bootstrap, mapping Admin, migrations ou postchecks manuels. Le coffre et runtime.env existants restent les seules sources de clés ; aucune rotation ni nouvelle génération.

## Prochain lot cohérent et ordre réel

1. Préparer maintenant une référence privée au runtime existant et aux six sources PDF/DOCX déjà produites. Aucun chargement de secrets/flags dans le serveur, aucune reconnexion Supabase/OTP, aucun coffre déchiffré, aucune ressource régénérée.
2. Grouper les ressources locales : police+licence et rendu FR/AR, LibreOffice existant ou autorisation d'installation s'il manque, compilation/qualification native et raccordement du convertisseur. Préparer en parallèle Storage invité, HTTPS et configs fournisseurs ; pas d'envoi/synchronisation réelle.
3. Quand le profil des modules choisis est réellement prêt : autorisation d'une **seule compilation et d'un seul redémarrage standalone** avec le runtime existant et les flags précis. Cette bascule n'est pas réalisée ici.
4. Désigner le fondateur comme signataire via **A1 normal**, après chargement de sa clé/activationA1. **Le trial n'est pas nécessaire à signer-grant** : cette exigence appartenait à l'ancien outil Hybrid, pas au RPC courant. Le code réel contrôle owner, adhésion/identité actives, MAC/JWT/agence/révision, rôle dédié contracts.sign et dernier owner. Préparer cette désignation avant consommation des14jours ; jamais SQL direct ni dropdown de remplacement de rôles.
5. Quand les ressources de campagne sont prêtes et après accord explicite de consommation : trial14jours via le fondateur et la facturation normale, puis uploads modèles et campagne métier/signatures. Les signatures de contrats et les écritures tarifées restent soumises aux entitlements/quotas. Ne pas lancer les anciens Hybrid Trial/Signer (AAL2/ancien reçu/ancien historique).

## Bloc exécutable maintenant — fichiers privés seulement

Deux petits outils dans le dossier groupé existant réutilisent les validateurs/pins109, helpers ACL/reparse/exclusive-create et fichiers existants ; ils ne constituent pas un nouveau provisioning. Le wrapper vérifie owner+SYSTEM, capture succès/exit propre, hashes coffre/runtime, états ACK et clôture des sessions/SQL. Cette validation sert à réutiliser les fichiers, pas à répéter un audit distant. Le profil contient des **chemins+empreintes**, pas les valeurs des clés. Les sources originales ne sont pas modifiées ou copiées, les clés ne sont pas chargées dans process.env. Sortie privée sous `%LOCALAPPDATA%\ContratPro-E-runtime\prepared-*`.

SHA256 outils :

- `scripts/stage-e-grouped/prepare-runtime.ps1` : `4ba36dc8ac203596d788e5889c6a303e8edad177387f16bc66add9523ba23c8a`.
- `scripts/stage-e-grouped/operational-next.mjs` : `e8cc875c2ef7ac319a7434f8a1b2fa68e495f35bc6fcc120934dd156a63c3388`.

Dans le même terminal privé que le succès, `$attempt.capture` désigne la capture réussie. Sinon entrer seulement son chemin local dans Read-Host, jamais une clé/passphrase. Les trois chemins de ressources sont facultatifs à cette préparation : les laisser vides ne marque pas les ressources prêtes ; cela produit le runtime privé et les blocages précis sans nouvelle connexion. S'ils sont déjà connus, les renseigner ensemble avant exécution pour grouper la qualification de métadonnées. Le script ne recherche pas dans les dossiers personnels.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'PowerShell 7 Core requis, terminal privé distinct du serveur.'
}
$capture = $null
$existingAttempt = Get-Variable -Name attempt -ErrorAction SilentlyContinue
if ($null -ne $existingAttempt -and $null -ne $existingAttempt.Value) {
    $capture = $existingAttempt.Value.capture
}
if ([string]::IsNullOrWhiteSpace($capture)) {
    $capture = Read-Host 'Chemin local de la capture SUCCESS, dossier attempt-… uniquement'
}

# Chemins publics locaux seulement ; laisser vides si les ressources ne sont pas encore disponibles.
$fontFile = ''
$fontLicenseFile = ''
$libreOfficeRoot = ''

$expected = @{
    '.\scripts\stage-e-grouped\prepare-runtime.ps1' = '4ba36dc8ac203596d788e5889c6a303e8edad177387f16bc66add9523ba23c8a'
    '.\scripts\stage-e-grouped\operational-next.mjs' = 'e8cc875c2ef7ac319a7434f8a1b2fa68e495f35bc6fcc120934dd156a63c3388'
}
foreach ($file in $expected.Keys) {
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant() -cne $expected[$file]) {
        throw 'Empreinte outil incorrecte : arrêt.'
    }
}
& '.\scripts\stage-e-grouped\prepare-runtime.ps1' `
    -SourceCapture $capture -PrivateTerminal `
    -FontFile $fontFile -FontLicenseFile $fontLicenseFile `
    -LibreOfficeRoot $libreOfficeRoot
```

Attendu : **RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION**, runtimeVariables10/keysMatched7/sourceAssets6/trialStartedfalse/flagsChangedfalse/serverRestartedfalse. Onze clés existent dans le coffre ; dix variables sont consommées par le runtime, la clé billing ne dispose pas d'une variable consommée et n'est pas inventée. Conserver le chemin `runtime-prepared.json` privé ; ne pas publier son contenu. Le script échoue si le mauvais attempt, un échec/timeout, une fermeture non confirmée, des hashes divergents, un lien/reparse ou une ACL unsafe sont observés. Il conserve le dossier produit, sans retry/cleanup automatique. Aucun besoin de ressaisir les mots de passe, d'OTP ou de passphrase du coffre.

Les six sources existantes sont réutilisées à `.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce` ; manifestSHA `2d7cf305…d9e3ae2b`. PDF français/arabe sources1page, DOCX placeholders/RTL et mappings/signatures agence/client sont hash-vérifiés. Ce sont des sources synthétiques non téléversées et non converties, pas une qualification visuelle d'un contrat rempli.

## Seuls blocages indispensables et interventions groupées

| Groupe | À établir pour activation complète | Ce qui n'est pas à refaire |
|---|---|---|
| DOCX local | Autorisation ponctuelle supportée csc/exécution probes ; chemin/version LibreOffice, licence et empreinte de son arbre runtime ; qualification LPAC/Job et raccordement à l'application. | Source C# existante réutilisée ; pas de réécriture du convertisseur, Docker/VM ou modification réseau propriétaire. |
| Police/PDF | Chemin de police FR/AR et licence d'embarquement ; hash/version, glyphes, rendu accents/arabe/bidi/pagination et PDF final. | Fixtures/configurations déjà produites, aucun téléchargement/installation implicite. Arial Windows audité précédemment ne vaut pas licence d'embarquement/Linux approuvée. |
| Invité/HTTPS | Autorité serveur Storage invité revue et stockée privément, origine HTTPSdev/callbacks/liens invités/webhooks/OAuth cohérents. | Bucket contract-documents privé et clés existants acquis ; jamais de clé privilégiée navigateur ni bucket public. |
| Fournisseurs | Email métier Resend API/from/domaine/webhook, OAuth Sheets/scopes/utilisateur de test/fichier dédié ; budgets envois/requêtes et premiers ticks workers explicitement autorisés. | SMTP Auth et Admin Email OTP déjà réussis. WhatsApp reste manuel. Ces configs bloquent leurs parcours, pas la préparation locale ni la désignation A1 elle-même. |
| Bascule | Profil des modules prêts figé, runtime privé lié, validation de ressources/code, autorisation stop/build/restart groupés. | Serveurs3000/3002 préservés ici ; aucun rebuild par module. |

Le runtime préparé garde activationAuthorized=false/trialReady=false. Des métadonnées de police ou le hash soffice ne ferment pas leur licence, le shaping ou la sandbox. Le host natif actuel est une source non compilée ; **l'application instancie encore ContainerDocxConverter via CONTRATPRO_DOCX_IMAGE**. Ne pas mettre un chemin Windows dans DOCX_IMAGE : ce n'est pas un adaptateur natif. Le raccordement reste à réaliser après qualification du host, avant le build final. C'est une dépendance de code ouverte, pas une configuration propriétaire inventée.

Les modules restent tous suivis : Clients/conducteurs ; Véhicules ; locations/départ/retour/prolongation/cautions/paiements ; modèles PDF/DOCX/clauses/champs/preview/génération ; agence puis client typed/drawn/preuves/PDFfinal ; Email/WhatsApp/Sheets ; facturation/quotas ; équipe/signataire/branding/paramètres ; archives/rappels/workers. Activer les flags seulement pour les dépendances satisfaites ; RESEND/SHEETS et exécutions workers restent fermés sans leurs accords/configs. STORAGE_CLEANUP, paiements commerciaux et Google sign-in optionnel restent désactivés. Aucun module manquant n'est supprimé du MVP ni déclaré accepté par flag.

## Commandes natives déjà préparées — autorisation séparée obligatoire

lean-ctx a refusé csc.exe avant exécution ; aucune possibilité d'approbation ponctuelle côté agent n'est disponible dans cette session. **Ne pas retenter via un autre compilateur/outil, modifier l'allowlist ou utiliser un bypass.** Les commandes exactes suivantes sont proposées pour une fenêtre propriétaire autorisée par un mécanisme supporté, pas pour être lancées avec le bloc précédent. Elles créent un binaire, puis des profils LPAC/jeux de test synthétiques et un listener loopback temporaire lors de qualify ; aucun adaptateur réseau/firewall n'est changé. Elles n'utilisent ni clés de l'application ni base de données. Les cas/rapports sont conservés.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$source = '.\scripts\docx-native\WindowsDocxHost.cs'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $source).Hash.ToLowerInvariant() -cne '948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174') {
    throw 'Source native différente : arrêt.'
}
$exe = '.\.verification\docx-native-host-92e718c4\WindowsDocxHost.exe'
if (Test-Path -LiteralPath $exe) { throw 'Binaire existant : préserver et examiner, ne pas écraser.' }
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' `
    /nologo /noconfig /target:exe /platform:x64 `
    /out:.verification/docx-native-host-92e718c4/WindowsDocxHost.exe `
    /reference:System.dll /reference:System.Core.dll `
    /reference:System.Runtime.Serialization.dll `
    scripts/docx-native/WindowsDocxHost.cs
if ($LASTEXITCODE -ne 0) { throw 'Compilation native arrêtée, aucune qualification.' }
& $exe --self-test
if ($LASTEXITCODE -ne 0) { throw 'Self-test natif arrêté.' }
& $exe --qualify
if ($LASTEXITCODE -ne 0) { throw 'Qualification arrêtée, conserver les preuves ; aucun retry.' }
```

Un PASS qualify ne qualifie **pas LibreOffice** : les sorties indiquent explicitement LIBREOFFICE_NOT_QUALIFIED. Le prochain test conversion exigera son arbre runtime complet/hash-pinné et les fixtures réutilisées, confinement TCP externe/LAN/IPv6/loopback, fichiers, ressources, enfants/timeout/interruption, admission PDF et rendu FR/AR. Pas de commande --convert avec un faux profil ni de fallback non confiné. Conditions RAM2Gio/disque10Gio du host inchangées ; aucun natif démarré ici. Linux reste une exigence de production, pas un motif de toucher au VPS actuel.

## Désignation et trial — parcours normaux préparés

Après la bascule A1 autorisée, utiliser **le profil navigateur du fondateur**, origine `http://localhost:3000`, agence ContratPro E2 TEST01 : ouvrir `/fr/app/team`, dans son propre membre actif saisir **Signataire synthétique E2 01** au champ « Nom déclaré du signataire », cliquer une seule fois **Autoriser la signature**. Ne pas utiliser le sélecteur de rôle. Attendu : membre éligible/signataire actif, rôle owner conservé et contracts.sign ajouté par le rôle dédié, même agence/révision/receipt ; aucune invitation ni nouvel Auth. L'accès client d'une autre agence et la révocation restent à tester en campagne réelle, pas inférés ici.

Quand ressources de campagne prêtes et accord explicite14jours : même fondateur sur `/fr/app/billing`, choisir le catalogue existant `contratpro_dev_acceptance_v1` version1,0MAD/trial14jours et uniquement **Démarrer l’essai configuré**. Ne pas cliquer sur demande/changement/renouvellement d'abonnement ni simuler un paiement. Attendu : une subscription trialing/trial_history et dates14jours, quotas finis sans remise à zéro. Aucun Admin OTP/TOTP requis pour cette action fondateur normale ; aucun SQL direct. Aucun de ces deux formulaires n'est soumis par l'agent dans ce lot.

## Validation de préparation et portée

12tests Node ciblés PASS : reçu/runtime existants, refus outcomes/binding/clé/fermetures divergents, absence de fuite vers navigateur, réutilisation/hash des6sources, pages PDF/RTL DOCX et contrat A1 sans trial. Check hors ligne et syntaxe PowerShell PASS ; lint/whitespace PASS. Les tests de reçus sont synthétiques ; la capture privée de succès n'est pas encore relue par l'agent faute de chemin fourni, le bloc propriétaire réalise la vérification locale de réutilisation. Aucun nouveau test de migration/Auth ni compilation de production lancé.

Les clôtures sont fondées sur le résultat réel propriétaire et limitées à leur portée ; elles ne déclarent pas la campagne fonctionnelle, l'isolationJWT/RLS, l'UI/RTL/mobile/accessibilité, la signature/Storage ou la production acceptés. Garder E1/E2 restants, E1–E11/P0–P12, audits redesign, recovery/backup/legal/commercial/monitoring/Linux et toutes les intégrations. Catalogue/gateways/permissions/Bridge/Admin restent clos ; trial et signataire non exécutés. Aucun commit/push/déploiement.
