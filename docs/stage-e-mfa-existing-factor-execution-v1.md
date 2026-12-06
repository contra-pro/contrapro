# ContratPro — vérifier l'unique facteur TOTP existant

2026-12-01 UTC. **Paquet préparé et testé hors ligne. Aucun appel distant ni copie corrigée réelle du QR produits par l'agent.** Le propriétaire a confirmé par SQL READ ONLY : même compte indépendant,1facteur TOTP unverified,0verified,0autre,0adhésion agence,0mapping plateforme. Ce résultat autorise la préparation, pas un challenge automatique. Password Reset et VerifyLogin sont clos PASS et ne sont pas rejoués.

## Paquet et preuve liée

Entrée : `scripts/stage-e-mfa-existing-v1/operator.ps1` ; manifeste71 bindings SHA-256 :

```text
a4450793b7ad46c86b7f3418c02c4fba60e59314707f7188e615e5a2ae7261f5
```

Le paquet lie le succès Password V2 VerifyLogin attempt-3558061d4d2542c88735c0c54c2e2a86 au Reset réussi attempt-504b2c5ee8ff42b5810d4b75cd8b1a83, au binding privé du même compte et à l'Enroll interrompu attempt-e00d1cb4d0ca428b9bd357c729473c1c/QR original. Dix-huit fichiers de ces captures sont épinglés par SHA-256, QR inclus **sans copie de son contenu dans le dépôt**. Les preuves originales V1 sont réutilisées et vérifiées par les composants existants. Provision V2/36, Password V1/50 et V2/60, hybride/69 et toutes les captures restent inchangés.

L'ancien Enroll n'a pas persisté l'ID du facteur avant l'erreur : ce paquet n'invente pas cet ID. Il résout le facteur courant par le même sujet Auth et exige fraîchement un seul TOTP unverified en SQL et dans getUser.factors, même ID, friendly_name attendu de l'ancien Enroll et compte toujours indépendant. Le QR est lié à la capture d'enrôlement par son hash ; la vérification réussie de son code sur cet ID confirmera la concordance. Aucun changement MFA concurrent ne doit être effectué pendant cette fenêtre.

## Check puis VerifyExistingTotp, commandes minimales

Console propriétaire **PowerShell7 Core** privée ; téléphone Authenticator prêt, fenêtre15minutes. Ne pas utiliser Windows PowerShell5.1 ni modifier ExecutionPolicy/lean-ctx/NODE_OPTIONS. Pas de transcript/debug/capture/HAR, secrets dans arguments/env/presse-papiers/chat. Les paramètres ci-dessous ne contiennent aucun secret.

