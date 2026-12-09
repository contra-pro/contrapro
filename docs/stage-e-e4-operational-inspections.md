# E4.2 — disponibilité opérationnelle et inspections départ/retour

Qualification locale du 9 décembre 2026 UTC. Autorisation propriétaire : implémentation et tests synthétiques E4.2 uniquement. E3 reste CLOSED ; checkpoint de référence `b1942c5f8c04820b8bca069e7da6d371faced981`. **E4.1 LOCAL QUALIFIED est accepté et préservé**, avec son candidat 0033 non appliqué et son SHA `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925`. Aucune fixture E3/Dev n'est touchée. Le MVP complet et les 14 groupes E0–E11 restent requis.

## Architecture et autorité

Le parcours Locations réel intègre un panneau de relevés et un formulaire explicite de départ/retour, suivi d'un récapitulatif et d'une confirmation. Il réutilise le composant de confirmation, les messages de conflit, les dates localisées, l'avertissement de modifications non enregistrées et la présentation existante des formulaires. L'échelle de carburant 0–4 est celle déjà définie pour les inspections. Les pages de silhouettes existantes restent des composants de présentation ; aucune coordonnée de dommage ni photo n'est inventée pour les alimenter.

Le handler résout l'agence canonique, valide la forme exacte de la requête et appelle `contratpro_rental_inspect`. La RPC est propriétaire du rôle interne Locations, sous RLS forcée et contrôle de membre actif existant. Elle verrouille la location, vérifie les deux versions, obtient le verrou de ligne véhicule avant le verrou consultatif existant, valide l'inspection et son contexte, puis appelle le noyau de transition existant. Une préparation privée transactionnelle permet à la garde de transition de vérifier la présence du relevé. Le relevé définitif et le compteur sont enregistrés dans cette même transaction ; la préparation est supprimée avant succès. Une exception annule l'ensemble.

Les anciens appels directs `rental_start` et `rental_complete` ne peuvent plus produire une nouvelle transition sans inspection : le trigger commun exige la préparation privée liée à la location, au véhicule, au stade, à l'opérateur et à la version. Les chemins historiques, A1/A2 et les appels RPC directs restent soumis aux gardes d'éligibilité E4.1, d'occupation, de chevauchement, de version, de prix et de documents existantes.

Un pont privé borné, propriétaire `postgres`, permet de verrouiller et mettre à jour exclusivement le compteur/statut du véhicule de la location liée. Il revérifie le membre et les permissions métier existantes `vehicles.read` et `vehicles.update`. Il est exécutable uniquement par le rôle interne Locations ; aucun UPDATE véhicule n'est accordé à ce rôle ni à un nouvel acteur métier. Pour un véhicule archivé, l'exception de garde est limitée au kilométrage d'un retour déjà lié à sa préparation privée et à une location effectivement retournée, sans réactivation ni autre changement de fiche. Les autres chemins conservent les contrôles de la garde 0014.

## Matrice des états et transitions

| Dimension | Source d'autorité | Effet |
|---|---|---|
| État de fiche véhicule | `state=active/archived` | Archivé : aucune admission ; un retour lié reste possible |
| Statut opérationnel | `available/rented/maintenance/unavailable/unknown` existants | Aucun nouveau statut ajouté |
| Calendrier | Locations confirmées/en cours, intervalle semi-ouvert `[début, fin)` | Chevauchement refusé, créneaux adjacents autorisés ; protocole consultatif existant conservé |
| Occupation physique | Existence d'une location `en_cours`, même en retard | Nouveau départ bloqué tant que le retour précédent n'est pas enregistré |
| État de location | `brouillon/confirme/en_cours/termine/annule` existants | Aucun statut financier ajouté ou déduit |

