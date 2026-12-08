# E3 A04 — poursuivre la capture existante, sans nouveau formulaire ni clé

**État final — 8 décembre 2026 UTC : E3 CLOSED.** Idempotence A04, B → A et concurrence FR/AR sont closes ; A04 est active v2/31010. Toutes les étapes d'envoi et les anciennes « prochaines validations » ci-dessous sont historiques, à ne pas rejouer. [Clôture E3](stage-e-e3-closure.md) ; préparation du checkpoint Git avant E4, sans commit/push avant autorisation.

**Clôture réelle acquise : HTTP création/rejeu et postcheck SQL indépendant PASS.** L'idempotence A04 est close définitivement ; ne plus utiliser les commandes d'envoi/rejeu ci-dessous. La variante exacte `renault`/`clio` et l'historique restent conservés. Prochaine validation : [B → A sur A04 active v1](stage-e-a04-b-to-a-isolation.md), avant la concurrence FR/AR, la clôture E3 et le checkpoint Git avant E4.

**Point d'arrêt au 8 décembre 2026 UTC : création et rejeu HTTP déjà réussis, ne plus les exécuter.** Le seul travail actuel est la [préparation du postcheck par transfert privé depuis un fichier](stage-e-a04-postcheck-file-transfer.md). Le JSON d'entrée ne dépend plus du presse-papiers. Les étapes de création/rejeu ci-dessous sont conservées comme historique ; le résultat SQL réel reste à recueillir.

## Preuves et origine de la casse

Le propriétaire confirme le précontrôle post-redémarrage PASS (A04 absente tous états), les SHA-256 opérateur PASS et l'armement V2. Le clic a donné `A04_V2_FIELDS_BLOCKED_NO_SEND`, puis un second appel a donné `A04_V2_DUPLICATE_BLOCKED_NO_NEW_REQUEST`. La capture est présente, durable, avec clé, et `sent=false`. Seuls `make` et `model` divergent : le corps contient exactement `renault` et `clio`, contre la référence initiale `Renault` et `Clio`. Aucun envoi de création n'est rapporté. L'idempotence n'est pas validée.

Le chemin source est précis : l'input copie `event.target.value`, le reducer conserve cette chaîne, la revue passe par `validateVehicleDraft` qui applique seulement `trim()`, le formulaire assemble `review` et les attributs, puis `saveVehicle` fait `JSON.stringify`. L'outil V2 conserve cette chaîne avant de la comparer. Le normaliseur SQL 0014 V2 utilise `btrim` pour make/model et conserve leur casse. Ni le validator métier, ni la sérialisation, ni le normaliseur inspectés ne convertissent ces deux champs en minuscules. Les tests du vrai formulaire montrent des entrées DOM minuscules conservées dans la revue, le JSON et le handler. Leur provenance antérieure (saisie, collage, autofill, extension ou autre intervention) ne peut pas être établie rétroactivement par les éléments recueillis. Ne pas attribuer une origine opérateur ou navigateur sans preuve.

`renault` et `clio` sont fonctionnellement valides et restent les valeurs exactes de cette fixture. La différence de casse explique le blocage V2. Elle reproduit aussi localement le symptôme V1 (exception de capture avant stockage et transport, puis incertitude UI), mais le corps V1 n'a pas été récupéré : ce n'est pas une preuve historique de sa cause.

## Décision de reprise

Conserver le corps brut et la clé V2 existants. Ne pas les modifier ni les reconstituer. Ne pas recréer de formulaire, clé ou fixture. Ne pas appeler l'ancien `releaseOnce()` : le refus V2 a déjà terminé la promesse du formulaire et n'a créé aucun résolveur de libération. Une simple modification des constantes du fichier ne répare pas la fermeture déjà chargée.

Le contrôleur distinct ci-dessous conserve `sessionStorage['e3-a04-v2']` octet pour octet. Il prépare seulement un dossier `e3-a04-case-resume` avec copie exacte du corps/de la clé et instantané du document source. Après une navigation complète vers la liste dans le même onglet, le wrapper V2 ne s'exécute plus. Le contrôleur peut alors utiliser le fetch normal, avec le même JWT/cookies et les mêmes contrôles serveur, pour l'unique création déjà autorisée. Aucun contournement des droits, de l'origine ou du handler n'est introduit. Tous les envois restent manuels ; la préparation n'envoie rien.

