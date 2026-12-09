# E4.3 — exactitude financière et commandes durables

2026-12-09 UTC. Implémentation et qualification exclusivement locales. E4.1 et E4.2 sont acceptés et préservés ; leurs rapports restent des preuves historiques. E3 reste CLOSED au checkpoint poussé `b1942c5f8c04820b8bca069e7da6d371faced981`. Aucun PASS réel E4, aucune activation Dev et aucune clôture E4 ne sont déduits des tests ci-dessous.

## Défauts confirmés et correction

La frontière HTTP A1 utilisait `JSON.parse` avant la validation des centimes. Le lexème `1000.00000000000001` pouvait ainsi devenir le nombre JavaScript entier `1000`. La reproduction a échoué sur l'ancien chemin, puis passe avec la lecture exacte des nombres avant conversion. L'enveloppe du handler Locations emploie maintenant la même frontière ; son champ historique `data`, déjà analysé exactement, reste conservé. Aucun changement de tarif ni nouvel arrondi n'est introduit.

Avant 0035, les modifications de brouillon, conducteur secondaire, annulation et prolongation reposaient sur la version. Une prolongation validée puis rejouée après perte de réponse renvoyait `40001`, sans restitution de son résultat original. Le candidat ajoute un reçu atomique aux cinq commandes `update`, `driver`, `confirm`, `cancel`, `extend`. La confirmation conserve aussi ses reçus historiques. Les wrappers publics gardent leurs OID, propriétaires et ACL ; le noyau, les gardes 0033/0034 et les inspections restent inchangés. Aucun renommage du noyau ne permet à un plan SQL ancien de contourner les nouveaux wrappers.

Le moteur A1 vérifiait le texte `amountMinor` extrait par `->>`, ce qui admettait un nombre JSON entier alors que le contrat HTTP impose une chaîne canonique. Le candidat impose les sept champs et leurs types pour les nouvelles écritures, après la recherche du reçu historique. Un ancien reçu numérique reste rejouable à l'identique sans nouvelle écriture. La comptabilité existante, ses limites, ses verrous et son registre append-only sont réutilisés.

Le panneau financier distinguait insuffisamment une écriture confirmée suivie d'une lecture échouée d'un résultat inconnu. Une confirmation autoritative avec lecture échouée affiche désormais un succès enregistré avec actualisation nécessaire, bloque une nouvelle commande et ne propose pas un nouveau paiement. Une réponse perdue conserve la commande et sa clé, propose une consultation de reçu et un rejeu identique explicite. Le rafraîchissement seul ne lève pas l'incertitude. Les résultats mal formés ne sont jamais des succès.

## Montants et calculs

| Frontière | Contrat conservé / qualification |
|---|---|
| Saisie MAD | Conversion décimale textuelle en `BigInt` centimes, au plus deux décimales, sans arrondi. Le prix et la caution sont indépendants. |
| JSON HTTP A1 et Locations | Analyse des lexèmes avant `Number` ; nombres mathématiquement entiers sûrs seulement. `1000.0` et `1e3` restent admis selon le contrat existant. Les fractions, sous-flux non nuls, dépassements et clés dupliquées, même échappées, sont refusés. |
| Bornes de l'enveloppe | A1 : 400 000 octets ; Locations : 16 384 ; profondeur 12, 10 000 valeurs, lexème numérique 32 768 caractères maximum. UTF-8 strict au transport. |
| Tarif et caution de location | Entiers entre 0 et 1 000 000 000 000 centimes, validation métier après analyse exacte ; durée au plus 1 000 000 journées commencées ; total au plus 1 000 000 000 000 000 000 centimes. |
| Paiement/caution/contre-écriture | Chaîne `[1-9][0-9]{0,17}`, aucun signe, zéro, fraction, exposant ou zéro initial. Calculs `BigInt` côté application et `bigint`/`numeric` PostgreSQL ; jamais conversion en flottant. |
| Prix | Intervalle à fin exclusive ; `ceil(durée / 24 h)` ; 36 h à 35 000 centimes donnent 70 000, prolongation à 60 h donne 105 000. Caution prévue 100 000, indépendante du prix. |

La lecture autoritative recalcule les totaux du ledger et les rapproche des résumés SQL avant affichage. Prix, payé, solde, caution détenue, caution prévue et historique sont distincts. Pour une ancienne réponse sans caution prévue, l'interface affiche `—` plutôt qu'une fausse absence de caution.

