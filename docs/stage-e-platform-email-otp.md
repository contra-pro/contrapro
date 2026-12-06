# Platform Admin — mot de passe puis Email OTP

## Clôture réelle — rattachement et accès plateforme validés

2026-12-02 UTC. Le propriétaire rapporte `active_admin_mappings:1,trial_started:false` et l'accès visuel réel à `/fr/platform`. Vérification Email OTP, rattachement et accès plateforme PASS dans cette portée. Ne plus exécuter le bootstrap ou ses diagnostics. L'écran facturation désactivée/catalogue non configuré reflète les gates de revue et le provisionnement restant, pas une perte d'identité. Reprendre le plan groupé MVP depuis les habilitations/catalogue/gateways/ressources sous la politique Email OTP actuelle ; ne pas réutiliser les opérateurs historiques AAL2 pour ces actions. Les validations de persistance prolongée, logout/révocation/expiration/négatifs encore non rapportées restent au tracker.

Suite unique : [Provisionnement groupé courant](stage-e-current-provisioning.md). Le prochain SQL est le contrôle READ ONLY des prérequis agence/catalogue/gateways, pas un diagnostic Auth ou un nouveau bootstrap Admin. Les sections d'incident ci-dessous sont conservées comme historique clos.

## Rattachement — diagnostic unique du garde bootstrap P0001

2026-12-02 UTC. Propriétaire : target UUID correct, mais exception groupée « Fresh real proof, independent identity and empty first-admin mappings required » (inline block line41). Vérification réelle Email OTP reste PASS. Ne pas déduire une expiration, un compte incorrect ou un mapping déjà présent sans résultat. Ne pas rejouer le bootstrap.

Dans le même projet gllsiklbvqpxzucvkehw, SQL Editor rôle postgres, exécuter une seule fois `supabase/verification/platform-email-bootstrap-readonly.sql` complet, en remplaçant uniquement l'UUID du CTE input. Transaction REPEATABLE READ READ ONLY, statement10s/lock2s/idle30s, ROLLBACK ; aucune prise de verrou ni mutation. Unique résultat `bootstrap_diagnostic`, booléens/compteurs/états seulement. `checks` distingue les conditions réellement utilisées ; `eligibility` en détaille les composantes et compare à la fonction effective ; `mappings` distingue toutes les lignes des seuls mappings actifs du target ; `proof_counts.complete_valid_proof_count` exige une même preuve satisfaisant tous les prédicats ; `latest_verified_proof` localise expiration, session et email. L'expiration visée est celle de la preuve administrative10minutes, pas celle du code/challenge5minutes. Une expiration observée maintenant ne prouve pas qu'elle existait à l'heure de l'ancien échec. Aucun nouvel OTP nécessaire pour exécuter ce diagnostic.

Parsing et contrôles de lecture/ROLLBACK :2tests hors ligne PASS ; aucune exécution SQL ni connexion distante par l'agent. Le résultat propriétaire doit déterminer la prochaine action ciblée ; aucune correction de données/permissions/compte/migration n'est préparée par supposition.

## Résultat réel courant — vérification réussie ; rattachement autorisé

2026-12-02 UTC. Le propriétaire confirme les messages « Votre connexion par mot de passe et code e-mail est vérifiée » et « Le rattachement administrateur doit encore être validé séparément ; aucun droit n'a été créé ». Vérification Email OTP réelle PASS (preuve observée dans le produit), rattachement toujours PENDING. Les anciennes étapes de diagnostic/configuration et leurs résultats restent ci-dessous en historique ; ne pas les rejouer. La persistance après lecture/refresh, la révocation et les tests négatifs restants ne sont pas déclarés PASS par cette seule observation.

Le propriétaire autorise maintenant **le bootstrap SQL existant**, pour ce même compte Auth Admin indépendant et sa preuve fraîche. Dans le SQL Editor du projet gllsiklbvqpxzucvkehw, database/role postgres : coller `supabase/verification/platform-email-bootstrap-admin.sql` complet ; remplacer seulement la déclaration `target uuid:='00000000-0000-0000-0000-000000000000'` par son UUID Auth existant, jamais l'UUID du fondateur ni les comparaisons de garde. Le script inchangé vérifie une preuve réelle non expirée (10minutes), le même email/session/compte éligible, les tables initiales vides, et insère atomiquement identité plateforme/mapping sous verrou. Aucun nouveau compte Auth, droit agence, trial ou gateway. Si une erreur survient, ne pas rejouer avant établissement du résultat exact.

Attendu : `active_admin_mappings:1,trial_started:false`. Ensuite, même profil navigateur : Actualiser l'état, puis ouvrir le lien plateforme proposé. Le mapping ne démarre pas le trial et ne change pas les flags ; les opérations encore désactivées restent distinctes d'une authentification réussie. Si la preuve a expiré, renouveler uniquement le parcours produit mot de passe + un code email huit chiffres manuel, puis exécuter le bootstrap une fois si aucun mapping n'a été créé. Aucun bootstrap, SQL ou appel distant exécuté par l'agent ; résultat propriétaire à recevoir avant clôture du rattachement.

2026-12-01 UTC. Implémentation de la décision propriétaire remplaçant l’exigence AAL2 par une politique applicative `password-email-otp`. **Migration0029 appliquée et postcheck PASS rapportés par le propriétaire ; configuration et test Email OTP réels encore à terminer.** Ce document remplace les instructions TOTP antérieures pour la suite de Stage E. Les preuves, comptes, facteurs et paquets historiques sont conservés.

## État courant — envoi/réception réels réussis, code Email OTP à huit chiffres

2026-12-02 UTC. Le propriétaire rapporte la résolution du refus SMTP pour le compte Admin après configuration du compte Resend associé à son adresse. Message réel **« Le code a été envoyé à l'adresse de votre compte. Il expire après5minutes. »**, email effectivement reçu avec **8chiffres**. Statuts : **AUTH_OTP_SEND_PASSED_OWNER_REPORTED**, **AUTH_OTP_RECEIPT_PASSED_OWNER_REPORTED**, **AUTH_OTP_VERIFY_PENDING**. Ne pas déduire de cet essai unique un domaine Resend vérifié, une autorisation pour tous les destinataires ou la qualification de production/d'envois métier ; ces garanties n'ont pas été fournies. La cause550 antérieure est conservée comme historique, sans nouvelle enquête SMTP ou frontend.

Correction locale autorisée : le composant, ses attributs HTML et les validations frontend/backend utilisaient6chiffres. Ils partagent maintenant `platform-email-code.ts` : exactement8caractères ASCII0–9, sous forme de chaîne ; minLength/maxLength/pattern alignés ; zéro initial conservé jusqu'au SDK officiel. Les codes6/7/9caractères, nombres JSON, espaces, sauts de ligne et chiffres non ASCII sont rejetés avant la consommation d'une tentative distante. Messages FR/AR mis à jour. Les6chiffres du TOTP historique, les comptes et leurs facteurs restent indépendants et inchangés. La0029 ne stocke ni ne valide la longueur de l'OTP en clair : aucune migration ou mutation SQL n'est nécessaire ni effectuée. Expiration5minutes, usage unique, budgets persistants, révocation, binding d'identité/session et JWT Auth réel restent en place.

Procédure minimale sur le serveur dev3002 déjà actif : laisser Next recharger les sources, puis Ctrl+F5 dans le même profil Admin sur `/fr/auth/security`, sans effacer de cookies. Si le challenge est encore actif et le message indique8chiffres, utiliser le code reçu complet et cliquer **une seule fois Vérifier le code**, puis **Actualiser l'état** après succès. Ni redémarrage ni ressaisie de clé ne sont nécessaires pour ces sources en mode dev ; aucun envoi n'est déclenché au chargement. Si le challenge/code a expiré, ne pas utiliser ni tronquer l'ancien code : revenir au formulaire de connexion et demander manuellement un seul nouveau code dans la fenêtre de test propriétaire, puis le vérifier une fois. Aucun envoi n'est exécuté par l'agent. Ne pas envoyer automatiquement, relancer le bootstrap, changer la longueur dans Supabase ou réinitialiser le compte.

Attendu : connexion password+Email OTP vérifiée, état persistant ; rattachement administrateur éventuellement encore requis si mapping absent (aucun mapping créé par cette correction). Au premier refus/409/429 ou résultat ambigu, arrêter et conserver seulement les diagnostics assainis existants, jamais le code, les credentials, cookies ou jetons. Vérifications locales détaillées dans le tracker ; preuve réelle de vérification reste en attente propriétaire.

