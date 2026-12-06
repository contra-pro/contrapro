# ContratPro — autorité plateforme, séquence propriétaire en lecture seule

Résultats reçus2026-11-30 : les deux contrôles réels sont terminés, ne pas les rejouer. Assess receipt/exit vérifiés localement (hash V2/status/code0/stderr0) ; SQL metadata propriétaire : candidat Auth1/nonfondateur/membership0, identités/mappings/facteurs0, aucun orphan, JWT aal2 non prouvé. Le propriétaire a créé manuellement le compte dédié, option B, sans action de l'agent. [Prochaine fenêtre groupée et mutations à autoriser](stage-e-provision-owner-window.md). Le texte procédural ci-dessous est conservé comme historique ; aucune autorisation de MFA/bootstrap/Run n'est déduite des résultats.

2026-11-30 UTC. **Check PowerShell→Node PASS selon le résultat propriétaire** : EXECUTABLE_PACKAGE_VERIFIED_NO_CONNECTION, projet gllsiklbvqpxzucvkehw. Le script PowerShell a été chargé/parsé et sa branche Check exécutée avec succès. Ne pas répéter l'ancien parsing AST bloqué côté agent. Cette preuve ne couvre pas encore Prepare/ACL, la saisie privée STDIN, la connexion SQL ou le JWT/MFA. Aucun succès distant ou secret transporté ne peut être déduit de Check.

Le propriétaire demande maintenant les contrôles réels en lecture seule ; la procédure ci-dessous les regroupe. **Aucune mutation n'est autorisée implicitement** : ni facteur MFA, mapping plateforme, secret de gateway, abonnement, droit, compte ou flag. Aucun appel distant par l'agent. Le paquet V2 reste inchangé, SHAa8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f/36 bindings.

## 1. Prepare puis Assess, dans le terminal propriétaire privé

Ne pas utiliser le terminal qui maintient le serveur actif. Conserver les policies et NODE_OPTIONS existants ; aucune suppression/override/transcription. Route liée : session pooler aws-0-eu-west-1.pooler.supabase.com:5432, basepostgres/loginpostgres.gllsiklbvqpxzucvkehw, CA et Node épinglés dans V2, TLS avec vérification hostname/CA. Le login SQL reste administratif, pas least-privilege. Les switches ci-dessous signifient confirmation réelle de ces bindings, pas contournement d'un refus. Aucun nouveau téléchargement de certificat demandé si les bindings existants n'ont pas changé.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
$paquetE='a8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f'
$operateurE='C:\Users\lenovo\contratpro\scripts\stage-e-provision-v2\operator.ps1'

$preparationE = & $operateurE -Action Prepare -PackageSha256 $paquetE -PrivateTerminal
$resultatPreparationE = $preparationE | ConvertFrom-Json
if($resultatPreparationE.status -cne 'PRIVATE_ATTEMPT_PREPARED_NO_CONNECTION'){throw 'Prepare non validé; arrêter'}
$tentativeE = $resultatPreparationE.capture
Write-Output $preparationE

& $operateurE -Action Assess -PackageSha256 $paquetE -CaptureDirectory $tentativeE `
    -PrivateTerminal -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged -AuthorizeRemoteRead
```

Confirmation exacte : **E2-ASSESS-REAL-AUTHORITY-READONLY**. Puis saisir uniquement le mot de passe SQL dans l'invite masquée. Il ne sera ni demandé ici ni passé dans les arguments/env. Assess ne demande pas de mot de passe Auth/TOTP et ne génère pas de clés. Il vérifie cible/fondateur uniques et compte les chaînes billing_admin_subjects→admin_identities active dans une transaction REPEATABLE READ READ ONLY, suivie de ROLLBACK ; timeouts SQL5s/lock1s/idle30s, connect/query10s et fenêtre15min. Les SET LOCAL de protection des logs ne changent pas durablement les paramètres du projet.

Résultat attendu après succès réel : AUTHORITY_ASSESSED_NO_MUTATION, ownerTargetResolved=true, activeAdminMappings entier, adminAal2Verified=false, requiresBootstrap booléen. Garder le chemin de tentative, receipt.json et operator-exit.json ; ne pas partager le contenu brut des autres fichiers. Arrêt au premier échec, pas de retry/réutilisation de dossier. Si une policy refuse l'exécution, conserver la commande bloquée, aucun allow/bypass/détachement.

**Interprétation limitée** : requiresBootstrap=true signifie seulement « zéro chaîne active dans ce comptage ». Ce n'est ni une autorisation ni une preuve d'absence de mappings désactivés/orphelins. requiresBootstrap=false ne prouve ni que le compte choisi est le bon ni qu'un JWT aal2 peut être obtenu. Ne jamais lancer BootstrapAdmin ou Run comme simple sonde : ils peuvent écrire.

