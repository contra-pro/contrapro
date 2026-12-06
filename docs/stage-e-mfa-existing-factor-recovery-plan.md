# ContratPro — incident TOTP, facteur existant et reprise bornée

**Suite actuelle2026-12-01 :** résultat propriétaire SQL READ ONLY reçu : un TOTP unverified, aucun autre facteur, même Admin indépendant, aucun mapping. [Entrée privée exécutable vérifier-seulement](stage-e-mfa-existing-factor-execution-v1.md) préparée et épinglée, sans modifier V2. Check puis VerifyExistingTotp uniquement ; trois corrections de format locales, un seul essai distant séparant challenge/verify, aucune correction distante automatique. Les paragraphes ci-dessous sont l'investigation et les propositions antérieures, notamment la possibilité théorique d'une seconde tentative distante : **elle n'est pas implémentée ni autorisée dans le paquet actuel**. Aucune nouvelle lecture SQL manuelle ni ancien Enroll/Password à répéter avant ce Check ; les contrôles frais sont intégrés à la future procédure propriétaire.

Incident propriétaire du2026-11-30,23:48UTC. Revue locale et préparation hors ligne uniquement ; aucun appel Supabase, nouveau facteur, challenge/verify, suppression, BootstrapAdmin, mutation, build ou déploiement par l'agent. Password Reset et VerifyLogin restent PASS et ne sont pas répétés.

## Faits vérifiés

Capture : `C:\Users\lenovo\AppData\Local\ContratPro-E-provision-v2\attempt-e00d1cb4d0ca428b9bd357c729473c1c`.

- Bindings/autorisation/used du même paquet/action EnrollAdminTotp concordants ; actifAdminMappings0/cible résolue dans le journal. Paquet stage-e-provision-v2/36 intact, SHAa8297910b153a4866b51199af5ea62312f3a588f9b6200897e8a9e2267fdba1f.
- Checkpoint mfa-enroll-started à23:48:41.153Z ; fichier privé mfa-enrollment.html présent/régulier. Le code n'écrit ce fichier qu'après une réponse SDK enroll sans erreur et un QR présent : **création acquittée par le SDK**, sans statut HTTP exact conservé. Aucun identifiant de facteur n'est durablement enregistré avant sa vérification dans V2.
- L'erreur E_MFA_ENROLL_VERIFY_STOP_NO_RETRY est levée exactement après `mfa.challengeAndVerify` si le helper renvoie error. Le format six chiffres a donc passé sa validation locale. Le SDK installé exécute d'abord challenge, puis verify seulement si challenge réussit ; une erreur retournée peut appartenir à l'une ou l'autre étape, ou au transport/session. Aucun défaut de mot de passe n'en est déduit.
- Pas de checkpoint mfa-enrollment-verified ni de reçu de succès/AAL2. **État actuel du facteur UNKNOWN** : un échec reçu ne prouve pas un rollback de la vérification serveur. Ne pas le déclarer unverified sans lecture.
- Le stage final private-session-disposed masque le stage initial parce que le journal de cleanup remplace la variable stage. reason conserve le nom du point d'arrêt agrégé. Le caller recrée Error et perd status/code du SDK ; boundedFetch ne journalise pas HTTP. LOCAL_GUARD est le classificateur local, pas un code Auth Supabase ni la preuve d'un refus avant réseau. Aucun statut/code Auth récupérable dans ces fichiers ; stderr vide.
- Session : private-session-disposed ok=true, donc signOut local rapporté sans erreur SDK ; aucun statut HTTP logout ou preuve de révocation globale persisté. SQL : closeDb/end attendu dans finally, aucune erreur sql-connection-close-unconfirmed ; une erreur aurait remplacé reason par E_SQL_CONNECTION_CLOSE_UNCONFIRMED_NO_RETRY. Fermeture client établie par ce flux contrôlé, **pas par un checkpoint positif SQL dédié**. PID2192 exited=true/code1/stderr0/automaticRetry=false ; pas de processus enfant encore détenu selon le reçu.

## Défaut QR confirmé, causalité distincte

Le SDK installé auth-js normalise qr_code en `data:image/svg+xml;utf-8,<svg…>`. V2 base64-encode ensuite **l'URI entière** comme si elle était du SVG brut, et l'insère dans une image déclarée SVG. Le contenu décodé de l'image commence alors par data: au lieu du document SVG.

