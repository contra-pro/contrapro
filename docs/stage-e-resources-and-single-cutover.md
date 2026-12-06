# Stage E — ressources, convertisseur et bascule unique

**État actuel.** La qualification synthétique Linux DOCX FR/AR est close. Le choix propriétaire et le digest sont liés dans le profil de développement. Les actions natives Windows ci-dessous sont des éléments historiques. Pour réserver l'adresse HTTPS privée, préparer Storage/Resend/Sheets et réaliser la bascule unique, suivre [le parcours propriétaire actuel](stage-e-owner-operational-actions.md#parcours-actuel--linux-docx-approuvé-et-activation-groupée).

## Actions propriétaire désormais exécutables

Le propriétaire valide LibreOffice officiel et Noto/OFL. [Commandes uniques et étapes Dashboard actuelles](stage-e-owner-operational-actions.md). Une voie d'autorisation supportée a été identifiée après le précédent rapport : l'ajout **par processus enfant** LEAN_CTX_SHELL_ALLOWLIST dans le code3.10.1, sans écriture globale. L'ancien constat « aucun mécanisme » ci-dessous est supersédé par cette implémentation, pas par un contournement. L'entrée vérifie les pins et la politique effective par refus→allowance enfant→refus avant action ; elle refuse LEAN_CTX_WRAPPED, sans jamais l'effacer, et conserve enforce. Le test réel de cette portée dans une console propriétaire fraîche reste requis. Aucun compilateur/installateur/conversion n'a été exécuté par l'agent. Les sources natives V1/Stdin et toutes les preuves restent intactes. Le dérivé Office ajoute seulement le staging privé du runtime+police/OFL épinglés.

État au 2026-12-03 UTC. Ce document remplace les anciennes instructions de **préparation runtime**, désormais closes ; il ne remplace aucun paquet de provisioning, migration, capture ou coffre. Le profil groupé courant est [resource-activation-profile](stage-e-resource-activation-profile.json). L'ancien hash `bfb594ffb046b624693c725ebb3388f2a7893c5dd37b8d050113a071b1e37cdd` identifie la proposition précédente ; la nouvelle proposition ajoute les actions exécutables sans activer de flag. Il propose des flags, il ne les charge pas.

## Acquis réels et travail local

Le propriétaire a obtenu **RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION** : keysMatched7, runtimeVariables10, sourceAssets6, fontBound/libreOfficeBoundfalse, trial/signer/flags/restart/providersfalse. Profil conservé à `C:\Users\lenovo\AppData\Local\ContratPro-E-runtime\prepared-5b3eb3c497a1479a852881be0e74814f\runtime-prepared.json`. **Préparation runtime close**, ne pas relancer Prepare, provisioning, génération de clés, catalogue, gateways, OTP ou contrôles SQL clos. Les références privées restent inchangées ; ne pas publier le contenu de runtime.env/coffre.

Noto Sans Arabic est maintenant disponible dans `resources/fonts/noto-sans-arabic-8b0a1d0f5983/`. Source officielle Google Fonts commit `8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5`, upstream Noto v2.012 d'après METADATA.pb. Police originale variable, aucune transformation/installation système :

