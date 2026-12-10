# E4 — avenants, consentement et dépendances documentaires

## Qualification finale — 10 décembre 2026 UTC

**E4 DOCUMENTARY AMENDMENTS LOCAL QUALIFIED**, dans les limites de l'[implémentation et des preuves locales](stage-e-e4-documentary-amendments-implementation.md). Candidat 0038 gardé et qualifié sur PostgreSQL natif représentatif, historique A3/B1 inclus ; pré/postchecks indépendants 11/11, application indépendante 11/11, neuf scénarios natifs avec deux opérateurs, parcours intégré T1/T2 et navigateur FR/AR 4/4 PASS. Les sources sont [scellées séparément](stage-e-e4-amendments-qualified-sources.json). Aucun PASS Supabase/HTTPS, Storage fournisseur, DOCX réel ou juridique n'est revendiqué ; E4/E5/E6 et les 14 groupes restent ouverts selon leurs critères. Aucun nouveau droit de substitution du principal/contractant ; les droits existants restent bornés. Aucun effet distant, commit/push ou démarrage E4.6. Les indications de construction non installable ci-dessous sont historiques et dépassées par la qualification finale.

## Historique — 10 décembre 2026 UTC — implémentation locale autorisée

Le propriétaire a accepté l'audit et autorisé les compléments locaux, avec application uniquement après deux consentements, PDF final et action atomique d'un opérateur actuellement autorisé. Réservation initiale de 24 h ; après consentement complet, aucune expiration ou libération automatique. Un retour physique reste possible et doit conserver les preuves tout en imposant une résolution explicite de l'avenant non appliqué. Renouvellement administratif sans réécriture historique ; couverture démontrée des périodes, sans continuité inventée. Aucun nouveau droit de substitution du principal ou du contractant. Les propositions historiques ci-dessous ne remplacent pas ces décisions, notamment celle qui envisageait l'expiration d'un avenant déjà signé.

Le candidat 0038 est **en construction et volontairement non installable** (`0038_NOT_QUALIFIED_NO_INSTALL`). Les premières tranches réutilisent A2, le moteur de rendu/clauses, le Storage, les signatures et les reçus existants. Les tests utilisent PostgreSQL embarqué, le vrai rendu PDF et les vraies fonctions de consentement ; Auth et Storage restent synthétiques. Le pont privé de noyau réservé aux fixtures n'appartient pas au candidat et ne prouve pas l'autorité/journal intégrés. Le harnais PostgreSQL natif est en cours de qualification. Aucun verdict global LOCAL QUALIFIED n'est acquis.

Restent notamment à terminer et qualifier : installation forward et pré/postchecks, raccordement T1/T2 complet et récupération, courses expiration/consentement/finalisation/application/retour, traitement des avenants successifs et des révisions contrôlées, intégration complète de l'interface et requalification navigateur FR/AR, régressions et revue de sécurité. Aucune activation Dev ni E4.6, aucun commit/push. 0033–0037, manifestes, preuves et pointeurs Next restent à préserver strictement.

## Audit historique et propositions initiales — 9 décembre 2026 UTC

Audit et conception locale du 9 décembre 2026 UTC. **PROPOSÉ — arbitrages du propriétaire attendus ; aucune autorisation d'implémentation ou d'E4.6.**

Référence acceptée : `6a8a436730bc8d2ce23c783df41ff25afe687f39`, checkpoint E4 poussé et vérifié. Ce rapport ne requalifie pas les suites historiques et ne prétend à aucune acceptation Supabase/HTTPS réelle. Les principes proposés dans la demande sont étudiés, pas déclarés approuvés.

## 1. Inventaire vérifiable et réemploi