Reproduction avec le vrai SDK/fetch synthétique positive. La lecture locale limitée à l'enveloppe HTML et aux premiers octets MIME confirme aussi ce double encodage dans cette capture. Aucun QR complet, graine TOTP, URI secrète, code ou contenu privé n'est décodé/affiché. Aucun rendu navigateur ni acceptation visuelle revendiqué. **Le défaut de représentation est établi ; son lien causal avec l'erreur Auth n'est pas établi**, faute des réponses challenge/verify et d'état serveur.

Le helper pur `scripts/stage-e-mfa-recovery-preparation.mjs` prépare la correction : retirer le préfixe SDK puis encoder les seuls octets SVG une fois, dans une page CSP locale img-src data:. Il ne lit aucun fichier privé, ne fait aucun I/O ni appel Auth, et n'a pas de commande de reprise. Original V2 et son QR conservés. Si réaffichage nécessaire pour un facteur encore unverified, une future étape privée devra écrire une **copie corrigée dans une capture neuve protégée**, liée au hash source, jamais écraser l'original ni générer un nouveau facteur. Ne pas redistribuer ou afficher inutilement un secret déjà configuré dans Authenticator.

## Prochaine intervention minimale : une lecture d'état et les logs existants si disponibles

SQL préparé : `docs/stage-e-mfa-factor-state-readonly.sql`.

