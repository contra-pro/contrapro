# ContratPro — Stage E hybride, procédure propriétaire unique

**PROCÉDURE HISTORIQUE — suite actuelle : [Provisionnement après accès Platform Admin réel](stage-e-current-provisioning.md), 2026-12-02 UTC.** Le rattachement et `/fr/platform` sont validés ; la politique appliquée0029 utilise mot de passe + Email OTP réel, pas TOTP/AAL2. Ne pas exécuter les commandes AAL2 ci-dessous, même Gateways : l'authentification de cet opérateur privé doit être adaptée sans contourner la preuve. Ne pas exécuter non plus les anciens founder SQL qui attendent29 versions courtes : les dérivés actuels vérifient30 versions horodatées. V2/36 bindings, Password/50 et Hybrid/69 restent intacts comme preuves et sources réutilisables. Aucun bootstrap plateforme/Reset/Enroll à répéter. Les prochaines actions et toutes les limites fonctionnelles sont regroupées dans le runbook actuel.

**Suite courante2026-12-01 : [Sécurité du compte dans ContratPro](stage-e-account-security.md).** Le propriétaire a arrêté la succession des paquets MFA. Le nouvel écran FR/AR permet de vérifier le facteur existant sous la session réelle sans agence/mapping ; son implémentation est testée hors ligne, mais aucune fenêtre réelle n’a encore été exécutée. Ne plus lancer les commandes Password/Enroll/VerifyExistingTotp historiques ci-dessous. Les paquets/captures restent intacts. Prochain essai propriétaire séparément autorisé sur la copie dev3001 et profil navigateur privé, sans toucher au serveur3000 ; vrai AAL2/facteur verified nécessaires avant le BootstrapAdmin existant. Conserver Gateways existant comme exception privée et privilégier les écrans catalogue/trial/signataire existants après leurs prérequis ; aucun V2 Run global. Ressources prêtes avant trial, bascule groupée finale et totalité du périmètre MVP conservées.

2026-11-30 UTC. **Préparation locale seulement. Aucune opération distante de ce document n'est exécutée ou autorisée implicitement.** Le propriétaire valide séparément chaque fenêtre d'exécution. Projet unique `gllsiklbvqpxzucvkehw`, agence unique `ContratPro E2 TEST 01`, compte Auth Admin indépendant existant et UUID conservés. Les migrations 0000–0028/29 entrées sont acquises selon les postchecks propriétaires ; aucun rejeu ni réparation d'historique.

Ce document remplace l'enchaînement monolithique **V2 Run** pour la suite. Ne pas exécuter Run après des étapes SQL ou privées séparées. V2/36 bindings et le paquet mot de passe/50 bindings sont intégralement préservés. Les rapports antérieurs restent des preuves historiques, pas des instructions concurrentes. La récupération de l'ancien compte reste annulée ; son test reste NOT TESTED avant production.

Paquet hybride : `scripts/stage-e-hybrid-v1/manifest.json`, SHA-256 **05ac41fb65be511c5b15838a8bd2c2ff1858d855a23db2e630979deeb419c64f** (69 bindings). Profil préparé : `activation-profile.json`, SHA-256 **1fbe45634b4c877d30fb1f6ece1304a7f2fbfd83314fd7649dc988f81f659233**. Ni ce profil ni les exemples ci-dessous ne chargent de flags dans le serveur actif.

## 1. Ce qui est prêt et ce qui ne l'est pas

| Étape | Verdict de préparation | Porte avant exécution et preuve attendue |
|---|---|---|
| Check local des trois paquets | GO hors ligne | Hashes, Node/CA liés, runtime sans conflit ; nouveau Check PowerShell encore à exécuter par le propriétaire |
| Mot de passe Admin / login privé | Reset et VerifyLogin PASS | Reçus Password V2 localement vérifiés : même identité/préservation, PUT200 puis login200/user200/JWKS200/logout204, verrous et fins propres ; ne plus rejouer une étape Password |
| MFA / bootstrap plateforme | Un TOTP unverified confirmé ; vérification seule préparée | Check puis VerifyExistingTotp du nouveau paquet borné ; aucun rejeu Enroll/Password, aucun Bootstrap avant réel aal2 et nouvelle autorisation |
| Cinq habilitations agence via SQL Editor | GO conditionnel | Autorisation du bootstrap additif, projet sélectionné, précheck ready=true ; postcheck indépendant passed=true |
| Catalogue sans attribution | GO conditionnel | Admin indépendant actif, MFA aal2 réel, plan absent ou strictement identique, aucune souscription cible |
| Gateways initiales | GO conditionnel | Rôle additif vérifié, sept tables vides, aucun ancien ciphertext, coffre/passphrase sous garde propriétaire ; aucune rotation |
| Ressources / profil complet | NO-GO pour activation aujourd'hui | DOCX natif confiné non implémenté/qualifié, licences/rendu polices, Storage invité, origine HTTPS, configurations fournisseurs et fixtures encore à fermer |
| Trial | NO-GO tant que les ressources ne sont pas prêtes | Attestation privée explicite liée au profil et aux preuves, clés concordantes, aucun trial/souscription antérieur ; JWT fondateur et billing.manage |
| Signataire | NO-GO avant trial valide | Source Gateways réussie, même agence/Admin, clés concordantes, fondateur réel, révision courante, aucun signataire préexistant |
| Build / redémarrage unique | NON AUTORISÉ | Profil/configuration/ressources prêts puis autorisation distincte ; aucune compilation dans ce lot |

