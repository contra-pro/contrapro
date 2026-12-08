# E3 A04 — reprise V2 autorisée sous précontrôle après redémarrage

**État final — 8 décembre 2026 UTC : E3 CLOSED.** Création/rejeu et SQL d'idempotence A04, isolation B → A et concurrence FR/AR sont clos. A04 est désormais unique, active v2/31010. Tout le déroulé ci-dessous est historique : aucune création, nouvelle clé, libération ou répétition. Voir la [clôture E3](stage-e-e3-closure.md) ; seul le checkpoint Git est à préparer avant E4, sans commit/push avant autorisation.

**Point de reprise actuel : ne pas rouvrir le formulaire ni réexécuter la création préparatoire ci-dessous.** Le propriétaire a désormais une capture V2 existante, durable, non envoyée, avec make/model `renault`/`clio`. Utiliser uniquement la [procédure de continuation de cette capture](stage-e-a04-existing-capture.md), avec le corps exact et la clé existante. L'ancien releaseOnce et les critères uppercase ci-dessous sont conservés comme historique, pas comme nouvelle instruction opérateur.

## Autorisation actuelle et reprise du PC

Le propriétaire a explicitement autorisé une nouvelle clé normale du formulaire, une seule création A04 et un seul rejeu strictement identique avec cette même clé. Après redémarrage du PC, le build `6vNajJ4W7ezYwAwrbY99V` est de nouveau actif et le HTTPS complet est PASS par retour propriétaire. Ne pas refaire cette campagne, compiler ou relancer. L'ancienne absence ne suffit pas pour la reprise post-redémarrage : refaire seulement le diagnostic SQL ciblé ci-dessous avant d'ouvrir le formulaire neuf. Le résultat actuel est encore en attente. Une fois ce précontrôle PASS, l'autorisation de reprise est acquise et n'a pas à être redemandée.

Copie vérifiée du diagnostic SQL en lecture seule, dans PowerShell 7 :

```powershell
$srsSqlPath = 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-vehicle-a04-incident.readonly.sql'
$srsExpectedSql = 'C9744B6FC02A3190F1116CFDF0C16BB13B2BDED94F81A5EBF6DF7C5663D7FDAD'
$srsSqlBytes = [IO.File]::ReadAllBytes($srsSqlPath)
$srsSqlHasher = [Security.Cryptography.SHA256]::Create()
try { $srsSqlHash = [BitConverter]::ToString($srsSqlHasher.ComputeHash($srsSqlBytes)).Replace('-', '') }
finally { $srsSqlHasher.Dispose() }
if ($srsSqlHash -cne $srsExpectedSql) { throw 'SHA-256 du diagnostic incorrect. Arret.' }
Set-Clipboard -Value ([Text.Encoding]::UTF8.GetString($srsSqlBytes))
Write-Output 'A04_ABSENCE_DIAGNOSTIC_COPIED_SHA256_VERIFIED'
```

Exécuter jusqu'au ROLLBACK dans SQL Editor du projet Dev `gllsiklbvqpxzucvkehw`. Exiger `E3_A04_NOT_PERSISTED_ALL_STATES`, `sql_editor_binding_matches=true`, `full_e2_visibility=true`, `unique_active_agency=true`, `matching_named_agency_count=1` et `matching_vehicle_count=matching_active_count=matching_archived_count=0`. Tout autre résultat arrête la reprise sans nouvelle clé ni création. Les dispositions ci-dessous décrivant l'autorisation « à obtenir » sont historiques et désormais satisfaites pour ce seul périmètre.

## État acquis

Le propriétaire a confirmé le diagnostic réel `E3_A04_NOT_PERSISTED_ALL_STATES` : une agence nommée, unique et active, visibilité complète, zéro véhicule A04 actif ou archivé, métadonnées nulles. `mismatched_fields=[]` accompagne ici une absence de fiche, pas une validation de ses valeurs. Le navigateur retourne `A04_ORIGINAL_MEMORY_UNAVAILABLE`, `captureExists=false`, `storageReadable=true`. La clé de l'incident n'a pas été récupérée ; aucune nouvelle soumission n'a été effectuée. L'idempotence A04 n'est pas validée.

