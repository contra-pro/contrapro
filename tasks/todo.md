# Activation groupée — préparation locale et exécution future

## Actuel — staging mesuré, qualification du moteur et preuve réseau ouvertes

- [x] Sonde Win10 exécutée, code réseau officiel 14 sur cinq IP, zéro envoi WinHTTP et Job arrêté. Qualification réseau encore ouverte.
- [x] Staging corrigé et mesuré à 49 547 ms pour 13 770 fichiers sous la limite de 75 s.
- [x] Arrêt du lanceur Office observé `0xFFFFFFFF`. Moteur direct compilé et exécuté sous le LPAC vérifié, staging 66 056 ms, fin `0xC0000022`, Job arrêté et aucun PDF.
- [ ] Achever la preuve réseau et les contrôles Job, conversions FR/AR, admission PDF et rendu visuel avant activation.
- [x] Garde de transport RPC Email/Sheets et deux régressions SDK synthétiques. Poursuivre les bindings HTTPS, Storage, Email métier et Google Sheets tels que documentés. Les exigences MVP et d'acceptation restent suivies.

## Actuel — révision Win10 exécutée, ressources acquises et preuve réseau encore ouverte

- [x] Nouvelle révision autorisée source4e094d62/exe27d75524 : compilation et self-test réels PASS, anciens binaires/sources/captures préservés.
- [x] LPAC avant Resume réellement vérifié par identité/LowIL/zéro capacité/AccessCheck positif et négatifs ; aucun élargissement de droits.
- [x] Ressources réellement préparées13770fichiers/132295ms, profil82b284c2…32cf44 publié sous ACL privées, seuils conservés ; ne pas recopier/recompiler/réinstaller.
- [x] Fixture C native compilée ; fichiers hors périmètre et écriture input réellement refusés ; processus/Job arrêtés. Aucun trafic WinHTTP émis.
- [ ] Preuve réseau requise non acquise :10107/12004 ne valent pas ACCESS_DENIED. Suite arrêtée, ni conversion ni admission. [Résultats et décision exacte](../docs/stage-e-owner-operational-actions.md). Ne pas contourner par capacité supplémentaire ou retry inchangé.
- [ ] Contrôle AppContainer ordinaire, timeout/descendants, ressources/interruption, conversions/admission/visuel DOCX FRAR ; tous restent obligatoires.
- [x] Correction Storage redirect/annulation avec tests SDK synthétiques ;109tests web PASS, TypeScript/ESLint ciblé PASS. Aucun fournisseur réel.
- [ ] Owner bindings HTTPS/Storage serveur/Resend métier/Google OAuth et budgets externes ; tous14groupes, E1/E2 restants, interagences, audit UI/RTL/mobile et production conservés. Aucun trial/flag/clé/serveur/build/provision modifié. Les sections suivantes sont historiques, pas une liste d'actions à rejouer.

## Actuel — checkpoints natifs conservés, incompatibilité qualifiée réellement

- [x] Compilation et self-test réellement PASS dans action-7eba58407d744d5b94990462206c7856 ; binaire eb8f3ac7…cb109/source436df862…b790c inchangés, LibreOffice déjà clos.
- [x] Seuils RAM/disque réellement passés, formules PS/C# cohérentes. Échec de copie au budget global120s sous un libellé périmé ;8168fichiers/593580261octets conservés, aucun profil publié.
- [x] Probes natifs encore dus exécutés sans nouvelle permission/override lean : échec réel token-verification/87 avant ResumeThread ; aucun processus restant. Diagnostic API readonly classe29 OK/classe46=87 Windows19045.
- [x]37tests checkpoint/interop PS PASS ;54tests intégrations indépendantes PASS avec transports synthétiques, sans envoi/Storage/SQL/worker réel. Tous profils/clé/bucket/runtime acquis conservés.
- [ ] Décision unique nécessaire : nouvelle révision native distincte (préparation fiable optimisée et contrat LPAC supporté/qualifié), sans recompiler/écraser le binaire actuel. [Portée et preuves](../docs/stage-e-owner-operational-actions.md). Aucun retry Complete aveugle.
- [ ] Conversions/admission/visuel DOCX FRAR et confinement complet après correction revue. HTTPS contrôlé, autorité Storage privée, Email métier, OAuth Sheets et budgets en parallèle. Tous MVP/E1/E2/interagences/UI/production conservés ; aucun trial/flag/serveur modifié.