GO conditionnel signifie préparation exécutable sous ces portes, **pas PASS distant**. Les lectures administratives ne prouvent pas la RLS sous JWT. Les preuves réelles E1/E2, Clients lecture, migrations et D2 synthétique restent dans leurs portées ; aucune nouvelle acceptation n'est déduite.

## 2. Préparation locale de la console privée

Une seule console **PowerShell 7 Core** privée pour les exceptions Auth/secrets. Conserver le terminal serveur séparé. Pas de transcript, debug, HAR, copie de secret vers le presse-papiers, valeur secrète dans arguments, chat ou SQL Editor. Ne jamais effacer/écraser NODE_OPTIONS ni modifier les politiques. Seuls absent/blanc ASCII ou exact `--dns-result-order=ipv4first` sont acceptés. Toute restriction lean-ctx entraîne l'arrêt, pas un changement d'allowlist.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core requis'}
$hybridOperator='C:\Users\lenovo\contratpro\scripts\stage-e-hybrid-v1\operator.ps1'
$hybridSha='05ac41fb65be511c5b15838a8bd2c2ff1858d855a23db2e630979deeb419c64f'
$v2Operator='C:\Users\lenovo\contratpro\scripts\stage-e-provision-v2\operator.ps1'
$v2Sha='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f'
$passwordOperator='C:\Users\lenovo\contratpro\scripts\stage-e-admin-password-v1\operator.ps1'
$passwordSha='5c5ba89258cb8e8fa6e330989519325b6fe8a952fa70b046e9c1d6bd17af10bf'
& $hybridOperator -Action Check -PackageSha256 $hybridSha
& $v2Operator -Action Check -PackageSha256 $v2Sha
& $passwordOperator -Action Check -PackageSha256 $passwordSha
```

Arrêter au premier échec et vérifier `$LASTEXITCODE`/exception. Attendus : HYBRID_PACKAGE_VERIFIED_NO_CONNECTION, EXECUTABLE_PACKAGE_VERIFIED_NO_CONNECTION et PASSWORD_PACKAGE_CHECKED_NO_CONNECTION. Ces Check ne lisent pas `.env.local` et ne se connectent pas. Les API StandardInputEncoding/ArgumentList sont sondées avant les saisies privées dans les nouveaux opérateurs ; V2 nécessite réellement Core7.

Sonde supplémentaire locale facultative, **si l'exécution du script est permise par la politique propriétaire** :

```powershell
& 'C:\Users\lenovo\contratpro\scripts\stage-e-hybrid-v1\filesystem-regression.ps1'
```

Elle analyse la syntaxe PowerShell et teste ACL/ancêtres cachés/absence/refus d'accès avec des fichiers synthétiques neufs dans `.tmp`. Aucun réseau, secret, SQL ou nettoyage. Elle est bloquée côté agent par lean-ctx (`pwsh` absent de l'allowlist) ; aucun contournement ni changement de politique proposé. Les répertoires synthétiques sont conservés.

## 3. Rétablir l'accès Admin sans changer d'identité

**Étape désormais close dans sa portée : Reset et VerifyLogin Password V2 réels PASS.** Capture login attempt-3558061d4d2542c88735c0c54c2e2a86 localement vérifiée, même cible que Reset, JWT validé, logout local204, PID2848/code0/stderr0. Ne plus exécuter les commandes Password de cette section, conservées comme historique. Passer uniquement à l'enrôlement manuel de la section4 ; cela ne vaut pas acceptation du navigateur E1 ni MFA/AAL2.

**Suite actuelle : [Password V2 — Reset réussi, VerifyLogin suivant](stage-e-admin-password-reset-v2.md)**. Le propriétaire a exécuté Reset avec succès, capture attempt-504b2c5ee8ff42b5810d4b75cd8b1a83 : ACKNOWLEDGED, même identité/préservation/indépendance, un PUT200, facteurs0, pas de login/MFA ; bindings et verrou permanent vérifiés localement, processus15408 sorti/code0/stderr0. Ne plus exécuter Reset ni répéter Prepare/Inspect. V1/50 et Password V2/60 restent intacts ; la prochaine étape réutilise le reçu réussi en lecture seule. Aucune connexion distante par l'agent.

Check local, puis arrêt pour revue avant la fenêtre distante autorisée :

```powershell
$passwordRecoveryOperator='C:\Users\lenovo\contratpro\scripts\stage-e-admin-password-v2\operator.ps1'
$passwordRecoverySha='b78fb013c3488279f9aef916c3cea41608ce4d8bb1396e5c015aeff7c2c61664'
& $passwordRecoveryOperator -Action Check -PackageSha256 $passwordRecoverySha
```

Le Check local ci-dessus reste disponible si nécessaire, mais n'est pas à répéter pour remplacer les preuves déjà vérifiées. La seule prochaine étape distante propriétaire, séparément autorisée :

```powershell
$passwordResetAttempt='C:\Users\lenovo\AppData\Local\ContratPro-AuthAdmin-password-v2\attempt-504b2c5ee8ff42b5810d4b75cd8b1a83'
& $passwordRecoveryOperator -Action VerifyLogin -PackageSha256 $passwordRecoverySha -ResetAttemptDirectory $passwordResetAttempt -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeLogin
```

Confirmation AUTH-PASSWORD-V2-VERIFY-LOGIN-NO-MFA. Invites privées : même UUID/e-mail, mot de passe SQL pour les gardes read-only et nouveau mot de passe Auth ; aucune clé API Admin ni TOTP. Attendu LOGIN_AND_JWT_VERIFIED_NO_MFA puis fermeture session locale/processus propre. Aucune autre mutation, MFA/bootstrap ou seconde connexion automatique. La validation CLI ne remplace pas les tests E1 du navigateur. Les variables V1 de la section2 servent uniquement au contrôle d'intégrité historique.

## 4. TOTP et premier administrateur plateforme

**PROCÉDURE COURANTE2026-12-01 :** le propriétaire a confirmé en SQL READ ONLY un unique TOTP unverified,0autre, même Admin indépendant sans adhésion ni mapping. Utiliser uniquement [Check puis VerifyExistingTotp](stage-e-mfa-existing-factor-execution-v1.md), paquet71 SHAa4450793b7ad46c86b7f3418c02c4fba60e59314707f7188e615e5a2ae7261f5. Il corrige le QR dans une nouvelle copie privée pendant l'exécution propriétaire, vérifie fraîchement SQL/Auth, autorise3formats locaux avant consommation et effectue au plus un challenge/un verify, puis exige réel aal2/facteur verified/fermeture. Aucune nouvelle préparation Password, Reset, VerifyLogin autonome, Enroll ou Bootstrap maintenant. Aucun appel réel ni QR corrigé produit par l'agent. Les blocs Enroll/Bootstrap ci-dessous sont historiques uniquement.

**ARRÊT ACTUEL — ne pas exécuter les commandes Enroll/Bootstrap historiques ci-dessous.** Le propriétaire a exécuté EnrollAdminTotp, capture attempt-e00d1cb4d0ca428b9bd357c729473c1c. Création du facteur acquittée mais challenge/verify agrégé en erreur ; état verified/unverified non établi. Défaut de formatage QR confirmé dans l'enveloppe locale, causalité avec le refus inconnue. [Procédure actuelle : une lecture d'état et reprise du facteur existant](stage-e-mfa-existing-factor-recovery-plan.md). SQL strictement READ ONLY/ROLLBACK, aucun nouveau facteur ni Password replay. V2 n'a pas d'action vérifier-seulement : pas de BootstrapAdmin/Run de contournement. Le paquet36 et les captures restent inchangés. Les instructions qui suivent conservent la préparation historique uniquement, sans autorisation de rejeu.

**Fenêtre historique avant incident — ne pas relancer : EnrollAdminTotp seulement.** Login/JWT privé réel validé ; intégrité du paquet existant stage-e-provision-v2/36 revalidée, SHA`a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f`. Aucun nouveau paquet. Le Prepare historique ci-dessous concernait **Provision V2**, une capture MFA locale neuve, pas le paquet Password. Les anciennes tentatives consommées/échouées restent conservées sans réutilisation.

Console propriétaire PowerShell7 Core privée, règles d'exécution existantes, téléphone Authenticator prêt, fenêtre15minutes. Les comptes restent existants : à adminEmail saisir exactement l'e-mail du compte indépendant validé par VerifyLogin, jamais celui du fondateur ; adminPassword est son mot de passe fraîchement réinitialisé. Pas de clé API Admin, pas de nouvel utilisateur.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core requis'}
$v2Operator='C:\Users\lenovo\contratpro\scripts\stage-e-provision-v2\operator.ps1'
$v2Sha='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f'
$enrollment=& $v2Operator -Action Prepare -PackageSha256 $v2Sha -PrivateTerminal | ConvertFrom-Json
if($enrollment.status -cne 'PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
& $v2Operator -Action EnrollAdminTotp -PackageSha256 $v2Sha -CaptureDirectory $enrollment.capture -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled -AuthorizeMfaEnrollment -MfaSessionRevocationAcknowledged
```