Le build Dev reste `6vNajJ4W7ezYwAwrbY99V`, HTTPS déjà PASS. Aucune compilation, bascule ou relance n'est nécessaire pour cet outil de console. Les scripts V1 restent des preuves historiques et ne doivent plus être exécutés.

## Limite d'autorisation

L'accord explicite est acquis pour cette reprise bornée, après le nouveau précontrôle d'absence PASS : ouvrir un formulaire neuf sous le fondateur de `ContratPro E2 TEST 01`, utiliser sa nouvelle clé normale, envoyer une seule création A04 puis un seul rejeu strictement identique avec cette même clé. L'ancienne tentative et sa clé indisponible restent documentées séparément. Ne jamais affirmer que la nouvelle clé est l'ancienne. Tout résultat ambigu suspend la séquence sans envoi supplémentaire.

Conditions : absence réelle tous états déjà acquise ; aucune écriture/intervention concurrente remettant ce constat en cause ; projet `gllsiklbvqpxzucvkehw`, origine `https://dev.smartrentsign.com`, agence exacte et build inchangés ; fichiers vérifiés ; capture durable avant envoi ; une seule session opérateur pour cette fiche. En cas de modification intermédiaire ou de doute sur la fraîcheur de l'absence, suspendre la reprise et effectuer seulement une réconciliation ciblée, pas un rejeu des tests clos. Les contraintes uniques ne constituent pas une autorisation de tenter des doublons.

## Fonctionnement V2

Le clic du vrai formulaire crée sa requête normale, mais le wrapper conserve la chaîne JSON exacte et la clé avant tout contrôle métier, puis la garde en attente. Aucun POST ne part à cette étape. L'opérateur vérifie `A04_V2_PREPARED_NO_REQUEST`, `durable=true`, `hasOriginalKey=true`, `sent=false`, `mismatchedFields=[]`. Le formulaire reste occupé tant que l'envoi n'est pas libéré.

`releaseOnce()` est le seul passage à l'envoi ; il verrouille la tentative avant tout await, persiste le marqueur avant le transport et envoie le corps conservé sans modification. Une seconde libération n'envoie rien. Une réponse de succès est conservée durablement avant d'être rendue au formulaire, qui effectue alors sa navigation normale. La capture est stockée sous `sessionStorage['e3-a04-v2']`, séparément des preuves V1.

Une divergence de casse ou de valeur est conservée telle quelle et refusée explicitement, sans normalisation silencieuse ni POST. Une erreur locale de capture/stockage produit un panneau opérateur et un refus local JSON `400 / invalid` identifié par `X-SRS-Operator-Capture`, pas une exception cachée derrière `uncertain`. Le code métier n'est pas changé. Une véritable erreur réseau reste incertaine, avec un diagnostic explicite et le corps/la clé conservés. Si le stockage échoue après la réponse, l'outil conserve l'acquittement en mémoire et empêche la navigation de succès pour éviter sa perte.

## 1. Contrôle local des fichiers, sans requête

Dans PowerShell 7, garder ce terminal pour toute la procédure :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$srsA04Operator = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\a04-recovery-operator.ps1'
$srsA04Expected = 'CCF71CDDA117F9813CE334BD46EE542A7BF98F2CE05F848D51ACA5240B5C7BD9'
if ((Get-FileHash -LiteralPath $srsA04Operator -Algorithm SHA256).Hash -cne $srsA04Expected) {
    throw 'SHA-256 du script operateur incorrect. Arret.'
}
& $srsA04Operator -Action Check
```

Attendre `A04_V2_OPERATOR_FILES_SHA256_VERIFIED_NO_REQUEST`. Cette action vérifie les trois fichiers liés, sans accès au presse-papiers ni requête réseau.

## 2. Après nouveau précontrôle SQL PASS : formulaire neuf et armement

Conserver les preuves de l'ancien onglet. Ne pas le réarmer. Dans le profil A du fondateur, ouvrir un formulaire neuf `https://dev.smartrentsign.com/fr/app/vehicles/new`, confirmer `ContratPro E2 TEST 01`, puis garder cet onglet et cette agence pour toute la séquence. Le nouveau `requestId` vient du formulaire normal ; aucun script ne génère de clé.

