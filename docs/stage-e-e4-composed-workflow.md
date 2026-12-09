# E4.4 — Parcours composé et interface FR/AR

9 décembre 2026 UTC. Qualification locale uniquement. E4.1, E4.2 et E4.3 restent acceptés ; leurs migrations, tests dédiés et preuves sont conservés. E3 reste CLOSED au checkpoint poussé `b1942c5f8c04820b8bca069e7da6d371faced981`. Aucun test réel déjà acquis n'est rejoué.

## Contrat et défauts confirmés

Le parcours réutilise les modules Locations, A1, Documents/A2 et Signatures existants. Le contrat A2 documenté autorise la confirmation **sans modèle associé** : il ne faut ni inventer une obligation de PDF, ni présenter cette confirmation comme une signature. Lorsqu'un modèle est associé, la configuration, les clauses et l'aperçu doivent correspondre aux données autoritatives courantes.

Décision explicite du propriétaire : **un modèle sélectionné archivé bloque la confirmation ; choisir un modèle actif puis régénérer l'aperçu**. L'ancien SQL pouvait accepter un aperçu encore frais après archivage du modèle parent : cette reproduction locale établit le comportement antérieur, pas une preuve d'incident distant. L'émission d'une version déjà confirmée reste autorisée selon ses droits existants après archivage du modèle parent ; les octets et parties historiques ne sont pas réécrits.

| Défaut observé dans les sources ou reproduit localement | Correction ciblée |
| --- | --- |
| L'interface A2 exigeait toujours un aperçu, même sans modèle, contrairement au SQL existant | Lecture autoritative du mode documentaire ; confirmation sans modèle explicitement indiquée et qualifiée |
| Archivage du modèle absent de l'empreinte et de la garde de confirmation | Garde 0036, refus explicite `P4D02`, empreinte invalide tant que le parent est archivé |
| Une modification de parties non liée au permis pouvait courir avec la capture de confirmation | Verrou de projection commun aux mutations pertinentes, à la préparation documentaire et à la confirmation ; anciennes gardes permis/véhicule préservées |
| Une opération A1 pouvait laisser un aperçu visuellement prêt | Relecture du détail et de l'aperçu après succès A1 ; invalidation immédiate sur saisie documentaire |
| Une configuration documentaire à résultat inconnu pouvait être soumise une seconde fois | Blocage des nouvelles saisies/sauvegardes jusqu'à relecture autoritative explicite ; aucune nouvelle clé de prévisualisation automatique |
| Libellés « non signé » et fonctionnalités futures trompeurs | Séparation des états location/document/signature/finance ; compteurs historiques autorisés, inconnus affichés comme tels |
| Émission proposée après annulation, ancienne version proposée à la signature | Commandes d'émission/démarrage bloquées dans ce contexte ; historique consultable conservé ; seuls les artefacts émis les plus récents correspondant à la version sont proposés |
| Choix de nouveaux encaissements proposés sur une location annulée | Propositions limitées aux opérations encore applicables, dont restitution d'un dépôt détenu et contre-passation motivée ; SQL financier inchangé |
| Confirmation proposée malgré un véhicule connu en maintenance, indisponible, inconnu ou archivé | Bouton fermé sur ces métadonnées et relecture avant allocation de la commande ; un véhicule loué reste admissible sur un créneau futur, sous contrôle SQL du calendrier |

Le nouveau lecteur respecte les autorisations existantes : agence canonique issue de la session, membre actif, refus étranger, projection véhicule limitée aux colonnes déjà accordées. Les compteurs de signature restent `null` sans l'autorité de signataire d'agence existante et la permission `contracts.sign`. Aucune permission métier n'est accordée pour rendre un écran positif.

## Matrice des états et actions

Cette matrice décrit les propositions d'interface et les conditions finales du serveur. Une lecture réussie ne promet jamais une mutation future : versions, JWT, permissions, permis et calendrier sont réévalués dans la transaction. Les refus métier connus sont distincts d'un résultat incertain. Les formulaires d'inspection et leurs règles E4.2 ne sont pas reconstruits.