| Domaine | Existant et sources | Limite réelle |
|---|---|---|
| Location/prolongation | [rental_change, rental_available, rental_price](../supabase/migration-drafts/20261120001300_rental_contracts.sql), [interface réelle](../apps/web/src/rentals/workspace.tsx), [commandes 0035](../supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql) : autorisations actuelles, verrou de location/véhicule, CAS version, reçus et idempotence | Prolonger modifie immédiatement la fin, la durée, le total et la version ; aucune attente de nouveau consentement |
| Conducteurs | [0033](../supabase/migration-candidates/sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql) : deux conducteurs actifs, permis complet et courant couvrant toute la période à confirmation/départ/prolongation, sérialisation des changements de permis | Un seul champ de date de délivrance ; pas de modèle historique de renouvellement ni de substitution contractuelle contrôlée |
| Inspections | [0034](../supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql) : départ/retour atomiques, versions véhicule/location, kilométrage minimal, historique immuable et retour avec impayé | L'annexe documentaire versionnée des inspections reste à qualifier ; les changements de version peuvent annuler une signature en attente |
| Comptabilité/parties | [0015](../supabase/migration-drafts/20261122001500_rental_mvp.sql), [A1/A2 0021](../supabase/migration-drafts/20261125002100_agency_rental_workflows.sql) : snapshots, parties conservées, comptabilité append-only et révision comptable séparée | Client principal immuable dans la commande d'édition, même en brouillon ; conducteur secondaire modifiable seulement en brouillon. Client contractant et conducteur principal sont liés dans le modèle |
| Configuration A2 | [0022](../supabase/migration-drafts/20261125002200_contract_previews_clauses.sql), [0036](../supabase/migration-candidates/sql-editor-0036-rental-workflow/20261209003600_rental_workflow.sql) : clauses versionnées, champs personnalisés, aperçu lié à la projection et aux entrées, expiration, verrouillage à confirmation | Une liaison confirmed_inputs par location, pas une configuration indépendante pour chaque révision/avenant. Le mode sans modèle est supporté ; un modèle sélectionné archivé bloque une nouvelle confirmation |
| Documents | [service](../apps/web/src/documents/service.ts), [modèle](../apps/web/src/documents/model.ts), [stockage](../apps/web/src/documents/storage.ts) : PDF/DOCX, versions de modèle, branding capturé, jobs et artefacts immuables, empreintes, upload privé sans écrasement et vérification après réponse perdue | Aucun sujet avenant, lien racine/prédécesseur, référence propre ou projection des conditions avant/après. Convertisseur DOCX réel/configuré nécessaire à son scénario |
| Signature | [0017](../supabase/migration-drafts/20261124001700_signing_engine.sql), [0023](../supabase/migration-drafts/20261125002300_signing_reminders_recovery.sql), [0028](../supabase/migration-drafts/20261127002800_internal_signature_representation.sql), [service](../apps/web/src/signing/service.ts), [PDF](../apps/web/src/signing/pdf.ts) | Réutilisable : agence puis client, nom saisi et dessin borné, consentement FR/AR lié aux octets revus, liens/code séparé, révocation, reçus, reprise de finalisation et PDF final. Session liée à une location/version/artefact ; pas à un avenant |
| Preuves | [profil de signature simple](decisions/002-local-simple-signature-workflow.md), [représentation](../apps/web/src/signing/representation.ts) : captures, empreintes et chaîne d'événements, original/intermédiaire/final distincts | Ni certificat PDF qualifié, ni horodatage de confiance, ni preuve absolue d'identité. Une apparence dessinée ne change pas le niveau d'assurance |
| Journal privé | [0037](../supabase/migration-candidates/sql-editor-0037-private-command-journal/20261209003700_private_command_journal.sql), [service](../apps/web/src/rentals/journal-service.ts), [transport](../apps/web/src/rentals/journal-transport.ts) | T1 chiffré durable sans effet métier ; déchiffrement applicatif et attestation ; T2 effet/reçu/résultat atomiques, permissions actuelles et conflits interopérateurs. Aucun type de commande avenant ; le signataire invité ne devient pas un opérateur d'agence |

