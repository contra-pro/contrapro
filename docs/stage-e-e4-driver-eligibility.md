# E4.1 — éligibilité des conducteurs, qualification locale

2026-12-08 UTC. E4.0 accepté par le propriétaire ; autorisation limitée à E4.1 local et aux tests synthétiques. Référence Git : `b1942c5f8c04820b8bca069e7da6d371faced981`. **E3 CLOSED**. Aucun test E3 rejoué, aucune fixture E3 modifiée. Le MVP complet et les **14 groupes E0–E11** restent obligatoires. Ce rapport ne clôture pas E4 et ne constitue pas un PASS réel Dev.

## Décisions métier approuvées

| Domaine | Règle obligatoire | Livraison actuelle |
|---|---|---|
| Conducteurs | Dossiers expirés/incomplets et brouillons autorisés ; principal et secondaire désigné soumis aux mêmes exigences à la confirmation, au départ et à la prolongation | E4.1 local |
| Période | Permis complet et valide couvrant toute la période ; expiration incluse jusqu'à la fin du jour métier de l'agence, borne exclusive au début du lendemain ; date absente ≠ validité | E4.1 local |
| Renouvellement | Relire les données actuelles ; ne pas réécrire les parties historiques, aperçus émis, documents ou signatures ; pas de remplacement silencieux après confirmation | Garde E4.1 ; règle documentaire existante conservée, avenant à arbitrer |
| Disponibilité | Disponible : créneau libre ; en location : réservation future avec créneau libre et retour effectif avant départ ; maintenance/indisponible/inconnu/archivé : admission interdite ; retour physique préservé | Futur E4.2, non implémenté ici |
| Départ/retour | Persister kilométrage, carburant, états extérieur/intérieur, dommages, observations, dates/heures ; retour ≥ départ ; maître véhicule et historique cohérents | Futur E4.2, non implémenté ici |
| Finances | Clôture opérationnelle distincte du règlement financier ; retour possible avec impayé/caution détenue ; conserver solde et mouvements ; aucun règlement automatique au retour | Futurs lots financiers, non implémentés ici |

Ces futurs lots ne sont ni supprimés ni implicitement reportés hors MVP.

## Autorité et chemins couverts

Le formulaire React réel `rentals/workspace.tsx` utilise `sendRental` → handler `rentals/handler.ts` → RPC tenant résolue côté serveur. Le brouillon réel A1 utilise `operations` → `contratpro_a1` → noyau Locations ; le parcours historique reste couvert. L'affectation secondaire passe par `contratpro_rental_set_driver`, uniquement en brouillon. `contratpro_rental_confirm`, `contratpro_rental_start` et `contratpro_rental_extend` appellent `app_private.rental_change` et mettent à jour `tenancy.rental_contracts`.

La garde commune `a0_e4_driver_eligibility` est un trigger BEFORE UPDATE, exécuté avant les gardes A1/A2 et la capture documentaire AFTER. Il couvre les RPC directes autant que les formulaires. Il n'est pas limité au JavaScript. Création/édition du brouillon, affectation du secondaire, annulation et retour ne sont pas soumis à cette nouvelle admission. Les contrôles existants de droits, version, références, chevauchement, numérotation, comptabilité et aperçu restent en place.

Lignée Dev applicable : 0000–0012, 0013 V1, 0014 V2, 0015–0028 V3, 0029 Email OTP, 0030 bridge V2, 0031 team roles V2, 0032 client archive V2. Les points d'autorité sont le noyau 0013, les conducteurs/snapshots 0015, A1 0021 et A2 0022 ; les permis n'y étaient pas vérifiés. Le test rouge a reproduit une confirmation réussie avec permis expiré avant la garde. Aucune migration historique n'est modifiée ni rejouée.

## Matrice d'éligibilité

| Situation | Brouillon/secondaire en brouillon | Confirmation/départ | Prolongation |
|---|---|---|---|
| Principal complet, actif, période couverte ; aucun secondaire | Autorisé | Autorisé | Autorisée si nouvelle période couverte |
| Secondaire désigné complet, actif, période couverte | Autorisé | Autorisé | Même règle pour les deux |
| Principal expiré | Autorisé | `P4L01` / `primary-licence-expired` | `P4L07` / `primary-licence-extension` |
| Secondaire expiré | Autorisé | `P4L02` / `secondary-licence-expired` | `P4L08` / `secondary-licence-extension` |
| Permis absent/incomplet, dates incohérentes/non finies, délivrance future ou dossier inactif | Les règles existantes de dossier/référence restent applicables | Principal `P4L03`, secondaire `P4L04` | Refus incomplet explicite, même code |
| Permis valide maintenant mais ne couvrant pas toute la période, y compris début antérieur à la délivrance | Autorisé | Principal `P4L05`, secondaire `P4L06` | Principal `P4L07`, secondaire `P4L08` |
| Fin exactement au début du lendemain local de l'expiration | Autorisé | Autorisé si les autres critères passent | Autorisée |
| Fin une microseconde après cette borne | Autorisé | Refus de couverture | Refus de prolongation |
| Permis invalidé après confirmation | Historique conservé | Départ refusé sur les données actuelles | Refus sur les données actuelles |
| Renouvellement couvrant à nouveau toute la période | Historique conservé | Éligibilité restaurée ; aucune réécriture des parties | Éligibilité recalculée |