| Statut véhicule | Brouillon | Confirmation / réservation | Départ | Prolongation | Retour |
|---|---|---|---|---|---|
| Disponible actif | Préparation conservée | Si créneau libre et autres gardes PASS | Inspection valide, véhicule prêt et aucun autre départ en cours | Si libre, permis et autres gardes PASS | Autorisé avec relevé valide |
| En location actif | Préparation conservée | Réservation future sur un créneau libre | Attendre le retour effectif précédent et le statut disponible ; aucun départ fondé sur une disponibilité supposée | Si créneau libre ; une location en cours peut être prolongée | Autorisé avec relevé valide |
| Maintenance / indisponible / inconnu | Pas de nouvelle contrainte opérationnelle sur le brouillon | Refus | Refus | Refus | Autorisé ; statut restrictif conservé |
| Archivé | Les règles existantes de sélection/référence de brouillon restent inchangées ; aucun faux rétablissement de fiche | Refus | Refus | Refus | Autorisé pour la location déjà en cours ; état archivé conservé |

Un statut `available` n'est pas une preuve de créneau libre ni de retour physique ; les trois contrôles sont distincts. Un statut `rented` sans retour rapproché ne permet pas de supposer le véhicule disponible pour un nouveau départ. Les formulaires affichent séparément statut opérationnel et occupation physique.

## Persistance et kilométrage

`app_private.rental_inspections` conserve, sans UPDATE/DELETE autorisé, une ligne par agence/location/stade :

- Kilométrage entier de 0 à 9 999 999 et carburant entier de 0 à 4.
- État extérieur et intérieur (`good` ou `needs-attention`), présence explicite de dommages et description lorsque nécessaire ; observations bornées.
- Date/heure effective ISO avec décalage, stockée dans le payload, et date/heure d'enregistrement serveur distincte.
- Référence du membre opérateur déterminée par le serveur, clé de demande, version attendue de location et versions véhicule avant/après.
- Borne kilométrique autoritative, indicateur de départ historique absent et reçu de résultat.

La référence historique du véhicule est celle de la location, déjà immuable. Les clés composites, FK tenant et RLS empêchent les liaisons interagences. Une seule inspection par stade est admise. Le même opérateur, la même clé, les mêmes versions et le même payload JSONB retournent le reçu d'origine, sans seconde transition. Un corps différent ou une nouvelle clé sur un stade enregistré provoque un conflit. L'idempotence porte sur l'égalité JSONB, pas sur l'ordre des clés dans les octets JSON.

Au départ : kilométrage ≥ compteur maître. Au retour : kilométrage ≥ relevé de départ **et** compteur maître actuel. Une version véhicule obsolète est refusée ; après relecture, une valeur inférieure au nouveau compteur est toujours refusée. Les modifications normales de véhicule ne peuvent pas diminuer silencieusement le compteur non plus ; leur refus reste un résultat métier certain dans le module Véhicules. Une correction légitime à la baisse nécessitera un processus contrôlé et traçable distinct ; aucun contournement n'est ajouté ici.

L'heure effective doit être non future, postérieure à la confirmation/au départ correspondant et, pour le départ, comprise dans la période prévue. Le noyau conserve en outre sa validation de l'heure de remise au moment de l'action. Les dates d'audit et `returned_at` existantes restent des dates serveur ; elles ne sont pas remplacées par une date d'observation déclarée ni antidatées silencieusement.

Au départ, l'opérateur confirme l'aptitude à la location ; les états extérieur/intérieur doivent être compatibles. Les dommages préexistants décrits restent distincts des nouveaux dommages de retour. Au retour, un nouveau dommage, une intervention nécessaire ou l'absence de confirmation d'aptitude place un véhicule précédemment disponible/en location en maintenance. Un état déjà maintenance, indisponible ou inconnu est conservé même si le formulaire déclare le véhicule apte. Un véhicule archivé reste archivé, avec son statut opérationnel conservé. Aucun retour ne déclenche un paiement, une restitution de caution ou une annulation comptable.

## Historique, documents et limites métier

Pour une location déjà en cours sans inspection de départ, le retour exige une reconnaissance explicite de ce manque et des observations. La borne est le compteur maître actuel ; **aucun relevé de départ n'est créé**, aucune distance parcourue ni consommation n'est inférée. La ligne de retour garde `legacy_departure_missing=true`. Les historiques absents apparaissent comme absents dans l'interface.

Les snapshots contractuels antérieurs restent inchangés ; les transitions continuent d'ajouter leurs versions selon le noyau existant, avec les parties d'origine. Les tests E4.2 vérifient l'identité des anciens snapshots et des parties après départ et retour. La régression documentaire/signature E4.1 complète reste PASS et ses sources sont préservées. Les signatures achevées restent historiques ; le mécanisme existant de caducité des signatures non achevées lors d'une nouvelle version de location demeure inchangé.

