# ContratPro — prérequis groupés V2, restitution JSON unique

2026-11-30 UTC. Préparation locale uniquement ; aucune connexion ni exécution SQL par l'agent. Serveur propriétaire conservé. Objectif inchangé : satisfaire les prérequis du maximum de parcours MVP complets (écritures métier, PDF/DOCX, signatures et preuves inclus) avant une seule compilation finale et un seul redémarrage autorisés.

## Résultat V1 conservé

Le propriétaire rapporte une seule exécution complète sans erreur visible du fichier V1. Seul le dernier SELECT est observable : `contract_document_bucket_count=1`, `bucket_private=true`. **PASS propriétaire pour présence et confidentialité du bucket**, sans prétendre à un test JWT/RLS, lecture de fichier, checksum ou restauration. Les autres jeux de résultats sont **NOT OBSERVED**, ni PASS ni valeurs inférées de l'absence d'erreur. Pas de rejeu du fichier V1.

Cette observation du bucket est conservée comme preuve antérieure distincte ; elle ne fait pas partie du nouveau snapshot V2. Aucun contenu Storage n'est lu et le bucket n'est pas interrogé à nouveau. L'ancien SQL, manifest, profil et 31 bindings restent inchangés.

## Fichiers et intégrité

- SQL : `scripts/stage-e-grouped-readiness-v2/readiness-readonly-v2.sql`, 16 899 octets.
- SHA-256 SQL : `e5e190b14572a8ec2e515967417878bac3697dae0a0b077e8ecf2258513ef160`.
- Manifest : `scripts/stage-e-grouped-readiness-v2/manifest.json`.
- SHA-256 manifest : `2c92a41902c78da7c7d10897bb8ca57aaf11233ece9122e91d920b5e4e3b9859`.
- Tests `query.test.mjs`, pin/check `package.mjs`. Création du manifest exclusive, sans écrasement. Vérification locale possible via `node scripts/stage-e-grouped-readiness-v2/package.mjs check` à travers lean-ctx ; aucune activation ou exécution SQL.

## Garanties et contenu

Un seul SELECT de premier niveau, une seule ligne et une seule colonne `readiness` contenant un objet JSON. Le `ROLLBACK` reste après ce SELECT, comme dans le contrôle antérieur dont le dernier résultat était visible. Aucun résultat de contrôle n'est réparti entre plusieurs SELECT indépendants.

Transaction `REPEATABLE READ READ ONLY`, `statement_timeout=5s` par instruction, `lock_timeout=1s`, `idle_in_transaction_session_timeout=30s`, `search_path=pg_catalog`, `row_security=on`, `ROLLBACK` final. Aucun DML/DDL/GRANT/REVOKE, création temporaire, verrouillage explicite, appel de RPC métier, `billing_refresh`, admission/réservation ou helper Auth métier. Seuls builtins catalogue/JSON/agrégats autorisés dans les tests. Le résultat est calculé avant ROLLBACK et ne prétend donc pas observer lui-même sa future exécution.

| Section JSON | Vérifications et bornes |
|---|---|
| `binding` | Base/principal/read-only/isolation/délais/version PostgreSQL et heure du snapshot ; projet à confirmer dans Dashboard, non certifiable par ces champs seuls. |
| `agency_subscription` | Agence synthétique active unique, adhésion active du créateur, existence/état/suspension du seul abonnement et du plan lié, forme des features/limites, échéances futures booléennes. Aucun ID ni nom de personne retourné. |
| `quotas` | Neuf métriques connues ; feature, limite numérique/null validée et compteurs used/reserved dans le bucket courant pertinent. Pas d'agrégation trompeuse sur toutes les périodes. Sheets est marqué sans compteur de réservation ; valeurs de limites inattendues masquées et signalées. Absence de compteur ≠ admission autorisée ; pas de refresh de l'abonnement. |
| `permissions` | Nombre/rôles machine et permissions explicites du créateur actif ; owner et agency.manage signalés distinctement. Maximum 32 rôles/64 permissions, dépassement NO-GO explicite. Aucun wildcard implicite ; droits JWT effectifs restent à tester. |
| `gateways` | Sept booléens de présence de singleton, sans lecture de colonne secret ni fingerprint de clé. Présence ≠ correspondance runtime. Certaines gateways sont inutiles aux sous-parcours retenus et ne doivent pas être provisionnées arbitrairement. |
| `rpc_metadata` | 45 noms de routines ciblées pour lectures/écritures/cycle, documents, A1, signatures, livraison, Sheets, facturation, Archives et maintenance ; existence/signature de types/owner/propriétés/search_path et EXECUTE auth/anon. Aucun corps privé. Limite 80 lignes avec détection d'un 81e résultat. |
| `rls_metadata` | 35 relations ciblées ; existence/owner/RLS/FORCE RLS, nombres de policies/contraintes/index/triggers et privilèges de lecture/schema. Les policies et leurs expressions privées ne sont pas exportées. Les contrats Storage managés ne sont pas assimilés à une règle universelle FORCE RLS. |
| `execution_roles` | Huit rôles techniques pertinents, existence/attributs et liens effectifs avec authenticated/anon. Aucun mot de passe/rolpassword ni rôle sans rapport collecté. |
| `documents_signatures` | Comptages de modèles actifs/défaut/versions, originaux retenus, clauses/inputs/previews/jobs/artifacts, signataires enabled/actifs + permission contracts.sign, affectations, sessions et présence du validateur B1. Aucune lecture de contenu/payload/signature/token/code/clé/nom du client. Présence du validateur ≠ preuve de ses octets ou PASS typé/dessiné managé. |
| `limitations` | Absence d'écritures et d'appels métier, limites JWT/fichiers/runtime/clés, bucket antérieurement observé et non recollecté. Police/licence, DOCX et intégrité physique des fichiers restent des prérequis hors de cette lecture DB. |