Vérification hors ligne :12échecs ciblés reproduisaient l'ancien contrat six chiffres avant correction ; après correction83tests ciblés /5fichiers PASS, suite web complète2229tests /135fichiers PASS (141,43s), TypeScript no-emit, ESLint et git diff --check PASS, exit0. Régressions couvrant exactement8chiffres et les zéros initiaux jusqu'au SDK officiel, refus de formats invalides avant claim/verify, absence d'envoi au montage/rechargement, hydratation FR/AR et maintien des garde-fous existants. Recherche résiduelle des validations six chiffres : uniquement les anciens composants TOTP et une couleur hexadécimale QR, indépendants et inchangés ; aucune dans le parcours Email OTP actif. Avertissements React title vehicle-inspection préexistants et hors scope. Journaux synthétiques `.tmp/platform-email-eight-{red,green,full,types,lint}.log` ; aucun code reçu réel ni credential capturé. Aucun test distant, changement SMTP, compte ou migration exécuté par l'agent.

## Historique — cause SMTP confirmée et configuration préparée

### Cause racine confirmée et clôture de l'enquête applicative

Preuve propriétaire issue des logs Supabase Auth du **2026-12-02 à00:22:09UTC** : POST `/otp` HTTP500, cause imbriquée **SMTP550 Resend**. Le mode testing limite l'envoi à l'adresse propriétaire du compte Resend ; l'adresse du Platform Admin indépendant est différente. Un domaine vérifié et un expéditeur appartenant à ce domaine sont requis. Classification : **ROOT_CAUSE_CONFIRMED_RESEND_TESTING_RECIPIENT_RESTRICTION** ; correction distante **NOT_APPLIED**, acceptation Email OTP réelle toujours **BLOCKED_SMTP_DOMAIN_VERIFICATION**.

L'enquête React/CSP/formulaire/navigateur de cet incident est close. Ne plus demander de diagnostic frontend, réparer un navigateur, rejouer un OTP pour diagnostiquer, changer le compte destinataire ou modifier un mapping. Les corrections locales de sécurité déjà validées sont conservées ; elles ne constituent pas la cause de ce550. Aucun code, compte, clé, mapping, migration, feature flag ou configuration distante n'est modifié dans cette préparation. Les sections plus bas sont la chronologie antérieure à cette confirmation et ne rouvrent pas ces investigations.

### Configuration SMTP définitive proposée — préparation, exécution propriétaire à valider

**Choix de domaine restant :** le domaine effectivement détenu par le propriétaire et l'accès à ses DNS doivent être confirmés. Le gabarit ci-dessous utilise **mail.example.com**, réservé à l'exemple : ne pas le saisir tel quel. Choix minimal : un sous-domaine dédié aux emails transactionnels, vérifié une seule fois, avec `auth@<sous-domaine-vérifié>` pour Auth et `contrats@<sous-domaine-vérifié>` pour les messages métier. Aucun achat de domaine ou ajout de domaine externe n'est autorisé par cette préparation. Un domaine de boîte publique ne remplace pas un domaine contrôlé.

