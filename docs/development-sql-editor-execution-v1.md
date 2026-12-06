# ContratPro — migration de développement par SQL Editor, V1

**Clôture du29 novembre2026 : les16 migrations0013–0028 sont appliquées et postcontrôlées PASS selon le propriétaire.** Lignée exécutée :0013 V1,0014 V2,0015–0028 V3 ; historique29/Auth2/Storage1/0. [Rapport consolidé](managed-development-migration-completion.md), puis [Stage E](stage-e-managed-acceptance-plan.md). Les instructions de préparation/préflight/exécution ci-dessous sont conservées comme historique, pas comme demande de rejeu. Aucun nouveau contrôle de migration ou reprise n'est requis par cette clôture ; qualification de reprise toujours obligatoire avant production.

Décision propriétaire du 29 novembre2026 UTC : poursuivre sur le projet existant
`gllsiklbvqpxzucvkehw`, exclusivement dédié au développement, par exécution manuelle
dans Supabase Dashboard. Le propriétaire confirme l'absence de données métier
importantes et accepte le risque résiduel du report de qualification native/managée
de reprise. Cela ne signifie ni base vide ni autorisation de supprimer les comptes.

**Préparation locale terminée ; aucune SQL exécutée, aucune migration déclarée
appliquée. Le prochain acte est le préflight00a en lecture seule.** Les contrôles
B2/restauration ne bloquent plus cette migration de développement. Les travaux
réseau/VM/Sandbox/restore sont arrêtés. Originaux, sauvegardes, profils, journaux,
captures,16 candidats et preuve D2 synthétique sont conservés. La qualification
de sauvegarde/restauration et de récupération Supabase reste obligatoire avant
production. Aucun des anciens lanceurs bloqués n'est modifié ou réactivé.

## 1. Paquet préparé et nécessité de l'adaptation

Le manifeste des16 candidats immuables existants a été vérifié, ainsi que leurs
16 SHA-256 et le baseline `de735e3d272d2640e443176ccd9b5a670599c2a9f4d16067f58e40643ba47703`.
Ces fichiers dans `supabase/migration-candidates/managed-current-state-v1` restent
inchangés. UNKNOWN0008/0009 demeure UNKNOWN ; la décision accepte une compatibilité
sémantique de l'état courant, conditionnée aux contrôles frais, pas une identité
historique de sources inventée. Ne rejouer ni fondation ni0000–0012.

Les originaux exigeaient un reçu de reprise qualifiée et une attestation TLS
libpq `verify-full`, propres au lanceur psql antérieur. Les fournir artificiellement
dans SQL Editor serait faux. Des **dérivés séparés** sont donc préparés dans
`supabase/migration-candidates/sql-editor-development-v1`.

Chaque dérivé ne comporte que cinq modifications réversibles :

1. Bannière identifiant le nouveau canal et les commentaires historiques.
2. Remplacement du seul bloc `managed_target` par le canal SQL Editor et le SHA
   de la décision de risque. Base postgres, rôles session/effectif postgres,
   attributs administratifs non-superuser, version170011 et verrou consultatif
   restent requis. Les GUC de canal/projet sont des déclarations, **pas une preuve
   indépendante** du projet ou du transport Dashboard.
