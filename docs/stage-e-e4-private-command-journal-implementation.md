# Journal serveur privé — variante A : qualification locale

## Current — 9 décembre 2026 UTC — variante A implémentée et qualifiée localement

La validation explicite de la variante A lève l'arrêt de conception historique conservé plus bas. **PRIVATE COMMAND JOURNAL LOCAL QUALIFIED**, dans les limites locales décrites ici. Ce verdict n'autorise ni activation Dev, ni migration distante, ni clé réelle, ni E4.6. Les acquis E4.1–E4.5 et les 14 groupes E0–E11 restent intégralement requis.

### Protocole exact et autorités

T1 persiste une intention et son enveloppe, sans effet métier. Le serveur authentifié valide d'abord les entrées avec les validateurs existants, fixe la clé originale et chiffre une représentation JSON canonique versionnée : clés d'objets triées, chaînes inchangées, nombres entiers sûrs uniquement, objets simples ou issus du parseur exact, limite 131072 octets. Aucune conversion monétaire supplémentaire. Le format journal est distinct de Delivery, dont le helper et son expiration restent inchangés.

AES-256-GCM utilise une clé de 32 octets hors PostgreSQL, un nonce aléatoire de 12 octets, un tag de 16 octets et l'AAD UTF-8 `CPJ1|payload|B`. B est la concaténation séparée par |, dans cet ordre : id d'intention, agencyId, userId canonique, memberId, requestId, kind, family, targetId, vehicleId, startsAt, endsAt, formatVersion=1, encryptionKeyId, attestationKeyId d'admission, commandDigest. Les quatre valeurs nullables valent le caractère - ; les champs de contexte refusent séparateurs et contrôles. Les UUID, types, familles, portées et formats sont aussi vérifiés en SQL.

commandDigest = SHA-256 du JSON canonique UTF-8. envelopeDigest = SHA-256 de la concaténation UTF-8 `1|keyId|nonceBase64|tagBase64|ciphertextBase64`. L'attestation HMAC-SHA-256 couvre exactement `CPJ1|purpose|B|envelopeDigest|signingKeyId|revision|validUntilEpochSeconds`. purpose vaut prepare, execute ou resolve ; T1 utilise la révision 0, T2/rapprochement la révision verrouillée. L'application émet une validité de 120 secondes ; SQL refuse les attestations expirées ou à plus de 180 secondes. Cette courte validité n'expire **ni l'intention ni son ciphertext**. Une nouvelle attestation de la même intention peut être émise après relecture/déchiffrement autorisés, sans nouvelle clé métier.