| État de location | Actions possibles | Conditions autoritatives et limites |
| --- | --- | --- |
| Brouillon | Modifier parties/véhicule/dates/prix/caution, lieux A1, secondaire, configurer et consulter l'aperçu, confirmer, annuler | Membres/droits existants, ressources de la même agence et versions exactes. Permis incomplets/expirés admis pour préparer seulement. Confirmation : permis persistés des deux conducteurs couvrant toute la durée, véhicule actif autorisé et créneau sans chevauchement, garde documentaire applicable |
| Confirmée | Consulter/émettre la version documentaire, signature selon autorité, départ inspecté, prolonger, annuler selon règles existantes, finance | Confirmation ne signifie pas signature. Départ : inspection complète, versions location/véhicule et plancher kilométrique, état opérationnel, permis courants, absence de sortie physique incompatible. Prolongation : nouvelle fin admissible, permis couvrants, calendrier/recalcul et version exacts |
| En cours | Consulter documents et inspections, prolonger, paiements/caution, retour inspecté | Pas d'annulation ordinaire proposée. Retour : inspection complète, versions et kilométrage cohérents ; dette ou dépôt détenu ne bloque pas la clôture opérationnelle. Ne pas empêcher un retour parce que le véhicule est devenu indisponible |
| Terminée/retournée | Historique, documents autorisés, suivi financier et dépôt | Pas de nouveau départ ni prolongation. Solde impayé et caution détenue restent visibles et indépendants. Une signature historique ne vaut pas signature de toute modification ultérieure |
| Annulée | Historique, téléchargements autorisés, restitution admissible et corrections financières motivées | Pas de nouvelle confirmation, émission ou session de signature proposée depuis le détail ; aucun effacement des artefacts, inspections ou écritures |

| Dimension transversale | Règle conservée / intégration E4.4 |
| --- | --- |
| Véhicule | Disponible et libre : admissible. Loué : réservation future possible, SQL arbitre le créneau ; retour physique obligatoire avant un autre départ. Maintenance/indisponible/inconnu/archivé : refus d'admission. Intervalles adjacents admis, chevauchements refusés selon E4.2 |
| Conducteurs | Principal et secondaire distincts et de la même agence ; données de permis actuelles et complètes à confirmation/départ/prolongation. Fin de validité au lendemain minuit local exclusif ; absence de date ne vaut pas validité. Pas de remplacement silencieux après confirmation |
| Documents | Sans sélection ni liaison : confirmation sans document. Avec sélection : modèle/version de l'agence, parent actif, liaison cohérente, rendu et publication d'aperçu réussis, empreinte fraîche. Consultation en erreur : confirmation fermée |
| Signatures | L'autorité A1 et les contrôles SQL restent requis. Nombre terminé = historique, pas attestation que la version courante est signée. Extension annule les sessions en attente selon le contrat existant ; signatures terminées préservées. Aucun nouveau préalable « signature avant départ » n'est inventé : les RPC existantes ne l'exigent pas |
| Finance | MAD en centimes exacts, journées de 24 h commencées, bornes encaissement/restitution, écritures append-only, contre-passation unique motivée et reçus E4.3 inchangés. Retour ≠ solde payé ≠ caution restituée |
| Permissions | Les boutons de consultation ne confèrent aucun droit d'écriture. Documents et signatures gardent leurs propres refus. Les gardes PostgreSQL et les permissions véhicule/inspection restent finales ; une permission retirée entre lecture et clic donne un refus, jamais une élévation |
| Concurrence | Version exacte et protocole de verrous existant ; aperçu/confirmation coordonnés avec les modifications de parties/branding/signataire et l'archivage de modèle. Les contrôles visuels ne remplacent pas ce protocole |

## Fraîcheur et versions documentaires