3. `ON COMMIT DROP` sur chacune des trois tables temporaires de snapshots
   `managed_memberships`, `managed_default_acl`, `managed_auth_count`. Cela évite
   une collision si une connexion est réutilisée. Aucune table applicative n'est
   supprimée. [PostgreSQL17 : tables temporaires](https://www.postgresql.org/docs/17/sql-createtable.html).

Tout le reste, y compris les instructions métier, RLS, permissions, contraintes,
préconditions, préservation, restauration d'autorité et écriture de l'historique,
est inchangé octet pour octet. Le diff est explicite dans
[adaptation-diff.json](../supabase/migration-candidates/sql-editor-development-v1/adaptation-diff.json)
et sa réversion restitue chacun des16 SHA sources. Les commentaires de sources
parlant d'une acceptation native « pending » sont historiques ; D2 synthétique
reste passé, sans être transformé en acceptation managée.

Liaisons du nouveau paquet :

- [Manifest](../supabase/migration-candidates/sql-editor-development-v1/manifest.json),
  SHA-256 `26205a0e862713ac289b9a67e1924c97cc9b46c140dd123a58ba31556dba7415`.
- [Décision explicite](../scripts/sql-editor-development-v1/decision.json), SHA-256
  `f75f7e501ce6ed5e1b4a0b88bfff091e30e0ff232d690b864e93974badf320f3`.
- [Revue des16 migrations](../supabase/migration-candidates/sql-editor-development-v1/offline-review.json) :
  dépendances, autorité, DML/DDL, conservation, transaction et récupération.

## 2. Préflight initial minimal — premier et seul acte immédiat

Ouvrir personnellement le Dashboard du projet exact
`https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/sql/new`, confirmer
la référence dans l'URL et le nom du projet, choisir le rôle SQL **postgres** et
la base principale attendue. Le texte de référence retourné par la requête est
une référence attendue à comparer à l'interface, pas une identité serveur prouvée.
Aucun mot de passe, service-role key ou fichier .env n'est nécessaire ici.

Copier **tout** [00a-initial-readonly.sql](../supabase/migration-candidates/sql-editor-development-v1/00a-initial-readonly.sql)
dans une nouvelle requête, sans sélection partielle, et exécuter une fois. Le
fichier ouvre une transaction READ ONLY/repeatable-read, limite les délais, renvoie
une seule ligne sans PII et termine par ROLLBACK.

Attendu d'après les preuves existantes, **à vérifier maintenant** :

| Champ | Attendu |
|---|---|
| Projet sélectionné dans le Dashboard | gllsiklbvqpxzucvkehw |
| database_name / effective_role / session_role | postgres / postgres / postgres |
| postgres_version_num / read_only | 170011 / on |
| principal_matches_observed | true |
| history_rows / history_exact_0000_0012 |13 / true ;13 versions exactes retournées |
| foundation_0000_checksum_matches | true ; seul0000_roles.sql, checksum observé |
| application_tables_including_platform |15 : les14 tables applicatives D1 + platform.admin_identities |
| application_functions / application_rls_policies |39 /54 ; les42 routines du contrôle complet incluent3 helpers Auth |
| auth_user_count / storage_bucket_count / storage_object_count | dernier constat2 /0 /0 |

Une différence ou erreur ne justifie aucune suppression pour obtenir ces nombres.
Conserver le résultat et faire examiner la différence précisément. Les comptages
ne prouvent pas à eux seuls l'équivalence du schéma. Des utilisateurs/données
supplémentaires légitimes doivent être préservés ; le contrôle d'Auth à l'intérieur
de chaque migration compare le compte réel avant/après, sans imposer une suppression
pour revenir à2. Les résultats de vérification doivent être comparés à l'état
accepté au préflight.

## 3. Contrôle sémantique et permissions avant0013

Après conformité/validation de00a, exécuter **tout**
[00b-semantic-readonly.sql](../supabase/migration-candidates/sql-editor-development-v1/00b-semantic-readonly.sql)
une fois, toujours sur le même projet/rôle. Aucune modification : READ ONLY,
délais bornés et ROLLBACK. Le seul statut de réussite attendu est
`SEMANTIC_BASELINE_AND_CURRENT_CAPABILITIES_MATCH`.

Ce fichier réutilise les contrôles déjà préparés :42 empreintes de routines et
droits effectifs,305 expressions/politiques/owners,234 contrats de colonnes,
attributs et appartenances/grantors, ACL par défaut,13 versions et journal0000.
Les définitions de fonctions sont hachées côté serveur, jamais renvoyées.
Il vérifie aussi **avant tout commit de0013** les deux prérequis jusqu'ici
conditionnels : plateforme id uuid/state text et capacité Storage de créer les
politiques via propriétaire effectif ou Supautils existant. Il ne modifie aucune
configuration Supautils, n'accorde aucun rôle provider et ne désactive aucun hook.
Un échec ici est un véritable écart de compatibilité/permission, pas un blocage B2.

## 4. Exécution unitaire et preuve de commit

Une seule personne/instance de migration. Éviter les écritures applicatives et
workers concurrentes pendant cette fenêtre ; ne pas tester l'inscription en
parallèle. Aucun provider ni feature flag n'est activé par cette procédure.
Ne pas utiliser le CLI `db push`, les scripts historiques Execute, les drafts
gardés ou les37 artefacts SQL en bloc.

Pour **chaque ligne**, dans l'ordre :

1. Contrôler le SHA-256 du fichier local contre le nouveau manifeste. Ouvrir le
   fichier entier, ne rien modifier et copier tout son contenu dans SQL Editor.
2. Reconfirmer le projet et le rôle. Exécuter le fichier complet **une seule fois**.
   Ne pas sélectionner une portion ni répartir BEGIN/COMMIT entre plusieurs Run.
3. Chaque fichier possède son propre BEGIN/COMMIT. Les assertions, restauration
   d'autorité/ACL et préservation précèdent l'INSERT de **sa seule version réelle**
   dans `supabase_migrations.schema_migrations`, puis le contrôle d'historique
   exact et COMMIT. Aucune modification des13 lignes existantes ou du journal
   fondation. Pas de ligne fictive pour « débloquer » une étape.
4. Exécuter immédiatement son fichier `verify-XXXX-readonly.sql` entier. Exiger
   `POSTCHECK_PASSED`, la bonne version,13+n lignes d'historique, les objets/RLS/
   owners/rôles attendus, aucune fuite EXECUTE PUBLIC des definers et les agrégats
   Auth/Storage compatibles avec le préflight/deltas documentés. Les checks de
   comparaison détaillée des anciennes données et de l'autorité ont déjà été
   exécutés **dans la transaction avant COMMIT** ; ils ne sont pas inventés après.
5. Conserver localement nom/hash de fichier, résultat SQL Editor, heure, succès
   du postcheck et préfixe engagé. Les hashes locaux sont la provenance du fichier
   copié, pas une attestation cryptographique du texte réellement exécuté par
   Dashboard. Les champs name/statements de l'historique ne sont pas remplis avec
   un faux historique de commandes.
6. Passer seulement ensuite à la ligne suivante.

| Version / module | Fichier complet | Vérification indépendante |
|---|---|---|
|0013 — contrats |[0013](../supabase/migration-candidates/sql-editor-development-v1/20261120001300_rental_contracts_sql_editor_dev_v1.sql)|[verify0013](../supabase/migration-candidates/sql-editor-development-v1/verify-0013-readonly.sql)|
|0014 — véhicules |[0014](../supabase/migration-candidates/sql-editor-development-v1/20261122001400_vehicle_module_sql_editor_dev_v1.sql)|[verify0014](../supabase/migration-candidates/sql-editor-development-v1/verify-0014-readonly.sql)|
|0015 — conducteurs/documents de location |[0015](../supabase/migration-candidates/sql-editor-development-v1/20261122001500_rental_mvp_sql_editor_dev_v1.sql)|[verify0015](../supabase/migration-candidates/sql-editor-development-v1/verify-0015-readonly.sql)|
|0016 — documents/Storage |[0016](../supabase/migration-candidates/sql-editor-development-v1/20261124001600_contract_documents_sql_editor_dev_v1.sql)|[verify0016](../supabase/migration-candidates/sql-editor-development-v1/verify-0016-readonly.sql)|
|0017 — moteur de signature |[0017](../supabase/migration-candidates/sql-editor-development-v1/20261124001700_signing_engine_sql_editor_dev_v1.sql)|[verify0017](../supabase/migration-candidates/sql-editor-development-v1/verify-0017-readonly.sql)|
|0018 — outbox de livraison |[0018](../supabase/migration-candidates/sql-editor-development-v1/20261124001800_delivery_orchestration_sql_editor_dev_v1.sql)|[verify0018](../supabase/migration-candidates/sql-editor-development-v1/verify-0018-readonly.sql)|
|0019 — Google Sheets |[0019](../supabase/migration-candidates/sql-editor-development-v1/20261124001900_google_sheets_sql_editor_dev_v1.sql)|[verify0019](../supabase/migration-candidates/sql-editor-development-v1/verify-0019-readonly.sql)|
|0020 — fondations billing |[0020](../supabase/migration-candidates/sql-editor-development-v1/20261124002000_billing_sql_editor_dev_v1.sql)|[verify0020](../supabase/migration-candidates/sql-editor-development-v1/verify-0020-readonly.sql)|
|0021 — workflows agence/location |[0021](../supabase/migration-candidates/sql-editor-development-v1/20261125002100_agency_rental_workflows_sql_editor_dev_v1.sql)|[verify0021](../supabase/migration-candidates/sql-editor-development-v1/verify-0021-readonly.sql)|
|0022 — aperçus/clauses |[0022](../supabase/migration-candidates/sql-editor-development-v1/20261125002200_contract_previews_clauses_sql_editor_dev_v1.sql)|[verify0022](../supabase/migration-candidates/sql-editor-development-v1/verify-0022-readonly.sql)|
|0023 — rappels/reprise signature |[0023](../supabase/migration-candidates/sql-editor-development-v1/20261125002300_signing_reminders_recovery_sql_editor_dev_v1.sql)|[verify0023](../supabase/migration-candidates/sql-editor-development-v1/verify-0023-readonly.sql)|
|0024 — archivage/Sheets/billing |[0024](../supabase/migration-candidates/sql-editor-development-v1/20261126002400_archive_sheets_billing_sql_editor_dev_v1.sql)|[verify0024](../supabase/migration-candidates/sql-editor-development-v1/verify-0024-readonly.sql)|
|0025 — exploitation/maintenance |[0025](../supabase/migration-candidates/sql-editor-development-v1/20261126002500_operational_readiness_sql_editor_dev_v1.sql)|[verify0025](../supabase/migration-candidates/sql-editor-development-v1/verify-0025-readonly.sql)|
|0026 — navigation/capacités |[0026](../supabase/migration-candidates/sql-editor-development-v1/20261126002600_navigation_capabilities_sql_editor_dev_v1.sql)|[verify0026](../supabase/migration-candidates/sql-editor-development-v1/verify-0026-readonly.sql)|
|0027 — inscription/onboarding |[0027](../supabase/migration-candidates/sql-editor-development-v1/20261127002700_registration_onboarding_sql_editor_dev_v1.sql)|[verify0027](../supabase/migration-candidates/sql-editor-development-v1/verify-0027-readonly.sql)|
|0028 — représentation signature interne |[0028](../supabase/migration-candidates/sql-editor-development-v1/20261127002800_internal_signature_representation_sql_editor_dev_v1.sql)|[verify0028](../supabase/migration-candidates/sql-editor-development-v1/verify-0028-readonly.sql)|

L'ordre est strictement cumulatif : chaque fichier refuse un historique absent,
supplémentaire, troué ou déjà avancé. Il ne s'agit pas de scripts idempotents à
relancer pour voir. Le résultat d'un SELECT interne (`d2_authorize` vide, par
exemple) n'est pas une preuve de COMMIT ; le postcheck indépendant est requis.

