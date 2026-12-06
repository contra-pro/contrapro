# Stage E — bridge Auth existant, correction0030 compatible Managed

**Suite provisioning close —2026-12-03 propriétaire.** Catalogue+11clés/7gateways ACK, keysMatched7/history31/preservationtrue, OTPsend/verify ACK, sans trial/signer/flags/restart. Les reprises ci-dessous sont historiques et ne doivent plus être exécutées. [Lot opérationnel ressources/runtime/activation](stage-e-operational-next-batch.md) utilise le coffre/runtime existants sans nouvelles clés/OTP ni replay SQL. Bridge0030 et étapes Admin/founder restent définitivement clos.

## Reprise courante — correction locale de saisie

Bridge0030 demeure réel PASS/22checks/history31 et clos. Le nouvel arrêt survient au guard local de saisie avant coffre/SQL/Auth/OTP, sans effet catalogue/gateways. Utiliser désormais [le bloc propriétaire input corrigé](stage-e-provision-private-input.md), qui préserve ce point d'entrée/pin101 mais précise immédiatement champ/condition et permet des corrections locales bornées. Les commandes Bridge ci-dessous restent historiques pour cette version de saisie ; **aucun SQL/postcheck/diagnostic Auth de ce document n'est à rejouer**. Tout le provisioning et scope MVP inchangés, aucun trial.

## Actuel — Bridge0030 validé, reprise autorisée

2026-12-02 UTC, preuve réelle rapportée par le propriétaire : `0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED`, passed=true,22checks=true, history_rows31, trial_started=false. **Correctif Auth Bridge clos.** Les états d'attente et blocs SQL plus bas sont historiques : ne pas les rejouer. Aucun nouveau diagnostic demandé.

Le propriétaire autorise la reprise immédiate du lot existant, un seul envoi/verify Email OTP privé. Le bloc ci-dessous crée une **nouvelle capture exclusive** ; il ne réutilise ni ne modifie les captures consommées. Catalogue technique sans attribution,11clés privées/coffre durable puis7gateways atomiques, contrôles et fermetures existants conservés. Pas de trial, abonnement, changement de flag, chargement automatique de runtime.env, compilation ou redémarrage. Les contrôles internes du séquenceur restent obligatoires ; ce ne sont pas un rejeu des postchecks SQL manuels clôturés.

Dans **PowerShell7 Core privé distinct du terminal du serveur**, en respectant les policies/runtime existants, sans Bypass ni effacement de variables :

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'PowerShell 7 Core requis.'
}
$entry = 'C:\Users\lenovo\contratpro\scripts\stage-e-provision-bridge.ps1'
$manifestSha = 'c0c6e49d3848a0974a191c575c3d3bbba3a7e158d04747019519b90f0071487c'

& $entry -Action Check -ManifestSha256 $manifestSha

$attempt = & $entry -Action Prepare -ManifestSha256 $manifestSha `
    -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if ($attempt.status -cne 'CURRENT_PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION') {
    throw 'Préparation arrêtée : conserver les preuves ; ne pas relancer.'
}

& $entry -Action Provision -ManifestSha256 $manifestSha `
    -CaptureDirectory $attempt.capture `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed `
    -PrivilegedSqlLoginAcknowledged -AuthorizeOneEmailOtp `
    -AuthorizeTechnicalCatalogue -AuthorizeInitialGateways
```

Confirmation exacte : **E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL**.

Saisies masquées : mot de passe SQL, e-mail et mot de passe du même Admin indépendant, passphrase du nouveau coffre≥24caractères et confirmation, puis code e-mail8chiffres en conservant les zéros initiaux. Les entrées de coffre sont collectées avant de commencer la fenêtre OTP. Ne transmettre aucun secret dans le chat.

Attendu : `CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL`, keysMatched7/historyRows31/preservationVerifiedtrue, trialStartedfalse/flagsChangedfalse/serverRestartedfalse. Ne pas considérer l'exécution comme réussie avant ce résultat et la fermeture propre sans exception de l'opérateur. En cas d'erreur/ambiguïté : arrêt immédiat sans retry, conserver la nouvelle capture/le coffre éventuel, communiquer seulement le résultat terminal assaini et le chemin de capture. Aucun nouvel accord sur ce même scope n'est à demander avant l'exécution autorisée ; un échec imposerait sa réconciliation avant toute reprise.

Tracker/completion/todo actualisés. Le provisioning réel reste EXECUTION_PENDING, distinct du correctif0030 désormais clos. Toute la suite MVP demeure conservée. Les sections suivantes sont l'historique de préparation et ne rouvrent pas les opérations clôturées.