## Actuel — installation close, chaîne DOCX consolidée après CS1504

- [x] LibreOffice26.8.3.1 : reçu réel d'installation, hash installé identique, signature TDF Valid ; ne plus télécharger/installer/qualifier lean-ctx.
- [x] Erreur originale compilateur CS1504 extraite de action-b1f86d18becf40f9b0f436554816dc10, aucun exe/binding ; chemins Windows absolus corrigés pour compiler et host, références .NET explicites, diagnostics CS/Win32/HRESULT conservés.
- [x] Entrée existante Complete : précheck intégral avant confirmation, compilation/ABI/runtime privé/probes/FRAR/admission PDF enchaînés sans retry ni nouveau paquet. Sources/captures/bindings historiques conservés ; configuration tests .env interdite.
- [x]32PS/15filesystem/48app/12Node PASS,1scope SKIP ; passage réel lean de littéraux Windows vérifié, inventaire13768fichiers/chemins max128, écriture exclusive réelle prouvée. Orchestration simulée clairement distinguée.
- [ ] [Une seule commande propriétaire](../docs/stage-e-owner-operational-actions.md), RAM>=2Gio/disque+budget runtime contrôlés. Compilation directe agent bloquée, aucun bypass. Admission PDF réelle2SKIP en attente de conversions.
- [ ] Résultat natif réel, preuves complètes réseau/ressources/interruption et visuel FRAR puis admission. Aucun module/trial/clé/serveur activé. Tous MVP/E1/E2/interagences/UI/production conservés.

## Actuel — qualification ponctuelle close, reprise MSI ciblée sans téléchargement

- [x] Preuves réelles scopeTripletPassed=true et MSI exact reçu/vérifié ; ne pas répéter Check/download.
- [x] Capture action-185a9b95e9e4499cbbd0d2836017f1f4 : wrapper sorti1619 ; log1314 /Users/... avant séquence d'installation. Signature TDF valide, absence installation observée ; processus résiduel identifié comme service msiserver, aucune terminaison.
- [x] Chemins natifs Windows corrigés ; diagnostics stage/code/exit précis ; réutilisation étroite de quatre empreintes+ACL de la capture, sans changer les protections globales.11tests PS récupération/15tests fichiers PASS, aucune action native lancée.
- [ ] Propriétaire : InstallOffice corrigé avec ScopeEvidence puis compilation indépendante. [Blocs complets](../docs/stage-e-owner-operational-actions.md). Installation/confinement/conversions/acceptation visuelle restent à prouver ; aucun trial ou changement serveur.

## Actuel — défaut du guard fichier DOCX corrigé

- [x] Reproduire l'arrêt réel : Digest(lean-ctx.exe) appelait le helper réservé aux répertoires, échec de feuille PSIsContainer=false avant toute action.
- [x] Correction limitée à l'opérateur : fichier non reparse + garde historique sur parents, diagnostics binding/component/reason assainis. Helper ACL/ancêtres et toutes sources/pins historiques intacts.
- [x]15tests PowerShell7.7.0 PASS, vrais chemins/Unicode/caché/racine et jonction NTFS synthétique, refus des métadonnées/ACL non sûres préservé. Aucune action native exécutée.
- [ ] Propriétaire : reprendre Check avec le nouveau pin023bf353… puis seules opérations install/compile restantes. Aucune capture consommée/succès local à rejouer. Tous autres acquis et obligations MVP conservés.

## Actuel — actions propriétaire exécutables, sans toucher au serveur