L'horloge est observée après acquisition du verrou. La date de délivrance doit couvrir le début prévu ; un renouvellement ne rend donc pas silencieusement admissible une période antérieure à sa délivrance. Si le fuseau métier est absent/invalide, le contrôle échoue fermé ; aucun UTC implicite n'est substitué.

## Atomicité, concurrence et isolation

Une clé de verrou transactionnel par agence protège les champs de permis et l'état des clients ainsi que le fuseau métier : lecture partagée par une transition, verrou exclusif par les triggers de modification correspondants. Les lectures VOLATILE sont effectuées après le verrou sous READ COMMITTED, déjà exigé par le noyau. Les mises à jour non pertinentes des clients ne prennent pas ce verrou. Les références conducteurs restent protégées par le verrou de la location et les restrictions existantes.

Deux ordres ont été observés avec des connexions PostgreSQL 17.11 concurrentes pour le principal et le secondaire : modification du permis engagée en premier → transition bloquée puis refus sur la nouvelle valeur ; transition engagée en premier → modification bloquée jusqu'au commit, puis départ refusé après invalidation. Les quatre attentes sont constatées par `pg_blocking_pids`, pas déduites d'un délai arbitraire. Une modification ultérieure au commit reste possible ; le départ et chaque prolongation réévaluent les permis.

Le rôle Locations n'obtient aucun UPDATE sur Clients. Le seul ajout d'autorité est un SELECT interne limité à `agency_id,time_zone` avec sa politique SELECT réservée au rôle interne et contrôlée par `rental_member`. Aucun rôle métier, affectation, permission utilisateur, politique existante ou RPC publique n'est élargi. Le SQL de pré/postcheck compare aussi leurs empreintes. Les tests RPC sous une autre agence refusent avant de révéler l'éligibilité.

Un refus lève une exception transactionnelle : aucun changement partiel de location, numéro, reçu, ledger, snapshot, artefact, signature, audit ou événement n'est conservé. Les tests comparent les empreintes des tables concernées. Même si le noyau a commencé l'allocation du numéro avant l'UPDATE, cette allocation est annulée par l'exception. Les reçus de confirmation déjà réussie gardent leur sémantique de rejeu existante ; un ancien reçu n'est pas une nouvelle admission de départ/prolongation.

## Interface et intégrité documentaire

Les huit SQLSTATE connus deviennent des codes publics dédiés et HTTP 422. `sendRental` les conserve ; les messages FR/AR distinguent principal/secondaire, expiration, dossier incomplet, couverture et prolongation. Le message est annoncé et focalisé ; RTL, confirmation explicite, verrou de soumission et conflits de version restent inchangés. La fiche principale et, lorsqu'il existe, le secondaire ont des liens de correction. Après correction, l'opérateur recharge le contrat avant une nouvelle action. Un refus connu n'est pas transformé en résultat incertain.

Les documents capturent déjà les parties une seule fois et réutilisent ces parties aux versions suivantes. Le renouvellement n'écrit aucune location, aucun aperçu, document ou signature. Le test documentaire complet crée une chaîne signée achevée, installe la garde, vérifie un refus atomique avec permis manquant, renouvelle par la RPC Clients et vérifie les snapshots, artefacts, objets signés et session achevée inchangés. Le fencing existant des signatures non achevées lors d'un changement de version de location demeure actif ; les signatures achevées restent historiques.

**Arbitrage résiduel documentaire :** lorsqu'un nouveau permis doit apparaître dans un document contractuel après confirmation, décider du type d'avenant, de son approbation, des signatures et des liens entre versions. E4.1 n'invente ni remplacement des parties figées ni réémission automatique. Une admission rétablie par les données actuelles ne prouve pas que le document historique contient le nouveau permis. Le workflow d'avenant reste à spécifier avant son implémentation.

## Fichiers du lot

