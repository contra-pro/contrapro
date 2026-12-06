# ContratPro — provisionnement groupé privé V2

Suite2026-12-02 : bootstrap fondateur/postcheck PASS propriétaire. Le [point consolidé courant](stage-e-current-provisioning.md) catalogue+gateways est intégré/testé/pinné80bindings sous vraie preuve Email OTP, sans trial ; V2 ci-dessous reste historique/immuable. Aucun changement de ses36bindings, pas de nouvel Enroll/Bootstrap/Run à exécuter. Résultat réel du nouveau setup encore absent ; qualification DOCX bloquée séparément, aucun trial prématuré.

**Historique conservé — 2026-12-02 : [suite actuelle sous Email OTP](stage-e-current-provisioning.md).** L'Admin indépendant, sa vérification Email OTP et son rattachement/live access sont validés par le propriétaire. Ne plus lancer EnrollAdminTotp, BootstrapAdmin ou Run ci-dessous. V2/36 bindings restent intacts ; les assertions AAL2 ne sont pas compatibles avec la politique appliquée0029 et ne doivent pas être contournées. Les primitives privées seront réutilisées après adaptation explicite de l'authentification ; aucune clé/permission/trial ni bascule implicite.

**Orientation actuelle 2026-11-30 :** [runbook hybride unique](stage-e-hybrid-owner-runbook.md). V2 reste immuable pour Check/EnrollAdminTotp/BootstrapAdmin. Ne plus utiliser son Run monolithique pour la suite : ses préconditions ne conviennent pas après provisioning partiel et son builder catalogue historique ne respecte pas le contrat reason/plan. Le nouvel appelant séparé corrige ce contrat et sépare Catalog/Gateways/Trial/Signer sans modifier V2 ni ses36 bindings. Aucune exécution distante autorisée ici ; le reste du document conserve l'état historique.

Suite après preuves réelles2026-11-30 : Assess et SQL authority_readiness concordants, compte Auth dédié créé manuellement par le propriétaire, cible/candidat1 et aucune identité/mapping/facteur plateforme. Aucun JWT aal2 encore prouvé. [Séquence exacte future EnrollAdminTotp/BootstrapAdmin/Run, trois captures et porte avant trial](stage-e-provision-owner-window.md) préparée ; autorisations mutatrices encore manquantes. V2 et ses36 bindings restent inchangés ; contrôles en lecture seule clos dans leur portée, pas de rejeu.

Suite propriétaire,2026-11-30 : **Check PowerShell→Node PASS**, EXECUTABLE_PACKAGE_VERIFIED_NO_CONNECTION/projet attendu. Le script chargé/parsé et la branche Check sont validés selon ce résultat ; l'ancien blocage AST agent ci-dessous reste historique, pas un prérequis à répéter. Prepare/ACL/saisie privée/SQL/Auth/MFA n'en sont pas déduits. [Prochaine intervention groupée en lecture seule : Prepare/Assess et mapping/facteurs du candidat](stage-e-authority-owner-sequence.md). Aucun bootstrap ni Run implicitement autorisé ; paquet V2 inchangé.

2026-11-30 UTC. Préparation locale exécutée ; **aucune exécution distante autorisée par ce document**. Les orientations des six lots sont approuvées : plan technique14jours/montant0/limites finies, attribution cible seule, bootstrap additif, owner conservé, signataire explicite, sept gateways, LibreOffice candidat, documents synthétiques FR/AR et préparation des intégrations. Les anciennes approbations false de V1 sont conservées comme photographie historique, pas comme annulation de cette décision. Paiements, tarification et production restent différés.

Manifest V2 : `a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f` ;36 fichiers liés, entrée : `scripts/stage-e-provision-v2/operator.ps1`. V1 et ses21 bindings restent inchangés. Aucun fichier produit, flag, environnement actif, compte, schéma, permission distante ou migration modifié. Le serveur propriétaire21244 reste actif sur127.0.0.1:3000. Les corrections groupées précédentes restent à basculer une seule fois.

## 1. Autorité réelle, et décisions restant à autoriser

La garde existante `app_private.billing_admin()` exige le **JWT Supabase Auth de l'application** avec `aal2`, son `auth.uid()`, une ligne correspondante dans `app_private.billing_admin_subjects` et une identité `platform.admin_identities` active. Le MFA du Dashboard Supabase ne remplit pas ce contrat. Aucune injection de claims, aucun service-role pour appeler Billing, aucun appel direct à la fonction privée de catalogue.