- [x] Choix propriétaire LibreOffice officiel+Noto/OFL enregistré ; absence d'origine HTTPS confirmée.
- [x] [Entrée fixe et commandes complètes](../docs/stage-e-owner-operational-actions.md) : téléchargement MSI épinglé, installation signée sans reboot, compilation ponctuelle, staging privé avec police et licence, qualification/conversions FRAR et admission PDF réelles préparés. Aucun nouveau provisioning.
- [x] Autorisation enfant lean additive supportée préparée, enforce conservé, global/source pins, refus strict du contexteWRAPPED ; aucun marqueur/variable globale effacé.12Node PASS/1live scope SKIP,31web PASS/2native réels SKIP, syntaxe PS PASS.
- [ ] Propriétaire console fraîche : scopeTripletPassed réel, installation et compilation indépendantes, RAM>=2Gio/disque>=10Gio+marge ; ensuite conversion et obligations natives/visuelles complètes. Aucun faux PASS ni retry automatique.
- [ ] Dashboard : VSCode tunnel privé/origine exacte, Storage serveur privé, Resend métier et Google OAuth ; ne pas exposer en public ou déclencher les fournisseurs sans accord/configuration.
- [ ] Profil intégral prêt puis autorisation unique build/restart ; signer-grant fondateur et trial14jours seulement au bon moment. Conserver tout MVP/E1/E2/interagences/JWT/RLS/Storage/UI/production.

## Actuel — runtime clos, ressources et bascule préparées

- [x] Résultat réel propriétaire RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION :7matches/10vars/6sources, aucun trial/signer/flag/restart/provider. Profil prepared-5b3eb3c497a1479a852881be0e74814f préservé ; aucune répétition Prepare/provision/OTP.
- [x] Police Noto Sans Arabic/OFL officielle épinglée, glyphes/embarquement et génération PDF FR/AR réels hors ligne, DOCX rempli/validé sans conversion ;6sources originales préservées.
- [x] Raccordement DOCX natif request+worker, stdin borné et admission fail-closed ; V1 préservée.126tests Documents/Signatures/Maintenance PASS, sous-processus natif simulé.
- [x] [Runbook propriétaire consolidé](../docs/stage-e-resources-and-single-cutover.md) et [profil complet](../docs/stage-e-resource-activation-profile.json), aucune activation.
- [ ] Autorisation ponctuelle supportée compiler/host ; LO disponible et runtime/font hash-pinnés ; RAM>=2Gio/disque>=10Gio+marge ; confinement complet/visuel FRAR réellement acceptés. Aucun bypass lean-ctx.
- [x] TypeScript sans émission et ESLint PASS ;133tests web distincts/17Node ciblés PASS, artefacts actifs inchangés et whitespace PASS. Aucun PASS natif/visuel inféré.
- [ ] Choix privés Storage serveur/HTTPS/Email métier/Sheets/budgets, sans nouvelle clé ni provider automatique ; build final reste un gate autorisé séparément.
- [ ] Autorisation unique build/restart final, signataire A1 fondateur puis trial seulement campagne prête ; tous parcours MVP, E1/E2/interagences/JWT/RLS/Storage/UI/production conservés.

## Actuel — catalogue et gateways définitivement clos

- [x] Propriétaire : CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL, catalogue/gateways/Email OTP ACK, keysMatched7/history31/preservationtrue. Catalogue technique+11clés+7gateways clos ; aucune rotation/reprise/recréation.
- [x] Aucun trial, signataire, flag ou redémarrage dans ce résultat ; préserver coffre/runtime/captures/manifests. Bootstrap/permissions/Bridge restent clos.
- [x] Réutiliser6sources PDF/DOCX FR/AR existantes ; préparer helper groupé de références privées runtime+empreintes+ressources facultatives sans charger les clés.12tests ciblés/syntaxe/Check/lint/whitespace PASS.
- [x] Propriétaire : préparation du profil depuis SUCCESS terminée, résultat réel enregistré ci-dessus. Police/LibreOffice non liés à cet ancien profil ; ne pas rejouer le bloc.
- [ ] Autorisation ponctuelle supportée csc/host et ressources LO/polices/licences ; qualification native puis raccordement applicatif DOCX. Aucun bypass/Docker/VM/VPS, pas de faux profil prêt.
- [ ] Fixer Storage invité/HTTPS et configs/budgets fournisseurs en parallèle ; préserver Email/WhatsApp/Sheets/rappels/workers au périmètre intégral.
- [ ] Après profil réellement prêt et accord : unique build/restart/activation contrôlés, A1 signer-grant fondateur normal avant trial possible, puis trial14jours seulement quand campagne prête et autorisée. Aucun ancien Hybrid AAL2.
- [ ] Tous tests MVP E1/E2/P0–P12/E1–E11/JWT/RLS/interagences/métier/UI/FRAR/RTL/accessibilité et exigences de production conservés.