L'état `sent=false` du document V2 devient une preuve historique du refus initial ; après reprise, le marqueur autoritatif d'envoi est dans `e3-a04-case-resume`. Ne jamais supprimer ou réarmer le document V2. Le rejeu adapté réutilise la chaîne originale et cette même clé, une seule fois. Le postcheck exige les valeurs minuscules exactes et conserve les onze contrôles antérieurs ; aucune comparaison insensible à la casse ni tolérance supplémentaire n'est ajoutée.

## 1. Vérifier et copier le contrôleur — PowerShell 7

Garder ce terminal ouvert :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$srsCaseOperator = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\a04-case-operator.ps1'
if ((Get-FileHash -LiteralPath $srsCaseOperator -Algorithm SHA256).Hash -cne '2893A5029C9756A44BB08CAEC8B1CA1CB991A87FFE3AFA4BDD15D46892828379') {
    throw 'SHA-256 operateur incorrect. Arret.'
}
& $srsCaseOperator -Action Check
& $srsCaseOperator -Action CopyResume
```

Exiger `A04_CASE_FILES_SHA256_VERIFIED_NO_REQUEST`. Le script lie et vérifie les trois fichiers avant leur copie. Aucun accès distant.

## 2. Préparer depuis l'onglet actuel, sans envoi

Confirmer le profil A, `ContratPro E2 TEST 01`, le build déjà accepté et l'absence d'intervention entre le précontrôle et la reprise. Ne pas actualiser le formulaire, recliquer, appeler releaseOnce ou toucher aux champs. Dans la console de l'onglet bloqué, coller le script copié et l'exécuter.

Exiger :

```text
status: A04_CASE_PREPARED_NO_REQUEST
stage: A04_CASE_PREPARED_NO_REQUEST
durable: true
sent: false
hasOriginalKey: true
sameSnapshot: true
sameBody: true
sameKey: true
```

Le script exige la capture originale en mémoire ET dans le stockage, l'ancien état refusé non envoyé, exactement les deux divergences make/model, zéro champ supplémentaire, les neuf valeurs capturées exactes et la même clé dans le corps. Tout refus impose l'arrêt, sans effacement ou réarmement.

## 3. Rejoindre la liste sans recréer de formulaire

Seulement après ce résultat exact, dans la même console :

```javascript
window.location.assign('/fr/app/vehicles');
```

Il s'agit d'une navigation vers la liste existante, pas d'une création ou d'un nouveau formulaire. Conserver le même onglet, profil et agence. Ne pas naviguer vers `/vehicles/new` et ne pas dupliquer l'onglet.

Dans PowerShell, recopier le même contrôleur :

```powershell
& $srsCaseOperator -Action CopyResume
```

Le coller et l'exécuter dans la console de la liste. Exiger à nouveau `A04_CASE_PREPARED_NO_REQUEST` et toutes les comparaisons vraies avec `sent=false`. Le document V2 et le dossier de reprise ont survécu à la navigation ; le contrôleur refuse un ancien wrapper encore présent.

## 4. Envoi unique, corps et clé existants

L'accord borné de création/rejeu est déjà acquis. Le script n'appelle pas releaseOnce et aucune libération distante n'est faite par l'agent. Pour effectuer l'envoi opérateur sur la liste :

```javascript
await window.e3A04CaseResume.sendOnce()
```

Exiger `A04_CASE_CREATE_CONFIRMED`, `durable=true`, `sent=true`, HTTP 200 et version 1. Le contrôleur persiste le verrou avant le fetch et les métadonnées de réponse avant de confirmer. Tout résultat différent, notamment un problème réseau ou de stockage, impose une réconciliation sans nouvelle tentative. L'export privé `window.e3A04CaseResume.exportCapture()` conserve la preuve en mémoire si le stockage échoue après acquittement ; ne pas le publier.

Après succès durable seulement, rafraîchir la liste pour constater la fiche :

```javascript
window.location.reload();
```

Ne pas appeler sendOnce une deuxième fois.

## 5. Rejeu unique strictement identique

Dans PowerShell :

```powershell
& $srsCaseOperator -Action CopyReplay
```

Coller et exécuter une seule fois dans la console de la même liste sous A. Le bloc vérifie la source V2 inchangée, le même corps/la même clé, l'acquittement v1, puis la relecture des neuf valeurs exactes avant le verrou de rejeu. Attendre :

```text
status: E3_A04_CASE_REPLAY_HTTP_PASSED
httpStatus: 200
sameId: true
sameVersion: true
```

## 6. Postcheck SQL indépendant, variante capturée exacte

Dans la console de la liste :

```javascript
(() => {
  const c = JSON.parse(sessionStorage.getItem('e3-a04-case-resume'));
  if (c?.stage !== 'A04_CASE_CREATE_CONFIRMED' || c?.httpStatus !== 200 ||
      c?.ok !== true || c?.version !== 1 || !c?.id || !c?.requestId) {
    throw new Error('A04_CASE_BINDING_UNAVAILABLE_STOP');
  }
  copy(JSON.stringify({ id: c.id, requestId: c.requestId }));
  return { status: 'A04_CASE_PRIVATE_BINDING_COPIED' };
})()
```

Puis dans PowerShell :

```powershell
& $srsCaseOperator -Action CopyPostcheck
```

Coller dans SQL Editor du seul projet Dev `gllsiklbvqpxzucvkehw` et exécuter jusqu'au ROLLBACK. Exiger `E3_VEHICLE_A04_CASE_POSTCHECK_PASSED`, variante `captured_lowercase_make_model`, `passed=true`, onze contrôles vrais, une fiche active v1, zéro archivée et une seule correspondance de clé. Identifiant/clé/fondateur/agence/état/version/unicité/attributs demeurent stricts. Les valeurs uppercase feraient échouer ce postcheck : il n'est pas devenu insensible à la casse.

Le rejeu HTTP et le postcheck SQL concordants sont tous deux nécessaires au PASS d'idempotence. Garder les identifiants, la clé et les captures privés. Ne pas modifier A04 avant B → A et l'intégrité.

## Empreintes liées

| Fichier | SHA-256 |
| --- | --- |
| `a04-case-operator.ps1` | `2893A5029C9756A44BB08CAEC8B1CA1CB991A87FFE3AFA4BDD15D46892828379` |
| `a04-case-resume.browser.js` | `BA4EE08DDE2051ABE0DBA64E840214B88A9B360E925984380436D5F36EBDD60A` |
| `a04-case-replay.browser.js` | `830C8F5025891F2956BE5B843DCF1EFD80EAE8863E813B1887D34C4E22240FFA` |
| `stage-e-vehicle-a04-case-postcheck.readonly.sql` | `9710B03E1D83A1CDEDB39CC8E78DC2B87FD0AA7C9A87C5D2436C1A8AC798ED30` |

## Qualification et limites

Le vrai formulaire React a produit les valeurs minuscules depuis les entrées DOM et la revue sans conversion. Un transport HTTP réel sur 127.0.0.1/port éphémère et le vrai handler, avec Auth/RPC injectés, ont qualifié le parcours refus V2 → préparation sans envoi → nouveau contexte de liste → création unique depuis les octets conservés → rejeu identique unique. Source V2 inchangée, même clé, corps identiques et doubles appels refusés. Les tests couvrent aussi les altérations du corps/de la clé, les autres champs, le stockage et le réseau. Le changement de page est simulé par un contexte JS neuf avec le même stockage ; ce n'est pas une navigation visuelle Chrome revendiquée. Le test PostgreSQL exécute le vrai normaliseur et vérifie la casse conservée ainsi que les onze contrôles du postcheck (mauvais ID/clé, casse inattendue, version, kilométrage, statut, archive, fondateur et agence ambiguë refusés).

Aucun changement métier, compilation, migration, création distante, nouvelle clé ou relance du serveur par cette préparation. Les fichiers et postchecks précédents restent des preuves historiques. L'ordre reste A04 idempotence → B → A et intégrité → concurrence FR/AR → clôture E3 → commit + push origin/main → E4, avec toutes les fixtures, le MVP complet et les 14 groupes E0–E11 préservés.

Résultats locaux : sept tests Web ciblés PASS, un test PostgreSQL PASS, un test PowerShell des empreintes PASS. TypeScript sans émission, ESLint ciblé et `git diff --check` PASS. L'idempotence réelle A04 demeure non validée tant que le rejeu HTTP et le postcheck réel ne sont pas recueillis.
