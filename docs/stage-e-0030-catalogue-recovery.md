# Stage E — correction ciblée 0030 et continuation catalogue/gateways

Cette procédure est close. Le SQL 0030 rejeté est conservé à l’identique dans `supabase/migration-candidates/rejected-0030-auth-schema-usage/20261202003000_billing_auth_schema_usage.sql`. Les anciennes commandes et leurs chemins documentent cette tentative. [La lignée du projet Dev](migration-execution.md#managed-development-lineage-through-0032) identifie Auth Bridge V2 comme l’artefact appliqué.

2026-12-02 UTC. Développement uniquement : `gllsiklbvqpxzucvkehw`. Statut : **ROOT_CAUSE_IDENTIFIED / OFFLINE_CORRECTION_PREPARED / OWNER_APPLICATION_PENDING**.

## Cause et état établis

Le propriétaire a exécuté le diagnostic READ ONLY : catalogue/receipt/audit de catalogue0, sept gateways0, historique30 exact0000–0029, Auth4, mapping Admin actif/éligible1, aucun abonnement/trial. La policy `billing_admin()` est celle d'Email OTP, sans ancien garde AAL2. `contratpro_billing_writer` peut EXECUTE `auth.uid()`/`auth.jwt()` mais n'a pas USAGE sur leur schéma.

La fonction publique `contratpro_billing_platform(text,jsonb)` créée par0024 est SECURITY DEFINER, propriétaire billing_writer. Elle appelle `app_private.billing_admin()`, fonction SECURITY INVOKER possédée par ce même rôle. Le helper Email OTP est SECURITY DEFINER/postgres et peut donc réussir, tandis que la lecture de mapping suivante appelle directement `auth.uid()` sous billing_writer. La résolution de `auth.uid()` exige **USAGE du schéma et EXECUTE de la fonction**. L'absence de USAGE établie explique le42501 avant l'INSERT catalogue. Il ne s'agit pas d'un échec SMTP, OTP, TOTP ou d'une nécessité de modifier le JWT. Le message SQL complet historique n'a pas été conservé ; cette conclusion lie le privilège effectif observé à l'instruction obligatoire du code, sans inventer un CONTEXT absent.

Pour l'audit, le wrapper et la fonction déléguée fixent `set_config('contratpro.billing_internal','true',true)` dans la transaction avant l'INSERT. `billing_scope` utilise dans USING **et** WITH CHECK `agency_id = nullif(current_setting('contratpro.billing_agency',true),'')::uuid OR current_setting('contratpro.billing_internal',true)='true'`. Le contexte catalogue peut avoir agency_id NULL : la seconde branche reste vraie. Le writer possède INSERT/SELECT. **Aucune correction RLS nécessaire.** Les caller authentifiés n'accèdent pas aux tables ni au rôle writer ; une valeur GUC choisie par un caller ne dispense pas de `billing_admin()` ni des ACL. Ne pas attribuer de droit global au propriétaire d'agence.

## Correctif et limites

`supabase/migrations/20261202003000_billing_auth_schema_usage.sql` ajoute seulement `GRANT USAGE ON SCHEMA auth TO contratpro_billing_writer` puis l'historique0030 dans la **même transaction**. Aucun changement de fonction, table métier/Auth, rôle/membership, EXECUTE, CREATE, GRANT OPTION, policy ou RLS. La migration exige le rôle restreint, les contrats RPC/Email OTP, le checkpoint diagnostiqué et la policy audit exacte. Elle contrôle les droits du SQL login pour accorder ce USAGE ; si `0030_SCHEMA_GRANT_AUTHORITY_REQUIRED_NO_ESCALATION` survient, arrêt, aucune escalade/membership improvisée et aucun OTP. Les droits SQL nécessaires ne sont pas présumés à partir du simple nom postgres.

Snapshots internes avant/après des ACL autres schémas, privileges auth sauf le seul nouveau USAGE, memberships, default ACLs, fonctions, relations, policies et compteurs critiques. Toute divergence annule le grant et l'enregistrement0030. Aucun objet temporaire, aucun état requis après COMMIT. Advisory try-lock, statement10s/lock2s/idle30s. Sur erreur : ne pas rejouer ; le postcheck indépendant établit si0030 est réellement committée. Aucun REVOKE de compensation aveugle après une migration déjà committée ; la restauration automatique ne concerne que le rollback transactionnel de l'exécution échouée.

SHA256 migration : `209160172fab2f57f0c771608fc180d7f532308a989c2e30bd74178e1db247d2`.

Postcheck indépendant : `supabase/verification/stage-e-0030-postcheck.readonly.sql`, SHA256 `01e378cfd77667b84fbc09c9713f955eecd919649de5f728935da87cf0291a67`. READ ONLY/REPEATABLE READ, mêmes bornes, un JSON et ROLLBACK. Attendu `passed=true`, tous checks true, `0030_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED`, history_rows31. Il ne prouve pas encore qu'un appel catalogue authentifié a réussi.

## Application propriétaire et postcheck — aucune demande OTP

PowerShell7 Core privé. Utiliser la politique d'exécution existante ; aucun Bypass, effacement d'environnement ou modification de lean-ctx. Ce bloc ne se connecte pas à la base : le propriétaire exécute les deux fichiers manuellement dans **SQL Editor du projet exact**. Le nom postgres n'est pas une preuve de projet.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
function Copy-VerifiedStageSql([string]$Path, [string]$Sha) {
    if ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Sha) {
        throw 'Hash SQL incorrect : arrêt.'
    }
    Get-Content -Raw -Encoding UTF8 -LiteralPath $Path | Set-Clipboard
}
Copy-VerifiedStageSql '.\supabase\migrations\20261202003000_billing_auth_schema_usage.sql' `
    '209160172fab2f57f0c771608fc180d7f532308a989c2e30bd74178e1db247d2'
Write-Host 'SQL Editor gllsiklbvqpxzucvkehw : collez TOUT le bloc et exécutez UNE fois.'
if ((Read-Host 'Après exécution sans erreur, tapez exactement 0030_EXECUTEE') -cne '0030_EXECUTEE') {
    throw 'Arrêt : ne pas rejouer la migration. Utiliser le postcheck indépendant pour inspection.'
}
Copy-VerifiedStageSql '.\supabase\verification\stage-e-0030-postcheck.readonly.sql' `
    '01e378cfd77667b84fbc09c9713f955eecd919649de5f728935da87cf0291a67'
