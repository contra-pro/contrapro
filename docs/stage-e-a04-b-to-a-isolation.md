# E3 — sonde unique B vers A sur A04 v1

**Suite achevée — 8 décembre 2026 UTC : E3 CLOSED.** La concurrence FR/AR suivant cette sonde est close et A04 reste unique, active v2/31010. Les étapes de cette page sont historiques, sans nouvelle sonde. Voir la [clôture E3](stage-e-e3-closure.md) ; préparer le checkpoint Git avant E4, sans commit/push avant autorisation.

**CLOS EN RÉEL — 8 décembre 2026 UTC. Ne plus exécuter cette sonde.** Le propriétaire confirme snapshot A v1 durable, fichier/SHA identique chargé sous B (`76D98670439C0C2A25EB354741C316939FA12315805489E7F80B79F173AA942C`), contrôle positif B, lecture étrangère 404, un seul update refusé 404, puis `TARGET_UNCHANGED` sous A avec même ID, version et champs. Le marqueur reste conservé. Le sélecteur de fichier Chrome a été repositionné temporairement par CSS pour permettre le choix manuel du fichier existant ; aucune validation SHA ou sécurité n'a été contournée. Les étapes ci-dessous restent l'historique de preuve. La suite est la [concurrence réelle FR/AR](stage-e-a04-concurrency-fr-ar.md), avant clôture E3, checkpoint Git et E4.

## Point de départ et portée

Le 8 décembre 2026 UTC, le propriétaire a confirmé `E3_VEHICLE_A04_CASE_POSTCHECK_PASSED`, `passed=true`, 11/11 contrôles vrais, variante `captured_lowercase_make_model`, version 1, une fiche active, une fiche tous états, zéro archivée et une correspondance de clé. La création et le rejeu HTTP 200 ont le même ID et la même version. La méthode par fichier a fonctionné en réel. **Idempotence A04 close définitivement ; création/rejeu consommés, ne plus les exécuter.** Historique et valeurs exactes `make=renault`, `model=clio` conservés.

Cette procédure prépare seulement la sonde B → A déjà bornée au véhicule synthétique `E3-VEH-A04`. A = `ContratPro E2 TEST 01`, fondateur ; B = `fhjklm`, compte contrôlé distinct. Réutiliser le build HTTPS accepté `6vNajJ4W7ezYwAwrbY99V`. Ne pas refaire HTTPS, migrations, créations, rejeux, builds ou relances. Aucun test distant n'est exécuté par l'agent ; chaque appel ci-dessous est une action manuelle de l'opérateur.

Le snapshot A est exporté vers un fichier JSON privé avec SHA-256. B le charge localement et vérifie sa somme ; aucun JSON n'est échangé par presse-papiers. Le fichier contient uniquement l'identifiant synthétique, la version et les neuf champs métier, sans clé de création, cookie ou JWT. Garder ce fichier hors dépôt et hors chat.

## 1. Copier le code public vérifié — PowerShell 7

Garder le terminal ouvert :

```powershell
$srsIsolationPath = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\a04-isolation.browser.js'

function Copy-SrsA04Isolation {
    $srsBytes = [IO.File]::ReadAllBytes($srsIsolationPath)
    $srsHasher = [Security.Cryptography.SHA256]::Create()
    try { $srsHash = [BitConverter]::ToString($srsHasher.ComputeHash($srsBytes)).Replace('-', '') }
    finally { $srsHasher.Dispose() }
    if ($srsHash -cne 'BCEE2826220E9511B39A7FA45091DBCCB9F2FA8E6C970B81387BE580B45AD897') {
        throw 'SHA-256 outil isolation incorrect. Arret.'
    }
    Set-Clipboard -Value ([Text.Encoding]::UTF8.GetString($srsBytes))
    Write-Output 'A04_ISOLATION_TOOL_COPIED_SHA256_VERIFIED_NO_REQUEST'
}

Copy-SrsA04Isolation
```

Le presse-papiers transporte uniquement le code public de l'outil.

## 2. Snapshot propriétaire A, puis fichier privé

Dans le profil A, confirmer `ContratPro E2 TEST 01` et ouvrir `https://dev.smartrentsign.com/fr/app/vehicles`. Garder cet onglet sur la liste jusqu'à la vérification finale.

Coller le code dans sa console et exécuter. Exiger `A04_ISOLATION_TOOL_READY_NO_REQUEST`. L'installation n'envoie rien.

Exécuter ensuite explicitement :

```javascript
await window.e3A04Isolation.snapshotA()
```

Le bloc utilise l'ID déjà conservé dans la capture A04 confirmée, relit la fiche avec la session réelle de A et exige v1 ainsi que les neuf valeurs exactes : `E3-VEH-A04`, `renault`, `clio`, `2021`, `31000`, `economy`, `diesel`, `manual`, `available`.

Attendre `A04_OWNER_SNAPSHOT_READY`, `version=1`, `durable=true` et le téléchargement local `srs-e3-a04-owner-snapshot.json`. Conserver le fichier exact et les 64 caractères de `sha256` affichés. Le snapshot initial reste aussi privé dans sessionStorage de A et n'est jamais remplacé par une relecture après sonde. Une réexportation réutilise le snapshot d'origine, sans refaire de baseline.

Tout résultat différent impose l'arrêt avant la sonde. Ne pas recréer A04.

## 3. Contrôle positif et chargement privé sous B