- Application : `apps/web/src/rentals/{driver-eligibility.ts,data.ts,handler.ts,messages.ts,workspace.tsx}` et tests `driver-eligibility.test.ts`, `persistence.test.ts`, `workspace.test.tsx`.
- PostgreSQL/tests : candidat forward 0033 ; `tests/e4-driver-eligibility.test.ts`, fixture synthétique `tests/fixtures/e4-eligibility.ts`, extension du test `contract-documents.test.ts` dans `packages/infrastructure/database`.
- Outils : `scripts/stage-e-grouped/e4-driver-concurrency.local.mjs` et `e4-source-contract.local.mjs` ; deux SQL indépendants sous `supabase/verification`.
- Documentation : ce rapport, tracker, plan de réalisation, acceptation et réconciliation du périmètre.

Les deux pointeurs Next préexistants restent hors du lot. Les données des clusters locaux neufs et leurs logs restent sous `.tmp/e4-driver-eligibility/`, ignoré par Git ; aucun cluster préexistant ou VPS n'est utilisé. Le lanceur supprime les variables PG héritées, impose une connexion loopback sans URL distante, vérifie les ressources PostgreSQL, lie le répertoire exact et arrête uniquement son cluster neuf. Il ne supprime aucun fichier local.

## Résultats locaux

| Validation exécutée | Résultat |
|---|---|
| PostgreSQL E4.1 : RPC réelles sur base synthétique, 15 scénarios composés | PASS : deux rôles, absence de secondaire, brouillons/édition, expiration/incomplétude, bornes, renouvellement/départ, prolongations, isolation, RLS et template indépendant |
| Régressions PostgreSQL Locations MVP, A1, documents/signatures, représentation de signature et Clients/idempotence | 43 tests distincts PASS ; total avec E4.1 : 58 tests distincts, 7 fichiers |
| Web/backend ciblés : garde de transport, handler, vrai React en DOM simulé, HTTP, service de création et opérations | 207 tests, 10 fichiers PASS ; huit refus FR/AR accessibles et sans retry automatique |
| Candidat 0033 complet sur PostgreSQL natif 17.11 synthétique | PASS : historique 33 → 34, second passage refusé, données métier inchangées |
| Pré/postcheck d'installation indépendant | PASS local : tous contrôles vrais, mêmes empreintes métier, politiques et autorisations |
| Concurrence native | PASS : quatre courses, principal/secondaire et deux ordres ; cluster arrêté |
| TypeScript Web et Database, sans émission ni incrémental | PASS |
| ESLint ciblé Web et Database, zéro avertissement | PASS |
| `git diff --check` | PASS à la qualification ; revérifié après documentation |

Le premier lancement natif a rencontré l'impossibilité du bac à sable Windows de créer le jeton de `pg_ctl`. Le test autorisé hors bac à sable a réussi ; aucun serveur Dev n'a été relancé. Les tests React utilisent le vrai composant avec transport simulé, sans prétendre constituer une validation navigateur/HTTPS réelle. La concurrence native utilise le moteur PostgreSQL 17.11 ; la base synthétique projette le socle fonctionnel documenté et les gardes de lignée 0033, sans prétendre reproduire les JWT/ACL managées Supabase.

## Candidat et SHA-256

Forward uniquement : [20261208003300_rental_driver_eligibility.sql](../supabase/migration-candidates/sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql).

`AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925`

Il exige le contexte PostgreSQL Dev documenté (17.11), l'historique exact 0000–0032, les empreintes du noyau et des gardes 0013/0015/A1/A2, RLS forcée, limites d'autorité et fuseaux valides. Une assertion avant COMMIT vérifie les ACL privées des nouvelles fonctions, le rôle interne sans privilèges administratifs et son seul accès aux deux colonnes de fuseau ; tout écart annule l'installation. Il refuse le rejeu. Il ne modifie aucune ligne métier. Aucun rollback historique ni migration appliquée n'est préparé silencieusement.

SQL d'installation : [stage-e-e4-driver-eligibility.readonly.sql](../supabase/verification/stage-e-e4-driver-eligibility.readonly.sql), SHA-256 `EFEBE685AC0E62037A266DD6DD897B5D63DD3EF87836D97F53AA277A2C737D78`.

Template métier : [stage-e-e4-driver-transition.readonly.sql](../supabase/verification/stage-e-e4-driver-transition.readonly.sql), SHA-256 `419402DA1B62BE87ADD129BACDC24423485BA07E24AE119DAF0F51945C731570`.

Les deux SQL utilisent READ ONLY et ROLLBACK. Ils ne renvoient ni UUID ni permis. Les empreintes restent des contrôles d'intégrité à conserver en privé. Le template non lié échoue tant que ses marqueurs ne sont pas remplacés dans une copie privée ignorée ; ne jamais committer cette copie. Le contrôle d'installation SQL ne peut pas établir à lui seul l'URL du projet Supabase : la liaison au projet Dev exact demeure une vérification opérateur distincte.