Le CLI valide `getUser` puis `getClaims` (JWKS SDK), sujet UUID concordant, issuer du projet, audience/role authenticated et expiration avec marge120s. Il réalise un challenge TOTP réel puis vérifie à nouveau aal2. Deux sessions privées distinctes : administrateur plateforme indépendant, fondateur de l'agence cible. L'administrateur ne doit être ni ce fondateur ni membre actif d'une agence. Les sessions CLI sont jetées avec logout **local**, sans logout global du navigateur propriétaire.

| Action future | Effet exact | Autorisation supplémentaire nécessaire |
|---|---|---|
| Check | Vérification locale de tous les hashes/ressources, aucune lecture .env ou connexion | Préparation locale déjà autorisée ; exécution soumise aux politiques existantes |
| Prepare | Nouveau répertoire privé exclusif, sans clés ni connexion | Préparation locale ; jamais réutiliser une tentative |
| Assess | Connexion SQL TLS, transactions READ ONLY/ROLLBACK ; cible/fondateur et nombre de mappings administrateur actifs | Une fenêtre de lecture distante bornée |
| EnrollAdminTotp, si aucun facteur | Login d'un **compte existant indépendant** contrôlé, création/vérification TOTP ; QR dans fichier local privé, aucun mapping plateforme | Autorisation explicite de modifier le MFA de ce compte et d'accepter la révocation de ses autres sessions ; aucun nouveau compte |
| BootstrapAdmin, si mapping absent et aucun mapping actif | Après vrai aal2, une identité plateforme active et un mapping du sujet existant, en transaction ; aucune appartenance agence ni GRANT SQL | Autorisation explicite de ce bootstrap administratif **indépendant** ; les orientations du bootstrap agence ne valent pas ce privilège plateforme |
| Run | Clés/coffre, rôle additif cible, sept gateways initiales, catalogue par RPC administrateur, trial par RPC fondateur, signer-grant par A1, postchecks, fichier runtime privé non chargé | Autorisation explicite unique des mutations et de la génération/provision des11 clés ; comptes sous contrôle confirmés |
| Ressources/providers/fixtures/bascule | Voir sections4–7 | Autorisations distinctes ; jamais déclenchées par Run |

Si un administrateur existe, choisir ce compte réellement habilité ; BootstrapAdmin retourne sans mutation si son mapping actif est déjà valide, et refuse d'en créer un autre si un mapping actif existe. Un mapping désactivé/conflictuel n'est jamais remplacé. Un compte qui a déjà un facteur ne passe pas par EnrollAdminTotp. Plusieurs facteurs TOTP vérifiés => arrêt pour sélection explicite, aucune suppression automatique. Le besoin réel de bootstrap reste **inconnu avant Assess**, pas réputé établi par la présence des rôles techniques NOLOGIN.

