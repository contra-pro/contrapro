# Stage E — suite opérationnelle après accès Platform Admin réel

## Actuel — exécuter les ressources locales, aucune reprise provisioning

Owner valide LibreOffice/Noto ; [actions exactes](stage-e-owner-operational-actions.md) install/compile/qualifier et Dashboards indépendants prêtes. Scope enfant lean uniquement, enforce et pins, vérification réelle dans console propriétaire fraîche avant mutation locale ; aucune modification globale, aucun bypassWRAPPED. Aucun catalogue/gateway/clé/OTP/Admin/permission/migration à refaire, aucun trial. Runtime préparé clos, serveur3002 conservé. Profil intégral mis à jour sans activation, origine HTTPS inconnue (tunnel privé proposé), services/acceptations restent à établir réellement avant unique bascule.

## Actuel — préparation runtime réellement close, ressources et activation groupée

Résultat propriétaire du2026-12-03 : RUNTIME_KEYS_REFERENCED_ASSETS_REUSED_NO_ACTIVATION,7matches/10variables/6sources, aucune activation/trial/signataire/redémarrage/fournisseur. Profil prepared-5b3eb3c497a1479a852881be0e74814f conservé sans modification. **Ne plus relancer Prepare/provision/OTP.** [Lot actuel unique](stage-e-resources-and-single-cutover.md) : police Noto/OFL épinglée et PDF embarqué testé, adaptateur DOCX request+worker prêt mais natif non qualifié, autorisation compiler/LO et choix Storage/HTTPS/providers regroupés. [Profil complet des14groupes](stage-e-resource-activation-profile.json) non chargé. Pas de trial prématuré ; une bascule autorisée quand dépendances satisfaites, puis signataire fondateur A1 normal avant trial possible. Tous tests métier/JWT/RLS/interagences/E1/E2/UI/production conservés.

## Actuel — catalogue/11clés/7gateways clos, prochain lot ressources/runtime

2026-12-03 preuve terminale réelle propriétaire CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL : outcomes catalogue/gateways/OTP ACK, keysMatched7/history31/preservationtrue, trial/signer/flags/restartfalse. Clôturer ce provisioning ; tous les blocs de génération/correction plus bas sont désormais historiques, **ne pas les rejouer**. [Bloc exécutable suivant et seuls prérequis ouverts](stage-e-operational-next-batch.md) : préparer une référence privée aux fichiers existants, réutiliser6fixtures, lier font/licence/LO, puis qualifier le natif et fixer Storage/HTTPS/providers avant l'unique bascule. Pas de nouvelle clé/OTP/SQL ni chargement dans le serveur actif.12tests ciblés/syntaxe/Check/lint/whitespace PASS, pas de qualification native ou de build réalisé.

Correction de l'ancien ordre : signer-grant A1 normal ne dépend pas du trial (exigence supplémentaire de l'ancien opérateur Hybrid). Après runtimeA1 activé, désigner explicitement le fondateur via UI, préserver owner/révision/JWT/MAC/tenant, puis n'engager les14jours que lorsque les ressources sont prêtes et l'attribution autorisée. Pas de contournement d'entitlement pour les opérations effectivement facturées. Toute la suite MVP reste intacte.

## Actuel — saisies privées corrigées, aucune étape SQL à rouvrir

Nouvel arrêt propriétaire private-input après password/avant coffre, tous outcomes NOT_ATTEMPTED. Ancien assert combiné différé : email<=320/format/password1–128 ; impossible de connaître la branche réelle sans le diagnostic manquant, aucun refus Auth distant à ce point. [Reprise complète avec diagnostics par champ](stage-e-provision-private-input.md), entrée `stage-e-provision-input.ps1`, pin109 `17fa3076…1870965`. Même workflow Bridge, anciennes sources/pins/captures intacts, limites et sécurité conservées.61tests ciblés +syntax/Check/lint/whitespace PASS. Pas de SQL/migration/postcheck ni d'OTP par l'agent ;0030Bridge reste clos. La future unique demande OTP n'arrive qu'après saisies valides/coffre/préconditions/authentification réelle. Catalogue/keys restent en attente du reçu, aucun trial/flag/runtime actif/build/restart.

## Actuel — Auth Bridge0030 validé, reprise privée autorisée