2026-12-02 UTC. Projet de développement `gllsiklbvqpxzucvkehw`. Préparation locale seulement ; aucun SQL, OTP, trial ou provisioning réel exécuté par l'agent.

## Incident et décision

Le propriétaire rapporte `42501:0030_SCHEMA_GRANT_AUTHORITY_REQUIRED_NO_ESCALATION`, ligne20 du DO. L'ancien0030 s'est arrêté à son garde d'autorité, avant le GRANT et l'INSERT d'historique. Rollback attendu du bloc transactionnel, **pas encore confirmé par le postcheck propriétaire** à la rédaction. Ni l'erreur ni le nom postgres ne prouvent seuls l'état committé.

L'incompatibilité est précise : dans cet environnement Managed, postgres peut utiliser les helpers Auth mais ne possède ni le schéma géré ni son USAGE WITH GRANT OPTION. La capture sémantique existante l'avait établi : helpers appartenant à supabase_auth_admin, postgres non-superuser ; autorité ADMIN sur les rôles applicatifs issue de supabase_admin avec INHERIT/SET false. Le GRANT de schéma proposé ne correspondait pas à cette autorité. Le garde l'a refusé sans tenter une escalade ; il ne sera ni supprimé ni contourné. Ne pas modifier le schéma Auth, ses propriétaires, ses grants ni les rôles fournisseur.

Solution : **réutiliser `app_private.provisioning_subject()`**, déjà présent et sémantiquement rapproché du préfixe dans la revue fidèle. Ce bridge postgres-owned, SECURITY DEFINER, sans argument ni accès aux tables, retourne seulement le sujet du JWT courant. Il exige session_user authenticator, rôle authenticated, types/subject/role/issuer/audience/is_anonymous=false/exp valides et refuse les anomalies. Il ne vérifie pas lui-même une signature cryptographique : il exige le passage par le gateway PostgREST authentifié et ses helpers officiels. Aucun JWT/GUC fictif, aucune identité passée en paramètre.

`billing_admin()` garde d'abord `platform_email_authorized()` puis remplace **uniquement** son `auth.uid()` direct par `app_private.provisioning_subject()`. La preuve Email OTP liée à la session/Auth/email, son expiration/révocation, le mapping et l'identité plateforme active restent obligatoires. Le bridge ne requiert pas de canonical identity ni d'agence pour cet Admin indépendant. Un seul nouveau droit durable : EXECUTE de ce bridge au rôle interne billing_writer ; aucun EXECUTE nouveau aux navigateurs, anon, service_role ou PUBLIC, aucun USAGE Auth.

## Revue du chemin billing, sans nouvel audit global

| Chemin | Contexte et conclusion |
|---|---|
| public.contratpro_billing_platform / before_a4 | SECURITY DEFINER billing_writer ; appelle billing_admin ; aucun auth.uid/jwt direct dans les wrappers. |
| billing_admin après0029 | SECURITY INVOKER sous le writer ; seul auth.uid direct à remplacer. L'ancien auth.jwt/AAL2 de0020 a été remplacé par0029 et ne doit pas revenir. |
| platform_email_authorized / eligible / status / revoke | SECURITY DEFINER postgres, owner déjà capable d'utiliser Auth ; appels auth.uid/jwt conservés dans ce contexte, pas délégués au writer. Les tests/source et le postcheck vérifient ce contexte. |
| billing_member | SECURITY DEFINER rental_writer → rental_member → canonical_auth_user → receipt_auth_uid SECURITY DEFINER postgres. Réutilise les bridges existants, les adhésions actives et la RLS tenant ; aucun ajout de permission d'agence. |
| billing_reviewer_conflict | SECURITY DEFINER rental_writer → canonical_auth_user/receipt_auth_uid, mêmes ACL existantes ; aucune modification. |
| maintenance_platform | SECURITY DEFINER billing_writer → billing_admin, donc bénéficie de la même correction ; aucune exécution worker ni opération maintenance autorisée ici. |
| billing_audit et autres RLS billing | Le RPC fixe billing_internal=true transactionnel avant l'INSERT ; USING et WITH CHECK existants autorisent ce scope interne. Policy et droits table inchangés. |

Le candidat refuse d'avancer si un autre billing writer routine a encore un appel Auth direct ou si le bridge rental/canonical manque. Le postcheck répète ces contrôles en métadonnées, sans requête métier ni JWT simulé. Un succès metadata ne remplace pas les futurs JWT/RLS/interagences réels.

