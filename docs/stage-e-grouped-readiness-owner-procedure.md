# ContratPro — contrôle propriétaire consolidé des prérequis

**Suivi 2026-11-30 :** V1 exécuté une fois par le propriétaire, seul bucket count1/private true observable. Ne pas rejouer. [Procédure V2 avec un résultat JSON unique pour les contrôles restants](stage-e-grouped-readiness-v2.md). Le texte ci-dessous conserve la procédure historique, pas une instruction de la répéter.

2026-11-30 UTC. Autorisation propriétaire : exécution manuelle du seul complément read-only préparé dans le projet de développement `gllsiklbvqpxzucvkehw`. Aucune activation, modification distante, génération de secret, compilation ou interruption du serveur autorisée par cette étape. Objectif ultérieur : préparer le maximum de parcours complets, écritures/génération PDF-DOCX/signatures incluses, avant une bascule groupée ; pas une réduction du MVP aux lectures.

## Fichier et garanties vérifiées

`scripts/stage-e-grouped/readiness-readonly.sql`

SHA-256 : `6885c80f2f471a9b0b7650bc1abc84f8244f80afa872a8bc1ff9c15acc048e64`.

Le manifest du lot a été revérifié localement : `a9a3177e3ec337b427e7f070735b9d0199aa1ab4881ac1ccf46702a2a12c6c0e`, 31 bindings concordants. Aucun fichier du lot n'a été changé pour cette procédure.

- `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY`.
- `statement_timeout=5s` **par instruction**, `lock_timeout=1s`, `idle_in_transaction_session_timeout=30s` ; cette dernière borne l'inactivité, pas la durée totale du lot.
- `search_path=pg_catalog`, `row_security=on`, puis cinq SELECT et `ROLLBACK` final.
- Aucune instruction INSERT/UPDATE/DELETE/DDL/GRANT/REVOKE ; aucune RPC métier ou fonction de rafraîchissement billing appelée.
- Aucune valeur de clé, mot de passe, token, ligne Auth, contenu Storage ou définition privée de fonction retournée. Les sorties sont métadonnées, permissions et configuration technique de plan ; ne pas publier ces dernières comme documentation publique.
- Présence d'un singleton gateway ne prouve pas la concordance de sa clé avec le runtime. Des métadonnées sous postgres ne prouvent pas l'autorisation sous JWT utilisateur. Le projet Dashboard doit être vérifié manuellement : les assertions SQL ne peuvent pas certifier le project reference à elles seules.

## Procédure exacte

1. Laisser le terminal du serveur et son environnement intacts. Dans un autre PowerShell, copier le fichier après contrôle du hash :

```powershell
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
$cpReadinessSql = 'C:\Users\lenovo\contratpro\scripts\stage-e-grouped\readiness-readonly.sql'
$cpReadinessExpected = '6885c80f2f471a9b0b7650bc1abc84f8244f80afa872a8bc1ff9c15acc048e64'
if ((Get-FileHash -LiteralPath $cpReadinessSql -Algorithm SHA256).Hash.ToLowerInvariant() -ne $cpReadinessExpected) {
    throw 'READINESS_HASH_MISMATCH — arrêt ; ne pas copier ou exécuter.'
}
Get-Content -LiteralPath $cpReadinessSql -Raw -Encoding utf8 | Set-Clipboard
Write-Output 'READINESS_SQL_VERIFIED_AND_COPIED_NOT_EXECUTED'
```