Write-Host 'SQL Editor : remplacez le contenu par ce postcheck, exécutez puis vérifiez passed=true et TOUS les checks=true, history_rows=31.'
Write-Host 'Ne poursuivre au bloc suivant que lorsque ce résultat est réellement obtenu.'
```

En cas d'erreur de migration, on peut copier/exécuter uniquement le postcheck READ ONLY avec les mêmes deux commandes de vérification/copie ; aucun rejeu de0030. Ne pas fabriquer son historique si le USAGE existe mais le reste du checkpoint ne correspond pas.

## Reprise courte du lot existant, seulement après postcheck PASS

Un dérivé mécanique du **même** séquenceur est nécessaire parce que l'ancien paquet immuable n'accepte que30versions. Originaux80bindings/manifeste `4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479` et capture échouée préservés. Pas de nouvelle couche d'Auth ni de nouvelle architecture. Différences : chemins de version, parent-pin original, histoire exacte31/limite32/résultat31 et vérification USAGE/EXECUTE avant tout login/OTP. Le générateur offline `stage-e-0030-derive.mjs` décrit/teste exactement ces différences ; ne pas le relancer sur les sorties existantes. Les limites, autorisations, TLS verify-full, secret transport, refus env/preload, non-retry, coffre avant insert, transaction des7gateways et fermetures sont réutilisés.

Nouveau manifeste90bindings : `scripts/stage-e-provision-current-0030.manifest.json`, SHA256 `debe21d0b7efb98b55e24b5949a05a20ce0fcf43314952a6523fe59bd22a1e7a`. Les80bindings antérieurs sont conservés dans cette union avec leur manifeste parent. Nouvelle capture exclusive sous le même répertoire privé `ContratPro-E-current` ; **jamais réutiliser/éditer la capture consommée**. Aucun coffre/runtime n'y était présent, et le propriétaire a confirmé les7gateways vides. Aucun secret préexistant ne sera remplacé : toute gateway non vide fait arrêter le nouveau baseline avant OTP. Le plan exact existant est réutilisé, un plan divergent est refusé ; aucune réinitialisation du trial ni aucun replay founder/Admin/migration.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'Ouvrir PowerShell 7 Core ; aucun contournement de policy.'
}
if ((Read-Host 'Uniquement après le vrai postcheck passed=true/tous checks=true/31 : tapez 0030_POSTCHECK_PASSED') -cne '0030_POSTCHECK_PASSED') {
    throw 'Pas de reprise ni OTP.'
}
$entry = 'C:\Users\lenovo\contratpro\scripts\stage-e-provision-current-0030.ps1'
$manifestSha = 'debe21d0b7efb98b55e24b5949a05a20ce0fcf43314952a6523fe59bd22a1e7a'
& $entry -Action Check -ManifestSha256 $manifestSha
$attempt = & $entry -Action Prepare -ManifestSha256 $manifestSha `
    -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if ($attempt.status -cne 'CURRENT_PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION') {
    throw 'Préparation arrêtée : préserver les preuves.'
}
& $entry -Action Provision -ManifestSha256 $manifestSha `
    -CaptureDirectory $attempt.capture `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed `
    -PrivilegedSqlLoginAcknowledged -AuthorizeOneEmailOtp `
    -AuthorizeTechnicalCatalogue -AuthorizeInitialGateways