## Actuel — arrêt de saisie locale, Bridge0030 toujours clos

- [x] Reproduire le guard combiné private-input après password/avant coffre : emailformat ou passwordlong provoquent le même ancien arrêt générique, zéro SQL/Auth/OTP/clé. Champ réel ancien non journalisé, aucun secret à demander.
- [x] Corriger localement : validation immédiate par champ, diagnostics allowlist sans valeurs/longueurs, trois corrections sémantiques locales maximum, transport fail-stop, mêmes limites/normalisations/flux Bridge ; préserver pins/captures.
- [x]61tests ciblés +Node Check/pin109/syntaxe PS/lint/whitespace PASS. Aucun nouvel audit SQL, migration, postcheck ou OTP par l'agent.
- [ ] Propriétaire : nouveau Check→Prepare→Provision via entrée input corrigée, même catalogue+11clés/7gateways et unique OTP après préconditions. Ne pas réutiliser l'ancienne capture ; stop sans retry si échec final.
- [ ] Conserver toutes les obligations MVP/E1/E2/JWT/RLS/interagences/UI/DOCX/providers/workers/production ; Bridge0030 clos, aucun trial/activation/build/restart maintenant.

## Actuel — Auth Bridge0030 clos, provisionnement autorisé

- [x] Propriétaire : `0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED`, passed=true/22checks true/history31/trialfalse. Correction définitivement close dans sa portée ; aucun rejeu de migration ou postcheck.
- [x] Autorisation propriétaire de reprise catalogue+11clés/7gateways, une seule vérification Email OTP privée, point d'entrée Bridge et pin101 existants.
- [ ] Exécution propriétaire Check→nouvelle capture Prepare→Provision et reçu réel final ; ne pas marquer catalogue/keys provisionnés avant ce résultat. Aucun trial/abonnement/flag/chargement runtime/build/restart.
- [ ] Conserver toutes les validations MVP/E1/E2, JWT/RLS/interagences, DOCX/polices/Storage/providers/workers, audit UI et exigences de production déjà suivies.

## Actuel — correction Managed par bridge, ancien GRANT0030 à ne pas rejouer

- [x] Consigner arrêt propriétaire au garde d'autorité0030, avant GRANT/historique ; ne pas contourner le refus Managed.
- [ ] Propriétaire : postcheck0030 existant READ ONLY pour confirmer history30/USAGEfalse et les autres préservations. Résultat demandé, pas encore reçu ; aucune mutation avant confirmation.
- [x] Préparer dérivé0030 v2 : bridge provisioning_subject existant, Email OTP/mapping préservés, EXECUTE interne seul et substitution uid ; aucun grant auth schema ni nouvel ADMIN, restauration de l'autorité applicative déjà utilisée par0029.
- [x] Examiner autres appels Auth du billing : helpers Email OTP sous postgres, parcours rental/canonical/receipt_auth_uid, audit RLS interne inchangé ; postcheck/gardes préparés.
- [x] Adapter hors ligne la reprise au bridge/exact31versions en préservant pins90/80/captures ;71tests/parser SQL+PLpgSQL/syntaxe PS/Check/lint/whitespace PASS.
- [ ] Après résultat du premier postcheck, application propriétaire du candidat bridge puis nouveau postcheck indépendant PASS ; aucun nouvel OTP/trial dans ce lot.
- [ ] Reprendre ultérieurement le même lot catalogue+gateways après accord d'envoi OTP, sans rejouer founder/Admin/Password ni migrations précédentes ; tout le périmètre MVP et ses validations restent conservés.

## Actuel — correction0030 prête, exécution propriétaire restante

