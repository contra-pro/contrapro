# Stage E — arrêt local private-input, diagnostics ciblés

**Incident clos —2026-12-03, résultat réel propriétaire.** Le point corrigé a terminé CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL, catalogue/gateways/OTP ACK, keysMatched7/history31/preservationtrue ; aucun trial/signer/flags/restart. Ne plus lancer le bloc de provisioning ci-dessous : [prochain lot ressources/runtime](stage-e-operational-next-batch.md), utilisant les clés existantes et les6sources FR/AR. L'historique de diagnostic et tous pins/captures restent conservés ; aucune migration ou étape Admin/founder à rouvrir.

2026-12-02 UTC. Projet de développement `gllsiklbvqpxzucvkehw`. Auth Bridge0030 reste définitivement clos : preuve propriétaire passed=true/22checks/history31/trialfalse. Aucun SQL, migration, postcheck ou diagnostic Auth à répéter.

## Cause exacte dans le code et limite des preuves

Le propriétaire rapporte `CURRENT_PROVISION_STOP_NO_RETRY`, stage private-input, reason E_CURRENT_GUARD_STOP_NO_RETRY, tous outcomes NOT_ATTEMPTED, databaseCode/authDiagnostic null ; arrêt après le mot de passe Admin, avant la passphrase. Dans `stage-e-provision-bridge.mjs`, le bloc exact est :

```javascript
const dbPassword=await d.ask('dbPassword'),email=(await d.ask('adminEmail')).trim().toLowerCase(),password=await d.ask('adminPassword');
assert.ok(email.length<=320&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&password.length>0&&password.length<=128);
```

Puis seulement viennent les saisies du coffre, `mark('sql-preconditions')` et `openDb`. Le `catch` transforme cette AssertionError en garde générique. Ce contrôle combiné et différé explique exactement **le stade et le manque de précision** observés. Les branches possibles sont e-mail normalisé trop long/format invalide (y compris blanc après trim), ou longueur du mot de passe hors1–128unités UTF-16. Un mot de passe non vide mais incorrect ne peut pas provoquer cet arrêt local : sa vérification Auth arrive après le coffre et les préconditions SQL.

Le wrapper et le décodeur rejettent déjà une valeur brute vide, NUL/CR/LF, plus de4096unités ou8192octets UTF-8. Ces erreurs ont un autre chemin/raison ; elles ne doivent pas être assimilées à l'assertion générique rapportée. Le reçu ancien ne distingue pas les branches et les valeurs ne sont pas journalisées : **le champ réellement refusé ne peut pas être reconstruit**, ne pas prétendre que le mot de passe est incorrect ou demander sa valeur. Deux reproductions synthétiques de l'ancien chemin (e-mail malformé et password129unités) produisent exactement ce résultat avant coffre et avec zéro connexion SQL/Auth/OTP/entropie.

## Correction locale, mêmes mécanismes de provisioning

Point d'entrée versionné `scripts/stage-e-provision-input.ps1/.mjs`, réutilise le même séquenceur Bridge et le même helper SQL/JWT/Email OTP. Les versions précédentes et leur pin101 restent intacts. Aucun changement d'architecture, de SQL/RLS/permissions, de projet/origine, de limites réseau ou d'activation.

- Validation immédiate par champ, e-mail normalisé validé avant le prompt password. Mot de passe conservé exactement, sans trim/normalisation ; limite128unités conservée. Formats/limites du transport inchangés.
- Jusqu'à3saisies **locales** pour une erreur sémantique, avant toute connexion ; échec de transport/interruption => arrêt immédiat sans retry. Mêmes3paires de coffre maximum, min24 et confirmation exacte.
- Notices visibles identifient le champ, la condition et le nombre de corrections restantes. Échec final avec reason explicite (`E_CURRENT_INPUT_ADMIN_EMAIL_FORMAT`, `E_CURRENT_INPUT_ADMIN_PASSWORD_TOO_LONG`, etc.) et `inputDiagnostic={field,condition,remoteAttempted:false}`.
- Aucun contenu, longueur réelle, hash, secret, e-mail ou exception brute dans ces diagnostics. Enum/allowlist sur Node et PowerShell. Le protocole stdout reste un JSON par ligne ; tests exécutent le bloc réel de notice avec des données synthétiques et vérifient la confidentialité.
- TLS/runtime/ACL/bindings/anti-retry/coffre avant écritures/contrôle du vrai JWT+preuve Email OTP/fermetures inchangés. Aucun retry distant : une mauvaise authentification de forme valide arrête toujours le lot.