## 5. Revue ciblée des effets et échecs

- Aucun DROP DATABASE, reset, TRUNCATE, DROP TABLE, DROP COLUMN ou suppression
  d'utilisateur Auth dans les migrations préparées. Les suppressions de fonctions
  temporaires concernent seulement `pg_temp.d2_authorize`.
-0021 enlève une contrainte/NOT NULL de livraison puis ajoute le contrat prévu,
  et permet l'ajout PNG au bucket privé `contract-documents`. Le delta MIME est
  explicitement pris en compte par les assertions de conservation.
-0022 remplace seulement les deux politiques Storage nommées
  `contract_object_read` et `contract_object_insert` dans la même transaction.
  Les contrôles de droits provider sont conservés ; aucun rôle propriétaire
  Supabase n'est accordé comme workaround.
- Les autres DML migratoires sont ajouts de permissions, initialisations/backfills
  métier et mise à jour de nouvelles fondations, répertoriés dans offline-review.
  Les droits applicatifs étroits/NOLOGIN et les contrôles RLS/definers restent ceux
  des candidats. Toutes les fonctions métier existantes sont conservées comme
  sources ; leurs opérations normales futures ne sont pas exécutées par ces tests.
- Verrou d'historique et verrou consultatif commun ; délais locaux inchangés2s
  pour locks,30s pour statements et10s d'inactivité transactionnelle. Pas d'index
  concurrent ou opération non transactionnelle détectée dans les16 fichiers.