Les migrations candidates adaptées et leurs gardes sont l'autorité de la future installation Dev ; les anciens drafts ci-dessus permettent de suivre les fonctions conservées. Les rapports [éligibilité](stage-e-e4-driver-eligibility.md), [inspections](stage-e-e4-operational-inspections.md), [finances](stage-e-e4-financial-commands.md), [parcours composé](stage-e-e4-composed-workflow.md), [intégration](stage-e-e4-integrated-qualification.md) et [journal](stage-e-e4-private-command-journal-implementation.md) restent les preuves historiques, sans addition de comptes qui se chevauchent.

## 2. État documentaire : matrice actuelle et cible proposée

| État | Comportement actuel / limite | Cible à arbitrer |
|---|---|---|
| Brouillon | Modifications autorisées par les commandes existantes ; changement de projection rend l'aperçu non réutilisable. Changer le client principal n'est pas actuellement une édition supportée | Conserver ces gardes ; nouvelle prévisualisation si entrée contractuelle changée. Ne pas annoncer une substitution déjà disponible |
| Confirmé, aucune signature | Snapshots historiques conservés mais pas de révision contrôlée générale des conditions ; prolongation immédiate possible | Nouvelle révision contractuelle explicitement liée à la précédente, aperçu/génération propres et nouvelle procédure de signature |
| Partiellement signé | Signature liée à son contenu. signing_supersede annule les sessions non terminales lors d'un nouvel artefact ou d'une nouvelle version de location | Préserver toutes les anciennes preuves, révoquer les invitations et recommencer agence puis client sur le nouveau contenu ; aucune signature transférée |
| Deux signatures, finalisation en cours | Consentements présents ne signifient pas PDF final disponible ; reprise existante de finalisation | État explicite ; ne pas appliquer silencieusement une règle réservée à un document finalisé |
| Deux signatures, PDF final | Session achevée et artefacts conservés ; pas de chaîne d'avenants | Original intouchable ; avenant distinct et signé, lié au contrat racine et au dernier avenant effectif |

**Écart transversal confirmé :** `signing_supersede` (0017, lignes 322–332) annule toute session non terminale après changement de version de location, y compris départ/retour/prolongation et certaines phases de finalisation. Il ne réécrit pas les sessions achevées. A1 utilise une révision comptable séparée : un paiement ne provoque pas cette invalidation. Une future séparation révision contractuelle/version opérationnelle doit être explicite et testée ; aucune suppression de cette protection n'est faite ici.

## 3. Prolongation : effet actuel et séquence proposée

Actuellement `extend` accepte une location confirmée/en cours, une nouvelle fin strictement postérieure et conserve début, tarif journalier et caution. Sous verrous/CAS, la disponibilité est vérifiée puis la période complète est recalculée en tranches de 24 h commencées (MAD en centimes). Les deux permis doivent couvrir la nouvelle fin. Les gardes total ≥ paiements et caution ≥ montant détenu restent applicables. La commande modifie immédiatement fin/durée/total/version, crée l'événement d'audit et les conséquences de snapshot existantes ; elle ne crée pas de paiement. Le solde résulte du nouveau total et du même ledger. Reçu 0035 et journal 0037 couvrent l'effet actuel, pas un avenant futur.

Ce comportement qualifié n'est pas équivalent à une prolongation contractuellement consentie par les deux parties. **Ne pas le remplacer avant décision.**

Séquence recommandée, encore proposée :

1. Demande portant sur une base contractuelle précise et une nouvelle fin.
2. Contrôle agence/droits, versions, statut, disponibilité et deux permis ; calcul exact des nouvelles conditions.
3. Proposition persistée avec réservation provisoire bornée du seul intervalle supplémentaire `[ancienne fin, nouvelle fin)` ; les dates opérationnelles restent anciennes.
4. Aperçu frais puis document d'avenant immuable ; agency-first puis client, consentement lié à chaque contenu revu.
5. Finalisation PDF vérifiée ; état « signé, en attente d'application ».
6. Action explicite d'un opérateur actuellement autorisé : contrôle final de base contractuelle, disponibilité, réservation non expirée, permis et versions ; application atomique dates/total, reçu et résultat journal. Historique des signatures conservé.