Confirmation : **E2-ENROLL-TOTP-INDEPENDENT-EXISTING-ACCOUNT**. Le switch MfaSessionRevocationAcknowledged accepte les effets possibles de révocation sur les autres sessions de ce compte Admin, pas une déconnexion globale des autres comptes. Saisies masquées dans l'ordre : mot de passe SQL, e-mail du même Admin, son nouveau mot de passe Auth, puis code TOTP après affichage du fichier QR.

Lorsque le terminal affiche le chemin privé `mfa-enrollment.html`, le processus reste ouvert en attente du code. Ouvrir manuellement ce fichier local dans le navigateur sur le PC propriétaire. Dans l'application Authenticator du téléphone, choisir Ajouter un compte TOTP/Scanner un QR et scanner ce QR. Revenir au terminal et saisir **le code courant à6chiffres**, en conservant un éventuel zéro initial ; s'il est sur le point d'expirer, attendre le prochain code avant saisie. Le code demandé est celui d'Authenticator, pas le mot de passe SQL/Auth. Ne partager ni QR, capture, URI/graine TOTP ni code dans le chat, un journal ou un outil tiers. Conserver le fichier et les preuves sous leurs ACL privées ; aucune suppression automatique proposée.

Attendu : **INDEPENDENT_TOTP_VERIFIED_NO_PLATFORM_MAPPING_CREATED**, après challenge/vérification réels et JWT aal2 contrôlé ; operator-exit exited=true/code0/stderr0. Ce résultat signifie MFA vérifié, sans création du mapping plateforme. **Arrêt/revue obligatoire ensuite, avant tout BootstrapAdmin.** Si facteur déjà présent, code refusé, expiration ou erreur après création du QR, conserver la capture : un facteur pending peut exister ; ne pas relancer Enroll ni supprimer/réenrôler un facteur pour faire passer le contrôle. Transmettre uniquement statut/code de sortie et chemin de capture, jamais un secret.

