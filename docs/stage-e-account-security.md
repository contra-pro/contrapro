# Stage E — Sécurité du compte dans ContratPro

## État courant — Email OTP réel reçu à huit chiffres

2026-12-02 UTC. Le propriétaire confirme l'envoi, la réception puis la vérification réelle huit chiffres et le message de rattachement encore requis. Preuve réelle observée ; premier mapping autorisé via le SQL préparé, mais résultat SQL toujours en attente. Le parcours Platform Admin applique huit chiffres ASCII sous forme de chaîne, zéros initiaux conservés, sans modification Supabase/SMTP ni migration. Les anciennes mentions Email OTP à six chiffres ci-dessous décrivent la préparation historique, sont remplacées par le [runbook actuel](stage-e-platform-email-otp.md) et ne doivent pas guider une configuration. Le TOTP historique reste à six chiffres et n'est pas modifié.

## État actif —0029 appliquée, fenêtre Email OTP propriétaire préparée

2026-12-01 UTC. Le propriétaire rapporte le postcheck0029 PASS : historique30, Auth4, protections/ACL/politique présentes, rôle writer non élargi, memberships inchangés et aucune arête propre permanente. Ne plus rejouer0029 ni les anciennes étapes TOTP/Password. [Séquence unique actuelle](stage-e-platform-email-otp.md) : template Dashboard, clé serveur existante saisie masquée uniquement pour le processus, candidature du même Admin via SQL existant, sources actuelles en développement surlocalhost3002, test Email OTP puis éventuel premier mapping après preuve réelle. L’ancienne copie3001 reste préservée ; aucun serveur n’a été démarré/arrêté par l’agent. Réglage dev limité pour conserver la CSP sans wrappers eval ; aucun changement du build production. Activation SMTP/template/clé/candidature et acceptation réelle/visuelle restent à confirmer. Les sections suivantes conservent l’historique des décisions et résultats précédents.

## État actif — politique password + Email OTP approuvée et implémentée hors ligne

2026-12-01 UTC. Le propriétaire a explicitement remplacé l’exigence AAL2 Platform Admin par une preuve applicative password+Email OTP. [Runbook actif, migration0029 et activation courte](stage-e-platform-email-otp.md). Les routes FR/AR Security utilisent maintenant le SDK Auth officiel pour password → envoi explicite → code six chiffres → preuve privée liée à la session réelle AAL1. Gardes serveur/API et SQL préparés, expiration/usage unique/budgets persistants/révocation, mapping actif toujours nécessaire. Aucun droit d’agence élargi. L’ancien facteur TOTP et tous les paquets/preuves restent intacts ; ne plus lancer leurs commandes AAL2 comme chemin de provisioning courant. Les sections suivantes sont l’historique, pas une demande d’arbitrage encore ouverte.

Activation réelle NON EFFECTUÉE : précheck SQL0029, approbation/application/postcheck indépendants, configuration privée de l’émetteur serveur et template Auth Email OTP, liaison explicite de l’Admin existant, fenêtre applicative puis éventuel premier mapping après preuve réelle. Aucun nouveau compte/facteur/secret réel, e-mail, trial, connexion distante, build de production ou changement du serveur3000. Tests synthétiques et DOM ne valent pas acceptation réelle Supabase, visuelle ou production. Le reste du MVP demeure intégralement suivi.

## Décision produit courante — Email OTP demandé, incompatibilité AAL2 à arbitrer

2026-12-01 UTC. Le propriétaire abandonne le parcours Authenticator pour la suite et demande mot de passe puis code e-mail. **Ne plus lancer la fenêtre TOTP décrite plus bas.** L’implémentation et toutes les preuves précédentes restent conservées ; aucun facteur existant n’est supprimé, aucun serveur propriétaire n’est arrêté par cette décision documentaire.

### Constat officiel et vérification du code local