Les règles existantes restent : payé entre zéro et le prix ; caution détenue entre zéro et la caution prévue ; restitution au plus de la caution détenue ; contre-écriture entière, motivée, d'une écriture non déjà renversée ; aucune contre-écriture de contre-écriture. La garde existante refuse une baisse de prix/caution sous les montants enregistrés. L'annulation n'efface pas le ledger et n'invente aucun remboursement. Un retour opérationnel peut laisser un solde dû et une caution détenue ; la clôture financière reste distincte. Aucune politique de remboursement du prix ni prestation de paiement n'est ajoutée. La facturation SaaS conserve son propre périmètre.

## Matrice des commandes

Les comparaisons SQL portent sur le contenu JSONB complet du contrat de commande ; les clients conservent leur commande originale pour le rejeu strict. La clé seule ne suffit jamais. Les portées de reçus des API historiques, A1, inspections et nouvelles commandes sont distinctes : ne pas déplacer une clé d'une famille d'API à une autre.

| Commande et chemin | Rejeu identique après succès / réponse perdue | Même clé, autre contenu | Concurrence / version obsolète | Réconciliation / résultat réellement inconnu |
|---|---|---|---|---|
| Création historique `contratpro_rental_create` | Reçu de création existant, même brouillon initial ; pas de nouvelle location | Refus du contenu incompatible | Clé/contrainte de création existantes ; aucune version de location attendue | Rejeu explicite avec commande et clé originales, puis lecture indépendante ; pas de nouvelle clé après ambiguïté |
| Création A1 `rental-create` | Reçu A1 complet, incluant lieux, et reçu de création du noyau ; même résultat | `40001` | Verrous A1 et création ; un brouillon, une attribution de lieux | Nouvelle consultation A1 du reçu original, ou rejeu explicite identique ; jamais création automatique |
| Modification du brouillon `update_draft` | **0035** restitue le reçu initial, sans nouvelle version/trace | `40001`, y compris autre version | Verrou de clé puis location ; clé différente avec version ancienne : `40001` | Consultation `contratpro_rental_command_result` ; actualisation du détail après reçu confirmé |
| Conducteur secondaire `set_driver` | **0035**, même reçu ; opération toujours limitée au brouillon | `40001` | Même protocole ; admission et parties historiques préservées | Même consultation, commande originale conservée ; aucun remplacement silencieux |
| Confirmation `confirm` | **0035** et reçus historiques conservés ; aucune seconde numérotation, version documentaire ou transition | `40001` pour nouveau reçu incompatible ; contrats historiques inchangés | Verrou location/chevauchement et gardes de permis/disponibilité ; double confirmation distincte obsolète refusée | Reçu puis détail courant ; le résultat d'une ancienne confirmation n'est pas la version courante du contrat |
| Annulation `cancel` | **0035**, même résultat sans second effet | `40001` | Version et cycle existants ; ledger préservé | Consultation du reçu, puis lecture ; aucune annulation ni restitution automatique |
| Départ inspecté `inspect/departure` | Reçu **0034** inchangé, même inspection/location/véhicule | Refus du corps, stade, versions ou clé incompatibles | Versions location et véhicule, verrouillage, occupation et permis courants ; aucun relevé partiel | Historique d'inspection et détail ; rejeu explicite du même relevé possible selon 0034 ; ne pas fabriquer de départ historique |
| Retour inspecté `inspect/return` | Reçu **0034** inchangé, aucune seconde inspection ou mise à jour de compteur | Refus incompatible | Même protocole, plancher du compteur et stade unique ; retour avec impayé/caution conservés | Historique/détail et postcheck indépendant ; absence d'inspection n'est pas un reçu de non-exécution |
| Anciens `start` / `complete` | Noyau historique conservé ; ces RPC ne remplacent pas une inspection 0034 | Ancien contrat conservé | Garde 0034 exige l'inspection en attente dans la même transaction ; appel direct nu refusé | Utiliser le chemin inspecté activé conjointement, sans contournement ni nouveau reçu fictif |
| Prolongation `extend` | **0035**, résultat initial sans nouveau recalcul/événement | `40001` | Version, chevauchement, validité des permis et limites existantes ; paiement concurrent sérialisé | Consultation du reçu ; recalcul du prix et solde autoritatifs après confirmation |
| Lieux A1 `locations` | Reçu A1 complet existant | `40001` | Révision des opérations et verrou location ; modifie aussi la version du brouillon | Consultation A1 du reçu ; aucun lieu resoumis automatiquement |
| Signataire A1 `signer-select` | Reçu A1 existant, sans réaffectation répétée | `40001` | Révision et éligibilité du signataire ; protections de signature existantes | Consultation A1 du reçu ; changement documentaire conservé dans son périmètre |
| Acompte / paiement partiel / solde A1 `payment` | Reçu A1 et une seule ligne de ledger, audit et événement Sheets | `40001` | Owner ou `rentals.payments`, révision financière, verrous A1/location/opérations ; montant hors bornes refusé | Consultation A1 du reçu, puis ledger/solde indépendants ; nouvelle écriture bloquée tant qu'incertaine |
| Encaissement / restitution de caution A1 | Même reçu A1, un seul mouvement ; pas d'incidence sur le payé du prix | `40001` | Révision et bornes de caution ; deux restitutions ne dépassent jamais le détenu | Même protocole ; aucune restitution automatique après annulation/retour |
| Contre-écriture A1 | Même reçu, un seul renversement motivé | `40001` | Révision, montant entier original, unicité `reverses` et garde de solde | Même protocole ; ne pas compenser un résultat inconnu par une autre écriture |