## 2. Même intervention : mapping du compte candidat et métadonnées MFA

Complément ciblé au manque d'Assess : une seule requête JSON, sans nouvel opérateur ni changement de V2. Fichier `scripts/stage-e-authority-readonly-v1/authority-readonly.sql`, SHA-256 **fda4d3367dce14c75d43dffdd1792617a86f7ed201a41300bc2f5d5c6162ccb6**. Quatre tests hors ligne PASS : syntaxe PostgreSQL, transaction/bornes, absence de DML/sorties sensibles et substitution UUID ; aucun SQL exécuté par l'agent.

Choisir **privément** un compte Auth existant contrôlé, distinct du fondateur et sans membership actif d'agence. Retrouver seulement son UUID dans les informations de ce compte au Dashboard ; ne pas envoyer UUID/e-mail/mot de passe/TOTP ici. Pas de nouveau compte, login, MFA ou récupération à cette étape. Si aucun compte indépendant disponible, arrêter et déclarer ce blocage.

Dans le même terminal privé, préparer uniquement la copie paramétrée de la requête :

```powershell
$requeteE='C:\Users\lenovo\contratpro\scripts\stage-e-authority-readonly-v1\authority-readonly.sql'
$shaRequeteE='fda4d3367dce14c75d43dffdd1792617a86f7ed201a41300bc2f5d5c6162ccb6'
if((Get-FileHash -LiteralPath $requeteE -Algorithm SHA256).Hash.ToLowerInvariant() -cne $shaRequeteE){throw 'Hash SQL différent; arrêter'}
$texteE=Get-Content -LiteralPath $requeteE -Raw
$marqueurE='NULL::uuid /* OWNER_AUTH_SUBJECT */'
if($texteE.IndexOf($marqueurE) -lt 0 -or $texteE.IndexOf($marqueurE) -ne $texteE.LastIndexOf($marqueurE)){throw 'Marqueur SQL inattendu; arrêter'}
$saisieUuidE=Read-Host 'UUID Auth existant du candidat indépendant (jamais mot de passe ni jeton)'
$uuidCandidatE=[guid]::Empty
if(-not [guid]::TryParse($saisieUuidE,[ref]$uuidCandidatE) -or $uuidCandidatE -eq [guid]::Empty){throw 'UUID valide requis; arrêter'}
$texteE=$texteE.Replace($marqueurE,("'"+$uuidCandidatE.ToString('D')+"'::uuid /* OWNER_AUTH_SUBJECT */"))
Set-Clipboard -Value $texteE
```