Premier bloc, purement local :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$ErrorActionPreference='Stop'
if($PSVersionTable.PSEdition -cne 'Core' -or $PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 Core requis'}
$operateurTotp='C:\Users\lenovo\contratpro\scripts\stage-e-mfa-existing-v1\operator.ps1'
$paquetTotp='a4450793b7ad46c86b7f3418c02c4fba60e59314707f7188e615e5a2ae7261f5'
& $operateurTotp -Action Check -PackageSha256 $paquetTotp
```

Attendu : **EXISTING_TOTP_PACKAGE_CHECKED_NO_CONNECTION**. Check valide les sources/ACL/hashes/Node/CA/runtime ; il ne charge pas .env.local, ne décode pas le QR, ne crée pas de tentative et ne se connecte pas. Arrêter au premier échec. La syntaxe/branche PowerShell nouvelle sera effectivement validée par ce Check propriétaire : l'exécution native pwsh est interdite côté agent par lean-ctx et n'a pas été retentée/contournée. Le vrai Node Check, lui, est testé hors ligne sous garde réseau.

Après Check positif, une seule invocation manuelle autorisée :

```powershell
& $operateurTotp -Action VerifyExistingTotp -PackageSha256 $paquetTotp `
    -PrivateTerminal -AccountsControlled `
    -RouteAndCaConfirmed -PrivilegedSqlLoginAcknowledged `
    -AuthorizeExistingTotpVerification -MfaSessionRevocationAcknowledged
```

Confirmation exacte : **E-VERIFY-ONE-EXISTING-UNVERIFIED-TOTP**.

1. Saisir dans les invites masquées le mot de passe SQL, **exactement l'e-mail du même Admin indépendant**, puis son mot de passe Auth actuel. Pas de clé API Admin, UUID de facteur, nouveau mot de passe ou action Password. Cette authentification fraîche est nécessaire au challenge ; aucune session fermée n'est extraite/rejouée.
2. L'outil confirme getUser/getClaims du sujet lié au succès Password, l'indépendance, mapping0 et le facteur unique unverified via SQL et Auth. Si état devenu verified/absent/multiple ou sujet différent, STOP sans challenge ni nouvel enrôlement.
3. Il crée une capture neuve `%LOCALAPPDATA%\ContratPro-MFA-existing-v1\attempt-<32hex>` et y écrit **mfa-existing-qr.html**, copie corrigée sous ACL propriétaire/SYSTEM. L'original n'est jamais écrasé. La correction retire le préfixe URI SVG du SDK et encode une seule fois les vrais octets SVG ; aucune nouvelle graine ni aucun facteur ne sont générés. La copie reste sensible, comme l'original.
4. Quand le chemin apparaît, ouvrir manuellement **cette copie locale corrigée**. Dans Authenticator, scanner le QR et utiliser le code de l'entrée correspondante. Ne rien envoyer au chat, ne pas exporter/copier la graine ou faire de capture du QR. Attendre un code fraîchement renouvelé, sans changer l'horloge, puis saisir exactement6chiffres0–9 avec zéro initial conservé.
5. Trois essais locaux au total pour le format, donc deux corrections possibles. Un vide, lettres ou mauvaise longueur ne déclenchent ni challenge ni verify ; aucun used.json/intention de challenge avant format valide. Le protocole UTF-8/trames invalides, une expiration ou une erreur d'authentification restent fatals. **Trois essais de format ne signifient pas trois essais réseau.**
6. Après format valide, identité/claims/facteur sont relus fraîchement. Un verrou durable exclusif par sujet/facteur et used.json sont fsync avant le challenge. Un seul challenge est envoyé, son ID/expiration sont conservés privément, puis un seul verify, sans autre saisie/code automatique.
7. Après succès SDK verify : nouveaux getUser/getClaims cryptographiques, aal2 requis, même sujet/e-mail, même unique facteur verified en SQL et Auth, indépendance/mapping0 conservés. Fermeture de la session locale et du client SQL, puis reçu de succès seulement si tout passe. Aucun BootstrapAdmin ni RPC métier.

Attendu : **EXISTING_TOTP_VERIFIED_AAL2_NO_PLATFORM_MAPPING**, authenticated/jwtValidated/aal2Verified/factorVerified/existingFactorReused=true, mfaEnrolled=false, platformMappingCreated=false, challengeOutcome/verifyOutcome=ACKNOWLEDGED. Exiger aussi operator-exit exited=true/exitCode0/stderr0/automaticRetry=false. Arrêter et examiner le reçu avant toute suite plateforme.

## Diagnostics et arrêts

- Les opérations HTTP login/user/JWKS/challenge/verify/logout sont journalisées séparément, avec méthode/statut et code Auth d'erreur allowlisté. Aucun URL avec UUID, en-tête, mot de passe, code, token, réponse brute ou seed dans les logs/stdout. Les erreurs SDK gardent leur statut/code assaini ; le stage fautif est conservé avant cleanup.
- Endpoint/méthode/body, projet et facteur strictement liés ; POST enroll, DELETE facteur, Admin API, reset/recovery/signup, refresh implicite, RPC/bootstrap et hôtes externes interdits. Budget20requêtes/15minutes, délais HTTP15s/réponse256Kio, redirects refusés ; login/challenge/verify/logout chacun au plus1. Le transport refuse également une éventuelle seconde requête interne du SDK.
- SQL uniquement READ ONLY/ROLLBACK, TLS CA+hostname, version170011/principal/route liés, logging paramètres0, délais5s/1s/idle30s. Aucun rôle/grant/schéma/donnée métier modifié. Le login SQL administratif est explicitement reconnu, pas présenté comme least-privilege.
- Après tout appel challenge/verify, résultat perdu, timeout, refus, code inconnu, dérive ou défaut de fermeture : **STOP et conservation de la capture**. Aucun retry automatique, nouvel enroll, suppression, compensation ou remise à zéro du verrou. Le verrou reste même si une réservation échoue avant réseau : comportement conservateur nécessitant revue, pas un prétexte pour supprimer le fichier.
- Une erreur après verify peut laisser le facteur verified ; verifyOutcome=ACKNOWLEDGED/UNKNOWN n'est pas un rollback. Ne pas réexécuter la commande avant diagnostic. Les marqueurs de l'ancien Password PUT restent également intacts.
- Si trois formats TOTP invalides, aucun challenge n'a été envoyé ; la session CLI est fermée, tentative locale conservée. Une éventuelle nouvelle invocation exige une nouvelle décision propriétaire, jamais un redémarrage automatique.
- Les effets de vérification MFA sur les autres sessions de ce même Admin sont reconnus par MfaSessionRevocationAcknowledged. Logout local n'est pas une preuve d'acceptation générale du navigateur E1.

## Vérifications et fichiers

**74 tests hors ligne PASS** sous garde réseau A6 :15nouveaux +7préparation MFA +17Password V1 +17Password V2 +18Provision V2. Les nouveaux cas couvrent vrai SDK avec JWT RSA signés/JWKS synthétiques et passage aal1→aal2, signature invalide, sujet/état/facteur/permissions drift, QR identique après correction,3formats avant consommation, refus réseau, pertes d'acquittement, séquence challenge/verify unique, postchecks/mapping et fermeture, contraintes HTTP, verrou fichier réel concurrent, source/hash tampering, Check Node réel/pin invalide. Aucune de ces preuves n'est une acceptation distante.

Fichiers nouveaux uniquement sous `scripts/stage-e-mfa-existing-v1/` : core/policy/evidence/input/runner/package `.mjs`, operator.ps1, mfa.test.mjs, source-bindings.json, manifest.json. Réutilisation des validateurs JWT/login, SQL/TLS, framing UTF-8, ACL, preuves Password et formatter QR ; aucune dépendance installée. Documentation : ce guide, pointeurs dans le plan précédent/runbook hybride et tracker/completion plan. Les fixtures `.tmp/mfa-existing-synthetic-*` sont conservées. Aucune copie corrigée réelle du QR créée par l'agent.

**GO préparation et Check propriétaire ; VerifyExistingTotp conditionnel au Check et aux préconditions fraîches.** Succès AAL2 réel encore pending jusqu'au reçu propriétaire. Password est clos ; E1/E2 navigateur, interagences, ressources PDF/DOCX/Storage/providers, scope MVP complet, audit UI/UX, future bascule unique et exigences production/commerciales/légales restent suivis. Aucun build, redémarrage, commit ou push dans ce lot.
