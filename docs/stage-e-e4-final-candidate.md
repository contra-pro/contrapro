# E4 — candidat final local et préparation gardée Dev

10 décembre 2026 UTC. Baseline `main`, `6a8a436730bc8d2ce23c783df41ff25afe687f39`, index vide. Aucun commit précédent reconstruit. E4 reste ouverte. Ce rapport complète le [rapport avenants accepté](stage-e-e4-documentary-amendments-implementation.md), le [journal privé](stage-e-e4-private-command-journal-implementation.md) et les preuves historiques E4.1–E4.5.

## Candidat effectivement disponible

Éligibilité des deux conducteurs et couverture intégrale des dates ; historique administratif de renouvellement et continuité démontrée du même conducteur ; disponibilité et occupation physique ; inspections versionnées ; tarification MAD exacte par tranche de 24 h commencée ; paiements/cautions/contre-écritures append-only ; configuration A2, aperçu frais et confirmation ; journal chiffré T1/T2, reçus et reprise explicite ; avenant, réservation initiale de 24 h, consentements agence puis client, PDF final et application explicite atomique ; historique des contrats et octets signés conservés.

Les avenants réutilisent `Documents`, le renderer PDF/DOCX et `SigningEngine` ; le noyau SQL réutilise disponibilités/verrous, commandes et comptabilité existants. Aucun second moteur de signature, de prix ou de journal. La création de brouillons avec permis incomplet/expiré reste possible. Les règles validées et les limites de substitution des conducteurs restent celles du rapport avenants, sans droit supplémentaire implicite.

Les [29 sources scellées](stage-e-e4-amendments-qualified-sources.json) restent byte-identiques. Le nouveau [manifeste final](stage-e-e4-final-inclusion-manifest.json) inventorie tous les fichiers créés/modifiés depuis la baseline, leurs empreintes et quatre commits futurs proposés. Il comprend aussi la présente préparation ; les manifestes historiques 84/110 restent inchangés. Aucun staging autorisé par ces documents.

## Migrations nécessaires, aucune appliquée à Dev par cette mission

| Ordre | Candidat | SHA-256 |
|---|---|---|
| 0033 | driver-eligibility/20261208003300_rental_driver_eligibility.sql | `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925` |
| 0034 | rental-inspections/20261208003400_rental_inspections.sql | `789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B` |
| 0035 | rental-commands/20261209003500_rental_commands.sql | `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525` |
| 0036 | rental-workflow/20261209003600_rental_workflow.sql | `7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9` |
| 0037 | private-command-journal/20261209003700_private_command_journal.sql | `E93971F24FC14E285050C3D09A39669C3C8E81525BDA8298C3BE61B7652D5705` |
| 0038 | documentary-amendments/20261209003800_documentary_amendments.sql | `56DED2DD55CA27B303C13A1794CB42373B7AB64D8E9162455B0A32241BA0F985` |

Préfixe des chemins : `supabase/migration-candidates/sql-editor-00NN-`. Chemin complet nouveau : `supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql`. Aucune 0039 créée.

0038 dépend de 0033→0037 et de la chaîne A3→B1 : trois tables privées RLS forcée, continuité des permis, réservations/états d'avenant, adaptations A2/signature/journal. Sa transaction garde PostgreSQL 17.11, histoire exacte jusqu'à 0037, huit sources prédécesseurs, propriétaires/ACL et absence d'installation partielle ; elle refuse le rejeu. `stage-e-e4-amendments.readonly.sql` contrôle indépendamment avant/après (11 contrôles et empreinte métier) ; `stage-e-e4-amendment-applied.readonly.sql` contrôle une cible liée en privé (11 contrôles). Les anciens pré/postchecks s'utilisent immédiatement à leur phase, pas après toutes les migrations avec leurs anciens effectifs d'histoire.

## Matrice de composition et portée des preuves