2026-12-02 propriétaire : `0030_BRIDGE_POSTCHECK_PASSED_PROVISION_NOT_REPLAYED`, passed=true/22checks true/history31/trialfalse. Clôture du correctif ; plus de diagnostic, migration ou postcheck à rejouer. [Bloc propriétaire complet de reprise](stage-e-auth-bridge-recovery.md#actuel--bridge0030-validé-reprise-autorisée) : utiliser uniquement le point d'entrée Bridge existant et son pin101, une nouvelle capture exclusive, catalogue+11clés/7gateways avec une seule vérification Email OTP. Ancien runner USAGE et anciens scripts30versions toujours supersédés. Le lot réel est autorisé mais son succès reste à recevoir ; aucun trial/abonnement/chargement dans le serveur actif ou activation de flag. Toutes les obligations MVP/acceptance/UI/production sont conservées.

## Actuel —0030 schéma refusée ; correction via bridge Auth existant préparée

2026-12-02 propriétaire : `0030_SCHEMA_GRANT_AUTHORITY_REQUIRED_NO_ESCALATION`, avant GRANT/historique. Le rôle SQL Managed n'a pas l'autorité de déléguer auth USAGE. Rollback attendu, **postcheck existant demandé et résultat encore attendu** ; ne pas déclarer0030 appliquée/annulée indépendamment de cette preuve. L'ancien fichier grant, son pin et ses commandes sont supersédés pour l'exécution, conservés intacts.

[Procédure complète bridge Auth](stage-e-auth-bridge-recovery.md) prête : après confirmation history30/USAGEfalse avec le postcheck existant, appliquer le dérivé0030 v2 qui réutilise `provisioning_subject()` postgres-owned. Seul changement fonctionnel dans billing_admin : `auth.uid()`→bridge, après la même preuve Email OTP. Seul grant durable : EXECUTE du bridge au writer interne. Aucun droit sur le schéma géré, aucun nouvel ADMIN ; autorité applicative existante/restauration identique à0029, memberships/fonctions/ACL/RLS comparés. Audit interne déjà correct ; chemins billing agence utilisent receipt_auth_uid sous postgres. Nouveau postcheck indépendant prêt, aucun nouvel OTP dans ce lot.

Reprise technique adaptée hors ligne au bridge/exact31versions, pin101bindings `c0c6e49d…071487c`, préserve les90/80bindings et captures. Seul Check hors ligne exécuté/autorisé ici ; Prepare/Provision et OTP restent arrêtés.71tests ciblés offline SQL/PLpgSQL parser +workflow/gardes PASS, syntaxe PS/Node Check/lint/whitespace PASS ; aucun SQL natif/remote, secret, trial, serveur/flag/commit/push/deploy. Toute la suite MVP reste conservée ; les entrées ci-dessous sont historiques où supersédées.

## Actuel — cause catalogue42501 établie, correctif0030 prêt

Retour propriétaire READ ONLY du2026-12-02 : plan/receipt/audit de catalogue0, gateways7×0, historique30 exact/Auth4/Admin actif-éligible1, aucun abonnement/trial. Le writer possède EXECUTE sur auth.uid/auth.jwt mais pas USAGE du schéma auth. Le RPC SECURITY DEFINER/billing_writer appelle billing_admin SECURITY INVOKER puis directement auth.uid : ce droit manquant explique le42501. Le scope audit interne est établi avant INSERT ; policy/RLS inchangées. [Application0030, postcheck et continuation complète](stage-e-0030-catalogue-recovery.md) prêts : un seul GRANT USAGE + historique atomique, garde d'autorité de grant, préservation ACL/memberships/fonctions/policies/données, aucun OTP avant postcheck réel PASS. Migration et reprise restent OWNER_EXECUTION_PENDING, pas marquées réussies.

Un dérivé mécanique du point privé accepte exactement31versions et contrôle USAGE/EXECUTE avant Auth/OTP ; manifeste90bindings `debe21d0b7efb98b55e24b5949a05a20ce0fcf43314952a6523fe59bd22a1e7a`, conserve les80bindings antérieurs et leur manifeste. Ancien paquet/capture intacts ; pas de nouvelle architecture ni clé réelle par l'agent.67tests offline/parse SQL/PowerShell syntax/Node Check/lint/whitespace PASS ; pas d'exécution PL/pgSQL native ni distante. Les instructions de diagnostic et de première fenêtre plus bas sont historiques : **ne pas les rejouer**, ne pas lancer l'ancien runner30versions après0030. Aucune étape founder/Admin/Auth/migrations précédentes à répéter, aucun trial/serveur/flag/commit/push/deploy. Tout le scope MVP reste suivi.

## Incident actuel — catalogue 42501, aucune reprise avant réconciliation

2026-12-02 UTC. Retour propriétaire : Check/Prepare PASS, envoi et vérification Email OTP ACKNOWLEDGED ; arrêt `catalogue-pending`, `E_CURRENT_CATALOGUE_STOP_NO_RETRY`, PostgreSQL `42501`, catalogue UNKNOWN, gateways NOT_ATTEMPTED. Cela clôt cette fenêtre en échec, pas en provisioning réussi. Le mapping Admin et le bootstrap founder restent acquis. Ne pas renouveler l'OTP, rejouer Provision ni démarrer le trial pendant ce diagnostic.

Le chemin source vérifié est `contratpro_billing_platform` (wrapper0024, SECURITY DEFINER/billing_writer) → `billing_admin` (politique Email OTP0029) → `contratpro_billing_platform_before_a4` → `billing_catalog` → insert plan/audit/reçu. Le SDK n'a enregistré que le code SQLSTATE ; `42501` ne distingue pas un EXECUTE/USAGE/SELECT/INSERT manquant, un refus RLS ou une exception explicite d'autorisation. Aucun défaut précis ni GRANT correctif n'est encore démontré. La politique0029 locale ne conserve pas l'ancien garde AAL2 et accorde l'EXECUTE du helper à billing_writer ; ne pas réintroduire TOTP ni accorder des droits globaux. Une preuve désormais révoquée/expirée après nettoyage ne prouve pas qu'elle était invalide au moment du RPC.

Capture existante à conserver intégralement : `%LOCALAPPDATA%\ContratPro-E-current\attempt-303e013b0d754ebc8e026ec423040076`. Inventaire local uniquement : authorization/events/failure/operator-binding/operator-exit/used, aucun coffre `gateway-vault.enc` ni `runtime.env` visible. Le code ne génère les11clés qu'après catalogue vérifié. Cela ne remplace pas le comptage distant des gateways ni la revue des fermetures. La commande de lecture assainie des reçus a été refusée par lean-ctx (classification du segment portant le nom du répertoire) ; aucune modification de policy ni autre voie de lecture tentée. Les fermetures et bindings spécifiques de cette capture ne sont donc pas certifiés par l'agent.

**Prochaine action unique, propriétaire :** dans SQL Editor du projet exact, exécuter tout `supabase/verification/stage-e-catalogue-failure.readonly.sql` une seule fois. SHA256 `dd0e9a6110ac7704af4119055ab2588ad160709176b13226656c28475ddd1139`. Transaction REPEATABLE READ READ ONLY, statement10s/lock2s/idle30s, ROLLBACK ; un seul JSON, aucune RPC métier, JWT simulé, écriture ou secret. Retourne compteurs plan/reçu/audit/7gateways/abonnement/trial/Auth, métadonnées des propriétaires/EXECUTE/USAGE/droits colonnes/table/RLS/triggers, politique Email OTP et historique exact. Les noms techniques et empreintes de routines sont publics dans ce résultat ; aucune définition privée, e-mail, UUID ou clé n'est retourné. Un fingerprint est une donnée de comparaison, pas la preuve qu'une fonction a réussi sous le JWT historique.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-FileHash -Algorithm SHA256 -LiteralPath '.\supabase\verification\stage-e-catalogue-failure.readonly.sql'
Get-Content -Raw -LiteralPath '.\supabase\verification\stage-e-catalogue-failure.readonly.sql' | Set-Clipboard
```

Décision de reprise après résultat : `EXACT_COMMITTED_CATALOGUE_DO_NOT_RECREATE` interdit de recréer le catalogue ; la branche existante `planState` doit le réutiliser exactement. `ABSENT_NO_CATALOGUE_COMMIT_OBSERVED` permet seulement de préparer une nouvelle tentative après correction du droit réellement refusé ; elle n'autorise pas un rejeu. Tout autre état, gateway non vide, abonnement/trial, divergence d'objet/historique ou coffre inattendu impose un arrêt et réconciliation ciblée. Si les métadonnées sont toutes conformes, demander uniquement le message SQLSTATE42501/DETAIL/CONTEXT assaini dans le log PostgreSQL de l'appel existant : ne pas fabriquer une cause ni générer une nouvelle erreur. Aucune mutation corrective préparée à exécuter tant que l'objet/la garde refusée n'est pas identifié.

Le paquet exécuté et son manifeste80bindings `4e1ed20a…7f59479` restent byte-for-byte intacts. Ne jamais réutiliser la capture consommée ni supprimer/éditer ses fichiers. Une future fenêtre propriétaire ne devra reprendre que les obligations réellement manquantes, avec clés existantes conservées si de nouveaux éléments en établissent l'existence. Aucun nouveau paquet de récupération, reset, migration ou changement de serveur dans cette préparation. Les obligations DOCX, ressources, signer, integrations, tests JWT/RLS/interagences et tout P0–P12/E1–E11 demeurent inchangés.

Vérification locale :5nouveaux tests (parsing SQL, AST read-only/appels autorisés, minimisation, contrat campagne exact, réconciliation et intégrité80bindings),31tests du séquenceur existant et28tests des gardes Email OTP/baseline PASS, soit64tests. ESLint ciblé et `git diff --check` PASS ; avertissement informatif Next concernant le répertoire pages depuis la racine, exit0. Ce sont des contrôles hors ligne, pas une exécution SQL ni une confirmation de l'état distant.

État du 2026-12-02 UTC, projet de développement **gllsiklbvqpxzucvkehw** uniquement.
Cette procédure remplace les prochaines actions TOTP/AAL2 des anciens runbooks ; elle ne modifie aucun paquet historique. Les résultats historiques restent conservés.

## Résultats acquis et limites

**Bootstrap fondateur clôturé PASS,2026-12-02 UTC — preuve propriétaire :** mutation exécutée puis postcheck indépendant passed=true et tous checks=true, notamment cinq permissions exactes, owner+additif seulement, owner/manage conservés, fondateur seul attributaire, aucun abonnement/trial et historique0000–0029 intact. **Ne plus exécuter les commandes founder des sections1–2, conservées seulement comme historique.** L'acceptation sous vrais JWT/RLS reste à réaliser dans la campagne fonctionnelle.

Preuves rapportées par le propriétaire : envoi/réception et vérification du code e-mail à **8 chiffres** réussis ; rattachement SQL `active_admin_mappings=1`, `trial_started=false` ; accès visuel réel à `/fr/platform`. Cette étape est **PASS dans ce périmètre**. Le message « Facturation désactivée en attente de vérification. Catalogue commercial non configuré. » correspond au gate BILLING fermé ; il ne prouve pas à lui seul l'absence d'un catalogue en base.

L'Admin utilise un JWT Supabase authentique AAL1 et la preuve applicative mot de passe + Email OTP de 0029. Ne jamais fabriquer AAL2, un claim, un `auth.uid()` ou un JWT SQL. Le facteur TOTP historique reste intact et inutilisé. Aucun Reset, EnrollAdminTotp, BootstrapAdmin ni rejeu de migration n'est nécessaire. La preuve plateforme expire après 10 minutes : la renouveler dans l'écran normal **seulement si nécessaire juste avant une action sensible**, sans demande automatique.

Historique acquis : 0013–0028 appliquées et postchecks indépendants, puis 0029/postcheck PASS ; historique courant attendu **30 versions horodatées**. Les 2 utilisateurs Auth préservés lors des migrations et les 4 observés après les créations autorisées sont des checkpoints datés, pas une autorisation de créer/supprimer des utilisateurs. Aucun nouvel accès distant de l'agent n'est revendiqué.

## Prochaine fenêtre privée unique — catalogue et gateways, sans trial

**Autorisation propriétaire reçue :** catalogue technique+11clés+7gateways et une seule vérification Email OTP privée sont approuvés pour ce lot, avec le manifeste final80bindings ci-dessous. Exécution et reçus réels encore en attente ; ne pas redemander cette autorisation. Les switches et la confirmation exacte restent les interlocks de cette exécution. Aucun trial, abonnement ou chargement des clés dans le serveur actif. DOCX/csc.exe/LibreOffice se traiteront séparément sous politique existante.

**Préparé et intégré hors ligne, non exécuté sur Supabase.** Point d'entrée : `scripts/stage-e-provision-current.ps1`, moteur Node `stage-e-provision-current.mjs`. Manifeste courant80 bindings : **4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479**. Check Node réel local : `CURRENT_PROVISION_ENTRY_VERIFIED_NO_CONNECTION`, trialPathPresent=false. Les V2/36, Password/50, Hybrid/69 et Operational/21 restent intacts. Les pins provisoires non exécutés sont conservés dans `.verification/stage-e-current-unexecuted-a10` et `.verification/stage-e-current-unexecuted-360`, avec leurs sources exactes ; corrections avant publication : import inutilisé puis liaison privée des reçus. Utiliser uniquement le hash final ci-dessus. Ne pas utiliser son ancien hash.

Le nouvel outil réalise, dans **sa propre session privée**, une connexion du compte Admin existant, **une seule demande Email OTP** à8chiffres et une seule vérification distante. Aucun renouvellement préalable dans le navigateur n'est nécessaire et aucun JWT/cookie n'est à copier. Il réutilise les fonctions0029 d'éligibilité, de compteurs et de preuve par la connexion SQL privée déjà prévue ; le SDK officiel utilise la clé publique pour le mot de passe/OTP/JWT et la RPC catalogue. Aucun appel Auth Admin/service-role, MFA, création de compte ou réparation de mapping. La preuve est contrôlée dans le SDK et en SQL sur le **même subject/session/email**, AAL1 authentique accepté, puis révoquée avec fermeture des sessions privées à la fin. Un autre navigateur peut donc nécessiter sa propre preuve lors d'une prochaine opération sensible ; ne pas anticiper ce renouvellement.

Le catalogue est créé par `contratpro_billing_platform(p_action='catalog',p_input={requestId,reason,plan})`, pas par une fonction privée de catalogue ni un JWT SQL artificiel. Cela permet le setup administratif autorisé sans changer le gate BILLING du serveur. La UI courante peut conserver son message de module désactivé jusqu'à la future bascule. Le plan technique n'active aucun droit commercial, compteur ou abonnement :14jours reste une propriété du plan, **pas un trial démarré**.

Séquence interne groupée :

1. Vérifier bindings/source/Node/CA/runtime, capture privée neuve, autorisation limitée ; collecter privément la passphrase du futur coffre **avant** l'envoi OTP.
2. Connexion TLS verify-full, guards PostgreSQL17.11/principal/log-parameters0, historique30, fondateur/habilitations acquis, absence de trial/clés/ciphertext historique et plan absent ou exactement identique. Ce sont des guards internes avant écriture sensible, pas un rejeu des postchecks propriétaires déjà validés.
3. Auth officielle et Email OTP unique ;3 corrections **locales** du format8chiffres avant claim, aucun retry distant. Refus/timeout/état ambigu => arrêt, preuves conservées. Pas de renvoi automatique.
4. Créer le seul catalogue technique ou reconnaître en lecture le catalogue déjà exactement identique. Conserver requestId/reçu ; divergence refusée. Les retries PostgREST du SDK installé sont **explicitement désactivés** (`db.retry=false`), testés contre une503 simulée.
5. Générer11clés indépendantes de32octets, chiffrer/fsync le coffre lié au manifeste, puis transaction unique des7gateways. Guards d'identité/preuve fraîche recontrôlés ; verrou de preuve sur sa table propriétaire, vérification avant chaque INSERT et COMMIT ; aucun grant supplémentaire sur Auth ou les tables plateforme.
6. Comparaison indépendante clés DB/runtime, scope/historique/owner/Auth-ID preservation et absence de trial ; produire le runtime privé, révoquer la preuve du séquenceur, logout des deux sessions Auth privées et fermer toutes les connexions. Reçus catalogue et gateways distincts en cas d'échec partiel ; aucune compensation destructive ni retry.

Budgets :15minutes,30requêtes HTTP Supabase maximum, délai HTTP7s, connexion/query PG10s, statement5s/lock1s/idle30s. Le login SQL postgres reste **administratif, pas least-privilege** ; son usage limité aux requêtes pinnées exige l'acquittement explicite prévu. Aucun endpoint fournisseur métier, worker, trial ou signer-grant dans l'allowlist. Le SMTP Auth existant n'est pas modifié. Aucun serveur applicatif démarré/arrêté et aucun flag activé.

### Bloc propriétaire complet — à exécuter seulement avec accord sur les effets listés

Utiliser **PowerShell7 Core privé séparé**, pas le terminal du serveur. Respecter la politique d'exécution installée ; ne pas utiliser Bypass ni effacer NODE_OPTIONS/env. Le Check accepte absent/vide ou la valeur DNS exacte déjà approuvée ; il refuse les hooks et configurations supplémentaires, sans les modifier. Anciennes confirmations de route/CA/comptes réutilisées tant que les bindings n'ont pas changé ; ne pas refaire les captures précédentes.

Le bloc ci-dessous nécessite l'accord précis : un catalogue technique sans attribution,11clés/coffre et7INSERT de gateways, une session Auth privée avec un envoi OTP/une vérification et leur révocation/logout. Les switches d'autorisation et la confirmation tapée sont exigés avant tout effet distant. Si cet accord n'est pas donné, exécuter **uniquement Check**, pas Prepare/Provision.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$entry = 'C:\Users\lenovo\contratpro\scripts\stage-e-provision-current.ps1'
$manifestSha = '4e1ed20a1f2cb5f837dea976fab60d940df784aff2b60a46d6a81b8867f59479'

& $entry -Action Check -ManifestSha256 $manifestSha

# Après accord sur le lot catalogue + clés + unique Email OTP :
$attempt = & $entry -Action Prepare -ManifestSha256 $manifestSha `
    -PrivateTerminal -AccountsControlled | ConvertFrom-Json
if ($attempt.status -cne 'CURRENT_PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION') {
    throw 'Préparation arrêtée : conserver les preuves.'
}

& $entry -Action Provision -ManifestSha256 $manifestSha `
    -CaptureDirectory $attempt.capture `
    -PrivateTerminal -AccountsControlled -RouteAndCaConfirmed `
    -PrivilegedSqlLoginAcknowledged -AuthorizeOneEmailOtp `
    -AuthorizeTechnicalCatalogue -AuthorizeInitialGateways
```

Confirmation exacte : **E-CATALOG-INITIAL-SEVEN-GATEWAYS-ONE-EMAIL-OTP-NO-TRIAL**. Les saisies sont masquées : mot de passe SQL, e-mail/mot de passe Admin existants, nouvelle passphrase du coffre (minimum24caractères) et confirmation, puis code e-mail8chiffres avec ses zéros initiaux. Ne transmettre aucune valeur en chat. Ni mot de passe ni passphrase ne sont passés en argv/env ou stockés ; leur effacement complet des chaînes managées en mémoire ne peut pas être garanti, le processus privé est terminé après la session.

Attendu : **CATALOG_AND_INITIAL_GATEWAYS_VERIFIED_NO_TRIAL**, keysMatched7, trialStarted=false, flagsChanged=false, signerDesignated=false, serverRestarted=false, puis `operator-exit.json` exited=true/exitCode0/stderrCharacters0. Tant qu'il n'y a pas ce résultat réel, catalogue et clés restent NOT EXECUTED au tracker.

Capture neuve : `%LOCALAPPDATA%\ContratPro-E-current\attempt-<id>` sous ACL owner+SYSTEM. Conserver `gateway-vault.enc` chiffré et la passphrase privément, avec sauvegarde sûre du coffre. **runtime.env est en clair sous ces ACL privées** : ne pas l'afficher, partager, versionner, copier en SQL Editor ou charger dans le serveur actif. Il servira uniquement à la future bascule autorisée. `receipt.json`, `events.jsonl`, `operator-exit.json` lient source/effets/fermetures ; le reçu privé conserve aussi les hashes de l'agence/Admin/session réelle et les empreintes de préservation avant/après. Ces champs restent exclus de la sortie console par une allowlist ; diagnostics HTTP/path/code assainis seulement, pas de corps, headers, JWT ou identités publiques. L'application utilise actuellement les key IDs v1 et l'historique vide par défaut pour Delivery/Sheets ; ces valeurs non secrètes devront être explicitement figées dans le profil final, sans générer de nouvelles clés ni les charger maintenant.

Échec : conserver la capture, arrêter. Si le catalogue a été acquitté avant un échec gateways, il reste acquis ; ne pas le recréer. Le séquenceur distingue NOT_COMMITTED/UNKNOWN/ACKNOWLEDGED et COMMITTED_CLOSURE_UNCONFIRMED, mais n'autorise jamais un retry automatique. Une nouvelle tentative réelle nécessite revue des preuves et accord distinct ; ne pas réutiliser le répertoire. Expiration/erreur ambiguë d'OTP ne doit jamais déclencher un deuxième envoi automatique.

### DOCX — candidat natif implémenté, compilation et qualification bloquées

Source : `scripts/docx-native/WindowsDocxHost.cs`, SHA256 **948168daf7873eeafed9102b2ab687123d685dd410c5f008c77778e54c22f174**. Il n'est **ni compilé, ni branché dans l'application, ni qualifié**. Code candidat Windows sans nouvelle dépendance : LPAC sans capabilities, vérification du token/SID avant ResumeThread, lancement suspendu et Job Object, concurrence1/mémoire512Mio/processus64/CPU/temps mural30s, handles hérités limités, environnement worker sans credentials, input/runtime en lecture, output/profil uniques privés, diagnostics64Kio et écriture monitorée128Mio, arrêt du job et contrôle activeProcesses0. Le compteur I/O est un seuil surveillé, pas un quota NTFS dur ; ses limites et le contrôle de disque doivent être qualifiés. Aucun fallback normal-token/non confiné.

Modes préparés : `--self-test` pour quoting/hash/tailles ABI sans profil/enfant ; `--qualify` pour probes synthétiques LPAC/fichier hors scope/input immuable/refus loopback et timeout/arrêt, sous RAM disponible2Gio et disque10Gio ; `--convert` nécessite un arbre LibreOffice complet versionné/hash-pinné et un document privé approuvé. **Ne pas exécuter --convert ni relier la production au candidat** avant revue/compilation, qualification complète et admission PDF existante. Les probes seuls ne prouvent pas LibreOffice, le rendu FR/AR, l'IPv6/LAN, les descendants réels de soffice, le plafond mémoire/CPU et les fautes/interruption ; ces obligations restent ouvertes. Les profils/cases produits par une future qualification seront conservés, aucun nettoyage automatique ici.

Découverte locale bornée : csc .NET Framework présent à `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`, version4.8.9232.0 ; dotnet/csc/soffice non trouvés dans PATH et aucun soffice dans les deux emplacements standards vérifiés. Ce n'est pas une recherche exhaustive. Aucun logiciel installé ni installation existante modifiée.

**Blocage prouvé : lean-ctx a refusé csc.exe avant exécution (not in shell allowlist, DO NOT RETRY).** Aucun contournement via Add-Type, autre compilateur, Node/.NET ou changement de politique/allowlist n'a été tenté. La commande effectivement refusée était :

```text
& "C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /noconfig /target:exe /platform:x64 /out:.verification/docx-native-host-92e718c4/WindowsDocxHost.exe /reference:System.Runtime.Serialization.dll scripts/docx-native/WindowsDocxHost.cs
```

Commande de compilation complète **préparée pour une autorisation ponctuelle supportée**, non exécutée ; les références System/Core sont explicites avec /noconfig :

```powershell
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' `
    /nologo /noconfig /target:exe /platform:x64 `
    /out:.verification/docx-native-host-92e718c4/WindowsDocxHost.exe `
    /reference:System.dll /reference:System.Core.dll `
    /reference:System.Runtime.Serialization.dll `
    scripts/docx-native/WindowsDocxHost.cs
```

Cette commande n'est pas une permission de contourner lean-ctx. Autorisation limitée à la commande via un mécanisme supporté requise ; sinon rester bloqué. Aucune qualification native, création de profil AppContainer/Job/listener, conversion, mesure de pic ou garantie d'absence d'orphelins natifs n'est revendiquée. La compilation d'un outil n'est pas le build de production Next.js, qui reste réservé à l'unique bascule finale.

### Interventions propriétaire restantes, regroupées sans preuve Admin fraîche préalable

| Groupe | Informations/configuration à réunir privément ; pas d'effet réel automatique |
|---|---|
| DOCX/polices | Autorisation ponctuelle du compilateur sous politique existante ; chemin LibreOffice s'il est ailleurs, sinon accord d'installation/version officielle ; licences/version/hash des polices FR/AR. Puis qualification des vrais binaires et raccordement au renderer avant build final. Aucun VPS production/Docker/VM ni changement des interfaces réseau. |
| Storage/HTTPS | Décision sur l'autorité serveur invité et sa conservation privée ; origine HTTPSdev exacte, certificat/proxy et callbacks invités/webhooks/OAuth FR/AR cohérents. Ne pas mélanger localhost/127.0.0.1 ni changer seulement une variable d'origine dans un preload strict existant. |
| Email/WhatsApp/Sheets | Resend métier (API/from/domaine/webhook) distinct du SMTP Auth déjà réussi ; contact WhatsApp contrôlé/code séparé ; OAuth Google/scopes/test user/destination dédiée. Ne pas coller de clés ici. Budgets proposés10envois Email métier/2transmissions WhatsApp/50requêtes Google/un fichier, à autoriser avant essais ; OTP Auth unique du setup est distinct. |
| Fixtures et droits | Autorisation précise de l'agenceB et des affectations à des comptes existants contrôlés et réellement utilisables. **Ne pas affecter l'Admin plateforme à une agence** : son indépendance est une condition de la politique. Le plan14jours est exclusif à E2 ; toute attribution d'entitlement à B pour des tests positifs requiert un scope distinct, sans démarrer un trial silencieux. |
| Workers/production | Allowlist et budgets d'exécution/arrêt-drain proposés avant lancement, budget actuel0 ; aucun cleanup/rotation/paiement. Récupération/backup/monitoring/portabilité Linux/pilote/legal/commercial restent obligatoires avant production, sans réouvrir B2 pour ce développement. |

Après ces préparations et preuves de ressources : profil des modules réellement prêts, autorisation d'un seul build/redémarrage standalone, catalogue/keys acquittés puis attribution explicitement autorisée des14jours et signer-grant normal du fondateur. Tous E1–E11/P0–P12 restent suivis ci-dessous ; aucune ligne DOCX/Email/Sheets/security/UI n'est réputée acceptée parce qu'un flag ou une clé existe.

## Historique clos 1 — précheck fondateur, ne pas rejouer

**Résultat propriétaire reçu le2026-12-02 : contrôle exécuté ; tous les checks vrais sauf `admin_email_proof_fresh=false`.** Historique/mapping indépendant/owner/prérequis des permissions conformes ; catalogue et7 gateways vides, signer0, abonnement0/trial0, bucket privé1. `ready_for_founder_bootstrap=false` est conservé, pas transformé en PASS. La seule garde signalée non satisfaite est la fraîcheur de preuve ; l'expiration est rapportée par le propriétaire. Ne pas répéter ce précheck complet ni le bootstrap plateforme. Préparer les commandes ci-dessous d'abord, puis renouveler la preuve au dernier moment ; la transaction revalide elle-même toutes les conditions avant ses INSERT.

Sélectionner dans Dashboard le projet exact, puis ouvrir SQL Editor. Le nom de base et le rôle SQL ne prouvent pas à eux seuls l'identité du projet. Copier **tout le fichier**, exécuter une fois, conserver seulement le JSON agrégé :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-FileHash -LiteralPath '.\supabase\verification\stage-e-founder-precheck.readonly.sql' -Algorithm SHA256
Get-Content -LiteralPath '.\supabase\verification\stage-e-founder-precheck.readonly.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Fichier strictement READ ONLY / REPEATABLE READ / ROLLBACK ; délais statement 10s, lock 2s, idle 30s. Un seul résultat JSON, aucun identifiant personnel, clé, secret ou définition privée. Vérifie historique exact 0000–0029, agence/fondateur/owner, cinq permissions disponibles, absence de rôle additif, abonnement et ancien trial ; compte aussi catalogue, signataire et sept gateways, ainsi que le bucket privé. Aucun nouveau scan de D1/D2 ni requête de données métier.

SHA-256 des fichiers actuels (aucun nouveau paquet de récupération) :

| Fichier dans supabase/verification | SHA-256 |
|---|---|
| stage-e-founder-precheck.readonly.sql | c1b9d44e5f8ac8cbc55f34eb3d026b56f4ea8e3bba967f8e903648f8413628b3 |
| stage-e-founder-bootstrap.sql | a6b91952f6b3d728b9cb11107ab72512fb291857e4845933aa54957624abc96d |
| stage-e-founder-postcheck.readonly.sql | 57e4aa74c5914b8bf8d5dca92f1fc93a581fe36ccf0a54a1bd666a074badd9e8 |

`admin_email_proof_fresh=false` après expiration n'annule pas le rattachement déjà réussi. Il bloque uniquement l'autorisation de la mutation préparée. Ne pas renouveler l'OTP pour simplement lire ces compteurs. Si le rôle additif existe déjà, ne pas rejouer la mutation : utiliser le postcheck indépendant. Toute autre divergence doit être examinée avant écriture. Les résultats SQL sous postgres ne prouvent pas l'acceptation RLS sous JWT utilisateur.

## Historique clos 2 — cinq habilitations additives validées, ne pas rejouer

Source : `scripts/stage-e-hybrid-v1/founder.bootstrap.sql`, conservée intacte. Le dérivé actuel ne change pas les trois INSERT ni leurs assertions finales : il remplace le garde d'historique obsolète par les 30 versions effectivement attendues et ajoute l'exigence du mapping indépendant et d'une preuve Email OTP réelle, fraîche, liée à la session Auth et à l'e-mail courant. Il refuse aussi tout ancien trial. Délais mutation **5s/1s/idle30s** conservés ; BEGIN/COMMIT, advisory lock et verrous de l'agence/membership conservés.

Mutation proposée seulement dans **ContratPro E2 TEST 01**, fondateur actif unique : rôle `dev_acceptance_operator_v1`, permissions **billing.view, billing.manage, contracts.deliver, sheets.view, sheets.manage**, puis rattachement de ce rôle à son unique adhésion. Owner et agency.manage restent inchangés. Aucun droit plateforme/global, nouveau compte, nouvelle adhésion, signataire, plan, trial, clé ou compteur. Identités Auth et rattachements hors agence comparés dans la transaction. Aucun historique de migration ajouté.

### Commandes préparées AVANT renouvellement OTP

Charger une fois ces deux fonctions dans un terminal propriétaire. Elles vérifient les fichiers et les copient uniquement ; aucune connexion ni exécution SQL. Elles restent disponibles dans ce terminal pendant le renouvellement OTP. Aucun fichier ou réglage d'environnement/politique n'est modifié.

```powershell
$ErrorActionPreference = 'Stop'

function Copy-ContratProFounderBootstrap {
    $sqlPath = 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-founder-bootstrap.sql'
    $expectedSha = 'a6b91952f6b3d728b9cb11107ab72512fb291857e4845933aa54957624abc96d'
    if ((Get-FileHash -LiteralPath $sqlPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $expectedSha) {
        throw 'Empreinte mutation incorrecte : arrêt.'
    }
    Get-Content -LiteralPath $sqlPath -Raw -Encoding UTF8 | Set-Clipboard
    Write-Host 'Mutation copiée. Exécuter le fichier entier une seule fois dans le projet de développement sélectionné.'
}

function Copy-ContratProFounderPostcheck {
    $sqlPath = 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-founder-postcheck.readonly.sql'
    $expectedSha = '57e4aa74c5914b8bf8d5dca92f1fc93a581fe36ccf0a54a1bd666a074badd9e8'
    if ((Get-FileHash -LiteralPath $sqlPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $expectedSha) {
        throw 'Empreinte postcheck incorrecte : arrêt.'
    }
    Get-Content -LiteralPath $sqlPath -Raw -Encoding UTF8 | Set-Clipboard
    Write-Host 'Postcheck indépendant READ ONLY copié.'
}

Copy-ContratProFounderPostcheck
Copy-ContratProFounderBootstrap
```

Ensuite seulement : dans le profil Admin actuel, ouvrir `http://localhost:3002/fr/auth/security`, renouveler manuellement une seule fois le parcours mot de passe + code e-mail8chiffres si l'état le demande, et attendre sa confirmation. Ne pas communiquer le code/les identifiants. Si une erreur ou un résultat ambigu apparaît, arrêter sans renvoyer automatiquement. Aucun TOTP, nouvelle identité, nouveau rattachement ou migration.

Après confirmation : `Copy-ContratProFounderBootstrap`, coller et exécuter **tout** le SQL dans SQL Editor du projet `gllsiklbvqpxzucvkehw`/rôle postgres, une fois. Puis `Copy-ContratProFounderPostcheck` et exécuter dans une nouvelle requête. Aucun second précheck n'est requis si le seul blocage observé est la preuve non fraîche ; les assertions transactionnelles restent intégrales. La preuve a10minutes, le postcheck n'en dépend pas. Attendu : `passed=true` et tous les checks vrais. Même si SQL Editor affiche une erreur, utiliser le postcheck indépendant pour établir l'état ; ne pas rejouer. Aucun trial ni attribution de signataire dans ces fichiers.

Après résultats conformes, preuve fraîche et autorisation de cette mutation précise :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-founder-bootstrap.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Interlock humain dans le fichier : `E-APPROVED-ADDITIVE-TEST-AGENCY-ROLE-ONLY`. Il ne remplace pas la preuve de sécurité. Exécuter le fichier entier une fois. Puis, même si SQL Editor affiche une erreur, utiliser **ce postcheck indépendant**, sans retry :

```powershell
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\supabase\verification\stage-e-founder-postcheck.readonly.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Attendu `passed=true`, toutes les conditions positives : seul fondateur attributaire, owner + rôle additif exact, cinq permissions exactes, historique inchangé, aucun abonnement/trial. Le postcheck ne dépend pas de la survie de la preuve OTP après le commit. Une erreur ou un état ambigu impose inspection ; jamais d'insertion manuelle d'historique, de suppression ou de rejeu aveugle.

## 3. Préparer ensemble les ressources et l'unique bascule

Les fonctions et modules existants sont réutilisés. Préparation/configuration ne vaut ni activation ni acceptation réelle. Garder le serveur actuel et ses secrets inchangés. Aucun build ni redémarrage dans cette intervention.

| Lot | Action et contrôle requis avant bascule | État / voie actuelle |
|---|---|---|
| Catalogue technique | Plan `contratpro_dev_acceptance_v1` v1, 0 MAD, mensuel, trial 14 jours ; catalogue seul n'attribue aucun abonnement. Contrat RPC `catalog` : requestId stable, reason, `p_input.plan`. Relire le catalogue si résultat ambigu, pas de nouvel ID aveugle. | Point privé courant intégré : création administrative via la RPC normale/JWT et preuve Email OTP, sans changer BILLING ni attendre le build. Toujours NOT EXECUTED tant que le propriétaire n'a pas retourné le reçu. L'UI plateforme reste soumise à son gate, jamais contourné. |
| Quotas | Limites : contracts50, vehicles20, team6, templates12, documents200, signatures100, email50, sheets1, storage268435456 octets. Features contracts/vehicles/team/templates/documents/signatures/email/sheets/storage. Descriptions FR/AR du `campaign.json` existant. | Plan technique seulement, aucune tarification commerciale. Ne pas préremplir/reset des compteurs ; admissions/triggers normaux. Sheets1 est aussi une contrainte structurelle. |
| Sept gateways et clés | Génération privée de 11 clés indépendantes de 32octets, coffre chiffré durable avant transaction des 7 gateways, comparaison indépendante DB/runtime après commit, refus si clés déjà présentes ou résultat ambigu. Concordance projet/TLS verify-full/CA, ACL privées, exclusivité de capture et absence de log des paramètres conservées. | **Intégration privée courante achevée hors ligne**,80 bindings/87 tests Node/Check Node PASS. GO conditionnel pour la seule fenêtre propriétaire expressément confirmée ci-dessus ; aucune génération réelle effectuée par l'agent. Même session Email OTP vérifiée, aucun TOTP. Les anciens opérateurs restent historiques et interdits comme prochaines actions. |
| PDF/DOCX | Sources synthétiques FR/AR et mappings déjà préparés ; version/hash de police et licence d'embarquement/Linux, rendu accent/arabe/bidi/pagination ; LibreOffice headless candidat. | Hôte Windows natif candidat écrit, **compilation refusée par lean-ctx ; qualification et raccordement applicatif non réalisés**. Ressources LibreOffice/polices/licences non établies. Aucun fallback non confiné ni installation/Docker. Le backend natif Linux reste une obligation distincte avant production. |
| Confinement DOCX | Revue macros/liens externes/accès fichiers et réseau, répertoire privé, process enfants/arrêt, concurrence1, objectifs512Mio/30s/sortie bornée, contrôle ressources au moment de l'essai. | Source LPAC/Job Object préparée sous l'autorisation d'implémentation actuelle. Autorisation ponctuelle supportée du compilateur et ressources nécessaires avant compilation/qualification ; **pas de nouvel accord d'implémentation générique demandé**. La préparation de fixtures ne ferme pas DOCX ; aucun B2 réseau à rouvrir. |
| Storage | `contract-documents` privé déjà confirmé ; chemins/quotas/types/taille, preuves et final PDF immuables, refus invités expirés/révoqués et interagences. | Décision privée requise sur `CONTRATPRO_SIGNING_STORAGE_SERVICE_KEY` : autorité serveur actuellement plus large que les objets invités. Jamais NEXT_PUBLIC, navigateur, chat ou log. Tests Storage sous vrais JWT et accès invité restent obligatoires. |
| Email métier | Resend API, expéditeur/domaine autorisé, API key, reply-to éventuel et secret webhook signé ; origine HTTPS et callbacks corrects. | Succès SMTP Auth vers l'Admin acquis, **pas preuve d'envoi métier vers d'autres destinataires**. Ne pas réouvrir cet incident ; config métier distincte. Budget proposé10 appels/envois au total, rappels/recovery compris, à autoriser. |
| WhatsApp manuel | Un contact synthétique contrôlé, lien HTTPS accessible ; canal code séparé du lien. | Max2 transmissions proposées, manuelles et explicitement autorisées ; pas de fournisseur WhatsApp automatique. |
| Google Sheets | OAuth client/secret, consentement/test users/scopes actuels minimaux, callbacks FR/AR, clé de chiffrement et destination dédiée. | Un fichier/une connexion,50 requêtes Google proposées ; aucune connexion/synchro avant accord. Export dès création du contrat, mises à jour même ligne, aucun second outbox. |
| Équipe, branding, paramètres | Founder JWT/contexte agence, A1 key, habilitations exactes, branding/logo privé et snapshots. Signer-grant normal, sujet/adhésion/révision liés côté serveur. | Invitations/dernier owner/révocations et paramétrage encore à tester. Ne pas INSERT un signataire ni attribuer globalement contracts.sign pour contourner signer-grant. |
| Workers/rappels/automatisations | Inventaire tâches, allowlist, bearer maintenance distinct, leases, reprise, supervision/poller durable, arrêt/drain, métriques sans secrets. | Budget initial0. Futur premier lot proposé :10 ticks max/concurrence1/10min, types de tâches et effets explicitement autorisés ; ne pas lancer `--once` en prétendant obtenir une supervision. Nettoyage/rotation restent fermés. |
| Multi-agence | Préparer agence B, comptes existants contrôlés, owner/signer/membre limité/non-membre, jeux de données synthétiques et scopes distincts. | Création agence B et affectations précises demandent accord ; aucun nouveau Auth implicite. Métadonnées postgres/D2 synthétique ne remplacent pas les vrais JWT. |

Correspondances gateways conservées :

| DB app_private | Variable serveur consommée |
|---|---|
| a1_gateway_key | CONTRATPRO_AGENCY_OPERATIONS_SECRET |
| document_renderer_key | CONTRATPRO_DOCUMENT_RENDERER_SECRET |
| signing_gateway_key | CONTRATPRO_SIGNING_SECRET |
| delivery_gateway_key | CONTRATPRO_DELIVERY_GATEWAY_SECRET |
| sheets_gateway_key | CONTRATPRO_SHEETS_GATEWAY_SECRET |
| billing_gateway_key | Aucune variable consommée actuellement ; ne pas en inventer |
| maintenance_key | CONTRATPRO_MAINTENANCE_GATEWAY_SECRET |

Les quatre clés auxiliaires existantes sont delivery encryption/derivation, Sheets encryption et maintenance bearer. Les clés de gateway ne sont ni les credentials SMTP/OAuth, ni une autorité Storage. Réutiliser les noms exacts de `c1-environment-configuration-matrix.md` / `c2-deployment-configuration.md` ; aucune valeur de secret dans les preuves publiques.

### Préparation locale gateways, sans preuve fraîche ni requête réelle

Le nouvel adaptateur réutilise le validateur JWT existant, avec rôle authenticated et issuer/audience/subject/expiration contrôlés, mais **sans** demander AAL2. Il exige un session_id UUID, une adresse confirmée, un Admin différent du fondateur, une réponse réelle `contratpro_platform_email_status` vérifiée/platformReady/non expirée et une relecture SQL de cette **même** session avec mapping actif/éligibilité/email courant/Auth session encore valide. Retour interne subject/session/expiration uniquement, jamais à journaliser publiquement. Erreurs brutes SDK/SQL masquées. Le transport optionnel ne permet que GET user/JWKS et POST du statut en lecture seule : pas OTP, verify, MFA ou écriture ; origine/méthode/budget/délai/redirect vérifiés.

Le même module prépare `currentGatewayBaseline` : transaction READ ONLY bornée et ROLLBACK des composants existants,30 versions horodatées exactes (31e version refusée), résolution canonique du fondateur/agence, cinq habilitations/owner, absence d'abonnement/trial, sept gateways vides et absence d'ancien ciphertext. Le garde d'historique29 versions courtes n'est plus réutilisé dans ce contrôle actuel. Les cas de drift sont testés sans SQL réel.

**Intégration actuelle :** ce module est désormais branché au seul point privé `stage-e-provision-current.ps1/.mjs`. Il n'acquiert ni n'exporte un JWT du navigateur : le SDK authentifie sa propre session mot de passe/Email OTP, puis la revalide avant la transaction. TLS/runtime/ACL/consommation exclusive/délais/coffre/postchecks/fermetures sont reliés et testés hors ligne. Les anciens V2/Hybrid ne doivent toujours pas être exécutés.87 tests Node PASS :28 du garde/baseline,31 du séquenceur et28 régressions des primitives/workflow historique. Le résultat synthétique ne vaut ni succès des mutations distantes ni permission de créer les clés sans confirmation propriétaire. Aucun paquet de récupération supplémentaire par module ; un seul point consolidé de setup privé.

### Préparation DOCX : confinement de processus, pas isolation du réseau propriétaire

Le validateur existant `documents/uploads.ts` est réutilisé : inflation ZIP bornée, types et chemins stricts, macros/objets embarqués/relations externes/DDE et XML dangereux refusés. Les ressources FR/AR synthétiques restent disponibles. Ces filtres sont nécessaires mais ne constituent pas une sandbox du convertisseur. Aucun binaire, profil système, ACL, réseau ou environnement actif modifié.

Piste native Windows à qualifier : **AppContainer sans capability réseau, de préférence LPAC si compatible, et Job Object** pour le groupe de processus. AppContainer restreint les ressources selon ses droits ; Job Object contrôle le groupe, les limites et l'arrêt, mais ne fournit pas à lui seul l'isolation réseau/fichiers. C'est une architecture candidate, pas la preuve que LibreOffice fonctionne ainsi sur cette machine. [Isolation AppContainer](https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation), [lancement et droits](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer), [Job Objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects).

Le launcher devra créer le processus suspendu, l'affecter au job sans breakaway avant exécution, borner mémoire totale512Mio (`JOB_OBJECT_LIMIT_JOB_MEMORY`)/processus64/CPU et temps **mural**30s/concurrence1, tuer le job à fermeture/timeout (`KILL_ON_JOB_CLOSE` et deadline du launcher, pas seulement temps CPU) et vérifier qu'aucun enfant ne reste. Une Job Object sans AppContainer ne sera pas un fallback. Environnement du worker construit explicitement sans credentials/tokens/variables application ; cela ne doit jamais effacer/contourner un preload ou une protection imposée au launcher. Aucun accès accordé à .env, coffre, home/documents, autres travaux ou credentials ; les droits effectifs doivent être testés, pas supposés absents avec le seul nom AppContainer. Ressources lecture/exécution minimales : binaires/DLL/polices qualifiés ; input immuable ; output et profil utilisateur LibreOffice uniques par job sous ACL privée, PDF10Mio maximum et diagnostic64Kio maximum. Pas de profil LibreOffice partagé, de lecture de document depuis une URL ou de mise à jour automatique.

Préconditions restantes regroupées : chemin/version/hash/licence du LibreOffice existant ou autorisation d'installation s'il manque ; licence/chemin/hash des polices et compatibilité FR/AR ; implémentation puis qualification locale du launcher AppContainer/Job. Les chemins standards vérifiés antérieurement n'avaient pas fourni soffice ; aucune nouvelle recherche générale n'est lancée. Pour Linux futur : backend de confinement natif à qualifier séparément, mêmes propriétés, aucune utilisation du VPS production dans ce lot. Pas de nouvelle VM/Docker ni de désactivation des interfaces hôtes.

Acceptation à préparer/exécuter seulement sous autorisation dédiée : convertir les sources FR/AR ; prouver le refus TCP externe/LAN/loopback et des fichiers leurres hors workspace sans utiliser de vraies données ; macros/liens/archives malformées refusés ; dépassements mémoire/temps/CPU/sortie et interruption tuent tout le job ; aucun reparse point/symlink accepté en input/output, PDF borné et validé avant publication, aucun process/profil partagé entre jobs, aucun secret dans logs/PDF. La qualification doit mesurer les ressources et vérifier l'arrêt réel, pas se contenter d'un booléen `sandboxed=true`. Conserver les fichiers d'évidence ; aucun nettoyage réel autorisé ici. **DOCX natif reste NO-GO tant que ces garanties ne sont pas démontrées** ; PDF et tous les autres préparatifs indépendants peuvent avancer.

## 4. Ordre après préparation, sans trial prématuré

1. Habilitations ciblées et postcheck indépendant **PASS propriétaire, clôturés**. Aucun nouveau contrôle manuel ou rejeu.
2. Fenêtre privée unique catalogue+gateways ci-dessus, après confirmation des effets ; en parallèle terminer qualification/raccordement DOCX, licences/assets, Storage, origine HTTPSdev, Email métier/OAuth, fixtures et budgets. Aucun envoi métier ni synchronisation réelle.
3. Vérifier le reçu réel et conserver le coffre/runtime privés sans les charger dans le serveur actif. Figer le profil des flags et toutes les preuves de ressources avant arrêt.
4. Après accord d'arrêt : **une compilation finale et un redémarrage standalone groupés**, ressources statiques, écoute loopback et origine/callbacks approuvés. Préserver les secrets serveur hors client ; diagnostic E1 désactivé. Les gates ne remplacent pas les conditions de sécurité/entitlements.
5. Vérifier le catalogue exact dans l'UI plateforme lorsque son gate est activé ; **ne pas recréer** celui déjà acquitté par le séquenceur. Ne pas archiver/modifier un catalogue divergent. Aucun ancien opérateur AAL2.
6. Quand toutes les ressources du profil sont réellement prêtes et après accord explicite de consommation des14jours, le **fondateur** utilise la RPC/UI abonnement normale avec billing.manage et le plan choisi. Vérifier une attribution/un trial_history, dates14jours, quota sans remise à zéro, audit/reçu et agence exacte. Pas d'INSERT direct dans subscriptions/usage.
7. Le fondateur effectue la désignation explicite du signataire via A1 normal, après entitlement actif. Vérifier seule adhésion choisie habilitée, rôle owner conservé et autre agence refusée. Aucun changement automatique de signataire.
8. Campagne réelle par tranche verticale : Clients/conducteurs→Véhicules→locations/ledger→modèles/clauses/champs/preview→confirmation/génération→agence puis client typed/drawn→preuves/PDF final→archives. Puis intégrations autorisées et tests négatifs/concurrents. Pas de rebuild par module.

Profil proposé, jamais affecté à l'environnement dans cette préparation : suffixes `CONTRATPRO_*_VERIFIED` réels CLIENTS, VEHICLES, RENTALS, DOCUMENTS, SIGNING, DELIVERY, SHEETS, BILLING, A1–A5 selon leurs dépendances ; RESEND seulement avec budget et configuration validés. AUTH_ACCESS/CANONICAL_PROVISIONING/AGENCY_WRITES conservent leurs contrats. Archives dépend de RENTALS/A4 et des prérequis documentaires/facturation réels de son parcours. A5 ne démarre aucun worker par sa simple activation. STORAGE_CLEANUP et les paiements commerciaux restent fermés ; Google Auth optionnel n'est pas Google Sheets. Les défauts locaux C01–C04 déjà corrigés restent acquis.

## 5. Campagne intégrale conservée, aucune clôture par metadata

Référence complète : [E1–E11](stage-e-managed-acceptance-plan.md), [P0–P12](mvp-scope-reconciliation.md), [plan MVP](mvp-completion-plan.md). Aucun module ci-dessous n'est supprimé si sa configuration manque : il reste BLOCKED avec raison.

| Ensemble | Obligations restantes |
|---|---|
| E1/E2 et P1/P2 | Logout/refresh/expiry/révocation/invalid JWT/protected routes ; inscription/confirmation/consentements réels (approvedLegalRelease actuellement null), récupération de mot de passe NOT TESTED avant production ; onboarding drafts/idempotence/équipe/invitations/dernier owner/contexte/paramètres/branding. Accès Admin actuel PASS ne ferme pas ces tests. |
| E3/E4 et P3/P5 | Clients + conducteurs principaux/additionnels, véhicules/disponibilités/archivage ; brouillon/confirm/départ/prolongation/retour/annulation ; lieux/dates/numérotation ; avances/paiements partiels/contrepassations/solde, cautions et historique immuable. Paiements locatifs distincts du paiement SaaS. |
| E5/E6 et P4/P6 | PDF et DOCX, bibliothèque/version/default/archive, clauses/annexes/champs/custom/mappings/zones, preview fraîche, rendus FR/AR, Storage privé ; agence avant client, typed/drawn, consentement, empreintes/preuves immuables, expiry/révocation/replay/finalisation et PDF final/export dossier. Signature avancée externe facultative séparée ; aucune prétention de signature qualifiée. |
| E7/E8 et P7/P8 | Email réel/webhooks/ambiguïté/recovery, WhatsApp manuel/code séparé, rappels automatiques et livraison finale ; OAuth Sheets chiffré/révocable, création puis même ligne lors de chaque changement, tri/formules/absence/duplicats/concurrence/quota/reprise. |
| E9/E10 et P9/P11/P12 | Archives/recherche/pages/historiques ; catalogue technique, trial et quotas/concurrence ; supervision/leases/stop-drain/reprise/alertes. Paiement commercial, tarification, fiscal/legal finaux restent explicitement différés avant lancement, pas convertis en PASS ni supprimés. |
| E11 et P10/P11 | Vrais JWT et RLS multi-agences, owner limité à son agence, non-membre/révocation/sessions invalides, API/RPC/Storage directs, CSRF/redirect/tampering/replay et secret-free logs ; audit du redesign V4.1, dashboard authentifié, FR/AR/RTL/mobile/desktop/clavier/accessibilité/réduction mouvement. |
| Production | Backup/restauration/managed recovery restent obligatoires avant production malgré leur report accepté pour ce développement. VPS production exclu, aucun nouveau B2/network/VM/Docker. Hébergement/TLS/supervision/rotation/monitoring/pilote/legal/commercial et autorisation de déploiement toujours ouverts. |

## Vérification locale de cette mise à jour

Tests isolés `stage-e-founder-sql.test.ts` + `platform-email-bootstrap-readonly.test.ts` : **9 PASS**, parser SQL, limites/read-only/rollback, histoire horodatée tirée de0029, mutation limitée identique à la source, preuve Email OTP réelle et postcheck indépendant. Le parser ne constitue pas une exécution PL/pgSQL/catalogue sur le managed target. Aucun test natif, SQL ou appel distant exécuté. L'agent n'a pas vérifié visuellement le dashboard ; preuve du propriétaire explicitement distinguée.

Contrôles d'intégrité locaux PASS : Hybrid69 bindings (`05ac41fb…c64f`), ProvisionV2/36 (`a8297910…ba1f`), OperationalV1/21 (`2c095c86…2f1d`), dont PasswordV1/50 transitivement vérifiés par Hybrid. Aucun fichier de ces paquets régénéré/modifié. ESLint du nouveau test et whitespace `git diff --check` PASS. Pas de nouvelle compilation de production ni de tests natifs déjà clos.

Deux tests de release SQL Editor V3 PASS supplémentaires : intégrité des sources/dérivés/précédente release/postchecks et parsing/read-only, sans exécuter SQL. Les16 migrations déjà réussies ne sont pas rejouées.

Suivi après retour réel du precheck :56 tests Node (28 nouvel adaptateur/baseline,28 primitives et workflow historique) et27 tests web ciblés SQL/documents PASS ; syntaxe Node et intégrité Hybrid69/V2/36/Password50 PASS. Les tests de conversion emploient des subprocess simulés ; aucun LibreOffice/Docker lancé ni confinement OS accepté. Pas de nouveau build ni modification de l'application active, aucune clé ou mutation distante. Mutation founder/postcheck restent aux mêmes SHA-256 que ci-dessus.