Le vérificateur PostgreSQL emploie la primitive standard [pgcrypto hmac(bytea,bytea,text)](https://www.postgresql.org/docs/17/pgcrypto.html), avec SHA-256 et comparaison des 32 octets. La clé d'attestation est distincte de toutes les clés de chiffrement. La table privée des clés d'attestation est vide après installation : sans provisionnement séparément autorisé, l'admission est fermée. La migration exige pgcrypto/hmac dans le schéma extensions ; elle **n'installe aucune extension**. L'essai local installe l'extension déjà disponible uniquement dans son nouveau cluster jetable. La disponibilité et les ACL exactes du projet Supabase cible ne sont pas inférées de cet essai.

Le serveur devient l'autorité cryptographique explicitement acceptée. Il relit le matériel persistant avec le JWT courant, vérifie l'agence/l'initiateur, l'empreinte d'enveloppe et l'AEAD, puis reconstruit T2 exclusivement depuis le clair déchiffré. L'endpoint de reprise accepte seulement un identifiant d'intention, jamais un nouveau formulaire ou payload. Aucun MAC A1 n'est conservé dans T1 ; il est recréé en mémoire pour l'appel existant strictement lié aux arguments déchiffrés.

PostgreSQL reste l'autorité métier : identité et membre actifs, agence, permissions actuelles et verrous avant effet. La marque d'exécution est l'identifiant de transaction xid8 dans la ligne verrouillée, pas un GUC forgeable. Un trigger différé interdit son commit sans issue finalisée. Les RPC existantes continuent d'effectuer les effets ; leurs voies publiques couvertes exigent cette marque. Les ACL/propriétaires/configurations existants et les appartenances de rôles sont conservés. Le pont SECURITY DEFINER privé vers A1 vérifie à nouveau le contexte, la marque et le MAC existant, puis le reçu exact ; il ne donne pas au writer Locations accès aux reçus A1 ou à sa clé.

Une compromission du serveur permettrait de lire les commandes accessibles avec ses clés et de fabriquer des attestations : l'attestation ne protège pas contre son émetteur compromis. Elle ne donne pas de service_role, d'impersonation ou d'autorité métier générale : les droits courants du JWT restent vérifiés en base. Un administrateur PostgreSQL compromis peut déjà modifier les données métier ; ce dispositif ne prétend pas protéger contre lui. Le chiffrement du journal ne supprime pas les données nécessaires des tables métier et des reçus historiques. Les paramètres SQL en clair pendant T2 ne doivent pas être capturés par les logs/APM.

### Couverture et résultats

| Partie | Résultat exécuté |
| --- | --- |
| Régressions Web Locations/A1/Documents/Delivery | 1302 PASS, 4 tests conditionnels ignorés par leur configuration existante, 58 fichiers PASS et deux suites conditionnelles ignorées. Aucun nouveau skip ajouté. |
| Passage ciblé final | 96 PASS dans 9 fichiers ; recouvre les résultats précédents, ne pas additionner. Crypto, service, transport, endpoint, React FR/AR et régressions handlers. |
| PostgreSQL 17.11 natif | 42 scénarios PASS ; installation 0033→0037, garde d'historique exact, pins source, refus de réapplication, aucun effet métier à l'installation, ACL/propriétaires/configurations/appartenances existantes conservés, zéro clé incorporée. |
| Postcheck indépendant | 12/12 PASS en READ ONLY avec ROLLBACK : autorités, ACL, RLS forcée, extension, absence de marque pendante et politique de rétention. |
| Navigateur final | FR/AR × 320/1440 : 4/4 PASS, RTL, clavier, noms accessibles, absence de débordement/erreurs applicatives, parcours composé initial conservé. |
| Fermeture complète | Processus Edge de test fermé, profil neuf et processus neuf : découverte serveur de l'intention préparée, zéro exécution automatique. Transport HTTP local explicitement simulé. |
| Qualité | TypeScript, ESLint des modules concernés et git diff --check PASS ; contrôle par mutation de la garde envelopeDigest détecté, restauration octet pour octet. |

Les scénarios natifs couvrent création simple et A1, mise à jour brouillon, conducteur secondaire ajout/retrait, lieux, signataire, A2 select/draft-configure, confirmation, annulation, prolongation, inspections départ/retour, paiement/acompte/caution entrée/sortie/contrepassation et archivage/désarchivage. Les preuves incluent refus de clair/ciphertext/nonce/tag/cible/type substitués, MAC forgé ou d'une autre intention, révision et validité incompatibles, même clé/contenu différent et appels legacy/A1/A2/Archive/GUC forgé. La perte de réponse T1 conserve la **première** identité/enveloppe ; le serveur peut rechiffrer le même contenu pour retrouver cette intention, sans remplacement de ses octets persistés.

Concurrence native : deux connexions sur la même intention, résolution concurrente refusée comme pending-verification sous le verrou T2, deux ordres révocation↔T2 effectivement bloquants, conflits inter-opérateurs cible/famille et réservations véhicule/période, période indépendante admise. Les fonctions métier gardent leurs verrouillages existants ; aucun verrou persistant global d'agence n'est ajouté par le journal. Le retour physique reste admis pendant une finance préparée compatible, avec ledger inchangé. Une réponse T2 ignorée puis un nouvel appel explicite retrouve le résultat sans double effet. La terminaison du **seul backend de test identifié**, après effet/reçu/issue non commités, annule les trois : intention préparée, zéro reçu Archive et zéro marque Archive pour cette cible.

Révocation : identité désactivée ou membre révoqué ne peut ni exécuter ni récupérer le matériel ; retrait rentals.payments masque les intentions financières et refuse le déchiffrement/exécution. Un opérateur actuellement titulaire de agency.manage, avec les droits de famille requis, peut découvrir/rapprocher les intentions étrangères à son utilisateur dans sa propre agence, sans exécuter à la place de l'initiateur. Le résultat de rapprochement sans effet est abandonné sous verrou seulement si aucun chemin T2 concurrent ne peut agir et si aucun reçu ne contredit ce constat. Un reçu contradictoire entraîne verification_required, jamais une affirmation de non-exécution ; ce cas reste réservé au rapprochement indépendant, sans nouvelle création/rejeu automatique.

Rétention : seul le ciphertext terminal de plus de 30 jours est purgeable, par fonction privée bornée réservée à l'administration ; aucun worker ajouté. Identité, clé métier, nonce, digests, résultat minimal, événements et reçus restent conservés. Les témoins préparés et verification_required de 400 jours restent déchiffrables et non purgés. Après purge, un résultat terminal reste lisible sans ancienne clé de déchiffrement ; une ancienne intention non résolue exige encore cette clé. La clé manquante provoque un refus sûr et n'est jamais une preuve de non-exécution. Rotation simulée des clés de chiffrement et d'attestation PASS. Les diagnostics PostgreSQL locaux ont été recherchés pour les valeurs des clés synthétiques utilisées : aucune présente. Aucun secret réel n'a été chargé/provisionné.

### Artéfacts, intégrité et historique

- 0037 SHA-256 : `E93971F24FC14E285050C3D09A39669C3C8E81525BDA8298C3BE61B7652D5705`.
- Scénarios natifs : `.tmp/private-journal-native/1796857239407-5768` ; résultat SHA-256 `8A49CAFBD4049D3D5870E06F0E3305C2D049722F4B0DFEAC8818048B70D61765`.
- Navigateur final : `.tmp/private-journal-browser/1796857262277-8728` ; manifeste source SHA-256 `B44987FB744B96691BD406074182872DABACAFE33526568328AF986A3A9FAFAC`, vérifié avant/après. Le résultat navigateur SHA-256 vaut `78798F3AE38B72ECD8662E481550912E1512AA076060DA95CC75F532B21D6393`.
- Harnais navigateur : `E0A9E7AA85A199F3EE96213349A3FAB7BDEFCA98AD6DAC9A6D44731B7D0DA96B` ; runner natif : `F2BD5868F3F5A26CF2F3C81E1F407AFD12592BBDE8320BF3D30FFB1570B201F4` ; scénarios natifs : `DA631F20B5E83A72272F632EC99F9F2BB8C5F09832FC4F3197DA6F411F2F7F68`.
- Le SQL public indépendant est `supabase/verification/stage-e-private-command-journal.readonly.sql` ; il n'affiche aucun identifiant, clé, payload, ciphertext ou tag.

Les essais interrompus et RED restent dans leurs répertoires locaux ; ils ne sont pas effacés ni transformés en PASS. Ils ont révélé notamment ambiguïté PL/pgSQL, frontière ACL A1, préparation répétée après réponse perdue et objets null-prototype du parseur exact. Une tentative navigateur finale a levé une exception d'évaluation pendant Page.reload ; son harnais ne gardait pas l'absence temporaire de body. La relance qualifiée garde cette condition et toutes les assertions. Aucun diagnostic historique E3 n'est réinterprété.

0033–0036, les tests dédiés E4.1–E4.3 et les deux pointeurs Next sont vérifiés inchangés. Le manifeste historique des 84 fichiers reste byte-identique : `DA6FFF29BAC5ECB5FC5FA4ED7F0F89A40A4BB1C87C44787E6B7E104AF835BE1F`. Le nouveau manifeste proposé, distinct, contient 110 fichiers avec lui-même : application/tests 57, PostgreSQL/migrations 15, outils/SQL publics 25, documentation 13 dont le manifeste. Il décrit tous les lots depuis HEAD E3, pas seulement ce journal. Les secrets, environnements, liaisons/captures/SQL privés, temporaires, builds et les deux pointeurs sont exclus. Aucun staging, commit ou push ; HEAD reste b1942c5f8c04820b8bca069e7da6d371faced981 et l'index reste vide.

### Gestion des clés et prérequis d'activation — non exécutés

1. Vérifier indépendamment le projet Dev, sa version PostgreSQL, son historique réel et les sources/ACL prédécesseurs, ainsi que sauvegarde et restauration testées. Le baseline local est représentatif, pas une preuve de parité Supabase gérée.
2. Faire valider la présence de pgcrypto/hmac dans extensions, ses ACL et les nouveaux helpers privés avant toute activation distante. Le candidat 0037 refuse l'absence ou une autre lignée. Ne pas appliquer hors de l'ordre 0033→0034→0035→0036→0037.
3. Préparer séparément un trousseau privé serveur : CONTRATPRO_JOURNAL_ENCRYPTION_KEYS (JSON d'identifiants versionnés vers clés hex 32 octets), CONTRATPRO_JOURNAL_ENCRYPTION_KEY_ID, CONTRATPRO_JOURNAL_ATTESTATION_KEY_ID et CONTRATPRO_JOURNAL_ATTESTATION_KEY. Aucun préfixe public/NEXT_PUBLIC. La clé A1 existante reste séparée ; sa valeur n'est pas copiée dans le journal. Provisionner la seule clé d'attestation côté base par un canal administrateur privé explicitement autorisé ; jamais par migration versionnée, ligne de commande journalisée ou SQL public.
4. Sauvegarder chiffrées et séparément les clés de chiffrement hors base, avec inventaire des versions, contrôle d'accès et exercice de restauration. Sauvegarder le stockage journal/reçus et les clés d'attestation privées avec leur propre contrôle. Ne retirer une ancienne clé de chiffrement qu'après inventaire montrant qu'aucune intention encore conservée ne l'exige ; restaurer sa version d'origine pour une récupération, sans modifier ciphertext/contexte/clé métier. Désactiver une clé d'attestation compromise et utiliser une version saine pour attester de nouveau un matériel authentifié ; ne pas réécrire l'AAD d'admission historique.
5. Vérifier logs HTTP/PostgREST/PostgreSQL/APM et sauvegardes : aucun corps, en-tête d'authentification, paramètre SQL sensible ou clé ne doit être capturé. Les assertions locales ne prouvent pas la configuration des services gérés.
6. Qualifier séparément l'artefact E4, la bascule/rollback et HTTPS coordonnés. Le flag CONTRATPRO_PRIVATE_COMMAND_JOURNAL_VERIFIED reste fermé par défaut. Une fois 0037 installée, l'ancien build écrivant hors journal est incompatible : ne pas désactiver les gardes SQL pour un rollback, suspendre les écritures et réconcilier d'abord. Aucune migration inverse de données improvisée.
7. Autoriser séparément les scénarios réels bornés E4.6 et leurs fixtures propres. Les arbitrages documentaires avenant/après renouvellement/prolongation/nouvelle signature et annexe d'inspection restent ouverts dans le MVP complet.

Les résultats navigateur sont du vrai React/CDP avec HTTP simulé ; les tests PostgreSQL sont natifs mais avec identité auth et Storage synthétiques. Aucun résultat géré JWT/RLS/HTTPS, fournisseur, production ou E4.6 n'est revendiqué. Aucune dépendance installée/mise à jour, modification système globale, build Dev, redémarrage ou déploiement.

## Historical — prior implementation progress


## Current — 2026-12-09 UTC — private command journal variant A authorized; local implementation in progress

The owner explicitly accepted variant A: authenticated application decryption outside PostgreSQL, separately keyed attestation verified by PostgreSQL, and atomic T2 business effect/receipt/journal outcome. This supersedes the earlier cryptographic design stop below; it is not a new Dev activation authorization. The journal-specific durable envelope does not expire unresolved commands and leaves Delivery encryption unchanged.

The new 0037 candidate and server crypto/service/transport are being qualified locally. Current evidence includes 33 targeted Web tests and a 24-case native PostgreSQL pass including A2, inspections, payments, archive/unarchive, direct legacy denial, current identity revocation, two-connection contention and termination of the identified test backend before commit. These are intermediate synthetic results, not final qualification; retention, full permission/concurrency coverage, recovery UI/browser and final integrity checks remain open. Historical E4.5/E4.4 results are preserved separately, never added as new journal results.

No remote mutation, Dev migration/key, provider/worker, fixture change, build/restart/deployment, commit/push or E4.6. Full MVP and all 14 E0–E11 groups remain required. The historical 84-file manifest is immutable; a distinct current proposal will be updated after qualification.

## Historical — pre-implementation stop, explicitly resolved by variant A approval

# Journal serveur privé — inventaire préalable et arrêt sur frontière cryptographique

9 décembre 2026 UTC. La conception est acceptée dans ses principes et l'implémentation/qualification **locales** sont autorisées. Le propriétaire a cependant demandé un arrêt avant de choisir une autre architecture si le chiffrement applicatif entre en conflit avec les frontières d'autorité ou la récupération durable. **Cette condition est rencontrée au cours de l'inventaire, avant toute modification de code ou migration.**

Le journal n'est pas implémenté ni qualifié. Aucun candidat SQL 0037 ni clé n'est créé. Aucun test du journal n'est présenté PASS. E4.5 accepté, activation Dev bloquée et E4.6 non commencé.

## Arbitrages acquis, à ne pas redemander

- Périmètre : toutes les commandes Locations listées ci-dessous, A2 propre à une location et archivage existant inclus. Mutations globales Clients/Véhicules/Modèles/Signatures/Abonnements exclues de cette tranche, sans suppression de leurs critères MVP.
- Identité/membre/droits réévalués avant effet et récupération ; initiateur révoqué non impersonné, intention non transférée. Rapprochement par opérateur actuellement habilité selon les permissions existantes, sans nouveau droit métier implicite.
- Incompatibilités par agence/cible/famille **entre tous les opérateurs**, et non par simple unicité utilisateur. Consultations et opérations indépendantes préservées ; retour physique maintenu lorsqu'il est compatible avec les invariants.
- Payload terminal : 30 jours ; non résolu : aucune expiration automatique. Reçus/tombstones/traçabilité durable préservés.
- Chiffrement applicatif authentifié supplémentaire pour les payloads sensibles indispensables, clés séparées/versionnées, contexte lié, rotation/récupération et refus sûr obligatoires ; aucun fournisseur ou provisionnement de clé distante.
- T1 durable sans effet métier ; T2 effet + preuve existante + issue du journal atomiques ; aucun rejeu automatique, nouveau worker ou exécution implicite.

## Inventaire des points d'entrée présents dans les sources

Inventaire des branches HTTP et RPC correspondantes, réalisé sans accès Dev. Avant admission d'une 0037, le catalogue local de la composition doit encore confirmer les signatures/OID/ACL exacts et tous les chemins de délégation. Les anciennes fonctions privées ne doivent pas devenir des nouveaux points d'entrée publics.

| Commande | Entrée réelle HTTP | Entrée SQL / preuve existante | Traitement nécessaire dans 0037 |
| --- | --- | --- | --- |
| Création standard | `rental-action`, `action=create` | `contratpro_rental_create`, reçu de création | Couvrir ou refuser cette voie legacy lorsqu'un journal est requis ; ne pas laisser un second accès sans T1 |
| Création avec lieux A1 | `operations-action`, `rental-create` | `contratpro_a1`, action `rental-create`, reçu A1 + création | Même intention/clé d'origine, aucun second moteur |
| Modification du brouillon | `rental-action`, `update` | `contratpro_rental_update_draft` → `contratpro_rental_command(update)` → `rental_change` ; reçu 0035 | Validation numérique exacte et versions conservées |
| Affectation/retrait secondaire | `rental-action`, `driver` (UUID ou null) | `contratpro_rental_set_driver` → commande 0035 / implémentation privée `e43_driver_change` | Les deux variantes doivent être journalisées |
| Lieux propres au contrat | `operations-action`, `locations` | A1 `locations`, révision et reçu A1 | Inclus dans la configuration mutable de la location |
| Signataire choisi pour cette location | `operations-action`, `signer-select` | A1 `signer-select`, révision et reçu A1 | Inclus ; ne pas modifier les habilitations globales du signataire |
| Sélection du modèle | `document-action`, `select` | `contratpro_documents` → `contratpro_documents_before_a2`, `rental_template_selections` | Branche distincte réelle, à couvrir même si A2 utilise surtout la configuration |
| Configuration A2 | `document-action`, `draft-configure` | `contratpro_documents`, révision `contract_draft_inputs`, sélection interne et audit | Le contrat actuel n'a pas de clé idempotente client ni de reçu dédié ; le futur journal doit lier son résultat atomique sans inventer un ancien reçu |
| Confirmation | `rental-action`, `confirm` | wrapper `contratpro_rental_confirm` → commande 0035, reçu/numérotation/snapshot | Gardes permis, opérationnelles et A2 conservées |
| Annulation | `rental-action`, `cancel` | wrapper cancel → commande 0035 | Idem et sessions/événements historiques préservés |
| Prolongation | `rental-action`, `extend` | wrapper extend → commande 0035 | Même fin/version/clé originales, prix exact |
| Départ inspecté | `rental-action`, `inspect`, stage departure | `contratpro_rental_inspect`, relevé immuable/versions/résultat/audit 0034 | Relevé existant = preuve, pas deuxième reçu d'inspection ou double mouvement véhicule |
| Retour inspecté | `rental-action`, `inspect`, stage return | Même RPC, étape return | Dette et caution ne deviennent pas des blocages nouveaux du retour |
| Départ legacy | `rental-action`, `start` | `contratpro_rental_start` → `rental_change(start)` | Voie encore définie ; ne pas laisser contourner le journal/inspection obligatoire |
| Retour legacy | `rental-action`, `complete` | `contratpro_rental_complete` → `rental_change(complete)` | Même obligation ; compatibilité historique sans nouvel effet à documenter |
| Avance/paiement/dépôt entrant/sortant/contre-écriture | `operations-action`, `payment` + kind | A1 `payment`, `a1_receipts`, registre append-only | Même permission `rentals.payments`/Owner, bornes/motif/révision et reçus conservés |
| Archivage et désarchivage de location | `rental-action`, `archive-mark` | `contratpro_archive(...,'mark',...)`, `archive_mark_receipts` + marque/audit | Existe réellement : locations terminées/annulées, `agency.manage`, clé et contenu exacts ; les deux valeurs booléennes sont dans le périmètre |

Lectures/récupérations actuelles : `rental-action reconcile`, `contratpro_rental_command_result`, A1 `rental-command-result`, `detail`, `document`, `workflow`, `inspections`, archive `search`, Documents `selection`, `draft-input`, `confirmed-input`, `preview-state`, `history` et téléchargements. Elles ne doivent pas déclencher de commande métier. Un aperçu PDF/rendu, Storage, émission ou signature conserve son propre mécanisme ; ne pas les absorber dans une transaction financière par simple proximité d'écran.

La fonction `contratpro_documents_before_a2` n'est pas accessible directement à `authenticated` dans la source : son ACL est révoquée, mais la passerelle la délègue, notamment `draft-configure`→`select`. L'inventaire des gardes doit inclure cette délégation interne sans bloquer une configuration unique autorisée. Les fonctions de cycle de vie 0035 délèguent aussi à des implémentations privées ; un flag UI ne suffit jamais à fermer ces voies.

## Conflit constaté : payload chiffré et source de commande autoritative

### Sources observées

1. La conception acceptée prévoit que T2 déduise les arguments de la commande persistée dans le journal, jamais d'un nouveau corps de formulaire. La garde SQL doit pouvoir vérifier l'identité de la commande et appeler le moteur existant dans la transaction.
2. Les fonctions Locations, A1, A2 et Archives consomment des arguments JSON/texte **en clair pendant l'exécution SQL**. Les reçus historiques A1/0035 et les inspections conservent déjà leurs preuves métier selon leurs politiques existantes.
3. `apps/web/src/delivery/secrets.ts` fournit AES-256-GCM via `node:crypto`, nonce aléatoire de 12 octets et tag de 16 octets, avec AAD. La clé est un argument serveur, non un objet en base. Le helper existant lie aussi `keyId` et **`expiresAt`**, et refuse le déchiffrement lorsque cette échéance est dépassée.
4. `apps/web/src/operations/repository.ts` utilise un HMAC serveur pour A1 ; `SupabaseDocumentRepository` et les RPC Locations ne disposent pas d'une attestation de liaison ciphertext→commande comparable aujourd'hui. Ce MAC A1 n'est pas une preuve générale de préparation du journal.

### Pourquoi l'implémentation est arrêtée

Avec une clé de chiffrement applicative séparée de PostgreSQL, la base **ne peut plus lire directement le payload préparé** pour le dispatcher. Faire déchiffrer dans le serveur et envoyer le clair à T2 est possible, mais change la frontière prévue : il faut prouver en SQL que ce clair est exactement la commande admise dans T1 et qu'il ne s'agit pas d'un payload de remplacement. Accepter le clair avec seulement un journalId, ou accepter un digest librement choisi par un appel direct, ne satisfait pas cette autorité.

Mettre la clé de déchiffrement dans une table/GUC/argument persistant pour garder le dispatcher inchangé déplacerait la clé dans la frontière base et ne respecterait pas la séparation proposée. Garder le journal sensible en clair ou le contourner après erreur de déchiffrement est exclu.

Le helper Delivery ne peut pas être repris tel quel pour une intention non résolue : son expiration absolue peut rendre la commande irrécupérable alors qu'elle ne doit pas expirer. Il ne faut ni renouveler silencieusement un TTL à la lecture, ni simuler une fausse horloge, ni appliquer le délai de rétention terminale à l'enveloppe d'une commande non résolue.

Ce n'est **pas une impossibilité cryptographique ou transactionnelle démontrée**. C'est une adaptation nécessaire du contrat d'autorité et du format d'enveloppe, qui doit être explicitement validée conformément à la clause d'arrêt du propriétaire avant de choisir l'architecture d'implémentation. Aucun `seal/unseal` Delivery n'est modifié pour forcer le passage.

## Variante A recommandée, proposée et non choisie implicitement

Conserver les clés de chiffrement dans le serveur applicatif, hors base, et conserver T1/T2 PostgreSQL. Réutiliser les primitives standard AES-256-GCM/HMAC, sans nouvel algorithme, fournisseur ou clé distante provisionnée. Définir un format d'enveloppe journal distinct de l'expiration Delivery.

### T1 adaptée

- Le handler authentifié valide la commande avec les validateurs exacts existants et fixe sa représentation versionnée, sa clé originale, l'acteur/agence/cible/famille/versions.
- Il chiffre les arguments sensibles ; AAD couvre au minimum version de format, agence, initiateur/membre, journal/intention, clé originale, famille et digest de commande. `keyId` est versionné ; l'enveloppe d'une intention non résolue n'a pas d'expiration temporelle empêchant le déchiffrement.
- T1 reçoit ciphertext/enveloppe, métadonnées minimales et une **attestation serveur à domaine séparé** liant ciphertext, représentation/digest de la commande et contexte. PostgreSQL vérifie cette attestation et les droits, puis persiste le tout sans effet métier. Un client SQL authentifié ne doit pas pouvoir inventer une préparation admissible au seul moyen de hashes auto-déclarés.
- La réutilisation de l'autorité HMAC existante A1 pour cette admission, ou la nécessité d'une clé d'admission distincte, exige un contrat documenté et des ACL vérifiables. Un tag A1 ordinaire ne doit pas être accepté comme attestation de journal. Aucun secret, JWT ou tag d'autorisation n'est stocké dans le payload du journal.

### T2 adaptée

- Le serveur relit l'enveloppe autorisée du journal, vérifie le contexte courant et déchiffre avec la bonne version de clé. Il ne prend jamais les arguments du formulaire réouvert. Une clé absente/invalide, un AAD discordant ou une enveloppe altérée ferme le chemin sans effet ni nouvelle clé de commande.
- Il transmet les arguments reconstitués **depuis cette enveloppe** au nouvel exécuteur SQL, avec leur liaison d'admission. PostgreSQL recalcule/compare le digest et les métadonnées T1, vérifie l'attestation, l'acteur et les permissions actuelles, obtient les verrous et la marque interne non forgeable.
- Effet métier, reçu existant (ou résultat atomique propre à A2 lorsqu'il n'en existe pas) et issue du journal restent dans **une transaction PostgreSQL unique**. Le déchiffrement avant cette transaction n'a aucun effet métier et n'autorise aucun pré-commit de mutation.
- La révocation entre déchiffrement et entrée SQL reste arbitrée dans PostgreSQL ; une attestation valide ne fige pas les droits. Tous les chemins directs/legacy couverts doivent refuser un nouvel effet hors de l'autorité du journal.
- Les args en clair circulent seulement en mémoire et dans l'appel SQL transactionnel nécessaire. Paramètres SQL, erreurs, APM et logs HTTP doivent être traités pour ne pas enregistrer le payload. Le chiffrement du journal ne prétend pas supprimer le clair des données métier ou reçus historiques déjà nécessaires ; pas de réécriture de ces preuves sans arbitrage.

```mermaid
sequenceDiagram
 participant A as Application authentifiée
 participant K as Trousseau serveur hors base
 participant P as PostgreSQL journal et moteur existant
 A->>K: Chiffrer la commande validée
 A->>P: T1 ciphertext + contexte + liaison attestée
 P-->>A: COMMIT de préparation
 Note over A,P: Aucune mutation métier avant ce COMMIT
 A->>P: Relire l'enveloppe avec les droits actuels
 P-->>A: Enveloppe privée autorisée
 A->>K: Déchiffrer et vérifier AAD/keyId
 A->>P: T2 args issus du journal + preuve de liaison
 Note over P: Vérifier contexte/digest/droits et verrouiller
 Note over P: Effet + reçu + issue dans une transaction
 P-->>A: COMMIT ou issue incertaine à consulter
```

Cette variante conserve l'atomicité T2 mais ajoute une frontière d'admission cryptographique entre les deux tiers. Elle ne sera déclarée sûre qu'après tests des accès SQL directs, hashes falsifiés, domaines HMAC, substitution de ciphertext/contexte, rotation, clés manquantes et révocation concurrente. Aucune qualification n'est déduite de la seule lecture du code AES-GCM existant.

### Autres choix, non recommandés sans nouvelle conception

- **Déchiffrement dans PostgreSQL** : impose de redéfinir la séparation/gestion des clés et la visibilité de l'opérateur base ; aucun provisionnement effectué ni exception de séparation présumée.
- **Journal en clair protégé uniquement par RLS** : ne satisfait pas l'exigence de chiffrement applicatif supplémentaire ; rejeté comme solution de contournement.
- **Stockage objet/fournisseur/worker de déchiffrement** : ajoute un système/effet non autorisé et des frontières transactionnelles ; non proposé pour débloquer ce lot.

## Incompatibilités à qualifier après validation de la frontière

La coordination doit porter **agence+cible+famille**, indépendamment de l'utilisateur, avec ordre de verrous stable. Un opérateur ne voit pas pour autant le payload privé d'un autre ; le conflit peut être annoncé de manière générique, et le rapprochement reste soumis aux droits actuels et au besoin minimal.

| Famille / accès | Incompatibilités nécessaires | Compatibilités à préserver sous contrôles existants |
| --- | --- | --- |
| Création sans ID définitif | Préparations concurrentes d'une même intention/portée de création ; clé de formulaire seule insuffisante entre opérateurs. Portée proposée : agence + véhicule + intervalle prévu, sans devenir une réservation métier de véhicule | Créations sur ressources/créneaux indépendants ; aucune serrure globale d'agence. Définir les intersections de périodes et résoudre autoritativement les intentions avant de libérer la portée |
| Brouillon / conducteur / lieux / A2 | Modifications sur le même brouillon, confirmation/annulation et opérations financières dépendant de prix/caution/versions | Consultations et autres locations ; pas de modification globale du client/véhicule/modèle |
| Confirmation / annulation / départ | Intentions incompatibles sur le même état/version, configuration préalable et transitions concurrentes | Lectures, opérations indépendantes ; les gardes métier déterminent les transitions autorisées, pas le journal seul |
| Prolongation | Autre prolongation ou changement affectant prix/période, confirmation/annulation et finance dont les bornes changent | Retour physique à préserver si l'ordre transactionnel et les versions garantissent que la prolongation ne pourra ensuite modifier une location retournée ; ne pas le bloquer par simple présence d'une intention ancienne |
| Finance (avance/paiement/dépôt/contre-écriture) | Autre finance non résolue de la même cible entre tous opérateurs ; modification de prix/caution/conditions pertinentes | Retour physique compatible : il ne solde ni ne réécrit le registre. Verrous et versions existants restent arbitres ; pas de nouveau paiement après réponse perdue |
| Retour | Autre retour et départ/transitions incompatibles ; aucune commande retardée ne doit réappliquer un mouvement véhicule | Finance et prolongation seulement dans les cas démontrés compatibles ci-dessus ; réévaluation état/version et refus de commande devenue obsolète. Dette/caution détenue n'interdit pas le retour |
| Archivage/désarchivage | Marquages concurrents de la même cible ; prérequis terminal/annulé et `agency.manage` | Finance d'un contrat terminal si les règles actuelles le permettent : le marquage ne devient pas une clôture financière ; ne pas introduire une restriction métier par commodité de verrou |

Cette matrice est une spécification préalable, **pas une preuve exécutée**. Elle doit être détaillée par opération et empreinte/version touchée dans les tests PostgreSQL natifs. Aucune intention bloquante n'est libérée par ancienneté. Si un opérateur habilité rapproche l'intention d'un initiateur révoqué, il ne l'exécute pas sous son identité et ne se l'attribue pas. Abandon/confirmation doivent être fondés sur une preuve verrouillée et sur les droits existants ; aucun nouveau rôle métier n'est inventé ici.

## Rétention et chiffrement à conserver dans la variante retenue

Point de départ proposé du délai de 30 jours : **horodatage serveur de terminalisation enregistré avec l'issue dans la transaction validée** (champ terminal_at, sans prétendre connaître l'instant exact du COMMIT PostgreSQL), pas date de création T1, dernier affichage ou date de chiffrement. Nettoyage seulement pour confirmed/refused/abandoned dont la preuve/l'invariant de terminalité a été validé, sans marque/transaction d'exécution active et hors investigation. Prendre le verrou de la ligne, recontrôler l'état/révision et ne purger que ciphertext/payload/enveloppe devenus inutiles ; conserver clé/digest/références/état/traçabilité/tombstone. Aucun moteur métier ne doit pouvoir exécuter une ligne purgée terminale, même avec un ancien payload encore détenu par un navigateur.

Les commandes préparées ou indéterminées n'expirent pas, leurs clés de déchiffrement restent récupérables tant qu'elles sont requises. Rotation = nouveaux chiffrements avec un nouveau keyId et conservation contrôlée des anciennes clés nécessaires ; une rechiffrement éventuel doit être borné, verrouillé et vérifier le même contenu/digest, sans réexécution. Aucun remplacement silencieux d'une clé inconnue, aucun effacement de clé qui rendrait une commande non résolue irrécupérable. Sauvegardes chiffrées et procédure de récupération du trousseau doivent être séparées mais conjointement restaurables. Aucune clé réelle créée ou provisionnée.

## État des livrables et tests

| Livrable demandé | État à l'arrêt |
| --- | --- |
| Architecture implémentée | Aucune ; variante A explicitement proposée avant choix |
| Inventaire des commandes | Sources réelles recensées ci-dessus ; catalogue/ACL d'admission futurs à qualifier |
| États/incompatibilités | Conception précédente conservée + portée inter-opérateurs et matrice ci-dessus ; pas d'exécution |
| T1/T2, sécurité/révocation/récupération | Contrats et critères maintenus, validation de la frontière de déchiffrement requise |
| Chiffrement | Primitive standard existante examinée ; son contrat d'expiration ne convient pas tel quel. Nouveau format/liaison non implémentés |
| Rétention/nettoyage | 30 jours terminal validés ; point de départ/éligibilité/concurrence précisés ; aucun nettoyage lancé |
| 0037 / SHA-256 | Numéro suivant envisagé après 0036, aucun candidat créé, donc aucun SHA inventé |
| Tests du journal | Aucun nouveau test fonctionnel/crypto/PostgreSQL/navigateur du journal exécuté ; impossible de qualifier un mécanisme non implémenté |
| Tests historiques | E4.5 2 506 Web/backend, 860 base, 14 opérations, 12/12 intégré et 5/5 concurrence conservés ; navigateur E4.4 conservé ; pas de relance inutile |
| Fichiers métier, migrations, pointeurs Next | Inchangés |
| Préparation Dev | Toujours bloquée ; aucun effet distant, build/relance, fixture, fournisseur, worker ou E4.6 |

Les contrôles locaux de cette phase portent seulement sur l'intégrité des fichiers et la documentation. TypeScript/ESLint et suites métier ne sont pas relancés sur des sources inchangées pour simuler une qualification du journal.

## Préservation et suivi documentaire

0033 : `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925`.

0034 : `789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B`.

0035 : `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525`.

0036 : `7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9`.

Le manifeste historique des 84 fichiers est **conservé octet pour octet**, SHA `DA6FFF29BAC5ECB5FC5FA4ED7F0F89A40A4BB1C87C44787E6B7E104AF835BE1F`. Les nouvelles entrées documentaires modifient certains documents référencés par ses anciens hashes : il demeure une baseline historique, pas un manifeste courant prêt à stager. Le nouveau manifeste documentaire distinct signale cet état bloqué et n'autorise ni staging ni commit/push.

Fichiers de cette phase : ce rapport, addendum au design, préfixes des quatre documents MVP et un manifeste proposé distinct ; aucune source métier, test, migration, clé ou configuration d'exécution modifiée. Les temporaires d'audit restent ignorés. Les versions et décisions antérieures sont conservées dans les sections historiques ; pas de reprise des tests/fixtures E3.

**Décision unique nécessaire pour reprendre : valider la variante A — déchiffrement serveur avec clé hors base, préparation attestée et liaison clair/ciphertext/contexte vérifiée par PostgreSQL, T2 métier toujours atomique — ou demander une autre frontière de clés/autorité.**

Les arbitrages documentaires d'avenants/nouvelles signatures, le MVP complet et les 14 groupes E0–E11 restent requis. Aucun blocage n'est converti en report implicite d'une fonctionnalité.

**PRIVATE COMMAND JOURNAL BLOCKED — VALIDATION DE LA FRONTIÈRE CRYPTOGRAPHIQUE T1/T2 REQUISE AVANT IMPLÉMENTATION.**