Les relevés d'inspection sont consultables dans Locations ; leur insertion dans un nouvel export contractuel ou une annexe signée doit utiliser ces enregistrements réels et le workflow documentaire versionné. Aucun PDF/DOCX signé n'est réécrit, aucune silhouette de démonstration n'est présentée comme inspection réelle et aucune acceptation client n'est déduite de l'identité de l'opérateur. Cette dépendance documentaire est maintenue dans le MVP, à qualifier dans le groupe documentaire concerné. L'arbitrage d'avenant E4.1 reste ouvert. Photos, correction contrôlée du compteur et éventuel workflow d'acceptation client demandent une décision explicite avant extension ; aucune fonctionnalité non arbitrée n'est ajoutée.

Le retour utilise le statut opérationnel existant `termine` pour libérer l'occupation ; il ne prouve pas un solde financier nul. Le panneau financier existant reste distinct, avec dette et caution détenue conservées. Aucune règle comptable n'est modifiée et E4.3 n'est pas commencé.

## Interface et sécurité

FR/AR et RTL : champs étiquetés, choix explicites (y compris zéro carburant et absence de dommages), récapitulatif, confirmation du retour physique, messages métier annoncés/focalisés, historique et avertissement de saisie non enregistrée. La soumission est verrouillée dès le premier envoi ; la demande originale reste stable. Aucun retry automatique n'est ajouté. Un refus connu est HTTP 422, un conflit de version HTTP 409 ; un résultat ambigu impose une relecture avant toute autre action. La requête ne contient pas de choix d'identité opérateur ou d'agence.

Les permissions métier, rôles et affectations restent inchangés. Les seuls nouveaux grants sont techniques et bornés : SELECT interne de la version véhicule, accès interne aux deux nouvelles tables et exécution des nouvelles fonctions selon leur rôle. Les RPC publiques sont réservées à `authenticated` et vérifient leur contexte. Le pont privilégié n'est pas public. Les politiques existantes restent identiques ; leurs empreintes sont comparées avant/après. Les droits temporaires de transfert de propriétaire sont restaurés à l'identique. La migration échoue transactionnellement si la lignée, les sources, RLS, ACL ou les limites du rôle interne divergent.

L'ordre de verrous est location → ligne véhicule → verrou consultatif véhicule, puis lectures de permis sous le verrou E4.1 existant. Les modifications normales de véhicule participent au même protocole consultatif après leur verrou de ligne. Les validations PostgreSQL sont VOLATILE sous READ COMMITTED et relisent après attente. Les courses natives constatent les attentes via `pg_blocking_pids` et ne remplacent pas cette preuve par un simple délai.

## Fichiers E4.2

| Groupe | Fichiers créés/modifiés |
|---|---|
| Contrat partagé | `packages/application/src/rentals/operational-inspection.ts` |
| PostgreSQL | `supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql` |
| Vérifications indépendantes | `supabase/verification/stage-e-e4-operational.readonly.sql`, `stage-e-e4-inspection-postcheck.readonly.sql` |
| Tests DB | `packages/infrastructure/database/tests/e4-operational.test.ts`, `tests/fixtures/e4-operational.ts` |
| Web / backend | `apps/web/src/rentals/data.ts`, `handler.ts`, `page.tsx`, `workspace.tsx`, nouveaux `inspection-copy.ts`, `inspection-workspace.tsx` |
| Tests Web | Nouveaux `inspection-workspace.test.tsx`, `inspection-handler.test.ts`, `operational.test.ts` |
| Compatibilité Véhicules | `apps/web/src/vehicles/data.ts` : nouveau refus de diminution connu, sans résultat incertain |
| Outils locaux | `scripts/stage-e-grouped/e4-operational-artifacts.local.mjs`, `e4-operational-concurrency.local.mjs` |
| Documentation | Ce rapport et entrées ajoutées au tracker, plan de réalisation, acceptation, réconciliation |