`not-recorded` signifie seulement « aucun reçu visible à cet instant ». Une requête initiale peut encore être en vol. Ce résultat ne débloque pas une nouvelle commande et ne justifie jamais une nouvelle clé. Aucun « exactly once réseau » n'est revendiqué. La garantie porte sur les effets métier et reçus atomiques dans leurs portées respectives.

Les commandes historiques sans reçu 0035 ne sont pas réconciliables rétroactivement par simple égalité de champs. Une version courante égale au résultat attendu n'est pas une preuve suffisante. Les reçus historiques existants restent conservés ; le test d'un ancien paiement numérique démontre que 0035 n'en invalide pas le rejeu.

## Concurrence, sécurité et atomicité

Les nouvelles commandes sérialisent d'abord leur clé par agence/membre, puis verrouillent la location. Les paiements réutilisent les verrous A1 existants (équipe/documents, location puis opérations), la révision financière, les contraintes du ledger et le garde de prix/caution. Les inspections conservent leurs verrous location/véhicule et leurs deux versions. Le noyau continue à vérifier chevauchements, transitions, permis, documents et événements dans la transaction.

Les refus testés sont rapprochés d'empreintes comprenant locations, compteurs, inspections, numérotation, versions documentaires, signatures, ledger, opérations, reçus, audits et événements Sheets. Aucun fournisseur ni worker n'est lancé. La version de location et la révision financière restent distinctes.

Les membres actifs conservent les opérations Locations selon le contrat existant. Les finances et leur consultation de reçu exigent Owner ou `rentals.payments`. Les tests synthétiques désignent un plan local avec Team avant de créer un membre de test ; le contrôle d'entitlement n'est pas désactivé. Aucun rôle réel, permission métier, politique existante ou appartenance existante n'est élargi.

Les nouveaux reçus sont FORCE RLS, immuables et non accessibles directement aux rôles d'application. Le nouveau lecteur ne retourne que le reçu de l'acteur courant dans l'agence autorisée, après validation de la cible. Les API étrangères et accès directs au ledger/reçus sont refusés. 0035 compare les anciennes politiques, appartenances, ACL/propriétaires/configurations des fonctions et ACL des schémas avant/après ; il refuse toute dérive ou ACL par défaut inattendue sur ses nouveaux objets.

## Qualification locale

| Validation | Résultat local |
|---|---|
| Web/backend élargi Locations/Operations/Véhicules | **1 224 tests PASS, 43 fichiers**, dont frontière exacte, React, transports simulés, erreurs et régressions E4.1/E4.2 |
| PostgreSQL élargi | **110 tests PASS, 10 fichiers**, dont 26 scénarios E4.3, E4.1/E4.2, A1, Locations MVP, documents/signatures, Clients/idempotence/reçus et Véhicules |
| Concurrence PostgreSQL native | **13 scénarios PASS**, transactions concurrentes et attentes de verrou observées |
| Candidat complet 0035 | PASS sur PostgreSQL 17.11 synthétique ; pré/postchecks PASS, historique 35 → 36, rejouement refusé, données/politiques/autorisations existantes inchangées |
| Postcheck financier indépendant | PASS lié à la fixture synthétique ; attente volontairement fausse détectée |
| Mutation du parseur | Sept tests échouent si `exactInteger` est remplacé par `Number` ; source restaurée, suite finale verte |
| TypeScript / ESLint ciblé / intégrité | PASS ; deux pointeurs Next et artefacts dédiés E4.1/E4.2 préservés ; `git diff --check` contrôlé à la revue finale |