Sortie bornée à 65 536 octets. En cas de dépassement, résultat `OUTPUT_LIMIT_EXCEEDED_NO_GO`, sans élargissement automatique ni retry. Les métadonnées/compteurs sont limités à la cible synthétique lorsque la liaison d'agence est valide ; catalogues et gateways restent des métadonnées techniques globales minimales. Un status `BINDING_MISMATCH_NO_GO`, `AGENCY_BINDING_MISMATCH_NO_GO` ou `METADATA_SCOPE_EXCEEDED_NO_GO` interdit de conclure à la readiness.

## Procédure propriétaire exacte

Dans un nouveau PowerShell, sans toucher au terminal du serveur :

```powershell
$ErrorActionPreference = 'Stop'
$cpReadinessV2 = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped-readiness-v2\readiness-readonly-v2.sql'
$cpReadinessV2Hash = 'e5e190b14572a8ec2e515967417878bac3697dae0a0b077e8ecf2258513ef160'
if ((Get-FileHash -LiteralPath $cpReadinessV2 -Algorithm SHA256).Hash.ToLowerInvariant() -ne $cpReadinessV2Hash) {
    throw 'READINESS_V2_HASH_MISMATCH — arrêt, ne pas exécuter.'
}
Get-Content -LiteralPath $cpReadinessV2 -Raw -Encoding utf8 | Set-Clipboard
Write-Output 'READINESS_V2_VERIFIED_AND_COPIED_NOT_EXECUTED'
```

1. Supabase Dashboard : sélectionner le projet de développement exact `gllsiklbvqpxzucvkehw`, SQL Editor, nouvelle requête, base `postgres`, rôle `postgres`. Ne modifier aucun paramètre ou rôle. L'étiquette main/PRODUCTION ne change pas l'identité dédiée au développement déjà confirmée.
2. Coller le **nouveau** fichier complet, de BEGIN à `ROLLBACK;` inclus. Sélectionner tout et Run **une seule fois**. Ne pas réutiliser le précédent onglet avec le texte V1 ni exécuter un extrait.
3. Transmettre la ligne JSON entière de la colonne `readiness` et le statut global affiché. Les champs NULL/false sont des résultats à interpréter, pas une autorisation de provisionnement. Ne pas joindre de HAR/cookie/secret ou capture de configuration.
4. Sur erreur, timeout ou status NO-GO : arrêt, pas de retry ni correction improvisée. Transmettre code SQLSTATE/message/étape affichés. Si l'exécution s'arrête avant la fin, ROLLBACK final n'est pas confirmé ; une éventuelle commande ROLLBACK doit concerner la connexion transactionnelle d'origine, une nouvelle connexion ne prouve pas sa fermeture. Le garde d'inactivité 30s reste inchangé.

## Vérification locale et suite

14 tests Node PASS sous le garde d'isolation existant, dont six propres à V2. Vérifications : syntaxe PostgreSQL sans exécution, un seul résultat, bornes, blacklist AST récursive des mutations, whitelist des appels builtins, absence de projection de colonnes privées, cas négatifs DML imbriqué/SELECT INTO/données Auth/secrets/RPC mutatrice, présence de toutes les sections, comparaison des nouveaux noms/colonnes avec les sources locales, ancien multi-résultat refusé par le nouveau contrat de restitution. Les 31 bindings précédents sont revérifiés inchangés. Aucun test natif/SQL distant ni compilation d'application ; ces tests ne démontrent pas l'exécution réussie de V2 sur le serveur PostgreSQL réel.

**GO pour ce contrôle propriétaire read-only uniquement.** Après réception du JSON, consolider une seule liste d'interventions ordonnée : droits et plan technique bornés/Storage/liaisons Supabase → ressources locales PDF-DOCX/FR-AR et références privées de clés → configurations HTTPS/Email/WhatsApp/Sheets et scopes opérationnels retenus → GO global avant unique bascule. Aucun module n'est retiré ; les E1/E2 restants, négatifs interagences, audit redesign/RTL/mobile/accessibilité et prérequis de production restent ouverts. Pas de génération de secret, activation, mutation, migration, build, arrêt, commit, push ou déploiement dans cette préparation.