- [x] Reçu propriétaire READ ONLY : catalogue/receipt/audit0, gateways0, historique30/Auth4/Admin actif-éligible1, aucun trial. Cause42501 : USAGE auth absent pour billing_writer malgré EXECUTE uid/jwt. Contexte RLS audit interne correct.
- [x] Préparer0030 forward : seul GRANT USAGE ciblé et historique atomique, autorité/préservation vérifiées, aucune fonction/policy/RLS/membership modifiée ; postcheck indépendant borné.
- [x] Préparer dérivé mécanique du runner pour31versions, garde USAGE avant OTP, ancien paquet80bindings/capture préservés ;67tests offline/parse/syntax/Check/lint/whitespace PASS.
- [ ] Propriétaire : application0030 une fois puis postcheck indépendant passed=true/tous checks=true/history31. Aucun OTP avant ce résultat réel ; aucune relecture de l'ancien diagnostic requise.
- [ ] Reprise nouvelle capture du seul catalogue+11clés/7gateways, avec unique Email OTP privé après garde0030 ; aucun trial/attribution/flag/runtime actif/restart. Consigner le reçu réel sans inférer un succès de la préparation.
- [ ] Conserver intégralement toutes les obligations MVP/E1/E2/interagences/UI/DOCX/providers/workers et production déjà suivies ci-dessous.

## Incident courant — catalogue42501

- [x] Consigner Check/Prepare PASS et Email OTP envoi/vérification réels ACKNOWLEDGED ; échec catalogue UNKNOWN, gateways NOT_ATTEMPTED. Fenêtre précédente terminée, pas de retry.
- [x] Tracer le wrapper0024 et politique0029 ; préparer un diagnostic SQL unique READ ONLY borné/ROLLBACK et5tests hors ligne, préserver les80bindings et sources byte-for-byte.
- [ ] Propriétaire : retour du JSON catalogue/receipt/audit/7gateways et métadonnées ACL/RLS/ownership. Identifier le droit ou garde exact avant correction ; aucune cause inventée à partir de42501 seul.
- [ ] Revue privée des fermetures/bindings de la capture existante : lecture assainie refusée par lean-ctx, aucune dérogation ni reroute. Aucun coffre/runtime visible à l'inventaire ; préserver tout artefact existant.
- [ ] Après réconciliation et correctif justifié, préparer uniquement les opérations manquantes sans recréer un plan exact ni régénérer des clés présentes. Aucun nouvel OTP/trial/rejeu maintenant. Tout le scope MVP et les obligations historiques ci-dessous restent conservés.

## Actuel — accès Platform Admin réel PASS, suite groupée sous Email OTP

