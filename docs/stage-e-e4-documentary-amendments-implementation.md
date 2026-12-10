# E4 — avenants documentaires : implémentation et qualification locales

10 décembre 2026 UTC. Référence Git conservée : `6a8a436730bc8d2ce23c783df41ff25afe687f39`. Ce rapport complète l'[audit historique et les arbitrages acceptés](stage-e-e4-documentary-amendments-design.md). Il ne clôture pas E4, E5 ou E6 et n'autorise ni activation Dev ni E4.6.

## Architecture effectivement réalisée

Le candidat forward [0038](../supabase/migration-candidates/sql-editor-0038-documentary-amendments/20261209003800_documentary_amendments.sql) ajoute trois tables privées sous RLS forcée : `rental_amendments`, `rental_amendment_events` et `driver_licence_history`. Chaque avenant possède une identité, une référence, une base contractuelle et son empreinte, le contrat signé racine et ses empreintes, un éventuel prédécesseur appliqué, les conditions avant/après et son historique. Les bindings documentaires et les états terminaux sont immuables ; les données historiques ne sont pas réécrites.

Le parcours est intégré à Locations derrière `CONTRATPRO_RENTAL_AMENDMENTS_VERIFIED`, fermé par défaut et conditionné par les capacités documentaires/signature et le journal privé. Aucun fichier d'environnement n'a été modifié. Le modèle d'avenant réutilise la bibliothèque PDF/DOCX existante, ses champs personnalisés, clauses et branding capturé. Une clause autoritative FR/AR inclut toujours la référence racine, les empreintes, les parties, le véhicule, les dates, totaux et différence : un mapping utilisateur ne peut pas omettre silencieusement ces conditions.

L'adaptation A2 utilise ses tables d'aperçu, leases, quotas, jobs de génération, attestation du renderer, stockage sans écrasement et artefacts existants. Elle ne crée pas un second moteur de rendu. Les signatures utilisent `SigningEngine`, les mêmes captures saisies/dessinées, consentements liés aux empreintes, invitations/code séparé, reçus, pièces intermédiaires/finales et mécanismes de reprise. La chaîne historique A3 → B1 est incluse : le wrapper A3 est préservé, la protection d'expiration agit sur le noyau effectif `signing_command_before_a3`.

## États et effets

| État | Réservation / effet métier | Consentement et actions |
|---|---|---|
| Brouillon de location | Commandes existantes ; aucune nouvelle règle de substitution | Projection modifiée → aperçu à régénérer |
| Confirmé non signé | Prolongation existante → nouvelle version opérationnelle/documentaire | Historique conservé, pas de signature transférée |
| Partiellement signé | Une modification contractuelle invalide la session en attente | Signature antérieure conservée comme preuve ; nouveau document et reprise agence puis client |
| Avenant proposé | Créneau supplémentaire réservé initialement 24 h ; dates/total/version de location inchangés | Aperçu obligatoire avant émission ; signature agence puis client |
| Partiellement signé | Réservation encore soumise à l'échéance | Refus, annulation autorisée ou expiration possibles, preuves conservées |
| Deux consentements | Réservation épinglée, sans expiration automatique | PDF final encore requis ; aucune application anticipée |
| Finalisé | Réservation conservée ; conditions toujours non appliquées | Action explicite d'un opérateur actuellement autorisé |
| Appliqué | Dates/durée/total/version modifiés atomiquement une fois | Reçu et issue du journal atomiques ; original et anciennes signatures intacts |
| Résolution nécessaire | Aucun effet contractuel prématuré ; consentement/réservation conservés | Causes réversibles à corriger puis réexamen explicite ; aucun rejeu automatique |
| Refusé/annulé/expiré avant consentement complet | Libération du seul créneau provisoire | Location et ledger inchangés ; session historique conservée |

L'historique en lecture expose une proposition non consentie comme expirée à son échéance, sans mutation ni worker. La prochaine proposition clôture sous verrous les anciennes sessions expirées avant de créer une nouvelle réservation. Après consentement complet, cette voie de libération est interdite. L'échéance est persistée par proposition : une future configuration peut modifier la politique des nouvelles propositions sans réécrire les anciennes.

## Prolongation, tarification et application

La proposition couvre uniquement le supplément `[ancienne fin, nouvelle fin)`, avec les mêmes intervalles et verrous véhicule que les réservations existantes. Les autres locations confirmées/en cours et les réservations provisoires actives du même véhicule/agence sont exclues. Une proposition active par location évite une branche concurrente ambiguë. Les avenants successifs référencent le dernier avenant appliqué et le même contrat racine.

Le calcul autoritatif conserve le tarif journalier et la caution de cette opération, recalcule la période complète en tranches de 24 h commencées et utilise les centimes MAD. Il n'arrondit pas séparément un supplément et ne crée aucun paiement. Le registre financier append-only, ses contre-écritures, le solde et la caution détenue restent indépendants. Les documents ne deviennent pas des reçus de paiement implicites.