| Composition | Preuve locale conservée / ajout ciblé |
|---|---|
| Éligibilité, renouvellement, disponibilité, inspections, prix, finances | Qualifications E4.1–E4.5 ; tests avenants de continuité et refus ; aucun renouvellement administratif ne réécrit un PDF |
| A2, confirmation, ancien modèle archivé, signature | Parcours composés et cérémonies PDF réels locaux ; modèle archivé impose nouveau choix/aperçu ; A3→B1 effectif préservé |
| Installation 0033→0038 et journal public | Installation native gardée, pré/postchecks et refus de réinstallation du lot avenants ; T1 sans effet métier et T2 via gateway public, sans pont privé |
| Réponse perdue et commande non résolue | Reçu/journal/enveloppe originaux, reprise même clé ; aucun envoi automatique après fermeture ; une proposition attendant une signature est un état métier, pas un T1 abandonné |
| Disponibilité concurrente et expiration | Neuf scénarios natifs avenants dont sept courses à deux connexions ; les deux ordres expiration/second consentement ; consentement complet épingle le créneau sans expiration automatique |
| Version, droits révoqués, retour physique | Application/version et double application, révocation d'une commande préparée, deux ordres retour/application ; résolution explicite, preuves et consentements conservés |
| Paiements pendant les signatures | Nouveau `e4-final-composition.test.ts` : paiement après signature agence, caution après consentement client, finalisation puis application/rejeu identique ; ledger et deux preuves signées inchangés |
| Avenants successifs et ancien point d'entrée | Tests noyau : même racine/prédécesseur appliqué ; ancien extend refusé sur contrat signé ; journal public refuse le bypass direct ; aucune autorité par GUC forgé |
| FR/AR, mobile/desktop, RTL, clavier | Quatre vues finales avenants conservées, sources rendues inchangées ; HTTP/Auth/Storage synthétiques explicitement |

Les acquis avenants restent séparés : 1 366 régressions Web ; 54 ciblés avec recouvrement ; 31 SQL ; neuf scénarios natifs ; intégration native publique et postchecks 11/11 ; navigateur 4/4. Ne pas additionner ces suites ni les compter comme de nouvelles exécutions finales. Le nouvel apport est **deux tests SQL PASS** : composition finance/consentement et exécution de l'inventaire plateforme public sur métadonnées Storage synthétiques. Pas de prétention que toutes les anciennes suites ont été rejouées sous 0038.

Les contrôles d'outils couvrent artefacts synthétiques, copie et sources exactes, environnement du compilateur, restauration des pointeurs après échec, refus d'écrasement, absence de clés dans les ressources publiques, transport HTTP réellement local, chemins encodés, Access et locales. Le lancement Next réel est simulé dans ces tests ; aucun build candidat ou Dev effectué. Les tests relais existants font de vraies requêtes locales. TypeScript Web/base, ESLint ciblé et diff contrôlés. Les premiers trois tests PowerShell E3 ont échoué au lancement enfant dans le contexte restreint ; le même fichier passe 3/3 dans le contexte hôte autorisé, sans modification des assertions ni du système. Le nouveau lanceur PowerShell passe l'analyse syntaxique, sans exécuter le démarrage.

## Ressources documentaires minimales

Disponibles localement : fixtures PDF signables avec zones agence/client, mécanisme d'avenant et champs/clauses FR/AR autoritatifs, renderer et aperçus, consentements et finalisation PDF. La [qualification Linux DOCX](stage-e-docx-linux-qualification.md) reste acquise : image `contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749`, isolation et limites inchangées ; aucune conversion ni installation supplémentaire inutile. Les fixtures de cette nouvelle composition utilisent un PDF synthétique et un faux Storage, pas le convertisseur Linux réel.