- TTF `NotoSansArabic[wdth,wght].ttf` : SHA256 `63111b5b2e074dd48cc67692e0a2726d86ee94c1c37fe8598257b7b4e87e869e`, 844676 octets.
- OFL.txt : `07fc70bfeb985cc1a87a8587d0a0c80bab11c86c9dc3fd95b6f0cb332f983e96`.
- Copyright/licence SIL OFL1.1 accompagnent le fichier ; l'embarquement PDF et la distribution avec l'application sont permis sous leurs conditions. Conserver ces notices avec la police, y compris sous Linux ; ne pas la vendre seule. Les documents produits ne deviennent pas OFL. [Licence exacte](https://github.com/google/fonts/blob/8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5/ofl/notosansarabic/OFL.txt).

Les tests utilisent **les six sources existantes** `.verification/e-operational-33990334-a3d4-43b2-9b47-39079f1f64ce`, manifest original `2d7cf3054abb4c59bc7838ac745a7b8d051dd0c8e7d9222990154d96d9e3ae2b`. Deux PDF admis par le validateur, deux DOCX sans macro/lien externe admis et réellement remplis, deux configurations validées, placeholders éliminés et marqueurs RTL préservés. Le renderer applicatif réel embarque la police et produit deux aperçus PDF FR/AR d'une page ; couverture des échantillons FR accentué/AR/chiffres PASS. **Cela ne valide pas la fidélité visuelle/bidi/pagination générale ni la conversion LibreOffice.** Aucun modèle téléversé, contrat/signature créé ou Storage contacté.

Preuves locales conservées : `.verification/document-resources-YlGixT/filled-fr.pdf` et `filled-fr.docx`, `.verification/document-resources-hFSF0A/filled-ar.pdf` et `filled-ar.docx`, chacun avec report.json/hashes et visualAccepted=false. Les tests ultérieurs conservent leurs propres dossiers distincts. Poppler/Mutool absents du PATH ; PyMuPDF absent du Python existant ; aucun moteur installé pour obtenir artificiellement un PASS. Ouvrir les deux aperçus localement pour revue des accents, arabe lié, chiffres mixtes, alignement et absence de débordement ; ce contrôle ne remplace pas les conversions DOCX.

## Raccordement DOCX préparé, activation fermée

L'application sélectionne désormais un adaptateur partagé dans les routes Documents et dans le worker de génération. Le chemin conteneur digest-pinné reste disponible et inchangé ; aucun Docker exécuté. Le nouveau chemin Windows ne s'active que par **deux variables serveur futures** :

```
CONTRATPRO_DOCX_NATIVE_ADMISSION_PATH=<rapport d'admission natif réellement accepté>
CONTRATPRO_DOCX_NATIVE_ADMISSION_SHA256=<SHA256 exact de ce rapport>
CONTRATPRO_DOCUMENT_FONT_PATH=C:\Users\lenovo\contratpro\resources\fonts\noto-sans-arabic-8b0a1d0f5983\NotoSansArabic[wdth,wght].ttf
```

Ces variables ne sont définies dans aucun serveur actif. Configuration native partielle, native+DOCX_IMAGE simultanés, qualification partielle, hash/version/OS divergent, fichiers liés, sortie hors dossier case, reçu/PDF divergent, timeout ou diagnostic enfant : refus sans fallback/retry. Le DOCX validé passe en stdin ; aucune donnée métier ne transite par une ligne de commande ou un fichier temporaire Node non privé. Le host crée lui-même les fichiers privés owner+SYSTEM, le LPAC sans capabilities réseau et le Job Object. L'environnement de son enfant ne contient aucune clé de l'application ; l'environnement du serveur propriétaire n'est pas modifié. Le PDF doit passer le validateur existant avant admission/publication. Les cas natifs sont conservés, sans nettoyage automatique.

La source C# V1 `WindowsDocxHost.cs`, SHA `948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174`, reste intacte. Le dérivé **WindowsDocxHost.Stdin.cs**, SHA `bf91060fe8d3a271c97c7eff1a7e220d907f78b313b651ca6708fb9f3994d4b2`, ajoute uniquement une entrée stdin bornée10Mio et le dispatch `--convert-stdin`. Les garde-fous/chemins/limites existants sont inchangés, test de dérivation exacte fourni. Aucun binaire compilé.

Le rapport d'admission futur, privé et hash-pinné, a la forme `version:1,status:NATIVE_DOCX_ACCEPTED,osRelease:<version OS testée>,arch:x64,host:{path,sha256},runtime:{path,sha256},font:{path,sha256},checks:{…}`. **Ne pas le créer en mettant des booléens à true sans preuves.** Toutes les clés de `nativeChecks` dans native-converter.ts doivent être réellement acceptées : LPAC/token/capabilities, refus réseau IPv4/IPv6/LAN/externe, fichiers/entrée, limites RAM/CPU, enfants après timeout/interruption, LibreOffice FR/AR, police/admissionPDF/visuel. Les preuves et leurs hashes restent associés au rapport revu. Le `--qualify` existant ne couvre qu'une partie et retourne explicitement **LIBREOFFICE_NOT_QUALIFIED** ; il n'est pas une admission applicative complète. Windows accepté ne prouve pas un runner Linux prêt pour production.

## Autorisation native — bloc exact, non autorisé à exécuter actuellement

Découverte bornée : `csc.exe` .NET Framework64 existe ; LibreOffice absent de `C:\Program Files\LibreOffice` et `C:\Program Files (x86)\LibreOffice`. Cela n'exclut pas une installation ailleurs : si elle existe, fournir seulement sa racine, sans nouvelle recherche générale. Mesure locale : 1941412Kio libres soit environ1,85Gio, **sous2Gio**, disque31476224000octets environ29,3Gio. Les mesures sont instantanées ; libérer de la RAM en fermant manuellement des applications facultatives et refaire le contrôle avant les essais. Ne pas arrêter les serveurs ContratPro ni un processus inconnu. Limites natives inchangées : RAM disponible2Gio, disque10Gio plus copies, job512Mio/64processus/CPU borné/30s de conversion/PDF10Mio/diagnostics64Kio/écritures surveillées128Mio, une conversion à la fois. La surveillance disque n'est pas un quota matériel.

**lean-ctx a déjà rejeté csc.exe. Aucun mécanisme d'approbation ponctuelle n'est exposé à l'agent dans cette session.** L'accord fonctionnel du propriétaire ne modifie pas ce contrôle. Il faut une autorisation de commande unique par un mécanisme supporté de l'environnement ; si cette version ne la supporte pas, la compilation reste bloquée. Ne pas utiliser `lean-ctx allow`, modifier la politique, passer à un autre compilateur/Add-Type, lancer directement la commande hors garde ou employer un bypass. Aucun nouvel essai de la commande bloquée effectué ici.

Commande exacte à soumettre à cette autorisation, avec compilation dans un dossier nouveau déjà préparé et source hash-pinnée :

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$lean = 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe'
$source = '.\scripts\docx-native\WindowsDocxHost.Stdin.cs'
if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant() -cne 'bf91060fe8d3a271c97c7eff1a7e220d907f78b313b651ca6708fb9f3994d4b2') { throw 'Source différente : arrêt.' }
if (Test-Path -LiteralPath '.\.verification\docx-native-host-stdin-bf91060f\WindowsDocxHost.exe') { throw 'Binaire déjà présent : préserver, ne pas écraser.' }
& $lean -c "& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /noconfig /target:exe /platform:x64 /out:.verification/docx-native-host-stdin-bf91060f/WindowsDocxHost.exe /reference:System.dll /reference:System.Core.dll /reference:System.Runtime.Serialization.dll scripts/docx-native/WindowsDocxHost.Stdin.cs"
if ($LASTEXITCODE -ne 0) { throw 'Compilation refusée/échouée : aucun contournement ni retry.' }
& $lean -c '.\.verification\docx-native-host-stdin-bf91060f\WindowsDocxHost.exe --self-test'
if ($LASTEXITCODE -ne 0) { throw 'Self-test arrêté.' }
# --qualify exige aussi l'autorisation ponctuelle des probes LPAC/Job/listener loopback.
& $lean -c '.\.verification\docx-native-host-stdin-bf91060f\WindowsDocxHost.exe --qualify'
if ($LASTEXITCODE -ne 0) { throw 'Qualification arrêtée : préserver les cas, aucun retry.' }
```

Pas de prise de contrôle réseau Windows, de firewall, VM, Docker ou privilège administrateur ajouté. Qualification plus large et véritables conversions restent à exécuter sous autorisation distincte une fois LibreOffice disponible. Ne pas donner un faux profil à `--convert`.

LibreOffice : proposition de téléchargement/installation **séparément autorisée**, Windows x64 depuis [la source officielle](https://www.libreoffice.org/download/), puis empreinte de l'installateur et signature éditeur à vérifier avant installation. La page consultée propose26.8.3 ; aucune version n'est installée ou présumée fiable par son seul nom. Alternative : installation existante fournie par le propriétaire, même contrôles. [Licences LibreOffice](https://www.libreoffice.org/licenses/) : conserver LICENSE/NOTICE de la version et ses dépendances. Le profil runtime du host exige racine/version ProductVersion de program/soffice.com et empreinte de **chaque** fichier, pas seulement soffice.com. Les fichiers de police/OFL doivent être disponibles dans le runtime privé testé et inclus dans ses hashes ; aucune écriture dans une installation partagée. Profil utilisateur distinct par job, pas de session LibreOffice bureautique réutilisée. L'application ne lancera jamais directement un soffice non confiné.

Contrôles lecture seule pouvant être regroupés par le propriétaire sans compilation :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$lean = 'C:\Users\lenovo\AppData\Roaming\npm\node_modules\lean-ctx-bin\bin\lean-ctx.exe'
& $lean -c 'Get-CimInstance Win32_OperatingSystem | Select-Object FreePhysicalMemory,TotalVisibleMemorySize | ConvertTo-Json -Compress'
if ($LASTEXITCODE -ne 0) { throw 'Contrôle RAM arrêté.' }
& $lean -c 'Get-PSDrive C | Select-Object Free,Used | ConvertTo-Json -Compress'
if ($LASTEXITCODE -ne 0) { throw 'Contrôle disque arrêté.' }
# FreePhysicalMemory est en Kio : minimum2097152 ; Free disque en octets : minimum10737418240 + marge copies.
Get-FileHash -LiteralPath '.\resources\fonts\noto-sans-arabic-8b0a1d0f5983\NotoSansArabic[wdth,wght].ttf' -Algorithm SHA256
```