Preuves déjà recueillies : 36 tests de frontière monétaire ; test de mutation remplaçant la conversion exacte par `Number` détecté par sept échecs, puis fichier restauré ; 13 scénarios natifs PASS, sur PostgreSQL 17.11 et ressources vérifiées. Les courses observaient effectivement `pg_blocking_pids`, sans déduire la concurrence d'une temporisation. Elles couvrent deux paiements, deux restitutions, deux contre-écritures, doublon financier identique, paiement/prolongation dans les deux ordres, paiement/retour dans les deux ordres, deux éditions du brouillon, double confirmation, doublon de départ, doublon de retour et rejeu après réponse ignorée. Le détail et le décompte des 13 scénarios figurent dans l'outil natif.

Le candidat complet et ses contrôles d'installation natifs passent avec historique synthétique 35 → 36 ; rejeu de migration refusé, empreintes métier/politiques/autorisations inchangées. Les clusters sont conservés sous `.tmp/e4-financial/`, ignoré par Git, avec arrêt vérifié. Le postcheck métier est testé avec une liaison synthétique exacte puis une attente fausse. Le vrai formulaire de prolongation FR/AR est également qualifié après une erreur `fetch` inconnue, avec consultation du reçu, détail actualisé, message confirmé et une seule mutation. Les tests FR/AR utilisent les vrais composants React et un transport simulé : libellés distincts, RTL, statut accessible, protection des doubles clics, reçu absent, reprise identique et message autoritatif après échec de lecture.

## Fichiers de ce lot

Trente fichiers E4.3 ; les autres différences E4.1/E4.2 et les deux pointeurs Next sont préexistants et conservés.

| Nature | Fichiers |
|---|---|
| Domaine modifié / créé | `packages/domain/src/rentals/json-boundary.ts` (export du convertisseur existant) ; nouveau `command-json.ts` dans le même répertoire |
| A1 modifiés | `apps/web/src/operations/client.tsx`, `copy.ts`, `handler.ts`, `model.ts`, `rental.tsx`, `repository.ts` |
| A1 créés | `apps/web/src/operations/rental-command.ts`, `e4-financial-boundary.test.ts`, `e4-command-ui.test.tsx` |
| Locations partagés modifiés | `apps/web/src/rentals/handler.ts`, `page.tsx`, `workspace.tsx` ; comportement E4.1/E4.2 préservé |
| Locations créés | `apps/web/src/rentals/command-arguments.ts`, `command-result.tsx`, `command-handler.test.ts`, `command-result.test.tsx` |
| PostgreSQL créés | `packages/infrastructure/database/tests/e4-financial.test.ts`, `tests/fixtures/e4-financial.ts` |
| Outils créés | `scripts/stage-e-grouped/e4-financial-artifacts.local.mjs`, `e4-financial-concurrency.local.mjs` |
| SQL créés | Candidat 0035 et les deux contrôles indépendants référencés ci-dessous |
| Documentation | Ce rapport ; `docs/mvp-tracker.md`, `mvp-completion-plan.md`, `stage-e-managed-acceptance-plan.md`, `mvp-scope-reconciliation.md` |

Revue finale : branche `main`, HEAD inchangé au checkpoint E3, index vide, 62 fichiers modifiés/nouveaux au total avec les lots préexistants, dont 30 E4.3. Aucun fichier inattendu, suppression ou correspondance de secret dans le contrôle ciblé. Les deux pointeurs Next et les 25 autres artefacts dédiés/profil préservés gardent leurs SHA de départ.

Aucune dépendance ajoutée. Les fichiers privés, SQL liés, JSON de liaison, journaux, clusters et outils temporaires restent hors Git. Aucun staging, commit ou push.

## Candidat forward et contrôles indépendants

Les trois fichiers sont publics et non liés à une fixture réelle. Le candidat **0035 n'est pas appliqué à Dev** ; 0033 et 0034 non plus. Il impose la lignée exacte jusqu'à 0034, PostgreSQL 17.11 et les sources attendues, puis installe du schéma/code et une ligne d'historique sans réécrire de données métier.

| Artefact | SHA-256 |
|---|---|
| `supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql` | `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525` |
| `supabase/verification/stage-e-e4-financial.readonly.sql` | `21C463CED7827BCFD847459145CDA9D96C5FB204FB78E0A141E79BF01788ABDB` |
| `supabase/verification/stage-e-e4-financial-postcheck.readonly.sql` | `AD7C63FAF1CF1E0E193BB84E3000D81A2278A02C77C71DD76EA04887C44AE012` |

Le SQL d'installation retourne les checks et empreintes, avec `E4_FINANCIAL_INSTALL_PRECHECK_READY` avant 0035 et `E4_FINANCIAL_INSTALL_POSTCHECK_PASSED` après. Le SQL métier exige une liaison privée d'agence/location et des attentes explicites (état, version, révision, prix, payé, détenu, nombre de mouvements). Il retourne comptes, totaux, contrôles et empreintes du ledger/inspections/documents, sans UUID, clé, référence ni motif privé. Les deux sont `READ ONLY`, bornés, terminés par `ROLLBACK`.