Saisir exactement :

| Champ | Valeur |
| --- | --- |
| Immatriculation | `E3-VEH-A04` |
| Marque | `Renault` |
| Modèle | `Clio` |
| Année | `2021` |
| Kilométrage | `31000` |
| Catégorie | Économique |
| Carburant | Diesel |
| Transmission | Manuelle |
| Statut | Disponible |

Cliquer « Vérifier avant d'enregistrer » et relire les valeurs. Copier le script avec le PowerShell conservé :

```powershell
& $srsA04Operator -Action CopyCapture
```

Coller dans la console de cet onglet et exécuter. Exiger `A04_V2_ARMED_NO_REQUEST`. Ne pas soumettre si le script refuse l'ancien contexte, le stockage ou l'installation de fetch.

## 3. Préparation sans envoi

Cliquer une seule fois « Enregistrer le véhicule ». Le formulaire reste occupé et le panneau affiche `A04_V2_PREPARED_NO_REQUEST`. Dans sa console :

```javascript
window.e3A04V2.status()
```

Exiger `stage="A04_V2_PREPARED_NO_REQUEST"`, `durable=true`, `hasOriginalKey=true`, `sent=false`, `mismatchedFields=[]`. Ne pas recliquer. Tout autre statut arrête la procédure sans libération. Ne pas effacer le stockage, réarmer le script ou générer une autre clé. La capture privée est exportable par `window.e3A04V2.exportCapture()` si un incident de stockage doit être rapproché ; ne pas la publier.

Avant `releaseOnce()`, vérifier aussi par lecture indépendante que la capture durable est exactement l'export mémoire, avec la même clé dans le corps :

```javascript
(() => {
  const s = window.e3A04V2.status();
  const memory = window.e3A04V2.exportCapture();
  const storedRaw = sessionStorage.getItem('e3-a04-v2');
  const stored = JSON.parse(storedRaw);
  const body = JSON.parse(stored?.rawBody);
  const sameSnapshot = storedRaw === JSON.stringify(memory);
  const sameBody = stored?.rawBody === memory?.rawBody;
  const sameKey = !!stored?.requestId && stored.requestId === memory?.requestId && body?.requestId === stored.requestId;
  if (s.stage !== 'A04_V2_PREPARED_NO_REQUEST' || !s.durable || !s.hasOriginalKey || s.sent ||
      s.mismatchedFields.length || stored?.stage !== s.stage || stored?.durable !== true || stored?.sent !== false ||
      !sameSnapshot || !sameBody || !sameKey) {
    throw new Error('A04_V2_DURABLE_CAPTURE_NOT_VERIFIED_STOP_NO_RELEASE');
  }
  return { status: 'A04_V2_DURABLE_CAPTURE_VERIFIED_NO_REQUEST', sameSnapshot, sameBody, sameKey, sent: false };
})()
```

Ce contrôle ne transmet aucun identifiant ni clé et n'effectue aucune requête. N'effectuer l'envoi autorisé qu'après ce résultat exact.

## 4. Envoi unique autorisé

Après l'accord de reprise et uniquement si tous les critères précédents sont vrais :

```javascript
await window.e3A04V2.releaseOnce()
```

Attendre la confirmation normale et le retour à la liste dans le même onglet. Sur la liste, contrôler sans requête :

```javascript
(() => {
  const c = JSON.parse(sessionStorage.getItem('e3-a04-v2'));
  return { status: c?.stage, durable: c?.durable, httpStatus: c?.httpStatus,
    ok: c?.ok, version: c?.version, hasId: !!c?.id, hasOriginalKey: !!c?.requestId };
})()
```

Exiger `A04_V2_CREATE_CONFIRMED`, `durable=true`, HTTP 200, `ok=true`, version 1 et les deux présences vraies. En cas d'incertitude, réponse non conforme ou panne de stockage, aucune seconde libération, création ou navigation forcée : conserver la capture et réconcilier.