La préparation prend une projection persistée et une empreinte des données dynamiques. Dates/durée/prix/caution, parties, véhicule, lieux, clauses, champs contractuels et sélection/version du modèle sont contrôlés par les chemins A2 existants et la garde forward. La modification des données sources invalide l'aperçu ; un formulaire modifié localement cesse immédiatement de le présenter comme prêt. Une relecture défaillante ferme la confirmation. Le clic de confirmation relit l'état, puis la transaction SQL refait les contrôles : un appel HTTP/RPC direct n'évite pas cette garde.

Un renouvellement de permis peut rétablir l'éligibilité courante, sans remplacer les parties figées d'une version confirmée. Une extension crée une nouvelle version et recalcule le prix selon E4.3 ; elle ne réécrit pas un PDF signé. Les modalités d'avenant, d'annexe versionnée d'inspection et d'une nouvelle signature restent dans le MVP et soumises à l'arbitrage documentaire restant, pas implicitement clôturées dans ce lot.

## Résultats incertains et fermeture du navigateur

Les commandes E4.3 conservent leur clé et leur charge utile en mémoire pour consultation du reçu ou rejeu strictement identique explicitement demandé. Aucune relance aveugle n'est ajoutée. Succès confirmé, refus métier, consultation indisponible, conflit et résultat inconnu restent distincts. L'absence d'un reçu n'établit pas définitivement que la commande n'est pas arrivée.

E4.4 ajoute l'avertissement de sortie sur commandes de cycle de vie et financières incertaines, et des instructions FR/AR de conserver l'onglet. La configuration documentaire inconnue exige une relecture, pas une seconde sauvegarde automatique. Un aperçu dont la réponse finale est perdue peut retrouver son résultat avec sa clé originale ; le scénario local démontre une seule publication et des octets identiques.

**Limite conservée et critère avant acceptation réelle :** une fermeture complète peut perdre la commande gardée seulement en mémoire. Aucun journal privé dans `localStorage`, aucun fichier automatique et aucune exposition de payload n'ont été ajoutés. Avant un scénario réel de perte de réponse/fermeture, définir et autoriser la conservation privée préalable du corps original + clé + empreinte, ou une procédure de rapprochement indépendant reçus/registre liée en privé à l'agence et à la cible. Si la mémoire est perdue : ne pas reconstruire une requête, ne pas générer une nouvelle clé, ne pas rejouer ; rapprocher l'état et les reçus sous contrôle opérateur. Cette procédure durable reste un préalable de l'acceptation réelle, explicitement non validé par les tests locaux.

## Qualification et portée des preuves

Les nouvelles suites `composed-*` utilisent les véritables composants React et handlers ; les réponses HTTP et les sessions y sont simulées. Les suites E4.1–3 sont conservées. Le test SQL composé utilise réellement PostgreSQL embarqué PGlite et les fonctions applicatives, avec le moteur PDF `pdf-lib` réel. Les octets PDF sont produits et comparés localement ; le Storage est une Map synthétique avec des lignes `storage.objects` synthétiques : **aucune validation Supabase Storage/fournisseur n'est revendiquée**.

Le parcours synthétique couvre création/modification du brouillon, deux conducteurs, véhicule autorisé, 36 h facturées sur deux jours, configuration et aperçu, confirmation, inspection de départ, prolongation à 60 h et recalcul, acompte/dépôt, retour inspecté avec dette conservée, documents historiques inchangés. Cas négatifs : aperçu manquant/obsolète, permis courant invalide, état véhicule interdit, modèle étranger/archivé, rendu et stockage défaillants, réponse finale perdue, droits/versions et refus anonymes/étrangers. Les témoins SQL de compteurs de signatures sont synthétiques ; ils ne prouvent pas le parcours de signature E6.