1. **Resend → Domains** : sélectionner le bon compte/équipe Resend, ajouter le sous-domaine détenu si absent et préparer les enregistrements de la capacité **Sending** affichés par Resend. Ajouter uniquement les noms/valeurs exacts fournis pour SPF/DKIM et les éventuels enregistrements MX du sous-domaine de retour. Ne pas inventer de valeur DKIM, créer plusieurs SPF au même nom, remplacer les MX de réception existants ou activer Receiving. Préserver une politique DMARC existante ; préparer DMARC si absent sans affaiblir une politique déjà déployée. Les modifications DNS sont une intervention propriétaire séparée, non exécutée ici.
2. Attendre la validation des enregistrements et le statut de domaine/capacité d'envoi **Verified**. Les entrées DNS simplement enregistrées ne suffisent pas. Aucun bouton Send test ni OTP pendant cette attente. Prévoir le suivi ouvertures/clics désactivé pour le sous-domaine Auth/transactionnel.
3. **Clé SMTP** : réutiliser la clé API Resend existante si elle appartient à la même équipe, possède le droit d'envoi et autorise le domaine choisi. Le550 indique une restriction d'envoi, pas à lui seul un besoin de rotation de clé. Ne pas créer une nouvelle clé par défaut. Si une portée doit être corrigée ou une clé isolée créée, obtenir cette autorisation avant intervention ; pour SMTP Auth, privilégier Sending access limité au domaine. Saisir le secret uniquement dans Supabase, jamais dans ce document, le navigateur ContratPro, une commande, un log ou le chat.
4. **Supabase → projet gllsiklbvqpxzucvkehw → Authentication → Email/Notifications → SMTP Settings** (ou Custom SMTP selon l'interface). Le SMTP personnalisé est déjà actif ; préparer les valeurs suivantes et ne changer que celles qui diffèrent après validation propriétaire :

| Champ | Valeur cible |
| --- | --- |
| Custom SMTP | Conserver activé |
| Sender email | `auth@<sous-domaine-vérifié>` |
| Sender name | `ContratPro` |
| Host | `smtp.resend.com` |
| Port | `465` — TLS implicite |
| Username | `resend` |
| Password | Clé API Resend serveur existante et autorisée pour ce domaine, saisie privée |

Ne pas utiliser une clé Supabase/service_role, le mot de passe Admin ou un expéditeur testing `@resend.dev` à la place des valeurs ci-dessus. La vérification TLS reste active. Le template Email OTP affichant `{{ .Token }}`, les URL, les confirmations, le compte Admin, le facteur TOTP historique et la politique applicative password+Email OTP restent inchangés. La longueur réelle observée ultérieurement est8chiffres, traitée par le code applicatif. Ne pas relever les limites d'envoi ni activer un autre fournisseur pour contourner ce550.

5. **Contrôle sans émission avant acceptation** : vérifier domaine Sending Verified, expéditeur exactement dans ce domaine, portée de la clé compatible, valeurs SMTP sauvegardées côté projet exact et quota Resend/Supabase disponible. Relever seulement domaine/statut, adresse d'expédition choisie et « configuration sauvegardée » ; ne pas copier la clé ni le contenu de boîtes mail. Avec le code actuel, la configuration SMTP est gérée dans Supabase : aucun build/redémarrage ContratPro ni changement de `.env` n'est nécessaire pour cette seule correction.
6. **Reprise Email OTP ultérieure** : aucun nouvel OTP autorisé dans cette préparation. L'essai du00:22:09 est un refus SMTP550 selon le log propriétaire ; conserver ses preuves. Le challenge local expire après5minutes et reste historiquement auditable ; ne pas le promouvoir manuellement vers waiting/verified, modifier un compteur ou supprimer des cookies pour contourner le verrou. Une révocation explicite via le produit et une nouvelle tentative ne seront faites que dans une fenêtre propriétaire validée après correction SMTP. La preuve de bon fonctionnement restera un seul envoi réel vers le compte Admin inchangé, réception du code puis vérification et persistance, avec arrêt au premier échec.

### Futurs emails ContratPro — même domaine, canal métier existant

La correction du SMTP Supabase permet les emails **Auth**. L'envoi de contrats/rappels est déjà implémenté via l'API HTTPS Resend, pas via ces paramètres SMTP. Préparer, sans provisionner ni activer maintenant :

| Paramètre métier existant | Configuration proposée |
| --- | --- |
| `CONTRATPRO_EMAIL_FROM` | `contrats@<sous-domaine-vérifié>` — adresse seule, format accepté par l'adaptateur existant |
| `CONTRATPRO_EMAIL_REPLY_TO` | Adresse de support réellement consultée, si utilisée |
| `CONTRATPRO_RESEND_API_KEY` | Clé serveur propre au canal métier si possible ; autorisation d'envoi sur le bon domaine, droits de lecture à examiner pour la réconciliation GET des emails existante |
| `CONTRATPRO_RESEND_WEBHOOK_SECRETS` | Secret de signature webhook provisionné privément dans la future activation, si webhook utilisé |

Le droit Sending access SMTP ne doit pas être supposé suffisant pour la réconciliation API des emails. Aucun élargissement de clé Auth ni octroi Full access automatique. Conserver les gates DELIVERY/RESEND et workers désactivés jusqu'au profil groupé revu ; origine HTTPS, gateways, clés de chiffrement, signatures webhook, budgets d'envoi, non-duplication et tests d'acceptation métier restent requis. Ne pas créer de webhook/service/provider, lancer de worker ou envoyer un contrat dans cette étape. Les OTP continuent à passer exclusivement par Supabase Auth ; l'adaptateur métier refuse déjà les codes de vérification.

Sources officielles vérifiées le2026-12-02 : [Supabase avec SMTP Resend](https://resend.com/docs/send-with-supabase-smtp), [TLS et paramètres SMTP](https://resend.com/docs/send-with-smtp), [domaines vérifiés et sous-domaines](https://resend.com/docs/dashboard/domains/introduction), [clés API et restrictions](https://resend.com/docs/dashboard/api-keys/introduction), [bonnes pratiques SMTP Auth](https://supabase.com/docs/guides/auth/auth-smtp). Préparation documentaire uniquement, sans qualification de délivrabilité/production acquise.

### Diagnostic réel localisé — Auth /otp HTTP500, cause fournisseur encore manquante

2026-12-02 UTC. Preuves propriétaire : POST action409 avec `stage:send,result:unknown,operation:auth-send,httpStatus:500` ; GET action409 avec `operation:challenge-state,state:sending`. Le POST atteint le handler et passe sélection candidate/password/identité/begin avant l'appel d'émission. Le GET confirme la conservation de l'état d'émission non acquitté. Aucun nouveau défaut de formulaire/React/CSP n'est déduit de ces preuves et aucune modification de ces composants n'est requise.

Source relue : `signInWithOtp({email:identity.email,options:{shouldCreateUser:false}})` appelle POST Auth `/otp` via le SDK installé. `auth-js/src/lib/fetch.ts` convertit HTTP500 en AuthRetryableFetchError avant l'extraction du code Auth ; l'absence de `diagnostic.code` n'est donc pas une preuve d'absence d'erreur fournisseur. Le texte brut est volontairement exclu du journal applicatif. Le chemin signInWithOtp/handler ne réessaie pas automatiquement cet appel. Les HTTP500 Auth peuvent provenir de SMTP, du rendu du template ou d'une erreur interne/base/hook ; aucune cause exacte n'est encore attestée. Référence officielle : https://supabase.com/kb/troubleshooting/resolving-500-status-authentication-errors-7bU5U8.

**Une seule lecture propriétaire nécessaire, sans nouvel OTP :** Dashboard du projet gllsiklbvqpxzucvkehw → Logs → type Auth ; plage horaire de la tentative, requête POST `/otp` (ou `/auth/v1/otp`) et statut500. Ouvrir l'événement et son détail d'erreur corrélé ; relever seulement heure UTC, statut, code et message technique `error`/`msg` (incluant la cause imbriquée SMTP/template/SQLSTATE), après masquage des adresses, IP, identifiants, URLs privées et secrets. Ne pas transmettre le JSON complet, un email reçu ou un jeton. Aucun connecteur Supabase privé n'est disponible dans cette session ; la lecture n'a pas été effectuée par l'agent. Un simple message générique « Error sending magic link email » ne permet pas encore de distinguer les causes ; conserver le détail imbriqué du même événement sans nouvel essai.

Remise en état sans double envoi : ne pas transformer manuellement sending en waiting/failed, ne pas renvoyer et ne pas accepter un code sur ce challenge non acquitté. Le candidat0029 appliqué fixe expires_at à création+5minutes et vérifie cette échéance avant peek/claim/complete : même si la ligne historique reste sending, elle devient inutilisable pour une preuve. L'expiration ne démontre pas qu'aucun email n'a été envoyé et ne retire pas un message éventuellement déjà accepté par SMTP. Si une révocation explicite est ensuite autorisée, le bouton produit Se déconnecter appelle la RPC de révocation de la session courante puis signOut, sans envoi et sans désactiver la candidature ; le script d'urgence qui désactive l'Admin n'est pas approprié à cet incident. Ne pas lancer de mutation pour cela maintenant. Après cause prouvée et correction validée, toute nouvelle émission restera une opération propriétaire explicitement autorisée ; vérifier l'absence de prise en charge SMTP de l'essai initial avant de la déclarer sans risque de doublon.

État : diagnostic exact du500 PENDING_AUTH_LOG_DETAIL, politique fail-closed conservée, aucune migration/configuration/correction applicative/envoi supplémentaire exécuté. Ne pas reprendre l'enquête frontend ni les étapes déjà validées.

### Fenêtre propriétaire autorisée — redémarrage puis une seule tentative réelle

2026-12-02 UTC. Le propriétaire valide les corrections locales et autorise la préparation du redémarrage de la revue3002, puis un seul parcours password/envoi/code explicite. Aucun redémarrage ni test distant n'est exécuté par l'agent. Procédure : Ctrl+C dans le terminal propriétaire3002 et attendre le retour à l'invite ; ouvrir PowerShell7 privé neuf ; exécuter le bloc existant **BEGIN EMAIL OTP OWNER START** ci-dessous. Il vérifie port/verrou, préserve les protections héritées, reprend la configuration Auth publique existante et demande seulement la même clé serveur existante en saisie masquée, mémoire Process. Cette ressaisie est nécessaire car l'ancienne clé n'est pas persistée ni récupérée de l'ancien processus. Aucune compilation de production, migration, bootstrap, création ou reconfiguration Supabase.

Après Ready : profil navigateur dédié Admin existant, `http://localhost:3002/fr/auth/security`, Ctrl+F5. Ne pas changer de profil/effacer des cookies pour contourner un état unknown. Si l'écran est bloqué ou le bouton de visibilité inerte avant soumission, arrêter sans envoi. Sinon ouvrir Network filtré `security/action` sans exporter de HAR ; saisir privément le compte Admin existant ; cliquer une fois **Se connecter et recevoir le code**, puis seulement après l'accusé code-sent et réception saisir le code huit chiffres et cliquer une fois **Vérifier le code**. Pas de renvoi ni nouvelle tentative après erreur/expiration/ambiguïté. Après succès, un seul **Actualiser l'état** vérifie la persistance sans OTP supplémentaire. Un rattachement administrateur encore requis est compatible avec une preuve Email OTP réussie ; ne pas exécuter le bootstrap dans cette fenêtre.

Si échec : conserver uniquement message, détail diagnostic opération/HTTP/code/état et ligne serveur `[contratpro-platform-email]` (méthode/étape/résultat et champs filtrés). Si cette ligne est absente, relever uniquement statut et champs `ok,status,code,stage,diagnostic` de la réponse existante. Aucun nouvel envoi pour obtenir un diagnostic ; pas de clé, mot de passe, OTP, headers, cookie, JWT, payload, HAR ou journal brut transmis. Validation réelle reste PENDING jusqu'au résultat propriétaire.

### 2026-12-02 — reproduction hors ligne indépendante, sans connecteur navigateur

Découverte ciblée : Microsoft Edge est présent dans `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`. Les paquets Playwright, playwright-core, @playwright/test et @vitest/browser sont absents du node_modules du projet ; le simple adaptateur expérimental fourni avec Next ne constitue pas une installation Playwright. Une sonde Edge headless sur `about:blank`, profil jetable séparé et réseau d'arrière-plan désactivé, a été rejetée avant exécution par lean-ctx : **msedge.exe hors allowlist, restriction permanente**. Aucun autre lanceur, installation, changement d'allowlist, import de cookies ou profil propriétaire n'a été utilisé pour contourner ce refus. Les preuves ci-dessous proviennent de Vitest/jsdom, pas d'Edge/Chrome ni de Supabase réel.

Reproduction démontrée : avant correction, les deux formulaires SSR FR/AR n'avaient ni méthode POST ni action explicite. Deux nouveaux tests de régression échouaient (`method` absent) tandis que 23 tests de composant passaient. Une soumission native avant hydratation pouvait donc transmettre mot de passe/code dans une URL GET. Correction minimale dans `platform-email-workspace.tsx` : `method="post"` et action locale fixe `/[locale]/auth/security/action` sur les deux formulaires. Le handler conserve son contrat JSON exclusif ; les POST natifs URL-encoded sont rejetés422 avant émetteur, Auth, RPC ou SMTP. Aucun fallback n'envoie un OTP. Le parcours hydraté conserve ses fetch JSON et toutes ses protections.

**Cette anomalie est démontrée en simulation ; elle n'est pas identifiée comme la cause de l'ancien message unknown réel.** Avec les réponses contractuelles simulées, l'hydratation du HTML serveur avec React19/hydrateRoot fonctionne en FR/AR sans erreur récupérable, préserve les champs saisis avant hydratation, permet le bouton de visibilité, déclenche uniquement les GET/POST explicites et conserve le zéro initial du code. Il s'agit du composant isolé sous jsdom, pas du bootstrap navigateur complet Next/RSC. La vérification simulée ne rend le lien plateforme qu'avec `verified:true` et l'assurance applicative attendue.

Les nouvelles régressions couvrent HTML500, JSON invalide/null, fausse preuve, assurance incorrecte, credentials401,429, refus RPC, unknown409, rejet de transport, doubles soumissions en vol et diagnostics bornés sans contenu fournisseur. Aucun retry, envoi au montage ou promotion vers une preuve non acquittée. Les tests existants utilisent le vrai matcher Next des headers et le constructeur du plugin Webpack : CSP stricte conservée, sans unsafe-eval. **L'application effective de la CSP, les cookies réels, le SMTP et l'incident de l'onglet propriétaire ne sont pas validés par jsdom.**

Résultat ciblé après correction :80tests /5fichiers PASS ; suite web complète2218tests /135fichiers PASS (130,31s), TypeScript no-emit (sans génération Next ni modification du build actif), ESLint et git diff --check PASS, tous exit0. Les avertissements React title du module vehicle-inspection préexistent et sont hors du présent correctif. Journaux synthétiques : `.tmp/platform-email-hydration-red.log` (preuve avant correction), `platform-email-hydration-green.log`, `platform-email-hydration-types.log`, `platform-email-hydration-full.log`, `platform-email-hydration-lint.log`.

Pas de nouveau paquet, fixture serveur, listener ou procédure de récupération ; serveur propriétaire laissé actif, aucune connexion Supabase/SQL/OTP réelle, aucune migration ou modification d'environnement. L'envoi réel et le bootstrap restent bloqués jusqu'à une réponse réelle exploitable ; aucune nouvelle manipulation propriétaire n'est ajoutée à cette étape hors ligne.

### Suite du diagnostic — GET direct fonctionnel, POST non observé

2026-12-01 UTC. Le propriétaire a ouvert directement `/fr/auth/security/action` dans le même profil : `{"ok":true,"status":"login"}`. Il ne retrouve aucune trace POST ni bloc console `[contratpro-platform-email]`, seulement Ready, GET de page et avertissements React/CSP. Le GET direct ne teste ni le gestionnaire de clic navigateur ni la clé privée, la sélection RPC login ou SMTP ; il ne démontre pas non plus que l'ancien POST n'a jamais été envoyé. Aucun renvoi n'est autorisé par cette constatation.

Le journal local contient trois événements Server/WARN réduits à `[contratpro-platform-email] {}` : aucun code fournisseur historique n'est récupérable dans ces événements. Correction limitée de la journalisation API/SSR : un unique argument chaîne JSON, contenant seulement méthode, étape, résultat applicatif et diagnostic borné. Un test contrôle la conservation de ces champs et l'absence d'argument objet ; les secrets et messages bruts restent exclus. Ce correctif d'observabilité n'est pas présenté comme une résolution du refus OTP.

Le chunk navigateur compilé contient les nouvelles chaînes `Détail du diagnostic`/`client-state` et n'a pas de wrapper eval. Cela ne confirme pas les octets chargés par l'onglet. Les avertissements React RSC identifiés sont capturés avec fallback dans le code installé ; aucune relaxation CSP n'est justifiée. Proxy inspecté : rafraîchissement Auth seulement, sans redirection ni interdiction du POST de cette route. Cause réelle de l'ancien échec toujours NON ÉTABLIE ; ne pas l'attribuer à SMTP, aux cookies ou à une clé sans réponse correspondante.

Vérification récupérée : suite web complète 2201 tests / 135 fichiers PASS ; TypeScript no-emit PASS. Dernière suite ciblée SDK/handler/interface : 40 tests / 3 fichiers PASS ; ESLint final et git diff --check exit0. Le test complémentaire vérifie qu'un clic explicite de lecture obtenant `status:login` efface l'ancien état inconnu, sans corps password/OTP et sans POST. La suite complète n'a pas été répétée après cet ajout de test seul. Aucune acceptation navigateur ou Email OTP réelle n'est déduite de ces tests synthétiques.

**Unique vérification propriétaire suivante :** sur l'écran Sécurité du compte déjà ouvert (pas l'onglet JSON direct), ouvrir F12 → Network/Réseau, vider uniquement la liste des requêtes affichées, puis cliquer une seule fois **Actualiser l’état**. Ne pas soumettre le formulaire. Ce bouton effectue seulement GET `/fr/auth/security/action`, sans émission/vérification de code. Relever : GET visible oui/non ; statut HTTP et JSON de réponse (uniquement `ok`, `status`, `code`, `stage`, `diagnostic`) ; ancien message effacé oui/non. Ne copier ni headers, cookies, payload, HAR ni autres requêtes. Si aucun GET n'apparaît, le prochain diagnostic porte sur l'interactivité/chargement client ; si une réponse existe, elle permet de distinguer transport, route et rendu. Ne pas effectuer de nouvelle connexion/émission, migration ou bootstrap avant ce résultat.

Les paragraphes suivants conservent la chronologie des corrections précédentes. Le GET direct demandé antérieurement est terminé et ne doit pas être répété.

Le propriétaire rapporte serveur3002 actif, candidat Admin1/1 et message unknown persistant après actualisation ; le premier bootstrap a été refusé, sans preuve de quelle précondition manque. Ne pas le rejouer tant qu’une preuve réelle n’est pas confirmée.0029/postcheck restent PASS ; aucune nouvelle migration ou réparation d’historique n’est demandée.

Inspection locale : listener127.0.0.1:3002 PID14624 observé ; journal de développement disponible. Les messages récupérables contiennent les avertissements CSP de React RSC en développement, mais aucun statut/code Auth/RPC historique exploitable. Le code React installé capture explicitement ces eval refusés (checkEvalAvailabilityOnceDev/createFakeFunction) et prévoit un fallback de débogage ; ces avertissements seuls ne prouvent pas la cause du refus Email OTP. La CSP reste inchangée. Aucune lecture de cookies navigateur ou de clé dans la mémoire du processus propriétaire n’a été tentée ; l’environnement du processus agent n’est pas assimilé à celui du serveur.

Défauts applicatifs reproduits et corrigés hors ligne :

- L’émetteur transformait toute erreur RPC en unknown, même une sélection login ou lecture peek échouée avant tout envoi. Les refus correspondants restent bloquants mais sont désormais unavailable, avec opération/HTTP/code assainis.
- Un challenge failed, issu d’un refus d’envoi explicitement acquitté, redevenait unknown à chaque lecture. Il garde maintenant son état d’échec connu. Les états sending/verifying non acquittés restent unknown et interdisent tout replay ; aucune promotion arbitraire vers waiting ou verified.
- Une indisponibilité de validation Auth pouvait être traitée comme une session absente ; les erreurs réseau/service et refus non identifiés restent maintenant unavailable, sans effacement de cookie ni faux écran connecté. Les vrais rejets JWT/session restent refusés.
- Les erreurs de transport/API du login password étaient toutes présentées comme de mauvais identifiants. Seuls les codes d’identifiants/compte documentés gardent cette catégorie ; HTTP429 garde sa limite et les autres refus exposent leur opération, sans conclure à un mauvais mot de passe.
- Un GET de lecture malformé/injoignable recevait le même message qu’une mutation potentiellement effectuée. Il signale maintenant un échec de lecture et conserve le verrou. Le SSR et l’interface affichent uniquement des champs bornés : opération, statut HTTP, code autorisé et état du challenge.

Les erreurs sont journalisées sous `[contratpro-platform-email]` avec ces seuls champs et la méthode/étape. Aucun message brut fournisseur, SQL, email, UUID, cookie, code OTP, clé ou JWT. Le nouveau petit module applicatif `platform-email-diagnostic.ts` partage la filtration serveur/client ; aucun paquet ou script de récupération n’est ajouté. Les autres modifications sont dans platform-email.ts/handler/workspace, la page SSR et leurs tests.

Vérification :52tests ciblés PASS, suite web complète2198/135 PASS ; après le dernier ajustement de classification password,44tests ciblés finaux PASS ; TypeScript/ESLint/whitespace PASS. SDK réel avec transports/JWT synthétiques et garde réseau hors ligne. Aucune acceptation réelle ou visuelle ne s’en déduit. Aucun serveur arrêté/redémarré, aucun nouvel OTP, reset, challenge/verify Auth, bootstrap, SQL distant ou secret généré par l’agent.

L'ancienne demande de GET direct est clôturée par `ok:true,status:login`. La seule vérification restante à ce stade est le clic de lecture depuis l'écran, décrit en tête de section ; ne pas répéter les autres manipulations.

Interprétation bornée : issuer-login refuse avant l’authentification password/envoi ; issuer-peek/proof-status localisent la lecture RPC ; auth-password concerne l’Auth password ; auth-send est le seul appel d’émission ; auth-verify concerne le code. `challenge-state · sending/verifying` indique seulement une opération passée non acquittée, pas une preuve que SMTP a livré/échoué. `failed` confirme une phase marquée en échec, sans retrouver à lui seul le diagnostic SMTP original. Une étape401/403/42501/PGRST202 appelle la correction ciblée de configuration/permissions/cache correspondante après preuve, jamais un grant global ou une migration rejouée.

La cause distante exacte de cet incident reste **NON ÉTABLIE** tant que la réponse réelle n’est pas disponible. L’agent n’a pas effectué le GET local : la commande Invoke-WebRequest a été refusée avant exécution par lean-ctx (restriction permanente). Aucun retry par un autre outil ou changement de politique. Les nouvelles réponses sont à lire dans le navigateur propriétaire ; aucune attribution à SMTP, à une clé erronée ou à un cookie n’est inventée.

## Séquence propriétaire active après0029 — sans nouveau paquet

Résultat réel rapporté : history30, Auth4, six routines présentes, historique0029 enregistré, ACL issuer correctes, aucun EXECUTE PUBLIC, deux tables protégées, politique billing installée, writer non élargi, memberships inchangés et arête propre `current_owner_edge=null`. Ce dernier état est cohérent avec une arête temporaire propre supprimée après restauration. **Ne plus exécuter le précheck29 ni la migration0029** ; les sections correspondantes plus bas sont conservées comme historique.

### 1. Template Auth, sans nouvel envoi ni changement global d’expiration

Ouvrir [Magic Link or OTP du projet](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/auth/templates/magic-link-or-otp). Dans Authentication → Emails → Templates → Magic Link/OTP, conserver une copie privée du template précédent puis définir le sujet « Votre code ContratPro / رمز ContratPro » et enregistrer ce corps :

```html
<h2>ContratPro</h2>
<p>Saisissez ce code dans la fenêtre ContratPro où vous avez commencé la connexion.</p>
<p dir="rtl">أدخل هذا الرمز في نافذة ContratPro التي بدأت فيها تسجيل الدخول.</p>
<p dir="ltr" style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
<p>Ne partagez pas ce code. La vérification ContratPro est valable 5 minutes.</p>
<p dir="rtl">لا تشارك هذا الرمز. تحقق ContratPro صالح لمدة 5 دقائق.</p>
```

La variable officielle affiche le code, elle ne fixe pas sa longueur. Le propriétaire a reçu un OTP réel de **huit chiffres** sur ce projet ; cette observation est le contrat applicatif actuel. Ne modifier aucun réglage Supabase pour le ramener à six, ne jamais le tronquer ou le convertir en nombre. Conserver le SMTP Auth existant, les confirmations, mots de passe, facteurs et autres templates. Ne pas modifier Email OTP expiration/global Site URL/Redirect URLs pour cette fenêtre : password et code saisi n’utilisent aucun callback. Le template touche les connexions Magic Link/OTP du projet, pas les autres templates Auth. Aucun bouton Send test email n’est nécessaire ; le seul envoi prévu est celui du parcours produit explicitement autorisé.

### 2. Repérer la clé existante, sans la copier dans SQL ou le code

Ouvrir [Settings → API Keys](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/settings/api-keys). Repérer une clé secrète existante `sb_secret_…` de ce projet ; à défaut, l’ancienne `service_role` existante reste supportée par l’application. Ne pas créer/rotater de clé. Ce n’est ni la clé publishable/anon, ni le JWT signing secret, ni le mot de passe SQL. **Ne la copier qu’au prompt masqué du bloc de démarrage ci-dessous**, pour éviter qu’une copie du SQL n’écrase le presse-papiers entre-temps. La clé est privilégiée côté serveur et n’a jamais sa place dans `NEXT_PUBLIC_*` ou une capture/chat.

Vérifier privément que `apps/web/.env.local` conserve déjà l’URL `https://gllsiklbvqpxzucvkehw.supabase.co` et la clé publique sous `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Les réutiliser sans les afficher. Le bloc utilise l’environnement Next de développement existant ; il ne recopie ni ne réécrit ce fichier. Si des `.env.development*` ou variables publiques héritées ciblent un autre projet, arrêter et faire corriger cette configuration avant le lancement ; la validation intégrée refuse une URL/clé publique non conforme.

### 3. Autoriser le compte Admin existant à utiliser le parcours

Dans [Authentication → Users](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/auth/users), retrouver le même compte Admin indépendant déjà validé par Password Reset/VerifyLogin. Copier son UUID privément ; ne pas créer de compte et ne pas sélectionner le fondateur E2.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-Content -LiteralPath 'supabase\verification\platform-email-bind-admin.sql' -Raw | Set-Clipboard
```

Dans [SQL Editor → nouvelle requête](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw/sql/new), rôle postgres : coller le fichier, remplacer **uniquement la valeur de la déclaration** `target uuid:='00000000-0000-0000-0000-000000000000'` par cet UUID, sans remplacement global. Exécuter une seule fois le fichier entier. Mutation additive : une candidature au parcours, aucun compte/droit métier/trial ni mapping plateforme. Attendus : `candidate_count=1`, `enabled_candidate_count=1`, `platform_mapping_created=false`. En cas d’erreur, arrêter sans rejeu automatique ; conserver le résultat assaini.

Après ce succès, préparer maintenant un **second onglet SQL**, pour éviter toute manipulation pendant la fenêtre courte de preuve :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\supabase\verification\platform-email-bootstrap-admin.sql' -Raw | Set-Clipboard
```

Coller dans ce second onglet, remplacer seulement la déclaration target par le même UUID, puis garder le brouillon **sans l’exécuter**. Il ne doit être lancé qu’après le succès réel du code e-mail à l’étape5. Aucun autre script/terminal de provisioning nécessaire.

### 4. Démarrer les sources actuelles sur localhost3002, clé en mémoire seulement

Inspection locale effectuée pendant la préparation :3001 écoute déjà (PID12884),3002 libre, aucun verrou dev dans `apps/web/.next/dev/lock`. Ce sont des observations ponctuelles, revérifiées par le bloc. Ne pas arrêter3000 ou3001. Ne pas utiliser l’ancienne copie TOTP984a8c34.

Le Next16.4.6 installé sépare nativement les sorties : `next dev` utilise `.next/dev`, le build production/standalone reste séparé. Le réglage `CONTRATPRO_PLATFORM_EMAIL_REVIEW=1`, uniquement avec NODE_ENV development et Webpack, retire le plugin client EvalSourceMapDevToolPlugin ; la CSP reste stricte, sans ajout de unsafe-eval. Aucun changement du bundler de production ni des autres sessions dev. Les éventuels fichiers de types de développement générés par Next ne constituent pas une compilation de production.

Ouvrir **PowerShell7 depuis Démarrer**, fenêtre privée distincte sans transcript volontaire, sous les politiques applicables. Garder cette console ouverte. Le bloc ne change aucune variable User/Machine, aucun NODE_OPTIONS, aucune politique et aucun fichier de secrets. Une protection héritée incompatible provoque un arrêt ; ne jamais l’effacer pour passer. Les flags métier sont désactivés dans ce seul processus, pas dans l’environnement actif.

<!-- BEGIN EMAIL OTP OWNER START -->
```powershell
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 requis' }
$otpRoot = 'C:\Users\lenovo\contratpro'
$otpWeb = Join-Path $otpRoot 'apps\web'
$otpNode = 'C:\Program Files\nodejs\node.exe'
if (-not (Test-Path -LiteralPath $otpNode -PathType Leaf)) { throw 'Node existant introuvable' }
if (-not [string]::IsNullOrWhiteSpace($env:NODE_OPTIONS) -and $env:NODE_OPTIONS -cne '--dns-result-order=ipv4first') { throw 'NODE_OPTIONS impose un controle : arret, ne pas effacer ni remplacer' }
if ($env:NODE_TLS_REJECT_UNAUTHORIZED -eq '0' -or $env:A6_ISOLATED_REVIEW -eq '1' -or $env:A6_AUTH_POLISH_VERIFY -eq '1') { throw 'Contexte incompatible : nouvelle console privee, ne pas retirer de protection' }
if (-not [string]::IsNullOrEmpty($env:NODE_ENV) -and $env:NODE_ENV -ne 'development') { throw 'Nouvelle console de developpement requise' }
if (-not [string]::IsNullOrEmpty($env:CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY)) { throw 'Cle heritee presente : utiliser une nouvelle console, ne pas ecraser' }
if (Get-NetTCPConnection -LocalPort 3002 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 3002 occupe : ne terminer aucun processus' }
if (Test-Path -LiteralPath (Join-Path $otpWeb '.next\dev\lock')) { throw 'Session dev existante : ne pas supprimer son verrou' }
$otpNext = Get-Content -LiteralPath (Join-Path $otpRoot 'node_modules\next\package.json') -Raw | ConvertFrom-Json
if ($otpNext.version -ne '16.4.6') { throw 'Version Next a reverifier avant execution' }
Set-Location -LiteralPath $otpWeb
$env:CONTRATPRO_APP_ORIGIN = 'http://localhost:3002'
$env:CONTRATPRO_E1_SESSION_DIAGNOSTICS = '0'
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:CONTRATPRO_PLATFORM_EMAIL_REVIEW = '1'
$env:CONTRATPRO_GOOGLE_AUTH_ENABLED = 'false'
foreach ($otpFlag in @('AUTH_ACCESS','CANONICAL_PROVISIONING','AGENCY_WRITES','CLIENTS','VEHICLES','RENTALS','DOCUMENTS','A1','A2','SIGNING','DELIVERY','A3','RESEND','SHEETS','BILLING','A4','A5','STORAGE_CLEANUP')) {
    [Environment]::SetEnvironmentVariable(('CONTRATPRO_' + $otpFlag + '_VERIFIED'), 'false', 'Process')
}
$otpSecure = $null
$otpPointer = [IntPtr]::Zero
$otpPlain = $null
try {
    $otpSecure = Read-Host 'Cle serveur Supabase existante du projet gllsiklbvqpxzucvkehw (masquee)' -AsSecureString
    $otpPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($otpSecure)
    $otpPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($otpPointer)
    if ([string]::IsNullOrWhiteSpace($otpPlain) -or $otpPlain.Length -gt 8192) { throw 'Saisie de cle invalide : arret sans demarrage' }
    [Environment]::SetEnvironmentVariable('CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY', $otpPlain, 'Process')
    $otpPlain = $null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($otpPointer)
    $otpPointer = [IntPtr]::Zero
    $otpSecure.Dispose()
    $otpSecure = $null
    Set-Clipboard -Value 'ContratPro : saisie privee terminee'
    & $otpNode (Join-Path $otpRoot 'node_modules\next\dist\bin\next') dev --webpack --hostname 127.0.0.1 --port 3002
    if ($LASTEXITCODE -ne 0) { throw 'Serveur de revue termine : pas de redemarrage automatique' }
}
finally {
    $otpPlain = $null
    if ($otpPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($otpPointer) }
    if ($null -ne $otpSecure) { $otpSecure.Dispose() }
    [Environment]::SetEnvironmentVariable('CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY', $null, 'Process')
}
```
<!-- END EMAIL OTP OWNER START -->

Au prompt masqué, copier la clé du Dashboard puis la coller ; ne jamais la saisir comme commande. Le bloc efface la valeur courante du presse-papiers, pas un éventuel historique Windows/gestionnaire de presse-papiers : retirer aussi cette entrée privée si un tel historique est activé. La clé reste nécessaire en mémoire dans le serveur pendant la fenêtre et n’est pas ajoutée à `.env.local`. Le client émetteur valide sa classe et utilise l’URL projet fixe ; une clé d’un autre projet est refusée par Supabase, sans preuve accordée.

Vérifications de cette préparation :40tests ciblés FR/AR/SDK/cookies/état/routage PASS ; TypeScript no-emit et ESLint PASS. Le test utilise le véritable constructeur du plugin Next installé, vérifie son retrait côté navigateur seulement, la conservation de la CSP et l’absence de hook en production ou hors option explicite. Aucun serveur ni e-mail réel n’a été lancé. L’analyse automatique du bloc PowerShell par `pwsh -NoLogo -NonInteractive -Command …` (ParseInput seulement) a été refusée avant exécution par lean-ctx : `pwsh` hors allowlist. Aucun retry, changement de politique ni voie alternative ; syntaxe native du bloc non validée par cet outil. Le propriétaire l’exécute manuellement dans PowerShell7 sous ses politiques, et s’arrête au premier refus/erreur.

Laisser la console en avant-plan après Ready. Aucun détachement/Start-Process ni limite lean-ctx contournée. Si une politique propriétaire refuse la commande, arrêter et relever l’erreur, sans modifier cette politique. Pour arrêter **cette seule revue** : Ctrl+C dans cette console, puis, après retour à l’invite, vérifier `Get-NetTCPConnection -LocalPort 3002 -State Listen -ErrorAction SilentlyContinue`. Ne pas tuer un PID non identifié. La suppression de la seule variable Process nouvellement saisie en finally ne touche aucune protection héritée.

### 5. Un test produit réel, puis rattachement plateforme si souhaité

Utiliser un **nouveau profil navigateur dédié**, pas une fenêtre appartenant au profil du fondateur ou de l’ancienne revue : les cookies localhost sont partagés entre ports.

1. Ouvrir [Security FR](http://localhost:3002/fr/auth/security), ou [AR](http://localhost:3002/ar/auth/security). Conserver localhost partout. Aucun passage par Reset/VerifyLogin autonome/Enroll ni création d’agence.
2. Avant toute soumission, vérifier que le formulaire est interactif (bouton afficher/masquer le mot de passe). Si écran indisponible, erreur navigateur/CSP ou bouton inerte : arrêter, ne pas demander d’e-mail.
3. Saisir soi-même l’e-mail et le mot de passe du même Admin, puis cliquer une seule fois « Se connecter et recevoir le code ». Le seul envoi prévu est l’e-mail Auth ; aucun worker, Email métier, WhatsApp, Sheets, paiement ou nettoyage n’est lancé.
4. Ouvrir privément la boîte mail, vérifier huit chiffres et saisir le code complet avec ses éventuels zéros initiaux, puis « Vérifier le code » une seule fois. Challenge5minutes ; preuve10minutes ; attendre les messages, pas de rejeu en cas de résultat ambigu.
5. Attendu sans premier mapping : connexion password+email vérifiée et message de rattachement encore requis, sans faux AAL2. Cliquer une fois « Actualiser l’état » pour confirmer la persistance. Ne pas partager email, code, UUID, clé, JWT, cookie ou capture réseau.
6. Pour terminer le **premier** mapping, seulement après preuve réelle et décision propriétaire d’accorder l’administration : revenir au second onglet SQL préparé à l’étape3 et exécuter le fichier entier une seule fois avant expiration de la preuve de dix minutes. Ce n’est pas une migration supplémentaire, ni l’ancien BootstrapAdmin TOTP. Aucun code/JWT à coller dans SQL ; le script vérifie la preuve serveur.

Attendus : `active_admin_mappings=1`, `trial_started=false`. Puis « Actualiser l’état » dans le navigateur ; le lien vers [Platform FR](http://localhost:3002/fr/platform) doit être accessible. Les modules administratifs y restent indisponibles dans cette revue puisque BILLING/A5 sont false ; cela ne signale pas une perte de session et ne justifie pas de les activer. Aucun trial. En fin de fenêtre, « Se déconnecter » révoque la preuve ; l’accès plateforme doit à nouveau demander la vérification.

Rapporter uniquement les statuts observés : liaison candidate1/1 ; démarrage Ready et port ; OTP huit chiffres reçu oui/non ; code accepté oui/non ; lecture d’état persistante oui/non ; mapping0ou1 selon décision ; déconnexion/réaccès refusé oui/non. En cas d’erreur : étape, code assaini et statut HTTP seulement. Aucun retry distant automatique ; un code refusé explicitement reste soumis aux budgets persistants existants.

## Historique — précheck et correction0029 avant application (ne pas rejouer)

Le propriétaire rapporte history29 exact0000–0028, Auth4, mappings actifs0, objets0029 absents, contrats de colonnes Auth/session et propriétaire `billing_admin` concordants. Deux résultats bloquent le premier candidat : `billing_admin_source_matches=false` et `restorable_admin_edge=false`. Ces booléens seuls ne prouvent ni un changement de logique ni une absence totale d’autorité ; aucune mutation0029 n’est réputée effectuée.

Le premier compare le corps après simple trim/CRLF, et reste sensible aux espaces internes, à la casse non citée et au point-virgule final de `END`. Le second exige une arête précise writer→postgres **accordée par postgres**, alors que le dérivé0020 V3 appliqué prévoyait déjà l’autorité ADMIN accordée par `supabase_admin` et la création/restauration d’une arête temporaire propre. La présence réelle de cette autre autorité et la nature exacte de la divergence de corps restent **à établir par l’unique précheck ciblé révisé** ; elles ne sont pas déduites du seul échec.

`platform-email-preflight.sql` retourne maintenant, dans un seul JSON READ ONLY/ROLLBACK, le SHA du corps (aucune définition brute), le diagnostic de casse/point-virgule/CR, l’égalité des tokens revus et des propriétés de fonction, tous les grantors/options pertinents pour postgres et `ready_for_0029`. La comparaison par tokens couvre chaque caractère hors espaces : les chaînes citées sont strictement conservées, les changements de prédicat/identité/exception et les commentaires/instructions supplémentaires sont refusés. La classe `REVIEWED_AAL2_LOGIC_FORMAT_COMPATIBLE` confirme seulement cette équivalence contrôlée, pas une identité des octets historiques. Un corps inconnu produit `UNREVIEWED_LOGIC_OR_TOKENS_STOP` sans l’afficher.

Correction minimale du **candidat0029 non appliqué**, au même chemin, sans nouveau paquet : utiliser ce contrat de tokens/propriétés ; exiger une autorité ADMIN préexistante de postgres ou supabase_admin ; ne modifier temporairement que l’arête accordée par postgres ; restaurer ses options ou la supprimer avec RESTRICT si elle n’existait pas ; comparer exactement le catalogue complet des memberships, le propriétaire et les ACL de fonction et les default ACLs avant COMMIT. Aucun nouvel ADMIN n’est accordé. L’historique est toujours atomique, les contrôles Email OTP/permissions/RLS sont inchangés. Aucun fichier appliqué0013–0028 n’est réécrit. L’empreinte initiale0029 `0f5f7707679c05789d0b24a3fed88275e9368760a3fd9b38d34cd11a66a97386` est obsolète pour exécution et conservée comme référence de révision ; ne pas utiliser une ancienne copie du candidat.

**Chemin court :** exécuter une seule fois le précheck révisé ; si `ready_for_0029=true`, vérifier l’empreinte courante ci-dessous puis utiliser directement0029 et son postcheck indépendant. `billing_admin_source_matches` et `restorable_admin_edge` conservent leur sens ancien et peuvent rester false ; les nouveaux contrôles ne les remplacent pas par des succès fictifs. Si ready=false, arrêter et fournir uniquement le JSON assaini, sans lancer la migration. Le postcheck doit retrouver Auth4 et exactement le même tableau `billing_writer_memberships` qu’au précheck. Aucune connexion distante par l’agent, aucun build ni changement du serveur.

Vérification de cette correction :25tests de politique SQL PASS, dont le précheck réellement exécuté en mémoire, les deux anciens false reproduits, autorité supabase_admin avec postgres non-superutilisateur, arête propre absente ou présente sans ADMIN, restauration exacte du catalogue, refus sans ADMIN préexistant, refus de configuration de fonction différente et de six altérations de logique/littéraux/commentaires.13tests de contrats SQL existants PASS ; TypeScript/ESLint database et whitespace PASS. Aucun résultat de cette simulation n’est présenté comme une validation de la source ou des grantors réels du projet.

## Contrat et limites

Le parcours dédié est `/fr/auth/security` ou `/ar/auth/security`. La connexion normale des agences reste inchangée. L’écran reprend les composants Auth FR/AR et RTL ; aucun QR, nouvel enrôlement, compte, agence, abonnement ou droit n’est créé par le parcours.

1. Le serveur contrôle l’allowlist du compte Admin indépendant, puis vérifie réellement son mot de passe avec Supabase Auth.
2. Il réserve un challenge privé lié au sujet, à la session password, à l’adresse Auth et à un nonce navigateur HttpOnly. Le SDK officiel envoie un Email OTP avec `shouldCreateUser:false`, via le SMTP Auth existant.
3. Une vérification explicite consomme une tentative avant l’appel officiel `verifyOtp`. Le résultat doit appartenir au même sujet et à la même adresse ; le nouveau `session_id` est contrôlé, car Email OTP est un nouvel échange de connexion.
4. Le serveur privé émet une preuve de dix minutes, liée à cette session. Les API Admin et `app_private.billing_admin()` exigent cette preuve et le mapping plateforme actif. Un JWT AAL1 seul, des métadonnées client ou un OTP obtenu hors parcours ne suffisent pas.

Les JWT restent authentiques **AAL1** ; aucun champ AAL2 n’est simulé. Ce modèle n’offre pas la même indépendance de facteur qu’un Authenticator, notamment si la boîte mail sert aussi à récupérer le mot de passe. Cette différence a été explicitement acceptée par le propriétaire.

Budgets persistants par Admin : cinq essais password, trois envois et cinq essais OTP par fenêtre de quinze minutes ; renvoi après soixante secondes. Le challenge expire après cinq minutes ; le renvoi change son nonce et ne remet pas les budgets à zéro. La preuve est consommée une fois puis expire après dix minutes ; nouvel essai password autorisé, déconnexion, révocation, disparition de la session Auth, compte banni, changement d’adresse ou rattachement à une agence invalident l’accès correspondant. Les opérations sont sérialisées par verrou de ligne. Un résultat réseau ambigu n’est jamais rejoué automatiquement ; seule la lecture de l’état est proposée.

Le serveur doit disposer de `CONTRATPRO_PLATFORM_AUTH_SERVICE_KEY`, exclusivement côté serveur : clé secrète Supabase existante ou ancienne clé `service_role` du **même projet**. Il s’agit d’une autorité privilégiée à l’échelle du projet, pas d’une clé limitée aux seules RPC. Le client SDK émetteur est séparé de celui portant le JWT utilisateur ; aucune clé privilégiée n’est transmise au navigateur, affichée, stockée dans le code ou journalisée. Provisionner cette valeur ultérieurement dans la configuration privée approuvée ; jamais en `NEXT_PUBLIC_*`, dans SQL Editor ou dans le chat. Aucune clé n’a été générée ni provisionnée pendant cette intervention.

## Historique — préparation initiale avant0029 (ne pas rejouer)

### 1. Dashboard Auth

Sélectionner explicitement `gllsiklbvqpxzucvkehw`. Conserver le compte Admin indépendant existant, son UUID et son facteur TOTP. Confirmer le provider email et le SMTP Auth déjà configurés. Dans le template **Magic Link**, afficher le code officiel `{{ .Token }}` dans un texte neutre, par exemple :

```html
<p>Votre code ContratPro / رمز ContratPro</p>
<p>{{ .Token }}</p>
<p>Ne partagez pas ce code. / لا تشارك هذا الرمز.</p>
```

La longueur effective observée est de huit chiffres ; saisir la chaîne entière sans perte de zéro initial. Ne pas modifier silencieusement l’expiration globale des e-mails Auth : elle intervient aussi dans d’autres liens Auth. La limite applicative de cinq minutes est appliquée par la base, indépendamment d’un délai fournisseur plus long. La modification du template affecte les connexions Magic Link du projet ; les parcours agence password/confirmation/récupération gardent leur logique existante. Aucun envoi de test automatique.

Références officielles : [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [SMTP Auth](https://supabase.com/docs/guides/auth/auth-smtp), [sessions](https://supabase.com/docs/guides/auth/sessions), [déconnexion et durée des JWT](https://supabase.com/docs/guides/auth/signout).

### 2. SQL Editor : précheck, migration additive, postcheck indépendant

Les commandes suivantes copient uniquement un fichier SQL dans le presse-papiers local ; **elles n’exécutent pas SQL**. Dans SQL Editor, sélectionner le projet ci-dessus et le rôle postgres, ouvrir une requête distincte pour chaque fichier et exécuter le fichier entier.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-Content -LiteralPath 'supabase\verification\platform-email-preflight.sql' -Raw | Set-Clipboard
```

Précheck READ ONLY/ROLLBACK, délais 10s/2s : exiger `ready_for_0029=true`, donc history29 exact, version170011, identité SQL attendue, objets nouveaux absents, colonnes Auth/session compatibles et lisibles, propriétaire/propriétés/tokens revus concordants et autorité ADMIN préexistante reconnue. Les deux anciens diagnostics exacts peuvent rester false comme expliqué plus haut ; ne jamais ignorer un échec des nouveaux contrôles. Relever Auth4 et le tableau de memberships comme références de préservation. Le nom du projet dans le résultat est une consigne, pas une preuve SQL d’identité distante.

Après revue positive et autorisation de la mutation :

```powershell
Get-FileHash -LiteralPath 'supabase\migrations\20261201002900_platform_email_stepup.sql' -Algorithm SHA256
Get-Content -LiteralPath 'supabase\migrations\20261201002900_platform_email_stepup.sql' -Raw | Set-Clipboard
```

SHA-256 courant0029 : `8ccc2e39fccfe540edcab41f10dbe20c4609e53ba1c56403656542ee0cbde68d`.

Précheck révisé : `251fadd7a75f3a8d98de88feb8fa6b0297dcdd48ca498a280b30e195d1b379eb`. Postcheck révisé : `c650ba2402179b319f3b7aa2d7530203956ca1b931aa529d0338e9180c4987ca`.

Migration0029 atomique avec historique natif `20261201002900`, verrou d’historique/advisory, délais30s/2s, garde de source, restauration exacte de l’autorité temporaire et des ACL. Aucun objet temporaire, aucune réécriture0013–0028, aucune mutation des tables Auth/Storage/agence ni suppression de facteur. Les deux tables de politique privées sont initialement vides. Si SQL Editor affiche une erreur, **ne pas réexécuter** : effectuer d’abord le checkpoint indépendant.

```powershell
Get-Content -LiteralPath 'supabase\verification\platform-email-postcheck.sql' -Raw | Set-Clipboard
```

Attendus après succès : history_rows=30, migration_recorded=true, tables protégées RLS/owner postgres, six routines présentes, ACL issuer correctes, aucune fuite EXECUTE PUBLIC, politique billing installée, rôle writer non élargi, `billing_writer_memberships` identique au pré-état et Auth4 inchangé. `current_owner_edge=null` est légitime si l’arête accordée par postgres était absente avant ; le grantor supabase_admin doit rester inchangé. En cas de différence, arrêter et conserver le résultat assaini. Aucun ajout manuel d’historique.

### 3. Lier l’Admin existant, sans lui donner encore de droits plateforme

Après autorisation ciblée, copier `supabase/verification/platform-email-bind-admin.sql` dans SQL Editor. Remplacer **uniquement la valeur de la déclaration** `target uuid:='00000000-0000-0000-0000-000000000000'` par l’UUID exact du compte Admin indépendant, vérifié dans Authentication → Users. **Ne pas faire de remplacement global** : la comparaison avec le UUID nul est un garde-fou à conserver.

Le fichier refuse un fondateur/membre actif d’agence, un compte non confirmé/banni, une allowlist déjà initialisée ou un mapping actif préexistant. Il ajoute uniquement la candidature au parcours Email OTP. Résultat attendu : un candidat actif, `platform_mapping_created=false`. Aucun nouveau compte, secret, rôle, droit métier ou trial.

### 4. Configuration privée de l’application et test réel

Provisionner la seule nouvelle variable serveur ci-dessus dans l’environnement approuvé ; conserver les variables Auth/origine existantes et tous les flags métier. Ne pas réutiliser telle quelle `.verification/mfa-product-review-984a8c34` : cette copie contient l’ancien écran TOTP. Ne pas écraser ses preuves/configurations privées. La mise à disposition du code actuel requiert une **fenêtre séparément autorisée** de mise à jour de la copie de revue ou la bascule groupée prévue. Aucun serveur n’a été lancé/arrêté ni build de production exécuté ici ; le serveur3000 reste intact.

Dans un profil navigateur distinct, sur l’origine locale de l’application mise à jour :

1. Ouvrir `/fr/auth/security` ou `/ar/auth/security` ; saisir soi-même email et mot de passe du même Admin.
2. Cliquer une fois « Se connecter et recevoir le code » si l'émission est autorisée. Saisir le code à huit chiffres reçu par e-mail, puis « Vérifier le code ».
3. Le succès doit annoncer la vérification password+email, sans prétendre AAL2. Sans mapping, le message indique qu’aucun droit n’a encore été créé.
4. Pour le **premier** mapping seulement, après autorisation explicite du bootstrap, exécuter `supabase/verification/platform-email-bootstrap-admin.sql` dans SQL Editor, en remplaçant uniquement la déclaration target comme ci-dessus, pendant les dix minutes de preuve. Il exige une preuve réelle fraîche, le même Admin indépendant et des tables de mapping vides. Arrêter si ces préconditions diffèrent ; aucun bootstrap aveugle.
5. Revenir à l’écran et cliquer « Actualiser l’état », puis accéder à `/fr/platform` ou `/ar/platform`. Les flags existants de facturation/maintenance et les permissions propres aux opérations restent applicables. Le bootstrap ne démarre pas le trial et ne provisionne pas les gateways.

Un code refusé/expiré, un429, une erreur ou un résultat ambigu doivent être traités selon le message assaini ; pas de nouvelle demande/rejeu automatique. Pour urgence, le fichier préparé `platform-email-revoke-admin.sql`, soumis à autorisation distincte, désactive uniquement la candidature et révoque ses preuves ; aucune suppression d’utilisateur/facteur. Une déconnexion depuis l’écran révoque la preuve courante avant de fermer la session Auth locale.

## Validation et travail restant

Fichiers de cette intervention : nouveaux modules `apps/web/src/auth/platform-email{,-handler,-copy,-workspace}` et leurs tests, routes `auth/security/page.tsx` et `action/route.ts`, test SSR `security-page.test.tsx`, gardes `billing/handler.ts`, `maintenance/handler.ts` et tests associés, page `platform/page.tsx`, matcher `proxy.ts` ; migration0029 et cinq fichiers `supabase/verification/platform-email-*.sql` ; tests SQL `packages/infrastructure/database/tests/platform-email-stepup.test.ts`. Documentation : ce runbook, `stage-e-account-security.md`, `mvp-tracker.md`, `mvp-completion-plan.md` et le pointeur0029 dans `migration-execution.md`. Les autres changements antérieurs du workspace ne sont pas attribués à ce lot.

Les tests utilisent des identités, secrets, OTP, JWT RSA/JWKS et transports **synthétiques**. Le SDK Supabase et son intégration cookies sont réellement exercés avec fetch simulé et réseau interdit. Le cœur SQL inchangé s’exécute dans PostgreSQL embarqué en mémoire (PGlite) ; les gardes spécifiques à l’identité/version/historique du Supabase cible sont analysées mais **pas présentées comme une migration native/managed réussie**. Le parsing couvre migration et cinq scripts propriétaires. Les scripts de binding/bootstrap/révocation sont exécutés tels quels avec uniquement une déclaration UUID synthétique. La sérialisation/rejeu est testée ; aucune concurrence native à trois sessions n’est revendiquée pour0029.

Résultats hors ligne : suite web complète2177tests/134fichiers PASS ; après les derniers ajustements d’affichage d’expiration, de traitement d’erreur et de déconnexion même après expiration de session, suite ciblée50tests/7fichiers PASS. SQL politique15tests PASS, dont rollback intégral sur source prédécesseur divergente, bootstrap sans preuve refusé, premier mapping après preuve et rejeu refusé, révocation sans toucher aux deux identités synthétiques. Contrats SQL existants13tests PASS. TypeScript et ESLint web/database PASS ; `git diff --check` PASS. Les paquets historiques vérifiés retrouvent les empreintes ProvisionV2 `a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f` (36bindings) et Hybrid `05ac41fb65be511c5b15838a8bd2c2ff1858d855a23db2e630979deeb419c64f` (69bindings, dont36V2 et50Password préservés).

0029 et son postcheck sont maintenant clos sur preuve propriétaire ; ne pas les répéter. Restent à accepter réellement : droits effectifs sous vrais JWT, délivrabilité et format SMTP, expiration/renvoi/code à usage unique, révocation, absence d’accès sans preuve et interagences, desktop/mobile FR/AR, puis opérations métier. Aucune acceptation visuelle n’est déduite des tests DOM. Les avertissements React existants sur les titres SVG d’inspection véhicule sont sans rapport avec ce parcours et restent hors correction.

Les paquets ProvisionV2, Password et Hybrid et leurs bindings restent historiques et intacts. **Ne pas exécuter leur ancien BootstrapAdmin/Catalog/Gateways/Trial/Signer comme si leurs préconditions AAL2 avaient changé.** Les opérations disponibles dans l’interface `/platform` utilisent le nouveau contrôle serveur+SQL après activation ; les opérations privées manquantes doivent être adaptées explicitement, sans faux AAL2 ni clé privilégiée dans le navigateur. Aucun nouveau paquet PowerShell n’est introduit.

Le reste de Stage E demeure suivi sans réduction : permissions additives du fondateur, catalogue sans trial, sept gateways et clés, signataire explicite, ressources PDF/DOCX/FR-AR et LibreOffice confiné, Storage invité, Email/WhatsApp/Google Sheets/HTTPS/workers, quotas finis, fixtures interagences, cycle complet Clients/conducteurs/Véhicules/Locations/Contrats/signatures/preuves/PDF final, archives/rappels, facturation/équipe/branding. Trial14jours uniquement lorsque les ressources sont prêtes ; une seule compilation finale et un redémarrage groupé restent l’objectif. E1/E2, audit du redesign, exigences production/recovery et décisions commerciales/juridiques différées sont conservés.