La dernière action authentifiée réutilise l'autorité de 0037 sans inventer un acteur d'agence pour le client invité. Elle implique un délai possible entre signature et application : le document et l'interface doivent rendre cette condition explicite. Une application automatique au dernier consentement est une autre option, qui nécessite une orchestration et une autorité SQL/guest différentes à concevoir ; elle n'est pas réputée acquise.

Disponibilité en attente : aucune réservation crée un risque de signature devenue inexécutable ; une réservation indicative ne garantit pas le créneau ; une réservation dure bornée le protège mais immobilise temporairement le véhicule. Recommandation : réservation dure, une seule proposition active par location, durée configurable à arbitrer (24 h proposée, pas décidée), échéance visible, renouvellement explicite avec nouveaux contrôles. Les locations confirmées et réservations concurrentes doivent être exclues sous le même verrou véhicule. Pas de worker nécessaire pour reconnaître une expiration : lecture et écriture contrôlent l'échéance.

Refus/annulation/expiration libèrent seulement la réservation provisoire ; aucun changement des dates initiales ou du ledger. Une réservation expirée interdit l'application même après signatures : conserver la preuve et traiter explicitement la proposition devenue inapplicable, sans antidater ni modifier des octets signés. Un retour physique doit rester possible pendant l'attente ; il peut rendre la proposition obsolète. Conflit de base/version : refus atomique et nouvelle revue, jamais application aveugle. Réponse perdue : réconciliation du même identifiant/clé/corps ; absence de reçu ≠ absence d'effet. Aucun nouvel encaissement automatique. Une tarification différente ou rétroactive demanderait une règle de segmentation distincte ; la cible minimale conserve le tarif actuel et recalcule la période complète sans arrondir séparément le supplément.

## 4. Renouvellement des permis

| Moment | Existant | Traitement recommandé, soumis à décision |
|---|---|---|
| Avant confirmation | Fiche courante relue, projection d'aperçu susceptible de changer | Actualiser la fiche puis l'aperçu ; confirmer avec les données valides |
| Après confirmation, avant signature | Parties du snapshot conservées ; la fiche client n'est pas le contrat | Si changement purement administratif, preuve datée liée et revue explicite ; si information contractuelle substantielle change, révision contrôlée |
| Après signature | L'original et ses parties ne sont pas réécrits par la fiche | Conserver l'original ; ne pas imposer d'avenant systématique à tout renouvellement administratif. Décider les données nécessitant consentement/document complémentaire |
| Avant départ | 0033 relit les permis actuels et leur couverture de toute la période | Mise à jour ne vaut ni admission automatique ni modification du contrat ; départ refusé si garde encore invalide |
| Pendant location | Aucun contrôle continu ou suspension automatique n'est démontré | Alerte/revue et traitement opérationnel explicites à définir ; ne pas prétendre que l'extension de validité modifie l'historique |
| Pour prolongation | Les deux permis doivent couvrir la nouvelle fin | Renouvellement admissible seulement selon les règles de dates ; avenant pour la nouvelle fin, pas nécessairement pour le seul changement administratif |

**Point bloquant à arbitrer :** 0033 exige aussi `starts_at` ≥ date de délivrance du permis. Une carte renouvelée avec une nouvelle délivrance postérieure au début historique peut donc rester refusée au départ/prolongement. Le test existant de renouvellement préserve une ancienne délivrance ; il ne prouve pas ce nouveau cas. Il faut définir si le champ représente le droit initial à conduire ou la délivrance de la carte actuelle. Recommandation : séparer ces notions avec preuves/historique, sans inventer une ancienne date ni contourner 0033 ; toute évolution nécessite un lot forward distinct. Expiration absente reste non valide ; couverture jusqu'à la fin du jour local d'expiration, exclusive au minuit suivant, conservée.

Les règles de matérialité, responsabilité et valeur d'une annexe de renouvellement doivent recevoir une validation métier et, avant affirmation juridique, une validation juridique adaptée ; cet audit ne fournit pas cette validation.