| Vérification | Résultat / périmètre |
| --- | --- |
| Web/backend Locations, Opérations, Véhicules, Documents et Signatures | **1 365 tests PASS dans 67 fichiers**, après les derniers cas véhicule ; 52 tests ciblés PASS pendant le cycle rouge/vert de cette dernière correction |
| PostgreSQL embarqué, régressions E4.1–3/A1/clients/véhicules/documents et parcours composé | 130 tests PASS, 11 fichiers, dont 20 tests composés ; mocks Storage déclarés |
| PostgreSQL natif 17.11, concurrence pertinente | 5 scénarios PASS : archive avant confirmation, confirmation avant archive, modification de client avant confirmation, ordre inverse et lecture d'aperçu face à modification. Blocages constatés via `pg_blocking_pids` ; la modification client utilise sa RPC authentifiée normale |
| Installation native complète 0036 | Précheck, histoire 36→37, postcheck, invariance des données métier/autorités/politiques et refus de rejeu PASS. Pré/postchecks publics et postcheck privé lié testés, mauvais attendu refusé |
| Navigateur local — état historique avant déblocage | Premier passage : quatre vues FR/AR à 320 et 1440 px, RTL, clavier Tab, noms accessibles, absence de débordement et erreurs JS. **Requalification du dernier état bloquée** : les relances expirent à `Network.enable` avant les assertions applicatives ; ne pas attribuer le premier PASS aux dernières corrections. Véritables composants React ; transport métier simulé, pas shell authentifié ni HTTPS Dev |
| TypeScript et ESLint | TypeScript Web sans émission/incrémental PASS ; TypeScript base et lint dédiés base PASS ; ESLint ciblé sur les 16 fichiers Web E4.4 PASS |
| Diff | `git diff --check` PASS ; aucune compilation du serveur Dev réalisée |
| Conservation | Empreintes E4.1–3 dédiées, migrations 0033/34/35, profil 14 groupes et deux pointeurs Next conservés |

Le navigateur est un Edge Chromium isolé avec profil synthétique et serveur Vite sur loopback ; aucun profil utilisateur ni environnement privé n'est chargé (`envDir:false`). Les expirations CDP répétées persistent avec connexion à la cible puis connexion directe à la page et chargement initial loopback ; leur cause précise n'est pas établie. Elles ne démontrent pas un défaut du code métier. Le premier PASS est conservé sous `.tmp/e44-browser/1796832163591-11036`, avec captures examinées FR desktop et AR mobile ; les résultats ultérieurs en erreur restent distincts et hors Git. Cette vérification ciblée n'est ni une certification WCAG complète ni une acceptation réelle FR/AR/JWT/RLS/HTTPS. Les tests Office natifs/conteneur sont explicitement exclus de cette exécution : leur qualification E5 reste requise.

## Migration forward et artefacts

0036 est nécessaire pour la décision d'archivage, la protection RPC de fraîcheur et la lecture cohérente du parcours. Elle n'est **pas appliquée à Dev**. Installation future distinctement autorisée : 0033 → 0034 → 0035 → 0036, avec versions exactes, pré/postchecks et coordination des flags/application/HTTPS. Le nouveau flag `CONTRATPRO_RENTAL_WORKFLOW_VERIFIED` reste fermé par défaut ; aucun environnement actif n'est modifié.

| Artefact public | SHA-256 |
| --- | --- |
| `supabase/migration-candidates/sql-editor-0036-rental-workflow/20261209003600_rental_workflow.sql` | `7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9` |
| `supabase/verification/stage-e-e4-workflow.readonly.sql` | `2DBD13650BAA3A13DEE5422F59C4682C14F4A1D2B90D61A362FEC9A9B6173D54` |
| `supabase/verification/stage-e-e4-workflow-postcheck.readonly.sql` | `CEF44A1DCDF468EAB558832F0CB711FEB1B6911577C174DE7BF9A6531F9EDDF8` |

Les préconditions vérifient la lignée, les sources attendues et les autorités. Les anciennes fonctions remplacées gardent identité/owner/ACL/configuration ; les triggers privés n'accordent pas de permission métier. Le lecteur public est borné à la session autorisée. Aucun `SELECT *` nécessitant des droits supplémentaires sur les véhicules. Les vérifications publiques ne contiennent pas de liaison privée ; le postcheck de cible doit être lié séparément en privé et exécuté manuellement après autorisation. Il renvoie des états/compteurs/empreintes, pas des identifiants ni le contenu des documents.