Avant le parcours réel : désigner/créer sous autorisation un modèle PDF FR et un AR avec zones, police Noto Sans Arabic/OFL approuvée et mappings des parties/véhicule/dates/prix/permis ; vérifier son aperçu réel. Le même moteur prépare les avenants, avec clause obligatoire, sans second modèle obligatoire si la version sélectionnée convient. Vérifier disponibilité/digest de l'image DOCX et du fichier police au futur poste runtime ; les preuves historiques ne prouvent pas leur disponibilité après redémarrage. Qualifier le bucket privé `contract-documents`, ses politiques et l'accès invité borné ; signataire agence habilité et client synthétique contrôlé, lien/code transmis manuellement et séparément. Aucun fournisseur/worker nécessaire à cette tranche manuelle.

Manquants comme preuves réelles, sans les reporter : modèles/version réellement désignés et téléversés, aperçu/rendu avec police en Dev, octets et permissions Storage réels, cérémonie réelle et final PDF récupérable. Ils sont des portes d'entrée E4.6 à autoriser/préparer ; E5/E5-S et E6/E6-E restent entiers, incluant modèles personnalisés PDF/DOCX, annexes d'inspection, preuves et limites juridiques.

## Outils Dev : préparation qualifiée, pas activation qualifiée

Nouveaux outils : `e4-dev-contract.mjs`, `e4-dev-operations.mjs`, `start-e4.ps1` et `e4-final-audit.local.mjs`. `next.config.ts` connaît désormais `e4` → `.next-srs-e4-dev`. `cloudflare-start.mjs` ajoute uniquement `StartE4AfterAccessProof` ; validations historiques et ingress/ports conservés. Les autres anciens sélecteurs E3 ne deviennent pas des modes E4.

Le build futur refuse une sortie existante, scelle tout le build E3 actif, conserve/restaure les deux pointeurs, utilise une sortie distincte et ne transmet explicitement au compilateur que les valeurs publiques et variables machine nécessaires. Next pouvant charger `.env.local` lui-même, le préparateur inspecte en mémoire ses valeurs sans les afficher et les inclut dans le scan des bundles ; aucune variable `NEXT_PUBLIC_` supplémentaire non revue admise, aucun fichier privé modifié. Copie public/static sans écrasement ni lien, manifeste des fichiers/empreintes, références client et routes Locations/signature vérifiées. Le manifeste final des sources et les six migrations sont liés à l'artefact.