**Étape ultérieure uniquement**, après revue du reçu MFA/fin du processus et autorisation bootstrap séparée — ne pas inclure ce bloc dans la fenêtre actuelle :

```powershell
$bootstrap=& $v2Operator -Action Prepare -PackageSha256 $v2Sha -PrivateTerminal | ConvertFrom-Json
if($bootstrap.status -cne 'PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
& $v2Operator -Action BootstrapAdmin -PackageSha256 $v2Sha -CaptureDirectory $bootstrap.capture -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AccountsControlled -AuthorizePlatformAdminBootstrap
```

Confirmation : `E2-BOOTSTRAP-ONE-INDEPENDENT-AAL2-ADMIN`. Nouveau login/challenge TOTP, getUser/getClaims réel, mapping unique actif et indépendance vérifiés. Le MFA du Dashboard, la présence d'un facteur ou une variable SQL `aal2` ne sont pas des substituts. Ne jamais appeler V2 Run dans la séquence hybride.

## 5. SQL Editor : cinq habilitations, sans trial

Sélectionner explicitement le projet `gllsiklbvqpxzucvkehw` dans Dashboard. Le rôle SQL postgres et le nom de base ne suffisent pas à prouver le projet. Chaque fichier s'exécute entièrement dans une nouvelle requête, sans modification ni instruction ajoutée automatiquement. Copier un seul fichier à la fois :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\scripts\stage-e-hybrid-v1\founder.precheck.readonly.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Précheck strictement READ ONLY/ROLLBACK : exiger `ready=true` et tous les checks positifs. Il vérifie principal/base/version, historique exact29, cible unique/fondateur actif mappé, unique adhésion/rôle owner+agency.manage, absence du rôle additif et d'abonnement. Pas de secret, PII, JWT ou définition privée dans le résultat.

**Après autorisation explicite du bootstrap agence**, copier/exécuter :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\scripts\stage-e-hybrid-v1\founder.bootstrap.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Interlock exact interne : `E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY`. Il exprime la décision humaine, pas une preuve MFA. BEGIN/COMMIT, délais5s/1s/idle30s, advisory lock transactionnel et verrouillage de la cible ; seuls un rôle agence, ses cinq permissions et son rattachement au fondateur sont ajoutés. Permissions : billing.view, billing.manage, contracts.deliver, sheets.view, sheets.manage. Owner conservé ; aucun droit plateforme, rôle SQL, nouvelle adhésion, utilisateur, signataire ou abonnement. Comparaisons internes de préservation des identités Auth et des rattachements de rôles hors agence, sans sortie de leurs identifiants. Échec => arrêt ; une erreur SQL Editor n'est pas une preuve de rollback.

