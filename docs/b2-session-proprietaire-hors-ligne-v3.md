# B2 — runbook réseau V3 et session propriétaire hors ligne

2026-11-29 UTC. **Préparation et tests hors ligne uniquement. Stage D BLOCKED.**
Ce document remplace seulement la procédure réseau V2. Il ne constitue pas une
autorisation de coupure, de démarrage PostgreSQL ou de Restore. Aucune de ces
actions n'a été exécutée pendant sa préparation. Sauvegarder ce guide localement
avant une future coupure ; aucune étape ne dépend d'Internet ou de Codex.

Le propriétaire confirme le retour administratif des **7/7** interfaces de l'ancien
plan. Cet incident est clos pour cet état administratif, pas pour tous les usages
fonctionnels. Conserver sans modification le dossier V2
`C:\Users\lenovo\AppData\Local\ContratPro-B2-offline-session\da94110a0b5b4df0b07c2b03c1f65113`
et son empreinte `d069966b182eb0a3488efac306ddb678f3e45a4d0b3f0f5dac045232cf4b28c3`.
Le V3 n'adapte pas rétroactivement ce plan et ne le réutilise pas pour une coupure.

## Contrats inchangés et nouvelle reprise

| Élément | Liaison exacte |
|---|---|
| Paquet de restauration B2 intégré **V2 inchangé** | `9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1` |
| Profil B2 **inchangé** | `80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4` |
| Manifeste **réseau seulement V3** | `14812df990b4223fa4c7b55270cad0e07f545ed13cb59d7ba85f088aeb33c85b` |

La reprise réactive les physiques avant les virtuelles. Chaque identité doit
correspondre au GUID original, à l'InstanceId PnP Windows exact (comparaison
ordinale insensible à la casse), à la description et aux attributs physique/virtuel
figés. Une interface absente ou PnP non présente reste **en attente**, jamais
« restaurée ». Un autre GUID avec le même nom ou le même PnP n'est pas substitué.
Ambiguïté, identité différente, erreur d'activation ou problème PnP inattendu : arrêt
des nouvelles actions et conservation de l'état partiel.

Budget global de reprise : **120 secondes**, **61 lectures du moteur au maximum**,
attente de **2 secondes** entre observations en attente. Les relectures d'identité
avant activation sont aussi soumises à cette horloge. Les confirmations pendant
la reprise consomment ce budget. Une activation par interface au maximum ; après
sa demande, seule l'observation est répétée. À l'échéance, aucune nouvelle activation
n'est engagée. Un appel Windows/driver déjà en cours peut déborder : il n'est ni tué
ni forcé. Une politique imposant une durée incompatible doit être résolue par une
autorisation bornée avant exécution, jamais par détachement ou contournement.

Le paquet B2 garde ses seuils **2 GiB de RAM disponible /10 GiB de disque**,
TLS/SCRAM, loopback127.0.0.1:54339, absence d'interfaces externes actives et toutes
ses limites, permissions et preuves privées. Viser3 GiB de RAM libre pour la marge.
NODE_OPTIONS n'est jamais modifié ; B2 V2 garde son exception DNS exacte seulement.
Stage A/B1/V4 et D2 synthétique restent clos ; ne relancer ni Compile ni capture.

## 1. Consoles locales et contrôle du code — avant toute coupure

Être devant le PC, hors RDP/SSH/Tailscale. Ouvrir deux consoles PowerShell7 du
**même compte lenovo** depuis Windows : **A administrateur**, **B normale privée,
non transcrite**, indépendantes de Codex/VS Code. Sauvegarder le travail et ce guide.
Ne modifier aucune stratégie d'exécution, variable d'environnement, ACL de preuves,
configuration IP/DNS/IPv6, pilote, service, pare-feu ou Hyper-V pour passer un refus.

