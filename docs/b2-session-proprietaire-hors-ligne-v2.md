# Session B2 V2 hors ligne — guide propriétaire à conserver localement

2026-11-29 UTC. **Préparation uniquement. Aucune coupure ni restauration n'est
autorisée par la rédaction de ce guide.** Il faut autoriser séparément la fenêtre
de coupure réversible et l'unique exécution native décrite ci-dessous. Les trois
approbations du profil sont également des décisions personnelles, jamais précochées.
Stage A, B1 et V4 Review restent clos. Stage D reste BLOCKED, même après un futur
succès limité B2. Ne pas relancer Compile, Review, les captures ou la sauvegarde.

## Compatibilité runtime V2 — seule modification de périmètre

Le paquet V2 accepte uniquement NODE_OPTIONS absent, vide/blanc, ou la valeur
exacte `--dns-result-order=ipv4first`. Il ne modifie jamais cette variable, ni
Windows, ni la stratégie d'exécution. Espaces autour de cette option, options
mélangées, préchargements, loaders, instrumentation et débogage sont refusés.
Ne pas ajouter d'arguments Node au lanceur. Les anciennes versions restent inchangées.

Profil déjà dérivé hors ligne dans `b2-integrated-profile-v2-3eccae8d7d99478dbaf3a509392cb511` ; runtime futur
exclusif `b2-integrated-runtime-v2-d74adbe14cc74e8c88b9cee9e5da588a`. Ne pas relancer Compile. L'équivalence
sémantique avec le profil V1 est vérifiée, avec seulement packageHash et les deux
liens de provenance V1 différents. SQL compilés, TOC et schéma sont identiques.
Les trois approbations doivent porter sur les nouvelles empreintes ci-dessous.
Un ancien plan réseau reste une preuve à conserver ; ne pas le modifier ou le
réutiliser avec V2. Préparer un plan distinct pour V2 seulement après autorisation.

Pour le contrôle actuel, exécuter uniquement Check et Preflight sans options
d'approbation dans B. Ne lancer aucune commande réseau de A ni Restore maintenant.
Les blocs réseau/Restore plus bas restent conditionnels à leurs autorisations
séparées ; ce correctif runtime ne les autorise pas.

Contrôle V2 du 29 novembre : Check/Compile hors ligne réussis. Preflight sans
approbations valide le runtime et les empreintes, puis retourne ready=false :
isolement réseau et trois décisions propriétaire encore requis. RAM disponible
2 675 843 072 octets, disque 29 460 594 688 octets, port libre, destination absente.
Ces valeurs fluctuent ; les seuils restent inchangés. Les nombres d'interfaces et
d'adresses mentionnés plus bas sont l'inventaire historique, pas une nouvelle cible
de désactivation. Le nouveau préflight observe 12 enregistrements non-loopback.

## Parcours minimal

1. Enregistrer ce guide, préparer deux consoles locales indépendantes et effectuer
   la revue privée. Décider séparément des trois approbations.
2. Sauvegarder son travail et libérer de la RAM. Préparer puis conserver l'état
   réseau et sa remise en état **avant** toute coupure.
3. Après autorisation réseau explicite : couper uniquement les interfaces du plan
   figé. La session Codex peut disparaître ; les deux consoles locales restent.
4. Exécuter le préflight approuvé. Continuer uniquement avec ready=true.
5. Après autorisation native explicite : une commande Restore, qui inclut les
   contrôles, le démarrage local, la restauration, l'acceptation et l'arrêt vérifié.
6. Constater l'arrêt de PostgreSQL B2, puis remettre uniquement les interfaces
   initialement actives du plan en service. Garder toutes les preuves, même en échec.

## 1 — Préparer les consoles et la revue privée, avant de se déconnecter

Être physiquement devant le PC. Ne pas faire cette opération depuis RDP, SSH ou
Tailscale. Ouvrir depuis le menu Démarrer deux consoles **PowerShell7+ locales**,
indépendantes du terminal Codex/VS Code : **A**, administrateur sous le même compte
Windows lenovo pour le réseau ; **B**, non élevée, privée et non transcrite, pour B2.
Ne pas donner les privilèges administrateur au serveur pour résoudre un refus réseau.
Si le même compte ne peut pas ouvrir A avec les droits nécessaires, arrêter et
faire autoriser cette intervention précisément ; ne pas changer les ACL des preuves.
Dans A, ce contrôle lecture seule doit retourner True :

```powershell
([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
```