- Supabase documente une limite Dashboard d'environ60s. Elle n'est pas levée par
  ces fichiers ; aucune modification de timeout global/rôle ne doit être faite.
  Les durées réelles Nano sont inconnues tant que le propriétaire n'exécute pas.
  [Limite SQL Editor](https://supabase.com/kb/troubleshooting/avoiding-timeouts-in-long-running-queries-6nmbdN).

**À la moindre erreur, timeout, résultat inattendu ou absence d'accusé de commit :
arrêter.** Conserver SQLSTATE/message et fichier/hash. Ne pas réexécuter, inscrire
une version manuellement ou lancer la suivante. Une transaction échouée doit
être annulée ; un ROLLBACK envoyé dans un autre Run/backend ne prouve pas qu'il
annule l'ancienne session. Les délais et fermetures de connexion bornent le cas
normal, sans justifier un faux résultat de rollback.

Faire examiner le préfixe réellement engagé avec les vérifications readonly
préparées et l'état des objets ; une ligne d'historique seule ne prouve pas tous
les effets. Si la version n'est pas engagée, il faut établir le rollback et la
cause avant toute continuation. Si elle est engagée mais défectueuse, correction
forward-only explicitement revue : jamais replay, reset, suppression de données
ou migration0029 silencieuse. Le report de qualification de reprise est un risque
accepté, pas une promesse de restauration disponible.

## 6. Résultats locaux et suite MVP

9 nouveaux tests ciblés et7 tests des candidats sources passent. Les16 dérivés,
les18 préflights/vérifications readonly et leurs contrats transactionnels sont
parsés. PL/pgSQL :15/16 parsés, un diagnostic autonome `r.starts_at` inchangé dans
0013 comme dans la source, dépendant du catalogue ; l'acceptation native synthétique
antérieure est réutilisée, sans nouveau serveur ni revendication de succès managé.
Réversion des80 modifications documentées :16 SHA sources identiques.

Aucune base n'a été contactée, aucune SQL exécutée, aucun secret/env réel chargé,
aucune dépendance installée, aucun backup/capture répété ni fichier B2 modifié.
Contrôles Git de whitespace et intégrité du paquet effectués séparément.

Après16 commits et16 postchecks confirmés, passer aux tests **réels** sur ce projet :
inscription/confirmation email/connexion, agence/onboarding/invitation et membership,
deux agences et refus inter-tenant, véhicules/clients/location, génération/document
Storage privé, signature agence puis client (typed/drawn), consentement/preuves/
finalisation/idempotence, outboxes et workers/Sheets selon leurs accès réellement
disponibles. Utiliser des identités de test distinctes et préserver les comptes
existants. Aucun succès simulé, OAuth/provider indisponible ou feature gate ne doit
être activé implicitement. Les scopes de mutation/accès aux fournisseurs nécessaires
aux tests fonctionnels doivent être établis au moment de ces tests.

La réception FR/AR/RTL et dashboard authentifié reste à démontrer là où elle est
encore ouverte. Paiement, tarification et documents légaux finaux restent différés
avant lancement commercial. Avant production : qualification backup/restore et
reprise managée, permissions et tests métier réels, contrôles opérationnels et
validation explicite du lancement. Cette décision ne déclare rien de cela acquis.