## Future acceptation réelle — non autorisée et non exécutée

1. Faire approuver les artefacts, la fenêtre, les comptes et des fixtures E4 dédiées. Aucune fixture E3, notamment A04, n'est modifiable par cette préparation. Désigner les plafonds de création, commandes et sondes ; ne pas réutiliser une autorisation E3 consommée.
2. Vérifier les empreintes et le projet SQL Editor en privé. Après autorisation distincte, suivre **0033 → 0034 → 0035**, avec les pré/postchecks de chaque lot et les comparaisons d'empreintes, sans autre effet métier entre les instantanés. Aucun outil de ce lot n'envoie du SQL distant.
3. Préparer et autoriser séparément le candidat applicatif, ses drapeaux existants et `CONTRATPRO_RENTAL_COMMANDS_VERIFIED=true`, la bascule et la vérification HTTPS. Les parcours de réconciliation A1 exigent également 0035 ; ne pas activer un artefact financier incomplet sur un ancien gateway. Aucun build ou changement d'environnement n'est exécuté ici.
4. Sous vrais JWT, vérifier un brouillon de 36 h à 350 MAD/jour et caution de 1 000 MAD ; collecte séparée du prix de 700 MAD et de la caution. Tester acompte, paiement partiel puis solde, caution reçue et restituée, contre-écriture motivée unique et refus hors bornes. Chaque effet doit être explicitement borné par la future autorisation.
5. Confirmer puis prolonger à 60 h : prix 1 050 MAD, paiements inchangés et nouveau solde exact. Tester les permis/disponibilités/inspections selon E4.1/E4.2, retour avec impayé et caution, sans mouvement financier implicite. Conserver les anciens documents et événements ; aucun worker ni fournisseur activé implicitement.
6. Préparer les commandes obsolètes avant le gagnant, les doublons identiques et les scénarios de réponse perdue/reçu. Définir séparément toute perturbation du transport. Consulter d'abord le reçu ; ne pas provoquer une deuxième création ou compensation. Vérifier messages FR/AR explicites, rafraîchissement, RTL, clavier et lecture accessible sur l'artefact HTTPS réel.
7. Vérifier sous les comptes autorisés membres actifs, Owner et permission financière existante ; refus étrangers dans les deux agences avec contrôles positifs et intégrité propriétaire. Ne pas créer un droit pour faire passer une sonde. Conserver les bindings dans des fichiers privés ignorés, sans dépendance au presse-papiers pour du JSON sensible.
8. Après chaque effet/refus, effectuer le postcheck indépendant avec les attentes du scénario et comparer les empreintes appropriées. Un paiement modifie le ledger mais pas la version des documents/inspection ; un retour conserve le ledger ; un refus conserve tous les effets métier. Suspendre au premier résultat ambigu, sans rollback de données ni nouvelle clé.

## Limites et arbitrages conservés

La mémoire de reprise des commandes UI n'est pas un stockage persistant du navigateur : une fermeture/actualisation complète peut perdre la commande originale. Après cette perte, ne pas reconstruire une demande et prétendre à un rejeu ; rapprocher en privé les reçus, le ledger et le contrat avant toute décision. Le manque de reçu visible n'est pas une preuve de non-persistance définitive. Les tests de réponse perdue modélisent une réponse non reçue après commit ; aucune promesse de livraison réseau unique n'est faite.

Les tests locaux ne prouvent pas les JWT/RLS Supabase réels, le HTTPS, l'expérience d'un navigateur géré ou l'accessibilité exhaustive. L'acceptation réelle reste ouverte. L'avenant documentaire après renouvellement d'un permis reste à arbitrer ; aucun remplacement de parties historiques ou document signé n'est ajouté. L'annexe documentaire versionnée des inspections et les autres critères E4/MVP restent obligatoires.

Le MVP complet et les **14 groupes E0–E11** restent préservés, avec toutes les fixtures et preuves historiques. Aucune mutation distante, migration Dev, permission métier, fournisseur, worker, VPS, commit, push, rebuild serveur Dev, redémarrage, déploiement ou implémentation E4.4 n'est effectué. Le lot suivant et toute activation attendent l'autorisation propriétaire.

**Verdict : E4.3 LOCAL QUALIFIED.** Acceptation réelle et activation Dev non exécutées. Attendre l'autorisation propriétaire avant le lot suivant ou toute activation distante.