L'application vérifie l'identité et les droits actuels, l'agence, l'état, la version attendue, la base contractuelle et son prédécesseur, les deux signatures, l'artefact exact et le PDF final retenu, les empreintes/conditions, la disponibilité et l'éligibilité des deux conducteurs. Une garde interdit la modification directe d'un contrat ayant acquis les deux consentements. Elle renvoie un refus explicite demandant un avenant ; un GUC fourni par l'appelant ne constitue pas une autorité d'application.

Les sous-commandes sont portées par le type `extend` existant, avec leur intention dans le corps chiffré original. Le target reste la location et les conflits interopérateurs restent partagés. T1 ne modifie pas les conditions métier ; T2 produit atomiquement effet, reçu exact et résultat du journal. La proposition attend les signatures comme **état métier**, pas comme une commande T1 laissée préparée. La récupération conserve clé/corps ; une réponse perdue n'autorise ni nouvelle création ni application supplémentaire. Aucun format cryptographique historique ou payload 0037 n'est réécrit.

## Retour et résolution sûre

Le retour physique, les inspections, le kilométrage, les paiements et le retour avec impayé restent possibles selon leurs gardes existantes. Une évolution purement opérationnelle ne réécrit pas le PDF et ne demande pas automatiquement un nouveau consentement. Un retour avant application annule une proposition non consentie ; s'il existe déjà deux consentements, il conserve les preuves et place l'avenant en résolution avec sa réservation protégée.

Procédure de résolution : relire la location, les preuves et le journal ; ne pas réémettre le document ou transférer des signatures ; corriger seulement une cause réversible autorisée (par exemple une éligibilité documentée), puis utiliser **Réexaminer et appliquer l'avenant**. Le serveur recontrôle toutes les conditions. Après un retour ou si les conditions signées sont devenues inapplicables, cette action conserve le refus et la résolution : ne pas antidater, forcer l'application ou libérer la réservation par simple délai. Une neutralisation/modification nécessitant un nouvel accord doit être traitée par une décision et une pièce appropriées, avec preuves conservées ; aucun nouveau droit de résiliation unilatérale n'est inventé ici.

## Permis et conducteurs

La fiche courante et les informations remplacées sont distinctes : le trigger d'observation conserve les anciennes données de permis par version de client, dans une table privée append-only. Aucun backfill inventé, aucune réécriture du client historique ou des snapshots signés. L'éligibilité combine les intervalles finis disponibles pour **le même conducteur et la même agence**, issus des observations administratives et snapshots confirmés, avec la carte courante complète, active et valide. Les jours d'expiration restent inclus jusqu'au minuit local suivant, exclusif.

Une délivrance renouvelée postérieure au début historique n'est plus à elle seule un refus lorsque la couverture pertinente est démontrée. Un trou, une date manquante, une carte expirée ou une couverture insuffisante restent bloquants. Les données administratives enregistrées ne sont pas présentées comme une authentification externe du titre. Avant commercialisation, la politique de vérification des justificatifs et de matérialité contractuelle doit être validée juridiquement.

Le principal, le secondaire et le contractant ne sont pas assimilés. Les droits existants sont préservés : modification du secondaire en brouillon selon les commandes admises ; aucun nouveau droit de substitution du principal ou du client contractant, aucune substitution silencieuse après confirmation/signature. Les changements hors du périmètre actuellement autorisé restent refusés. Pour toute ouverture ultérieure d'un changement de conducteur, la matrice acceptée reste obligatoire : version contrôlée avant signature, reprise sans transfert des signatures partielles, avenant après consentement complet. Cela ne permet pas de déclarer une substitution actuellement interdite comme déjà disponible.

## Qualification et limites de preuve

| Exécution | Résultat / portée |
|---|---|
| Régressions Web locations/documents/signatures/opérations | 1 366 PASS, quatre exclusions conditionnelles préexistantes ; 72 fichiers PASS et deux fichiers conditionnellement exclus |
| Derniers tests Web ciblés | 54 PASS dans cinq fichiers ; recouvrent les régressions, ne pas additionner ces comptes |
| Nouvelles suites SQL | 31 tests distincts validés dans quatre fichiers, dont 13 tests du noyau au dernier rejeu ; vrai PostgreSQL embarqué, vrai renderer/consentement, Auth/Storage synthétiques |
| Suites PostgreSQL historiques ciblées | 91 tests inchangés PASS ; ce sont leurs tranches historiques, pas une prétention que tous leurs scénarios ont été rejoués sous 0038 |
| PostgreSQL natif, transactions concurrentes | Neuf scénarios PASS dont sept courses à deux connexions, avec deux identités d'opérateurs synthétiques de la même agence ; pont privé explicitement réservé aux tests dans ce harnais |
| PostgreSQL natif, intégration publique | Installation gardée complète 0033→0038 sur lignée représentative, refus de réinstallation, parcours via gateways 0037 T1/T2 sans pont privé, refus direct, isolation et révocation PASS |
| SQL indépendant installation | 11/11 avant et après ; empreinte métier identique |
| SQL indépendant application | 11/11 : version, date/total, signatures/PDF/racine, reçu/journal, chaîne et empreinte du ledger |
| Navigateur final | React réel, FR/AR × 320/1440 px : 4/4 PASS ; RTL, clavier, noms accessibles, absence de débordement/erreur console, aucune application automatique, état final appliqué et reprise après fermeture complète avec nouveau processus/profil |
| Contrôles statiques | TypeScript des deux workspaces, ESLint ciblé et contrôle de diff ; aucun build Dev requis |