SHA-256 : `80e8cf77f604e2d5ba90c6be9a474fa6956b45d97bef904547571b60dd1b3e11`.

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
Get-Content -LiteralPath 'C:\Users\lenovo\contratpro\docs\stage-e-mfa-factor-state-readonly.sql' -Raw -Encoding UTF8 | Set-Clipboard
```

Dans Supabase SQL Editor, sélectionner explicitement le projetdev `gllsiklbvqpxzucvkehw`. Remplacer **uniquement** `NULL::uuid /* OWNER_AUTH_SUBJECT */` par `'UUID_DU_MEME_ADMIN'::uuid` avec l'UUID réel choisi privément (pas cette chaîne illustrative). Ne saisir ni e-mail, mot de passe, clé API, JWT, TOTP ou seed. Exécuter le bloc entier **une fois**, sans modifier les autres instructions.

Transaction REPEATABLE READ READ ONLY, statement5s/lock1s/idle30s, ROLLBACK. Un seul JSON agrégé : binding/compte sélectionné/indépendance/mapping et nombres de facteurs TOTP verified/unverified/autres. Aucun identifiant de facteur/utilisateur, e-mail, téléphone, IP, secret ou contenu de session retourné ; aucun corps de fonction. Les gardes SQL ne prouvent pas à elles seules l'identité du projet, d'où la sélection Dashboard obligatoire. NULL oublié donne STOP_IDENTITY_OR_AUTHORITY, jamais un verdict de cible propre.

En parallèle, **seulement si disponibles dans les logs Auth existants**, relever entre23:48:41 et23:48:47UTC : opération challenge ou verify, horodatage, statut HTTP, code Auth symbolique. Ne transmettre ni URL contenant l'ID du facteur, ni corps/en-tête, code TOTP, token, identité, QR ou export brut. Ces informations sont nécessaires pour attribuer la cause précise du refus ; elles ne justifient aucun nouvel appel de test. Si indisponibles, conserver UNKNOWN : une reprise future devra être une nouvelle vérification manuellement autorisée avec diagnostics sûrs, jamais un retry automatique de l'opération ambiguë.

## Reprise selon la lecture

| État observé du même compte indépendant | Chemin minimal futur |
|---|---|
| Un TOTP unverified, aucun autre facteur | Réutiliser ce facteur. Corriger/afficher privément son QR existant seulement si nécessaire ; nouvelle session Auth du même Admin, challenge frais +verify explicite sur cet ID, puis getUser/getClaims aal2. Aucun enroll/unenroll |
| Un TOTP verified, aucun autre facteur | Ne pas refaire son enrôlement/activation. Nouvelle session du même Admin, challenge normal du facteur existant pour aal2 ; utiliser l'entrée Authenticator existante |
| Aucun facteur, plusieurs, type/statut inattendu, mauvaise cible/adhésion/mapping | STOP pour sélection/diagnostic ; aucun choix arbitraire, nouveau facteur, effacement ou bootstrap automatique |

La nouvelle session Auth est une précondition du challenge, les sessions CLI précédentes ayant été fermées ; ce n'est **pas** un rejeu du test Password VerifyLogin. Le SDK `mfa.listFactors().data.all` permet l'inventaire incluant les facteurs pending ; `data.totp` ne contient que les verified dans le SDK installé. Sélectionner strictement l'unique TOTP du même sujet et vérifier sa cohérence avec l'état lu ; ne jamais utiliser le premier facteur d'une liste ambiguë. Si l'API normale ne permet pas de résoudre le facteur attendu, arrêt ; pas de recours automatique à une clé Admin.

**Limite de V2 actuel :** actions Check/Prepare/Assess/EnrollAdminTotp/BootstrapAdmin/Run seulement. Enroll refuse un facteur préexistant ; verifyTotp interne filtre les verified et est appelé dans des branches pouvant bootstrapper/provisionner. **Aucune commande V2 existante ne fait uniquement la reprise d'un facteur pending.** Ne détourner ni BootstrapAdmin ni Run. La reprise exécutable nécessitera une action privée séparée de vérification seule, réutilisant login/claims/transport/ACL/TLS existants, sans modifier le paquet épinglé. Elle doit choisir le chemin à partir de l'inventaire réel ; elle n'est pas présentée comme une commande déjà disponible. Aucun nouveau paquet d'exécution créé dans cette préparation.

## Corrections bornées proposées, pas de retry automatique

- Avant challenge : trois saisies locales maximum pour le format `[0-9]{6}` ; conserver les zéros initiaux, attendre un code encore valide, pas de modification d'horloge. Aucune requête supplémentaire pour corriger une chaîne mal formée.
- À distance : une tentative par défaut, appels challenge/verify journalisés séparément (opération, statut, code Auth autorisé, résultat/outcome, sans valeurs sensibles). Conserver le stage fautif avant cleanup ; persist factor ID/binding **privément** juste après enroll dans une éventuelle correction future, sans l'émettre publiquement.
- Après un refus **définitif** de verify, par exemple code mfa_verification_failed avec HTTP4xx reconnu : une seule correction distante supplémentaire envisageable, uniquement après confirmation propriétaire explicite, contrôle frais du même facteur/état, session valide et challenge neuf. Ce n'est pas une boucle automatique. Limite proposée totale2tentatives distantes, jamais un nouvel enroll.
- Timeout/transport, résultat ambigu, erreur challenge,429/5xx, challenge expiré, code inconnu, facteur/cible changé : STOP. Aucun rafraîchissement implicite/renouvellement de facteur/horloge/bypass de rate-limit. Un statut verified en SQL ne prouve pas aal2 du JWT courant : valider cryptographiquement les claims réels dans la session avant toute suite.
- Après getUser/getClaims aal2 positifs : fermeture locale/session/SQL/PID, reçu distinct, revue puis autorisation séparée de BootstrapAdmin. Aucun mapping/permission/clé/catalogue/trial dans cette action.

Le module de préparation ne fait que formater/retourner des décisions ; il n'exécute pas de commandes réseau. Ses décisions de correction ne sont ni une autorisation distante ni un contrôle de rate-limit serveur déjà déployé.

## Vérifications et verdict

25tests hors ligne PASS sous garde A6 :7nouveaux (SDK réel avec transport synthétique, double encodage, formatter, erreurs challenge/verify distinctes et perte des codes, parser SQL/confidentialité, choix d'état, bornes/confirmation obligatoire) +18régressions V2. Aucune connexion réelle. Manifestes Provision V2/36, Password V2/60 (V1/50 inclus) et hybride/69 vérifiés inchangés. Les fixtures Auth/QR sont synthétiques ; aucun QR réel n'a été réparé, réaffiché, copié ou remplacé.

Fichiers de préparation : SQL ci-dessus, `scripts/stage-e-mfa-recovery-preparation.mjs` et son test, ce rapport, tracker/completion plan et pointeur de blocage du runbook. Deux helpers `.tmp/stage-e-mfa-…` inspectent uniquement les métadonnées/en-tête, conservés sans secret en sortie. Tous les paquets, bindings et captures sont conservés ; aucune activation/enrôlement/verification/BootstrapAdmin/build/commit/push.

**GO lecture SQL proposée. NO-GO au rejeu EnrollAdminTotp/BootstrapAdmin. Reprise vérification seule conditionnelle à l'état réel et à sa préparation/autorisation explicites.** Password Reset et VerifyLogin restent PASS ; AAL2 et l'autorité plateforme restent pending. L'intégralité du MVP/E1/E2/interagences/documents/providers/redesign/production et les décisions commerciales/légales différées restent suivies.