0033 conservée : `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925`.

0034 conservée : `789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B`.

0035 conservée : `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525`.

## Fichiers du lot

Application partagée modifiée : `apps/web/src/rentals/{data,handler,messages,page,workspace}.ts[x]`, `rentals/command-result.tsx`, `operations/{client,rental}.tsx`, `documents/{draft-workspace,workspace}.tsx`, `signing/{model,workspace}.ts[x]`. Les corrections E4.1–3 présentes dans ces fichiers sont conservées.

Ajouts : `rentals/workflow.ts`, `rentals/composed-handler.test.ts`, `rentals/composed-workspace.test.tsx`, `documents/composed-ui.test.tsx`, `packages/infrastructure/database/tests/e4-composed.test.ts` et `fixtures/e4-composed.ts`, les trois scripts `scripts/stage-e-grouped/e4-workflow-{artifacts,concurrency,browser}.local.mjs`, 0036 et ses deux SQL publics ci-dessus, ce rapport. Actualisations des quatre références MVP ; aucun test dédié E4.1–3 réécrit. Les fichiers temporaires, captures synthétiques et clusters de test restent hors Git. Aucun paquet ou lockfile ajouté pour l'application.

Reproduction locale : depuis la racine, `node scripts/stage-e-grouped/e4-workflow-artifacts.local.mjs` imprime les empreintes ; `node scripts/stage-e-grouped/e4-workflow-concurrency.local.mjs` utilise uniquement une instance PostgreSQL synthétique loopback et l'arrête ; `node scripts/stage-e-grouped/e4-workflow-browser.local.mjs` utilise Edge installé et le client CDP `ws` déjà disponible dans l'environnement local, sans installation. Ne pas confondre ces outils avec une commande d'activation Dev.

## Dépendances réelles E5/E6 et préparation E4.5

E4.5 n'est pas commencé. Proposition à valider avant exécution :

1. Réconcilier le manifeste des sources/empreintes, les flags et l'historique de migration. Qualifier ensemble la pile 0033–0036 dans une base locale neuve, puis scénarios intégrés et conflits de versions, sans affaiblir les assertions précédentes.
2. Arbitrer le mécanisme opérateur durable des commandes incertaines ; qualifier fermeture complète et récupération privée avant toute transposition réelle. Décider séparément avenant après renouvellement, extension/changement contractuel et nouvelle signature ; conserver l'annexe d'inspection versionnée dans le périmètre.
3. Désigner les ressources minimales E5 : un modèle actif autorisé/versionné avec zones et champs nécessaires, clauses et personnalisation synthétiques FR/AR, polices arabes et moteur PDF/DOCX qualifiés, accès Storage privé normal et quotas autorisés. Sans ces ressources, ne pas déclarer le parcours documentaire réel validé.
4. Désigner les ressources E6 : signataire d'agence déjà autorisé, conducteur/client synthétique contrôlé, parcours agence puis client, canal d'invitation privé approuvé, preuves et PDF final. La présente qualification ne les remplace pas ; aucun envoi ni fournisseur activé ici.
5. Préparer un plan réel séquentiel à autoriser séparément : précheck d'agence/permissions/ressources et fixtures E4 dédiées ; brouillon/deux conducteurs/dates/lieux/prix ; aperçu puis invalidations et refus ; confirmation ; inspection/départ ; prolongation ; paiements/dépôt ; retour avec dette ; rapprochement privé indépendant versions, unicité, inspections, registre et empreintes documentaires. Intercaler les négatifs sous les véritables JWT et les deux langues, sans mutation de fixtures E3.
6. Autorisations séparées pour migration Dev, application/flags/build/relance/HTTPS et chaque enveloppe bornée de fixtures/commandes. Aucun script de cette préparation ne les exécute. Collecter les preuves opérateur et postchecks SQL indépendants, sans imprimer d'identifiants privés ; ne pas clôturer E4 sur les seuls tests locaux.