Dans **A**, lecture seule et variables de session :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference = 'Stop'
$hashReseauB2 = '14812df990b4223fa4c7b55270cad0e07f545ed13cb59d7ba85f088aeb33c85b'
$reseauB2 = '.\scripts\b2-network-runbook-v3\session.ps1'
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Même compte, console A élevée requise' }
& $reseauB2 -Action Check -NetworkManifestSha256 $hashReseauB2
```

Dans **B**, l'ancien paquet validé reste le seul lanceur natif :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference = 'Stop'
$hashPaquetB2 = '9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1'
$hashProfilB2 = '80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4'
$lanceurB2 = '.\scripts\b2-integrated-restore-v2\session.ps1'
& $lanceurB2 -Action Check -PackageSha256 $hashPaquetB2
if ($LASTEXITCODE -ne 0) { throw 'Intégrité refusée' }
$liensB2 = Get-Content -LiteralPath '.\scripts\b2-integrated-restore-v2\bindings.json' -Raw | ConvertFrom-Json
$dossierProfilB2 = Join-Path $liensB2.capture $liensB2.profileDirectoryName
if ((Get-FileHash -LiteralPath (Join-Path $dossierProfilB2 'profile.private.json') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $hashProfilB2) { throw 'Profil différent' }
$recuProfilB2 = Get-Content -LiteralPath (Join-Path $dossierProfilB2 'review-receipt.json') -Raw | ConvertFrom-Json
if ((Get-FileHash -LiteralPath (Join-Path $dossierProfilB2 'compiled-roles.sql') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $recuProfilB2.rolesSqlSha256) { throw 'SQL rôles différent' }
if ((Get-FileHash -LiteralPath (Join-Path $dossierProfilB2 'compiled-schemas.sql') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $recuProfilB2.schemasSqlSha256) { throw 'SQL schémas différent' }
& $lanceurB2 -Action Preflight -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2
```

Revoir **en privé seulement** les six fichiers du profil déjà dérivé :
`profile.private.json`, `compiled-roles.sql`, `compiled-schemas.sql`,
`source-schema.stdout`, `restore.toc`, `review-receipt.json`. Ne rien transmettre
dans le chat. Le profil conserve25 rôles/28 appartenances,54 manifestes, Auth2,
Storage0/0,13 versions, journal et séquence. Les SQL générés ne sont pas à exécuter
manuellement. Les six helpers provider et objets archivés gardent leurs définitions.

Les trois décisions personnelles restent liées à ces empreintes exactes :

| Option, à saisir seulement si personnellement acceptée | Déclaration |
|---|---|
| `-ConfirmPrivateSemanticReview` | « J'ai revu et accepté ce profil exact, sa provenance, ses rôles, grants, propriétaires, SQL et effets dans le seul clone local neuf B2. » Un hash conforme seul ne prouve pas cette revue. |
| `-AcceptLimitedRelationalProof` | « J'accepte une preuve relationnelle limitée aux données/objets archivés sur PostgreSQL natif. » Elle ne reproduit pas27 objets Realtime non archivés, six hooks globaux, ni GoTrue/Auth, Storage/API, PostgREST/GraphQL/Realtime. Préserver les lignes Auth ne prouve pas connexion, MFA ou sessions fonctionnelles. Aucune reprise Supabase managée ni migration distante n'en découle. |
| `-AcceptNativeLoggingBoundary` | « J'accepte log_statement=none sur le clone privé et la différence source documentée. » Le réglage source de supabase_admin est inconnu ; son audit SQL n'est pas reconstitué. Les validations, erreurs privées et reçus restent actifs. |

Aucune approbation n'est précochée par ce guide. Si un point reste incompris,
ne pas ajouter l'option ; faire examiner ce point précis. La mémoire/disque,
le port libre et la destination neuve sont recontrôlés par B2 avant toute création.

## 2. Nouveau plan réseau privé V3 — uniquement après autorisation de la fenêtre

Cette étape future enregistre l'état courant local ; elle ne répète aucune capture
Supabase. Faire autoriser **coupure et reconnexion**, ces seules identités et cette
fenêtre, avant de couper. Si le chemin de réactivation n'est pas permis, ne pas
commencer. Dans **A**, après Check réussi dans les deux consoles :

```powershell
& $reseauB2 -Action Plan -NetworkManifestSha256 $hashReseauB2
# Jeton : PREPARER-PLAN-RESEAU-B2-V3
```

