# Journal serveur privé des commandes E4 — conception acceptée, variante A qualifiée

## Current — variante A explicitement acceptée et qualifiée localement

Le propriétaire a validé le déchiffrement applicatif hors base et la liaison HMAC vérifiée en T2. Le [rapport d’implémentation](stage-e-e4-private-command-journal-implementation.md) définit le protocole exact, les autorités, les 42 scénarios natifs, les preuves Web/navigateur, la rétention et les prérequis de clés/activation. Les sections initiales ci-dessous sont historiques et ne remettent pas cet arbitrage en attente. Aucun effet distant autorisé ; E4.6 reste non commencée.

## Historical — design stop resolved by explicit variant A approval

## État courant — arbitrages acceptés, arrêt préalable sur le chiffrement

Le propriétaire accepte les principes et autorise l'implémentation/qualification locales, avec inclusion d'A2 et de l'archivage réel, incompatibilités inter-opérateurs par agence/cible/famille, rapprochement d'un initiateur révoqué sans impersonation selon droits existants, rétention terminale de 30 jours, aucune expiration des non-résolus et chiffrement applicatif authentifié supplémentaire. Ces décisions remplacent les options ouvertes correspondantes de la conception initiale conservée ci-dessous.

[L'inventaire préalable et le blocage de frontière cryptographique](stage-e-e4-private-command-journal-implementation.md) constatent qu'un dispatcher SQL ne peut plus lire directement le payload si la clé reste hors base ; le helper AES-GCM Delivery existant impose en outre une expiration incompatible avec les intentions non résolues. Conformément à la clause d'arrêt du propriétaire, aucune implémentation ni migration 0037 n'est commencée avant validation de la variante proposée : déchiffrement serveur hors base et liaison d'admission clair/ciphertext/contexte attestée puis vérifiée dans T2, sans déplacer l'effet métier hors de sa transaction. Cette variante est proposée, pas silencieusement adoptée.

Les sections initiales restent l'historique de conception accepté dans ses principes ; elles ne constituent pas une qualification exécutée. Manifeste historique 84 fichiers, 0033–0036, sources, tests, fixtures et pointeurs Next préservés. Activation Dev bloquée et E4.6 non commencé.


9 décembre 2026 UTC. **Analyse et conception uniquement. Aucune implémentation autorisée.** Le propriétaire accepte E4.5 LOCAL INTEGRATION PASS et choisit l'option 2, journal serveur privé, sans téléchargement manuel obligatoire avant chaque opération. Activation Dev toujours bloquée ; E4.6 non commencé. Ce document propose le contrat à valider avant tout code ou candidat SQL.

## 1. Architecture et périmètre proposés

Le journal conserve l'intention et permet de retrouver son résultat après reconnexion. Il n'exécute ni file d'attente, ni worker, ni paiement fournisseur ; il ne recalcule pas la comptabilité et ne remplace pas les règles Locations, A1, inspections ou Documents. L'exécution reste synchrone, explicitement demandée par l'utilisateur, dans PostgreSQL, via les mécanismes métier existants.

Proposition : **deux transactions distinctes, puis une récupération en lecture**.

1. **T1 — préparer** : authentifier, vérifier le contexte et les droits actuels, valider la forme exacte, enregistrer la commande immuable avec sa clé ; COMMIT sans effet métier.
2. **T2 — exécuter** : après T1 confirmée et une action utilisateur explicite, verrouiller le journal, revérifier droits/prérequis, exécuter les fonctions métier existantes ; effet + reçu métier + résultat final du journal dans **une seule transaction**.
3. **R — retrouver/vérifier** : après toute reconnexion, lister les commandes de l'initiateur dans l'agence courante, puis consulter/réconcilier. Ne jamais exécuter automatiquement une commande à l'ouverture de cette liste.

La commande devient durable **au COMMIT de T1**, pas à l'envoi HTTP, à l'allocation d'un UUID ni au retour visuel d'un formulaire. T2 ne peut exister sans une ligne T1 validée. Une interruption entre T1 et T2 laisse une intention durable sans exécution implicite : c'est un état traité, pas une tâche différée. Une commande préparée peut rester telle quelle jusqu'à une décision humaine.

Périmètre initial recommandé, à confirmer : commandes E4 de création/modification de brouillon, conducteur secondaire, confirmation, annulation, prolongation ; A1 `rental-create`, `locations`, `signer-select`, `payment` (avance, paiement, dépôt entrant/sortant, contre-écriture) ; inspections de départ/retour. Les voies historiques `create`, `start`, `complete` doivent être inventoriées et fermées lorsqu'elles contournent le chemin journalisé/les inspections requises. Leur présence ne doit pas constituer une seconde voie d'exécution.

Le journal ne devient pas implicitement le moteur des previews/rendus/signatures/outbox/Sheets ou de toutes les mutations du SaaS. Ces modules gardent leurs reçus/leases et critères MVP. La configuration A2 de brouillon à réponse inconnue conserve actuellement sa relecture obligatoire ; sa journalisation éventuelle doit être désignée avant implémentation, car elle n'a pas le même contrat de reçu que les commandes E4. Aucun critère de récupération/document/signature hors première tranche n'est déclaré satisfait par ce périmètre.

## 2. Réutilisation et constats dans les sources

| Source inspectée | Contrat existant à conserver |
| --- | --- |
| `apps/web/src/rentals/handler.ts`, `command-arguments.ts` | Origine stricte, session normale, agence canonique, schémas fermés, analyse JSON numérique exacte, versions, flags et réponses métier distinctes |
| `apps/web/src/operations/handler.ts`, `rental-command.ts`, `repository.ts` | Validations A1 et signature HMAC serveur du payload ; aucun secret ou MAC à enregistrer dans le journal |
| 0035, `rental_command_receipts` / `contratpro_rental_command[_result]` | Unicité agence/membre/clé, commande exacte, verrou idempotent, reçu atomique, résultat original ; `not-recorded` n'est pas preuve définitive de non-exécution |
| 0035 et A1 `a1_receipts`, `e43_a1_result` | Reçu lié à agence/acteur/clé, comparaison exacte agence/action/input, permission financière actuelle au rapprochement A1 ; registre append-only et contre-écriture motivée conservés |
| 0034, `contratpro_rental_inspect`, `rental_inspections` | Une ligne immuable par étape, clé/acteur/version location/version véhicule/payload/result ; effet location + véhicule + inspection + audit atomiques |
| 0033 et 0036 | Éligibilité des deux conducteurs, projection courante, modèle actif et aperçu frais ; snapshots et signatures historiques immuables |
| `rentals/command-result.tsx`, `operations/client.tsx` | Commande originale en mémoire, consultation et rejeu explicite, états incertains ; ajouter la découverte serveur sans supprimer ces protections |

Constat important : le lecteur de reçu de cycle de vie 0035 commence par `rental_member`, tandis que l'inspection exige notamment `vehicles.read` et `vehicles.update` lors de l'effet. Un rejeu d'inspection déjà enregistrée retourne son résultat avant de reprendre le chemin d'écriture véhicule. **Le futur journal ne doit pas utiliser ces raccourcis comme preuve que toutes les permissions actuelles de récupération sont satisfaites.** Il lui faut un contrôle explicite, sans effet, de la capacité de l'opération avant de rendre la commande, le résumé ou le résultat. Cela ne constitue pas une modification déjà appliquée aux fonctions qualifiées.

## 3. Modèle de données minimal

Noms indicatifs, aucun DDL exécutable dans cette phase : `app_private.rental_command_journal` et `app_private.rental_command_journal_events`.

| Champ du journal | Rôle et minimisation |
| --- | --- |
| `id` opaque, `agency_id` | Identifiant de découverte ; agence immuable, aucune autorité tirée du seul UUID |
| `initiator_user_id`, `initiator_membership_id` | Utilisateur canonique et membre initiateur dérivés de l'authentification, jamais acceptés librement du navigateur. Pas de JWT, cookie ni mot de passe |
| `request_id` | **Clé métier originale unique** pour l'intention, utilisée aussi par les reçus existants ; pas une seconde clé de comptabilité |
| `command_family`, `command_name`, `format_version` | Enum fermée, version du format d'interprétation ; pas de nom de fonction SQL fourni par l'appelant |
| `target_id` nullable, versions attendues | Cible absente avant création ; version location, révision A1 et version véhicule selon la commande |
| `command_payload` privé, `command_digest` | Une représentation exacte et immuable des arguments métier validés. Digest de la représentation versionnée et du contexte ; pas de snapshot complet du client/contrat |
| `state`, `outcome_code`, `receipt_kind`, référence logique du reçu | Statut final et preuve métier existante ; pas de copie intégrale des registres ou PDF |
| Résultat minimal | ID/référence métier et version/révision/état obtenus nécessaires à la récupération, ou code de refus stable ; pas un détail du contrat devenu obsolète |
| Dates serveur, `state_revision`, `acknowledged_at` | Ordonnancement, contrôle des actions de reprise/abandon, acquittement d'un résultat consulté ; l'horloge client ne fait pas autorité |
| Marque interne d'exécution transactionnelle | Liaison non forgeable à la transaction courante, privée, non visible dans l'API ; jamais un simple GUC fourni par l'appelant |

Contraintes proposées : clé primaire opaque ; unicité `(agency_id, initiator_membership_id, request_id)` ; liaison du membre à la même agence ; références de cible composites par agence ; payload/clé/cible/versions immuables après préparation ; taille bornée par famille et limites actuelles ; aucun `DELETE CASCADE` de journal/reçu parce qu'un utilisateur ou une location est révoqué/archivé. Les alias d'opération qui aboutissent au même effet doivent partager la même clé et le même routage, pas créer deux intentions techniques pour un clic.

Les événements contiennent seulement journal/agence, numéro de séquence, transition, horodatage serveur, acteur autorisé et code stable : préparation, issue, rapprochement, acquittement, abandon et réduction autorisée du payload. Pas de payload, montant, texte de notes, en-tête ou message SQL brut dans les événements. Append-only, index bornés pour pagination. La ligne d'état résume ces événements dans la même transaction ; elle n'est pas un registre financier.

### Exactitude des arguments

Réutiliser `parseExactCommandJson`, les validateurs et encodeurs existants **avant conversion JS des nombres**. Conserver centimes en chaînes lorsqu'exigé, versions entières bornées, timestamps et champs tels que validés. Aucun arrondi, changement de casse ou valeur métier reconstruite à partir du formulaire actuel pendant une reprise. Définir le contrat « identique » comme les arguments métier validés actuellement comparés par les reçus JSONB, et non l'ordre des propriétés HTTP ; le texte canonique exact requis par A1 est fixé et conservé à la préparation. Ce choix doit être explicite dans l'API/tests.

La clé originale est créée une fois pour l'intention avant T1, puis conservée dans la ligne serveur. Le journal a son ID de recherche, mais **ne remplace jamais la clé originale par cet ID**. Si la réponse T1 est perdue et que la mémoire disparaît, la découverte par utilisateur/agence retrouve le journal sans avoir besoin de la clé en navigateur. Une répétition de préparation avec la même clé et le même contenu retourne la même ligne ; même clé/contenu différent = conflit ferme, sans modification du premier contenu.

## 4. États et frontières transactionnelles

États durables proposés :

| État | Signification autoritative | Exécution permise |
| --- | --- | --- |
| `prepared` | Intention durable. Ce statut lu sans verrou ne prouve pas qu'aucune T2 n'est en cours | Seulement après vérification verrouillée et choix explicite, mêmes arguments/clé |
| `confirmed` | Reçu métier correspondant validé avec l'effet, résultat du journal lié à ce reçu | Jamais de nouvel effet ; consulter le résultat original |
| `refused` | Refus métier connu et rollback intégral de la tentative dans sa sous-transaction, code stable conservé | Aucun rejeu de cette intention terminale ; correction éventuelle = nouvelle intention explicitement demandée |
| `verification_required` | Incohérence technique/preuve incomplète identifiée et conservée ; investigation requise | Aucune exécution proposée avant rapprochement autorisé |
| `abandoned` | Abandon explicite verrouillé avant tout effet et avant toute exécution active | Jamais ; tombstone conservé, pas effacement |

« Consultation momentanément indisponible » est un résultat HTTP/transport, pas un nouvel état persistant. « En attente de vérification » est la présentation de `prepared`/verrou occupé/réponse perdue. Aucun état durable `running` n'est inféré d'un timeout. Une exécution en cours est une propriété transitoire de T2 et de son verrou ; elle ne devient pas une lease de worker.

```mermaid
stateDiagram-v2
    [*] --> prepared: COMMIT T1 sans effet métier
    prepared --> confirmed: COMMIT T2 effet + reçu + résultat
    prepared --> refused: rollback sous-transaction métier puis COMMIT refus
    prepared --> abandoned: abandon explicite sous verrou
    prepared --> verification_required: incohérence de preuve
    verification_required --> confirmed: reçu exact retrouvé et contrôlé
    verification_required --> refused: preuve de rollback et refus établie
    verification_required --> abandoned: preuve indépendante + arrêt des voies d'exécution
    note right of prepared
      Crash/rollback T2 : reste prepared
      Verrou occupé : attendre/vérifier, ne pas exécuter
    end note
    note right of verification_required
      Pas de sortie par simple expiration
      Pas de retour automatique à prepared
    end note
```

### T1 : préparation durable sans effet métier

Session/identité/membre/agence courants et permission propre à la famille, forme/tailles/versions syntaxiques ; il ne faut pas confondre cette admission avec l'éligibilité métier finale. Les permis expirés peuvent toujours être présents dans un brouillon. L'allocation du journal ne numérote pas, ne réserve pas de véhicule, ne consomme pas un quota métier de location et n'écrit ni reçu métier ni événement de location.

Une contrainte unique et un verrou déterministe de préparation règlent les doubles appels ; pas de `SELECT` puis insertion non protégée. Les bornes d'abus du journal doivent être propres au journal, sans détourner un quota d'abonnement ni supprimer des intentions non résolues. Propositions de bornes et comportements de saturation à valider, pas nouvelle politique de throttling appliquée.

### T2 : une transaction métier, aucune fenêtre intermédiaire

1. Authentifier et revérifier l'initiateur/agence/permission courants ; lire et verrouiller la ligne du journal avant les verrous métier. Déduire commande/arguments du journal, **pas du formulaire ou d'un payload d'exécution fourni séparément**.
2. Si terminal, restituer le résultat autorisé, sans effet. Si en investigation/abandonné, ne pas exécuter. Si verrou occupé, retour borné « vérification en cours », pas second chemin d'exécution.
3. Établir une marque interne liée à la transaction courante et à cette ligne/clé/digest/acteur. Aucun marqueur global d'agence ne suffit.
4. Dans une sous-transaction : déléguer à la fonction métier existante, qui conserve ses propres reçus/verrous/permissions/gardes 0033–0036. Lire la preuve exacte correspondante : reçu cycle de vie, reçu A1 ou ligne d'inspection. Vérifier cible, acteur, clé, arguments, résultat et versions.
5. Succès : résultat minimal + référence de reçu + état `confirmed` + événement de journal ; effacer la marque interne ; **COMMIT T2**. Aucun retour de succès avant confirmation de ce commit par le chemin de réponse.
6. Refus métier allowlisté : la sous-transaction a annulé **tous** les effets/refus partiels ; enregistrer `refused` et le code stable dans la transaction extérieure, puis COMMIT. Retourner une enveloppe d'issue, **ne pas relancer une exception qui annulerait aussi le journal de refus**.
7. Timeout, connexion perdue, deadlock, sérialisation, erreur inattendue : aucun classement automatique en refus métier. Rollback T2 laisse `prepared`, ou une incohérence détectée sous contrôle entraîne `verification_required`. Une erreur de stockage du résultat/événement doit annuler également l'effet métier. Pas de `catch all` qui ferait COMMIT d'une mutation partielle.

```mermaid
sequenceDiagram
    participant U as Interface authentifiée
    participant H as Handler existant adapté
    participant J as Journal PostgreSQL
    participant M as Moteur métier et reçus existants
    U->>H: Préparer intention / clé originale
    H->>J: T1 vérifier et insérer
    J-->>H: COMMIT T1 / identifiant durable
    H-->>U: Préparation confirmée
    U->>H: Exécuter cette intention explicitement
    H->>J: T2 verrou / droits actuels / arguments persistés
    J->>M: Même transaction, mêmes fonctions métier
    M-->>J: Effet et reçu atomiques ou refus avec rollback
    J-->>H: COMMIT T2 / issue liée à sa preuve
    H-->>U: Issue autoritative ou réponse perdue
    U->>H: Après reconnexion : mes commandes de cette agence
    H->>J: Consultation / rapprochement sans exécution
    J-->>U: Issue autorisée ou vérification nécessaire
```

**A1/HMAC :** le handler conserve son secret serveur normal et signe le texte A1 exact préparé, après accès autorisé. Le SQL revalide l'identité/contexte, la liaison texte/digest/commande et le MAC via la fonction A1 existante. Ni secret, ni MAC, ni JWT dans le journal. L'exécution ne doit pas contourner cette passerelle en appelant une branche financière privilégiée depuis un nouveau rôle. Les chemins cycles de vie/inspection gardent leur identité JWT réelle, pas un service role fabriquant l'acteur.

### Empêcher le contournement par les anciens chemins

Une table de journal et deux nouveaux handlers ne suffisent pas. La future 0037 doit poser une garde sur **toutes les entrées SQL d'écriture couvertes**, y compris anciennes RPC accessibles directement et aliases : intention déjà validée + liaison d'exécution privée à la transaction courante + acteur/agence/clé/arguments exacts, ou refus sans effet. Le dispatcher peut alors appeler les mêmes implémentations, sans second moteur.

La marque interne proposée est stockée dans la ligne privée et liée à l'identifiant de transaction PostgreSQL courant ; seuls les fonctions/owners internes bornés peuvent l'écrire. Une contrainte différée/invariant de fin de transaction doit empêcher le commit d'une marque active. Elle est invisible comme autorité réutilisable après rollback/COMMIT. **Un simple `set_config` fourni par un client, un champ `journalId` ou le fait d'être membre de l'agence ne constitue pas cette autorité.** L'API d'exécution doit être l'unique moyen autorisé d'établir cette marque.

La technique exacte de garde/ownership est un point de qualification 17.11 avant admission du candidat, pas une garantie démontrée dans cette conception. Préserver l'ordre de verrous : préparation/ligne journal → verrous idempotents et location/véhicule/projection existants ; aucune ancienne branche ne doit d'abord verrouiller une location puis demander le journal dans l'ordre inverse. Pas de rôle accessible en `SET ROLE`, pas de BYPASSRLS, pas de CREATE durable sur schéma.

Compatibilité : les reçus historiques ne sont ni réécrits ni transformés en intentions fabriquées. Leurs consultations/rejeux historiques sans nouvel effet doivent être analysés séparément sous droits actuels ; une clé nouvelle ne doit jamais accéder à un moteur legacy non journalisé. Une ancienne version de l'application pourra être refusée par la nouvelle garde : activation coordonnée et suspension des écritures, pas rollback E3 supposé compatible. Les commandes déjà incertaines **avant** activation du journal ne deviennent pas récupérables par magie ; rapprochement indépendant, sans recréer une intention après coup.

## 5. Réconciliation et réponses perdues

| Incident | Résultat sûr proposé |
| --- | --- |
| Perte avant arrivée de T1 | Aucun effet métier possible, car T2 n'est pas envoyée sans préparation confirmée. Consultation serveur puis nouvelle préparation explicite si nécessaire, sans prétendre déduire d'une seule liste vide l'absence d'une T1 encore en vol |
| Perte pendant/après COMMIT T1 | La ligne existe ou la transaction est encore en cours/annulée. Lister par initiateur/agence et consulter ; même clé retrouvée si encore connue. Ne pas exécuter une nouvelle intention pour remplacer une réponse T1 perdue |
| Fermeture entre T1 et T2 | Retrouver `prepared` après reconnexion ; consultation seulement. L'utilisateur peut choisir la même intention pour exécution ou l'abandonner après vérification |
| Perte avant COMMIT T2 / crash serveur | Soit rollback complet et intention conservée, soit T2 encore active. Lecture non verrouillée `prepared` ne suffit pas ; ne pas générer un nouveau paiement |
| Perte après COMMIT T2 | Effet, reçu et journal `confirmed` existent ensemble. Restituer le résultat original, éventuellement plus ancien que le détail courant ; afficher séparément l'état actuel après relecture |
| Deux exécutions/reprises concurrentes | Même ligne verrouillée ; une seule délégation métier. Le second attend dans une borne ou reçoit « vérification en cours », puis lit l'issue ; jamais un second effet |
| Reçu absent | Ne jamais conclure à une non-exécution sur cette seule observation. Sous verrou exclusif du journal, vérifier l'absence d'exécution en cours, l'invariant de toutes les voies couvertes et la preuve propre à chaque famille. Tout doute = investigation, pas rejeu |
| Journal terminal et reçu absent/discordant | Incohérence, alerte assainie et blocage d'exécution ; ne pas reconstruire le reçu depuis des données métier ressemblantes |
| Formulaire, compte, appareil ou agence changés | Recherche serveur propre au contexte courant ; aucune requête capturée automatiquement sous le nouveau contexte. Retour à l'agence d'origine avec droits actuels pour récupérer |

Pour constater l'absence d'effet d'une intention, l'information utile n'est pas « pas de reçu », mais **journal durable connu + verrou obtenu + exclusion des exécutions concurrentes + gardes de tous les chemins + atomicité des écritures**. Ce constat ne vaut qu'à sa frontière transactionnelle. Si un utilisateur demande un abandon, le marquer terminal sous ce même verrou empêche qu'une requête d'exécution retardée puisse ensuite agir. Aucun abandon par simple âge de commande.

### Découverte sans clé originale et prévention d'une nouvelle intention accidentelle

Liste serveur paginée des commandes non acquittées/non résolues de l'utilisateur dans l'agence sélectionnée, complétée d'un historique borné des résultats ; recherche de cible et curseur stable, pas uniquement une fenêtre « dernières 24 h » qui ferait disparaître les incidents anciens. Un changement d'appareil retrouve les mêmes lignes sans identifiant en localStorage. Afficher aussi les confirmations récentes quand une réponse a pu être perdue.

Proposition UX à valider : une seule intention non résolue/non acquittée par initiateur, agence, cible et famille sensible ; pour la création sans cible, une portée de formulaire/module à définir. À la tentative d'une nouvelle préparation dans cette portée, proposer de consulter l'intention existante plutôt que d'en créer une autre. Verrou/contrainte côté SQL, pas déduplication d'un montant ou d'un hash de payload : deux paiements identiques peuvent être légitimes. Un résultat terminal consulté/acquitté permet une nouvelle intention **explicitement demandée**, avec version/révision courante.

Ce mécanisme ne promet pas de deviner que deux intentions distinctes de deux utilisateurs représentent le même paiement réel : versions, règles financières et confirmation humaine restent requises. L'idempotence garantit une absence de double effet **pour la même intention**, pas l'identité sémantique de toutes les nouvelles clés. Les reçus n'expirent pas pour autoriser à réutiliser une clé ancienne.

## 6. Sécurité, confidentialité et permissions

Appliquer la revue de sécurité aux frontières navigateur→handler→RPC→journal→métier→sauvegarde. Menaces : IDOR inter-agences, fuite après changement de compte, répétition/altération de clé, droit financier révoqué, faux marqueur d'exécution, saturation de préparations, journal contenant des secrets, purge d'une preuve non résolue.

- Tables en schéma privé, RLS activée/forcée, aucun SELECT/INSERT/UPDATE/DELETE direct à `anon`, `authenticated` ou `service_role`. Les RPC de liste/détail rendent des projections allowlistées et paginées, pas les tables.
- Authentification normale ; utilisateur canonique actif, membre initiateur actif et même agence ; contexte dérivé côté serveur et refait en SQL. Les UUID ne sont pas des capacités d'accès. Les contraintes portent l'agence même si l'ID est globalement unique.
- **Récupération par l'initiateur uniquement dans la première tranche**, avec permission actuelle propre à la commande. Owner d'agence ou autre employé ne reçoit pas automatiquement son payload ou son résultat. Changement/recréation de membership ne réattribue pas les anciennes intentions silencieusement.
- Réutiliser les prédicats existants : membre Locations pour commandes couvertes, A1 et ses capacités ; paiement exige Owner ou `rentals.payments` ; inspection exige aussi les droits véhicule read/update existants. Ne pas appeler une fonction à effets pour tester les droits. Permission actuelle ≠ réévaluation de la licence passée pour consulter un résultat déjà validé ; état métier peut avoir évolué sans effacer la preuve historique.
- Permission/membership révoqué : aucune liste, détail, payload ou résultat retourné ; aucune exécution. Journal conservé. Les commandes d'un autre contexte sont absentes ou génériquement inaccessibles, sans révélations d'effectif/horodatage/code métier.
- Un dispositif de résolution par responsable pour un initiateur définitivement révoqué est **un arbitrage résiduel**. Pas de pouvoir global implicite, service role ou passage de l'ID de l'ancien membre au moteur. Si approuvé, métadonnées et rapprochement privilégié bornés et audités ; exécution sous l'identité d'autrui interdite. Une nouvelle commande par un autre acteur nécessite une intention et une autorisation propres, sans effacer l'ancienne incertitude.
- JSON financier/notes d'inspection et identifiants privés ne sont pas du contenu public. Aucun nom complet/numéro de permis/document/contrat PDF ou snapshot client dupliqué sans besoin dans le journal. Notes/référence déjà admises sont conservées une seule fois comme arguments nécessaires, bornées ; pas d'ajout de donnée bancaire. Aucun en-tête, cookie, JWT, token, secret HMAC, clé fournisseur, mot de passe, MAC ou trace SQL brute.
- Pas de contenu sensible dans localStorage, IndexedDB, sessionStorage persistant, URL, cache navigateur, analytics ou logs. Le navigateur affiche en mémoire les seules données autorisées. Réponses `private, no-store`, origine/CSRF, cookies et headers existants maintenus ; pas de nouveau flux d'authentification.
- RPC/owners minimaux, search_path fixé, commandes allowlistées et requêtes paramétrées ; aucun nom de fonction SQL arbitraire/dynamic dispatch fourni par l'utilisateur. ACL effectives, héritages, chemins publics alternatifs et RLS sont des critères bloquants de qualification.
- TLS existant, protection au repos des disques et sauvegardes à vérifier avant activation. Le schéma privé ne chiffre pas à lui seul les JSON contre un administrateur SQL autorisé. Ne pas prétendre que RLS cache le journal à `postgres` ; accès opérateur privilégié limité/justifié, résultats assainis. Le chiffrement applicatif par champ avec gestion de clés distincte serait une décision supplémentaire, pas un secret stocké dans le journal.

## 7. Interface et contrat de récupération FR/AR

Intégration proposée dans le détail de location et une entrée « Mes opérations à vérifier » dans l'agence courante ; création retrouvable avant d'avoir un ID de location. Pas de refonte du dashboard. Aucun numéro/compteur d'une autre agence ou d'un autre acteur affiché.

Actions logiques, à ajouter aux handlers existants avec un service partagé, noms indicatifs : `journal-prepare`, `journal-list`, `journal-status`, `journal-execute`, `journal-abandon`, `journal-acknowledge`. Aucune d'elles n'accepte un `initiator_user_id` ou un secret venant du navigateur. Exécution ne reçoit que l'identité du journal et une révision attendue ; la charge métier provient de T1. Pas de paiement ou d'exécution à la consultation/liste/connexion.

| Issue UI | FR proposé | AR proposé |
| --- | --- | --- |
| Confirmation autoritative | Opération confirmée. Consultez le résultat enregistré. | تم تأكيد العملية. اطّلع على النتيجة المسجلة. |
| Refus métier validé | Opération refusée. Aucune modification de cette tentative n'a été validée. | رُفضت العملية. لم يُعتمد أي تعديل من هذه المحاولة. |
| Intention préparée / attente | Opération enregistrée. Vérifiez son état avant toute nouvelle tentative. | تم تسجيل العملية. تحقّق من حالتها قبل أي محاولة جديدة. |
| Investigation | Le résultat reste indéterminé. Ne saisissez pas une nouvelle opération pour la remplacer. | ما زالت النتيجة غير محسومة. لا تُدخل عملية جديدة بدلًا منها. |
| Consultation impossible | La vérification est momentanément indisponible. L'opération reste à vérifier. | التحقّق غير متاح مؤقتًا. لا تزال العملية بحاجة إلى التحقّق. |

Les messages sont des propositions à qualifier avec les composants réels, RTL, clavier, focus et annonces de statut. Montrer séparément le résultat original et l'état actuel rechargé. Si une confirmation est prouvée mais la relecture du détail échoue, ne pas reclasser la mutation en échec et ne pas proposer un nouveau paiement. Une permission refusée n'est ni un succès ni une suppression de journal.

Après préparation confirmée, l'action initiale normale de l'utilisateur peut poursuivre la même intention synchroniquement ; en revanche **après réponse perdue/reconnexion**, seulement consulter puis offrir « exécuter cette intention préparée » si l'état verrouillé et les droits le permettent. Récupération d'une intention préparée exige une revue explicite des arguments/versions ; jamais un bouton de rejeu modifiant date/montant/version à l'insu de l'utilisateur. Refus terminal : correction volontaire dans un nouveau formulaire/une nouvelle intention, jamais « repayer automatiquement ».

## 8. Rétention proposée — arbitrage avant application

| Catégorie | Proposition à valider |
| --- | --- |
| `prepared` ou `verification_required` non résolu | **Aucune suppression ni expiration automatique**, quel que soit l'âge. Signalement d'ancienneté et parcours d'examen ; pas de résolution présumée par délai |
| Commande confirmée/refusée/abandonnée | Payload complet proposé conservé **30 jours après résolution** pour le support, puis réduction au minimum, sous contrôle et sans enlever la preuve métier. Délai proposé, non règle appliquée |
| Clé/digest/identité minimale/statut/référence de reçu | Tombstone conservé au moins aussi longtemps que les mécanismes de reçus et possibilités de rejeu ; pas de TTL qui autoriserait un nouvel effet avec la même clé. Durée exacte et base de traçabilité à arbitrer |
| Événements de journal | Métadonnées minimales, politique alignée avec audit/traçabilité existants ; ne pas confondre délai de payload support avec conservation comptable/documentaire |
| Sauvegardes, exports support | Accès privé et protection au repos ; cycle de rétention/restauration à documenter, sans prétendre effacer rétroactivement un backup. La restauration doit maintenir tombstones/reçus et ne pas ressusciter une commande purgée en intention exécutable |

Nettoyage sans worker nouveau : procédure de maintenance privée **explicitement déclenchée**, bornée, auditée, examinant les lignes sous verrou (`skip locked` uniquement pour nettoyer des lignes admissibles, jamais pour exécuter une commande). Aucun nettoyage à la lecture. Autorité interne limitée à la réduction de champs terminaux ; reçus métier/inspections/écritures/documents/signatures non modifiables. La liste UI est paginée, mais les incidents anciens restent retrouvables et ne disparaissent pas par fenêtre temporelle.

Après réduction du payload : résultat minimal et preuve restent consultables sous droits actuels ; aucune exécution/reconstruction possible depuis cette ligne terminale. Si preuve manquante ou incohérente, bloquer la réduction et l'exécution, conserver l'incident. Les notes nécessaires d'une commande non résolue ne sont pas supprimées pour atteindre un quota de disque. Saturation : bloquer les **nouvelles préparations** avec message explicite et préserver la consultation/réconciliation des existantes ; bornes à valider avant mise en œuvre.

## 9. Migration forward et impact MVP

L'inventaire local ne contient pas de 0037. La prochaine proposition serait **0037 après 0036**, sous réserve de vérifier la lignée au moment de sa préparation. **Aucun fichier SQL 0037 n'est créé ici.** Les octets 0033–0036 restent inchangés :

| Version | SHA-256 conservé |
| --- | --- |
| 0033 | `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925` |
| 0034 | `789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B` |
| 0035 | `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525` |
| 0036 | `7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9` |

0037 devrait ajouter tables/index/RLS/RPC privées bornées, admission/guardes de toutes les voies couvertes, linkage atomique aux reçus existants, invariants de commit et pré/postchecks indépendants. Modification de sources des fonctions courantes via cette migration forward seulement, avec source pins 0036 et propriété/ACL revues ; aucune retouche des anciens fichiers. Pas de copie/import automatique des anciens effets, pas de modification de lignes métier ou de reçus historiques à l'installation. Les hashes de fonctions post-0037 et le postcheck intégré devront évoluer dans de **nouveaux** artefacts, sans réécrire la preuve E4.5 12/12.

La sécurité interne requiert des droits techniques minimaux nouveaux sur les seules tables/fonctions du journal ; ils devront être détaillés et qualifiés, pas confondus avec une nouvelle permission métier ou un élargissement de rôle d'agence. La conception n'approuve pas par avance un rôle superuser, héritage, service role ou grant général.

Les gardes métier, versions, numérotation, caution, contre-écritures, inspection/occupation, licence, aperçu, événements existants et archives restent autoritatifs. Aucun avenant automatique ou nouvelle obligation de signature. Les arbitrages renouvellement/prolongation/avenant/nouvelle signature et annexe versionnée d'inspection restent ouverts dans E5/E6. Les 14 groupes E0–E11 et le MVP complet sont conservés. Les prérequis E4 de build/bascule/HTTPS, sauvegarde et parité managée ne sont pas résolus par ce design.

## 10. Matrice de qualification future

**Aucun test nouveau du journal n'est exécuté ni déclaré PASS : le journal n'existe pas encore.** Les résultats acquis E4.5 restent 2 506 Web/backend, 860 base, 14 opérations, intégré 12/12 et concurrence 5/5 ; preuve navigateur E4.4 conservée. Une nouvelle sélection future distinguera ces résultats des tests du journal, sans addition de suites recouvrantes.

| Scénario à exécuter après validation/implémentation | Assertions indispensables |
| --- | --- |
| Perte avant T1, pendant insertion, après COMMIT T1 | Aucun effet métier avant intention durable ; découverte même utilisateur/agence sans clé locale ; même clé identique donne une ligne, contenu divergent refusé |
| T1 en vol puis fermeture et nouvelle préparation concurrente | Pas de double intention active silencieuse dans la portée approuvée ; résolution par la contrainte/verrou, pas délai arbitraire |
| T1 validée sans exécution, serveur arrêté/redémarré | Intention retrouvée, zéro effet différé ; aucun worker ni exécution à la liste |
| Perte T2 avant réception, pendant effet, après reçu avant COMMIT, après COMMIT | Journal/effet/reçu tous validés ou effet/reçu annulés et intention préservée ; jamais succès non confirmé ou effet orphelin |
| Crash/erreur d'écriture journal après mutation métier | Rollback intégral métier/inspection/registre/document/events ; pas de COMMIT de succès partiel |
| Refus permis/calendrier/modèle/version/quota | Code allowlisté, sous-transaction annulée, refus durable validé ; pas de numéro/inspection/écriture partiels ; correction ultérieure intention distincte explicite |
| Deux exécutions et deux consultations concurrentes | Une délégation métier et un reçu, état stable ; attente bornée et pas de seconde voie ; ordre des verrous sans cycle nouveau |
| Rejeu même clé/même payload ou incompatible | Résultat original à droits actuels pour le même contenu ; conflit ferme si cible/version/montant/notes/étape changent ; pas de nouvelle clé automatique |
| Lecture sans reçu pendant T2 active | « En attente de vérification » ; aucun faux refus/non-exécution, aucun nouveau paiement proposé |
| Reçu exact retrouvé / reçu discordant ou manquant en état terminal | Lien complet clé/acteur/agence/arguments/versions ; anomalie bloque exécution/nettoyage et produit alerte assainie |
| Abandon et exécution retardée concurrents | Verrou tranche ; soit effet confirmé, soit abandon terminal empêchant l'effet ; jamais les deux |
| F5, onglet fermé, navigateur fermé, reboot, autre appareil | Retrouver par liste serveur après auth, aucune donnée sensible persistée navigateur ; pas besoin d'export JSON ni de mémoire React antérieure |
| Autre compte, agence, ID deviné, membership recréé/révoqué | Aucune fuite ni exécution ; permission courante vérifiée avant même le résultat terminal ; pas de réattribution implicite |
| Droit financier/véhicule révoqué | Consultation/récupération refusée conformément au contrat ; reçu existant n'est pas une élévation ; journal conservé |
| Paiement, avance, dépôt entrant/sortant, contre-écriture | Même clé, reçu A1 original, révision exacte, registre unique, bornes et motif conservés ; une seule contre-écriture ; pas de second calcul comptable |
| Création, modification, conducteur, confirmation, annulation, prolongation | Reçu original et version attendue ; numérotation unique, recalcul exact et guards 0033–0036 conservés |
| Départ et retour inspectés | Même ligne immuable de preuve, version véhicule/location, kilométrage, occupation, audit atomiques ; aucun `start`/`complete` legacy contournant l'inspection |
| Appel direct anciennes RPC / faux GUC / faux journalId / appel anonyme/service role | Aucun effet nouveau sans intention durable et exécution autorisée ; garde non forgeable ; aucun grant technique exploitable comme rôle métier |
| A1 signé et mauvaise liaison de texte/clé/digest | HMAC existant conservé, pas de MAC/secret stocké ; aucune branche financière privilégiée alternative |
| Signature/contrat/inspection historiques et événements outbox/Sheets | Aucune réécriture/double événement de l'effet ; aucun fournisseur exécuté dans les tests locaux ; rôles des événements existants inchangés |
| Rétention, nettoyage concurrent, unresolved ancien, clé purgée, restauration | Jamais de perte d'incertitude, de suppression du reçu ou de résurrection exécutable ; conflits sur anciennes clés persistants ; pas de nettoyage à la lecture |
| FR/AR, RTL, clavier, lecteur accessible | Messages distingués, focus/annonces, résultat original vs actuel, absence de succès trompeur et de paiement de remplacement automatique |
| Saturation et pagination | Tailles bornées, aucun incident ancien inaccessible, accès aux existants maintenu ; aucun log sensible ni acquisition de permissions |

Approche future : tests de frontières JSON/handlers/composants réels, PostgreSQL embarqué pour les scénarios métier, PostgreSQL natif 17.11 pour COMMIT/rollback/crash/concurrence/ownership/ACL/RLS et gardes, navigateur isolé FR/AR pour fermetures/reconnexion et absence de stockage sensible. Reconnexion depuis un autre appareil = deux profils de navigateur indépendants et même utilisateur synthétique ; la qualification JWT managée réelle reste distincte et séparément autorisée. Aucun faux « exactement une fois » fournisseur : ce journal est limité aux effets transactionnels PostgreSQL couverts.

## 11. Décisions résiduelles et admission

L'option serveur est acquise ; les choix suivants restent à valider avec la conception :

1. **Périmètre de première tranche** : toutes les écritures E4 listées, y compris inspections et création A1 ; inclusion ou non de configuration A2/archivage dans cette même tranche, avec preuve dédiée si retenus.
2. **Visibilité** : initiateur seul recommandé ; si initiateur révoqué, qui peut examiner/résoudre les métadonnées, sous quelle autorité explicite, sans exécuter à sa place ?
3. **Prévention des doublons d'intention** : restriction proposée par initiateur/agence/cible/famille jusqu'à résolution/acquittement, et portée des créations sans cible. Impact sur les formulaires simultanés à accepter, pas à imposer silencieusement.
4. **Rétention** : proposition de payload terminal 30 jours, réduction des résultats et événements, conservation des tombstones alignée aux reçus ; incidents non résolus sans expiration. Désigner responsable/autorisation de maintenance privée et cycle de sauvegarde.
5. **Traitement d'une intention ancienne jamais exécutée** : revue explicite + versions originales inchangées recommandées ; si les conditions ont changé, refus puis nouvelle intention volontaire. Jamais exécuter automatiquement une intention ancienne à la connexion.
6. **Confidentialité au repos** : confirmer les protections de disque/backups et l'accès opérateur ; décider si un chiffrement applicatif séparé est exigé avant admission, avec modèle de clés à concevoir dans ce cas.

Après validation seulement : spécification détaillée des capacités/ACL et contrat d'erreurs par famille, tests rouges, candidat forward 0037 et contrôles indépendants, intégration progressive des vrais formulaires et qualification locale. Aucune activation Dev, compilation, relance, fixture distante, fournisseur, worker, commit/push ou E4.6. Pas de nouveau verdict de qualification du journal tant qu'il n'est pas implémenté et testé.

Le manifeste Git **historique de 84 fichiers** reste inchangé et vérifiable : SHA-256 `DA6FFF29BAC5ECB5FC5FA4ED7F0F89A40A4BB1C87C44787E6B7E104AF835BE1F`. Ce document de conception est un ajout hors de ce manifeste historique ; ne pas le régénérer silencieusement pour l'y inclure. HEAD E3 et index conservés. Les suites acquises ne sont pas rejouées pour une conception documentaire.

**CONCEPTION PROPOSÉE — VALIDATION REQUISE AVANT IMPLÉMENTATION.**