E5 (PDF/DOCX, personnalisation, Storage), E6 (signature agence puis client, preuves/PDF final), E7 (Email/WhatsApp), E8 (Sheets), E9 (abonnements/quotas/facturation), E10/E11 et tous les autres critères des **14 groupes E0–E11** restent requis. Aucun report implicite, suppression de fonctionnalité ou changement de permission. Aucun effet distant, modification de fixture E3, fournisseur, worker, VPS, commit/push, rebuild/relance/déploiement Dev dans E4.4.

## Verdict historique avant diagnostic ciblé

**E4.4 — qualification locale bloquée sur la requalification navigateur du dernier état.** Les 1 365 tests Web, 130 tests PostgreSQL, cinq scénarios natifs, installation/pré/postchecks, TypeScript, lint et conservation sont PASS. Aucun échec applicatif connu n'est masqué par les expirations du harnais. Pour prononcer `E4.4 LOCAL QUALIFIED`, obtenir un passage reproductible du dernier état FR/AR mobile/desktop, clavier et RTL avec le harnais isolé ou un navigateur local équivalent, sans toucher au Dev. Les tests React simulés ne remplacent pas ce contrôle.

Le critère de récupération durable avant acceptation réelle et les arbitrages documentaires restent ouverts indépendamment de ce blocage local. E4 réel n'est pas clos ; E4.5 n'est pas commencé. Les quatre références MVP renvoient à ce verdict, sans suppression d'historique.


## Résolution ciblée du blocage navigateur — 9 décembre 2026 UTC

### Cause établie et portée

Le timeout n'est pas une absence d'ouverture WebSocket. La reproduction minimale, sans React/Supabase, reçoit HTTP /json/version, Browser.getVersion, Target.createTarget et Target.attachToTarget ; Network.enable n'obtient ensuite aucune réponse. Les journaux stderr jusque-là jetés par le harnais montrent des sorties répétées du processus GPU, code -1073741790 (0xC0000022), puis le fatal « GPU process isn't usable. Goodbye. » et la sortie du navigateur 2147483651. Dans le contexte restreint de commandes, la cible initiale indique pid=0. Cela localise une panne du processus navigateur, antérieure à l'application, et non un défaut prouvé de React, du JSON métier ou du protocole WebSocket.

Comparaison contrôlée : même exécutable Edge, même Node/ws, même commande, nouveau profil synthétique dans la même racine ; exécution hors bac à sable de commandes approuvée par le mécanisme d'autorisation. La cible a un PID renderer, Network.enable répond, navigation HTTP locale 200 et titre synthétique vérifié. Deux reproductions minimales dans ce contexte passent. Le lancement restreint est donc incompatible avec le démarrage GPU/renderer observé sur cette machine. Le contrôle Windows précis provoquant 0xC0000022 n'est pas identifié ; aucune attribution à un pilote, antivirus, politique globale ou défaut Edge général. Le message VBS « LoadEnclaveImageW ... 577 » apparaît également dans le contexte PASS : il ne suffit pas à expliquer le blocage.

Les traces historiques du premier passage ne comportaient ni stderr ni versions. Son succès reste acquis, mais son contexte exact ne peut pas être reconstitué avec certitude. Les anciennes expirations ne sont pas rétroactivement attribuées individuellement à une cause non capturée. Aucun fichier de ces essais n'est supprimé ou remplacé.

### Environnement et commande

