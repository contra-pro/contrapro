# E3 — concurrence réelle FR/AR sur A04

## Point de départ

**CLOS EN RÉEL — 8 décembre 2026 UTC. Ne pas rejouer.** Confirmation finale opérateur : sauvegarde gagnante sur le même ID A04 ; deux modifications obsolètes FR/AR refusées ; message AR en arabe ; boutons « Actualiser la fiche » et « إعادة تحميل البطاقة » présents et fonctionnels ; deux interfaces à 31010 après rafraîchissement. Le postcheck indépendant est PASS 11/11, unique active v2/31010, huit autres champs conformes. **Concurrence FR/AR CLOSED**. La [revue de clôture E3](stage-e-e3-closure.md) est complète. Préparer le checkpoint Git, sans commit/push avant autorisation, puis E4 après checkpoint. Les paragraphes et commandes ci-dessous restent historiques ; ils n'autorisent aucune répétition.

**8 décembre 2026 UTC — postcheck SQL réel PASS confirmé par le propriétaire.** `E3_VEHICLE_A04_CONCURRENCY_POSTCHECK_PASSED`, `passed=true`, 11/11 contrôles vrais, variante `captured_lowercase_make_model`, une fiche active et tous états, zéro archivée, version 2 et kilométrage 31010 attendus/observés. Les huit autres champs et les métadonnées de création sont conformes. Ne pas rejouer le scénario ci-dessous ni le SQL accepté pour obtenir les preuves manquantes : confirmer à partir des observations déjà recueillies le HTTP gagnant, les deux refus obsolètes et les messages/actions/rafraîchissements FR/AR. Le PASS global de concurrence reste en attente de ces confirmations. Les étapes ci-dessous documentent le scénario prévu, pas une demande de répétition.

Le propriétaire confirme B → A PASS complet sur A04 active v1 : snapshot A durable et fichier/SHA vérifiés sous B, contrôle positif B, lecture étrangère 404, un seul update refusé HTTP 404, puis relecture indépendante A avec identité/version/neuf champs inchangés. Ne pas répéter les sondes d'isolation. L'idempotence A04 et son SQL indépendant sont déjà clos.

Utiliser le build HTTPS accepté `6vNajJ4W7ezYwAwrbY99V`. Tous les onglets suivants sont dans le **profil A du fondateur**, agence **ContratPro E2 TEST 01**. Le profil B n'intervient plus. Aucune installation de script de capture ou d'interception, aucun create/replay, changement de permissions, rebuild, relance, commit, push ou déploiement.

La seule modification prévue qui doit persister est le kilométrage A04 `31000 → 31010`, version `1 → 2`. Les deux autres propositions doivent être refusées sans écriture. Garder `E3-VEH-A04`, `renault`, `clio`, 2021, Économique, Diesel, Manuelle, Disponible inchangés. Toutes les autres fixtures sont hors des écritures.

## 1. Préparer trois formulaires AVANT la première sauvegarde

Depuis la liste Véhicules A, ouvrir la fiche existante `E3-VEH-A04` en français. Vérifier 31000 km et les huit autres valeurs. Conserver son URL exacte en privé ; ne pas la transmettre au chat ni à Git.

Ouvrir trois onglets sur **ce même identifiant**, tous avant toute sauvegarde :

| Onglet | Route | Kilométrage à préparer | Rôle |
| --- | --- | --- | --- |
| 1 — gagnant FR | Même détail `/fr/app/vehicles/<ID-prive-A04>` | `31010` | Seule sauvegarde acceptée |
| 2 — obsolète FR | Même détail `/fr/app/vehicles/<ID-prive-A04>` | `31020` | Formulaire conservé à v1 |
| 3 — obsolète AR | Même détail, uniquement préfixe `/ar/` | `31030` | Formulaire conservé à v1 |

Confirmer l'agence A dans les trois onglets et le kilométrage initial 31000 avant saisie. La v1 est le dernier état réel validé ; aucun autre opérateur ne doit intervenir entre l'ouverture et le scénario. Si un état différent apparaît, arrêter sans remettre les données à la valeur attendue.

Dans chaque onglet, modifier **seulement le kilométrage**, puis cliquer sur la revue locale : FR « Vérifier avant d'enregistrer », AR « التحقق قبل الحفظ ». Relire les valeurs ; ne sauvegarder aucun onglet avant que les trois revues soient prêtes. Les clics de revue locale ne sont pas des envois serveur.

Ouvrir DevTools → Réseau dans chaque onglet, activer Preserve log/Conserver le journal et filtrer `vehicle-action`. Il s'agit d'une observation, sans interception ni rejeu. Garder les payloads, URL et identifiants privés. Après la première sauvegarde, ne plus actualiser, changer de langue ou rouvrir les onglets 2/3 avant leurs tentatives : cela détruirait leurs états obsolètes.

## 2. Une sauvegarde gagnante FR

Dans l'onglet 1 uniquement, cliquer **une seule fois** « Enregistrer le véhicule ».

Exiger :

- requête `action=update`, `version=1`, kilométrage `31010` ;
- HTTP 200, `ok=true`, `version=2`, même ID que l'URL initiale (comparaison privée) ;
- confirmation « Modifications enregistrées et vérifiées. » et fiche relue à 31010 km.

Laisser les onglets 2 et 3 intacts. Si réponse incertaine, non conforme ou version inattendue, arrêter les écritures et passer seulement au postcheck en lecture seule, sans seconde sauvegarde.