Le script affiche les GUID/PnP et crée un nouveau dossier sous
`C:\Users\lenovo\AppData\Local\ContratPro-B2-offline-session-v3\<guid>` :
ACL propriétaire/SYSTEM, avant.json et son hash exclusifs. Il n'écrit rien dans le
plan V2 ou les preuves B2. Noter le chemin et le SHA-256 **sur papier ou dans un
fichier local déjà ouvert** ; ne pas choisir automatiquement « le dernier dossier ».
Examiner les cibles, physiques/virtuelles, et leurs identités. Une adresse IPv4 et
une adresse IPv6 ne représentent pas deux cartes. Les miniports/interfaces sans
adresse ne sont pas désactivés aveuglément ; une nouvelle interface non couverte
doit faire interrompre la préparation ou échouer le vrai préflight natif, sans
extension automatique du plan. Une cible sans identité PnP vérifiable bloque Plan.

Dans **A**, chargement explicite pour cette session ou après interruption :

```powershell
$dossierReseauB2 = Read-Host 'Chemin EXACT du nouveau dossier V3 noté'
$hashPlanB2 = Read-Host 'SHA-256 EXACT du plan V3 noté séparément'
& $reseauB2 -Action Inspect -NetworkManifestSha256 $hashReseauB2 -PlanDirectory $dossierReseauB2 -PlanSha256 $hashPlanB2
```

Inspect lit seulement le réseau et valide le plan : chemin, absence de liens,
ACL, hash, SID/machine, manifeste et avant-état. Chaque cible doit afficher
`Conforme=True` avant une nouvelle coupure. Le V3 refuse un ancien plan V2.

## 3. Coupure autorisée puis préflight dans B

Avant ce bloc, lire §5/§6 et garder les deux consoles ouvertes. Aucune session B2
ne doit déjà tourner. Pour l'état courant, B2 n'ayant jamais été lancé, utiliser
le drapeau véridique `-ServerNeverStarted` ; il exige aussi destination absente,
aucun processus du chemin B2 et aucun listener54339.

Dans **A**, seulement après autorisation réseau explicite :

```powershell
& $reseauB2 -Action Isolate -NetworkManifestSha256 $hashReseauB2 -PlanDirectory $dossierReseauB2 -PlanSha256 $hashPlanB2 -ServerNeverStarted
# Jeton : ISOLER-B2-V3-<Id du plan>
```

Les confirmations de désactivation s'affichent par interface liée à son GUID/PnP,
sans wildcard ; les virtuelles précèdent les physiques lors de la coupure. Une
identité absente/différente avant une action arrête la coupure. Si une carte
disparaît ensuite ou une commande échoue, **ne pas démarrer B2** : utiliser §5 avec
la frontière « jamais démarré ». Le marqueur exclusif interdit de répéter Isolate
avec ce plan. Le statut de demandes terminées n'est pas une preuve d'isolement.

Dans **B**, seulement si les trois déclarations du §1 sont réellement acceptées :

```powershell
& $lanceurB2 -Action Preflight -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2 -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof -AcceptNativeLoggingBoundary
```

Exiger `ready=true`, `nativeNetworkIsolated=true`, blockers vide, RAM≥2 GiB,
disque≥10 GiB, port libre et destination absente. Le comptage Windows peut inclure
des adresses persistantes : ne pas les supprimer. La garde native inchangée fait
foi. Tout échec implique retour à §5, sans init ni changement de seuil. Ne pas
brancher de nouvel adaptateur ou réactiver VPN/partage/WSL pendant la fenêtre.

## 4. Une restauration B2 — autorisation native séparée obligatoire

Ce bloc est une instruction future conditionnelle, **non autorisée dans ce batch**.
Dans **B**, uniquement après autorisation de cette unique exécution et préflight
entièrement vert :

```powershell
& $lanceurB2 -Action Restore -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2 -ConfirmPrivateTerminal -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof -AcceptNativeLoggingBoundary
# Jeton : B2-INTEGRATED-ARCHIVE-ONLY-LOGGING-NONE-54339
```