- Edge Chromium headless **158.0.4370.61**, protocole CDP 1.3, V8 15.8.13.5, révision 933a6f1fcbadb6aa7d2048f66b7228145e38e68d.
- Node **24.15.0**, bibliothèque WebSocket **ws 8.17.1** déjà installée ; aucun WebDriver et aucune installation/mise à jour. Même navigateur et même méthode CDP que le harnais courant, pas substitution de validation.
- Exécutable : C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe. Le diagnostic enregistre PID, arguments complets, versions, horodatages, stderr et échanges CDP dans chaque nouveau dossier .tmp.
- Paramètres finaux : --headless=new --window-size=1440,1000 --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --no-first-run --no-default-browser-check --disable-background-networking --disable-component-update --disable-sync ; règle DNS bloquant les hôtes sauf localhost/127.0.0.1 ; --remote-debugging-port=0 ; --user-data-dir=<dossier unique .tmp/e44-browser/.../profile> ; URL initiale HTTP loopback.
- Aucun --no-sandbox, désactivation du sandbox GPU, assouplissement TLS, règle système, profil utilisateur ou connexion Dev. Le contexte hôte autorisé est distinct du sandbox interne Edge, qui reste actif.

Le serveur local écoute sur un port éphémère de 127.0.0.1 ; Vite garde envDir:false, le transport métier synthétique existant et le blocage HTTPS CDP. Ressources JavaScript/CSS, polices, arbre accessible et captures chargent dans le navigateur. Les tests ne lisent aucun secret ni session réelle. Une lecture CIM limitée aux processus msedge.exe portant e44-browser ou e44-cdp ne trouve **aucun processus de test résiduel** après qualification. Aucun navigateur personnel n'est arrêté.

### Correction du harnais et cycle de vie

La correction d'exécution consiste à lancer le harnais local dans le contexte autorisé où le navigateur fonctionne, sans modifier son modèle de sécurité. Le harnais conserve maintenant stderr, versions, PID, requêtes/réponses CDP horodatées et empreintes ; une sortie du navigateur rejette immédiatement les commandes en attente au lieu d'attendre un timeout trompeur. Les délais d'activation/navigation ne sont pas augmentés. La reproduction minimale borne chaque commande à cinq secondes, démarrage à quinze secondes et consultation HTTP à trois secondes.

La fermeture envoie Browser.close, ferme le WebSocket et le serveur local et attend le processus propre au test. Edge n'ayant pas toujours terminé dans le délai de fermeture, le fallback termine exclusivement le PID enfant qu'il a créé ; la trace le dit explicitement (SIGTERM), sans prétendre une sortie spontanée. Le contrôle de résidus confirme le nettoyage. Aucun profil ni fichier d'essai n'est supprimé.

Deux sélecteurs des assertions supplémentaires ont été corrigés après échec conservé : lieux lus dans input.value plutôt que textContent ; écritures comptées dans le panneau A1 plutôt que dans toutes les listes ordonnées de la page (qui contient aussi quatre étapes). La trace DOM synthétique prouve deux lignes de registre et les lieux attendus. Aucune assertion initiale désactivée, aucun changement de code métier ou de migration.

### Résultats finaux

| Contrôle | Résultat |
| --- | --- |
| Reproduction minimale, contexte restreint | Échec reproduit avant application, fatal GPU et timeout Network.enable ; trace .tmp/e44-cdp/1796839946005-4692 |
| Reproduction identique, contexte hôte autorisé | PASS : démarrage, WebSocket, création/attachement de cible, Network.enable, navigation locale, titre, fermeture ; traces 1796839992748-5492 et 1796840214642-16008 |
| Requalification finale React | **4/4 PASS**, FR/AR × 320/1440 px ; .tmp/e44-browser/1796840357249-3204/result.json |
| Composition vérifiée dans chaque vue | Deux conducteurs synthétiques, véhicule prévu, deux jours facturés, lieux A1 persistés, deux écritures financières et bouton d'action initialement protégé |
| Assertions initiales préservées | RTL/LTR, absence de débordement, noms des contrôles/arbre accessible, focus réel par Tab, zéro erreur/avertissement console applicatif, captures PNG |
| Régression ciblée du harnais | Syntaxe node --check des deux scripts PASS ; versions et réponses CDP tracées ; rejet sur sortie navigateur et fermeture bornée |
| Intégrité | 875 fichiers application/packages/SQL/pointeurs/profil d'acceptation identiques avant/après le navigateur et identiques au début du diagnostic ; aucun changement source destiné à E4.5 |