## Configurations propriétaire à regrouper, sans nouvel OTP/provisioning

| Décision/configuration | Valeurs attendues et protections | État/gate |
|---|---|---|
| Storage invité | Approuver l'utilisation serveur privée d'une clé backend existante du projet exact sous **CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY**. Le code actuel accepte sb_secret ou ancienne service_role ; cette autorité contourne RLS, elle n'est pas limitée au bucket par sa seule variable. Seuls gateway/invitation/tenant/path validés doivent la rendre atteignable ; aucun client/navigateur/log ne reçoit la clé, aucune suppression exposée. Utilisateurs connectés restent sous leur JWT. [Référence officielle](https://supabase.com/docs/guides/getting-started/api-keys). | Décision de portée et dépôt privé requis ; pas de génération/rotation/copie de clé par l'agent. Bucket privé acquis, pas à recréer. Tests refus hors invitation/interagence et URL privée requis. |
| HTTPSdev | Fournir une origine HTTPS contrôlée avec certificat approuvé et accès aux callbacks/liens invités, sans toucher au VPS. L'origine actuelle localhost3000 reste intacte. Préparer l'adaptation explicite du preload lié à localhost avant bascule ; ne pas supprimer ses contrôles. Garder tous les parcours d'une session sur un même hôte/origine. | Une origine arbitraire/non approuvée n'est pas configurée. Pas d'installation de tunnel/proxy/DNS/firewall ici. Pour une bascule incluant Email métier/Sheets, cette décision précède le build unique. |
| Email métier | CONTRATPRO_RESEND_API_KEY, CONTRATPRO_EMAIL_FROM du domaine possédé/vérifié, éventuellement CONTRATPRO_EMAIL_REPLY_TO, CONTRATPRO_RESEND_WEBHOOK_SECRETS. Webhook exact `https://<origine>/api/delivery/resend`. Vérifier signature/replay/idempotence. SMTP Auth et Email OTP déjà clos : ne pas les reconfigurer. [Domaine Resend](https://resend.com/docs/dashboard/domains/introduction). | Auth reçu ne prouve pas livraison métier à d'autres destinataires ; vérifier le domaine et les destinataires contrôlés. Budget proposé10 requêtes d'envoi, **non autorisé**. |
| Google Sheets OAuth | CONTRATPRO_GOOGLE_CLIENT_ID/SECRET privés serveur ; callbacks exacts `https://<origine>/fr/app/sheets/callback` et `/ar/app/sheets/callback`. Client Web, APIs Sheets/Drive, utilisateur test propriétaire, fichier synthétique. Mode created utilise drive.file ; mode existing utilise spreadsheets, portée plus large à approuver. PKCE/state/cookie Secure conservés. Clés Sheets déjà produites réutilisées, keyId/historiques préservés. | OAuth/refresh sont des appels externes même sans écriture. Budget proposé1fichier/50requêtes, non autorisé ; aucune activation Google sign-in. |
| WhatsApp | Pas de clé/API WhatsApp : DELIVERY, invitation et destinataire contrôlé ; transmission manuelle seulement. | Proposition2 transmissions, non autorisée ; aucun wa.me ouvert automatiquement. |
| Workers/rappels | A5 + clés existantes, allowlist de tâches, concurrence1, temps/exécutions bornés, arrêt/drain, schedules connus. A3 pour rappels ; dépendances Delivery/Sheets avant dispatch. | Budget actuel0. Charger un flag ne lance pas de worker ; aucune boucle/schedule/cleanup/rotation ici. |

Tous les secrets restent dans une configuration serveur privée owner+SYSTEM, **jamais dans ce document/JSON/NEXT_PUBLIC/commande shell/presse-papiers SQL**. Préserver les11clés initiales et le runtime10variables ; ne pas éditer le coffre, générer de remplacement ou remplir les historiques avec des valeurs arbitraires. À la bascule seulement, l'opérateur chargera les références existantes et les paramètres approuvés ; aucune commande active.env n'est fournie comme si l'autorisation existait déjà.

## Profil et ordre de bascule

Le profil JSON couvre les14groupes existants, aucun module supprimé : Clients/conducteurs, Véhicules, locations et ledger complet (départ/retour/prolongation/caution/paiements enregistrés), modèles/clauses/custom PDF/DOCX, contrats/preview/génération, signatures agence puis client typed/drawn/preuves/finalPDF, Email, WhatsAppmanuel, Sheets même ligne, billing/quotas, équipe/signataires, branding/settings, archives, rappels/recovery/workers. Décisions par dépendance ; un flag est une proposition, pas une validation fonctionnelle. STORAGE_CLEANUP/paiements commerciaux/GoogleAuth optionnel restent off.

1. Terminer en parallèle ressources/confinement et les configurations privées du tableau ; accepter le profil des modules réellement prêts, pas seulement les lectures. Les vérifications TypeScript/lint de préparation ont passé ; la compilation finale reste obligatoire.
2. Autoriser une fois arrêt contrôlé du serveur propriétaire + build + préparation public/static + démarrage standalone,127.0.0.1:3000 et origine locale conservée sauf décision HTTPS explicite. Pas de build/restart aujourd'hui. Conserver diagnosticsE1désactivés, preload stderr et environnement validé. Aucun secret dans les arguments/logs.
3. Fondateur connecté dans la bonne agence : `/fr/app/team` → son membre → « Nom déclaré du signataire » = `Signataire synthétique E2 01` → **Autoriser la signature**, une fois. C'est signer-grant normal, pas remplacement de rôle ; owner conservé. A1 n'impose pas de trial pour cette action. Autorisation de cette mutation explicite nécessaire.
4. Seulement quand ressources/campagne prêtes et consentement de consommation : `/fr/app/billing` → plan technique existant contratpro_dev_acceptance_v1/v1/0MAD/14jours → **Démarrer l'essai configuré**, une fois. Aucun renouvellement/demande/paiement commercial. Ce lot ne démarre pas le trial.
5. Campagne complète E1/E2 et P0–P12/E1–E11 : écritures réelles synthétiques, quotas/JWT/RLS, scénarios interagences positifs/négatifs (second tenant à autoriser), Storage privé, FR/AR/RTL/mobile/accessibilité/fidélité redesign, lifecycle/concurrence/signatures/providers/workers sous budgets distincts. Aucun PASS réel déduit des simulations. Recovery/backup managé, Linux, sécurité/monitoring et décisions commerciales/juridiques restent requis avant production.

**GO préparation locale ; NO-GO activation complète et trial pour l'instant.** Les seuls besoins propriétaire immédiats sont l'autorisation native supportée + LibreOffice disponible et les choix groupés Storage/HTTPS/fournisseurs. Pas de nouvelle migration, création Admin, bootstrap, clé, OTP ou audit distant.

## Vérifications effectives et fichiers

- 126tests web Documents/Signatures/Maintenance,24fichiers PASS ; sous-processus natif simulé, génération PDF/fillDOCX réellement exécutés hors ligne. Puis10tests ressources/fondateur PASS après les derniers ajustements de typage et l'assertion fsType=0 de la police. Soit133tests web distincts, pas136 : les3tests ressources sont communs aux deux commandes.
- 17tests Node PASS : références runtime existantes, dérivation exacte stdin, sources/pins, profil complet non activé. Pas de nouvelle préparation runtime réelle.
- TypeScript PASS sans émission/incrémental/build ; ESLint PASS,438fichiers/0erreur/0warning. Le contrôle TS a également révélé dans un test SQL fondateur préexistant un type string|undefined pour split()[0]. Annotation non-null ajoutée : split retourne toujours au moins une chaîne ; aucune assertion SQL, migration ou binding n'est modifié. Les7tests de ce fichier passent. Les fichiers de manifeste ne référençaient pas ce test.
- `git diff --check` PASS ; empreintes BUILD_ID/required-server-files/standalone server/next-env/preload **ACTIVE_ARTIFACTS_UNCHANGED**. Listener observé127.0.0.1:3002/PID936 ; aucun listener3000 observé à ce contrôle, aucun serveur démarré/arrêté par l'agent. Ancien pin109/source C#V1/manifest des6ressources intacts.
- Rendu raster/visuel : BLOCKED outil absent, pas de fausse acceptation. Installation/compilation/native/LO/appel fournisseur/SQL : NOT EXECUTED.

Fichiers produit : documents/native-converter.ts, converter-runtime.ts, handler.ts ; maintenance/runtime.ts. Tests : documents/native-converter.test.ts, resources.test.ts et annotation de type auth/stage-e-founder-sql.test.ts. Source native dérivée/derivation/test sous scripts/docx-native ; préparation police/test de profil/aide de rendu sous scripts/stage-e-grouped ; police+OFL+metadata+manifest sous resources/fonts. Documentation/profil courant, tracker, completion, tâches et anciennes procédures annotées, sans supprimer l'historique. Les autres changements préexistants du working tree ne sont pas attribués à ce lot.