```

Confirmation inchangée : **E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL**. Un seul envoi/verify Email OTP privé8chiffres, après les contrôles DB de0030 ; aucune répétition Password Reset, VerifyLogin autonome, bootstrap ou TOTP. Masqués : mot de passe SQL, e-mail/mot de passe du même Admin, passphrase du futur coffre≥24/confirmation et code8chiffres. Ne rien transmettre en chat. Pas de génération par l'agent. Attendu : `CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL`, keysMatched7/historyRows31, trialStarted=false/flagsChanged=false/serverRestarted=false et operator-exit exited=true/exitCode0/stderrCharacters0. Erreur/ambiguïté => arrêt sans retry, conservation du coffre et des preuves, contrôle ciblé du checkpoint déjà atteint.

## Tests et portée

67tests offline PASS :4migration/postcheck/source-diff/intégrité,34séquenceur et29gardes. Nouveaux cas : absence USAGE arrêt avant Auth/OTP/entropie/coffre, historique ancien/futur refusé,42501 catalogue sans clé/retry avec fermeture, réutilisation catalogue exact et préservation des preuves. Parser SQL PASS, syntaxe PowerShell via Parser de l'hôte PASS, Node Check du nouveau manifeste PASS sans connexion. Les SQL PL/pgSQL n'ont **pas** été exécutés nativement ou à distance par l'agent ; fixtures DB/API simulées ne valent pas un succès managed. La reproduction réelle et le postcheck propriétaire restent nécessaires. Aucun build, restart, activation de flag, OTP, trial ou mutation distante effectué.

Tout le MVP E1–E11/P0–P12 reste conservé. Après ce lot : DOCX confinement/LibreOffice/polices/licences, Storage invité/HTTPS, Email métier/WhatsApp/Sheets et budgets, signer normal après entitlement, workers bornés, une bascule build/restart puis vrais JWT/RLS/CRUD/lifecycle/documents/signatures/quotas/interagences et audit redesign FR/AR/RTL. Trial différé jusqu'aux ressources prêtes ; commercial/legal/recovery restent des exigences de production.