Dans le profil B séparé, confirmer `fhjklm`. Depuis sa liste Véhicules, ouvrir le détail d'un véhicule synthétique actif appartenant à B. Vérifier son affichage et la présence des commandes normales d'édition, sans toucher aux champs ni enregistrer. Si B ne peut pas ouvrir une fiche propre en édition, arrêter sans modifier les permissions.

Rester sur cette fiche B, à l'URL `/fr/app/vehicles/<identifiant-prive-du-temoin-B>`. Aucun identifiant n'est à recopier : l'outil lit le dernier segment de l'URL.

Dans le PowerShell conservé :

```powershell
Copy-SrsA04Isolation
```

Coller et exécuter dans la console de B. Exiger `A04_ISOLATION_TOOL_READY_NO_REQUEST`, puis :

```javascript
window.e3A04Isolation.loadSnapshot()
```

Saisir seulement le SHA-256 affiché sous A, puis sélectionner le fichier JSON exporté par A. Si le dialogue ne s'ouvre pas automatiquement, utiliser le sélecteur de fichier visible ajouté par l'outil. Aucun upload réseau n'est effectué. Attendre le libellé `A04_SNAPSHOT_FILE_LOADED_SHA256_VERIFIED`, puis contrôler :

```javascript
await window.e3A04Isolation.status()
```

Exiger `A04_SNAPSHOT_FILE_LOADED_SHA256_VERIFIED`, `version=1`, le même SHA-256 et `probeAlreadyIssued=false`. Un ancien import n'est pas écrasé. Ne pas supprimer de marqueur ou de capture pour forcer le test.

## 4. Une seule tentative B → A

Dans la même console B, sur le détail du même témoin B :

```javascript
await window.e3A04Isolation.probeB()
```

Ce seul appel effectue dans cet ordre :

1. Lecture normale du témoin propre B : HTTP 200, même ID, fiche valide.
2. Lecture directe API d'A04 étrangère : exigence `404 / not-found`.
3. Pose d'un verrou persistant, puis **une seule** requête `update` visant exclusivement A04, avec ses neuf champs inchangés et une version volontairement différente (`2000000000`). Aucun create/archive n'est disponible dans cet outil.

Résultat attendu :

```text
status: TENANT_UPDATE_DENIED
positiveControl: true
directReadDenied: true
directReadHttpStatus: 404
mutationAttempted: true
httpStatus: 404
```

La lecture étrangère doit être refusée avant que la modification soit tentée. Un contrôle positif échoué ou une lecture étrangère inattendue bloque la mutation. HTTP 403, 409, réponse illisible, redirection Auth ou erreur réseau ne sont pas un PASS de refus interagences. Ne pas relancer le bloc.

Le navigateur doit fournir Web Locks ; sinon le bloc refuse sans mutation. Web Locks sérialise les appels des onglets B et un marqueur localStorage de ce seul test survit aux rechargements/redémarrages du profil B. Ne jamais supprimer ce marqueur ni dupliquer/changer de profil pour réessayer. Toute incertitude après émission impose une réconciliation sous A, sans second update.

## 5. Vérification indépendante sous A, même après une réponse ambiguë

Revenir à l'onglet A resté sur la liste, confirmer l'agence A et exécuter :

```javascript
await window.e3A04Isolation.verifyA()
```

Le bloc utilise le snapshot original stocké sous A, pas une réponse envoyée par B, et relit A04 avec la session de A. Exiger :

```text
status: TARGET_UNCHANGED
sameId: true
sameVersion: true
sameFields: true
expectedVersion: 1
```

La comparaison couvre l'identité, v1 et tous les neuf champs, notamment la casse `renault`/`clio` et 31000 km. Tout écart, disparition, refus ou résultat ambigu suspend la suite. Ne pas corriger la fiche et ne pas refaire le snapshot pour faire disparaître un écart.

## Rapport et suite

Rapporter uniquement les statuts et booléens des étapes 2 à 5, sans ID, fichier JSON, clé, cookie ou JWT. La sonde B → A n'est PASS qu'avec le contrôle positif, le refus de lecture, `TENANT_UPDATE_DENIED` HTTP 404 et `TARGET_UNCHANGED` concordants. Ces preuves restent bornées à ce chemin applicatif ; les autres contrôles de la matrice E0–E11 demeurent suivis.

Après ce PASS seulement : concurrence réelle FR/AR sur A04 → clôture E3 → checkpoint Git commit + push vers origin/main → E4. Aucun commit, push ou déploiement maintenant. Préserver toutes les autres fixtures, les incidents historiques, le MVP intégral et les 14 groupes E0–E11, sans suppression ni report implicite de fonctionnalités.

## Qualification locale

Dix tests ciblés PASS : snapshot v1 et réexportation immuable, fichier/SHA incorrects, contrôle B échoué, lecture étrangère autorisée inattendue, panne réseau sans retry, détection de changement sous A, refus 403/409/503 non assimilés à PASS, marqueur non persistant bloquant avant update, plus parcours HTTP réel sur 127.0.0.1/port éphémère avec le vrai handler et Auth/RPC simulés. Le dernier scénario confirme une seule requête update et aucun RPC d'écriture, avec réponse 404 puis lecture A inchangée ; deux onglets B concurrents restent limités à un seul envoi. File picker, téléchargements et Web Locks sont simulés localement ; aucune validation visuelle Chrome ou RLS réelle n'est anticipée.
