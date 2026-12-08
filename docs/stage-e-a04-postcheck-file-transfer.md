# E3 A04 — préparer le postcheck depuis un fichier privé

**État final — 8 décembre 2026 UTC : E3 CLOSED.** La méthode privée a fonctionné, l'idempotence A04, B → A et la concurrence FR/AR sont closes ; A04 est active v2/31010. Les étapes et anciennes suites ci-dessous restent historiques, sans nouvelle exécution. [Clôture E3](stage-e-e3-closure.md) ; checkpoint Git à préparer avant E4, sans commit/push avant autorisation.

**CLOS EN RÉEL — 8 décembre 2026 UTC.** Le propriétaire confirme le fonctionnement de cette méthode et `E3_VEHICLE_A04_CASE_POSTCHECK_PASSED`, passed=true, 11/11 contrôles vrais, variante lowercase exacte, une fiche active v1, zéro archivée et une correspondance de clé. Avec les deux HTTP 200 même ID/version, l'idempotence A04 est définitivement validée. Ne pas répéter création, rejeu ou postcheck accepté. La suite est la [sonde B → A sur A04 v1](stage-e-a04-b-to-a-isolation.md). Le reste de ce fichier conserve la procédure et l'incident de transfert comme historique.

## Point d'arrêt réel — 8 décembre 2026 UTC

Le propriétaire confirme la création HTTP 200/v1 et le rejeu HTTP 200 avec le même ID/la même version. La capture durable `e3-a04-case-resume` est au stade `A04_CASE_CREATE_CONFIRMED` ; `id` et `requestId` sont des strings UUID valides. L'ancienne action CopyPostcheck a réussi une fois, puis les tentatives suivantes ont échoué avec un diagnostic de liaison invalide. Aucun résultat SQL indépendant final n'a encore été fourni. La création et le rejeu ne doivent pas être répétés.

## Limite du transfert initial

L'opérateur `a04-case-operator.ps1` lit `Get-Clipboard -Raw | ConvertFrom-Json`, valide les deux UUID, puis remplace le presse-papiers par le SQL. Après un succès, le même presse-papiers ne contient donc plus le JSON. Relancer CopyPostcheck sans réexporter la liaison peut lui fournir son propre SQL. Cette limite est démontrée par le code et compatible avec l'enchaînement observé ; le contenu réel du presse-papiers de chaque tentative n'a pas été observé. Ne pas présenter cette possibilité comme la cause prouvée de tous les échecs.

`CLIPBOARD_BINDING_INVALID` n'apparaît pas dans les scripts/docs inspectés lors de l'audit ; son origine précise n'est pas attribuée sans la commande correspondante. Le message `Liaison privee A04 invalide` existe dans l'opérateur et signifie que les données lues à cet instant n'ont pas satisfait sa validation, pas que la capture navigateur validée serait corrompue. Ne pas modifier/rogner les UUID pour faire passer un transfert défectueux.

## Méthode retenue

Le navigateur exporte seulement `{id, requestId}` en UTF-8 dans un téléchargement local et affiche le SHA-256 exact de ce fichier. L'exporteur ne fait ni fetch, ni appel de création/rejeu, ni écriture sessionStorage. Il vérifie l'origine/la route, la capture confirmée durable v1, les types/UUID et la cohérence avec le corps et la source existants. Aucune valeur privée n'est renvoyée à la console ; seulement un statut, le nom générique du fichier et sa somme de contrôle.

PowerShell lit ce fichier une seule fois, compare les octets à la somme attendue, exige un objet JSON à exactement deux propriétés uniques et des strings UUID canoniques, puis vérifie l'empreinte inchangée du SQL source. Il ne lit ni n'écrit le presse-papiers. Le SQL lié est écrit hors dépôt, dans un dossier dédié protégé pour l'utilisateur courant. Les permissions sont vérifiées ; une sortie différente existante n'est pas écrasée. Une sortie identique peut être préparée de nouveau. Les erreurs ne réaffichent ni le JSON ni les UUID. Le SQL n'est jamais exécuté par cet outil.

L'ancien opérateur, le contrôleur A04, le corps/la clé capturés, le SQL et le code métier restent inchangés.

## 1. Vérifier les outils et copier le script d'export

Dans PowerShell 7, conserver le terminal ouvert :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$srsExport = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\a04-binding-download.browser.js'
$srsPrepare = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\a04-postcheck-from-file.ps1'

if ((Get-FileHash -LiteralPath $srsExport -Algorithm SHA256).Hash -cne '0AE734FBDF8C93F58AA84421797451F64F5B2C8C78F9E7BC29A0D35AAEA1D834') {
    throw 'SHA-256 exporteur incorrect. Arret.'
}
if ((Get-FileHash -LiteralPath $srsPrepare -Algorithm SHA256).Hash -cne 'F8CCA369849EF06967B38925E9CFBB3C09FB06E190BC030238192D4ACE23C57B') {
    throw 'SHA-256 preparateur incorrect. Arret.'
}

Set-Clipboard -Value (Get-Content -LiteralPath $srsExport -Raw -Encoding UTF8)
```

Le presse-papiers sert ici uniquement à transmettre le code public de l'outil, jamais le JSON privé d'entrée.

## 2. Export local depuis la capture existante

Dans l'onglet existant, profil A et agence `ContratPro E2 TEST 01`, sur `https://dev.smartrentsign.com/fr/app/vehicles`, coller et exécuter le script d'export dans la console. Ne pas réinstaller le contrôleur de création ni appeler sendOnce/releaseOnce/rejeu.