La [documentation MFA Supabase](https://supabase.com/docs/guides/auth/auth-mfa) distingue les connexions conventionnelles AAL1 et les facteurs additionnels donnant AAL2. Le [parcours Email OTP officiel](https://supabase.com/docs/guides/auth/auth-email-passwordless) est un mode de connexion passwordless, pas un facteur e-mail dans `auth.mfa`. Le SDK installé confirme cette séparation : `MFAEnrollParams` ne comprend pas email, alors que `verifyOtp` accepte le type email. Même en précédant cet OTP d’un login password, on ne peut pas déduire ni déclarer AAL2 de l’enchaînement des écrans ou d’entrées password/otp dans amr.

Blocages concrets dans ContratPro :

- `apps/web/src/auth/mfa.ts` exige un vrai JWT aal2 et le facteur verified pour annoncer le succès MFA.
- `scripts/stage-e-provision-v2/policy.mjs` impose aal2 aux opérations administratives ; son workflow effectue actuellement une vérification TOTP.
- Le séquenceur hybride conserve ces préconditions pour Catalog/Gateways/Trial/Signer.
- La fonction `app_private.billing_admin()` du candidat géré0020 exige `auth.jwt()->>'aal' = 'aal2'`, puis le mapping Admin actif. Son appel AAL1 est refusé avec42501. Cette source locale est celle du lot déclaré appliqué par le propriétaire ; aucune nouvelle introspection distante n’a été faite.

**Email OTP n’est donc pas un remplacement compatible à règles inchangées.** Ajouter seulement un écran d’envoi/vérification donnerait une session toujours insuffisante pour ces opérations. Aucun changement d’autorisation, JWT forgé, user_metadata administratif, boolean client ou clé service-role de contournement n’est introduit. Aucun endpoint d’envoi n’est ajouté tant que ce contrat n’est pas tranché.

### Ce qui est réutilisable pour l’e-mail

Le [SMTP Auth personnalisé](https://supabase.com/docs/guides/auth/auth-smtp) est compatible avec les codes Email OTP ; ses identifiants n’ont pas à entrer dans ContratPro. Configuration distante et délivrabilité non relues/testées ici. Le parcours standard utilise `signInWithOtp` avec `shouldCreateUser:false`, puis `verifyOtp` de type email. Le template Magic Link doit afficher `{{ .Token }}` pour recevoir un code, et sa longueur doit être confirmée à6 dans la configuration effective. Ce sont des changements Dashboard ultérieurs, non effectués. La durée Email OTP est également utilisée par d’autres liens Auth : toute modification doit conserver les parcours de confirmation, récupération, changement d’adresse et invitations.

### Architecture nécessaire si l’e-mail est maintenu pour Platform Admin

Cette option requiert une **nouvelle politique d’autorisation applicative**, explicitement acceptée à la place d’AAL2 Supabase. Le JWT reste authentique et AAL1 ; une preuve distincte ne doit jamais être nommée/écrite comme un faux aal2.

1. Après un `signInWithPassword` réellement vérifié, créer un état serveur en attente, borné, lié au sujet/projet et à la session. Bloquer toutes les opérations Admin sensibles jusque-là. L’Email OTP accessible directement via Supabase ne doit pas permettre d’éviter cette première étape password.
2. Déterminer l’adresse destinataire depuis l’identité Auth vérifiée, jamais depuis un champ libre. Envoyer via le SDK officiel et SMTP Auth existant, sans création d’utilisateur. Prévoir une fenêtre applicative proposée de5minutes, cinq tentatives par challenge, renvoi après60secondes et maximum trois envois par15minutes, avec limiteur partagé et quotas fournisseur effectifs. Ces budgets sont proposés, non activés.
3. Vérifier le code officiellement, puis contrôler à nouveau UUID/projet/claims. Email OTP étant un échange de connexion, ne pas supposer qu’il conserve le session_id initial : lier explicitement le résultat de la nouvelle session au même sujet et à l’état password en attente. Aucun changement de compte toléré.
4. Consommer atomiquement ce challenge et créer une attestation privée courte liée à la session résultante. Son émission doit être réservée à un backend autorisé ; un utilisateur authenticated, une RPC acceptant `verified:true` ou une métadonnée modifiable ne suffisent pas. Stockage applicatif protégé et autorité serveur minimale à définir ; pas d’écriture dans les tables internes Auth. Renvoi, expiration, épuisement, changement de session et logout invalident le parcours correspondant. Ambiguïté après envoi/vérification : pas de retry automatique.
5. Faire appliquer cette politique dans **tous** les contrôles concernés, notamment SQL/`billing_admin`, RPC/API et bootstrap/provisioning, afin qu’un appel direct PostgREST soit aussi refusé sans attestation valide et mapping actif. Conserver isolation d’agence, privilèges minimaux, audit et refus par défaut. Une nouvelle migration additive revue serait nécessaire ; ne pas modifier les migrations0013–0028 ni les paquets épinglés. BootstrapAdmin/Gateways ne restent pas réutilisables tels quels avec leur précondition TOTP/AAL2 ; leurs composants éprouvés peuvent être réemployés dans le nouveau contrat, sans nouveau paquet PowerShell.
6. Tester appels directs, OTP sans password, autre session/utilisateur/tenant, ancien code après renvoi, concurrence, rejeu, expiration, limites, déconnexion et ambiguïté avant toute activation. Les composants Auth FR/AR/RTL restent réutilisables, sans QR.

Ce changement est plus important qu’un remplacement de formulaire et n’offre pas la même protection face à la compromission d’une boîte mail également utilisée pour récupérer le mot de passe. Il nécessite une acceptation explicite de ce modèle de sécurité avant implémentation/modification des règles.

Autre voie : conserver l’exigence réelle AAL2 et choisir un facteur Supabase officiel autre que TOTP, par exemple Phone MFA/SMS. Cela exige sa configuration fournisseur/coûts et une autorisation d’enrôlement distincte ; ce n’est pas l’e-mail demandé et aucune de ces opérations n’est lancée.

### État et vérification de cette analyse

- NO-GO : remplacement Email OTP donnant accès Platform Admin sous les règles AAL2 actuelles.
- GO : faisabilité de l’envoi Email OTP officiel via SMTP Auth, sous la future politique explicitement approuvée ; aucune implémentation ni preuve d’envoi réel.
- Test de régression ajouté : password+otp dans amr avec JWT aal1 reste non validé AAL2, même si un facteur existant est verified.
- Tests hors ligne :28 tests MFA/SDK et18 régressions du provisioning V2 PASS. Aucun test distant, aucune mutation, suppression, génération de secret, build de production, commit ou push. Les paquets immuables et l’intégralité du périmètre MVP restent préservés.

**Décision nécessaire avant la suite : maintenir AAL2 réel avec un facteur compatible, ou autoriser explicitement le remplacement de cette exigence par la politique applicative password+Email OTP décrite ci-dessus.** L’existence de SMTP ne tranche pas cette décision.

2026-12-01 UTC. Implémentation locale et tests hors ligne uniquement. Aucun appel Supabase réel, challenge/verify réel, nouveau facteur, compte, mapping plateforme, clé, trial ou flag activé. Aucun build de production ni arrêt du serveur existant. Ce parcours remplace, pour la suite MFA, les instructions de récupération PowerShell ; les anciens paquets et captures restent conservés comme preuves, sans rejeu.

## Parcours produit et frontière d’autorisation

Routes : `/fr/auth/security`, `/ar/auth/security` et leur endpoint `/action` GET/POST. L’écran réutilise AuthShell/AuthField, le design Auth existant et le sélecteur FR/AR/RTL. Un lien est disponible depuis la continuation Auth lorsqu’une identité sans mapping arrive sur cet écran intermédiaire. L’URL directe reste utilisable après la connexion, sans cliquer sur « Configurer mon compte » ni créer d’agence pour l’Admin.

Seul le compte de la session courante est concerné. Le serveur valide `getUser` puis `getClaims` : signature vérifiée par le SDK, sujet identique, issuer du projet existant, audience/rôle authenticated, expiration, session_id et AAL. Il exige exactement un facteur TOTP existant. Zéro ou plusieurs facteurs, type inattendu, identité invalide : refus. Aucune autorité SQL, clé Admin/service-role, RPC d’agence ou permission plateforme n’est utilisée par ce parcours.

1. « Préparer la vérification » appelle seulement `mfa.challenge` pour le facteur déterminé côté serveur.
2. Le challenge est lié par HMAC à l’utilisateur, la session, le facteur et son expiration. Le cookie de liaison est HttpOnly/SameSite=Strict, Secure sous HTTPS. La clé existante `CONTRATPRO_AUTH_FLOW_SECRET` est réutilisée ; son absence ferme le parcours, sans génération de clé.
3. L’utilisateur saisit six chiffres ASCII, zéro initial conservé, puis clique sur « Vérifier le code ». Le serveur appelle `mfa.verify` une seule fois pour ce challenge, puis relit Auth et les claims : même identité/session/facteur, facteur verified, vrai JWT aal2 obligatoires.
4. Les cookies SSR actualisés sont renvoyés au navigateur, y compris si le contrôle final échoue. Aucun token/session/factor ID/e-mail n’est retourné dans le JSON. Une nouvelle requête GET peut établir l’état réel sans répéter verify.

POST est borné à 1024 octets et protégé par origine exacte, Content-Type JSON, forme stricte et absence de paramètres de requête ; aucun factorId/challengeId fourni par le navigateur n’est accepté. Réponses privées/no-store, pas de logs de corps ou erreurs SDK brutes. CSP du périmètre Security : connexions navigateur same-origin uniquement, pas d’iframe/ressource distante pour le QR. Le proxy de session couvre les deux locales et leurs actions, sans modifier les contrôles des autres espaces.

Les erreurs séparent requête, configuration, session, challenge, verify et postcheck ; code applicatif fixe, statut HTTP et code Auth allowlistés uniquement. Format TOTP invalide : aucun verify et challenge conservé. Refus explicite : pas de nouvelle tentative automatique ; un nouveau challenge demande une action explicite. Transport/5xx/postcheck ambigu : mutation bloquée, seulement lecture d’état ; si elle ne confirme pas AAL2, arrêt pour diagnostic. Le résultat ambigu n’est jamais transformé en succès.

Garde local borné : cinq challenges et cinq verify par utilisateur sur dix minutes, trente secondes entre challenges, protection contre double soumission/rejeu dans le processus ; 2048 entrées maximum, refus si saturé. Supabase conserve ses propres contrôles de fréquence et de challenge à usage unique. **Ce garde mémoire n’est pas une protection distribuée** : un limiteur partagé reste requis avant exposition publique multi-instance. Les délais réseau existants de serverAuthClient restent actifs ; aucune boucle de retry MFA n’est ajoutée.

## QR facultatif

Si Authenticator possède déjà le bon facteur, ne rien importer. La saisie du code est le parcours principal.

Sinon, le volet facultatif lit le fichier HTML/SVG d’origine localement (maximum 1 Mio). Le fichier n’est ni envoyé au serveur ni stocké dans localStorage. Le lecteur accepte l’enveloppe historique base64(data-URI SDK), le SVG SDK, la déclaration XML et les commentaires. Il reconstruit une image limitée aux géométries SVG rect, dimensions/couleurs bornées. Scripts, liens, DTD/entités, ressources externes et attributs inconnus sont refusés. L’HTML source n’est jamais monté ni parsé en document HTML susceptible de charger une ressource. La copie affichée est en mémoire, masquable et retirée après succès ; l’original reste intact.

Ce lecteur est testé sur des fixtures représentatives ; aucune nouvelle lecture de graine réelle ni preuve de scan du QR réel n’est annoncée dans ce lot. Un format refusé n’empêche pas de saisir un code déjà disponible dans Authenticator. Ne pas partager QR, URI, code, capture ou HAR.

## Résultats locaux

- 59 nouveaux tests : handler/identité/facteurs/liaisons/expiration/rejeu/rate-limit/ambiguïté, composant FR/AR, SSR sans agence, QR hostile et enveloppe historique, vrai SDK SSR, routage proxy et en-têtes Next.
- Le vrai SDK utilise un transport synthétique strict : JWT RS256 réellement signés/vérifiés, refus d’une signature altérée, JWKS, cookies initialement fragmentés, upgrade MFA et lecture AAL2 dans une nouvelle requête ; aucune requête réseau réelle.
- Suite web complète : **130 fichiers / 2145 tests PASS**, avec `vitest.offline.config.ts` qui exclut les `.env` et applique le garde réseau/credentials existant dans chaque worker. La première exécution sans ce preload worker avait 2143 PASS/2 refus du garde de fixtures juridiques ; après configuration correcte, les 2145 passent. Aucun contrôle de production/juridique n’a été changé.
- Complément final après ajout des sept tests de routage : **72 tests ciblés PASS**, dont les59 nouveaux et13 régressions d’en-têtes existantes ; matcher/en-têtes réels Next et propagation des cookies du proxy contrôlés hors ligne.
- TypeScript sans émission ni génération Next : PASS. ESLint workspace : PASS. `git diff --check` : PASS. Aucun build de production.
- Fixtures statiques issues des vrais composants : `.verification/mfa-screen-46611d1b/`, FR/AR, états prêt/challenge/succès/indisponible et cadres desktop1440/mobile360. Elles ne constituent pas une authentification ni une acceptation visuelle réelle.
- Computer Use interrompu par son garde : impossible de déterminer l’URL courante du navigateur Windows avec assez de confiance. Aucun contournement. **Acceptation visuelle desktop/mobile et parcours réel Supabase NOT TESTED** ; tests DOM/RTL/accessibilité de structure PASS.

Commandes hors ligne reproductibles, aucune compilation de production :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
& 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe' -c 'npm run test --workspace=@contratpro/web -- --config vitest.offline.config.ts'
& 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe' -c 'node node_modules/typescript/bin/tsc --project apps/web/tsconfig.json --noEmit --incremental false'
& 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe' -c 'npm run lint --workspace=@contratpro/web'
```

## Fenêtre propriétaire Auth/MFA autorisée — préparation et démarrage

2026-12-01 : le propriétaire autorise la préparation de la configuration et réalisera lui-même le login/TOTP. Précheck local réel PASS : projet/valeurs Auth concordants, Node24, Next16.4.6/React19.3.1/Supabase2.119.0/SSR0.12.7, copie de sources conforme, port3001 lié puis immédiatement fermé pour confirmer sa disponibilité. Aucune connexion distante. La tentative agent de protection ACL a été rejetée intégralement par lean-ctx (`Stop` absent de l’allowlist), avant toute exécution ; aucune nouvelle tentative ni contournement. Le fichier privé n’est donc pas créé par l’agent. Le bloc propriétaire ci-dessous complète cette préparation et démarre le serveur, sous sa politique PowerShell applicable. Le helper local `.tmp/mfa-local-prepare.mjs` ne constitue ni paquet ni couche de provisioning : lecture locale des trois valeurs Auth existantes, validation, création exclusive de `.env.local` dans la copie et diagnostic assaini uniquement. Pas d’Auth API, SQL, nouveau secret, enrôlement ou démarrage depuis le helper. Il ne charge pas l’environnement source dans `process.env` et ne change jamais NODE_OPTIONS.

Une copie des sources est déjà préparée :

`C:\Users\lenovo\contratpro\.verification\mfa-product-review-984a8c34`

Elle ne contient aucun `.env` ni build copié. Les dépendances déjà installées sont référencées par jonctions locales ; aucune installation. Ne pas installer de dépendances, lancer un build de production ou modifier le répertoire de build du serveur actuel. Le petit outillage temporaire de copie/fixtures dans `.tmp` n’est ni un paquet de récupération ni un point d’entrée de provisioning.

Après autorisation de la fenêtre réelle Auth/MFA, préparer **privément**, sous ACL propriétaire/SYSTEM, `apps\web\.env.local` dans cette copie, avec uniquement :

- NEXT_PUBLIC_SUPABASE_URL : `https://gllsiklbvqpxzucvkehw.supabase.co`.
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY : la clé publique existante validée, jamais une clé privilégiée.
- CONTRATPRO_APP_ORIGIN : `http://localhost:3001`.
- CONTRATPRO_AUTH_FLOW_SECRET : la valeur serveur existante, sans rotation ni génération.
- CONTRATPRO_E1_SESSION_DIAGNOSTICS : `0`.

Ne pas recopier tout l’environnement actif ; aucun flag métier/fournisseur nécessaire à l’écran Security. Ne pas envoyer ces valeurs au chat. Garder les contrôles runtime/politiques/NODE_OPTIONS existants ; si un garde refuse ce processus, arrêter sans l’enlever. Aucune nouvelle Redirect URL Supabase n’est nécessaire pour ce login password direct ; aucun parcours OAuth/récupération n’est lancé.

Utiliser une **nouvelle console PowerShell7 privée**, distincte du terminal3000, sans transcript. Le bloc suivant protège le dossier de la copie pour le propriétaire/SYSTEM, copie uniquement les trois valeurs Auth nécessaires sans les afficher, fixe l’origine3001/diagnostics0 et désactive explicitement tous les flags métier/GoogleAuth dans cette copie. Les environnements hérités contradictoires provoquent un arrêt, sans effacement ou override d’une protection. Il réutilise une configuration déjà strictement identique, mais refuse d’écraser un fichier différent. Aucun changement dans `.env.local` original.

```powershell
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSEdition -ne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 requis' }
$mfaReview = 'C:\Users\lenovo\contratpro\.verification\mfa-product-review-984a8c34'
$mfaWeb = Join-Path $mfaReview 'apps\web'
$mfaNode = 'C:\Program Files\nodejs\node.exe'
$mfaPrepare = 'C:\Users\lenovo\contratpro\.tmp\mfa-local-prepare.mjs'
& $mfaNode $mfaPrepare check
if ($LASTEXITCODE -ne 0) { throw 'Precheck refuse : arret' }
if (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 3001 occupe : ne terminer aucun processus' }
if ((Get-Item -LiteralPath $mfaWeb -Force).Attributes -band [System.IO.FileAttributes]::ReparsePoint) { throw 'Dossier de revue non conforme' }
$mfaSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$mfaSystem = [System.Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$mfaAcl = [System.Security.AccessControl.DirectorySecurity]::new()
$mfaAcl.SetOwner($mfaSid)
$mfaAcl.SetAccessRuleProtection($true, $false)
foreach ($mfaPrincipal in @($mfaSid, $mfaSystem)) {
  $mfaRule = [System.Security.AccessControl.FileSystemAccessRule]::new($mfaPrincipal, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
  $mfaAcl.AddAccessRule($mfaRule)
}
Set-Acl -LiteralPath $mfaWeb -AclObject $mfaAcl
if (-not (Get-Acl -LiteralPath $mfaWeb).AreAccessRulesProtected) { throw 'ACL privees non confirmees' }
& $mfaNode $mfaPrepare prepare
if ($LASTEXITCODE -ne 0) { throw 'Configuration refusee : aucun demarrage' }
$mfaPrivateFile = Get-Acl -LiteralPath (Join-Path $mfaWeb '.env.local')
$mfaAllowed = @($mfaSid.Value, $mfaSystem.Value)
if ($mfaPrivateFile.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $mfaSid.Value -or
    @($mfaPrivateFile.GetAccessRules($true, $true, [System.Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference.Value -notin $mfaAllowed -or $_.AccessControlType -ne 'Allow' }).Count -gt 0) { throw 'ACL du fichier prive non conformes' }
Set-Location -LiteralPath $mfaWeb
$env:NEXT_TELEMETRY_DISABLED = '1'
& $mfaNode (Join-Path $mfaReview 'node_modules\next\dist\bin\next') dev --webpack --hostname 127.0.0.1 --port 3001
```

Ce bloc propriétaire est préparé, **non exécuté par l’agent**. L’analyse Node locale et le précheck ont passé ; l’exécution native du bloc ACL reste à réaliser par le propriétaire, puisque lean-ctx l’a rejetée. Si une politique applicable le refuse également côté propriétaire, arrêter et conserver l’erreur ; ne pas changer l’allowlist, la politique d’exécution ou NODE_OPTIONS. Il sert une copie de l’application en développement, sans build de production, et ne touche pas le processus3000. Arrêt : Ctrl+C dans cette seule console ; vérifier ensuite que3001 n’écoute plus, sans arrêter un PID non identifié. Ne pas détacher le processus ni modifier lean-ctx.

**Utiliser une fenêtre privée/profil séparé du navigateur du fondateur** : les cookies localhost sont partagés entre ports ! Ne pas utiliser127.0.0.1 dans la barre d’adresse et localhost dans une autre étape.

1. Ouvrir `http://localhost:3001/fr/sign-in`, saisir privément les identifiants du même Admin indépendant. C’est la connexion nécessaire à cette session navigateur, pas un nouveau VerifyLogin autonome ni Reset.
2. Aller directement à `http://localhost:3001/fr/auth/security` (ar possible). Ne cliquer ni sur configuration applicative ni sur création d’agence. La continuation peut rester indisponible faute de flags dans la copie, sans empêcher l’accès direct Security.
3. Vérifier l’état réel du facteur existant. Si absent/ambigu, arrêter. Sinon, ouvrir Authenticator ; QR facultatif uniquement si nécessaire.
4. Une fois autorisé à effectuer cette mutation MFA : préparer le challenge, saisir le code courant à6chiffres et vérifier une fois. Une vérification de facteur peut affecter les autres sessions de **ce compte Admin** ; le propriétaire doit accepter cet effet avant la fenêtre réelle. Aucun autre compte ne doit être manipulé.
5. Exiger le message AAL2 confirmé, puis « Actualiser l’état » pour vérifier une seconde requête. Rapporter uniquement PASS/FAIL, étape/code assaini, sans e-mail/UUID/secret/cookie/JWT. En cas de résultat ambigu : aucune répétition de verify ; lecture seule puis arrêt si nécessaire.
6. Vérifier FR/AR, mobile/desktop et session propre ; arrêter le serveur3001 après la fenêtre. Aucun trial, attribution de droit ou provisioning implicite.

## Suite de provisioning conservée

Après preuve MFA réelle : autoriser le **BootstrapAdmin existant V2**, puis les cinq habilitations SQL additives ciblées et **Gateways hybride existant**. Ces opérations restent privées et indépendamment autorisées ; ne pas exécuter le V2 Run monolithique. Le nouveau parcours n’élargit pas leurs permissions et ne transporte aucun JWT vers SQL Editor pour simuler AAL2.

Terminer convertisseur DOCX confiné, polices/licences FR/AR, Storage invité backend, modèles synthétiques, HTTPS/callbacks, Email/WhatsApp manuel/Sheets et workers/budgets. Puis une seule compilation finale/bascule groupée autorisée, catalogue via l’écran plateforme, trial14jours **uniquement après ressources prêtes**, et signataire via Équipe sous le JWT du fondateur. Les écrans existants restent soumis à leurs RPC, flags, droits et quotas. Le démarrage temporaire3001 n’est pas la bascule du serveur3000.

Toutes les validations restantes restent ouvertes : E1/E2, CRUD Clients/conducteurs/Véhicules, cycle complet locations/cautions/paiements enregistrés, modèles PDF/DOCX/clauses/champs/prévisualisation/génération, signatures typed/drawn agence puis client/preuves/PDF final, Storage privé, livraison Email/WhatsApp/rappels/recovery, Sheets même ligne, facturation/entitlements/quotas, équipe/signataires/branding/paramètres, archives/workers/opérations, négatifs JWT/RLS/interagences, FR/AR/RTL/mobile/accessibilité et audit du redesign/dashboard. D2 synthétique et migrations gérées restent acquis. Paiements commerciaux/tarifs/documents légaux différés avant commercialisation ; qualification recovery et exigences de production toujours obligatoires.