## 5. Changement de conducteur

Le client principal porte aussi l'identité du contractant dans le modèle actuel. Le modifier n'est pas une substitution de conducteur anodine. Le conducteur secondaire ne devient pas automatiquement signataire. Aucun remplacement silencieux après confirmation n'est supporté.

Avant signature : recommandation de révision contrôlée avec nouvelle projection des parties et contrôles d'éligibilité. Après signature : avenant identifiant rôle, ancien/nouveau conducteur et date d'effet ; conserver le locataire contractant si son identité ne change pas. Remplacer le contractant est un transfert de partie distinct, à arbitrer ; annulation/recréation peut être nécessaire avant départ si aucune opération/écriture ne la rend trompeuse. Pendant location, annuler/recréer ne doit jamais effacer inspections, paiements ou responsabilité historique. Comparer explicitement transfert contractuel et conducteur autorisé avant de choisir le mécanisme. Le consentement éventuel du nouveau conducteur et son statut de signataire nécessitent décision ; l'actuel moteur client ne signe qu'au nom du principal capturé.

## 6. Gestion opérationnelle et pièces complémentaires

Paiement, caution, restitution et contre-écriture restent des écritures append-only avec droits, bornes et reçus propres ; aucune nouvelle signature contractuelle systématique proposée. Reçu/quittance ou reconnaissance distincte peut être nécessaire selon la politique retenue. Inspection de départ/retour, kilométrage et dommages restent des constats versionnés, pas une réécriture du contrat. Une annexe liée, datée et éventuellement reconnue doit être qualifiée séparément. Retour avec impayé conserve solde/caution/historique et ne vaut pas règlement financier. La clôture financière ne doit pas être confondue avec retour ou signature. L'archivage ne doit pas supprimer le contrat, les annexes, avenants, preuves, reçus ou chaînes de versions.

## 7. Modèle minimal et journal — conception seulement

Réemployer rendu, import, configuration, Storage, signing, invitations, preuves et reprise existants. Ajouter un sujet documentaire contrôlé (contrat/révision/avenant), référence propre, lien racine et prédécesseur effectif, révision contractuelle, base/empreinte, parties, différences avant/après, dates d'effet et calcul tarifaire. Chaque version scelle ses entrées/modèle/clauses/branding/aperçu puis artefacts et signatures. Les champs personnalisés saisis ne remplacent pas une projection autoritative des conditions. Ne pas détourner la liaison A2 unique existante ni modifier les anciens artefacts pour inventer une chaîne.

Cycle proposé : brouillon → proposition contrôlée/réservation → aperçu/document → attente agence → attente client → finalisation → signé en attente d'application → effectif. Branches explicites refusé, annulé, expiré, obsolète et finalisation à réconcilier. Un amendement effectif n'est pas réécrit ; son successeur le référence. Les versions non signées peuvent être remplacées avec historique ; aucun consentement n'est transféré.

Une future migration forward (numéro à réserver, éventuellement 0038) serait nécessaire pour sujets/versions/liens, réservation provisoire, états et application atomique, RLS/ACL, reçus et nouveaux types/portées de commandes. **Aucun fichier de migration créé ; 0033–0037 inchangées.** La séparation révision contractuelle/version opérationnelle doit adapter précisément les fences de signature, sans supprimer la détection de contenu changé ni invalider les anciens reçus.

Chaque action authentifiée future suit T1/T2, clé originale, corps chiffré durable, attestation liée au sujet/base et droits actuels. L'effet, le reçu et l'issue du journal restent atomiques ; concurrence de deux propositions, application/retour/réservation et révocation doivent être qualifiées. Une proposition attendant des signatures est un état métier, **pas une commande T1 laissée non résolue pendant plusieurs jours**, qui pourrait bloquer les autres opérations. Les commandes de signature invitées gardent leur autorité dédiée et leurs reçus ; ne pas les faire passer pour un opérateur 0037. Si un nouveau contexte cryptographique est nécessaire, le versionner sans rendre illisibles les enveloppes historiques. Conservation : commandes non résolues sans expiration ; purge terminale selon le protocole accepté, preuves documentaires conservées indépendamment.