## Artefacts, sélection de version et autorité

Nouveau chemin SQL Editor : `supabase/migration-candidates/sql-editor-0030-bridge-v2/20261202003000_billing_auth_bridge.sql`, SHA256 **dd22dd857278ef7ba04cf9233f87348ec44463b8aa33a4a719e2755aea2e8a5e**.

Postcheck : même répertoire, `postcheck.readonly.sql`, SHA256 **a4578537dc8a2bb71aaf34e4ed9c34ebe6d72770c585ff4278cd787d03e76d27**.

Le numéro logique reste0030 **seulement si l'ancien0030 est réellement absent**. Historique exact30précurseurs et absence d'usage Auth exigés par le candidat ; une exécution déjà committée est refusée. Aucun faux0013–0029 ni0031 artificiel. L'ancien fichier `supabase/migrations/20261202003000_billing_auth_schema_usage.sql`, son postcheck, le pin90bindings et le pin80bindings restent byte-for-byte conservés comme preuves ; ils sont **supersédés pour l'exécution Managed**, pas à rejouer. Le seul chemin approuvé pour cette correction est le nouveau fichier ci-dessus, après confirmation du checkpoint. Ne pas utiliser un runner générique/Supabase CLI qui lirait aveuglément l'ancien0030 du répertoire migrations ; la sélection canonique d'un futur déploiement automatisé reste à réconcilier explicitement avant production.

L'édition de la fonction appartenant au writer réutilise exactement l'autorité ADMIN applicative existante, déjà utilisée par0029. Le candidat n'accorde aucun ADMIN nouveau et ne touche pas aux memberships fournisseur. Dans sa transaction, il capture les options/grantors, prend temporairement l'accès au rôle applicatif pour cette seule édition, puis restaure les options ou enlève uniquement sa self-edge ajoutée. La comparaison finale exige l'égalité de **tous** les memberships/default ACLs ; aucun nouvel accès permanent postgres→writer. Ce n'est pas une prise d'autorité sur supabase_auth_admin. Si cette autorité applicative préexistante n'est plus disponible, arrêt `0030_NO_NEW_ADMIN_AUTHORITY` sans la recréer.

Checksums/contrats du bridge et de billing_admin validés avant mutation ; remplacement limité au corps attendu, owner/mode SECURITY INVOKER/search_path/row_security/ACL de billing_admin inchangés. Bridge inchangé sauf son EXECUTE interne. Toutes les ACL de schéma, y compris auth, les autres fonctions, relations, policies, memberships/default ACLs et compteurs critiques sont comparés avant/après. Toute divergence annule la transaction et l'enregistrement0030. Pas de tables/fonctions temporaires, de RLS désactivée ou de BYPASSRLS accordé. Les gardes sont fail-closed ; aucun retry à leur échec.

## Bloc propriétaire complet — état existant, application, validation

PowerShell privé ; sélection manuelle du projet exact dans Dashboard SQL Editor. Ce bloc copie des fichiers, ne se connecte à aucune base et n'envoie aucun OTP. Respecter les politiques existantes.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
function Copy-VerifiedBridgeSql([string]$Path, [string]$Sha) {
    if ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Sha) {
        throw 'Hash SQL incorrect : arrêt.'
    }
    Get-Content -Raw -Encoding UTF8 -LiteralPath $Path | Set-Clipboard
}

# 1. Ancien postcheck uniquement : ne jamais relancer l'ancien0030.
Copy-VerifiedBridgeSql '.\supabase\verification\stage-e-0030-postcheck.readonly.sql' `
    '01e378cfd77667b84fbc09c9713f955eecd919649de5f728935da87cf0291a67'
Write-Host 'SQL Editor gllsiklbvqpxzucvkehw : exécutez ce postcheck READ ONLY.'
Write-Host 'Attendu : binding_matches=true, history_rows=30, writer_auth_usage=false, history_exact_0000_0030=false, autres checks=true ; passed=false attendu.'
if ((Read-Host 'Après vérification réelle, tapez 0030_ABSENTE_HISTORY30_USAGE_FALSE') -cne '0030_ABSENTE_HISTORY30_USAGE_FALSE') {
    throw 'État0030 non confirmé : aucune mutation.'
}

# 2. Seulement si ce checkpoint réel correspond exactement.
Copy-VerifiedBridgeSql '.\supabase\migration-candidates\sql-editor-0030-bridge-v2\20261202003000_billing_auth_bridge.sql' `
    'dd22dd857278ef7ba04cf9233f87348ec44463b8aa33a4a719e2755aea2e8a5e'