Ouvrir le SQL Editor du **projet gllsiklbvqpxzucvkehw**, coller cette copie et l'exécuter une seule fois. Le fichier épinglé reste inchangé ; seul l'UUID canonique est substitué dans la copie privée. Le presse-papiers contient du SQL et cet identifiant, **jamais un secret/token**. Ne pas y copier les credentials. Ne pas modifier les autres lignes. Si une relation/permission/colonne diffère, arrêter sans GRANT, adaptation distante ou retry. Aucune supposition de compatibilité managed MFA à partir du seul fixture synthétique : le contrat source des colonnes utilisées est [la migration Auth officielle](https://github.com/supabase/auth/blob/master/migrations/20221003041349_add_mfa_schema.up.sql), toute divergence cible reste un échec explicite.

La requête est REPEATABLE READ READ ONLY avec5s/1s/idle30s et ROLLBACK final. Elle retourne un seul `authority_readiness` : booleans et comptes de mappings/identités/adhésions/facteurs, sans e-mails, noms, UUID, mots de passe, secrets TOTP, QR, sessions, refresh/access tokens ni définition privée. Le rôle/base/version contrôlés ne constituent pas une preuve cryptographique du projet dans SQL Editor : la sélection du projet exact demeure obligatoire. Les deux lectures sont des snapshots séparés ; les counts actifs doivent concorder, sinon stop pour drift, pas fusion trompeuse.

## 3. Décision groupée après les deux résultats

Prérequis communs : binding_matches=true, candidate_selected=true, target_agency_count=1, candidate_auth_user_count=1, candidate_is_test_founder=false, candidate_active_agency_membership_count=0. Un seul candidat humain contrôlé, aucun droit owner global.

| Résultat | Conclusion autorisée | Intervention suivante à autoriser ensemble si pertinente |
|---|---|---|
| candidate_active_mapping_count=1, active_mapping_without_auth_count=0, verified_totp=1 | Mapping actif du candidat et facteur TOTP vérifié établis par métadonnées ; bootstrap inutile pour ce compte | Vraie authentification/challenge et provisioning Run borné, avec ses mutations explicitement autorisées |
| Mapping actif du candidat mais factor_count=0 | Administrateur structurel existant, MFA requis | EnrollAdminTotp sur ce compte existant (création facteur/révocation des autres sessions à accepter), puis Run ; pas de bootstrap de mapping |
| all_mapping_count=0 ET platform_identity_count=0 | Aucune identité/mapping plateforme observés ; bootstrap indépendant nécessaire pour utiliser ce parcours | Auth/MFA du candidat, BootstrapAdmin explicite, puis Run ; aucune création Auth |
| active_mapping_count>0 mais candidate_active_mapping_count=0 | Un autre sujet a une chaîne active ; ce candidat n'est pas prouvé administrateur | Identifier privément le vrai compte contrôlé ; ne pas créer un second admin par défaut |
| Mappings désactivés, identité sans mapping, chaîne sans Auth, count actif divergent, ou candidat mapping conflictuel | Réconciliation ciblée nécessaire ; le booléen requiresBootstrap d'Assess ne tranche pas ce cas | Pas d'activation/remplacement/suppression automatique ; décision séparée sur l'écart précis |
| Un facteur pending, ou plusieurs TOTP vérifiés | MFA non prêt pour le chemin V2 fermé | Ne pas ré-enrôler/supprimer un facteur ; traitement précis à autoriser |
| Candidat fondateur/membre d'agence, identité inexistante ou résultat inattendu | Candidat refusé | Aucun privilège plateforme ajouté ; arrêter |

`candidate_verified_totp_count` dans le JSON est un **compte de facteurs**, pas un JWT. `current_jwt_aal2_verified=false` reste volontairement affiché. La preuve vivante exige getUser/getClaims concordants, issuer du projet/audience/role authenticated, expiration valide et claim aal2 après challenge officiel. Le MFA du compte Dashboard n'est pas interchangeable avec celui de l'identité Auth applicative.

V2 ne possède pas d'action pure « VerifyAdmin » : son contrôle JWT/TOTP est exécuté **avant** toute clé/mutation dans BootstrapAdmin ou Run, mais ces actions doivent déjà être autorisées pour leurs éventuels effets. Nous ne les lancerons pas sous couvert de lecture seule. Si une preuve JWT autonome est requise avant toute autorisation de ces branches, un mode d'authentification sans provisioning sera nécessaire ; aucun passage en force ou claim simulé.

## 4. Interventions suivantes regroupables, jamais automatiques

Après ces résultats, une seule autorisation future peut couvrir les branches réellement nécessaires, avec leurs confirmations/receipts distincts :

1. Authentification du compte indépendant existant ; EnrollAdminTotp seulement si absent et explicitement approuvé ; BootstrapAdmin seulement si nécessaire et explicitement approuvé. Aucun compte Auth créé ni récupération des anciens comptes relancée.
2. Run : génération privée11 clés, coffre chiffré durable, rôle additif cinq droits du seul fondateur, sept gateways en transaction, catalogue technique par JWT admin aal2, trial14jours/montant0 par JWT fondateur, puis signer-grant A1. Limites conservées : contracts50/vehicles20/team6/templates12/documents200/signatures100/email50/sheets1/storage256Mio. Aucun usage/quota contourné, aucun paiement.
3. Postchecks/concordance7 gateways, owner et permissions ciblées, plan/essai/signataire ; fichier runtime privé seulement, pas de flag ou environnement actif modifié. Tout échec partiel arrête sans rejeu.
4. Ressources LibreOffice/confinement/polices/licences, autorité Storage invité, HTTPS/Email/OAuth/fixtures interagences et budgets restent des conditions séparées ; leurs préparations compatibles peuvent avancer ensemble. Ne pas consommer l'essai avant disponibilité du profil retenu. Une compilation et un redémarrage seulement après GO et autorisation de bascule.

Les commandes mutatrices/tokens sont déjà dans [le runbook V2](stage-e-executable-provision-v2.md#7-commandes-propriétaire-regroupées) ; elles ne sont pas autorisées par la demande présente de contrôles. Le serveur actif/flags/migrations restent intacts. Tous les modules MVP, E1/E2 restant, interagences, redesign et production/legal/recovery restent au tracker. Aucun commit/push/déploiement.

À retourner : seulement le JSON terminal Assess, son chemin de tentative et le JSON authority_readiness expurgé par construction. Aucun identifiant, credential, QR, capture du Dashboard ou résultat privé brut. Sur erreur, code/stage uniquement, préserver la tentative, ne pas rejouer.