- [x] Propriétaire : mot de passe + Email OTP réel8chiffres, mapping actif1/trialfalse et accès visuel `/fr/platform` validés. Aucun droit agence inféré de ce succès.
- [x] Préserver V2/Hybrid/Password et toutes les captures ; ne plus lancer les procédures TOTP/AAL2 ou bootstrap plateforme historiques ci-dessous.
- [x] Préparer trois dérivés SQL actuels founder : contrôle consolidé READ ONLY, mutation additive cinq habilitations, postcheck indépendant ; historique30 horodaté/Email OTP réel/owner/isolation/absence de trial conservés ;9 tests offline PASS.
- [x] Propriétaire : contrôle consolidé actuel exécuté ; tous checks vrais sauf preuve Admin non fraîche, ready=false conservé. Préparer mutation/postcheck avant renouvellement, sans répéter le contrôle complet.
- [x] Propriétaire : bootstrap additif exécuté, postcheck indépendant passed=true/tous checks=true ; cinq permissions exactes/owner conservé/fondateur seul/historique0000–0029/aucun abonnement ou trial. Clôturé, aucun rejeu. JWT/RLS encore à accepter réellement.
- [x] Préparer garde gateways SDK/JWT/Email OTP de la même session et baseline30 horodatée ;28 tests ciblés +28 régressions PASS, V2/36/Password50/Hybrid69 intacts.
- [x] Brancher ces gardes dans l'unique exception privée catalogue+gateways avec TLS/runtime/ACL/anti-retry/coffre/postchecks/fermeture ;80bindings/87tests/Check Node/lint/syntax PASS. Opérateur ancien verifyTotp toujours interdit. Aucune clé réelle générée/provisionnée.
- [x] Autorisation propriétaire explicite du lot catalogue sans attribution+11clés/7gateways+unique vérification Email OTP privée, manifeste final80bindings4e1ed20a…7f59479 ; aucun autre accord à redemander pour cette fenêtre.
- [ ] Exécution propriétaire Check→Prepare→Provision et reçus de postcheck/fermeture ; aucun trial/abonnement/flag/restart/chargement automatique de clés. Ne pas marquer provisionné avant résultat réel.
- [x] Détailler le contrat confinement DOCX natif et sa qualification négative, sans AppContainer/Job effectif, VM, Docker ou changement réseau ;27 tests SQL/documents PASS, aucun processus natif de conversion lancé.
- [x] Préparer source de l'hôte Windows LPAC/Job Object, gates/handles/env privés/bornes/probes. Aucun fallback non confiné ni rattachement applicatif ; aucun profil/processus natif créé.
- [ ] Compiler/qualifier : csc.exe refusé par lean-ctx, autorisation ponctuelle supportée requise sans bypass ; fournir chemin/version LibreOffice ou approuver installation, licences/polices. Qualification source/ABI/OS/FR-AR/concurrence/enfants/ressources et intégration renderer restent obligatoires ; backend natif Linux encore ouvert.
- [ ] Terminer Storage invité, origine HTTPS et providers/budgets autorisés ; conserver DOCX et toutes les intégrations au MVP, trial différé jusqu'aux ressources prêtes.
- [ ] Profil complet prêt puis accord unique build/restart ; catalogue technique sans trial, attribution14jours seulement après ressources prêtes et accord ; désignation normale du signataire distincte.
- [ ] Campagne complète E1–E11/P0–P12, CRUD/lifecycle/documents/signatures/Email/WhatsApp/Sheets/archives/quotas/workers, interagences et audit redesign/FR/AR/RTL/mobile/accessibilité ; production recovery/legal/commercial toujours suivis.

[Procédure actuelle unique](../docs/stage-e-current-provisioning.md). Les sections ci-dessous conservent les décisions/preuves antérieures ; leurs prochaines actions Password/TOTP/bootstrap ne sont plus courantes. Aucun secret/flag/serveur/permission distante modifié par cette mise à jour.

## Accès au compte admin dédié — préparation seulement

- [x] Diagnostic distant400/invalid_credentials confirmé par le propriétaire, sans conclure à un mot de passe incorrect ; compte existant confirmé/non banni/email/last_sign_in_at null.
- [x] Préparer outil séparé updateUserById, binding privé exact, read-only prechecks, un seul password PUT, postchecks et login distinct sans MFA ;35 tests offline PASS, V2 intact.
- [ ] Validation propriétaire Check/Core7 et procédures/autorité backend/effets provider ; aucune clé réelle ni mutation à cette étape.
- [ ] Fenêtre explicitement validée Inspect→Reset pour ce seul UUID ; lire reçus et postchecks, aucun retry automatique.
- [ ] Autorisation séparée VerifyLogin ; ne pas enchaîner MFA/bootstrap avant résultat et scope requis.
- [ ] Tous les modules, validations E1/E2/interagences/redesign/production et bascule unique restent au plan.

[Commandes, tokens, bornes et arrêts](../docs/stage-e-admin-password-reset-v1.md).

## Entrée privée finale — 2026-11-30