Les captures du premier passage et du premier nouveau PASS ont été conservées ; les captures FR desktop et AR mobile ont été examinées visuellement. Les dernières captures utilisent les mêmes sources dont le manifeste avant/après est contrôlé. Les erreurs stderr internes Edge, distinctes de la console applicative, restent dans les traces même en PASS ; elles ne sont ni masquées ni présentées comme une certification du navigateur.

Le rendu React et les interactions clavier sont réels. Le transport métier demeure **explicitement simulé comme dans le harnais initial**, sans remplacement nouveau d'un test réel par un mock. La navigation des quatre vues et les lectures composées ne prétendent pas exécuter dans le navigateur tout le cycle de mutations SQL ; celui-ci est couvert par les tests acquis distincts. Ni acceptation JWT/RLS/HTTPS Dev, ni Storage réel, signature E6, parcours Office E5 ou audit WCAG exhaustif n'est revendiqué.

### Empreintes et fichiers du déblocage

| Artefact | SHA-256 |
| --- | --- |
| Manifeste source final (875 fichiers, JSON UTF-8 terminé par LF) | F0E52D83FBE1B24B3841099D742CC63F684BCF7632101759E2ACF95FF7E592B3 |
| scripts/stage-e-grouped/e4-workflow-browser.local.mjs | 526D642FA1CD45755D50F92FB9F803D31E11FAC5910D9860F2B861180039B454 |
| scripts/stage-e-grouped/e4-cdp-minimal.local.mjs | 693AB10D02D538B45363B17A4997C4B13FBF6406A386D2AA576F823CC9E230A2 |
| 0036, inchangée | 7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9 |

Le manifeste source et les traces restent sous .tmp hors Git, sans identifiants métier privés. Modifications de cette mission : le script navigateur ; ajout du script minimal ; ce rapport et les quatre documents MVP. Les outils d'analyse ponctuels et inventaires restent sous .tmp. Tous les autres fichiers applicatifs, tests acquis, fixtures, migrations 0033–0036, SQL publics et deux pointeurs Next sont inchangés depuis le diagnostic. TypeScript/ESLint Web et PostgreSQL déjà PASS sont conservés sans relance : aucun fichier relevant de ces validations n'a changé. Les scripts MJS font l'objet du contrôle syntaxique ciblé ; git diff --check et conservation sont revérifiés. Aucune suite générale n'est rejouée.

Pour une exécution opérateur future, depuis un PowerShell normal local (hors lanceur restreint de commandes) :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& 'C:/Users/lenovo/AppData/Roaming/npm/node_modules/lean-ctx-bin/bin/lean-ctx.exe' -c 'node scripts/stage-e-grouped/e4-cdp-minimal.local.mjs'
if ($LASTEXITCODE -ne 0) { throw 'Diagnostic CDP local en echec : conserver les traces, ne pas poursuivre.' }
& 'C:/Users/lenovo/AppData/Roaming/npm/node_modules/lean-ctx-bin/bin/lean-ctx.exe' -c 'node scripts/stage-e-grouped/e4-workflow-browser.local.mjs'
if ($LASTEXITCODE -ne 0) { throw 'Qualification navigateur locale en echec : conserver les traces.' }
```

Aucune action opérateur supplémentaire n'est requise pour le PASS acquis. Le contexte restreint reste impropre à ce lancement Edge ; ne pas le contourner par un argument réduisant la sécurité. E4.5 attend une autorisation séparée. Récupération durable des commandes incertaines après fermeture, avenants et dépendances E5/E6 restent des critères réels ouverts décrits plus haut, sans empêcher cette qualification locale explicitement bornée. Aucun effet distant, migration Dev, changement système, dépendance, commit/push, déploiement ou relance Dev. MVP complet et 14 groupes E0–E11 préservés.

**E4.4 LOCAL QUALIFIED**