Référence SDK : [challengeAndVerify](https://supabase.com/docs/reference/javascript/auth-mfa-challengeandverify), [getClaims](https://supabase.com/docs/reference/javascript/auth-getclaims). L'enrôlement est optionnel et futur, pas une nouvelle procédure de récupération des anciens comptes. La récupération de mot de passe annulée reste NOT TESTED avant production, aucun e-mail/reset à envoyer.

## 2. Sécurité du point d'entrée réel

Il s'agit d'un opérateur exécutable PowerShell→Node→`pg`/Supabase SDK installés, et non seulement de builders injectables. Les tests utilisent exclusivement des doubles DB/Auth et secrets synthétiques ; son efficacité distante reste NOT TESTED.

- Projet fixe `gllsiklbvqpxzucvkehw`, URL Auth du même projet. Route session pooler existante `aws-0-eu-west-1.pooler.supabase.com:5432`, basepostgres, loginpostgres.gllsiklbvqpxzucvkehw. TLS vérification CA **et hostname** obligatoire ; aucun `rejectUnauthorized=false`. CA existante SHA70072358…f3b7 et Node SHA3331e1ff…b4a5 liés dans bindings.json. Rôle/base/version170011 vérifiés dans chaque session. Le login SQL postgres est administratif, **pas least-privilege** ; cette autorité limitée dans le temps doit être explicitement acceptée, sans ajouter de droits.
- Runtime : absent/vide/blanc ou **exact** `NODE_OPTIONS=--dns-result-order=ipv4first` uniquement, même règle PowerShell/Node. Mix/preload/debug/loader/instrumentation, variables PG/Supabase/TLS conflictuelles et garde A6 active pour une action distante => arrêt. Ne jamais effacer/écraser une variable ni modifier lean-ctx/policies pour réussir.
- Aucun chargement automatique Next/dotenv. Lors d'une action distante uniquement, le fichier local .env est lu comme texte privé pour extraire URL et clé **publique** du projet, sans importer ses autres valeurs dans l'environnement. Les clés privilégiées sont refusées comme clé publique.
- Racine `%LOCALAPPDATA%\ContratPro-E-provision-v2`, tentative `attempt-<32hex>` créée exclusivement ; ancêtres sans reparse/junction/symlink, ACL héritage désactivé, propriétaire courant/SYSTEM FullControl seulement. Composant filesystem V2 éprouvé réutilisé sans modification. L'exécution exige une autorisation15min/action/hash/token dans cette tentative, puis marqueur `used.json` exclusif. Un second lancement est refusé. Pas de dossier réutilisé ni d'écrasement des preuves.
- Secrets saisis masqués dans le **terminal propriétaire privé**, transport STDIN JSON/base64 UTF-8 vers le seul PID enfant possédé. Jamais chat, arguments, variables d'environnement de transport, presse-papiers, stdout, diagnostic brut ou fichier de mot de passe. Limites4096 unités UTF-16/8192 octets UTF-8, frame16Kio. BSTR et buffers explicitement nettoyés ; les chaînes managées ne permettent pas de garantir un effacement physique intégral de la mémoire. Pas de transcription/enregistrement/capture de ce terminal ni de partage du QR privé.
- SQL : statement5s, lock1s, idle transaction30s, connect10s/query10s, history limitée30 lignes. Les paramètres secrets ne sont envoyés qu'après vérification de `log_parameter_max_length=0` et `log_parameter_max_length_on_error=0` dans la transaction. Si SET LOCAL minimal est refusé, **stop**, aucun GRANT ou changement global de logs. [Sémantique PostgreSQL17 des logs](https://www.postgresql.org/docs/17/runtime-config-logging.html#GUC-LOG-PARAMETER-MAX-LENGTH). La politique des logs gérés/du transport doit aussi rester compatible ; ne pas prétendre contrôler tous les journaux du fournisseur.
- HTTP : projet exact HTTPS seulement, redirects interdits, timeout15s, budget global30 requêtes ; chemins limités login/user/JWKS/logout local/MFA et trois RPC nommées. Aucun signup/recover/OTP email/SMS/Resend/Google/Storage dans cet opérateur. Fenêtre15min, pas de retry automatique. Expiration ou interruption : fermeture/terminaison du **seul processus enfant** ; aucune action sur le serveur21244.
- Journal privé fsync avant chaque mutation et chaque checkpoint, reçus exclusifs séparés et reçu PowerShell PID/exit. Le succès d'une phase n'implique pas un rollback global possible : voir section3. Ce dispositif suppose un poste et un utilisateur Windows de confiance ; ce n'est pas un coffre résistant à un attaquant déjà exécuté sous le même compte.

## 3. Ordre transactionnel, contrôles et échecs

| Phase | Avant | Mutation | Après / échec |
|---|---|---|---|
| Autorité | Cible active unique et créateur canonique ; compte indépendant, JWT/MFA réels | Bootstrap plateforme optionnel, séparément approuvé | Mapping actif vérifié dans une nouvelle transaction RO ; commit douteux => revue, pas rejeu |
| Préflight Run | History exacte0000–0028/29 ; founder JWT concordant ; owner+agency.manage seuls, membership unique ; droits existants5 ; rôle additif absent ; abonnement0 ; sept tables de clés0 ; aucun ancien ciphertext Delivery/Sheets ; catalogue absent ou policy strictement identique | Aucune | Chaque précondition journalisée ; tout drift arrête **avant** génération |
| Coffre | Nouvelle passphrase indépendante >=24 caractères, confirmée ; JWT revalidés |11 clés CSPRNG32 octets distinctes ; coffre AES-GCM/PBKDF2 via crypto existante | `gateway-vault.enc` exclusif/fsync **avant** la première écriture distante ; jamais passphrase de backup réutilisée |
| Rôle agence | Source V1 conservée, interlock humain dédié, verrou advisory et owner/cible revérifiés | Rôle `dev_acceptance_operator_v1`, cinq droits `billing.view`, `billing.manage`, `contracts.deliver`, `sheets.view`, `sheets.manage`, un lien au seul fondateur | Transaction interne atomique, owner conservé ; ni `member-role` remplaçant ni wildcard ni permission globale |
| Gateways | Nouvelle connexion, logging0, verrou, zéro clé et ciphertext revérifiés | Sept INSERT paramétrés en **une transaction** | Sept comparaisons booléennes paramétrées avant COMMIT ; rien de secret en sortie ; COMMIT sans acquittement => UNKNOWN, jamais retry |
| Plan/trial | Policy existante exactement identique ou ID nouveau ; pas de souscription | `contratpro_billing_platform('catalog')` avec JWT admin aal2, puis `contratpro_billing_agency(...,'trial')` avec JWT fondateur et billing.manage | RPC transactionnelles/receipts/audit existants. Catalogue global ; **attribution à la seule agence cible**, pas restriction globale du catalogue inventée. Trial14jours à compter de l'appel ; aucun compteur de quota contourné/prérempli |
| Signataire | Membership cible/revision actuelle ; abonnement et A1 prêts | `contratpro_a1` signer-grant, payload signé avec clé A1, vrai JWT fondateur | Droit protégé contracts.sign + signer enabled par mécanisme existant, pas INSERT manuel dans ces tables |
| Postchecks | Lecture indépendante | Aucune mutation DB | Owner/manage, cinq droits, plan/période/limites/features, signer1, sept présences vérifiés. Fichier privé `runtime.env`10 variables issu des mêmes valeurs comparées, **non chargé** et non copié dans .env.local |

Limites du plan conservées : contracts50, vehicles20, team6, templates12, documents200, signatures100, email50, sheets1, storage268435456 octets. Pour Sheets, une connexion courante par PKagency_id ; pas de compteur de réservation numérique inventé. Plan technique0MAD, aucun paiement/facture commerciale/offre tarifaire.

**Sur toute erreur :** arrêter, garder le dossier complet/coffre/journal/receipt/operator-exit. Ne pas relancer Run dans une autre tentative : son préflight refusera un état partiellement provisionné. Examiner d'abord le dernier checkpoint et les reçus RPC par les contrôles en lecture seule déjà préparés ; une requête dont le commit est ambigu nécessite un contrôle indépendant. Aucun DELETE, reset, annulation synthétique de l'historique ou rotation de clés comme raccourci. Une continuation éventuelle sera bornée au checkpoint réellement prouvé. Chaque phase HTTP peut déjà être commise ; une erreur ultérieure ne l'annule pas.

Les sept clés et les quatre clés auxiliaires sont nommées par `gateways.json`/workflow.mjs. `runtime.env` contient les six gateways actuellement consommées, DELIVERY_ENCRYPTION_KEY, DELIVERY_DERIVATION_KEY, SHEETS_ENCRYPTION_KEY, MAINTENANCE_ACCESS_SECRET (préfixe CONTRATPRO_). La gateway Billing reste dans le coffre/DB, aucune variable fictive ajoutée : transport de paiement commercial non implémenté/différé. Ne pas changer AUTH_FLOW_SECRET ni les historiques de clés. Le fichier runtime privé contient du plaintext nécessaire au futur processus, protégé par ACL ; le coffre sert à la conservation chiffrée. Ne jamais partager, versionner, Get-Content/Set-Clipboard ou enregistrer runtime.env. Conservation/retrait ultérieurs à autoriser, aucun nettoyage actuel.

La concordance **clés provisionnées ↔ fichier staged** est préparée. La concordance **application réellement redémarrée ↔ Supabase** reste à démontrer lors de la bascule : charger exactement ce fichier avec une adaptation versionnée du lancement, comparer de nouveau les7 valeurs en privé et exercer les lectures métier autorisées sous JWT. L'opérateur ne change aucun flag et ne prétend pas que le processus actuel les utilise.

Revoir aussi les événements privés de fermeture : `private-session-disposed` doit porter ok=true ; `private-session-disposal-unconfirmed` ou ok=false ne prouvent pas le logout CLI. Le statut de postcheck des données ne doit alors pas être transformé en acceptation de fermeture ni en GO de bascule. Le processus ne conserve pas les tokens sur disque ; une vérification/révocation supplémentaire éventuelle doit rester explicitement autorisée, sans retry aveugle ni logout global du propriétaire. Les tests E1 de logout/révocation de l'application restent distincts et ouverts.

## 4. Documents, LibreOffice et Storage invité : vrais prérequis

- Sources synthétiques réutilisées, non converties/non uploadées : `.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce/` : PDF/DOCX/config FR/AR, quatre modèles dans quota12. Aucune session de signature précréée qui expirerait avant campagne. Tester ensuite clauses/champs custom, preview/génération/numérotation/snapshot, consentement, agence puis client typed/drawn, preuves et PDF final privé/idempotent/historique.
- **LibreOffice Windows standard absent** : `C:\Program Files\LibreOffice\program\soffice.com` non trouvé lors du contrôle borné. Aucun téléchargement ni installation. Windows utilise soffice.com, Linux soffice ; profils jetables distincts, aucune instance GUI/profil utilisateur réutilisé ([options officielles](https://help.libreoffice.org/latest/en-US/text/shared/guide/start_parameters.html)). Installer LibreOffice seul ne suffit pas : l'adaptateur produit actuel est **ContainerDocxConverter**, piloté par `CONTRATPRO_DOCX_IMAGE`, pas un adaptateur natif Windows.
- L'adaptateur existant exige image déjà installée et digest-pinnée, pull=never, network=none, système RO, nonroot65534, capdrop/no-new-privileges,512Mio/1CPU/64PID, tmpfs128Mio, timeout30s/maxstdout64Kio, entrée RO/sortie dédiée et refus liens/fichiers trop gros. Il ne sera ni lancé ni substitué par un simple exec soffice sans confinement. Docker/VM non autorisés ici. Si l'on choisit LibreOffice natif Windows, il faut **une adaptation de code et un confinement vérifiable séparément approuvés** ; le flag ne suffit pas. Aucune relance du projet de restauration B2.
- Mesures ponctuelles du poste : RAM visible8260324Kio, libre2635692Kio (~2,51Gio),4 processeurs logiques, disqueC libre27655802880 octets (~25,76Gio). Ce n'est pas une réservation ni un GO de conversion ; relire avant essai. Proposition minimum avant conversions :2Gio disponibles,10Gio disque, concurrence1, conversion512Mio/30s, sortie bornée au maxUpload existant, séparer ressources Node/build. Docker Desktop nécessite ses propres prérequis/habilitations ([Windows](https://docs.docker.com/desktop/setup/install/windows-install/)), non établis ni installés ici.
- Arial Windows existant SHA`c9b76220a5be42ead4733611e417cd65c5fd8aeaa33eb56576ac378a37d130a1` : échantillons FR/AR sans glyphe manquant lors du contrôle précédent. Cela ne prouve ni licence de copie/Linux/embedding ni shaping/RTL/rendu PDF. Avant choix final : police statique compatible fontkit et convertisseur, empreinte/version, licence d'embarquement/distribution conservée, accents/ligatures/RTL/chiffres/font fallback, comparaison PDF/DOCX Windows/Linux. Une police Noto sous OFL est une candidate à vérifier, pas un fichier déjà présent ni automatiquement compatible ; conserver [OFL et notices](https://github.com/notofonts/arabic/blob/main/OFL.txt). Conserver aussi les licences/notices de la distribution LibreOffice retenue et ses dépendances. Aucune police copiée/installée maintenant.
- **Invité Storage** : le chemin existant `SigningStorage(null)` requiert `CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY`, secret backend Supabase du projet après résolution gateway de l'invitation et validation du chemin. Il donne une autorité projet privilégiée, **pas un JWT Storage minimal par agence**. Le CLI de provision n'en a pas besoin. Décision supplémentaire : accepter cette médiation serveur dans le projetdev, ou autoriser séparément une médiation moins privilégiée. Jamais NEXT_PUBLIC, navigateur, SQL Editor, logs, rapport ou bundle client. Aucun nouveau secret récupéré/créé ici. Post-activation : tester refus hors invitation/agence, path tampering, code/expiry/revoke, MIME/limites et absence de listing global ; Storage0objet initial ne prouve pas ces contrôles.

Le besoin fonctionnel invité est limité à GET/PUT des objets résolus par le gateway dans le bucket privé contract-documents, préfixe de l'agence vérifié ; `SigningStorage.remove()` refuse toute suppression. Aucun listing global nécessaire. L'autorité backend existante est plus large que ce besoin : ne pas la présenter comme une clé à privilèges minimaux. Les contrôles URL signée/download/final PDF sous JWT ou invitation doivent être acceptés réellement avant GO du parcours invité.

## 5. Interventions propriétaire à regrouper avant le build unique

| Ordre | Local / Supabase / fournisseur | Choix ou action future précise |
|---|---|---|
|1 | Local + Auth | Désigner compte Auth existant indépendant contrôlé ; autoriser Assess et, seulement si nécessaires, TOTP/bootstrap. Pas de compte supplémentaire ni modification automatique des comptes anciens. Vérifier terminal privé et policies sans les modifier |
|2 | Local | Choisir/autoriser moteur LibreOffice et confinement réaliste, installation/adaptation si nécessaire ; police/licence/ressources et vraie conversion synthétique. Toute installation reste à autoriser |
|3 | Origine/Auth | Pour Email partagé/Sheets, choisir **une origine HTTPSdev exacte** atteignable avec certificat valide et accès maîtrisé, proxy vers loopback3000, callbacks et interlocks adaptés **en version séparée**. Le preload actuel reste lié à http://localhost:3000 et ne doit pas être affaibli. Sans HTTPS choisi, intégrations concernées NO-GO ; aucun tunnel/DNS/firewall/réseau modifié |
|4 | Supabase | Décider autorité Storage invité backend ; préparer son stockage serveur privé et revue de l'absence client/log. Bucket contract-documents privé PASS propriétaire conservé ; vérifier ensuite accès JWT réels, pas recréer le bucket |
|5 | Email | SMTP Auth déjà configuré reste distinct du fournisseur métier Resend. Préparer CONTRATPRO_RESEND_API_KEY, CONTRATPRO_EMAIL_FROM, REPLY_TO éventuel, domaine vérifié, CONTRATPRO_RESEND_WEBHOOK_SECRETS, endpoint signé HTTPS `/api/delivery/resend`, destinataires propriétaires contrôlés. Pas de mail/test/fournisseur activé ici |
|6 | Google Sheets | Projet OAuth choisi, clientID/secret, consent/test-user propriétaire, Sheets/Drive API/scopes existants minimaux. Callbacks exacts HTTPS `/fr/app/sheets/callback` et `/ar/app/sheets/callback`. Un fichier synthétique choisi/créé dans scope futur approuvé. Variables CONTRATPRO_GOOGLE_CLIENT_ID/SECRET, SHEETS_KEY_ID=v1 et historique explicite ; aucune connexion OAuth/refresh maintenant |
|7 | WhatsApp manuel | Contact de test contrôlé et liens invités atteignables ; pas d'API WhatsApp Cloud ni envoi automatique ; ouverture/transmission future explicitement budgétée |
|8 | Fixtures de sécurité | Autoriser **une seconde agence synthétique** et affectations minimales à des comptes existants distincts contrôlés, sans donner d'accès à la première ; aucun nouvel Auth implicite. Préparer rôles autorisé/refusé/signer, quota faible séparé si négatifs. En l'absence d'autorisation, tests interagences restent BLOCKED |
|9 | Workers/reminders | Inventorier toutes tâches/schedules éligibles avant premier claim ; allowlist opérations, concurrence1/poll5000, bearer et gateway différents, origine HTTPS si requise, fenêtre/arrêt/drain. Poller actuel durable, pas de --once inventé ; aucun lancement par provisionnement. Rotation et cleanup exclus |
|10 | Supabase privé | Autoriser Run seulement quand ressources/providers retenus sont prêts pour éviter de consommer inutilement les14jours. Setup unique puis postchecks ; aucun flag actif changé |
|11 | Bascule + campagne | Geler profil/config/ressources/origine/autorités et budgets, tests finaux, puis autorisation d'un arrêt/build/restart standalone. Copier public/static, écouter127.0.0.1:3000 et vérifier clés réellement chargées/navigation/JWT ; pas de build ou stop maintenant |

Rappels/recovery de signatures restent dans le périmètre via transitions normales, sans bypass d'expiration/horloge ni silent extension. Le cleanup manuel et STORAGE_CLEANUP restent fermés. Les clés fournisseurs/certificats viennent de leurs consoles/mécanismes, pas du générateur HMAC. L'API OAuth Google de connexion utilisateur optionnelle n'est pas le connecteur Sheets requis.

## 6. Budgets d'acceptation proposés, à autoriser avant effets

Le quota DB ne constitue pas une autorisation d'effet externe. Campagne synthétique :0 nouveaux Auth,12 clients/conducteurs,8 véhicules,20 locations/contrats,4 modèles,24 sessions de signature au maximum ; les limites techniques plus haut restent appliquées. Une seule agence cible pour Run ; deuxième agence et scénarios quotas séparément approuvés.

Proposition externe conservatrice : **10 requêtes d'envoi Email au total** (rappels/recovery/retries inclus, aucun retry ambigu), destinataires allowlistés ; **un contact WhatsApp manuel**, au maximum2 transmissions explicitement vérifiées ; **un fichier Sheets/une connexion par agence,50 requêtes Google maximum**, OAuth/refresh/list/write/revoke compris ; budget financier propriétaire à confirmer, pas de gratuité garantie. Les effets seront comptés dans reçus/compteurs avant chaque déclenchement ; ces nombres sont un protocole d'autorisation, pas une limite globale déjà imposée par un nouveau module serveur.

Workers : budget actuel **0**. Première future campagne proposer10 appels internes au maximum/concurrence1/fenêtre10min, tâches identifiées uniquement, puis stop/drain vérifiés ; le vrai poller nécessite sa propre durée/arrêt/claim budget. Ne pas l'utiliser pour limiter artificiellement un provider s'il peut réclamer d'autres schedules. Aucun paiement réel, aucun nettoyage, aucune rotation. Stop au premier destinataire/destination inattendu, ambiguity, permission/tenant/compteur déviant ou coût non validé.

## 7. Commandes propriétaire regroupées

**Ne pas exécuter les actions distantes avant l'autorisation supplémentaire de la table1.** Terminal privé PowerShell7, policies existantes, aucun bypass/variable effacée. Si lean-ctx ou la policy bloque une commande, conserver la commande exacte et arrêter ; ne pas ajouter une allowlist globale, lancer un autre shell ou détacher un processus pour la contourner.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
$paquetE='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f'
$operateurE='C:\Users\lenovo\contratpro\scripts\stage-e-provision-v2\operator.ps1'
& $operateurE -Action Check -PackageSha256 $paquetE

# Création locale exclusivement : aucun secret/connexion/flag.
function New-ContratProEAttempt {
    $preparationE = & $operateurE -Action Prepare -PackageSha256 $paquetE -PrivateTerminal
    ($preparationE | ConvertFrom-Json).capture
}

# SEULEMENT APRÈS autorisation de lecture distante :
$tentativeE=New-ContratProEAttempt
& $operateurE -Action Assess -PackageSha256 $paquetE -CaptureDirectory $tentativeE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeRemoteRead
# Confirmation exacte : E2-ASSESS-REAL-AUTHORITY-READONLY
```

RouteAndCaConfirmed signifie route session/CA pin encore valides et projet exact vérifiés, pas simple consentement aveugle ; un hash différent arrête le script sans régénération. Assess demande uniquement le mot de passe SQL masqué. Ne jamais le transmettre ici.

```powershell
# SI facteur absent, ET autorisation distincte de modification MFA de ce compte :
$tentativeE=New-ContratProEAttempt
& $operateurE -Action EnrollAdminTotp -PackageSha256 $paquetE -CaptureDirectory $tentativeE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizeMfaEnrollment -MfaSessionRevocationAcknowledged
# Token : E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT
# Ouvrir manuellement le fichier mfa-enrollment.html affiché, localement/privé,
# scanner dans l'authenticator du propriétaire, saisir une fois le TOTP masqué.
# Ne pas partager QR/URI/capture. Erreur => STOP, pas nouveau facteur/retry automatique.

# SI mapping absent, aucun mapping actif, ET bootstrap plateforme explicitement autorisé :
$tentativeE=New-ContratProEAttempt
& $operateurE -Action BootstrapAdmin -PackageSha256 $paquetE -CaptureDirectory $tentativeE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizePlatformAdminBootstrap
# Token : E2-BOOTSTRAP-ONE-INDEPENDENT-AAL2-ADMIN

# APRÈS autorisation de génération/provision/plan/rôle/signer, ressources prêtes :
$tentativeE=New-ContratProEAttempt
& $operateurE -Action Run -PackageSha256 $paquetE -CaptureDirectory $tentativeE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled `
    -AuthorizeProvisioning
# Token : E2-PROVISION-TEST-AGENCY-KEYS-PLAN-SIGNER
```

Chaque commande s'arrête sur erreur, ne jamais copier-coller automatiquement toute la séquence. Si administrateur/MFA existants vérifiés, ne pas exécuter les étapes optionnelles. Run demande SQL, compte admin+TOTP, fondateur puis nouvelle passphrase/coffre ; aucune saisie de clé backend Storage ou fournisseur dans cet opérateur. Sortie attendue après succès réel seulement : TEST_AGENCY_PROVISIONING_POSTCHECK_PASSED, flags inchangés/serverRestarted=false. Conserver tentatives et preuves ; ne pas ouvrir le contenu des fichiers secrets.

**Limite de vérification PowerShell actuelle :** lean-ctx a rejeté avant exécution l'appel AST `[System.Management.Automation.Language.Parser]::ParseFile(...)` (« shell allowlist », split erroné signalé). Aucun allow/bypass/policy changé. Les contrats PS sont relus/testés statiquement ; le parsing AST et le transport réel **PowerShell→Node** ne sont donc pas déclarés PASS. Le transport **Node enfant réel** Unicode et les appels simulés passent. Avant une fenêtre distante, le propriétaire doit d'abord obtenir le parsing local/Check via une exécution permise. Commande de syntaxe locale proposée dans son terminal, uniquement si sa policy l'autorise :

```powershell
$tokensE=$null
$erreursE=$null
[void][System.Management.Automation.Language.Parser]::ParseFile($operateurE,[ref]$tokensE,[ref]$erreursE)
if($erreursE.Count -ne 0){throw 'Syntaxe opérateur non validée; arrêter'}
# Puis Check et Prepare ci-dessus ; aucune connexion à ces étapes.
```

## 8. Profil complet, résultats et prochaine porte

Reprendre la [matrice exhaustive des modules](stage-e-grouped-activation-plan.md) et la [campagne complète](stage-e-operational-unblocking-v1.md#8-lot-6--profil-build-unique-et-campagne). Ce document ne réduit pas le MVP :

| Groupe | GO actuel | Condition avant activation/acceptation réelle |
|---|---|---|
| Clients/conducteurs, véhicules | Clients liste réelle déjà PASS ; CRUD/non-owner/tenant non acceptés | Profil flags déjà prévu, plan/admissions, JWT/RPC/RLS effectifs et fixtures approuvées |
| Locations/départs/retours/prolongations/cautions/paiements de caisse | Préparation | A1/RENTALS, permissions effectives locales à l'agence, plan, cycle complet/concurrence ; pas paiement bancaire |
| Modèles PDF/DOCX/clauses/champs/prévisualisation/génération | NO-GO complet | Renderer/font/Storage, moteur DOCX confiné et installé/testé, plan, assets/rendu FR/AR/RTL acceptés |
| Signatures agence puis client typed/drawn/preuves/PDF final | NO-GO | Signer-grant, SIGNING/clé, Storage invité explicitement approuvé, consentement/ordre/expiry/idempotence/tenants réels |
| Email, WhatsApp manuel, rappels/recovery | NO-GO effets | Delivery keys, droits contracts.deliver, HTTPS/destinataires/budgets et Resend si Email ; aucun envoi implicite |
| Google Sheets même ligne | NO-GO | A4/SHEETS, droits sheets.view/manage, gateway/encryption/OAuth/HTTPS/destination/budget |
| Billing/abonnements/quotas | Préparation technique14jours, pas commercial | Vrai admin aal2/catalogue, founder billing.manage/trial, stock/période/reservation/release/refus/quotas réels |
| Équipe/signataires/branding/settings | Préparation | A1/plan/droits explicites, invitation/dernier-owner/non-owner/agency-switch, serveur n'accorde jamais owner global |
| Archives | Préparation | Préconditions réelles Document/Rental/Billing selon la capability corrigée ; vérifier documents privés/historiques, pas seulement navigation |
| Workers/opérations/cleanup | NO-GO exécution | A5/bearer/clé/schedules/limites/arrêt approuvés ; cleanup/rotation restent désactivés |
| E1/E2, interagences, redesign, production | Obligations maintenues | Logout/expiry/revocation/roles, onboarding restant, négatifs JWT/Storage/tenants, FR/AR/RTL/mobile/accessibilité/fidélité dashboard ; recovery/ops/legal/prix avant production/commercial |

Vérifications ciblées courantes : **39 tests Node PASS** (18 V2 +15 V1 +6 Readiness), **5 tests de vrais assets PDF/DOCX/config PASS**, SQL généré parsé sans exécution, transport Node réel et doubles Auth/DB. Syntaxe Node runner/package PASS ; intégrité V1/21 bindings et comparaison des artefacts actifs PASS. Manifest V2/36 bindings vérifié après pin. Aucun nouveau TypeScript/Next produit changé ; anciens2093 tests/TS/ESLint restent l'évidence historique, pas un nouveau run de build. Aucun PASS distant/visuel déduit. Une première défaillance du double de test postcheck (mauvais ordre de reconnaissance de SQL dans le mock) a été corrigée dans le test, sans changer l'assertion produit.

Check Node réel sous garde d'isolation : EXECUTABLE_PACKAGE_VERIFIED_NO_CONNECTION ; aucun .env chargé/SQL/réseau de provisionnement. `package.mjs check` : PROVISION_V2_OFFLINE_INTEGRITY_VERIFIED,36 bindings. Whitespace des11 nouveaux fichiers source contrôlé par le vérificateur de paquet, `git diff --check` PASS. Dernière lecture du listener :127.0.0.1:3000/PID21244, inchangé. Aucun nouveau serveur ni processus de provisionnement distant lancé.

**Verdict : GO préparation/revue locale ; NO-GO exécution distante et bascule à ce stade.** Prochaine autorisation à regrouper : fenêtre Assess + actions MFA/bootstrap uniquement si nécessaires, génération/provision Run et, distinctement, décisions ressources/Storage/HTTPS/providers/fixtures/budgets ; parsing/Check locaux auparavant. Une compilation finale et un redémarrage seulement après prérequis effectifs de tous les parcours retenus. Les modules bloqués restent exigences MVP, pas omissions ni abandon. StageA/B1/V4 et D1/D2/migrations restent clos ; recovery production différée seulement pour développement sous décision propriétaire existante.