- [x] Orientations propriétaire six lots consignées, sans auto-autoriser leur exécution.
- [x] Préparer opérateur privé V2 réel, JWT/MFA/mapping indépendant, bootstrap conditionnel, rôle additif cible,7 gateways, catalogue/trial/signer, journaux privés et refus de rejeu.
- [x]39 tests ciblés Node +5 tests d'assets PASS ; synthétiques uniquement, pas d'Auth/SQL distant.
- [x] Check PowerShell→Node PASS réel propriétaire ; script chargé/parsé, branche Check seule. Ancien parsing AST agent bloqué conservé comme historique, pas à répéter.
- [x] Prepare/Assess réels : compteurs concordants, receipt hash V2 et enfant22432 terminé/code0/stderr0 vérifiés localement ; saisie SQL privée exercée dans cette portée, autres futures saisies non déduites.
- [x] Préparer SQL metadata candidat indépendant/mappings/facteurs MFA,4 tests offline PASS ; V2 non modifié.
- [x] Deux résultats réels reçus : candidat Auth indépendant1/nonfondateur/membership0, identités/mappings/facteurs0 ; propriétaire a créé le compte dédié (option B), pas de création agent ; Enroll+Bootstrap justifiés, aal2 encore non prouvé.
- [x] Préparer fenêtre documentaire groupée V2, commandes/tokens/postchecks/fermeture, trois nouvelles captures et porte Run avant trial.
- [ ] Autorisation spécifique Enroll/TOTP+révocation de ses sessions, Bootstrap indépendant, Run clés/rôle agence/catalogue/trial/signer ; aucune de ces mutations exécutée.
- [ ] Autorisations consolidées Assess/MFA éventuel/bootstrap plateforme éventuel/Run ; aucune mutation ni clé réelle à ce jour.
- [ ] Choix/autorisation ressources LibreOffice-confinement-fonts, Storage invité, HTTPS/providers/budgets et fixtures interagences ; toutes les exigences fonctionnelles et négatives conservées.
- [ ] Postchecks/concordance réelle puis autorisation unique build/restart et campagne intégrale E1/E2/MVP/UI/production restant ouverte.

[Commandes, tokens, étapes et limites](../docs/stage-e-executable-provision-v2.md).

## Six lots opérationnels après Readiness V2

- [x] Revoir le JSON propriétaire :45 routines/35 relations/8 rôles présents, RLS, absence de plan/compteurs/gateways/signers/templates ; preuve source SHA liée.
- [x] Préparer plan technique14jours/9 limites finies et packets catalogue/trial réutilisant les RPC, sans faux MFA/quotas.
- [x] Préparer proposition additive de5 droits dans la seule agence test, owner conservé, signer-grant distinct.
- [x] Préparer composants de bundle/provision/compare/failure handling et tests synthétiques, sans client réseau ni clés de déploiement.
- [x] Préparer4 sources PDF/DOCX +2 mappings FR/AR, contrôler les glyphes existants et documenter le choix LibreOffice/isolation/licence restant.
- [x] Consolider providers, workers, profil et campagne complète ;29 tests Node +5 asset tests PASS.
- [ ] Propriétaire : valider limites, bootstrap ciblé et identité plateforme réelle/MFA ; lier le point d'entrée privé/route/CA/ACL et budgets.
- [ ] Propriétaire : autoriser création/provision de clés, décider autorité Storage invité, police/licence/moteur DOCX, origine HTTPS/providers et fixtures interagences.
- [ ] Autorisation séparée puis exécution du setup et postchecks, GO global avant arrêt/build/restart unique, résultats E1/E2/fonctionnels/négatifs/UI réels.

[Procédure et limites de chaque lot](../docs/stage-e-operational-unblocking-v1.md). Aucune checkbox ne vaut une activation, une mutation ou un abandon de fonctionnalité.

## Préparation locale autorisée — progression réelle

- [x] C01 : six pages Clients/Véhicules, scopes vérifiés, concordance canonique et reset agence/utilisateur ; autres pages inventoriées.
- [x] C02 : sous-capacité Archives RENTALS+A4, réponse/payload incomplet fail-closed et tests API/navigation.
- [x] C03 : gate explicite du nettoyage manuel, sans cleanup réel ni suppression des contrôles DB/service.
- [x] C04 : libellés FR/AR du récapitulatif, codes soumis inchangés.
- [x] Préparer profil versionné, classificateur privé sans chargement d'environnement et unique complément SQL read-only analysé hors ligne.
- [x] Vérifications locales :2093 tests web/125 fichiers,8 tests préparation, TypeScript et ESLint408 fichiers PASS. Aucun build/restart.
- [ ] Autorisation des seules interventions propriétaire réellement nécessaires : bindings, entitlements, rôles/fixtures, ressources et intégrations retenues.
- [ ] GO global puis autorisation d'une compilation finale et d'un redémarrage ; acceptation réelle de tous les modules du profil.