Ne pas changer la stratégie d'exécution ou supprimer des protections NODE_OPTIONS. Si une
politique refuse une commande, conserver le message exact et arrêter, sans contournement.
Ne pas fermer ces consoles ni mettre le PC en veille pendant la session.

Dans B :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference = 'Stop'
$hashPaquetB2 = '9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1'
$hashProfilB2 = '80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4'
$lanceurB2 = '.\scripts\b2-integrated-restore-v2\session.ps1'
& $lanceurB2 -Action Check -PackageSha256 $hashPaquetB2
if ($LASTEXITCODE -ne 0) { throw 'Intégrité refusée : ne pas poursuivre' }
$liensB2 = Get-Content -LiteralPath '.\scripts\b2-integrated-restore-v2\bindings.json' -Raw | ConvertFrom-Json
$dossierProfilB2 = Join-Path $liensB2.capture $liensB2.profileDirectoryName
$fichierProfilB2 = Join-Path $dossierProfilB2 'profile.private.json'
if ((Get-FileHash -LiteralPath $fichierProfilB2 -Algorithm SHA256).Hash.ToLowerInvariant() -cne $hashProfilB2) { throw 'Profil différent' }
$profilLuB2 = Get-Content -LiteralPath $fichierProfilB2 -Raw | ConvertFrom-Json
$recuProfilB2 = Get-Content -LiteralPath (Join-Path $dossierProfilB2 'review-receipt.json') -Raw | ConvertFrom-Json
$profilLuB2 | Select-Object scope,sourceProfileSha256,destination,archiveSha256,quarantineSha256,nativeOwnerApprovals,nativePrivacy,providerBoundary,managedRecoveryBlockers | ConvertTo-Json -Depth 8
$profilLuB2.roles | Select-Object rolname,rolsuper,rolcanlogin,rolinherit,rolcreaterole,rolcreatedb,rolreplication,rolbypassrls | Format-Table
$profilLuB2.memberships | Format-Table role,member,grantor,admin,inherit,set
```

Ne rien copier dans le chat ou un service en ligne. Ouvrir **localement dans le
Bloc-notes**, depuis l'Explorateur, ces fichiers du dossier imprimé par
`$dossierProfilB2` :

- `profile.private.json` : périmètre, provenance,25 rôles/28 appartenances,54
  manifestes privés, Auth2, Storage0/0,13 versions, journal et séquence ; limites
  `nativePrivacy`, `providerBoundary`, `managedRecoveryBlockers`.
- `compiled-roles.sql` : rôle de contrôle local, attributs source, deux appartenances
  ETL supplémentaires, options/grantors exacts ; réconciliation strictement bornée
  des trois appartenances pg_monitor initiales ; paramètres connus et logging NONE.
  Aucun mot de passe PostgreSQL source n'est copié. Les rôles puissants sont ceux
  du clone local neuf, jamais une autorisation à les créer dans Supabase.
- `compiled-schemas.sql` : schémas/propriétaires et destination dédiée ; aucun accès
  à une base EtsyHunter/TrendPebble. Seuls les binaires existants sont réutilisés.
- `source-schema.stdout` et `restore.toc` : objets archivés conservés, propriétaires,
  grants/RLS/policies/triggers et fonctions Storage ; six helpers provider inchangés
  et absence de création des six event triggers globaux non archivés. La TOC ne
  filtre que les entrées SCHEMA explicitement recréées, pas les objets de sécurité.
- `review-receipt.json` : empreintes des deux SQL compilés, du schéma et de la TOC,
  liens vers le profil V4 et la capture de rôles. Le préflight revérifie aussi la
  dérivation déterministe, les ACL privées et toutes les empreintes d'entrée.

Pour contrôler les deux SQL compilés, toujours dans B :

```powershell
if ((Get-FileHash -LiteralPath (Join-Path $dossierProfilB2 'compiled-roles.sql') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $recuProfilB2.rolesSqlSha256) { throw 'SQL rôles différent' }
if ((Get-FileHash -LiteralPath (Join-Path $dossierProfilB2 'compiled-schemas.sql') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $recuProfilB2.schemasSqlSha256) { throw 'SQL schémas différent' }
& $lanceurB2 -Action Preflight -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2
```

### Les trois décisions exactes

| Option à ajouter personnellement | Déclaration et conséquence |
|---|---|
| `-ConfirmPrivateSemanticReview` | **« J'ai revu et accepté localement le profil 80aa351e…8551d4 et les SQL liés au paquet9bf47554…addce1, leur portée et leurs effets dans le seul cluster neuf B2. »** Accepte le modèle technique examiné ; un hash correct seul ne suffit pas. Si un point n'est pas compris/validé, ne pas approuver : demander une revue locale compétente de ce point précis. |
| `-AcceptLimitedRelationalProof` | **« J'accepte une preuve de restauration des objets/données archivés, avec leurs contrats privés de préservation et de sécurité, limitée au PostgreSQL natif local. »** Elle ne reproduit ni les27 objets Realtime non archivés, ni les six hooks globaux, ni les services GoTrue/Auth, Storage/API, PostgREST/GraphQL/Realtime. Un compte Auth restauré en table n'est pas une preuve de connexion/MFA/session fonctionnelle. Aucune garantie de reprise Supabase managée, migration distante, fidélité globale ou mise en production n'en découle. |
| `-AcceptNativeLoggingBoundary` | **« J'accepte que le clone impose log_statement=none pour sa confidentialité, avec la différence source explicitement documentée. »** La valeur source de supabase_admin.log_statement est inconnue ; son audit SQL n'est pas reconstitué et l'équivalence complète des réglages source n'est pas affirmée. Les validations, erreurs privées, reçus et contrôles restent actifs. Ce n'est ni une valeur source inventée, ni une désactivation des garde-fous. |

Ces déclarations sont liées à **ces deux empreintes exactes**. Tout changement de
profil/paquet annule leur portée. Le guide n'ajoute aucune option automatiquement.
Une réponse négative à l'une des trois signifie arrêt avant restauration.

## 2 — RAM et état réseau réversible

Votre résultat2,003,292,160 octets est sous2,147,483,648 (2GiB). Enregistrer son
travail et fermer **normalement, à son choix**, les applications non nécessaires,
notamment les grosses fenêtres navigateur/IDE/Codex après avoir sauvegardé ce guide.
Conserver A/B. Ne pas tuer de processus ou arrêter de service inconnu. Viser environ
3GiB libres pour les fluctuations ; le seuil obligatoire reste2GiB, sans changement.

Dans B, lecture seule :

```powershell
[pscustomobject]@{
  RAMDisponibleOctets = [long](Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory * 1024
  MinimumRAMOctets = 2147483648
  DisqueDisponibleOctets = [IO.DriveInfo]::new('C:\').AvailableFreeSpace
  MinimumDisqueOctets = 10737418240
}
```

Inventaire observé : Wi-Fi6 est physique ; Tailscale, vEthernet(WSL) et
vEthernet(Default Switch) sont virtuels et portent les adresses actives de la garde
Node. Windows conserve aussi des enregistrements pour Ethernet déconnecté,
Bluetooth et Wi-Fi Direct. IPv4 et IPv6 sont des **adresses d'une interface**, pas
des cartes distinctes.14 enregistrements non-loopback Windows ne signifient pas14
cartes ; la garde Node en observe7 sur les interfaces actives. Les miniports WAN
et vSwitch sans adresse ne doivent pas être désactivés aveuglément par un wildcard.
Ne pas désactiver le protocole IPv6, modifier IP/DNS/routes, pare-feu ou configuration
Hyper-V. Une coupure Wi-Fi seule ne satisfait pas la garde des interfaces virtuelles.

Dans A, **après Check réussi dans B**, préparer l'état local avant toute coupure :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference = 'Stop'
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
. '.\scripts\same-project-upgrade-v2\filesystem.ps1'
$racineReseauB2 = 'C:\Users\lenovo\AppData\Local\ContratPro-B2-offline-session'
Assert-NoLinks $racineReseauB2
if ($null -eq (Get-PrivateEntry -Path $racineReseauB2 -AllowMissing)) {
  New-Item -ItemType Directory -Path $racineReseauB2 -ErrorAction Stop | Out-Null
  Set-PrivateAcl $racineReseauB2
}
Assert-PrivateAcl $racineReseauB2
$idReseauB2 = [Guid]::NewGuid().ToString('N')
$dossierReseauB2 = Join-Path $racineReseauB2 $idReseauB2
New-Item -ItemType Directory -Path $dossierReseauB2 -ErrorAction Stop | Out-Null
Set-PrivateAcl $dossierReseauB2
$adressesB2 = @(Get-NetIPAddress -ErrorAction Stop | Where-Object { -not [Net.IPAddress]::IsLoopback([Net.IPAddress]$_.IPAddress) })
$inventaireB2 = @(Get-NetAdapter -IncludeHidden -ErrorAction Stop | ForEach-Object {
  $carteB2 = $_
  [pscustomobject]@{
    Guid = ([guid]$carteB2.InterfaceGuid).ToString('D'); Nom = $carteB2.Name
    Description = $carteB2.InterfaceDescription; Index = $carteB2.ifIndex
    AdminInitial = [int]$carteB2.AdminStatus; Type = [int]$carteB2.InterfaceType
    Physique = [bool]$carteB2.HardwareInterface; Virtuelle = [bool]$carteB2.Virtual
    IPv4 = @($adressesB2 | Where-Object { $_.InterfaceIndex -eq $carteB2.ifIndex -and $_.AddressFamily -eq 'IPv4' }).Count
    IPv6 = @($adressesB2 | Where-Object { $_.InterfaceIndex -eq $carteB2.ifIndex -and $_.AddressFamily -eq 'IPv6' }).Count
  }
})
if (@($adressesB2 | Where-Object { $_.InterfaceIndex -notin $inventaireB2.Index }).Count) { throw 'Interface IP sans fiche : isolement non établi' }
$ciblesB2 = @($inventaireB2 | Where-Object { $_.AdminInitial -eq 1 -and $_.Type -ne 24 -and ($_.Physique -or $_.IPv4 -gt 0 -or $_.IPv6 -gt 0) })
if ($ciblesB2.Count -eq 0) { throw 'Aucune cible : revoir le plan, ne pas deviner' }
$etatReseauB2 = [ordered]@{
  Version = 1; Id = $idReseauB2; Machine = $env:COMPUTERNAME; Sid = $sid.Value
  Paquet = '9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1'
  Profil = '80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4'
  Inventaire = $inventaireB2; Cibles = $ciblesB2
}
$fichierEtatB2 = Join-Path $dossierReseauB2 'avant.json'
$fluxB2 = [IO.File]::Open($fichierEtatB2,[IO.FileMode]::CreateNew)
try { $octetsB2 = [Text.UTF8Encoding]::new($false).GetBytes(($etatReseauB2 | ConvertTo-Json -Depth 6)); $fluxB2.Write($octetsB2,0,$octetsB2.Length) } finally { $fluxB2.Dispose() }
$hashEtatB2 = (Get-FileHash -LiteralPath $fichierEtatB2 -Algorithm SHA256).Hash.ToLowerInvariant()
$fluxB2 = [IO.File]::Open((Join-Path $dossierReseauB2 'avant.sha256'),[IO.FileMode]::CreateNew)
try { $octetsB2 = [Text.UTF8Encoding]::new($false).GetBytes($hashEtatB2); $fluxB2.Write($octetsB2,0,$octetsB2.Length) } finally { $fluxB2.Dispose() }
$ciblesB2 | Format-Table Guid,Nom,Description,AdminInitial,Physique,Virtuelle,IPv4,IPv6
Write-Host "DOSSIER DE SECOURS À NOTER HORS DU CHAT : $dossierReseauB2"
Write-Host "EMPREINTE À NOTER : $hashEtatB2"
```

**Noter le dossier et l'empreinte sur papier ou dans un fichier local déjà ouvert.**
Vérifier les cibles une par une et lire le bloc de remise en réseau ci-dessous
avant de continuer. Ce plan choisit les cartes physiques initialement activées et
les interfaces virtuelles portant des adresses ; il exclut la boucle locale et
les cartes initialement désactivées. Il ne garantit pas qu'un pilote virtuel accepte
la désactivation : tout refus impose l'abandon et la remise en état, sans workaround.
Avant coupure, l'autorisation étroite et la politique doivent permettre **à la fois**
Disable-NetAdapter et Enable-NetAdapter pour ces GUID et cette seule fenêtre. Ne
pas couper si le chemin de réactivation n'est pas disponible/autorisé.

## 3 — Charger le plan et préparer la remise en réseau, avant coupure

Ce bloc est réutilisable dans A après interruption/redémarrage. Il n'a besoin ni
de Codex, ni de PostgreSQL, ni des données du paquet pour remettre les cartes en
état. Utiliser le **même compte administrateur local**. Il vérifie le chemin privé,
les ACL, le hash, la machine, le SID et les GUID ; aucune interface n'est choisie
par nom ou wildcard. Ne pas sélectionner automatiquement « le dernier dossier ».

```powershell
$ErrorActionPreference = 'Stop'
$dossierReseauB2 = Read-Host 'Dossier de secours EXACT noté avant coupure'
$dossierReseauB2 = [IO.Path]::GetFullPath($dossierReseauB2)
$racineReseauB2 = 'C:\Users\lenovo\AppData\Local\ContratPro-B2-offline-session'
if ([IO.Path]::GetDirectoryName($dossierReseauB2) -cne $racineReseauB2 -or [IO.Path]::GetFileName($dossierReseauB2) -cnotmatch '^[a-f0-9]{32}$') { throw 'Chemin hors périmètre' }
$sidReseauB2 = [Security.Principal.WindowsIdentity]::GetCurrent().User
$curseurB2 = $dossierReseauB2
while ($curseurB2) {
  if ((Get-Item -LiteralPath $curseurB2 -Force -ErrorAction Stop).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Lien interdit' }
  $curseurB2 = [IO.Path]::GetDirectoryName($curseurB2)
}
$aclReseauB2 = Get-Acl -LiteralPath $dossierReseauB2 -ErrorAction Stop
$reglesB2 = @($aclReseauB2.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
if (-not $aclReseauB2.AreAccessRulesProtected -or $aclReseauB2.GetOwner([Security.Principal.SecurityIdentifier]).Value -cne $sidReseauB2.Value -or $reglesB2.Count -ne 2) { throw 'ACL du plan non privées' }
foreach ($regleB2 in $reglesB2) {
  if ($regleB2.IsInherited -or $regleB2.AccessControlType -ne 'Allow' -or $regleB2.IdentityReference.Value -notin @($sidReseauB2.Value,'S-1-5-18') -or $regleB2.FileSystemRights -ne 'FullControl' -or $regleB2.InheritanceFlags -ne 'ContainerInherit,ObjectInherit' -or $regleB2.PropagationFlags -ne 'None') { throw 'ACL du plan différentes' }
}
if (@($reglesB2.IdentityReference.Value | Sort-Object -Unique).Count -ne 2) { throw 'Identités ACL ambiguës' }
$fichierEtatB2 = Join-Path $dossierReseauB2 'avant.json'
foreach ($fichierB2 in @($fichierEtatB2,(Join-Path $dossierReseauB2 'avant.sha256'))) {
  if ((Get-Item -LiteralPath $fichierB2 -Force -ErrorAction Stop).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Fichier lié interdit' }
}
$hashEtatB2 = (Get-Content -LiteralPath (Join-Path $dossierReseauB2 'avant.sha256') -Raw).Trim()
if ($hashEtatB2 -cnotmatch '^[a-f0-9]{64}$' -or (Get-FileHash -LiteralPath $fichierEtatB2 -Algorithm SHA256).Hash.ToLowerInvariant() -cne $hashEtatB2) { throw 'État réseau altéré' }
$planReseauB2 = Get-Content -LiteralPath $fichierEtatB2 -Raw | ConvertFrom-Json
if ($planReseauB2.Version -ne 1 -or $planReseauB2.Id -cne [IO.Path]::GetFileName($dossierReseauB2) -or $planReseauB2.Machine -cne $env:COMPUTERNAME -or $planReseauB2.Sid -cne $sidReseauB2.Value) { throw "Plan d'une autre session/machine/utilisateur" }
if ($planReseauB2.Paquet -cne '9bf4755406f68a9d44825c90891f9ac9a6cfed583318588d84e5cdc019addce1' -or $planReseauB2.Profil -cne '80aa351ec1749dbc48bfa1339046f7c1b666eb7b1cb19cafad9c9ea5a28551d4') { throw 'Liaison B2 différente' }
if (@($planReseauB2.Cibles).Count -eq 0 -or @($planReseauB2.Cibles.Guid | Sort-Object -Unique).Count -ne @($planReseauB2.Cibles).Count) { throw 'Cibles ambiguës' }
foreach ($cibleB2 in $planReseauB2.Cibles) {
  $initialeB2 = @($planReseauB2.Inventaire | Where-Object Guid -CEQ $cibleB2.Guid)
  if ($initialeB2.Count -ne 1 -or $initialeB2[0].AdminInitial -ne 1 -or $cibleB2.AdminInitial -ne 1 -or $cibleB2.Type -eq 24 -or $initialeB2[0].Description -cne $cibleB2.Description) { throw 'Cible non initialement activée' }
}
function Trouver-CarteB2([string]$GuidB2,[string]$DescriptionB2) {
  $correspondancesB2 = @(Get-NetAdapter -IncludeHidden -ErrorAction Stop | Where-Object { ([guid]$_.InterfaceGuid).ToString('D') -ceq $GuidB2 })
  if ($correspondancesB2.Count -ne 1 -or $correspondancesB2[0].InterfaceDescription -cne $DescriptionB2 -or [int]$correspondancesB2[0].InterfaceType -eq 24) { throw "Interface différente/absente : $GuidB2" }
  return $correspondancesB2[0]
}
```

Le hash est aussi à comparer à l'empreinte notée séparément. Si le plan est perdu,
altéré ou la machine/le GUID différent, ne pas deviner d'autres interfaces. Ouvrir
localement les Connexions réseau (`ncpa.cpl` via Exécuter) et faire intervenir
l'administrateur avec la fiche conservée ; pas de modification de pilote/registre.
Cette assistance GUI n'est pas un contournement d'un refus de politique : un tel
refus exige son autorisation précise avant toute action équivalente.

## 4 — Coupure autorisée puis préflight approuvé

**À exécuter seulement après autorisation explicite de la fenêtre réseau** et après
lecture du bloc de reconnexion. Aucun serveur B2 n'est encore lancé. Dans A :

```powershell
$jetonIsolementB2 = 'ISOLER-B2-' + $planReseauB2.Id
if ((Read-Host "Confirmer le plan examiné en tapant $jetonIsolementB2") -cne $jetonIsolementB2) { throw 'Coupure non approuvée' }
try {
  foreach ($cibleB2 in $planReseauB2.Cibles) {
    if ([int](Trouver-CarteB2 $cibleB2.Guid $cibleB2.Description).AdminStatus -ne 1) { throw 'État modifié depuis le plan : annuler avant coupure' }
  }
  foreach ($cibleB2 in @($planReseauB2.Cibles | Sort-Object Physique)) {
    $carteB2 = Trouver-CarteB2 $cibleB2.Guid $cibleB2.Description
    if ([int]$carteB2.AdminStatus -eq 1) { $carteB2 | Disable-NetAdapter -Confirm:$true -ErrorAction Stop }
    if ([int](Trouver-CarteB2 $cibleB2.Guid $cibleB2.Description).AdminStatus -ne 2) { throw 'Désactivation non confirmée' }
  }
} catch {
  Write-Host 'Coupure partielle : NE PAS lancer B2. Passer immédiatement à la remise en réseau (§6).'
  throw
}
```

Ne pas brancher un nouveau périphérique réseau, réactiver un VPN/partage/WSL ou
laisser un autre outil réactiver une interface pendant l'exécution. Tout retour
d'interface externe bloque la garde ; ne jamais la forcer. En cas de refus d'un
pilote virtuel, ne pas stopper de service ou contourner ses droits : abandonner.

Dans B, **uniquement si les trois déclarations du §1 sont personnellement acceptées**,
saisir la ligne complète ci-dessous. Sinon garder les options absentes et arrêter.

```powershell
& $lanceurB2 -Action Preflight -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2 -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof -AcceptNativeLoggingBoundary
```

Exiger **ready=true**, **nativeNetworkIsolated=true**, blockers vide, RAM≥2GiB,
disque≥10GiB, portAvailable=true et destinationAbsent=true. Le nombre Windows
d'enregistrements d'adresses peut inclure des adresses persistantes sur des cartes
désactivées : ne pas les supprimer. La garde native active fait foi. Si un contrôle
échoue, aucune initialisation n'a lieu ; remettre le réseau en état sans baisser
les seuils. Aucun mot de passe, Internet, Supabase ou contact Codex n'est nécessaire.

## 5 — Une exécution native, puis preuve d'arrêt

**Après autorisation explicite de cette seule exécution native** et tous les contrôles
verts, dans B :

```powershell
& $lanceurB2 -Action Restore -PackageSha256 $hashPaquetB2 -ReviewedProfileSha256 $hashProfilB2 -ConfirmPrivateTerminal -ConfirmPrivateSemanticReview -AcceptLimitedRelationalProof -AcceptNativeLoggingBoundary
```

Jeton : **`B2-INTEGRATED-ARCHIVE-ONLY-LOGGING-NONE-54339`**.
Ne pas fermer B, déconnecter la session Windows, mettre en veille ou reconnecter le
réseau avant arrêt confirmé. Pas de mot de passe source/backup à saisir. Un secret
local neuf est généré pour le clone TLS/SCRAM127.0.0.1:54339. Le processus et les
preuves dépendent seulement des fichiers locaux épinglés, pas du chat.

Le lanceur contrôle à nouveau les entrées/approbations/isolation/ressources,
prépare un runtime séparé, initialise un cluster neuf, lance le serveur, restaure
et vérifie les contrats, puis arrête dans finally. Bornes existantes :20min de
session autorisée,10min maximum d'une restauration, délais clients et surveillance
réseau/disque. Ne pas passer par un contournement de politique/Start-Process non
autorisé pour éviter une limite du wrapper. Si une politique/limite locale refuse
cette durée, ne pas commencer ou réessayer : conserver le refus exact.

Vérifier le résultat final **LIMITED_NATIVE_RELATIONAL_RESTORE_PASSED** ET la preuve
d'arrêt, pas seulement le retour de PowerShell. Dans B :

```powershell
& $lanceurB2 -Action Status -PackageSha256 $hashPaquetB2
$dossierRuntimeB2 = Join-Path $liensB2.capture $liensB2.reviewDirectoryName
$arretB2 = Get-Content -LiteralPath (Join-Path $dossierRuntimeB2 'shutdown.json') -Raw | ConvertFrom-Json
if ($arretB2.status -cne 'OWNED_SERVER_AND_CHILDREN_STOPPED' -or $arretB2.packageHash -cne $hashPaquetB2) { throw 'Arrêt non confirmé' }
Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -eq 54339
```

Status doit indiquer STOPPED/recordedPid0/owned vide ; aucune écoute54339 ne doit
subsister. Le résultat garde managedRecoveryProven=false/Stage D=BLOCKED.

## 6 — Remise en réseau et interruptions

**Ne reconnecter qu'après arrêt B2 confirmé, ou si B2 n'a jamais été lancé.**
La restauration des interfaces est incluse dans l'autorisation réseau à obtenir,
même si B2 échoue. Dans A, avec le plan du §3 chargé :

```powershell
$jetonRetourB2 = 'RECONNECTER-B2-' + $planReseauB2.Id
if ((Read-Host "Confirmer B2 arrêté/non lancé et taper $jetonRetourB2") -cne $jetonRetourB2) { throw 'Reconnexion non approuvée' }
$erreursRetourB2 = [Collections.Generic.List[string]]::new()
foreach ($cibleB2 in @($planReseauB2.Cibles | Sort-Object Physique -Descending)) {
  try {
    $carteB2 = Trouver-CarteB2 $cibleB2.Guid $cibleB2.Description
    if ([int]$carteB2.AdminStatus -eq 2) { $carteB2 | Enable-NetAdapter -Confirm:$true -ErrorAction Stop }
    $verifieeB2 = Trouver-CarteB2 $cibleB2.Guid $cibleB2.Description
    if ([int]$verifieeB2.AdminStatus -ne 1) { throw 'Activation non confirmée' }
  } catch { $erreursRetourB2.Add($cibleB2.Guid + ' : ' + $_.Exception.Message) }
}
Get-NetAdapter -IncludeHidden | Select-Object Name,InterfaceGuid,Status,AdminStatus
$erreursRetourB2
if ($erreursRetourB2.Count) { Write-Host 'Remise en réseau INCOMPLÈTE : vérifier les GUID signalés, sans toucher aux autres interfaces.' }
```

Les physiques reviennent avant les virtuelles ; les interfaces déjà actives ne sont
pas modifiées. Seules les cibles **initialement administrativement Up** sont
réactivées, jamais Teredo/kernel/miniports initialement Down ni une nouvelle carte.
Le bloc continue les autres cartes si une virtuelle manque, pour ne pas empêcher
le retour du Wi-Fi. Les IP DHCP peuvent changer ; on ne rejoue ni IP, DNS, route,
liaison IPv6, pare-feu ou switch Hyper-V. Si un client VPN demande une reconnexion,
la faire ensuite normalement dans son interface. Aucun fichier de preuve n'est effacé.

| Incident | Conduite exacte |
|---|---|
| Coupure partielle/contrôle RAM ou isolation refusé avant Restore | Aucun serveur B2 n'a été lancé. Recharger le plan au besoin et exécuter la reconnexion. Ne pas relancer Compile ou modifier la garde. |
| Restore échoue mais arrêt automatique confirmé | Conserver tous les fichiers/erreurs ; reconnecter. Pas de retry/reset/suppression du cluster partiel. |
| B est interrompu, Ctrl+C, console fermée ou timeout | finally n'est pas garanti après interruption dure. Dans une nouvelle console7 locale du même compte, remettre les variables du §1, lire Status. Si un serveur B2 correspondant exactement est encore actif et qu'aucun arrêt n'a déjà été tenté, utiliser Stop ci-dessous ; attendre l'arrêt avant reconnexion. |
| Un arrêt a commencé mais reste non confirmé, marqueur pgctl-stop déjà présent, PID/chemin différents, contrôle d'intégrité refusé | Ne pas réessayer aveuglément Stop/Restore, ne pas tuer un PID deviné, ne pas contourner les reçus exclusifs. Garder hors ligne si un serveur B2 peut encore tourner ; une récupération d'arrêt précisément bornée devra être autorisée après inspection locale. Cela n'est pas un succès B2. |
| Panne/reboot | Le paquet n'enregistre pas de service PostgreSQL B2. Ne pas le redémarrer. Recharger le plan local du §3. Un état RUNNING/pidfile peut être périmé : vérifier les processus/port localement ci-dessous, pas seulement state.json ; reconnecter seulement si l'absence du serveur B2 est établie. Garder les données et reçus pour diagnostic, sans retry. |

Arrêt propriétaire normal, **une fois, seulement si son identité est confirmée** :

```powershell
& $lanceurB2 -Action Status -PackageSha256 $hashPaquetB2
& $lanceurB2 -Action Stop -PackageSha256 $hashPaquetB2
# Jeton : B2-STOP-OWNED-54339
```

Le lanceur vérifie exécutable, -D, port, PID et instant de démarrage ; il ne doit
jamais signaler une base EtsyHunter/autre. Après panne, si Status refuse un état
périmé, ce contrôle **lecture seule** dans A aide à constater l'absence, sans réparer
l'état ou tuer quoi que ce soit :

```powershell
$donneesB2 = 'C:/Users/lenovo/AppData/Local/ContratPro-B2-restore/pg17-54339/data'
$motifDonneesB2 = '(?:^|\s)-D\s+"?' + [regex]::Escape($donneesB2) + '"?(?:\s|$)'
$processusPgB2 = @(Get-CimInstance Win32_Process -Filter "Name = 'postgres.exe'" -ErrorAction Stop)
if (@($processusPgB2 | Where-Object { -not $_.CommandLine }).Count) { throw 'Identités PostgreSQL illisibles : absence non prouvée' }
$serveursB2 = @($processusPgB2 | Where-Object { $_.CommandLine.Replace('\','/') -match $motifDonneesB2 })
$ecoutesB2 = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -eq 54339)
$serveursB2 | Select-Object ProcessId,ParentProcessId
$ecoutesB2 | Select-Object LocalPort,OwningProcess
```

Si une ligne subsiste ou si l'identité/les enfants restent incertains, ne pas conclure
à l'arrêt. Aucun signal à un processus inconnu. Si le PC a redémarré, qu'aucun
processus B2 ni écoute54339 n'existe et qu'aucun enfant identifié du serveur n'est
restant, la reconnexion réseau est possible ; ce n'est pas une preuve d'arrêt propre
ou de restauration réussie. Le plan avant.json suffit même si une coupure a eu lieu
entre la désactivation d'une carte et tout journal ultérieur : on réactive seulement
les cibles initialement Up, pas une liste de changements potentiellement incomplète.

## Vérification de préparation et limites

Les13 blocs PowerShell de ce nouveau guide ont été analysés syntaxiquement, sans
exécuter leur contenu. Paquet/profil inchangés et empreintes recontrôlées ; signatures locales NetAdapter
InputObject/Confirm disponibles ; inventaire physique/virtuel/IPv4/IPv6 lu. La chaîne
Check → Preflight → RuntimeCheck → PrepareRuntime → Initialize → PgCtlStart →
Restore/acceptation → finally/Stop → reçus finaux est présente et ses dépendances
épinglées sont locales. Node/PowerShell/PostgreSQL, modules déjà installés, fichiers
d'archives/quarantaine/manifeste/profil et CA locaux n'ont pas besoin d'Internet ;
aucun npm install, téléchargement, source .env ou appel Supabase n'est prévu.

Les10 tests offline/mock du batch précédent sont conservés ; ils ne remplacent
pas une exécution native. Aucun test de désactivation/réactivation, démarrage,
restauration, SQL ou interruption réelle n'a été effectué pendant cette préparation
car interdit. Le pilote d'une carte peut refuser une opération : dans ce cas abandon
et retour à l'état initial. Une interruption dure ne bénéficie d'aucune promesse
d'arrêt automatique ; la procédure de secours est obligatoire.

**Décisions restantes :** trois approbations privées liées aux empreintes ; fenêtre
réseau réversible et interruption des usages réseau du PC ; autorisation de
l'exécution native unique après ready=true. Aucun choix n'est fait à votre place.
Une preuve native limitée, même réussie, ne résout ni les garanties Supabase
managées, ni le contrat de reprise pris en charge, ni Stage D. Les preuves originales,
les16 candidats, le périmètre MVP et les décisions commerciales/juridiques différées
restent intacts.