## 8. Décisions indispensables avant implémentation

| Décision | Options et implications | Recommandation proposée |
|---|---|---|
| Prise d'effet de prolongation | Immédiate puis consentement : comportement actuel mais risque de désaccord ; dernier consentement : orchestration invitée supplémentaire ; PDF final puis application opérateur : délai explicite | PDF final + double consentement + application atomique par opérateur autorisé, avec condition visible |
| Disponibilité pendant attente | Aucune/indicative : signature sans garantie ; dure : immobilisation bornée | Réservation dure du supplément, une proposition active, durée 24 h proposée à confirmer et renouvellement explicite |
| Conditions modifiables | Date seule/rate maintenu ; ou prix/remise/caution/parties modifiables avec calculs supplémentaires | Première tranche : prolongation à tarif/caution inchangés, sans supprimer les autres besoins du MVP ; qualifier ensuite les autres modifications retenues |
| Révisions et signatures partielles | Conservation d'une signature sur autre contenu interdite ; choix du remplacement avant signature et de son invalidation | Révision contrôlée avant double signature ; annulation des anciennes invitations et reprise agence/client ; avenant distinct après finalisation |
| Permis renouvelé | Délivrance du droit initial ou carte actuelle ; incidence sur début historique | Séparer les notions/historique, définir les justificatifs ; aucune relaxation silencieuse de 0033 |
| Mise à jour administrative | Tout changement impose consentement, ou classification de matérialité | Pas d'avenant automatique ; matrice des champs administratifs/substantiels et preuve datée, validation juridique ultérieure |
| Conducteurs et contractant | Remplacement du conducteur autorisé, transfert du locataire, annulation/recréation | Locataire stable ; révision/avenant pour conducteur ; transfert de partie distinct. Décider le consentement du secondaire/nouveau conducteur |
| Retour, expiration et signatures achevées sans effet | Bloquer le retour ou rendre la proposition obsolète ; prolonger automatiquement la réservation ou recontrôler | Retour toujours possible ; aucune prolongation automatique de réservation, preuve conservée et état inapplicable explicite |
| Pièces opérationnelles | Simple constat/reçu, annexe reconnue, nouvelle signature contractuelle | Conserver ledger et inspections ; annexe/reconnaissance ciblée à définir, pas de signature à chaque paiement |

Ces recommandations forment un ensemble cohérent mais ne sont pas des décisions acceptées. Aucun choix de délai, de transfert de responsabilité ou de valeur juridique n'est implémenté par ce document.

## 9. Dépendances E4/E5/E6 et ressources réelles

Avant les scénarios E4.6 concernés : arbitrages ci-dessus, implémentation/qualification locale du chemin réellement exercé, plan de fixtures et budgets de mutations distinctement autorisés ; cible/historique/backup-restauration Dev vérifiés ; activation coordonnée 0033→0037 et éventuelle migration forward, clés/ACL/pgcrypto, artefact/flags/cutover/HTTPS séparément approuvés. Rien de cela n'est autorisé par cet audit.

Pour une tranche verticale documentaire réelle : compte agence et signataire habilités, client synthétique contrôlé et conducteurs valides, véhicule/créneaux réservés distincts des fixtures E3, modèle PDF réel avec champs/zones nécessaires et police FR/AR, bucket privé et accès JWT/RLS/guest correctement bornés, renderer attesté, canal manuel sécurisé pour lien/code séparés, navigateur FR/AR et postchecks privés indépendants. La clé Storage invitée éventuelle exige une autorité serveur explicitement approuvée ; aucune URL publique de secours. Les ressources privées ne figurent pas dans Git. Aucun fournisseur externe, worker ou envoi automatique n'est nécessaire pour tester le profil interne par canal manuel contrôlé.

