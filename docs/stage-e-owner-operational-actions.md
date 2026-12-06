# Stage E — commandes propriétaire et Dashboards

**Parcours actif au 4 décembre 2026 UTC.** Le [runbook SmartRentSign](stage-e-smartrentsign-cutover.md) prend le relais de l'ancien parcours Dev Tunnels ci-dessous. Les preuves, le périmètre et les scénarios métiers restent utiles.

## Parcours actuel — Linux DOCX approuvé et activation groupée

La qualification synthétique DOCX FR/AR est close. Le profil lie le digest déjà vérifié et la police Noto. Les commandes Windows des sections historiques ne sont plus des actions à exécuter. Conserver les binaires, les captures et les rapports. [Profil de développement](stage-e-resource-activation-profile.json) · [Preuves DOCX](stage-e-docx-linux-qualification.md).

### 1. Conserver l'adresse HTTPS privée validée

Le 4 décembre 2026 UTC, le propriétaire a vu le marqueur de la sonde sur `https://4519675x-3000.uks1.devtunnels.ms` avec la visibilité **Private** sur le port 3000. Les GET sans session et sans suivi des redirections vers `/`, `/fr/sign` et `/api/delivery/resend` ont tous renvoyé 302. Ce contrôle confirme l'accès à l'entrée du tunnel. L'accès anonyme aux routes applicatives reste à valider. Si la sonde est encore en cours, l'arrêter dans son propre terminal et conserver le tunnel privé. Le port 3002 reste hors du transfert. [Guide VS Code](https://code.visualstudio.com/docs/debugtest/port-forwarding).

Préparer `CONTRATPRO_APP_ORIGIN=https://4519675x-3000.uks1.devtunnels.ms` pour le futur runtime de développement. L'écoute applicative reste loopback. Le test d'entrée HTTPS doit vérifier l'origine exacte reçue par Next, les redirections sur le même hôte et le rejet d'hôtes ou en-têtes de transfert injectés. Après démarrage, vérifier les cookies Secure et le refus d'un POST de mauvaise origine. Faire le test OAuth propriétaire dans le navigateur déjà autorisé au tunnel. Google redirige ce navigateur vers ContratPro, ce qui permet de tester ce parcours avec un tunnel privé si Google accepte l'URI.

Un invité ordinaire et Resend ne franchissent pas la barrière **Private**. Le réglage **Public** de VS Code ouvre le port entier. Attendre l'accord d'ouverture et un point d'entrée limitant l'accès anonyme aux routes invitées prévues, à leurs ressources nécessaires et au POST signé `/api/delivery/resend`. Exclure les routes d'administration, de diagnostic et de workers. Après autorisation, tester depuis un navigateur sans session tunnel le parcours invité et, séparément, la connexion HTTPS du POST webhook. La page anti-hameçonnage du tunnel peut apparaître au premier GET navigateur. Elle est distincte du contrôle d'accès du tunnel. Un POST webhook sans signature doit être refusé par ContratPro. La livraison signée reste à valider en campagne. Fermer l'exposition à la fin. [Sécurité Dev Tunnels](https://learn.microsoft.com/en-us/azure/developer/dev-tunnels/security).

Le lanceur historique `stage-e2-managed-env.cjs` exige `http://localhost:3000`. Dans la version Next installée, `resolve-routes.js` construit par défaut l'URL interne depuis l'hôte et le port d'écoute. Le TLS du tunnel ne suffit donc pas à garantir que les handlers verront l'origine HTTPS attendue. Le profil final exige un raccordement d'entrée validé avec l'adresse exacte. Conserver les contrôles stricts Origin, JWT et CSRF. Ne pas mettre la configuration HTTPS dans le lanceur historique.

### 2. Préparer les trois Dashboards en parallèle

| Dashboard | Actions manuelles et résultat à confirmer |
| --- | --- |
| [Supabase développement](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw) | **Storage → contract-documents** conserve son statut privé déjà vérifié. **Project Settings → API Keys** permet d'identifier une clé serveur existante de ce projet. Autoriser explicitement son usage par le module invité et la garder dans `CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY` côté serveur uniquement. Elle a une portée backend qui contourne RLS. Les utilisateurs connectés conservent leur JWT et la médiation des invités doit continuer à valider invitation, agence et chemin. Aucune clé Maintenance n'est nécessaire au lot. Dans **Authentication → URL Configuration**, conserver les entrées localhost et préparer les callbacks de l'origine exacte pour les parcours Auth à tester, en particulier `/fr/auth/password-callback?flow=…` et `/ar/auth/password-callback?flow=…`. Tester la correspondance de la règle avec le paramètre dynamique avant d'autoriser les e-mails de confirmation ou de récupération. Le SMTP Auth et le template OTP Admin restent acquis. |
| [Resend](https://resend.com/domains) | Dans **Domains**, vérifier un domaine propriétaire et l'état Verified. S'il manque, seul le propriétaire peut ajouter les DNS indiqués par Resend sur un domaine déjà maîtrisé. Dans [API Keys](https://resend.com/api-keys), choisir une clé d'envoi existante autorisée sur ce domaine. Préparer `CONTRATPRO_RESEND_API_KEY`, `CONTRATPRO_EMAIL_FROM` et, si utile, `CONTRATPRO_EMAIL_REPLY_TO`. Dans [Webhooks](https://resend.com/webhooks), après validation HTTPS, préparer `https://hôte/api/delivery/resend` pour `email.sent`, `email.delivered`, `email.failed`, `email.bounced`. Garder le secret de signature dans `CONTRATPRO_RESEND_WEBHOOK_SECRETS`. Vérifier le droit d'envoi au-delà de l'adresse de test et attendre l'autorisation de campagne avant envoi ou rejeu. [Guide des webhooks](https://resend.com/docs/webhooks/introduction). |
| [Google Cloud Console](https://console.cloud.google.com/) | Sélectionner un projet Google de développement. Dans **APIs & Services → Library**, préparer les APIs [Sheets](https://console.cloud.google.com/apis/library/sheets.googleapis.com) et [Drive](https://console.cloud.google.com/apis/library/drive.googleapis.com). Dans **Google Auth Platform → Audience**, choisir Testing et ajouter l'utilisateur de test contrôlé. Dans **Clients**, réutiliser un client **Web application** s'il existe, puis préparer les URI exactes `https://hôte/fr/app/sheets/callback` et `https://hôte/ar/app/sheets/callback`. La première campagne utilise `drive.file` et un fichier synthétique créé par ContratPro. Garder `CONTRATPRO_GOOGLE_CLIENT_ID` et `CONTRATPRO_GOOGLE_CLIENT_SECRET` côté serveur. Si le client ou la configuration Google n'existe pas, demander l'autorisation avant sa création. Pas d'activation de Google sign-in. [Règles des URI OAuth](https://developers.google.com/identity/protocols/oauth2/web-server#uri-validation). |

Pour cette origine, utiliser les [URL exactes du profil](stage-e-resource-activation-profile.json). En cas de configuration manquante, communiquer uniquement son état. Les valeurs privées ne transitent ni par le chat ni par le profil JSON. La création d'un webhook ou d'un client, une modification DNS, l'enregistrement des URL et l'activation d'APIs sont des changements externes à faire approuver avant enregistrement. Ne pas remplacer une clé absente par une clé d'un autre projet. Conserver le coffre et les onze clés techniques existants.

### 3. Enchaîner une seule compilation et une seule mise en route

Avant accord de bascule, réunir l'origine validée, les trois configurations serveur, la référence privée existante du runtime, les six ressources synthétiques, le digest Docker et la police. Pour contrôler les deux références locales sans conversion ni serveur, exécuter depuis le dépôt :

```powershell
$cpProfile = Get-Content -Raw -LiteralPath '.\docs\stage-e-resource-activation-profile.json' | ConvertFrom-Json
docker --context desktop-linux image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}}' $cpProfile.docxLinux.image
if ($LASTEXITCODE -ne 0) { throw 'Image DOCX qualifiée indisponible sur le moteur local.' }
$cpFontHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $cpProfile.docxLinux.runtimeBinding.CONTRATPRO_DOCUMENT_FONT_PATH).Hash
if ($cpFontHash -ne $cpProfile.font.sha256) { throw 'Empreinte Noto inattendue.' }
```

Le résultat attendu de Docker est `sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749 linux/amd64`. Le runtime de conversion doit choisir le même moteur local. Le profil Linux et les valeurs natives sont mutuellement exclusifs. Au build unique, compiler en mode production puis préparer `public` et `.next/static` pour `output: standalone`. Au démarrage contrôlé, utiliser le `server.js` généré, en premier plan, avec le profil privé vérifié. Attendre l'autorisation de modifier le serveur actif et les flags. Désactiver les diagnostics E1. Vérifier les routes FR/AR, les capacités de navigation, les accès anonymes et le refus de trafic à la mauvaise origine. Garder les tâches planifiées et le nettoyage Storage fermés.

### 4. Campagne navigateur

1. Dans `/fr/app/team`, sous le fondateur de **ContratPro E2 TEST 01**, sélectionner son membre, saisir **Signataire synthétique E2 01**, puis **Autoriser la signature** une fois après accord. Vérifier l'autorisation nominative et la conservation du rôle owner. Cette action A1 précède le trial.
2. Quand toutes les ressources et la fenêtre de campagne sont prêtes, obtenir l'accord distinct de consommer les 14 jours. Dans `/fr/app/billing`, vérifier `contratpro_dev_acceptance_v1` v1, 0 MAD et les quotas finis, puis **Démarrer l'essai configuré** une fois. Arrêter sur incohérence.
3. Exécuter dans l'ordre les scénarios de la campagne Stage E existante : E1/E2 restants, Clients/conducteurs, Véhicules, Locations et ledger complet, modèles PDF/DOCX, clauses/champs/preview et génération, Storage privé, signatures agence puis client (typée et dessinée, preuves et PDF final), archives, entitlements, branding, équipe et permissions. Réserver une fixture interagences et les refus JWT/RLS avant toute conclusion de sécurité. Inclure FR/AR, RTL, mobile, accessibilité et audit du redesign.
4. Exécuter Email métier, WhatsApp manuel et Sheets sur des destinataires et un fichier contrôlés avec les budgets déjà proposés (10 envois, 2 transmissions manuelles, 50 requêtes Google/1 fichier), uniquement après approbation des effets externes. Vérifier webhook signé, idempotence, synchro même ligne, révocation et récupération. Garder le budget workers à 0 tant que les tâches, délais, leases et appels ne sont pas approuvés. Inclure ensuite rappels et reprise des outboxes. Le paiement commercial, les décisions juridiques et tarifaires et les validations de production restent suivis.

2026-12-03 UTC. Aucun catalogue/gateway/clé/Admin/permission/migration/OTP à refaire. Runtime préparé et toutes les étapes closes restent conservés. Aucun trial ou serveur actif modifié. Les opérations ci-dessous se font dans **PowerShell7 ouvert depuis le menu Démarrer/Windows Terminal**, distinct du terminal serveur et des processus lancés par l'agent. Ne pas effacer un marqueur d'environnement pour faire passer un contrôle.

Pins courants, sans nouveau paquet de provisioning. operator.ps1 `202240915f5a35cc1720dcb23839ff9421f1c5c5cdd960ccea7f10ce7d6eb0bd` et download-office.mjs `03d86df45eeb424ec56aba342ec30dea03a42656d6600100c2e7cea5640d53d6`. Les pins opérateur précédents sont historiques.

## Historique de la qualification DOCX Windows 10

La [revue de trace et la comparaison Windows/Linux](stage-e-docx-architecture-decision.md) sont la mise à jour la plus récente. L'accès au collecteur reste bloqué dans la session actuelle. Les preuves ci-dessous restent utilisables. Aucune nouvelle révision du moteur n'a été introduite pendant la revue.

La sonde native a chargé `NetworkIsolationDiagnoseConnectFailureAndGetInfo` dans le LPAC vérifié. Windows a renvoyé le code système 14 pour cinq adresses numériques et aucune classification de capacité manquante. Winsock a renvoyé 10107 et WinHTTP 12004, avec zéro envoi WinHTTP. Job vide et processus arrêté après la sonde. Les refus réseau restent à établir. Capture `action-68a769f91fea453fb976d3dd569426d6` et résultat privé `case-f05b0924f4a047e6903e5ff6f38bd272/probe/output/network-policy.json`. BFE et MpsSvc étaient actifs. La lecture des règles par `Get-NetFirewallRule -PolicyStore ActiveStore` a reçu un refus d'accès dans ce contexte utilisateur. [Diagnostic officiel](https://learn.microsoft.com/en-us/windows/win32/api/netfw/nf-netfw-networkisolationdiagnoseconnectfailureandgetinfo) · [Autorisations WFP](https://learn.microsoft.com/en-us/windows/win32/fwp/access-control).

Le test synthétique FR du host précédent a atteint le plafond de préparation par conversion de 75 s après 9 395 fichiers et avant tout lancement LibreOffice. La révision staging a compilé et passé son self-test. Elle épingle les répertoires pendant la copie, rejette les liens sur les handles réels et conserve la comparaison du SHA-256 source et destination de chaque fichier. Les **13 770 fichiers ont été préparés et revérifiés en 49 547 ms** sur la même machine, en réutilisant le profil privé. Capture `action-f266b2aedf8b40cda68eef785cdeadca`, résultat `case-a7abab27c27240228a91b0f808eb3645/staging.json`.

Le lanceur `soffice.com` a ensuite quitté en 3 134 ms avec `0xFFFFFFFF`, Job arrêté, pic mémoire 8 278 016 octets, aucun diagnostic texte ni PDF. Le code officiel montre que le lanceur transmet la sortie de `soffice.bin` ou renvoie -1 si sa création de processus échoue. Le résultat observé ne distingue pas ces cas. Le candidat de diagnostic compile et lance directement le binaire Office déjà vérifié par le manifeste, sous les mêmes contrôles LPAC et Job. Compilation et self-test ont passé dans `action-758faff3d82a4b93893ae1d2127a4538`. Le contrôle natif a mesuré 2 054 438 912 octets disponibles, sous 2 Gio, et s'est arrêté avant la création d'un dossier de conversion. Une continuation bornée reprend le binaire déjà compilé et vérifie les empreintes du reçu de cet arrêt avant de consommer une nouvelle autorisation unique. [Lanceur LibreOffice](https://github.com/LibreOffice/core/blob/master/desktop/win32/source/loader.cxx).

L'admission reste fermée. Il reste à démontrer les refus réseau, le contrôle AppContainer ordinaire, les limites et arrêts du Job, les conversions FR et AR, l'admission de leurs PDF et le rendu visuel. Le client Docker est installé mais l'API locale Docker Desktop Linux était indisponible. Aucun moteur ni image n'a été créé pour remplacer ce chemin Windows.

La continuation du moteur direct a effectivement réutilisé le binaire compilé dans `action-6dcb8f7800934b4bbfd7791e98b3f03d`. Les seuils natifs ont passé, les 13 770 fichiers ont été vérifiés en 66 056 ms et le token LPAC a été vérifié avant la reprise du moteur. Dans `case-4fe9d7ae23624321a5b6c1df6fda938e`, `soffice.bin` a quitté en 4 434 ms avec `0xC0000022` (`STATUS_ACCESS_DENIED`), pic Job 9 699 328 octets. Job arrêté, aucun PDF ni diagnostic texte, AR non exécuté. Le statut indique un accès refusé pendant l'exécution du moteur et ne permet pas d'identifier la ressource. Le chemin de reprise mémoire est consommé. Une trace système ciblée et autorisée, ou la qualification séparée d'un moteur Linux de développement déjà isolé, est nécessaire pour franchir ce blocage. [Valeurs NTSTATUS de Microsoft](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-erref/596a1078-e883-4972-9bbc-49e60bebca55).

Indépendamment, les appels RPC du SDK Supabase pour les workers Email et Sheets refusent désormais les redirections, gardent leur délai de 15 s et respectent l'annulation éventuelle. Deux régressions avec le SDK réel sur un transport simulé ont passé. Le prochain réglage commun aux intégrations est de lier une origine HTTPS publique de développement contrôlée. Les URL Google restent `/fr/app/sheets/callback` et `/ar/app/sheets/callback` sur cette origine, et le webhook métier est `/api/delivery/resend`. Le bucket Storage privé et les clés existantes sont réutilisés selon les étapes Dashboard ci-dessous. La validation réelle du serveur Storage, de l'expéditeur Resend et du client OAuth reste ouverte.

## Actuel — révision autorisée exécutée, ressources closes, qualification réseau non acquise

Cette section remplace les décisions des comptes rendus historiques ci-dessous. L'autorisation propriétaire de nouvelle révision a été utilisée ; ne pas redemander Compile/InstallOffice/Check ni rejouer les commandes consommées. Aucun paquet de provisioning ajouté, serveur3002/PID936 préservé, aucun trial/flag/clé/provider modifié.

### Résultats réels

- Host Win10 source `4e094d62…6d457`, exe `27d75524…9bbdd` sous `.verification/docx-native-win10-4e094d62dcec`, compilation et self-test purs PASS, capture `action-8adecefe8cda481d9b60fd03d9ec1bfc`. Anciens sources/exe/pins/captures intégralement conservés ; versions intermédiaires distinctes, jamais écrasées.
- Vérification avant ResumeThread réellement PASS : AppContainer, SID du package, utilisateur courant, Low IL, zéro capacité ; AccessCheck positif du package et refus utilisateur seul/ALL_APPLICATION_PACKAGES. DuplicateTokenEx QUERY pour AccessCheck, aucune impersonation ni mutation ACL système. La requête classe46 non compatible est remplacée par cette vérification obligatoire, pas par une tolérance de l'erreur87. [Contrat Microsoft](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer), [AccessCheck](https://learn.microsoft.com/en-us/windows/win32/api/securitybaseapi/nf-securitybaseapi-accesscheck).
- La fixture managée ne démarrait pas son CLR : exit `0x80131702`, sans stdout. Une fixture C native, CRT statique, a donc été compilée avec le BuildTools2019/SDK déjà installés, `/W4 /WX`. Aucune installation, aucune capacité ajoutée pour faire démarrer CLR/Winsock.
- Préparation publique indépendante réellement PASS : `action-956022cd1776400583e5e4756bff51e4`, profil `case-4f08bf279c8d4825af10ab52a6c70a5a/runtime-profile.json`, SHA `82b284c2a6418c3908c74da1dddfc15ffd76091e86c503f8e1a33d161b32cf44`. **13770fichiers/132295ms**, exit0, terminé, aucun timeout/stderr. RAM2509717504/disque28691128320 au précheck. Copie/hachage flux64Kio, destination relue avant manifeste, WriteNew durable pour preuves/documents ; budgets séparés600s assets/75s staging conversion/30s processus. Seuils2Gio/10Gio et autres bornes préservés. Les132s confirment pourquoi l'ancienne limite120s échouait. Le profil est préparé, pas admis dans l'application.

### Blocage exact encore démontré

Capture `action-3d43d65968954069b4953cbe48f2f583` : fixture native source `182fbffb…ebad6`, exe `0ac53559…a6d51eb`, compile exit0 ; probe exit28. Lecture hors workspace et écriture input refusées réellement. Mais WSAStartup retourne10107 ; WinHTTP renvoie12004 pour les cinq destinations, `requestsSent=0`. Ces erreurs ne sont **pas** WSAEACCES/ERROR_ACCESS_DENIED et ne sont jamais acceptées comme preuve réseau. Job vide/processus arrêté, aucun probe/Office restant. Les statuts réseau existants restent FAIL, pas PASS.

[Microsoft décrit10107](https://learn.microsoft.com/en-us/windows/win32/winsock/windows-sockets-error-codes-2) comme une erreur système générique pouvant notamment concerner les catalogues registre. LPAC sans registryRead n'a pas les accès registre d'un AppContainer ordinaire ; ceci est une explication plausible, pas une preuve de la clé interne exacte ayant échoué. Aucun registre/ACL système/capacité n'a été élargi. L'initialisation réseau défaillante ne permet pas de conclure à un accès réseau ni à son refus complet. Aucun nouveau retry inchangé n'est proposé.

Qualification complète **NO-GO**. Contrôle AppContainer ordinaire, descendants/timeout, stress ressources/interruption, conversions LibreOffice FR/AR, admission PDF applicative et visuel restent ouverts : la suite s'arrête avant eux. Pas de PDF natif ni de NATIVE_DOCX_ACCEPTED revendiqué. L'action indépendante RevisionAssets prépare seulement des fichiers publics privés et ne contourne aucune assertion de conversion. L'exécution réelle LibreOffice sous ce LPAC n'est pas encore démontrée. Le staging par job reste borné75s et l'adaptateur applicatif120s total : la copie initiale132s impose de mesurer ce chemin avant admission ; la réussite de la préparation600s ne prouve pas sa tenue. Ne pas activer l'adaptateur avec un budget non qualifié ni allonger silencieusement ses limites.

### Politique, vérification et suite concrète

Le bootstrap fixe existant a lancé chaque compilateur/host via lean-ctx enforce avec allowance additive du seul binaire dans son seul enfant, et budget enfant borné. Ancienne preuve scope exacte hash/ACL réutilisée. Aucun marqueur WRAPPED/NODE_OPTIONS effacé, aucune politique globale modifiée. Après consommation d'un checkpoint, pas de retry automatique ; les nouveaux artefacts diagnostiques ont leurs propres hashes/sorties/captures.

109tests applicatifs PASS/12fichiers : SDK Storage réel sur transport synthétique, handlers, Email/Resend, Sheets, rappels/worker, adaptateur natif simulé, ressources/police/rendu PDF local. Correction concrète Storage : fetch privilégié interdit les redirections et conserve le signal d'annulation+deadline ; chemin utilisateur toujours sous son JWT. Nouveaux contrats HTTPS/PKCE/scopes et Email FR/AR testés sans fournisseur. TypeScript et ESLint ciblé PASS. Les tests natifs réels ci-dessus sont distincts de ces tests simulés. La relance du test PowerShell via `pwsh.exe -NoProfile -File scripts/docx-native/installer-recovery.test.ps1` est refusée par l'allowlist ; aucun contournement ni PASS actuel inventé. Le script opérateur courant est néanmoins réellement parsé/exécuté par PowerShell7 dans les opérations autorisées. Les37anciens tests restent un résultat historique.

Ne pas demander une nouvelle série de manipulations propriétaire tant que le parcours natif n'est pas démontré. Pour sortir durablement du blocage Windows, qualifier une preuve réseau adaptée au token sans changer ses droits ; si impossible, décision d'un backend Linux de développement confiné avec les garanties existantes et qualification complète distincte. Ne pas acheter de RAM ni désactiver réseau/LPAC comme remède. Aucune infrastructure Linux n'a été provisionnée et aucun VPS production utilisé. PDF/DOCX FR/AR reste obligatoire.

Préparation externe indépendante maintenue dans les sections Dashboards plus bas : Storage serveur, origine HTTPS contrôlée, Resend métier et OAuth Sheets ; aucun appel/paramètre/secret nouveau. Origine HTTPS toujours absente, autorité Storage backend privilégiée à approuver explicitement, domaine/expéditeur/clé/webhook métier à confirmer et client Google/fichier test à lier. Ces configurations et budgets d'effets réels restent des interventions propriétaire, distinctes du problème DOCX. Le profil des14groupes conserve tous les MVP/E1/E2/interagences/JWT/RLS/UI/production, un seul futur build/redémarrage et trial après readiness.

Clôture des contrôles hors ligne de cette révision :19tests Node PASS/1scope SKIP,109tests web PASS/12fichiers, TypeScript sans émission et ESLint ciblé PASS, git diff --check PASS, ACTIVE_ARTIFACTS_UNCHANGED. Ces résultats ne clôturent aucun contrôle natif absent. Les ressources et fixtures sont synthétiques/publiques ; aucune preuve privée métier ou secret affiché. Pas de processus documentaire restant au dernier inventaire, listener127.0.0.1:3002/PID936 conservé.

## Historique — diagnostic de l'ancien binaire avant autorisation de révision

## État courant — compilation/self-test clos, arrêt réel de préparation et incompatibilité LPAC

**NO-GO du binaire actuel pour les conversions. Les blocs Complete/Compile/InstallOffice ci-dessous sont historiques et ne sont pas une procédure de reprise.** Aucun nouveau paquet, binaire recompilé ou garde supprimé dans cette intervention.

### Checkpoint réellement acquis

Revue privée de `action-7eba58407d744d5b94990462206c7856` : compile exit0/exited=true/deadlineExpired=false/stdout0/stderr0 ; self-test exit0 et `NATIVE_PURE_SELF_TESTS_PASSED_NO_PROFILE_OR_CHILD`. `build-binding.json` et exe concordent : SHA **eb8f3ac73d91e77a5b148959d14b129afad26b3fdb4b42e3efa19c5bc12cb109**, source Office **436df862…b790c**. Ces checkpoints sont clos, pas à rejouer. LibreOffice26.8.3.1 et son MSI/signature restent acquis. Compile terminé ne signifie pas que le host est qualifié pour traiter des documents.

### Condition exacte de l'arrêt de préparation

Le stdout natif donne RAM **2371399680** et disque **29552615424** octets. Le premier seuil est2147483648octets, donc RAM acceptée. Inventaire installé réel :13768fichiers/**732142159**octets. Seuil disque C# préparation, police/OFL et WriteLimit inclus :**11604627185**octets ; seuil PowerShell,3fois le runtime+128Mio :**13068062445**octets. Les deux passent, PowerShell est ici plus conservateur. Aucune incohérence d'unité ni seuil à réduire.

Le `caseDirectory` non nul prouve aussi que `ResourceGate` a retourné avant `MakeCase`. Le champ `stage` est une variable globale : ResourceGate la remplace par `resource-gates`, et PrepareOffice ne la met plus à jour pendant copie/hachage. Le libellé est donc périmé et ne signifie pas un refus RAM/disque.

L'opération commence08:37:31UTC ; la copie privée commence08:37:57 ; arrêt08:39:33. Le chronomètre C# démarre avant l'inventaire et impose **Require(clock.ElapsedMilliseconds<120000)** à chaque copie et à la fabrication du profil, cumulativement. Le dossier conservé `case-597fe06e0b5d43a68fb91ddd16deff05/office-runtime` contient **8168fichiers/593580261octets**, pas13768 ; les deux derniers fichiers copiés correspondent encore aux hashes source. La borne globale120s expire pendant la préparation des assets fiables. Le HRESULT-2146233079 est celui du garde InvalidOperationException. Aucun runtime-profile.json/office-preparation.json publié, aucune conversion exécutée. Le dossier partiel est de l'évidence à conserver, pas un profil admis.

### Qualification supplémentaire réellement exécutée par l'agent

Le binaire étant désormais présent, sa commande directe `--qualify` a été acceptée par l'outil lean-ctx existant, **sans** variable d'override, sans nouveau triplet et sans compilation/self-test répétés. Résultat réel : RAM2467102720/disque28707311616, puis `DOCX_NATIVE_STOP_NO_FALLBACK`, stage **token-verification**, **Win32 87**, HRESULT-2147467259. Cas privé conservé : `case-52c1c494471349deac5c56cd631eedc9`. launch.json enregistre enfant15288,parent15456,suspendedAtCapture=true ; isolation.json enregistre0capabilities/LPAC exigé. Aucun processus WindowsDocxHost/docx-probe/soffice ne reste actif après fermeture ; le processus documentaire n'a pas été repris.

Diagnostic supplémentaire **en lecture seule**, via la méthode TokenNumber du même assembly hash-vérifié sur le token du processus de diagnostic : classe29(TokenIsAppContainer) répond correctement ; classe46(TokenIsLessPrivilegedAppContainer) retourne87 sur cette machine **Windows10 build19045**. Aucun appel à Main/Run, aucune création de processus/facteur Auth et aucun handle/token imprimé par ce diagnostic. La vérification classe46/DWORD codée dans le host n'est donc pas exploitable ici. Continuer la copie ou ajouter de la RAM ne corrigerait pas ce deuxième blocage.

Microsoft documente [le lancement LPAC avec l'opt-out ALL_APPLICATION_PACKAGES](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer) et [la classe de token](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ne-winnt-token_information_class). Cette dernière page ne spécifie pas un contrat de buffer DWORD/classe46 suffisant pour affirmer la compatibilité de ce code avec ce Windows. Ni une réponse87 ni un succès de compilation ne peuvent être transformés en preuve LPAC. Aucun remplacement silencieux par un AppContainer ordinaire ni suppression de l'assertion n'est admis.

### Résolution nécessaire, sans nouvelle boucle de commandes

Le binaire reste intact, et aucun owner retry n'est proposé avec lui. Les deux comportements sont dans le code C# : une correction réelle exige une **nouvelle version native distincte**, pas la recompilation/relecture du même binaire validé. Sous la restriction actuelle de préserver ce binaire, cette décision reste à valider avant modification/exécution d'un remplaçant.

Portée précise proposée pour cette version, en une seule qualification :

1. Préparation des assets fiable séparée des30s du processus LibreOffice : copie/hachage en flux, manifeste construit pendant la copie vérifiée plutôt que plusieurs lectures complètes, étapes/temps/progression explicites, plafond global examiné sur l'inventaire réel. Conserver ACL privées, refus liens/hardlinks, limites fichiers/taille,2Gio/10Gio, intégrité source/destination et absence de retry. Ne pas seulement augmenter tous les timeouts.
2. Vérification LPAC compatible avec les contrats documentés, conservant identité SID/capabilities/Job/opt-out avant reprise et preuves négatives d'accès, avec canary ALL_APPLICATION_PACKAGES pour distinguer un AppContainer ordinaire. La garantie exacte et son admission doivent être revues ; ne pas considérer l'absence d'erreur comme une preuve indépendante. Aucun droit supplémentaire/fallback.
3. Préserver exe/source/captures actuels ; tester le nouveau hash dans le même pipeline, sans installation, migration, provisioning, trial ou serveur modifié. Reprendre au checkpoint runtime/qualification, pas au bootstrap métier ni aux acquis antérieurs.

Machine constatée :8458571776octets physiques (~8Go),4processeurs logiques. Aucun obstacle matériel n'est démontré pour cet arrêt : les seuils passaient. Une extension RAM peut améliorer la marge, mais ne résout ni la borne logicielle ni l'API87 ; aucun achat recommandé comme solution de ce défaut. Architecture durable : moteur documentaire isolé, concurrence1, assets privés immuables préparés une seule fois, entrées/profils/sorties propres à chaque job, maintien des bornes du processus. Si le backend Windows ne peut établir la preuve requise, l'alternative est un worker Linux de **développement** dédié avec le backend confiné existant, à autoriser/qualifier séparément, jamais le VPS production ; aucune machine/service n'a été créé.

### Intégrations indépendantes et contrôles effectués

**37tests PowerShell PASS** : checkpoints réels, hash du binaire, seuils PS/C# cohérents, état partiel, horodatages, diagnostic API classe46, sécurité des arguments, intégrité/anti-rejeu et orchestration simulée distinguée. Le statut final est volontairement `DOCX_CHECKPOINT_REVIEW_PASSED_NATIVE_QUALIFICATION_BLOCKED`, pas une acceptation native.

**54tests applicatifs hors ligne PASS** sur7fichiers : médiation signatures/Storage (handler), configuration/idempotence/webhooks Resend, delivery worker, rappels, OAuth Sheets/configuration/synchronisation, garde maintenance désactivée/autorité. Transports synthétiques injectés, .env non chargé, aucun appel fournisseur, upload, worker réel ou action Supabase. Les prérequis indépendants restent regroupés dans les sections Dashboards ci-dessous : origine HTTPS contrôlée, autorité Storage backend explicitement approuvée, domaine/clé/webhook Email métier, client OAuth Google/fichier contrôlé, budgets d'effets externes. Les clés et gateways déjà provisionnées ne sont pas recréées ; aucun flag ne change.

PDF et DOCX FR/AR, signatures et tous les modules MVP restent dans le scope. Aucun PDF de conversion ni acceptation visuelle/native n'est revendiqué. Tous les fichiers partiels et profils AppContainer du test sont conservés, pas de nettoyage implicite. Serveur3002/PID936 conservé ; trial reste fermé.

Contrôles finaux de cette revue :12tests Node PASS/1scope SKIP ; git diff --check PASS ; ACTIVE_ARTIFACTS_UNCHANGED. Exe eb8f3ac7…cb109 et configuration lean-ctx8c145c14…709c conservent leurs empreintes. Listener127.0.0.1:3002/PID936 toujours présent, aucun WindowsDocxHost/docx-probe/soffice restant. Les anciennes instructions signalant l'exécution native agent impossible sont historiques : la commande directe sur le binaire existant était permise par la politique en vigueur, sans passer par la branche d'allowance propriétaire ni modifier/effacer un garde.

## Historique — ancienne tentative Complete, ne pas rejouer

### Cause exacte et installation close

Capture `action-b1f86d18becf40f9b0f436554816dc10` : wrapper PID16852 terminé, exit1, stdout149caractères/stderr0. Erreur originale **CS1504**, le compilateur cherche `C:\Users\lenovo\contratpro\WindowsDocxHost.Office.cs`, alors que la commande utilisait le chemin relatif `scripts/docx-native/WindowsDocxHost.Office.cs` et `/out:.verification/...`. Les chemins natifs relatifs contenant des slashs sont mal interprétés. Aucun exe/build-binding n'a été produit. Cette erreur est distincte du MSI et des permissions .NET.

Installation désormais **CLOSE** : reçu `action-c8ed3b1a2a874939bc5f651f9ac1608b/receipt.json`, version **26.8.3.1**, `LIBREOFFICE_INSTALLED_VERSION_VERIFIED_NOT_QUALIFIED`. Lecture réelle de soffice.com : Authenticode Valid/The Document Foundation ; SHA `be068e2a4c5b1f33d8d1562e5b367938329548c13ec42aed89b916005d7b1768`, identique au reçu. Ne plus télécharger, installer, ni refaire Check.

### Chaîne examinée et correction groupée

- Compilateur : arguments fichiers absolus Windows, littéraux shell préservant espaces/Unicode/antislashs ; code de sortie explicitement propagé. Références Framework64 explicites mscorlib/System/System.Core/System.Runtime.Serialization/System.Xml avec /nostdlib+ et /noconfig, toutes présentes et d'identité assembly4.0.0.0. Compilateur4.8 épinglé inchangé ; aucune compilation alternative pour contourner lean-ctx.
- Transport : arguments fichiers également corrigés pour les commandes du host ; vrai passage de littéraux Windows à travers lean-ctx testé par Write-Output inoffensif, sans appeler un compilateur/natif.
- Sortie : répertoire réel existant, parents non liés, écriture exclusive synthétique et refus d'écrasement testés ; fichier de preuve conservé. Exe/binding existant et marker Complete consommé interdisent un rejeu aveugle.
- Ressources : inventaire réel13768fichiers, longueur maximum des chemins installés128caractères ; taille/nombre/fichiers/ancêtres contrôlés avant toute action. Deux DOCX FR/AR synthétiques et police/OFL conservent leurs hashes. Précheck de tous les chemins, références et entrypoints de test avant confirmation. RAM>=2Gio et disque>=10Gio+3fois le runtime+128Mio conservés ; puis nouveau contrôle natif avant allocation. RAM fluctuante :2,328,989,696octets lors d'une lecture, sous2Gio lors de la dernière. Ne pas arrêter automatiquement de processus/serveur ; fermer seulement ses applications inutiles et laisser la commande recontrôler.
- Exécution : une seule action **Complete** dans l'entrée existante, utilisant la preuve scope hash/ACL exacte déjà acceptée, aucune requalification lean. Ordre compile → auto-test ABI/purs → runtime privé/font/OFL → probes LPAC/Job existants → conversion FR → conversion AR → contrôles applicatifs PDF/font intégrée. Arrêt immédiat au premier échec, aucun fallback, aucun retry automatique ; étapes/receipts intermédiaires conservés. Cette commande ne réinstalle pas LibreOffice.
- Diagnostics : codes CSxxxx extraits du vrai stdout compilateur sans son chemin privé ; stage natif, code Win32 et HRESULT numériques conservés (y compris JSON Int64 de PowerShell), texte arbitraire exclu du message public. Sorties originales privées toujours conservées.
- PDF : commande Vitest aux chemins absolus, un worker, vrai rapport JSON privé ; exige exactement2tests PASS,0skips/échecs. `vitest.config.ts` interdit le chargement .env via envDir:false. Aucun appel réseau, génération de clés ou activation métier prévu par cette étape.

### Une seule intervention propriétaire

Depuis PowerShell7 propriétaire **hors contexte agent**, distinct du terminal serveur. Fermer au besoin des applications personnelles inutiles pour libérer de la RAM ; conserver le serveur. Aucune variable de protection n'est effacée. Le précheck se déroule avant confirmation et avant consommation ; si un prérequis manque, aucune étape native n'est engagée.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'Ouvrir PowerShell 7 depuis le menu Démarrer.'
}
$entry = '.\scripts\docx-native\operator.ps1'
if ((Get-FileHash -LiteralPath $entry -Algorithm SHA256).Hash.ToLowerInvariant() -cne '19ae6fc2aaad01d6318c8e6af7d4673e8f0a5b0ec43f63983eb63a9f75f77ae7') {
    throw 'DOCX_OPERATOR_HASH_MISMATCH'
}
& $entry -Action Complete -ScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4'
# Confirmation unique : COMPILE-AND-QUALIFY-DOCX-FR-AR-ONCE
# Succès attendu uniquement après résultats réels :
# DOCX_FR_AR_CONVERSIONS_AND_PDF_ADMISSION_PASSED_REVIEW_REQUIRED
# Aucun retry automatique ; conserver toute capture indiquée en cas d'arrêt.
```

### Vérification obtenue et limites réelles

**32tests PowerShell7.7.0 PASS**, dont arguments réellement évalués par PowerShell, identités .NET, original CS1504 capturé, écriture exclusive, inventaire réel et précheck complet, refus budgets/ACL/reparse, séquencement complet simulé et arrêt à chaque étape. Régression CS1504 rouge sur l'ancien générateur puis verte après correction. **15tests filesystem PASS** ; **48tests applicatifs DOCX/rendu/ressources/adaptateur PASS** ; **12tests Node PASS/1live scope SKIP**. La commande réelle de test PDF a été exécutée :2tests **SKIPPED** faute de conversions natives, rapport success:true mais0PASS/2pending explicitement refusé par l'admission. Aucun faux succès natif déduit des simulations.

Tentative directe de compilation par l'agent bloquée par l'allowlist lean-ctx ; aucun retry/compilateur alternatif/override et aucune suppression de WRAPPED. L'exécution native de Complete n'a donc pas été testée ici. Les chemins/références, la syntaxe, le transport, l'inventaire et la faisabilité de la commande Node ont été vérifiés réellement ; cela ne démontre pas la compatibilité runtime LibreOffice/LPAC. Il reste nécessaire de mesurer le vrai résultat natif.

Même si Complete passe, l'admission applicative intégrale reste fermée tant que les preuves réseau IPv6/LAN/externe, limites RAM/CPU sous charge, interruption/arbre de processus et inspection visuelle FR/AR n'ont pas été obtenues/revues. Les probes existants couvrent notamment IPv4loopback, canary fichiers/entrée immuable et timeout, sans prouver ces obligations supplémentaires. Aucun rapport NATIVE_DOCX_ACCEPTED n'est fabriqué. PDF et DOCX FR/AR restent pleinement dans le MVP ; aucun module, trial, serveur ou clé n'est activé par cette reprise.

## Historique — reprise MSI précédente, ne plus installer ni compiler par blocs séparés

## Reprise actuelle — MSI téléchargé conservé, aucun nouveau Check

Le propriétaire a réellement validé le triplet d'autorisation ponctuelle et le MSI officiel. La capture privée `C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4` contient le reçu du wrapper PID14100 sorti1619 et le log MSI1314 : chemin `/Users/...` indisponible. `Quote-NativePath` convertissait les arguments natifs en `C:/...`. Correction : chemins Windows absolus avec antislashs pour les noms MSI/log ; normalisation shell séparée conservée. Le log ne comporte aucune séquence d'installation. Signature Authenticode Valid/The Document Foundation, taille376311808 et SHA0e6918c2…bf94 recontrôlés ; aucun exécutable installé ni entrée de désinstallation LibreOffice observé. PID12736 est le service Windows Installer msiserver, à ne pas terminer.

Le gestionnaire conserve maintenant le diagnostic original dans la capture privée et expose phase/code/exit assainis, par exemple `DOCX_MSI_PACKAGE_OPEN_FAILED;stage=install-office;exitCode=1619`. Le MSI existant et son installer-binding sont réutilisés ; aucun téléchargement. ScopeEvidence n'est pas une désactivation : seuls les quatre fichiers de cette tentative examinée, leurs SHA exacts, ACL privées et état1619 sont acceptés, seulement pour InstallOffice/Compile. Config globale/binaire/compilateur/source restent vérifiés. Le log MSI exact peut être propriétaire Administrators après UAC, mais sa DACL doit toujours être exclusivement utilisateur courant+SYSTEM. Aucune ACL n'est modifiée dans l'ancienne capture.

Dans PowerShell7 propriétaire distinct du terminal serveur :

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'Ouvrir PowerShell 7 depuis le menu Démarrer, sans modifier les variables de protection.'
}
$entry = '.\scripts\docx-native\operator.ps1'
if ((Get-FileHash -LiteralPath $entry -Algorithm SHA256).Hash.ToLowerInvariant() -cne 'e49e8745f78d2309bafb532dab1f0b8b20ca0872229264ac30328ce631408974') {
    throw 'DOCX_OPERATOR_HASH_MISMATCH'
}
& $entry -Action InstallOffice -ScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4'
# Confirmation exacte : INSTALL-LIBREOFFICE-26.8.3-ONCE
# UAC uniquement pour le MSI signé déjà vérifié.
# Attendu : LIBREOFFICE_INSTALLED_VERSION_VERIFIED_NOT_QUALIFIED.
```

La compilation est indépendante de LibreOffice. Exécuter ce bloc séparément ; si l'installation s'arrête, conserver sa nouvelle capture et ne pas la relancer automatiquement :

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$entry = '.\scripts\docx-native\operator.ps1'
if ((Get-FileHash -LiteralPath $entry -Algorithm SHA256).Hash.ToLowerInvariant() -cne 'e49e8745f78d2309bafb532dab1f0b8b20ca0872229264ac30328ce631408974') {
    throw 'DOCX_OPERATOR_HASH_MISMATCH'
}
& $entry -Action Compile -ScopeEvidence 'C:\Users\lenovo\AppData\Local\ContratPro-Docx-operations\action-185a9b95e9e4499cbbd0d2836017f1f4'
# Confirmation exacte : COMPILE-DOCX-OFFICE-PINNED-ONCE
# Attendu : PINNED_NATIVE_HOST_COMPILED_NOT_QUALIFIED.
```

Chaque action utilise une nouvelle capture privée. Aucun contexte agent WRAPPED ni override ambigu n'est accepté ; ne jamais effacer un marqueur pour continuer. Les tests PowerShell7.7.0 de cette correction exercent réellement la construction/AST de commande, les chemins Unicode/espaces, refus injection/UNC, exception traversant throw/catch et la lecture hash/ACL de l'ancienne capture :11PASS. Tests de fichiers précédents15PASS. Aucun MSI/compilateur/probe natif ni changement réseau/serveur/trial exécuté par ces tests. Compilation et qualification réelles restent distinctes.

Contrôles finaux hors ligne :12tests Node PASS,1test live du triplet SKIPPED dans le contexte agent WRAPPED (le triplet propriétaire est déjà acquis). Syntaxe PowerShell PASS, git diff --check PASS, comparaison de la référence grouped-48c8434a-6d1f-47df-b240-9f95a0c9428e : ACTIVE_ARTIFACTS_UNCHANGED. Les sources natives et le manifeste de provisioning antérieur conservent leurs empreintes. Aucun PASS de compilation/installation/confinement réel n'est déduit de ces tests.

## Historique — étapes précédentes, ne pas les rejouer

### Correction ciblée du Check — fichiers et parents distincts

L'erreur `Private directory ancestor is not a directory` est reproduite dans `scripts/same-project-upgrade-v2/filesystem.ps1:18`. Ce helper est volontairement réservé aux répertoires. L'opérateur appelait `Assert-NoLinks $Path` depuis Digest avec un **fichier** ; le premier est `C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe`. Sa propriété PSIsContainer=false est correcte, ses attributsArchive32 ne sont pas un reparse point. Le parentbin et AppData sont des répertoires valides, AppData est caché ; Get-Item -Force les voit correctement, la racineC:\ est également valide. Aucun défaut de chemin ou d'attribut à contourner.

Correction uniquement dans l'opérateur : valider la feuille existante comme fichier non reparse, passer **son parent** au helper de répertoires inchangé, puis calculer le hash. Les six bindings initiaux portent un libellé explicite lean-cli/lean-config/csharp-compiler/native-source/document-font/font-license. Les diagnostics indiquent binding, composant leaf/parents et raison, sans contenu/hash privé ni erreur brute d'accès. Les protections ACL et tous les contrôles d'autorisation, budgets et commandes restent identiques.

État local inspecté : build contient seulement.keep ; aucune installer-binding/build-binding/review-reference, aucun lo-download-*, aucune installation standard LibreOffice, racines ContratPro-Docx-operations et ContratPro-Docx-native absentes. Le contrôle de flux s'arrête avant Test-ScopedAuthorization, confirmation et création de capture : aucun enfant du lot, téléchargement, installateur, compilateur ou probe natif lancé. Seules les lectures des ancêtres/hash du helper et le chargement de ses fonctions ont précédé l'arrêt. Aucune capture d'action consommée, aucune action réussie à rejouer.

Régression : ancien échec reproduit avant correction ; **15tests PowerShell7.7.0 PASS** après correction : vrai lean.exe lu sans exécution, espaces/Unicode/slashes/racine, répertoire caché, fichier absent/mauvais type, hash divergent, metadata/reparse/parent non répertoire, accès refusé assaini, ACL unsafe refusée, **vraie jonction NTFS synthétique refusée**. Fixtures conservées sous .verification/docx-fileguard-* ; aucun fichier existant ou paramètre système modifié. Le helper historique conserve SHA7b93817a…f4e15.

Reprendre au **Check corrigé** avec le nouveau pin ci-dessus, puis le téléchargement/installation/compilation non encore exécutés du bloc suivant. Ne pas relancer la préparation runtime/provisioning/OTP ni engager trial/qualification automatiquement. Le test d'autorisation en console propriétaire reste à obtenir ; ces tests de fichiers ne le déclarent pas passé.

## 1. Installation officielle et compilation, indépendantes de Supabase

Le MSI Windows x64 officiel26.8.3 fait376311808octets et son SHA256 publié est `0e6918c273eabbdbbd800ee0dacbbf130a14c13c2e4cec861b06dd59e015bf94` : [source TDF](https://download.documentfoundation.org/libreoffice/stable/26.8.3/win/x86_64/LibreOffice_26.8.3_Win_x86-64.msi.mirrorlist). Le téléchargement est HTTPS, borné10minutes/taille exacte, création exclusive/hash contrôlé ; l'installation n'est permise qu'après signature Authenticode valide **The Document Foundation**. UAC autorise uniquement ce MSI, jamais une shell administrateur arbitraire. Association aux fichiers Office non enregistrée, reboot supprimé. Aucun Quickstart/Writer lancé pour vérifier la version : métadonnées de program/soffice.com uniquement.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
if ($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7) {
    throw 'Ouvrir PowerShell 7 depuis le menu Démarrer.'
}
$lean = 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe'
$entry = '.\scripts\docx-native\operator.ps1'

# Aucun installateur/compilateur lancé par Check.
& $entry -Action Check
# Exiger DOCX_ONESHOT_SCOPE_VERIFIED_NO_EXECUTION et scopeTripletPassed=true.

& $lean -c 'node scripts/docx-native/download-office.mjs'
if ($LASTEXITCODE -ne 0) { throw 'Téléchargement arrêté : préserver les fichiers, aucun retry automatique.' }
& $entry -Action InstallOffice
# Confirmation : INSTALL-LIBREOFFICE-26.8.3-ONCE
# Accepter le contrôle UAC uniquement pour le MSI Microsoft Installer/TDF vérifié.
# Attendu : LIBREOFFICE_INSTALLED_VERSION_VERIFIED_NOT_QUALIFIED + version26.8.3.x.

& $entry -Action Compile
# Confirmation : COMPILE-DOCX-OFFICE-PINNED-ONCE
# Attendu : PINNED_NATIVE_HOST_COMPILED_NOT_QUALIFIED.
```

S'arrêter à la première erreur : ne pas recopier tout le bloc pour réessayer. Chaque action est indépendante et possède une capture privée ; si l'installation réussit et la compilation échoue, **ne pas réinstaller**. Si LibreOffice est déjà installé par le propriétaire, ne lancer ni téléchargement ni InstallOffice : fournir sa racine et conserver l'installation. Après installation, version/hash sont retournés, pas de faux statut de qualification. Exit3010/délai/état ambigu : pas de reboot/réinstallation automatique, examiner le reçu avant continuation.

La compilation ne nécessite pas LibreOffice. Pour avancer si le téléchargement/l'installation est bloqué, exécuter séparément dans la même console fraîche `& '.\scripts\docx-native\operator.ps1' -Action Compile`, une seule fois après son Check. Les configurations Dashboard ci-dessous ne dépendent ni de l'installation ni de la compilation. Un refus de la politique elle-même ne doit en revanche jamais être contourné.

Le blocage lean-ctx est traité par un mécanisme existant de la version liée : [effective_allowlist3.10.1](https://github.com/yvgude/lean-ctx/blob/v3.10.1/rust/src/core/shell_allowlist/config.rs). `$psi.Environment['LEAN_CTX_SHELL_ALLOWLIST']` ajoute uniquement le binaire nécessaire au **seul enfant lean-ctx** exécutant une commande fixe. Pas de config.toml/allow permanent, shell_security off/warn, override de test, modification User/Machine ou changement NODE_OPTIONS. Les pins du binaire lean/config/compilateur/source/police sont contrôlés. Installer : seuls Start-Process+msiexec pour le MSI fixé ; compilation : seulement csc.exe et arguments fixés ; autres actions : seulement le host compilé/hash lié. Pas de paramètre permettant de fournir une commande arbitraire.

La portée est vérifiée avant chaque action : commande volontairement inexistante refusée sans grant, même commande admise par le seul enfant puis introuvable, de nouveau refusée hors grant. Aucun programme privilégié n'est lancé par ce probe. Les enveloppes imbriquées LEAN_CTX_WRAPPED de l'ancienne version sont **refusées**, sans modification de leurs variables ; ce contexte a effectivement empêché le test live depuis l'agent. Le lanceur exige une console propriétaire fraîche et impose enforce uniquement à ses enfants. Le Check réel échoue fermé si le mécanisme n'est pas établi ; dans ce cas, aucune installation/compilation n'est proposée hors garde. Ce n'est pas une modification des permissions du poste. Budget installation10min distinct ; autres enveloppes120s, conversionLO30s, ressources inchangées.

## 2. RAM et qualification réelle, après les opérations précédentes

Fermer manuellement, après sauvegarde, les applications facultatives et onglets inutiles via le Gestionnaire des tâches. Conserver VSCode nécessaire au futur tunnel, le terminal/serveur3002 actuellement PID936, le terminal propriétaire et les sessions utiles. Ne pas arrêter un node.exe au hasard, un service, PostgreSQL ou le serveur ContratPro ; aucune commande Stop-Process/taskkill, cache/registre/pagefile modifié. Viser3Gio libres si possible, minimum strict2Gio. Disque minimum10Gio **plus** copies du runtime et preuves conservées. Les contrôles sont frais avant PrepareOffice/Qualify.

```powershell
Get-CimInstance Win32_OperatingSystem |
    Select-Object FreePhysicalMemory,TotalVisibleMemorySize
Get-PSDrive C | Select-Object Free
# RAM en Kio : FreePhysicalMemory >= 2097152 ; disque en octets >= 10737418240 + marge.

$officeJson = & '.\scripts\docx-native\operator.ps1' -Action PrepareOffice
# Confirmation : PREPARE-PRIVATE-OFFICE-RESOURCES-ONCE
$office = $officeJson | ConvertFrom-Json
if ($office.status -cne 'PRIVATE_LIBREOFFICE_PROFILE_PREPARED_NOT_QUALIFIED') {
    throw 'Préparation non confirmée : arrêt.'
}
& '.\scripts\docx-native\operator.ps1' -Action Qualify -OfficeCase $office.caseDirectory
# Confirmation : QUALIFY-SYNTHETIC-DOCX-FR-AR-ONCE
# Attendu : NATIVE_OFFICE_CONVERSIONS_RECORDED_REVIEW_REQUIRED.

Push-Location -LiteralPath '.\apps\web'
try {
    & '..\..\node_modules\.bin\vitest.cmd' run --config vitest.offline.config.ts src/documents/native-office-acceptance.test.ts
    if ($LASTEXITCODE -ne 0) { throw 'Admission PDF native échouée : conserver les preuves.' }
} finally { Pop-Location }
```

PrepareOffice copie l'installation en lecture seule vers un **nouveau cas privé owner+SYSTEM**, y ajoute la police/OFL déjà validées sans modifier ProgramFiles, puis épingle l'arbre complet/version dans runtime-profile.json. Qualify consomme ce cas une seule fois, conserve V1/Stdin/Office et les captures ; self-test puis probes LPAC/Job, puis deux conversions réelles des DOCX remplis existants FR/AR. Chaque job est réseau refusé, profil utilisateur neuf, limites512Mio/CPU/64PID/30s, PDF10Mio, logs bornés et enfants arrêtés. Aucun fichier client réel, jeton Supabase ou clé serveur n'est transmis. Les cas ne sont pas supprimés.

Le test PDF lit les **vraies sorties** et vérifie hash/reçu stopped, admission PDF existante, une page et police Noto embarquée. Il est explicitement SKIPPED si aucune conversion native n'existe ; aucun succès simulé ne vaut succès natif. Ouvrir ensuite les deux fichiers `conversions.fr.caseDirectory\job\output\contract.pdf` et équivalentAR dans le lecteur PDF local : accents, ligatures/diacritiques arabes, nombres mixtes, RTL, alignements, zones de signatures et pagination. Comparer aux aperçus PDF FR/AR existants ; ne pas téléverser les fichiers.

**Le script ne crée pas de rapport NATIVE_DOCX_ACCEPTED automatiquement.** Les probes existants ne couvrent pas encore la totalité du contrat d'admission (notammentIPv6/LAN/externe, interruption complète et qualification stdin réelle). Ces obligations restent explicites dans nativeChecks ; pas de booléen mis à true pour éviter un blocage. Les conversions/ressources pourront être closes selon leurs résultats réels, et les obligations de sécurité manquantes devront être exécutées avant activation DOCX. L'installation, la compilation et le profil ne sont jamais présentés comme suffisants pour activer le module.

## 3. Dashboards à traiter en parallèle — aucune dépendance LibreOffice

Le propriétaire confirme n'avoir **aucune** origine HTTPS existante. Préparer d'abord une adresse, car callbacks/Email/Sheets doivent être exacts. Aucune modification automatique distante ; aucune nouvelle clé du lot11/aucune rotation/aucun trial.

### HTTPS sans installer un nouveau moteur

Dans VSCode : Vue → Ouvrir une vue → **Ports** → **Forward a Port / Transférer un port** → `3000` → s'authentifier au service Microsoft/GitHub si demandé → garder **Port Visibility: Private** → copier uniquement l'URL HTTPS générée. [Procédure officielle](https://code.visualstudio.com/docs/debugtest/port-forwarding). Le port3000 n'écoute pas au dernier contrôle ; ne pas transférer3002 ni exposer le compte Admin actuel. Le tunnel privé peut renvoyer502 tant que le futur serveur3000 n'est pas lancé, ce n'est pas une acceptation applicative. Garder VSCode ouvert ; l'URL peut dépendre de la session, ne pas promettre sa stabilité après suppression/recréation.

Transmettre seulement l'origine HTTPS publique de configuration, sans paramètres/secrets. Ne passer en **Public** qu'après validation du profil/runtime/origine/cookies/Host/transfert et autorisation explicite d'exposer le serveur de développement aux invités et webhooks. Pas d'acceptation aveugle des X-Forwarded-* : adaptation du preload strict localhost et validation du proxy à achever avant build. Les contrôles d'origine/JWT/CSRF restent fermés en cas de mismatch. Fermer le transfert en fin de campagne remet fin à l'exposition ; aucun adaptateur/firewall n'est modifié. Solution de développement intégrée sans nouvelle installation, pas un hébergement production ni garantie de disponibilité ; ne souscrire aucune offre payante pour ce lot.

### Supabase — Storage serveur existant

Ouvrir [projet de développement](https://supabase.com/dashboard/project/gllsiklbvqpxzucvkehw) → Storage → contract-documents : **conserver privé**, ne pas créer bucket/policy ni charger un fichier maintenant. Settings → API Keys : identifier une **clé secrète serveur existante de ce projet**, sans nouvelle génération/rotation. Sa future variable est CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY. La mettre uniquement dans le stockage privé serveur utilisé à la bascule, jamais NEXT_PUBLIC, navigateur, logs, SQL Editor ou chat.

Cette clé privilégiée contourne RLS ; elle n'est pas limitée au bucket par son nom. L'implémentation actuelle limite l'usage à la médiation serveur après vérification invitation/gateway/tenant/path ; les utilisateurs connectés restent sous JWT. Son utilisation exige l'accord explicite de portée backend et les tests réels hors invitation/interagence avant GO. [Limites officielles](https://supabase.com/docs/guides/storage/security/access-control). Le bucket/la migration sont clos, pas de nouveau diagnostic SQL.

### Resend — Email métier distinct du SMTP Auth déjà clos

1. [Domains](https://resend.com/domains) : sélectionner le domaine possédé existant, vérifier étatVerified et enregistrements SPF/DKIM ; s'il n'existe pas, préparer l'ajout DNS propriétaire indiqué par Resend, sans le faire ici. Un simple compte testingResend autorisé pour l'Admin ne garantit pas les futurs destinataires métier.
2. [API Keys](https://resend.com/api-keys) : réutiliser la clé d'envoi existante si sa portée convient, privée sous CONTRATPRO_RESEND_API_KEY. Aucune rotation/nouvelle création automatique. Expéditeur du domaine vérifié sous CONTRATPRO_EMAIL_FROM ; reply-to propriétaire facultatif sous CONTRATPRO_EMAIL_REPLY_TO.
3. [Webhooks](https://resend.com/webhooks) : une fois l'origine exacte connue/prête, préparer endpoint `ORIGINE_HTTPS/api/delivery/resend` et les quatre événements réellement traités : **email.sent, email.delivered, email.failed, email.bounced**. Les autres événements ne sont pas reconnus par le handler courant. Secret de signature sous CONTRATPRO_RESEND_WEBHOOK_SECRETS, privé ; ne pas cliquer Send test/Replay ni déclencher d'envoi maintenant. [Guide](https://resend.com/webhooks/introduction).
4. Les flags DELIVERY/RESEND restent inchangés. Budget de campagne proposé10envois à destinataires contrôlés ; autorisation des effets externes encore distincte. WhatsApp reste manuel, sans API/clé/fournisseur supplémentaire, proposition2transmissions.

### Google Cloud — Sheets OAuth

1. [Console Cloud](https://console.cloud.google.com/) : sélectionner le projet Google propriétaire destiné à l'intégration, distinct de tout contexte production non autorisé ; aucune VM ni projet Supabase créé. APIs & Services → Library → [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com), [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) : préparer leur activation propriétaire si nécessaire.
2. Google Auth Platform → Branding/Audience : application de test ContratPro, coordonnées propriétaire ; modeTesting et utilisateur test propriétaire contrôlé si audienceExternal. Ne pas publier l'app OAuth en production.
3. Clients → OAuth client **Web application** : réutiliser le client existant, sinon création propriétaire distincte à autoriser ; origine autorisée = ORIGINE_HTTPS exacte. Redirect URIs : `ORIGINE_HTTPS/fr/app/sheets/callback` et `ORIGINE_HTTPS/ar/app/sheets/callback`, sans wildcard. Pas le callback Supabase Google sign-in. Ne jamais déclarer posséder le domaine parent Microsoft du tunnel. Si Google exige une preuve de propriété impossible pour ce domaine temporaire, arrêter ce point et utiliser un hostname possédé/validé ; ne pas contourner la validation.
4. Data Access : drive.file pour le mode création d'un fichier par ContratPro ; spreadsheets seulement pour le mode existant si sa portée large est acceptée. [Portées officielles](https://developers.google.com/workspace/drive/api/guides/api-specific-auth). Variables serveur privées CONTRATPRO_GOOGLE_CLIENT_ID et CONTRATPRO_GOOGLE_CLIENT_SECRET ; clés gateway/encryption/keyIds déjà préparées réutilisées, jamais remplacées.
5. Préparer un fichier/destination synthétique sous le compte test. Ne pas lancer Connect/OAuth/refresh/sync aujourd'hui : ce sont déjà des appels externes. Budget proposé1fichier/50requêtes ; même ligne, idempotence, révocation, erreurs et isolement restent à accepter réellement.

### Workers et autres modules

Conserver toutes les dépendances et ressources existantes. A5 seul ne lance aucun worker ; budget actuel0, pas de tâche/schedule/cleanup/rotation. Après accord futur : tâches sélectionnées, concurrence1 et exécutions/temps bornés. A3 pour rappels et Sheets, dépendances Email/Sheets avant dispatch. Paiements enregistrés de location restent au MVP ; paiement commercial/tarification restent différés. Aucun ancien outil TOTP/AAL2 ni provisioning plateforme à relancer.

## 4. Bascule finale unique

Le [profil existant](stage-e-resource-activation-profile.json) inclut les14groupes et les choix approuvés, les actions ci-dessus et toutes les dépendances restantes. Il n'active rien. Autoriser une seule compilation/redémarrage **après** résultats natifs/rendu, configuration privée Storage/providers et origine/proxy exacte validés. Pas de rebuild par module. Puis signataire fondateur via A1 normal (owner conservé, pas besoin de trial), trial14jours seulement quand campagne prête et explicitement engagée, puis toutes les écritures/tests MVP, E1/E2 restants, interagences/JWT/RLS/quotas/Storage/signatures/Email/WhatsApp/Sheets/archives/workers et auditFRAR/UI/RTL/mobile/accessibilité. Production/recovery/Linux/legal/commercial restent suivis avant production, aucun VPS utilisé.

## Vérification locale de cette intervention

12tests Node PASS,1test live de portée explicitement SKIPPED dans le contexte agentWRAPPED ; le test initial a précisément montré le pass-through de l'ancienne version, sans lancer un binaire cible réel, d'où le refus de ce contexte et le Check propriétaire obligatoire.31régressions adaptateur PASS ;2tests d'admission des vraies sorties LibreOffice SKIPPED faute de conversions réelles, jamais remplacés par un mock. Redirections HTTPS/taille/hash/création exclusive/absence de retry et maintien des pins couverts. Syntaxe PowerShell et TypeScript sans émission PASS ; ESLint439fichiers/0erreur/0warning PASS. Pas de téléchargement MSI, installation, compilation, conversion, tunnel ou Dashboard exécuté par l'agent. Config globale intacte et serveur3002/PID936 préservé. Ne pas interpréter cette préparation exécutable comme l'acceptation native finale.
