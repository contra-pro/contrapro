# ContratPro — plan opérationnel groupé, préparation V1

**Suite courante 2026-12-02 : [procédure groupée après accès Admin réel](stage-e-current-provisioning.md).** Vérification Email OTP/rattachement1/live platform PASS propriétaire ; trial non démarré. Les ressources, budgets et périmètres V1 restent réutilisables, mais pas les prochaines actions TOTP/AAL2 ni les gardes d'historique obsolètes. V1/V2/Hybrid restent immuables ; aucune permission/clé/activation distante déduite de cette préparation.

Suite 2026-11-30 : les orientations sont désormais approuvées ; [l'entrée privée exécutable V2 et son runbook](stage-e-executable-provision-v2.md) complètent le prérequis de transport auparavant manquant. V1 et ses artefacts immuables restent conservés ; ses décisions false et paragraphes de préparation sont historiques. Aucune autorisation de mutation/clé/MFA/bootstrap plateforme/install/provider/bascule n'en est déduite. Le nouveau runbook précise les décisions restantes et les limites des vérifications locales.

2026-11-30 UTC. **PRÉPARATION HORS LIGNE TERMINÉE DANS SA PORTÉE ; AUCUNE EXÉCUTION DISTANTE AUTORISÉE PAR CE DOCUMENT.** Aucun secret de déploiement généré, aucun flag/environnement actif changé, aucun compte/permission/donnée Supabase modifié, aucun worker/service/build/redémarrage/migration. Serveur propriétaire maintenu sur `127.0.0.1:3000`, PID `21244`. Les fichiers `.proposal.sql` sont des **propositions mutatrices**, jamais des requêtes read-only à exécuter maintenant.

## 1. Verdict de l'évidence reçue

Le JSON propriétaire complet de Readiness V2 est analysé localement. SHA-256 de la pièce jointe : `ab0c9bd414931e614f99258d6fcacdfba3aba33798bbb40cae589fb31ee41d08`. Provenance : **résultat fourni par le propriétaire**, pas nouvelle collecte distante de l'agent. Statut `READONLY_METADATA_CAPTURED_REVIEW_REQUIRED`, PostgreSQL170011, base/principal/read-only/isolation concordants.

- Une agence synthétique active et une adhésion active du créateur ; rôle `owner`, seul droit explicite `agency.manage`.
- Aucun abonnement/plan lié ; neuf métriques, zéro compteur courant observé. Cela ne signifie pas quotas illimités : les triggers d'admission continueront de refuser les écritures dépendantes.
- Sept gateways non configurées ; aucun modèle/version, clause, preview/job/artifact, signer ou session de signature dans la cible contrôlée.
- 45 routines et 35 relations contrôlées présentes ; pas d'écart search_path/row_security parmi les SECURITY DEFINER sélectionnées. RLS activé sur les 35 relations ; FORCE RLS sur les 34 relations applicatives, pas sur `storage.objects` managé. Pas de correction globale FORCE RLS à inventer.
- Huit rôles techniques présents, NOLOGIN/NOSUPERUSER/NOBYPASSRLS/NOINHERIT, sans membership/héritage par authenticated/anon dans les champs contrôlés. Les EXECUTE anon des gateways publiques protégées par MAC/token sont attendus, pas une permission métier globale ; le validateur privé B1 n'a pas d'EXECUTE auth/anon.
- Bucket `contract-documents` unique/privé : preuve propriétaire V1 conservée, non recollectée ni présentée comme même snapshot.

**Revue métadonnées close dans cette portée.** JWT/RLS effectifs, intégrité physique des fichiers, comparaison de clés runtime/DB, MFA/identité humaine d'administration plateforme, convertisseur et acceptation visuelle restent à démontrer. La disponibilité d'une RPC à authenticated ne donne pas les droits internes qu'elle vérifie. Pas de nouvelle collecte D1/D2, recherche historique, récupération B2 ou rejeu de migrations.

## 2. Ordre commun et points d'autorisation

Les lots 1–5 se préparent ensemble. L'exécution future respecte ce graphe :

1. **Choix propriétaire uniques** : plan/limites, attribution additive ciblée, opérateur plateforme réel/AAL2, méthode privée de secrets, autorité Storage invité, police/convertisseur, origine et intégrations, fixtures/tenants/budgets. Voir `owner-decisions.json` : toutes les approbations sont false/non confirmées, jamais déduites de ce document.
2. **Configuration privée sans coupure** : secrets scellés et ressources locales, TLS/CA/route/opérateur/ACL liés, gateways initiales ; rôle additif ciblé ; catalogue par administrateur réel ; essai par JWT réel du fondateur désormais habilité. Chaque étape dispose de son contrôle de résultat, sans retry aveugle.
3. **Finir les prérequis avant compilation** : police et conversion réellement disponibles/testées, configuration invité et intégrations sélectionnées, profil et origine figés, fixtures locales prêtes, négatifs et scopes autorisés. Désignation du signataire via A1 existant ; si elle est faite au préambule de la campagne UI, les clés/droits doivent déjà être prêts et aucun restart supplémentaire n'est nécessaire.
4. **GO global** : un module retenu sans condition satisfaite empêche le GO de son parcours. Il reste une obligation MVP ; aucune fausse acceptation ou substitution par démo. L'activation n'autorise pas toutes les actions qu'un module expose.
5. **Nouvelle autorisation de bascule seulement alors** : arrêt du serveur propriétaire → une compilation finale → copie public/static → un démarrage standalone avec profil complet → campagne transverse. Aucun arrêt/build dans cette préparation.

## 3. Lot 1 — plan technique et quotas

Proposition exacte dans `scripts/stage-e-operational-v1/campaign.json` : `contratpro_dev_acceptance_v1`, version1, essai **14 jours à partir de l'attribution**, intervalle technique month, MAD, montant0. Ce montant représente l'absence de paiement du test, **pas une offre/prix commercial**. Ne créer aucune facture fiscale ou fausse preuve de règlement.

| Métrique | Limite proposée | Sens existant |
|---|---:|---|
| contracts | 50 | période |
| vehicles | 20 | stock courant |
| team | 6 | adhésions actives/ressource courante |
| templates | 12 | modèles actifs courants |
| documents | 200 | période ; les jobs/versions gardent leurs propres admissions |
| signatures | 100 | période/session selon contrat existant |
| email | 50 | période ; budget fournisseur réel distinct, 10 e-mails maximum proposés |
| sheets | 1 | feature admission ; PK agency_id limite à une connexion courante, pas compteur de réservation Sheets |
| storage | 268435456 | 256 Mio, octets courants |

Toutes les neuf features sont incluses pour préparer le MVP ; un entitlement ne démarre pas Resend/Google/worker. Aucun null illimité, aucun compteur prérempli/réinitialisé. Clients n'a pas de quota dédié dans l'implémentation existante ; protocole borné à12 clients synthétiques.

Le catalogue est global dans l'architecture existante ; **l'attribution préparée ne vise que l'agence exacte**. Ne pas promettre une restriction SQL par agence du catalogue lui-même. Aucun autre tenant ne reçoit ce plan ou `billing.manage` implicitement. Avant production, ce plan technique doit être traité par les procédures de retrait/archivage approuvées, sans effacer ses reçus/historiques.

Mécanismes réutilisés : `contratpro_billing_platform('catalog', input)` avec vrai administrateur plateforme/AAL2 ; puis `contratpro_billing_agency(target,'trial', {planId,requestId})` avec vrai JWT et `billing.manage`. Les builders préparent ces packets ; ils n'envoient rien. La version/ID doivent être liés au catalogue existant avant appel, pas déduits de l'absence d'abonnement de cette agence. Si le catalogue existe déjà avec d'autres octets, stop, ne pas écraser ni incrémenter automatiquement une version.

**Blocage confirmé à résoudre** : le fondateur n'a pas billing.manage. A1 `member-role` remplace ses rôles hors signataire et protège le dernier owner ; ce n'est pas un moyen de lui ajouter un rôle. Inviter un second opérateur peut lui-même être bloqué par team sans abonnement. Préparation proposée : bootstrap administratif **additif**, une seule agence/adhésion existante, décrit au lot3 ; il ne contourne ni quota ni AAL2.

L'identité humaine d'administration plateforme/AAL2 n'est pas établie par les huit rôles techniques NOLOGIN. Le propriétaire doit désigner un compte existant distinct et réellement habilité, ou autoriser séparément le bootstrap de cette administration. **Aucun faux JWT/AAL, set_config de claims, appel privé billing_catalog ou insertion directe d'abonnement pour contourner l'entrée publique.** Pas de reset d'Auth, nouvel utilisateur ou accès global donné au compte agence. Si l'essai expire avant fin de campagne, décision explicite via transitions existantes ; pas de modification du temps ou suppression du trial history.

## 4. Lot 2 — sept gateways et secrets privés

`gateways.json` contient la liste fermée :

| Gateway / table privée | Variable runtime actuelle |
|---|---|
| a1 / a1_gateway_key | CONTRATPRO_AGENCY_OPERATIONS_SECRET |
| renderer / document_renderer_key | CONTRATPRO_DOCUMENT_RENDERER_SECRET |
| signing / signing_gateway_key | CONTRATPRO_SIGNING_SECRET |
| delivery / delivery_gateway_key | CONTRATPRO_DELIVERY_GATEWAY_SECRET |
| sheets / sheets_gateway_key | CONTRATPRO_SHEETS_GATEWAY_SECRET |
| billing / billing_gateway_key | **Aucune consommée actuellement par l'app** ; clé de futur transport fournisseur, pas requise aux RPC JWT agence/plateforme |
| maintenance / maintenance_key | CONTRATPRO_MAINTENANCE_GATEWAY_SECRET |

Génération future : sept clés CSPRNG indépendantes,32 octets/64 hex minuscules, plus quatre clés indépendantes : DELIVERY_ENCRYPTION_KEY, DELIVERY_DERIVATION_KEY, SHEETS_ENCRYPTION_KEY, MAINTENANCE_ACCESS_SECRET. Les variables complètes ont le préfixe CONTRATPRO_. Ne pas réutiliser mot de passe Supabase, secret Auth, API key fournisseur ou clé entre familles. Conserver AUTH_FLOW_SECRET existant sans rotation. Les API keys Resend/Google/backend Supabase proviennent de leurs mécanismes propres, pas du générateur HMAC.

Procédure privée à lier **avant génération réelle** :

1. Un opérateur local dédié, autorisation one-shot liée au hash du paquet, projet/route exacte/CA verify-full, login administratif reconnu comme **non least-privilege** (fait D1 réutilisé), périmètre SQL fermé, deadline et capture privée. Ni service-role de navigateur ni accès shell général. Ne pas réutiliser le runner D1 READ ONLY pour des writes et ne pas altérer ses protections.
2. Répertoire exclusif privé sous `%LOCALAPPDATA%\ContratPro-E-activation\<attempt-id>`, ACL contrôlées propriétaire/SYSTEM selon composants privés éprouvés, héritage/reparse/jonction/confinement vérifiés, aucun dossier d'essai réutilisé. Nouvelle passphrase indépendante saisie masquée dans le processus propriétaire, jamais en chat/arguments/env/logs ; aucune utilisation de la passphrase de backup. Le transport PowerShell→Node doit reprendre le framing privé V4 testé, pas une conversion improvisée.
3. Runtime existant respecté : ne jamais effacer NODE_OPTIONS, enlever un hook imposé, modifier la policy ou désactiver des protections. Si instrumentation ou autorisation command-scoped incompatible, arrêt et commande bloquée exacte ; pas de contournement.
4. Injecter la CSPRNG réelle uniquement après autorisation dans `syntheticOrFutureBundle` (pas de source d'entropie réelle par défaut/CLI). Sceller le bundle avec l'enveloppe AES-GCM/PBKDF2 éprouvée, un nouveau sel/nonce par fichier, type intérieur `CONTRATPRO_E_KEY_BUNDLE`, projectRef+SHA de l'évidence+version. Authentifier avant usage ; fichiers chiffrés conservés, pas de suppression automatique. Les tests utilisent exclusivement des clés/passphrases **synthétiques**, jamais déployables.
5. Le composant `provisionWithBoundClient` reçoit un client privé déjà lié, pas une URL/clé publique fournie par un navigateur. Il impose transaction, délais, interlock projet/login et zéro paramètres dans les journaux : il lit d'abord les deux paramètres de journalisation et n'effectue SET LOCAL que si nécessaire. S'ils ne sont ni déjà à0 ni modifiables avec les droits actuels, stop **avant tout paramètre secret**, sans changer les règles globales ni attribuer de privilège supplémentaire. Le droit SET peut effectivement être nécessaire ; ne pas supposer que postgres l'a parce qu'il a BYPASSRLS. [Documentation PostgreSQL17 sur les paramètres et logs de Bind](https://www.postgresql.org/docs/17/runtime-config-logging.html#GUC-LOG-PARAMETER-MAX-LENGTH). Paramètres binaires SQL `$1`, pas interpolation/psql -v/SQL Editor contenant une clé. Le futur client privé doit aussi borner connexion/requêtes/durée globale et fermer la connexion sur tout échec.
6. Verrou de sérialisation, inventaire sans contenu d'anciens ciphertexts Delivery/Sheets, sept tables toujours vides, sept insertions exactes, sept comparaisons privées `secret=$1` ne retournant qu'un booléen, COMMIT et terminaison. Aucun upsert/rotation/écrasement ; drift ou enveloppe historique inconnue = stop. Échec partiel : ROLLBACK, diagnostic stage/outcome fixe ; COMMIT ambigu ou fermeture non confirmée = état UNKNOWN/stop sans retry automatique.
7. Références runtime privées : même clé en DB et serveur, clés actives Delivery/Sheets avec identifiant cohérent (proposition e-acceptance-v1), historiques `{}` seulement après preuve d'absence d'enveloppes existantes. Préparer les anciennes clés si une référence l'exige ; ne jamais les jeter. Aucune valeur ne va dans le manifest, un NEXT_PUBLIC_*, le bundle navigateur, une capture, un rapport ou un message.

Le composant est testé avec **transport mémoire injecté seulement**. Le CLI préparatoire ne crée pas de client réseau et n'offre pas d'action generate-secrets/provision/SQL. Le point d'entrée opérateur privé effectif doit être lié/revu avec les paramètres et autorisations retenus avant exécution, pas annoncé comme déjà prêt à se connecter. Aucune concordance runtime/DB réelle n'est encore acceptée. Les probes A1/signing/delivery futurs sont des lectures MAC/JWT autorisées ; renderer devient aussi vérifiable par rendu synthétique, Billing transport reste seulement comparaison privée tant que l'adaptateur commercial est absent.

## 5. Lot 3 — habilitations minimales et signataire

Proposition `founder-role-bootstrap.proposal.sql` : **DML administratif soumis à autorisation séparée, pas migration**, garde humain absent par défaut, projet/connexion à lier hors SQL. Cible unique `ContratPro E2 TEST 01`, créateur canonique actif/unique membership/owner+agency.manage, abonnement encore absent, aucun rôle technique ciblé existant. Ajoute exactement un rôle d'agence `dev_acceptance_operator_v1` et ses cinq clés :

`billing.view`, `billing.manage`, `contracts.deliver`, `sheets.view`, `sheets.manage`.

Ajoute une arête membership-role **sans enlever owner** ; aucun nouveau membre/Auth, aucun SQL-role GRANT, aucune modification du rôle protégé, de PUBLIC, RLS, BYPASSRLS ou droits interagences. Assertions pré/post, transaction/locks/délais ; pas de replay si rôle déjà présent. Le SQL est analysé hors ligne ; son DO n'est **pas compilé/exécuté nativement** dans cette étape. Son interlock de confirmation n'est ni authentification ni preuve du projet.

| Parcours | Autorisation minimale conservée |
|---|---|
| Clients/conducteurs | propriétaire de cette agence ou clients.read/create/update/archive explicites ; conducteur via location/capture existantes |
| Véhicules | propriétaire local ou vehicles.* correspondants ; quota véhicule jamais exempté |
| Locations et lectures | adhésion canonique/agence actives, contrats/versions/locks/actions existants |
| Paiements locatifs/cautions | owner local ou rentals.payments pour opérateur délégué ; pas paiement SaaS |
| Modèles/clauses/branding/team/settings | lecture selon membership, gestion owner+agency.manage, gateway A1/DOCUMENTS/A2 et quotas |
| Signatures agence | contracts.sign **ET** agency_signers enabled **ET** signer choisi sur location ; owner seul insuffisant |
| Livraison/Sheets/Billing | cinq droits explicites ci-dessus, dans l'agence cible uniquement, pas via owner wildcard |
| Plateforme/worker | autorités distinctes, MFA lorsque requis et bearer/gateway ; jamais héritage du propriétaire agence |
| Archives | membership lecture, agency.manage pour marquage terminé/annulé, pas suppression d'historique |

Signataire : builder d'opération A1 `signer-grant` avec vrai JWT du propriétaire, MAC serveur, membership/version actuels, enabled=true et libellé synthétique ; ce mécanisme ajoute le rôle protégé authorized_signer et contracts.sign, préserve owner, journalise/révise normalement. Puis `signer-select` sur les locations de test. Ni édition du rôle protégé via role-save, ni INSERT de faux event/signature. Révocation/expiry et dernière propriété restent à tester.

Après plan actif, utiliser les parcours A1 existants pour les rôles limités du compte secondaire existant, invitations/acceptation sous scopes approuvés et refus de non-membre. Les adresses réelles de réception ne sont jamais envoyées en chat. Un second tenant synthétique est nécessaire aux négatifs réels et exige une autorisation de fixture distincte de l'ancienne création E2 unique. Aucun ancien compte n'est modifié/supprimé/récupéré automatiquement.

## 6. Lot 4 — ressources et documents/signatures

Préparés localement : deux sources PDF et deux DOCX FR/AR, deux configurations de mapping/custom/signatures. Dossier : `.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce/`, manifest des six fichiers et hashes. Les PDF sont des canevas synthétiques non remplis sans police embarquée, pas des contrats arabes rendus ; les DOCX contiennent du texte Unicode/RTL et des placeholders en runs entiers, sans macro/lien externe. Les configurations réutilisent les validateurs actuels, champs client/conducteur/véhicule/prix/dates/lieux/caution, custom.test_reference et zones agence/client. Aucun upload, conversion ou signature réelle.

Arial existante `C:\Windows\Fonts\arial.ttf` : SHA `c9b76220a5be42ead4733611e417cd65c5fd8aeaa33eb56576ac378a37d130a1`, aucun glyphe manquant dans l'échantillon FR accentué/AR/chiffres testé. Ce n'est pas une approbation licence/redistribution/Linux ni l'acceptation du shaping/diacritiques/mélange RTL-LTR. Aucune police copiée/installée. Proposition portable : police statique Noto Arabic avec sa licence OFL, version/bytes/empreinte figés et **couverture FR et AR vérifiée sur le fichier choisi**. Le renderer courant n'est pas présenté comme offrant automatiquement un fallback multi-polices. [Source Noto/OFL](https://github.com/notofonts/arabic/blob/main/OFL.txt).

**Moteur recommandé : LibreOffice headless**, disponible sur Windows/Linux et capable de conversion CLI PDF ; profiler utilisateur privé par job, pas session bureautique partagée. [Paramètres officiels](https://help.libreoffice.org/latest/en-US/text/shared/guide/start_parameters.html). L'implémentation actuelle utilise déjà un conteneur Linux digest-pinné, --pull=never, --network=none, RO, UID non-root, capabilities retirées, 512M/1CPU/64PID/30s/64KiB. Recommandation de moindre changement : même image/versions/polices dans le runner de conversion Windows et futur Linux, **si installation/exécution du moteur sont approuvées et ressources disponibles**. Docker Desktop Windows requiert notamment8Go de RAM système et une virtualisation compatible ; aucune disponibilité n'est présumée ni infrastructure provisionnée. [Prérequis Docker officiels](https://docs.docker.com/desktop/setup/install/windows-install/).

L'alternative LibreOffice natif Windows (`soffice.com`) / Linux peut éviter le moteur Docker, mais exige un **nouvel adaptateur revu et une isolation OS effective des jobs** (réseau/fichiers/compte/limites/profil/kill arbre) avant d'être acceptée. Un simple exec LibreOffice sans confinement ne remplace pas --network=none. Le binaire au chemin Windows standard n'est pas présent ; aucune recherche non bornée/installation/service n'a été lancée. Pas de nouveau socket Docker dans le conteneur web durci de production ; convertir via runner dédié revu. Aucun accès au VPS de production existant.

Clés/renderer/police/Storage/plan prêts, importer via les services applicatifs normaux les quatre modèles synthétiques (quota12), clauses et custom fields, preview draft puis génération issue/numérotation/capture immuable. Type/dessin : plusieurs contrats synthétiques distincts pour combinaisons agence typed/client drawn et agence drawn/client typed. Sessions/invitations créées **au moment du scénario**, pas aujourd'hui ; expiry/revoke/code faux/ordre inversé et replay restent refusés. Finalisation, preuves/hashes, PDF final privé et intégrité historique obligatoires ; pas de migration0029 ou assurance qualifiée inventée.

**Storage invité : décision explicite nécessaire.** Le code actuel SigningStorage(null) consomme CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY, un secret backend Supabase privilégié côté serveur après validation du gateway et du chemin. Il ne s'agit pas d'un JWT Storage minimal finement limité par agence. Ne pas demander/mettre un service-role au navigateur ; choisir une autorité serveur dédiée au projet de développement, strictement approuvée et testée contre tout accès hors invitation/tenant, ou préparer séparément une évolution de médiation moins privilégiée. Sans cette décision, le parcours client/finalisation n'est pas GO.

## 7. Lot 5 — intégrations et opérations

| Fonction | Configuration avant même bascule si incluse | Autorisation d'effet réel distincte |
|---|---|---|
| Email métier | DELIVERY/RESEND, clés Delivery, API key Resend, domaine/from/reply-to vérifiés, CONTRATPRO_RESEND_WEBHOOK_SECRETS, HTTPS `/api/delivery/resend` ; SMTP Auth existant reste distinct | destinataires propriétaires contrôlés, max10 e-mails proposés, budget/coût/états accepted-delivered-bounce/ambiguity/replay validés ; aucun envoi actuel |
| WhatsApp manuel | DELIVERY/SIGNING, droit contracts.deliver, lien/code séparés, URL client atteignable | ouverture wa.me/contact/copie au destinataire seulement sur accord ; aucun fournisseur WhatsApp Cloud/API ajouté ni envoi automatique |
| Sheets | SHEETS/A4, GOOGLE_CLIENT_ID/SECRET, gateway/encryption/keyId/historiques, HTTPS callbacks `/fr/app/sheets/callback` et `/ar/app/sheets/callback`, scopes existants minimaux et une destination synthétique | OAuth/refresh/metadata/écriture sont déjà des appels fournisseur : scope propre, un fichier test et budget explicite ; même ligne/CAS/reprise sans double création |
| Rappels/recovery | A3, politiques/limites/fenêtres d'expiration, Delivery prêt ; Email/worker prêts si dispatch | aucun schedule/dispatch/ré-envoi ambigu implicite ; nouveau token uniquement via transition existante et scope approuvé |
| Workers/A5 | clé gateway + bearer indépendant, WORKER_ORIGIN HTTPS en production, CONCURRENCY=1/POLL_MS=5000, inventaire des tâches/schedules/clé historique, health/arrêt | aucun démarrage automatique ; campagne actuelle budget0. Autorisation ultérieure finie des requêtes/run/temps, tâches allowlistées et schedules inconnus refusés ; rotation et cleanup exclus |
| Billing commercial | adaptation concrète transport/webhook encore absente ; sa clé DB est préparée sans inventer une variable consommée | aucun débit/carte/faux paiement. Prix/offres/fiscalité/legal et adaptateur restent différés avant commercialisation |

Origine : `http://localhost:3000` et écoute loopback restent inchangées maintenant. Sheets et worker Email exigent HTTPS. Pour inclure les intégrations dans **la même** bascule, le propriétaire doit choisir un point d'entrée HTTPS de développement approuvé et son certificat/accès/callbacks ; le preload actuel est volontairement lié à localhost et nécessite une adaptation versionnée contrôlée pour cette origine, **pas un retrait du contrôle**. Auth Site URL/Redirects FR/AR (`/auth/callback`, `/auth/password-callback`) et Google callbacks doivent alors être revus exactement, y compris flow dynamique, sans envoyer de mail de récupération. Webhooks publics seulement aux routes signées prévues ; `/api/internal/*` et readiness restent privés/bearer. Aucun tunnel, DNS, pare-feu, adapter réseau, VM, nouveau projet ou service activé par ce plan.

Le worker CLI actuel est un poller durable, pas une commande --once supposée. Les premiers tests peuvent viser des requêtes finies au endpoint interne autorisé ; toute campagne du vrai poller doit avoir arrêt/SIGTERM/budget et drain approuvés. Il peut réclamer n'importe quelle tâche DB éligible : valider l'ensemble des schedules avant lancement, pas seulement les flags Email/Sheets. Pas de cleanup/rotation déguisé en health.

## 8. Lot 6 — profil, build unique et campagne

Profil complet proposé (suffixes CONTRATPRO_*_VERIFIED) : conserver AUTH_ACCESS/CANONICAL_PROVISIONING/AGENCY_WRITES/CLIENTS ; ajouter VEHICLES/RENTALS/DOCUMENTS/A1/A2/SIGNING/DELIVERY/A3/BILLING/A4 **après** leurs bindings/ressources/droits/plan. RESEND et SHEETS seulement avec prérequis et budgets externes approuvés ; A5 séparément avec schedules/runner autorisés. STORAGE_CLEANUP=false ; diagnostic E1=0 ; Google Auth optionnel et paiements commerciaux off. Aucun fichier .env actif modifié. Le profil n'est pas une autorisation de toutes les mutations exposées.

Toutes les clés/flags/origine/assets/font/converter de la version retenue doivent être figés **avant** la compilation finale. Ni prochain build ni stop/restart ne sont autorisés ici. Procédure future : propriétaire arrête son PID courant dans son terminal → port libre vérifié → build production avec preload stderr validé et TypeScript non sauté → préparer `.next/standalone/apps/web/public` et `.next/standalone/apps/web/.next/static` → foreground `server.js` bindé127.0.0.1:3000, origine approuvée. NODE_OPTIONS/policies conservés ; aucun détachement Start-Process générique. Si un fournisseur est configuré seulement après cette bascule, un autre restart peut être nécessaire : ne pas promettre zéro restart malgré une config manquante.

Campagne complète, dans la même session et sous mutations/budgets approuvés :

1. E1 restant : login/logout, refresh/persistance, expiration/révocation/invalidité, protected routes, identité sans agence vs session absente, autres comptes/roles. Récupération ancien compte annulée, NOT TESTED avant production ; aucun mail/reset nouveau.
2. E2 : agence/rattachement/owner/uniqueness déjà acceptés réutilisés ; drafts/reprise/idempotence/concurrence et changement d'agence à compléter sans rejouer la création existante. Nouveau header/contexte/Archives/recap et dashboard réels à vérifier ; aucune acceptation visuelle inférée des tests.
3. Clients/conducteurs et Véhicules : CRUD/recherche/filtres/paging/archives logiques, documents/permis/identité synthétiques, driver principal/secondaire et capture historique, disponibilité/états/refus d'édition liés aux locations.
4. Locations : draft→confirm→start→return/complete, annulation/prolongation/conflits, départ/retour/lieux/dates/timezone, cautions/acomptes/paiements/reversal fictifs, totaux/solde/reçus/concurrence, pas paiement bancaire réel.
5. Templates PDF/DOCX FR/AR, clauses versionnées/custom/mapping, preview périmé/freshness, confirmation/numérotation/génération/immutable versions/download privé/quotas. Quatre sources préparées, conversion/rendu réel/visuel encore à démontrer.
6. Signature agence puis client typed/drawn, désignation/consentement/code distinct/invitation/expiry/revoke/rate/replay, finalisation/idempotence/crash/recovery/proofs/PDF final, intégrité après changement de branding/modèle et historique.
7. Livraison Email/WhatsApp, rappels et recovery seulement au scope externe autorisé, preuves prepared/sent/delivered distinctes, ambiguïté sans retry aveugle ; aucun message fictivement déclaré envoyé.
8. Sheets OAuth/connexion/déconnexion, outbox même ligne après changement du même contrat, absence de doublon/concurrence/reprise/création ambiguë/destination refusée, historique/resync borné.
9. Team/rôles/signataires/branding/logo/settings, invitations et accept/refus/revoke/version/dernier-owner, permissions par action ; aucun droit métier implicite global. Archives/search/mark et préservation PDF signé.
10. Abonnements/usage/réservations/release/refus et history ; pas de dépassement artificiel du plan principal en créant50 contrats juste pour tester. Négatifs quota sous petite fixture/plan séparés sur second tenant uniquement si autorisés ; sinon statut BLOCKED explicite, pas PASS depuis D2 synthétique.
11. Négatifs JWT et interagences sur vrais RPC/API/URLs/Storage, accès direct hors navigation, user switch/state reset, tampering/replay/rate/CSRF/malicious PDF/DOCX, log/privacy, refus plateforme pour owner. Les tests synthétiques ne remplacent pas ces résultats.
12. Workers/opérations/health/readiness/leases/concurrence et arrêt uniquement avec scope fini approuvé ; FR/AR/RTL/mobile/keyboard/accessibilité et fidélité du redesign/dashboard authentifié audit séparé conservé. Aucun audit visuel déclaré aujourd'hui.

## 9. Livrables, tests et commandes sûres maintenant

Paquet `scripts/stage-e-operational-v1/` : campaign.json, gateways.json, owner-decisions.json, evidence.mjs, operations.mjs, SQL bootstrap **proposal** et postcheck read-only, générateur de fixtures, contrôles/font, tests et manifest. Ce sont des scripts préparatoires et composants injectables, **pas un CLI de mutation à lancer maintenant**. L'entrée privée réelle avec ACL/route/CA/identités/approbations n'est pas encore liée, ne pas prétendre pouvoir exécuter le lot global immédiatement.

Manifest du paquet : SHA-256 `2c095c8652aeccfeed2edd3750eb2ab64ef9caa57c862a1120f8d41900322f1d`,21 fichiers liés (sources/tests/crypto réutilisée/config de test/manifests et six assets). Aucun secret dans ces bindings ; création exclusive, aucune réécriture d'un paquet antérieur. Le profil proposé et les preuves originelles sont conservés.

Commandes de vérification locale seulement, via lean-ctx, aucun secret/réseau/provider :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe' -c 'node scripts/stage-e-operational-v1/prepare.mjs check'
# Après création du manifest du paquet :
& 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe' -c 'node scripts/stage-e-operational-v1/package.mjs check'
```

Résultats locaux :15 tests Node opérationnels +14 régressions Readiness = **29 PASS**,5 tests de vrais fichiers source PDF/DOCX/config/fill = **5 PASS**, glyph audit Arial FR/AR sans manquant sur échantillon ; aucune conversion DOCX. Transport de provisionnement entièrement **simulé**, incluant échec partiel/rollback/refus d'écrasement/mismatch/guard logging/SQL injectée/COMMIT inconnu/fermeture non confirmée et session déjà redacted sans nouveau SET. Enveloppe chiffrée testée uniquement avec clés/passphrase synthétiques Unicode et tampering/source drift. SQL analysé, pas SQL exécuté ; compilation PL/pgSQL DO non démontrée. Premier lancement fixtures sans fichier trouvé corrigé dans la config de test, sans changer les assertions produit. Ancien paquet31 bindings et artefacts actifs inchangés ; pas de rerun D1/D2 ou full MVP. Aucun code produit/Next, migration, dépendance ou UI modifié par ce lot ; pas de nouvelle compilation/acceptation visuelle annoncée.

**GO préparation et revue propriétaire. NO-GO pour exécuter globalement tant que les décisions/bindings ci-dessus restent ouverts.** Prochaine autorisation précise à regrouper : plan et attribution + rôle additif ciblé ; autorité plateforme/AAL2 ; création/provision des clés privées et backend Storage ; moteur/polices ; origine/providers/budgets/fixtures. Puis seulement une autorisation d'arrêt/build/restart. Le périmètre P0–P12 complet, E1/E2/interagency/UI, production/recovery et décisions commerciales/légales restent intacts. Aucun commit/push/déploiement.