## 5. Rejeu unique, même clé et mêmes octets

Sur `/fr/app/vehicles`, toujours sous A, copier puis exécuter une seule fois dans la console :

```powershell
& $srsA04Operator -Action CopyReplay
```

Le bloc relit A04 à v1, confirme les neuf valeurs, pose un verrou durable puis envoie la chaîne JSON originale sans modification. Exiger `E3_A04_V2_REPLAY_HTTP_PASSED`, HTTP 200, `sameId=true`, `sameVersion=true`. Tout autre résultat arrête la séquence sans nouveau rejeu.

## 6. Postcheck SQL indépendant

Dans la console de la même liste, copier uniquement la liaison privée :

```javascript
(() => {
  const c = JSON.parse(sessionStorage.getItem('e3-a04-v2'));
  if (c?.stage !== 'A04_V2_CREATE_CONFIRMED' || c?.httpStatus !== 200 ||
      c?.ok !== true || c?.version !== 1 || !c?.id || !c?.requestId) {
    throw new Error('A04_V2_BINDING_UNAVAILABLE_STOP');
  }
  copy(JSON.stringify({ id: c.id, requestId: c.requestId }));
  return { status: 'A04_V2_PRIVATE_BINDING_COPIED' };
})()
```

Dans PowerShell :

```powershell
& $srsA04Operator -Action CopyPostcheck
```

Le script vérifie le SHA-256 du SQL original et remplace ses deux UUID par la liaison privée validée. Coller dans SQL Editor du seul projet Dev `gllsiklbvqpxzucvkehw`, exécuter jusqu'au ROLLBACK. Exiger `E3_VEHICLE_A04_POSTCHECK_PASSED`, `passed=true`, 11 contrôles vrais, une fiche active v1, zéro archivée et une seule correspondance de clé. Le rejeu HTTP et ce résultat indépendant sont tous deux nécessaires au PASS idempotence.

## Empreintes

| Fichier | SHA-256 |
| --- | --- |
| `a04-recovery-operator.ps1` | `CCF71CDDA117F9813CE334BD46EE542A7BF98F2CE05F848D51ACA5240B5C7BD9` |
| `a04-capture-v2.browser.js` | `F6E024D29F3DAE12E02188C69B26866CD3BDD115195FD87F12EF4ED58FE44B72` |
| `a04-replay-v2.browser.js` | `111F82AB58005D51F0710DF648D8B117FD4732602A4FA813E005500AD412E291` |
| `stage-e-vehicle-a04-postcheck.readonly.sql` | `8B44A1F361E58743E909EBA8A20190F537E067718963E5E9A20239491C84CC43` |

## Qualification locale et suite

Six tests avec le vrai formulaire React passent : casse différente, stockage avant capture, panne réseau et doubles soumissions/libérations, stockage à la libération, stockage après acquittement, puis parcours avec HTTP réel sur 127.0.0.1/port éphémère, vrai handler, Auth/RPC injectés, corps identique et unique création stockée. Le dernier test simule le changement de page par un nouveau contexte JavaScript dont seul le stockage de session est conservé ; il vérifie le rejeu à partir de cette capture, pas une navigation visuelle réelle de Chrome. Quatre tests de l'outil opérateur/armement passent, dont les trois SHA-256, fetch non inscriptible, ancien contexte et stockage illisible. Ce sont des preuves locales, pas des PASS Dev ou RLS.

Ordre inchangé : idempotence A04 réelle → isolation B vers A et intégrité → concurrence FR/AR → clôture E3 → commit + push origin/main → E4. Préserver toutes les fixtures existantes, toutes les preuves acquises, l'intégralité du MVP et les 14 groupes E0–E11.

Vérifications finales locales : TypeScript `--noEmit --incremental false`, ESLint ciblé et `git diff --check` PASS. Les résultats des dix tests ciblés sont acquis ; aucune reconstruction, modification de configuration ou relance du serveur Dev n'a été nécessaire.