E4.1 est conservé, notamment sa migration, ses tests dédiés, sa fixture, ses deux SQL, ses outils, son rapport et ses messages/code d'éligibilité. Les chemins partagés ajoutent E4.2 sans retirer E4.1. Les deux pointeurs Next préexistants sont conservés octet pour octet. Aucun fichier historique de migration n'est modifié. Les clusters synthétiques et journaux sont conservés sous `.tmp/e4-operational/`, ignoré par Git, avec arrêt vérifié et sans suppression de fichiers existants.

## Qualification exécutée

| Validation | Preuve locale |
|---|---|
| PostgreSQL E4.2 | 26 scénarios composés PASS : statuts, brouillons, chevauchement/adjacence, véhicule loué futur, occupation dépassée, prolongation, champs/time/mileage, doubles demandes, historique manquant, archives, permissions, documents et SQL indépendant |
| Retour financier | Deux mouvements synthétiques préexistants (acompte/caution) inchangés, solde toujours dû et caution toujours détenue après retour ; aucun nouveau mouvement |
| Régressions PostgreSQL | 59 tests pertinents PASS dans 8 autres fichiers : E4.1 complet, Locations MVP, A1, documents/signatures, Clients/idempotence et Véhicules ; 85 tests distincts avec E4.2 |
| Web/backend élargi | **1 171 tests PASS dans 39 fichiers**, campagne Rentals/Operations/Vehicles ; formulaires réels React avec DOM/transport simulés, codecs, documents, HTTP, anciens parcours et messages E4.1 |
| Natif PostgreSQL 17.11 | Candidats complets 0033 puis 0034 PASS, historique 33 → 34 → 35 ; 0034 rejouée refusée, données métier inchangées à l'installation |
| Pré/postcheck d'installation | PASS synthétique ; mêmes empreintes métier, politiques et autorisations, sources des nouvelles RPC et gardes vérifiées |
| Concurrence native | 10 courses PASS : statut avant/après confirmation, compteur avant/après départ et retour, doublon concurrent, double réservation, permis principal/secondaire invalidés pendant départ inspecté |
| TypeScript / ESLint ciblé / intégrité | PASS ; aucun build serveur ; `git diff --check` et empreintes de préservation contrôlés |

Les défauts locaux des assertions d'ACL (délimitation CASE, privilège DELETE au niveau table et alias PL/pgSQL) ont été corrigés puis requalifiés sur le candidat complet. Aucun défaut correspondant n'a été activé sur Dev. Les bases natives utilisent de nouvelles données exclusivement synthétiques, loopback et des ressources PostgreSQL vérifiées ; chaque cluster est arrêté. Ces preuves ne constituent pas une acceptation sous JWT Supabase réel, un PASS HTTPS ou une preuve juridique de signature d'inspection.

Le contrat partagé Application est également linté avec la configuration TypeScript existante de Database, passée explicitement par `--config` ; aucun nouveau fichier de configuration ni assouplissement de règle n'a été introduit. La revue finale confirme HEAD inchangé, branche `main`, index vide, aucun fichier inattendu et aucune correspondance de secret dans le contrôle ciblé. Les changements E4.1 déjà présents restent dans le working tree avec ceux d'E4.2 ; aucun checkpoint Git n'est effectué.

## Artefacts et empreintes

Candidat forward **0034**, préparé après 0033, jamais appliqué à Dev :

`789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B`

Contrôle d'installation : `5864788E26867614DDB6F8D5505FAE6E2848F72DFF69B54932F7DDC78ACB0BA1`.

Template de relecture métier : `E75B67D8E4B6F77ACB0398A533299F1F3BF53764BFC9698F5104F73A6A518B67`.

Le candidat impose l'historique exact documenté jusqu'à 0033, PostgreSQL 17.11, les sources du noyau/du garde Véhicules et la garde E4.1. Les assertions finales et le postcheck vérifient les limites d'autorité. La transaction installe uniquement du schéma/code et la ligne d'historique ; elle ne réécrit aucune fixture ni aucune inspection historique.