Le lanceur V2 réalise son cycle validé : contrôles, runtime exclusif, init du
cluster neuf dédié, TLS/SCRAM, restore/acceptation et arrêt propriétaire. Pas de
mot de passe source ni de nouvelle décryption à fournir. Ses bornes20 min/10 min,
ses contrôles réseau/disque et son arrêt restent inchangés. Ne pas fermer B,
mettre en veille ou reconnecter le réseau avant l'arrêt prouvé. Si l'outil autorisé
refuse sa durée, ne pas contourner sa politique avec un lancement détaché.

Après retour dans **B**, vérifier le résultat ET l'arrêt :

```powershell
& $lanceurB2 -Action Status -PackageSha256 $hashPaquetB2
$runtimeB2 = Join-Path $liensB2.capture $liensB2.reviewDirectoryName
$arretB2 = Get-Content -LiteralPath (Join-Path $runtimeB2 'shutdown.json') -Raw | ConvertFrom-Json
if ($arretB2.status -cne 'OWNED_SERVER_AND_CHILDREN_STOPPED' -or $arretB2.packageHash -cne $hashPaquetB2) { throw 'Arrêt non confirmé : ne pas reconnecter' }
Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -EQ 54339
```

Exiger STOPPED/recordedPid0, aucun serveur propriétaire et aucune écoute54339.
Un échec B2 suivi d'un arrêt prouvé permet la reconnexion, **pas un retry Restore**.
Un succès limité natif conserve managedRecoveryProven=false et Stage D BLOCKED.

## 5. Reconnexion V3 — physiques puis virtuelles, sans Internet ni Codex

**Choisir un seul des deux blocs suivants selon les faits, pas selon la facilité.**
Ils requièrent la reconnexion incluse dans l'autorisation réseau. Le script vérifie
PID/chemin et port avant la reprise et avant chaque activation.

Dans **A**, si B2 n'a jamais été démarré et que la destination reste absente :

```powershell
& $reseauB2 -Action Recover -NetworkManifestSha256 $hashReseauB2 -PlanDirectory $dossierReseauB2 -PlanSha256 $hashPlanB2 -ServerNeverStarted
```

Dans **A**, après un vrai cycle B2 et son arrêt vérifié :

```powershell
& $reseauB2 -Action Recover -NetworkManifestSha256 $hashReseauB2 -PlanDirectory $dossierReseauB2 -PlanSha256 $hashPlanB2 -VerifiedStopped
```

Le jeton initial est `RECONNECTER-B2-V3-<Id du plan>`. Pour chaque cible encore
désactivée, une question montre l'identité précise : taper **OUI** seulement pour
celle-ci. Le script relit ensuite GUID/PnP/état et échéance avant activation. Le
cmdlet final n'ajoute pas un second prompt après ces vérifications ; il ne reçoit
jamais un wildcard. Aucune autre carte n'est activée. Une cible déjà conforme ne
reçoit aucune commande d'activation.

Les physiques sont toutes traitées avant les virtuelles. Après retour du Wi-Fi,
une interface Wi-Fi Direct peut rester en attente : le moteur relit sans rescan,
sans démarrer de hotspot/Miracast/service, et sans renvoyer Enable. Il conserve
chaque intention dans un nouveau journal privé `recovery-<guid>` exclusif sous le
plan V3. Les journaux précédents ne sont jamais réutilisés/écrasés. Un résultat
INCOMPLETE conserve le succès partiel ; il ne déclenche aucune nouvelle reprise.

Un résultat `ADMINISTRATIVE_RECOVERY_COMPLETE_FUNCTIONAL_UNVERIFIED` signifie
seulement que **toutes les cibles originales** ont été retrouvées, avec identité
conforme, état administratif Up et PnP présent/sans problème, dans la vérification
finale. Contrôler encore dans **A**, lecture seule :

```powershell
& $reseauB2 -Action Inspect -NetworkManifestSha256 $hashReseauB2 -PlanDirectory $dossierReseauB2 -PlanSha256 $hashPlanB2
Get-NetConnectionProfile | Select-Object InterfaceIndex,IPv4Connectivity,IPv6Connectivity
```

**Trois bilans distincts à consigner localement** :