Les courses natives couvrent proposition/confirmation concurrente, double application, les deux ordres expiration/second consentement, les deux ordres application/retour et finalisation PDF/application. Le parcours intégré contrôle également que la révocation interdit l'exécution d'une commande déjà préparée et que la correction administrative ne déclenche pas d'application automatique.

Les tentatives échouées sont conservées. Un scénario de trois cérémonies PDF a dépassé le délai unitaire de 5 s sous charge ; ses assertions sont inchangées et sa limite explicite est désormais 30 s. La fermeture finale Edge a initialement échoué au seuil du harnais de 3 s, alors que le journal montrait une sortie propre code 0 à environ 6,65 s. Le suivi d'événement est installé dès le lancement et la fermeture est mesurée/bornée à 10 s ; aucune assertion applicative ni sécurité navigateur n'est désactivée. Le dernier passage avec reprise de profil est PASS. Le mécanisme interne expliquant ce délai Edge n'est pas attribué à l'application ou à un service de mise à jour.

Il ne s'agit **pas** d'une acceptation JWT/RLS/HTTPS Supabase réelle, de Storage fournisseur réel, de conversion DOCX native réelle, ni d'une validation juridique de signature qualifiée. Le profil demeure la signature électronique simple existante, avec ses limites d'identité et de temps non certifié. E5/E5-S et E6/E6-E restent intégralement à qualifier.

## Artefacts, fichiers et intégrité

0038 SHA-256 : **`56DED2DD55CA27B303C13A1794CB42373B7AB64D8E9162455B0A32241BA0F985`**.

Le [scellement distinct des 29 sources](stage-e-e4-amendments-qualified-sources.json) contient leurs chemins/empreintes et les emplacements des preuves locales. Ce n'est ni un manifeste de staging Git ni une autorisation d'activation. Les manifestes historiques de 84 et 110 fichiers ne sont pas régénérés.

SHA-256 du scellement : `5F789A72B4D10F6F7F9E7868081C13116084F5BC9039098E084E50E408C6438C`. Le manifeste navigateur final lie les sources parcourues avant/après : `0E3CFE3B3780C3344FFEAE86DFCBD2B67C0E9DA88EA5CB8BC6749E1A93C62206`. Les neuf courses/scénarios natifs ont été rejoués avec le fichier 0038 final ; aucun écart des 29 sources n'est constaté au scellement.

Les changements comprennent : adaptateurs documentaires et champs/labels ; frontière HTTP et panneau Locations FR/AR ; CSS ciblé ; quatre suites SQL et deux fixtures ; harnais natif de concurrence et d'intégration, modes supplémentaires des harnais existants ; candidat 0038 et deux SQL de vérification ; ce rapport, le design historique actualisé et les quatre documents MVP. Les fichiers exacts sont dans le scellement, sans clé réelle ni identifiant privé.

Les SHA-256 de 0033–0037, des deux manifestes historiques et des deux pointeurs Next sont identiques aux références préservées. Les pointeurs restent les deux changements locaux préexistants, exclus du lot. HEAD reste le checkpoint accepté et l'index est vide. Les profils navigateur, clusters, JSON d'exécution, builds et fichiers privés restent hors Git. Aucun commit, push, migration distante, fixture distante, clé réelle, fournisseur, worker, build/redémarrage Dev, déploiement ou usage du VPS n'a été effectué.

## Ressources minimales et activation ultérieure

Avant E4.6 : autorisation séparée de cible/historique exact/backup-restauration Dev ; installation forward 0033→0038 uniquement après ses préchecks de source/ACL/pgcrypto ; clés serveur existantes correctement provisionnées et récupérables ; artefact et flags coordonnés avec cutover/HTTPS spécifiquement qualifiés ; fixtures, comptes/opérateurs, véhicule et créneaux bornés distincts des fixtures E3 ; postchecks privés indépendants.

La tranche documentaire réelle nécessite au minimum un modèle PDF signable avec champs/zones/police FR/AR, Storage privé et accès invité borné, signataire d'agence habilité et client synthétique contrôlé, canal manuel distinct lien/code et opérateur de reprise. Les modèles personnalisés PDF **et DOCX**, leur convertisseur approuvé, branding, champs/clauses, Storage réel et les preuves/signatures complètes restent requis pendant E5/E6 ; ils ne sont ni remplacés par un mock ni déclarés terminés par ce lot. Aucun fournisseur externe ou worker réel n'est activé par cette préparation.

La première action après ce rapport est la revue/acceptation du lot local par le propriétaire. Toute activation distante et tout passage à E4.6 restent soumis à son autorisation. E4 demeure ouverte ; le MVP et les 14 groupes E0–E11 sont préservés sans suppression ni report implicite.

**E4 DOCUMENTARY AMENDMENTS LOCAL QUALIFIED** — périmètre local et limites ci-dessus ; attente de l'autorisation du propriétaire avant activation distante ou lot suivant.