Postcheck indépendant obligatoire, y compris si l'éditeur affiche une erreur après soumission :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\scripts\stage-e-hybrid-v1\founder.postcheck.readonly.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Exiger `passed=true` et tous les checks positifs : rôle exact/cinq permissions exactes, fondateur seul attributaire, owner/manage conservés, historique inchangé. Aucun état temporaire, fonction créée, CTAS, pg_temp ou dépendance entre sessions. Si déjà appliqué, ne jamais rejouer le bootstrap. Aucun historique de migration ajouté pour ce bootstrap de données.

## 6. Catalogue et gateways : actions privées indépendantes

Les actions hybrides conservent le trajet SQL TLS/CA/hostname lié de V2, le login postgres administratif reconnu explicitement, les délais et budget30 requêtes Supabase/15minutes. Elles lisent le fichier local privé uniquement pour extraire URL et clé publique, sans chargement dotenv/framework ni import des secrets dans l'environnement. Pas d'API Admin dans ces actions.

Après autorisation de création du catalogue :

```powershell
$catalog=& $hybridOperator -Action Prepare -PackageSha256 $hybridSha -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if($catalog.status -cne 'HYBRID_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
& $hybridOperator -Action Catalog -PackageSha256 $hybridSha -CaptureDirectory $catalog.capture -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeCatalog
```

Confirmation : `E-HYBRID-CATALOG-NO-TRIAL`. Vrai Admin aal2, mapping actif et indépendance ; catalogue exact réutilisé en lecture seule, divergence refusée. Nouvel appel : `p_action=catalog`, `p_input={requestId,reason,plan:{...technicalPlan,id}}`, sans appel privé contournant la RPC. Aucun trial, quota remis à zéro, permission ou clé créés. Attendu : CATALOG_CREATED_NO_TRIAL ou CATALOG_EXACT_EXISTING_NO_TRIAL. Le compte rendu d'idempotence/requestId est privé ; perte d'acquittement => aucun retry.

Après autorisation distincte des **11 clés indépendantes** (sept gateways + quatre clés auxiliaires) et du coffre :

```powershell
$gateway=& $hybridOperator -Action Prepare -PackageSha256 $hybridSha -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if($gateway.status -cne 'HYBRID_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
& $hybridOperator -Action Gateways -PackageSha256 $hybridSha -CaptureDirectory $gateway.capture -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeInitialGateways
$gatewayCapture=$gateway.capture
```

Confirmation : `E-HYBRID-INITIAL-SEVEN-GATEWAYS`. Passphrase du nouveau coffre saisie deux fois, au moins24caractères ; conserver privément hors machine selon décision propriétaire. Le coffre AES-GCM/PBKDF2 est écrit/fsync **avant** les sept INSERT paramétrés en une transaction ; tables préalablement vides et ancien ciphertext absent. Contrôles de logs paramètres=0, égalité des sept valeurs, commit, nouvelle lecture indépendante, scope propriétaire préservé.

Attendu : GATEWAYS_MATCHED_RUNTIME_STAGED_NOT_LOADED. Aucun trial, catalogue, signataire, flag, worker ou serveur modifié. `gateway-vault.enc` chiffré et `runtime.env` **en clair mais sous ACL privées** sont dans la capture. Ce dernier contient dix variables, pas de clé facturation consommée par le runtime actuel. Ne pas l'ouvrir dans un outil partagé, versionner, imprimer, coller dans SQL Editor ou charger dans le serveur actif. Il est destiné à la future configuration serveur privée lors de la bascule autorisée. Aucun effacement physique intégral de chaînes JavaScript managées n'est garanti.

## 7. Fermer toutes les ressources avant de consommer les14jours