[Rapport complet et limites](../docs/stage-e-grouped-preparation-report.md). Les tâches G0–G8 ci-dessous restent la checklist de l'exécution future complète ; leur absence de coche ne retire pas les corrections locales ci-dessus.

Référence : [diagnostic et plan](../docs/stage-e-grouped-activation-plan.md). Ne pas exécuter avant autorisation. Le tracker MVP conserve les validations réalisées et toutes les obligations restantes.

- [ ] **G0 — Figer le scope et l'autorisation** (dépendance : aucune ; docs/tracker). Critères : profil L/F choisi, actions/fixtures/contacts interdits/autorisés et état final explicites ; aucune permission owner globale. Vérification : revue propriétaire du manifeste de readiness, pas de secrets en chat.
- [ ] **G1 — Préparer les seules inconnues matérielles** (dépendance : G0 ; config privée/runbooks, aucune nouvelle infra par défaut). Critères : gateway/keys/font/Storage/plan/roles et, si inclus, HTTPS/DOCX/providers réellement prêts ; une seule capture complémentaire bornée autorisée, D1/D2 réutilisés. Vérification : binding/hash/agrégats, permissions sous vrais JWT dans la fenêtre appropriée.
- [ ] **G2 — Lot de corrections établies** (dépendance : G0, G1 pour choix dépendants ; scopes/views Clients/Vehicles, navigation, cleanup document, rendu recap). Critères : C01–C04 retenus corrigés avec tests régressifs, aucune autorisation affaiblie ; C05–C06 résolus ou BLOCKED justifiés. Vérification : tests ciblés, cohérence tenant/UI, aucune mutation hors scope. Taille : tranches S/M, pas refonte générale.
- [ ] **G3 — GO/NO-GO global avant arrêt** (dépendance : G1/G2 ; manifeste/rapport). Critères : chaque ligne du profil READY_TEST avec preuves, exclusions conservées ; aucun flag-forçage pour masquer une condition. Vérification : revue propriétaire de la matrice et des changements concrets.
- [ ] **G4 — Vérifications du lot** (dépendance : G2/G3 ; tests/config existants). Critères : tests pertinents, TypeScript, ESLint, espaces et privacy/guard passent ; stratégie compiler une fois prête sans toucher au serveur actif. Vérification : résultats actuels, pas simple réutilisation d'un ancien PASS.
- [ ] **G5 — Une compilation finale, un redémarrage** (dépendance : G3/G4 + accord d'arrêt ; build/standalone/assets/profil process). Critères : stop propriétaire/PID/port vérifiés, production build puis foreground standalone avec preload corrigé et profil figé ; aucun restart par module. Vérification : exit0, readiness, listener loopback/origine et booléens, pas de connexion fournisseur implicite.
- [ ] **G6 — Tranche métier commune** (dépendance : G5 ; modules existants). Critères : lectures puis fixtures/écritures synthétiques approuvées Clients→Véhicules→locations/comptabilité→PDF/custom/clauses→signatures/preuves/finalPDF→archives, droits d'action et compteurs réels ; aucun envoi/paiement non autorisé. Vérification : résultats PASS/FAIL/STOP documentés et contrôle de préservation/idempotence.
- [ ] **G7 — Négatifs et intégrations autorisées** (dépendance : G6 + scope rôles/tenants/providers ; pas de fixture implicite). Critères : E1 restant et refus interagences/révocation/replay/Storage, puis Email/WhatsApp/Sheets/workers/billing seulement quand autorisés ; limites et side effects bornés. Vérification : vrais JWT/transactions/résultats fournisseur si autorisés, pas fake PASS.
- [ ] **G8 — Clôture partielle exacte et audit UI** (dépendance : résultats G6/G7 ; tracker/scope/rapport). Critères : tous P0–P12 conservés, BLOCKED explicites, redesign/localisation/RTL/mobile/accessibilité encore suivis, production recovery/legal/commercial non omis. Vérification : revue propriétaire, pas de déploiement/commit/push implicite.

Le traitement est autonome là où autorisé ; aucune tâche ne ferme par défaut les modules exclus, les tests E1/E2 ou les prérequis de production. Aucun build, arrêt ou activation dans cette préparation.