- **Connectivité récupérée** : constat propriétaire sur le Wi-Fi/LAN/VPN déjà
  utilisé. Les états Windows ci-dessus sont des indices, pas un test universel.
- **État administratif récupéré** : chaque cible originale conforme ; jamais
  conclure7/7 si une carte est absente, remplacée, ambiguë ou encore désactivée.
- **Fonctionnement récupéré** : vérifier personnellement les usages précédemment
  nécessaires, sans activer de nouveau service. Un Up ne prouve pas Wi-Fi Direct,
  Miracast, Bluetooth, VPN ou Hyper-V fonctionnels. Sinon noter **NON ÉVALUÉ**.

Ne pas copier ces informations privées dans le chat. Ni le moteur ni ses tests
ne déclarent automatiquement la connectivité ou le fonctionnement rétablis.

## 6. Incident, délai dépassé, interruption ou redémarrage

| Situation | Action hors ligne |
|---|---|
| Coupure partielle ou préflight refusé, B2 jamais lancé | Garder le plan et les marqueurs ; §5 « jamais démarré » rétablit les seules identités prévues. Aucun retry Isolate. |
| Carte virtuelle absente après retour des physiques | Attendre seulement le budget du moteur. Ne pas démarrer de partage/hotspot, scanner/réinstaller PnP ni choisir un autre GUID. |
| Délai/61 lectures épuisés, erreur d'activation ou identité ambiguë | Arrêter les nouvelles actions. Garder plan/journal et connectivité déjà retrouvée. Inspect est autorisé en lecture seule ; ne pas effacer les marqueurs ni relancer Recover en boucle. Une nouvelle reprise manuelle exige revue du résultat et autorisation précise, distincte ; elle aura un nouveau journal et de nouvelles confirmations. |
| Nouveau GUID, même nom/#12 ou même InstanceId PnP | Ne pas le substituer. Faire examiner cette identité par un administrateur local avant toute autorisation de changement. Aucun reset ou modification de pilote/registre/service/pare-feu/Hyper-V. |
| Console A interrompue | Ne pas déduire une activation d'un simple marqueur ENABLE_REQUESTED_ONCE. Rouvrir A localement avec le même compte, recharger les variables du §1 puis le chemin/hash du §2 ; Inspect d'abord. Sans résultat final, une nouvelle action doit être explicitement revue/autorisée. |
| Console B fermée, Ctrl+C, timeout ou échec d'arrêt | finally peut ne pas avoir fini. Ne pas reconnecter tant qu'un serveur B2 pourrait tourner. Recharger B puis Status ; si identité propriétaire exactement vérifiée et aucun arrêt déjà tenté, utiliser le Stop propriétaire ci-dessous. Un refus/arrêt non confirmé nécessite une récupération d'arrêt bornée distincte, pas un PID deviné. |
| Panne/reboot | Aucun service B2 n'est créé. Ne pas le redémarrer. Recharger le plan V3 explicitement, lire les journaux et constater processus/port. Un ancien state/pidfile ne prouve pas un serveur actif. Si le reçu d'arrêt manque, ne pas utiliser un faux -ServerNeverStarted : faire autoriser la vérification/récupération d'arrêt spécifique. |
| Plan perdu, empreinte/ACL/manifeste différents, accès refusé | Aucune modification ou substitution de preuve. Utiliser la copie locale/papier et demander l'intervention précisément bornée d'un administrateur. Un refus de politique ne se contourne ni via GUI ni via un autre shell. |

Arrêt B2 propriétaire, dans **B**, uniquement sous son autorisation et si aucune
tentative d'arrêt n'a déjà commencé :

```powershell
& $lanceurB2 -Action Status -PackageSha256 $hashPaquetB2
& $lanceurB2 -Action Stop -PackageSha256 $hashPaquetB2
# Jeton : B2-STOP-OWNED-54339
```

Ne pas toucher une autre installation/base PostgreSQL, le cluster D2 conservé ou
un PID deviné. Ne supprimer aucune donnée/preuve. Les cas non couverts restent
bloqués jusqu'à une action explicitement autorisée. Une reprise administrative
réussie n'autorise ni restauration, ni migration managée, ni Stage D.