| Ressource / module | Intervention propriétaire regroupée | Postcheck / limite |
|---|---|---|
| Clients/conducteurs, véhicules, locations complètes | Valider profil des flags existants, contexte agence et habilitations ; aucune permission globale owner | CRUD/validation, conducteurs, départ/retour/prolongation/cautions/paiements enregistrés, conflits et isolation restent à tester |
| PDF/DOCX, modèles, clauses/champs, contrats | LibreOffice retenu comme candidat, mais le code actuel ne propose qu'un ContainerDocxConverter Docker. **Un adaptateur Windows/Linux confiné doit être autorisé, implémenté et validé séparément** ; aucune commande soffice non confinée présentée comme équivalente | Aucun Docker/VM proposé pour contourner le choix. Binary/version/licences, macros/liens externes, accès fichiers/réseau, bornes process/RAM/temps/sortie et arrêt des enfants à qualifier avant GO |
| Polices et modèles FR/AR | Lier chemin/version/hash/licence d'embarquement et Linux, CONTRATPRO_DOCUMENT_FONT_PATH ; réutiliser les fixtures synthétiques existantes | Les glyphes Arial déjà contrôlés ne prouvent pas shaping/RTL ni licence. Conversion/rendu FR/AR, accents, ligatures, pagination, template/version/clauses/champs restent à accepter réellement |
| Ressources conversion | Prévoir au moins2Gio RAM disponibles/10Gio disque, concurrence1, objectif512Mio/30s/sortie bornée ; relever fraîchement avant essais | Ce sont des budgets à imposer/valider, pas une preuve que LibreOffice natif est déjà confiné |
| Storage et signature invité | Bucket contract-documents privé déjà confirmé ; décider explicitement l'autorité backend CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY, stockée côté serveur seulement | L'autorité projet reste plus large que GET/PUT des chemins invités. Pas de NEXT_PUBLIC, de clé privilégiée dans navigateur/SQL/log. Refus path tampering, hors tenant, invitation expirée/révoquée, listing et suppression ; final PDF/preuves sous contrôles existants |
| HTTPS et callbacks | Choisir l'origine HTTPSdev exacte pour liens clients, Email partagé, OAuth et webhooks ; revoir séparément bindings/preload d'origine avant bascule | Le démarrage actuel reste lié à localhost3000 ; ne pas changer uniquement CONTRATPRO_APP_ORIGIN ou réutiliser un preload incompatible. Certificat/host/callbacks/login privés validés, pas de réseau/tunnel modifié dans cette préparation |
| Email métier | CONTRATPRO_RESEND_API_KEY, EMAIL_FROM, EMAIL_REPLY_TO éventuel, RESEND_WEBHOOK_SECRETS (préfixe CONTRATPRO_), domaine et `/api/delivery/resend` signé | SMTP Supabase Auth déjà configuré est distinct de Resend métier. Destinataires contrôlés ; budget proposé10requêtes totales, rappels/recovery compris, autorisation séparée avant tout envoi |
| WhatsApp manuel | Contact contrôlé et lien invité accessible, parcours manuel uniquement | Deux transmissions proposées maximum ; aucune API WhatsApp ajoutée ni ouverture/envoi ici |
| Google Sheets | CONTRATPRO_GOOGLE_CLIENT_ID/SECRET, SHEETS_KEY_ID=v1/historique (préfixe CONTRATPRO_), configuration console/scopes minimaux/test-user et callbacks HTTPS `/fr/app/sheets/callback`, `/ar/app/sheets/callback` | Configuration prête ne signifie pas OAuth accepté. Un fichier synthétique/connexion par agence,50requêtes Google proposées au total ; même ligne, refresh/révocation/reprise encore à tester |
| Équipe/signataires, branding/paramètres | Rôle additif limité, signer-grant normal après trial ; fixtures utilisateurs existants contrôlés | Invitations/permissions/dernier owner/contexte agence ; aucune nouvelle identité Auth implicite |
| Archives, rappels/recovery, workers/opérations | Garder les vrais prérequis Archives. Inventaire tâches éligibles, allowlist, leases, plan d'arrêt/drain ; bearer maintenance distinct du gateway | Aucun worker lancé par provisionnement. Budget actuel0 ; future campagne bornée à autoriser. Aucun cleanup réel ; STORAGE_CLEANUP reste désactivé |
| Facturation/quotas | Catalogue technique seulement :0MAD,14jours, contrats50/véhicules20/équipe6/modèles12/documents200/signatures100/email50/Sheets1/Storage268435456octets | Les triggers et admissions restent actifs, aucun compteur forcé. Sheets1 est aussi une contrainte structurelle, pas un compteur à préremplir. Paiements commerciaux/tarification différés |
| Fixtures interagences | Autorisation d'une seconde agence synthétique et d'affectations minimales à des comptes existants distincts, sans accès à l'agence E2 | Préparer les fixtures n'autorise pas leur création. Leur validation réelle, JWT/RLS positifs/négatifs, accès invités, concurrence et quotas restent obligatoires |

Les noms de flags du profil sont des suffixes : vérifier les variables `CONTRATPRO_<suffixe>_VERIFIED` effectivement consommées avant la bascule. Conserver diagnostic E1=0. Les clés générées ne sont ni les identifiants fournisseur, ni une autorité Storage, ni un certificat. Aucune activation automatique RESEND/SHEETS/A5 ; aucun paiement commercial ou nettoyage. Le plan entier reste suivi même si une intégration est encore bloquée.

## 8. Bascule unique, puis trial et signataire