Vérification locale uniquement, PowerShell 7 :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$e4Files = @{
  'supabase\migration-candidates\sql-editor-0033-driver-eligibility\20261208003300_rental_driver_eligibility.sql' = 'AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925'
  'supabase\verification\stage-e-e4-driver-eligibility.readonly.sql' = 'EFEBE685AC0E62037A266DD6DD897B5D63DD3EF87836D97F53AA277A2C737D78'
  'supabase\verification\stage-e-e4-driver-transition.readonly.sql' = '419402DA1B62BE87ADD129BACDC24423485BA07E24AE119DAF0F51945C731570'
}
foreach ($e4File in $e4Files.GetEnumerator()) {
  if ((Get-FileHash -LiteralPath $e4File.Key -Algorithm SHA256).Hash -cne $e4File.Value) {
    throw 'E4.1 : empreinte inattendue, suspendre la preparation.'
  }
}
'E4_DRIVER_FILES_SHA256_VERIFIED_NO_REMOTE_ACTION'
```

## Future activation et acceptation réelle — proposition, non exécutée

1. Faire approuver une fenêtre précise : migration 0033, artefact application compatible, bascule/reprise et seules fixtures synthétiques E4 nommées. Aucun changement des fixtures E3, permissions ou comptes n'est implicite. E4.2–E4.6 restent hors de cette approbation.
2. Avant tout effet, vérifier les SHA, la liaison au projet Dev et le précheck d'installation en SQL Editor. Exiger `E4_DRIVER_INSTALL_PRECHECK_READY`, tous contrôles vrais ; conserver les trois empreintes privées. Vérifier également l'historique exact et les sources que le candidat recontrôlera. Un précheck vert n'autorise pas la migration.
3. Sous autorisation séparée seulement, activer le candidat forward et l'artefact compatible. Préparer la coordination avant bascule : l'ancien formulaire ne sait pas afficher les nouveaux refus. Ne pas improviser une activation SQL seule avec des messages incertains, ni un rollback de données. En cas d'échec avant COMMIT, la transaction de migration annule son DDL ; après COMMIT, suspendre les opérations et préparer un correctif forward revu.
4. Exiger `E4_DRIVER_INSTALL_POSTCHECK_PASSED`, tous contrôles vrais, sources exactes et égalité des trois empreintes avant/après dans une fenêtre sans autre effet métier. Tout écart requiert rapprochement, sans mutation corrective automatique.
5. Faire approuver des fixtures E4 dédiées : deux conducteurs synthétiques de l'agence A (principal/secondaire), véhicule synthétique dédié et brouillons distincts par scénario ; témoin positif d'une agence B contrôlée. Ne pas réutiliser A04 ou un client E3 pour une modification sans autorisation spécifique. Préparer les horaires/fuseaux et validités avant création, ainsi que les liaisons privées par fichier.
6. Séquence réelle proposée : brouillon expiré/incomplet → refus de confirmation, zéro effet ; confirmation valide sans secondaire ; confirmation valide avec secondaire ; refus secondaire ; couverture expirant pendant la location et borne exacte/après ; invalidation après confirmation → départ refusé ; renouvellement → départ autorisé ; prolongation compatible puis incompatible ; isolation B avec contrôle positif, lecture étrangère refusée et tentative précisément autorisée ; intégrité documentaire historique et messages FR/AR/RTL/accessibilité. Préparer les cas concurrents avant la première action et borner chaque tentative. Aucun retry aveugle après résultat ambigu.
7. Pour chaque refus, conserver HTTP/code/UI explicites, état/version avant, puis relecture propriétaire et SQL indépendant : même identité/version/champs, numérotation, reçus, ledger, documents et événements inchangés. Pour une admission, exiger la seule progression de version/état autorisée. Le template métier retourne ces états, les flags actuels de permis et des empreintes ; comparer à l'attendu du scénario plutôt qu'inférer un PASS global de son libellé. Les refus peuvent légitimement avoir `not_expired=false` ou `covers_period=false`.
8. Clôturer l'acceptation réelle E4.1 seulement avec ces preuves, puis obtenir la validation du lot suivant. E4 complet et ses autres critères restent ouverts.

**Verdict : E4.1 LOCAL QUALIFIED.** Dev non activé ; acceptation réelle et avenant documentaire restent explicitement distincts. Première action recommandée : revue propriétaire de ce lot et arbitrage du workflow documentaire, puis autorisation bornée d'une future activation Dev si retenue. Aucun effet distant ni passage au lot suivant sans cette autorisation.