Le démarrage requiert une attestation privée fraîche (moins d'une heure), liée au build/artefact/migrations, couvrant autorisation, suspension des écritures, arrêt de l'ancien serveur, historique, postchecks, autorités, clés récupérables, sauvegarde actuelle/restauration isolée et Storage. C'est une **attestation opérateur**, pas une preuve technique que les faits distants ont été vérifiés par ce script. Ports 3000/3001/3010 libres exigés ; aucun processus arrêté automatiquement. Les relais restent loopback et Cloudflare reste inchangé. HTTPS vérifie tous les assets, leurs SHA et chemins encodés, 22 redirections protégées, quatre pages invitées FR/AR/RTL et leur BUILD_ID. Ces nombres sont les routes de contrôle du nouvel outil ; le nombre d'assets est dérivé de l'artefact.

Pas de rollback E3 automatique : après migration, arrêter le candidat en échec et maintenir les écritures suspendues. Reprendre le même candidat compatible après diagnostic ou autoriser un correctif forward. Un retour base/Storage exige une récupération cohérente approuvée et qualifiée ; remettre seulement E3 n'annule ni la base ni les effets. Les gardes 0037 refusent les anciennes mutations de location non journalisées, mais cela ne remplace pas l'arrêt coordonné de l'ancienne application.

## Activation Supabase future : portes d'arrêt

1. Autoriser séparément lectures distantes/cible. Vérifier Dashboard et hôte exacts du Dev ; `current_database()='postgres'` n'établit pas l'identité du projet. Lire la lignée réelle, les variantes 0029–0032 et leurs sources. L'inventaire public `stage-e-e4-final-platform.readonly.sql` renvoie versions, propriétaires/ACL/RLS, sources RPC, pgcrypto et bucket sans aucune clé. Il est un inventaire, pas un verdict d'approbation. Tout écart de source/version/histoire arrête la campagne.
2. Lire agences/comptes/membres/rôles/signataires, catalogue, abonnements et quotas réels. Réutiliser les lectures du dossier E4 et le postcheck d'essai ; l'ancien `stage-e-campaign-entry` décrit l'état avant essai et n'est pas une exigence de retrouver zéro abonnement. L'expiration historique du 19 décembre doit être revérifiée à la date de campagne. Ne pas créer/renouveler un essai ou ajouter des permissions implicitement.
3. Préserver les fixtures E3 par `stage-e-e4-existing-fixtures.readonly.sql`, toutes fiches actives/archivées. A04 doit rester v2/31010, renault/clio. Liaisons et JSON privés par fichier, jamais Git/rapport/presse-papiers JSON.
4. Sauvegarde actuelle cohérente schémas/données/histoire/autorités et objets Storage/empreintes, chiffrement et emplacement privés. Distinguer sauvegarde historique existante, actualisée, restauration isolée testée et simple possibilité non qualifiée. Aucune sauvegarde Dev actuelle/restauration testée revendiquée ici. Sans récupération suffisante, pas de migration. La récupération avant production commerciale demeure obligatoire.
5. Après autorisation de build distincte, construire/vérifier le candidat ; garder le build E3 intact. Avant la première migration, arrêter manuellement le seul serveur reconnu et maintenir le tunnel. Préchecks, application une seule fois et postchecks immédiats 0033→0034→0035→0036→0037→0038. Comparer empreintes métier/autorités de chaque phase ; aucune écriture intercalée. Prévoir sauvegarde/arrêt aussi pour l'étape de provisionnement des clés.
6. Réponse perdue : ne pas rejouer. Lire histoire/objets/sources et fin de transaction ; une absence observée pendant l'exécution n'est pas une annulation. Commit établi + postcheck PASS consomme l'étape. État partiel, erreur, version inattendue ou source différente : arrêt sans down/drop/élargissement de garde.
7. Après clés et postchecks, attestations privées exactes, démarrage compatible et HTTPS ; sessions normales, agence/JWT/RLS/droits en lecture. Assets PASS ne prouvent pas les autorisations métier. E4.6 attend son autorisation de fixtures/commandes.

## Provisionnement privé, aucune vraie clé créée

Autorités distinctes : chiffrement AES-256-GCM conservé hors PostgreSQL ; attestation HMAC séparée, côté serveur et dans `app_private.command_journal_keys` après 0037. A1, renderer et signature gardent leurs clés propres. Deux secrets aléatoires indépendants de 32 octets et IDs versionnés, jamais UUID métier recyclé ni hash public comme clé. Génération/provisionnement réels nécessitent une autorisation séparée. Les tests n'utilisent que des clés synthétiques.

Runtime serveur : `CONTRATPRO_JOURNAL_ENCRYPTION_KEYS` (JSON privé de versions), `CONTRATPRO_JOURNAL_ENCRYPTION_KEY_ID`, `CONTRATPRO_JOURNAL_ATTESTATION_KEY_ID`, `CONTRATPRO_JOURNAL_ATTESTATION_KEY`. Clé A1 : `CONTRATPRO_AGENCY_OPERATIONS_SECRET`. Fichier privé hors Git, accès limité au compte opérateur/service, aucun partage par chat/rapport, droits de répertoire et fichier vérifiés. Provisionnement SQL futur manuel privé : une ligne `key_id`, `secret bytea` de 32 octets, `enabled=true`, transaction unique et vérification par booléens/compteur/liaison HMAC synthétique, jamais SELECT secret. Aucune commande contenant la vraie valeur ne doit apparaître dans l'historique PowerShell ou Git. L'éditeur SQL peut conserver un historique privé sensible : choisir une voie de provisionnement approuvée avant cette étape, pas un collage dans un document partagé.

Ordre : récupérer/tester le coffre privé et les anciens secrets nécessaires ; préparer le serveur sans l'ouvrir aux écritures ; appliquer 0037 ; provisionner l'attestation sous autorité administrateur, vérifier ACL/pgcrypto et liaison ; terminer 0038 ; activer le runtime compatible avec les deux autorités exactes. Absence/clé invalide : indisponibilité, aucun fallback vers RPC ancien ni reconstruction de commande. À la rotation, ajouter une nouvelle version sans écraser l'ancienne, basculer les nouvelles préparations, conserver les clés de déchiffrement de tout payload non résolu et tant que des payloads retenus en dépendent. Vérifier les dépendances avant désactivation/retrait d'une autorité ; aucune purge sur un délai arbitraire. Sauvegarde chiffrée des clés séparée des données, contrôle de récupération sur cible isolée ; perdre la clé n'est pas une preuve de non-exécution. Les commandes terminales gardent la politique 30 jours, les non résolues n'expirent pas automatiquement.

## Plan opérateur E4.6 proposé, aucune exécution autorisée ici

Budget de départ A : quatre conducteurs synthétiques (deux valides, un expiré, un incomplet), deux véhicules, au plus six locations. B : une location et ses témoins uniquement si les ressources synthétiques existantes sont admissibles et désignées ; sinon autoriser séparément ses ressources minimales. Aucun conducteur/véhicule E3 désigné pour mutation. Fenêtres et permis calculés au jour réel/fuseau agence.

Documents : jusqu'à deux modèles/version FR/AR, huit aperçus, trois émissions (racine + deux avenants successifs), trois sessions nouvelles et six captures de signature ; jusqu'à neuf objets issued/intermediate/final, plus objets de modèles/aperçus réellement retenus. Réserver prudemment **24 objets × 10 Mio = 240 Mio** au plafond de fichier ; comparer cette enveloppe ET les consommations actuelles au quota réel de 256 Mio historique. Ce plafond prudent peut ne pas tenir : mesurer les fixtures locales puis borner explicitement le budget réel avant autorisation, sans augmenter le quota ou prétendre la marge acquise. Le nombre de documents/signatures facturés suit les compteurs réels du catalogue, pas seulement le nombre de sessions. Refus/renouvellement d'invitation éventuels hors enveloppe : arrêter et borner avant nouvel effet.

| Séquence | Action / attendu / contrôle indépendant |
|---|---|
| 0 | Projet/build/migrations/HTTPS/quotas/rôles ; préservation E3, références E4 libres tous états, snapshot privé et budget approuvé |
| 1 | Création unique UI des fixtures autorisées et brouillon idempotent ; journal/clé originaux, unicité SQL ; aucun retry après doute |
| 2 | Brouillons expiré/incomplet admis ; confirmation refusée pour chaque conducteur insuffisant, aucun numéro/effet partiel ; renouvellement documenté sans réécriture historique |
| 3 | Disponible/créneau libre positif ; chevauchement, maintenance/archive et occupation physique incompatibles refusés ; adjacent admissible ; postcheck dates/états |
| 4 | Modèle actif, aperçu réel FR/AR et confirmation ; changement pertinent invalide l'aperçu ; archive bloque puis modèle actif/nouvel aperçu ; signatures racine agence→client et PDF final, contrôles d'octets |
| 5 | Départ et inspection complète, versions véhicule/location et kilométrage ; compteurs/historique SQL ; pas de signature implicitement transférée |
| 6 | Prolongation par avenant ; proposition ne change ni dates/total/version ; créneau retenu, refus chevauchement. Paiement puis caution pendant signatures autorisées, consentements et ledger conservés |
| 7 | Agence puis client, PDF final ; action explicite d'application, un effet/reçu/journal, nouvelle version/prix exacts ; postcheck avenant 11/11 et original immuable. Second avenant successif uniquement dans l'enveloppe approuvée |
| 8 | Commande avec réponse perdue bornée, lecture/reprise après fermeture complète : même enveloppe/clé et aucun envoi automatique ; refus/état inconnu distincts ; postcheck indépendant avant tout retry |
| 9 | Retour inspecté avec impayé/caution encore détenue ; clôture opérationnelle distincte du règlement, paiements/contre-écriture motivée dans budget et gardes inchangées |
| 10 | Contrôles positifs propres agences et rôles ; lecture étrangère refusée, sonde mutante unique séparément autorisée, intégrité propriétaire ; révocation d'une commande préparée et contrôle absence d'effet ; ne pas rejouer E3 |
| 11 | FR/AR, RTL, clavier/mobile, messages explicites, concurrence obsolète et rechargement ; postchecks transition/inspection/finance/avenant/journal, historique signé et E3 préservés |

Utiliser les formulaires réels. Préparer les vues obsolètes avant la première modification. Les courses temporelles et pertes de réponse demandent un sous-scénario borné avant leur exécution ; ne pas inventer une mutation ou désactiver une protection pour fabriquer la preuve. Les dates passées en dur des tests locaux ne sont pas des dates de campagne.

## Commandes locales de revue et commandes futures

Revue locale seule :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& 'C:/Users/lenovo/AppData/Roaming/npm/node_modules/lean-ctx-bin/bin/lean-ctx.exe' -c 'node scripts/stage-e-grouped/e4-final-audit.local.mjs --verify'
if ($LASTEXITCODE -ne 0) { throw 'Candidat different : arret.' }
Get-FileHash -Algorithm SHA256 -LiteralPath '.\docs\stage-e-e4-final-inclusion-manifest.json'
```

Après autorisations séparées et complétion des portes ci-dessus seulement : charger par les fichiers privés approuvés le runtime E4 exact et les secrets, jamais des valeurs dans la ligne de commande. Exemple futur de build (chemins privés à désigner, pas exécutable comme autorisation présente) :

```powershell
$e4Runtime = Read-Host 'Chemin du runtime E4 prive approuve'
$e4Secrets = Read-Host 'Chemin des secrets E4 prives approuves'
& 'C:\Program Files\nodejs\node.exe' "--env-file=$e4Runtime" "--env-file=$e4Secrets" '.\scripts\stage-e-grouped\e4-dev-operations.mjs' build
if ($LASTEXITCODE -ne 0) { throw 'Build interrompu : aucun retry automatique.' }
```

Avant démarrage : renseigner en privé `.tmp/e4-activation/attestation.json`, schéma 1, `projectRef`, `buildId`, `artifactSha256`, liste `migrationSha256` dans l'ordre 0033→0038, `checkedAt` UTC ISO et chacun des onze booléens requis par `assertGate`. Ne mettre true qu'après les preuves réelles correspondantes ; ne pas générer un exemple rempli de true. BUILD_ID inconnu jusqu'au build, aucune valeur inventée dans ce rapport.

```powershell
$e4Build = Read-Host 'BUILD_ID exact du candidat verifie'
& '.\scripts\stage-e-grouped\start-e4.ps1' -ExpectedBuildId $e4Build -PrivateRuntimeFile $e4Runtime -PrivateSecretsFile $e4Secrets -ActivationAttestation '.\.tmp\e4-activation\attestation.json' -CheckOnly
if ($LASTEXITCODE -ne 0) { throw 'Prerequis non verifies.' }
# Apres accord de bascule et ports verifies libres, meme commande sans -CheckOnly.
# Conserver ce terminal ouvert. Dans un autre terminal autorise :
& 'C:\Program Files\nodejs\node.exe' "--env-file=$e4Runtime" "--env-file=$e4Secrets" '.\scripts\stage-e-grouped\e4-dev-operations.mjs' https
if ($LASTEXITCODE -ne 0) { throw 'HTTPS non valide : suspendre les ecritures, conserver le diagnostic.' }
```

Ces outils n'exécutent aucun SQL distant. Le fichier d'attestation et les fichiers de liaison restent privés/ignorés. Le SQL public est fourni par fichiers vérifiés SHA ; ne pas coller de JSON privé au presse-papiers. Le nouveau manifeste fournit les SHA exacts des outils et SQL.

## Limites et autorisations restantes

Local : pas de JWT/RLS managés, Storage réel, build Next E4 réel, HTTPS E4 réel ou restauration Dev revendiqués. Les gardes de préparation sont testées sur ressources synthétiques ; l'artefact compilé et ses routes effectives seront qualifiés lors du build explicitement autorisé. La validation juridique et la stratégie de neutralisation d'un avenant pleinement consenti devenu inapplicable ne sont pas inventées : résolution protégée, aucune libération unilatérale. Cela n'empêche pas le scénario positif borné ; un tel incident doit arrêter le parcours réel et préserver les preuves.

Avant toute opération distante : acceptation de ce rapport, autorisations Git distinctes éventuelles, lectures cible/sauvegarde, provisionnement privé, migrations/build/bascule puis enveloppe réelle E4.6. Aucune vraie clé, fixture distante, mutation Supabase, fournisseur, worker, rebuild actif, redémarrage, modification Cloudflare, déploiement, commit/push ou VPS utilisé. Les deux pointeurs et les preuves historiques restent préservés.

Le périmètre MVP et les 14 groupes E0–E11 restent intégralement requis : E5 PDF/DOCX/génération, E6 signatures/preuves, E7 Email/WhatsApp, E8 Sheets, E9 abonnements/facturation, E10–E11 validation/opérations ; UI/UX/mobile/FR/AR, sécurité, administration, tarification commerciale, validation juridique, sauvegarde/restauration, production indépendante et pilote. Aucun groupe clos ou reporté par cette préparation.

## Vérification finale locale

- Deux nouveaux tests SQL PASS ; 20 tests d'outils/ingress PASS (dont neuf nouveaux tests E4), trois contrôles PowerShell historiques PASS dans le contexte hôte autorisé et analyse syntaxique du nouveau lanceur PASS. Ces 23 tests Node se répartissent en sélections distinctes, sans addition des répétitions intermédiaires.
- TypeScript Web/base et ESLint ciblé PASS ; sources applicatives/migrations acceptées non modifiées pendant cette préparation. Aucun besoin de relancer 1 366 tests Web ou les neuf courses natives déjà liées aux mêmes sources.
- Les 29 sources du scellement avenants sont identiques, les cinq fichiers de preuves référencés restent lisibles. Les six migrations, manifestes historiques 84/110 et deux pointeurs restent aux empreintes déclarées. Le manifeste final et le contrôle de diff sont revérifiés après stabilisation des documents.
- Proposition exacte : **47 fichiers**, quatre futurs commits **16 / 8 / 14 / 9** (application ; base/qualification ; outils/SQL publics/configuration de sortie ; documentation). La dernière ligne inclut le manifeste lui-même sans hash récursif. Les commits intermédiaires sont une décomposition logique ; aucune qualification individuelle n'est revendiquée. Aucun staging/commit/push.
- HEAD reste `6a8a436730bc8d2ce23c783df41ff25afe687f39`, branche main, index vide ; deux pointeurs Next préexistants exclus. Aucun remote interrogé dans ce lot. Les temporaires et secrets restent hors manifeste ; scan de motifs et revue ciblée des nouveaux outils effectués, sans prétendre qu'un scan remplace une revue avant staging futur.

**E4 FINAL LOCAL CANDIDATE QUALIFIED — READY FOR GUARDED DEV ACTIVATION PREPARATION**

Verdict limité aux sources locales, à leur composition et aux outils préparatoires testés explicitement ci-dessus. L'artefact Next réel, la cible/sauvegarde/récupération managée, le provisionnement et la bascule restent soumis aux preuves et autorisations séparées. E4 reste ouverte ; attendre l'autorisation du propriétaire avant toute opération distante.