Attendre `A04_BINDING_DOWNLOAD_REQUESTED_NO_NETWORK`. Le navigateur propose `srs-a04-binding.json`. Enregistrer ce fichier dans un dossier local du profil, hors dépôt et hors dossier partagé, par exemple Téléchargements. En cas de suffixe `(1)` ajouté par le navigateur, relever le chemin du fichier effectivement téléchargé, sans choisir automatiquement un ancien fichier.

Conserver les 64 caractères de `sha256` affichés dans le résultat. Ce sont la somme du fichier téléchargé, pas l'empreinte publique du script. Le statut signifie que le téléchargement a été demandé ; l'existence et la conformité du fichier sont vérifiées à l'étape suivante. Ne pas ouvrir/copier son JSON dans la console, les logs, Git ou le chat.

## 3. Préparer le SQL privé depuis ce fichier

Dans le PowerShell conservé :

```powershell
$srsBindingPath = Read-Host 'Chemin complet du fichier JSON effectivement telecharge, sans guillemets'
$srsBindingSha = Read-Host 'Les 64 caracteres du SHA-256 affiches par le navigateur'

$srsPrepared = & $srsPrepare `
    -BindingPath $srsBindingPath `
    -ExpectedBindingSha256 $srsBindingSha

if ($srsPrepared.status -cne 'A04_PRIVATE_POSTCHECK_READY' -or
    $srsPrepared.bindingSha256Verified -ne $true -or
    $srsPrepared.sqlTemplateSha256Verified -ne $true -or
    $srsPrepared.privateOutputProtected -ne $true) {
    throw 'Preparation privee non valide. Arret.'
}

Write-Output 'A04_PRIVATE_POSTCHECK_READY'
```

La sortie par défaut est `%LOCALAPPDATA%\SmartRentSign-A04-private\a04-postcheck.private.sql`. Le fichier JSON d'entrée et le SQL sont refusés sous le dépôt ; les chemins redirigés sont refusés. Le dossier de sortie doit être dédié à cette opération. Un dossier existant sans permissions privées valides est refusé, pas modifié silencieusement.

Cette commande est réexécutable avec le même fichier et la même somme, même si le presse-papiers contient du SQL ou autre chose. Le JSON n'est jamais remplacé par la sortie.

## 4. Copier uniquement le SQL préparé

Toujours dans le même terminal :

```powershell
if ((Get-FileHash -LiteralPath $srsPrepared.outputPath -Algorithm SHA256).Hash -cne $srsPrepared.sqlSha256) {
    throw 'Le SQL prive a change apres preparation. Arret.'
}

Set-Clipboard -Value (Get-Content -LiteralPath $srsPrepared.outputPath -Raw -Encoding UTF8)
Write-Output 'A04_POSTCHECK_SQL_COPIED_FROM_PRIVATE_FILE'
```

Le presse-papiers contient maintenant seulement le SQL à coller. Il n'est plus utilisé comme source de liaison. Ne pas appeler l'ancien CopyPostcheck après cette copie.

## 5. Exécution manuelle indépendante, uniquement par l'opérateur

Le script n'exécute aucun SQL. L'opérateur peut coller le SQL préparé dans SQL Editor du seul projet Dev `gllsiklbvqpxzucvkehw`, puis l'exécuter jusqu'au ROLLBACK.

Exiger `E3_VEHICLE_A04_CASE_POSTCHECK_PASSED`, `fixture_variant=captured_lowercase_make_model`, `passed=true`, onze contrôles vrais, `matching_vehicle_count=1`, `matching_active_count=1`, `matching_archived_count=0`, `matching_creation_key_count=1`, `observed_version=1`. Le SQL source reste inchangé et conserve toutes ses protections. Rapporter uniquement ces statuts/compteurs, jamais les UUID, le JSON ou le SQL privé.

## Empreintes et qualification

| Fichier | SHA-256 |
| --- | --- |
| `a04-binding-download.browser.js` | `0AE734FBDF8C93F58AA84421797451F64F5B2C8C78F9E7BC29A0D35AAEA1D834` |
| `a04-postcheck-from-file.ps1` | `F8CCA369849EF06967B38925E9CFBB3C09FB06E190BC030238192D4ACE23C57B` |
| SQL source existant | `9710B03E1D83A1CDEDB39CC8E78DC2B87FD0AA7C9A87C5D2436C1A8AC798ED30` |

Cinq tests locaux PASS avec données exclusivement synthétiques : export minimal et somme exacte sans réseau/écriture de capture ; refus UUID et clé incohérente ; préparation répétable strictement identique au SQL existant sans presse-papiers ; refus hash/JSON/type/UUID/propriétés dupliquées ou supplémentaires/encodage invalides sans fuite de valeurs ; refus du dépôt et de l'écrasement d'une sortie différente. Fichiers temporaires synthétiques nettoyés dans leur seul périmètre dédié. L'export DOM est simulé localement ; aucun téléchargement depuis la session réelle n'est revendiqué par l'agent.

Aucune création, aucun rejeu HTTP, aucune mutation distante, modification métier, exécution SQL distante automatique, compilation, relance, commit, push ou déploiement. Le PASS SQL réel reste en attente. Après celui-ci seulement : B → A et intégrité → concurrence FR/AR → clôture E3 → checkpoint commit + push avant E4, sans exécuter ce checkpoint pendant cette mission. Tous les autres acquis, fixtures, l'intégralité du MVP et les 14 groupes E0–E11 restent préservés.