Commande locale de vérification seulement, PowerShell 7 :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$e42Files = @{
  'supabase\migration-candidates\sql-editor-0034-rental-inspections\20261208003400_rental_inspections.sql' = '789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B'
  'supabase\verification\stage-e-e4-operational.readonly.sql' = '5864788E26867614DDB6F8D5505FAE6E2848F72DFF69B54932F7DDC78ACB0BA1'
  'supabase\verification\stage-e-e4-inspection-postcheck.readonly.sql' = 'E75B67D8E4B6F77ACB0398A533299F1F3BF53764BFC9698F5104F73A6A518B67'
}
foreach ($e42File in $e42Files.GetEnumerator()) {
  if ((Get-FileHash -LiteralPath $e42File.Key -Algorithm SHA256).Hash -cne $e42File.Value) {
    throw 'E4.2 : empreinte inattendue, suspendre la preparation.'
  }
}
'E4_OPERATIONAL_FILES_SHA256_VERIFIED_NO_REMOTE_ACTION'
```

## Future activation Dev et acceptation réelle — non exécutées

1. Faire approuver une fenêtre d'activation bornée, les artefacts exacts, les comptes opérateurs et des fixtures E4 dédiées. Aucun client/véhicule E3, notamment A04, n'est modifiable sans autorisation spécifique. Aucun rôle métier n'est modifié pour faire passer un test.
2. Recontrôler les SHA et la liaison au seul projet Dev documenté. **0033 est toujours non appliquée** : sa propre autorisation, son précheck et son postcheck précèdent tout précheck READY de 0034. Le SQL ne peut pas prouver seul l'URL du projet SQL Editor.
3. Sous autorisation distincte, effectuer la séquence 0033 puis 0034 et leurs postchecks, dans une fenêtre sans autres effets métier. Pour 0034, exiger `E4_OPERATIONAL_INSTALL_PRECHECK_READY` puis `E4_OPERATIONAL_INSTALL_POSTCHECK_PASSED`, tous contrôles vrais et égalité des trois empreintes. Aucun SQL n'est envoyé automatiquement par les outils préparés.
4. Coordonner l'artefact application et le drapeau serveur `CONTRATPRO_RENTAL_INSPECTIONS_VERIFIED=true`, actuellement non activé. Le nouveau panneau et les nouvelles actions sont fermés par défaut. Ne pas laisser l'ancien formulaire actif après installation de la garde obligatoire : il ne collecte pas d'inspection. Le build/bascule, les bindings de profil et la vérification HTTPS restent à préparer et autoriser avant cette activation ; aucun rebuild n'est lancé ici.
5. Après autorisation des fixtures, suivre les scénarios de la matrice via les vrais formulaires FR/AR : confirmation disponible, statuts refusés, future réservation d'un véhicule sorti, blocage d'un nouveau départ avant retour, inspection valide/incomplète, versions/mileage, retour avec dommages/restrictions, impayé/caution, doublon strict et isolation sous deux JWT contrôlés. Borne de chaque création/mutation à approuver ; aucun retry aveugle.
6. Préparer les cas historiques avant la bascule uniquement s'ils sont explicitement autorisés, ou utiliser une véritable location historique désignée. Si aucun départ historique sans inspection n'existe, ne pas fabriquer un relevé ni un état en SQL pour prétendre à une preuve réelle. La couverture locale de ce cas reste acquise et le scénario réel reste à borner.
7. Conserver les liaisons de cible dans un fichier privé ignoré. Le template de postcheck public est volontairement non lié et échoue jusqu'au remplacement privé des marqueurs. Il retourne des checks, comptes, état/version, compteur, statut/occupation et empreintes ; aucun UUID ni description privée n'est renvoyé. Exiger les comptes attendus du scénario en plus des checks : un relevé par stade après succès, aucun nouveau relevé après refus ; une seule version de location et véhicule en plus à l'admission. Vérifier indépendamment le ledger inchangé et les anciens documents conservés.
8. Toute divergence suspend la séquence pour rapprochement ; aucun paiement, correction de compteur, changement de statut, suppression de fixture ou rollback de données automatique. Après acceptation réelle, demander l'autorisation du lot suivant. E4.3 et le reste du MVP demeurent ouverts.

**Verdict : E4.2 LOCAL QUALIFIED.** Acceptation réelle et activation Dev non exécutées. Aucun commit, push, changement de permissions métier, mutation distante, build du serveur Dev, redémarrage, déploiement ou utilisation du VPS. Attendre l'autorisation propriétaire avant activation ou lot suivant.