Write-Host 'SQL Editor : remplacez TOUT le contenu par le candidat bridge ; exécutez UNE fois.'
if ((Read-Host 'Une fois cette exécution terminée, tapez EXECUTION_TERMINEE') -cne 'EXECUTION_TERMINEE') {
    throw 'Arrêt. Aucun rejeu.'
}

# 3. Toujours un postcheck indépendant ; aucune répétition de mutation en cas d’erreur.
Copy-VerifiedBridgeSql '.\supabase\migration-candidates\sql-editor-0030-bridge-v2\postcheck.readonly.sql' `
    'a4578537dc8a2bb71aaf34e4ed9c34ebe6d72770c585ff4278cd787d03e76d27'
Write-Host 'SQL Editor : exécutez le postcheck READ ONLY et conservez uniquement son JSON.'
Write-Host 'Attendu : 0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED, passed=true, tous checks=true, history_rows=31.'
Write-Host 'Arrêt ici : aucun OTP, trial ni Provision dans cette intervention.'
```

Si le premier postcheck a **déjà** été exécuté et confirmé, ne pas le rejouer inutilement ; reprendre directement à l'attestation du résultat puis à la copie du candidat. Si history31/USAGEtrue ou un autre checkpoint inattendu apparaît, ne pas appliquer ce dérivé. En cas d'erreur sur le nouveau candidat, ne jamais relancer sa mutation ; le nouveau postcheck indépendant établit l'état avant toute décision.

## Reprise préparée, pas exécutée

L'ancien runner0030 exigeait USAGE Auth : il est également supersédé. Le dérivé mécanique `scripts/stage-e-provision-bridge.ps1/.mjs` utilise maintenant un garde **bridge EXECUTE + corps billing_admin corrigé + auth USAGE toujours absent**, avec exact31versions. Aucune modification du flux Auth, des budgets/TLS/secrets/coffre/gateways/fermetures ou des flags. Anciennes captures et pins conservés, nouvelle capture exclusive au futur Prepare. Si un plan exact existe, réutilisation ; divergence/clé préexistante refuse toute régénération. Aucun OTP demandé dans le présent lot.

Pin101bindings SHA256 **c0c6e49d3848a0974a191c575c3d3bbba3a7e158d04747019519b90f0071487c**, préserve transitivement les90et80bindings antérieurs. Seule commande autorisée ici : Check hors ligne, sans capture ni connexion.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& '.\scripts\stage-e-provision-bridge.ps1' -Action Check `
    -ManifestSha256 'c0c6e49d3848a0974a191c575c3d3bbba3a7e158d04747019519b90f0071487c'
```

Après postcheck réel PASS seulement, la prochaine fenêtre propriétaire sera le même lot catalogue+11clés/7gateways avec un unique Email OTP privé, sans refaire Reset/VerifyLogin/bootstrap/migrations/founder et sans trial. Elle n'est pas exécutée ni implicitement autorisée par ce Check. Les commandes Prepare/Provision sont celles du runner existant avec le nouveau chemin/pin ; attendre l'autorisation de reprendre l'envoi OTP.

## Validation locale et périmètre conservé

71tests offline PASS :8tests ciblés bridge/migration/source/integrité/SQL+PLpgSQL parsing et63tests de séquenceur/gardes réutilisés, réponses DB/SDK synthétiques. La syntaxe PL/pgSQL a été parsée via libpg-query18WASM installé, **sans serveur SQL ni exécution**, pas une compilation/acceptation sous le catalogue managed17.11. PowerShell syntax/Node Check/lint/whitespace PASS. Ancien0030/pins90et80 intacts. Aucune mutation distante, aucun nouvel OTP/secret, aucun build/restart/trial/commit/push/deploy.

Admin Email OTP/mapping, bootstrap founder, migrations0013–0029, D2synthetic, StageA/B1 et autres résultats clos restent acquis. Conserver tout P0–P12/E1–E11, JWT/RLS et multi-agences réels, catalogue/quotas/signataire, Clients/conducteurs/Véhicules/location, PDF/DOCX/confinement/polices/Storage, signatures/preuves/PDFfinal, Email/WhatsApp/Sheets, archives/équipe/branding/workers/rappels, un seul build/restart final et audit redesign FR/AR/RTL/mobile. Production backup/recovery/legal/commercial et sélection de migrations automatisées restent obligatoires ; aucun VPS ou B2 repris.