Après ressources/configuration privées prêtes et profil final validé, demander l'autorisation de l'unique build/redémarrage standalone. **Aucune commande build/start n'est exécutée ou autorisée par cette préparation.** Le service peut démarrer avant l'attribution du trial ; ses opérations soumises aux entitlements resteront fermées jusqu'à celle-ci. Contrôler le chargement privé des clés/origine/flags et l'absence de clé backend dans le client. Si une adaptation ressource requiert encore du code, la terminer avant ce build.

Nouvelle capture Trial, sans réutiliser les captures Catalog/Gateways :

```powershell
$trial=& $hybridOperator -Action Prepare -PackageSha256 $hybridSha -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if($trial.status -cne 'HYBRID_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
$trialCapture=$trial.capture
```

Dans ce dossier privé neuf, avant l'autorisation/consommation : rédiger `resources-evidence.json` sans secret, avec références exactes aux contrôles de ressources/configuration/budgets et limites acceptées ; compléter le `readiness.json` déjà créé. `profileSha256` doit valoir **1fbe45634b4c877d30fb1f6ece1304a7f2fbfd83314fd7649dc988f81f659233** ; `evidenceSha256` doit égaler le SHA-256 exact de resources-evidence.json. Mettre resourcesReady et les dix checks à true **uniquement après revue réelle propriétaire**. Ce sont des attestations de préparation liées aux preuves, pas des PASS fonctionnels automatiques. Ne jamais y mettre mot de passe, token, clé, QR, e-mail ou donnée personnelle. Ne pas modifier un ancien dossier de preuves pour cette préparation.

```powershell
(Get-FileHash -LiteralPath (Join-Path $trialCapture 'resources-evidence.json') -Algorithm SHA256).Hash.ToLowerInvariant()
# Revue privee de readiness.json et des preuves, puis autorisation specifique du demarrage des14jours.
& $hybridOperator -Action Trial -PackageSha256 $hybridSha -CaptureDirectory $trialCapture -GatewayDirectory $gatewayCapture -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -ResourcesReady -AuthorizeTrial
```

Confirmation : `E-HYBRID-START-ONE-14-DAY-TRIAL`. Les hashes sont figés dans l'autorisation, preuves/gateway validés avant toute connexion ; Admin indépendant aal2 et fondateur distinct authentifiés. Le coffre existant est ouvert privément, les sept clés concordent, catalogue exact, owner/rôle préservés, aucun ancien trial. La RPC normale du fondateur crée l'attribution et ses reçus/audit. Aucune écriture directe dans billing_subscriptions/billing_usage, aucun bypass de quota. Attendu : ONE_TECHNICAL_TRIAL_POSTCHECK_PASSED ;14jours, trial_history/plan/agence concordants. Pas de signer automatique.

Après revue du reçu et autorisation distincte :

```powershell
$signer=& $hybridOperator -Action Prepare -PackageSha256 $hybridSha -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if($signer.status -cne 'HYBRID_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Arret preparation'}
& $hybridOperator -Action Signer -PackageSha256 $hybridSha -CaptureDirectory $signer.capture -GatewayDirectory $gatewayCapture -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeSigner
```

Confirmation : `E-HYBRID-DESIGNATE-FOUNDER-SIGNER`. Même source coffre/agence/Admin ; nouveau login MFA Admin et JWT fondateur ; trial actif et révision courante. Commande A1 signer-grant MAC authentifiée, jamais INSERT direct agency_signers ou attribution globale contracts.sign. Attendu : FOUNDER_SIGNER_POSTCHECK_PASSED, un signataire fondateur actif et permission explicite contracts.sign ; owner/rôle additif/historique conservés. Aucun contrat signé ni envoi déclenché.

Postcheck SQL agrégé existant, en lecture seule, si autorisé : copier `scripts/stage-e-operational-v1/post-setup.readonly.sql`. Les booleans doivent correspondre à la fin de configuration ; `gateway_value_match` reste une sonde privée, jamais une valeur secrète affichée. Cette lecture ne remplace pas la comparaison privée effectuée par les actions.

## 9. Arrêts, captures et conservation

Racine hybride : `%LOCALAPPDATA%\ContratPro-E-hybrid-v1`, tentatives neuves `attempt-<32hex>`. ACL propriétaire/SYSTEM seulement, ancêtres cachés légitimes acceptés mais liens/junctions/reparse/nested artifacts refusés. Préparation exclusive, authorization.json puis used.json exclusifs ; jamais de réutilisation, écrasement, suppression ou retry automatique. Chaque action a son reçu indépendant et son operator-exit.json.

Avant l'action suivante : reçu du même hash/action/statut attendu, exited=true/exitCode0/stderrCharacters0/automaticRetry=false, journal durable et aucune fermeture non confirmée. Réutiliser **en lecture seule** la source Gateways pour Trial/Signer est permis : hashes des deux artefacts, marqueur, autorisation initiale, checkpoints et fin du PID sont revérifiés, puis égalité des clés en base sous TLS. Une nouvelle capture ne rend pas licite le rejeu d'une mutation ambiguë.