E5 doit qualifier intégralement import **PDF et DOCX**, convertisseur DOCX approuvé, mapping/champs personnalisés, clauses, branding, aperçu frais, génération, versions immuables et erreurs ; E5-S doit qualifier réellement Storage privé, isolation, empreintes, accès/révocation et absence de fuite. Une tranche PDF ne clôt pas DOCX ni E5.

E6 doit qualifier cérémonie réelle agence puis client, saisie/dessin, consentement exact, liens/codes/expiration/remplacement/révocation, concurrence/idempotence, refus interagences, finalisation et reprise avec octets réellement stockés. E6-E doit qualifier dossier/hashes/historique et expliciter ses limites de signature simple. Les compteurs de sessions synthétiques du test composé ne sont pas une cérémonie E6. Le parcours avenant doit exercer les mêmes garanties sur son propre sujet, racine et chaîne.

Les contrôles E4 sans dépendance documentaire pourraient être autorisés comme tranche partielle explicite ; cela ne clôturerait ni E4 complet ni les critères documentaires. Ne pas lancer E4.6 tant que ses prérequis/scénarios précis n'ont pas été approuvés. Les intégrations notifications/Sheets et leurs budgets restent dans leurs groupes respectifs, sans démarrage implicite de worker.

## 10. Plan minimal après arbitrage, non commencé

1. Décisions métier et invariants : prise d'effet, réservation/expiration, dates de permis, rôles et matérialité ; exemples FR/AR et critères indépendants.
2. Modèle forward minimal et transactions : sujets/liens/révisions, réservations, application et journal ; tests PostgreSQL de permissions/RLS, doublons, deux connexions et effets atomiques. Préserver l'historique et qualifier installation/reprise.
3. Adaptateurs du moteur A2/documents/signature : projection et configuration par sujet, aperçu/génération/consentement/finalisation existants, fences ciblées et chaîne immuable. Pas de second moteur de signature ni de second stockage.
4. Interface réelle FR/AR/RTL : anciennes/nouvelles conditions, état provisoire vs effectif, prix/expiration, consentement, refus explicites, récupération sans rejeu automatique ; qualification navigateur/accessibilité et tests de pertes de réponse.
5. Qualification intégrée puis autorisations Dev distinctes : fixtures bornées, une séquence réelle et SQL read-only privé vérifiant unicité, dates/total/ledger, versions, identités, empreintes et effets des refus. Inclure expiration/refus, deux demandes concurrentes, retour pendant attente, permis renouvelé à nouvelle délivrance et signature partielle.

## 11. Intégrité, périmètre et verdict

Audit de sources et rédaction seulement : aucun nouveau test exécuté, aucune requalification par mock revendiquée. Les preuves historiques E4.1–E4.5 et du journal restent inchangées. Aucun code métier, migration, fixture, clé, profil ou pointeur Next modifié par cette mission ; aucun effet distant, build, redémarrage, commit ou push. Les manifestes historiques 84 et final 110 ne sont pas régénérés : ce delta documentaire est postérieur au checkpoint accepté.

Vérifications de cette mission : 28 liens locaux résolus ; SHA-256 des cinq migrations 0033–0037, des deux manifestes et des deux pointeurs Next identiques aux références conservées ; `git diff --check` PASS ; HEAD inchangé au checkpoint ci-dessus et index vide. Delta autorisé : ce nouveau rapport et les quatre documents MVP ; les deux modifications Next préexistantes restent hors de ce delta. Les suites fonctionnelles ne sont pas relancées pour une modification exclusivement documentaire.

E4 reste ouverte. Tous les 14 groupes E0–E11, dont E5-S et E6-E, sont conservés sans suppression ni report implicite. Le premier acte recommandé est l'arbitrage du moment de prise d'effet et de sa réservation provisoire, conjointement aux règles de permis/parties ; aucune correction ne commence avant validation des décisions.

**E4 DOCUMENTARY AMENDMENTS DESIGN READY FOR DECISION**