2. Dans Supabase Dashboard, ouvrir le projet de référence exacte `gllsiklbvqpxzucvkehw`, puis SQL Editor, nouvelle requête. La branche main étiquetée PRODUCTION est celle du projet dédié au développement déjà confirmé ; ne pas sélectionner un autre projet. Vérifier base `postgres` et rôle d'exécution `postgres` ; ne créer/modifier aucun rôle pour cela.
3. Coller **tout** le fichier, de ses commentaires/BEGIN jusqu'au `ROLLBACK;`. Ne pas ajouter d'instruction, modifier les délais ou isoler un SELECT. Sélectionner tout le bloc et cliquer une seule fois sur Run. Aucune migration n'est à coller.
4. Conserver les résultats disponibles et le statut final. Le fichier contient cinq SELECT : ne pas supposer que la version du SQL Editor présente cinq jeux de résultats. S'il ne montre que le dernier, transmettre ce résultat et cette limitation ; **ne pas rejouer le lot ou sélectionner ses fragments pour tenter de récolter les autres**. Une éventuelle adaptation de restitution devra conserver le snapshot et être revue séparément.
5. En cas d'erreur/timeout : arrêter, ne rien corriger ni rejouer. Transmettre seulement code SQLSTATE/message/étape affichés, sans secret. Ne pas prétendre que le ROLLBACK final a été atteint si l'exécution s'est arrêtée avant. Si la connexion transactionnelle d'origine est maintenue et accessible, `ROLLBACK;` seul peut la fermer ; une nouvelle requête sur une autre connexion ne prouve pas la fermeture de la précédente. Le garde d'inactivité de 30s reste en place. Aucune modification des limites pour poursuivre.

## Résultats à transmettre

Uniquement les sorties JSON visibles des SELECT, sans capture de configuration, cookie, header, HAR ou identifiant de connexion :

1. Binding/agence unique, état d'abonnement, échéances booléennes, features/limites techniques et permissions explicites du créateur.
2. Sept lignes `gateway/configured`, jamais les secrets.
3. Métadonnées RPC : existence, owner, propriétés et EXECUTE.
4. Métadonnées tables : existence, owner, RLS/FORCE RLS et compte de policies.
5. `contract_document_bucket_count` et `bucket_private`.

Signaler le statut global et combien de jeux de résultats le SQL Editor a effectivement présentés. Repères attendus : binding true, agence active unique 1, bucket count 1/private true. Un NULL d'abonnement ou un gateway false est une information de configuration à examiner, pas une permission d'ajouter un plan/une clé. Les grants anon et FORCE RLS se comparent au contrat précis de chaque objet, pas à une règle universelle.

## Suite après réception — une seule liste d'interventions

La liste définitive sera déduite de l'évidence, sans inventer de compte, permission ou abonnement :

1. **Supabase / habilitations et quotas** : relever les bindings réellement manquants ; établir la voie d'administration valide, les droits tenant-scoped, le plan d'essai technique borné et ses limites avant les écritures métier ; vérifier Storage et désignation explicite du signataire. Aucun grant global au propriétaire, changement de rôle du dernier owner ou usurpation AAL/JWT.
2. **Local / ressources et runtime** : préparer la configuration serveur privée séparément de l'environnement actif, les références de clés correspondant aux gateways requises, la police FR/AR/licence/empreinte, la conversion DOCX et ses limites, puis le profil complet de flags prêt à tester. Aucune génération/provision de secret maintenant ; aucun nouveau moteur/Docker/VM installé implicitement. Une clé billing de transport inutilisée ou un worker exclu n'est pas rendu obligatoire pour les lectures/agence RPC qui n'en dépendent pas.
3. **Fournisseurs / origine** : décider avant la même bascule si Email métier, WhatsApp réel et Sheets doivent être inclus ; alors préparer origine HTTPS/callbacks et adaptation approuvée du preload lié à localhost, identités Resend/webhook, OAuth Google/destinations contrôlées, permissions et budgets. SMTP Auth ne remplace pas Resend métier. Workers/rappels/rotation/cleanup exigent des scopes propres ; les paiements commerciaux nécessitent aussi l'adaptateur concret encore absent.
4. **GO global** : figer les actions synthétiques autorisées et tous les prérequis retenus ; tester hors environnement actif ; seulement après autorisation distincte, une compilation finale et un redémarrage standalone, puis acceptation réelle transverse.

Tous les parcours MVP, les E1/E2 restants, les négatifs interagences, FR/AR/RTL/mobile/accessibilité et l'audit du redesign restent ouverts où non acceptés. Les exigences de production, récupération et décisions commerciales/légales restent conservées. Aucun commit/push/déploiement.