Si commit ou RPC acquitté puis postcheck échoue, les mutations peuvent être déjà commises. Si réponse perdue, résultat UNKNOWN ; conserver les checkpoints/requestId/coffre et faire un diagnostic ciblé avant toute reprise. Aucun rollback compensatoire inventé, rotation, nouveau plan/compte ou reset. Fin de session CLI logout local seulement ; cela ne prouve pas l'acceptation générale de révocation/refresh E1 du navigateur. Pas de nettoyage des captures/fixtures dans ce lot.

## 10. Couverture et limites de vérification

La préparation couvre les14 modules du profil et tous les identifiants preservedRequirements du plan V1. [Matrice P0–P12](mvp-scope-reconciliation.md) conservée. E1 restant (refresh/persistance/logout/invalides/expirées/routes/permissions), E2 restant, CRUD Clients/conducteurs, Véhicules, cycle location complet, documents/Storage, signatures typed/drawn agence puis client/preuves/PDF final, livraison/rappels/recovery, Sheets même ligne, facturation/quotas, équipe/branding, archives/workers, négatifs interagences/concurrence et audit FR/AR/RTL/mobile/accessibilité/redesign/dashboard restent à accepter réellement.

SQL analysé hors ligne, jamais exécuté ; scénarios DB/Auth utilisent des doubles et secrets synthétiques ; une méthode du SDK Supabase installé est réellement exercée avec fetch synthétique, sans réseau. Cela ne prouve ni compilation PL/pgSQL native, ni permissions/RLS managées, ni API distante, ni confinement DOCX. Les tests Node de fichiers exercent réellement l'exclusivité/junctions/hashes dans des répertoires synthétiques conservés. La sonde PowerShell/ACL native est bloquée côté agent par lean-ctx ; pas de PASS fabriqué. Résultats finaux dans le tracker.

Vérification réelle de cette préparation : **24 nouveaux tests hybrides PASS +50 régressions réutilisées PASS =74 PASS**, exécutés avec le garde réseau A6 actif. Ils comprennent le SDK installé/fetch synthétique, le véritable sous-processus Node Check (pin valide/refus de pin invalide), le parser SQL, les fichiers/junctions et les scénarios d'échec. Les trois vérifications de manifestes passent : hybride69, V2/36 et mot de passe/50 bindings. `git diff --check` PASS sur les changements suivis ; les fichiers nouveaux du paquet sont également contrôlés pour fin de ligne et espaces de fin par package.mjs. Aucun build de production ni compilation applicative nécessaire pour ce lot de tooling/documentation. PowerShell natif reste BLOCKED côté agent, pas inclus dans les74 PASS.

Les paiements/tarifs/décisions légales commerciales restent différés ; signup légal réel reste soumis à la publication approuvée. Backup/restauration/récupération managée restent des exigences de production, différées du développement par décision existante, sans nouvelle investigation B2. Aucun compte ancien, source SQL, paquet V1/V2/V3, preuve, profil de restauration ni migration n'est modifié.

## 11. Fichiers et empreintes SQL

Nouveau répertoire `scripts/stage-e-hybrid-v1/` uniquement : policy/database/workflow/runner/evidence/package `.mjs`, operator.ps1, les trois suites `.test.mjs`, filesystem-regression.ps1, activation-profile.json, readiness.template.json, trois fichiers founder SQL et manifest.json. Aucun composant applicatif ou environnement actif modifié. Documentation : ce runbook, pointeurs de statut dans les deux anciens guides V2, tracker, completion plan et scope reconciliation ; les anciens faits sont conservés.

| Fichier SQL | SHA-256 |
|---|---|
| founder.precheck.readonly.sql | 64d1ea5dbcf8f17c578792308a6c6fd7e9bf0c8957840fa2678d9772656381f9 |
| founder.bootstrap.sql | 18fbb99dfc33840a09254bbf64ea773c72ff8e8cfcbaefde73330488f238c218 |
| founder.postcheck.readonly.sql | f0b4553ca0477b4c8777bd07c43f117fa194da2e244ae7fdcceb6055a8769014 |

Adaptations SQL explicites par rapport à founder-role-bootstrap.proposal.sql : interlock SET LOCAL dans la transaction SQL Editor, garde version/historique29 et mapping actif du fondateur, empreintes internes de préservation, précheck et postcheck autonomes retournant chacun un JSON. Trois INSERT identiques dans leur portée fonctionnelle, cinq permissions identiques, UUID/rôle cible identiques ; aucune migration modifiée. Le contrat catalogue est corrigé exclusivement dans policy.mjs hybride ; le builder historique reste volontairement intact et un test prouve son incompatibilité avec le contrat SQL.