La capture de l'échec reste consommée, intacte ; utiliser **une nouvelle capture exclusive**. Le point source et les outcomes situent cet arrêt avant tout effet distant. Aucun besoin de réconciliation SQL ou de régénération de clés d'une phase atteinte : aucune phase catalogue/gateways/OTP n'a été tentée dans cet incident. La prochaine exécution garde néanmoins ses contrôles internes normaux, sans rejouer les postchecks manuels clos.

## Bloc propriétaire de reprise

Pin109bindings : `17fa30761f946c4ce664f86a3373fc89093d458322f6e6851a25c1df11870965`, inclut les101bindings antérieurs et leur manifeste parent. PowerShell7Core privé distinct du terminal du serveur. Ne pas changer les policies, l'environnement imposé ou les protections pour le lancer.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'PowerShell 7 Core requis.'
}
$entry = 'C:\Users\lenovo\contratpro\scripts\stage-e-provision-input.ps1'
$manifestSha = '17fa30761f946c4ce664f86a3373fc89093d458322f6e6851a25c1df11870965'
& $entry -Action Check -ManifestSha256 $manifestSha
$attempt = & $entry -Action Prepare -ManifestSha256 $manifestSha `
    -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if ($attempt.status -cne 'CURRENT_PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION') {
    throw 'Préparation arrêtée : préserver les preuves, ne pas relancer.'
}
& $entry -Action Provision -ManifestSha256 $manifestSha `
    -CaptureDirectory $attempt.capture `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed `
    -PrivilegedSqlLoginAcknowledged -AuthorizeOneEmailOtp `
    -AuthorizeTechnicalCatalogue -AuthorizeInitialGateways
```

Confirmation inchangée : **E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL**. Saisies masquées : mot de passe SQL ; adresse e-mail Admin seule (pas un libellé ou lien), mot de passe Admin tel quel ; passphrase du coffre≥24/confirmation ; puis seulement après tous les contrôles initiaux et authentification réelle, unique code Email OTP8chiffres. Ne transmettre aucune valeur au chat. Une notice locale permet de corriger uniquement la saisie refusée, sans appel distant. Trois échecs locaux ou tout arrêt du lot => ne pas réutiliser la capture ni relancer automatiquement.

Attendu final inchangé : CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL, keysMatched7/historyRows31/preservationVerifiedtrue, trialStartedfalse/flagsChangedfalse/serverRestartedfalse. Ne pas charger runtime.env dans le serveur actif. Sur nouvel arrêt, partager seulement les champs assainis reason/stage/inputDiagnostic/outcomes et chemin de capture, jamais ses valeurs privées.

## Validation et suite

61tests ciblés PASS :17policy/framing/Unicode/confidentialité,4intégration CLI/PS/pins,40workflow dont reproductions de l'ancien guard, arrêt zéro effet pour chaque champ, corrections locales puis unique OTP simulé, rollback/ambiguïté/préservation existants. Syntaxe PowerShell, ESLint et whitespace PASS ; Node Check du nouveau pin PASS sans connexion. Pas de build, appel distant, nouvel OTP/clé/trial ou modification du serveur par l'agent. Tests DB/SDK synthétiques distincts de l'acceptance réelle à venir.

Toutes les exigences MVP P0–P12/E1–E11 et validations restantes E1/E2/JWT/RLS/interagences/UI/FR-AR/RTL, DOCX/ressources/Storage, catalogue/quota/signer, métier/providers/workers et production restent conservées. Le correctif Bridge0030 n'est pas rouvert par cet incident de saisie. Les anciennes captures et tous les pins sont préservés ; pas de commit/push/deploy.