## 3. Une tentative obsolète FR

Dans l'onglet 2 resté sur sa revue v1 à 31020, cliquer **une seule fois** « Enregistrer le véhicule ».

Exiger `action=update`, `version=1`, kilométrage `31020`, HTTP **409** et JSON `{"ok":false,"code":"stale-version"}`. L'interface doit afficher exactement :

> Cette fiche a changé depuis son ouverture. Actualisez-la avant de réessayer.

Le bouton **Actualiser la fiche** doit être présent et la soumission obsolète bloquée. Conserver la preuve visuelle en privé avant de rafraîchir. Ne pas recliquer et ne pas utiliser Replay/Resend dans DevTools. Attendre le refus AR avant les rafraîchissements.

## 4. Une tentative obsolète AR

Dans l'onglet 3 resté sur sa revue v1 à 31030, cliquer **une seule fois** « حفظ السيارة ».

Exiger `action=update`, `version=1`, kilométrage `31030`, HTTP **409** et le même code `stale-version`. L'interface AR/RTL doit afficher :

> تم تغيير هذه البطاقة منذ فتحها. أعد تحميلها قبل المحاولة مجدداً.

Le bouton **إعادة تحميل البطاقة** doit être présent et la soumission obsolète bloquée. Conserver la preuve en privé. Aucun nouvel essai automatique ou manuel.

## 5. Vérifier les actions de rafraîchissement

Après les deux refus attendus seulement :

1. Cliquer **Actualiser la fiche** dans l'onglet FR obsolète.
2. Cliquer **إعادة تحميل البطاقة** dans l'onglet AR obsolète.
3. Vérifier dans les deux fiches 31010 km, les huit autres champs inchangés et la même URL/identité privée. Vérifier le maintien du français et de l'arabe/RTL respectivement.

Ces actions relisent la fiche ; **ne pas sauvegarder les formulaires désormais actualisés**. La version finale est confirmée indépendamment par le SQL ci-dessous, pas par une supposition sur l'affichage.

## 6. Postcheck SQL indépendant — lecture seule, sans liaison privée à transférer

Dans PowerShell 7 :

```powershell
$srsSqlPath = 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-vehicle-a04-concurrency-postcheck.readonly.sql'
$srsExpected = 'F70669216ED53349BE800E27F68AF081266B7B9F029D0B31039DBAFF1A688D40'
$srsBytes = [IO.File]::ReadAllBytes($srsSqlPath)
$srsHasher = [Security.Cryptography.SHA256]::Create()
try { $srsHash = [BitConverter]::ToString($srsHasher.ComputeHash($srsBytes)).Replace('-', '') }
finally { $srsHasher.Dispose() }
if ($srsHash -cne $srsExpected) { throw 'SHA-256 du postcheck incorrect. Arret.' }
Set-Clipboard -Value ([Text.Encoding]::UTF8.GetString($srsBytes))
Write-Output 'A04_CONCURRENCY_POSTCHECK_COPIED_SHA256_VERIFIED'
```

Coller puis exécuter manuellement jusqu'au **ROLLBACK** dans SQL Editor du seul projet Dev **gllsiklbvqpxzucvkehw**. Aucun identifiant n'est à saisir ni à transférer. Exiger :

```text
status: E3_VEHICLE_A04_CONCURRENCY_POSTCHECK_PASSED
passed: true
11 controles: true
fixture_variant: captured_lowercase_make_model
matching_vehicle_count: 1
matching_active_count: 1
matching_archived_count: 0
observed_version: 2
observed_mileage: 31010
```

Ce nouveau postcheck qualifie l'état final de l'immatriculation unique dans l'agence exacte, tous états compris : v2/31010, huit autres champs exacts, présence de clé/fondateur cohérent et contraintes uniques. La comparaison à l'ID original se fait séparément en privé avec l'URL et l'acquittement HTTP ; ce SQL sans paramètre ne prétend pas comparer une valeur d'ID/clé qu'on ne lui a pas fournie. Le postcheck d'idempotence précédent, qui liait exactement ces deux UUID, reste clos et n'est pas remplacé.

## Critères et arrêt

Le PASS de concurrence exige **ensemble** : sauvegarde gagnante HTTP 200/v2, les deux requêtes réellement obsolètes v1 refusées HTTP 409/stale-version, messages et boutons explicites FR/AR, rafraîchissements donnant 31010 dans les deux langues, identité privée concordante et postcheck SQL final PASS. Un état SQL correct seul ne valide pas les messages ou les refus HTTP manquants.

À la première réponse inattendue (notamment une sauvegarde obsolète acceptée), arrêter les écritures suivantes. Conserver les preuves et exécuter seulement le postcheck de réconciliation en lecture seule. Ne pas corriger le kilométrage, remettre une version, effacer un marqueur ou rejouer une création/sonde.

Rapporter uniquement les statuts, les versions/kilométrages synthétiques, la conformité des deux messages/boutons/rafraîchissements et les compteurs SQL. Les UUID, payloads complets et en-têtes restent privés. Aucune action distante automatique de l'agent.

Après PASS réel : revue de clôture E3, puis checkpoint Git commit + push vers origin/main, puis E4. Aucun commit/push/rebuild/déploiement pendant cette préparation. L'intégralité du MVP et les 14 groupes E0–E11 restent conservés, ainsi que toutes les fixtures et les incidents historiques.
