# E3 — préparation du checkpoint Git

Date : 8 décembre 2026 UTC. **E3 CLOSED — GIT CHECKPOINT READY**, sous réserve de l’autorisation explicite du propriétaire avant toute création de commit ou tout push et d’une nouvelle comparaison du remote au moment du push.

## Base et synchronisation

Branche `main`. HEAD et référence locale `origin/main` : `4482af98c5c8eb8b508d0dc50037f8811d9662eb` (`chore: checkpoint SmartRentSign managed MVP through E3 archive acceptance`). La pointe réelle de `refs/heads/main` a été vérifiée par `git ls-remote origin refs/heads/main` et correspond exactement. Le fetch initial a échoué sur l’écriture de `.git/FETCH_HEAD` dans le bac à sable ; la comparaison distante directe en lecture seule a ensuite réussi dans le contexte autorisé. Aucun fetch réussi, merge, rebase, stage, commit ou push n’est revendiqué. Index initial vide.

## Clôture fonctionnelle et périmètre

Les confirmations finales opérateur et le SQL indépendant 11/11 clôturent la concurrence A04 FR/AR : même identité, deux modifications obsolètes refusées, message AR en arabe, actions de rafraîchissement fonctionnelles et deux interfaces à 31010. État final unique actif v2/31010, huit autres champs inchangés. Voir la [revue des critères E3](stage-e-e3-closure.md). Les incidents et variantes d’origine restent conservés, y compris `renault`/`clio`. Ni l’isolation bornée ni le SQL postgres ne sont extrapolés aux autres rôles/RPC/Storage/modules.

L’intégralité du MVP et les 14 groupes E0–E11 restent conservés. Le défaut d’éligibilité du permis expiré reste explicitement à qualifier dans E4 avant confirmation/départ. Aucun E4 implémenté, aucune nouvelle mutation distante, migration, permission, compilation, relance ou déploiement.

## Fichiers examinés et décisions

La liste d’inclusion contient 89 chemins explicites : [manifeste public](stage-e-e3-checkpoint-files.txt). SHA-256 du manifeste : `9F264C9007C8587A4D4906801A6290CE5A6CCD4940B30D1185DA4615BFD82A32`. Chaque fichier modifié/nouveau non ignoré est classé ; les deux pointeurs générés ci-dessous sont les seules exclusions de cet inventaire. Ne pas utiliser git add . ou git add -A.

| Lot de commit proposé | Fichiers | Revue et contenu |
| --- | ---: | --- |
| 1 — retours métier Clients/Véhicules | 28 | Routes liste/détail, handlers, feedback borné agence/utilisateur/langue/révision, navigation avec état confirmé, doublons et réponses incertaines, conflit atomique de version FR/AR, tests associés et modes Next séparés. Aucun élargissement de permissions. |
| 2 — qualification E3 et outils opérateur | 50 | Tests A04 du vrai formulaire/transport simulé, tests PostgreSQL en mémoire, 13 modèles SQL de lecture seule, capture/reprise/rejeu historiques et transfert privé, lanceur/contrôles HTTPS/rollback, relais, exclusions et conservation exacte des octets SHA. |
| 3 — preuves et clôture | 11 | Tracker, plan MVP, plan d’acceptation, procédures historiques explicitement closes, matrice de clôture, ce bilan et manifeste. Aucun identifiant privé ni capture réelle. |

La revue porte sur le diff suivi et les nouveaux fichiers : correction, interfaces/architecture, erreurs et concurrence, limites d’autorisation, sorties publiques/privées et coût des nouvelles relectures. Les deux relectures supplémentaires pertinentes sont bornées à la fiche et à la mutation ; listes et pagination restent inchangées dans leur contrat. Les helpers de feedback ne confèrent aucun droit : les enregistrements restent relus sous le contexte agence normal.

Deux corrections de qualification ont été faites : le parcours MVP hors requête simule désormais le cookie store absent, comme les nouveaux composants serveur le demandent ; un test SQL vérifie explicitement une ligne avant d’accéder au résultat sous TypeScript strict. Aucun code métier nouveau pour corriger ces deux échecs de tests. `.gitattributes` protège les scripts navigateur et PowerShell A04 ainsi que le manifeste liés par SHA-256 contre la conversion des fins de ligne ; aucun octet de ces scripts n’a été changé. `.gitignore` exclut le build concurrence et les exports privés connus.

### Exclusions

- `apps/web/next-env.d.ts` et `apps/web/tsconfig.json` : seules différences locales de pointeurs Next générés, laissées sur disque et absentes du manifeste. Ne pas les restaurer ou les inclure implicitement.
- Builds `.next*`, caches, `node_modules`, fichiers `tsbuildinfo`, journaux et `.tmp/` : exclus et conservés localement sans suppression. Le build actif n’est pas un livrable Git.
- `.env*` sauf exemple existant, clés et secrets, captures réseau HAR, liaison `srs-a04-binding*.json`, snapshot `srs-e3-a04-owner-snapshot*.json`, dossiers privés A04 et `a04-postcheck.private.sql` : hors checkpoint. Les vrais exports sont hors dépôt selon la procédure ; ils ne sont pas ouverts pour cette revue.
- Les SQL publics avec placeholders sont inclus ; aucun SQL lié aux UUID privés, JSON d’état navigateur, cookie/JWT ou export privé n’est inclus. Aucun fichier JSON nouveau n’est candidat.

Le scan des contenus candidats n’a détecté ni clé privée réelle, JWT, URI PostgreSQL avec mot de passe, secret fournisseur réel ni UUID métier réel. Les occurrences UUID sont confinées à 22 fichiers de tests synthétiques. Trois alertes de motif ont été examinées : adresse publique fixe d’expéditeur (code et test) et fausse clé privée Supabase du test de refus ; elles ne constituent pas des secrets. Les 360 liens locaux des documents candidats sont résolus et le profil d’activation est inchangé avec ses 14 modules. Ce contrôle est borné au contenu candidat et ne prétend pas auditer tout l’historique Git ni les fichiers privés exclus.

## Validations locales

| Vérification | Résultat |
| --- | --- |
| Web ciblé élargi | 32 fichiers / 431 cas couverts. Première passe : 429 PASS, 2 échecs du mock cookie dans le parcours MVP. Après correction du seul mock : fichier complet 28/28 PASS ; aucun autre fichier Web n’a changé. |
| PostgreSQL embarqué | 7 fichiers / 7 tests PASS (tests à scénarios multiples). Après l’assertion TypeScript précisée, le fichier concerné a été relancé : PASS. Aucune base distante. |
| Outils Node/PowerShell et relais | 30 cas distincts PASS : 22 capture/transfert/guards/launcher et 8 relais. Huit contrôles exigeant PowerShell avaient échoué avant démarrage par EACCES ; les quatre fichiers concernés ont ensuite passé 13/13 dans le contexte local autorisé. Aucun résultat EACCES n’est présenté comme défaut applicatif. |
| TypeScript | Web et database `tsc --noEmit --incremental false` PASS ; projection candidate vérifiée avec les deux pointeurs exclus repris de HEAD, puis restauration exacte des pointeurs locaux : PASS. Aucune génération Next/build. |
| ESLint | 39 fichiers TypeScript/TSX candidats, avec la configuration de chaque workspace : PASS, zéro avertissement. Le premier lancement depuis la racine sans configuration ESLint était invalide ; il est remplacé par ces contrôles workspace. |
| Syntaxe JavaScript et SQL | 20 fichiers JS/MJS analysés ; 13 SQL parsés en AST, transaction READ ONLY + ROLLBACK et absence de DML/DDL/verrou/call/do : PASS. |
| Sensibilité à la régression | Inversion temporaire du garde de version local : tests en échec comme attendu ; octets originaux restaurés et empreinte identique ; suite restaurée 46/46 PASS. Aucun rebuild ni effet distant. |
| Confidentialité / intégrité Git | Inventaire complet, exclusions testées avec check-ignore, scan assaini, empreintes liées des outils contrôlées par tests, protection des fins de ligne et diff --check : PASS. |

Commandes principales utilisées (depuis le workspace correspondant, via lean-ctx ; aucun npm verify/build) :

```text
apps/web: node ../../node_modules/vitest/vitest.mjs run src/components src/clients/handler.test.ts src/vehicles --maxWorkers=1
apps/web: node ../../node_modules/vitest/vitest.mjs run src/components/mvp-journey.test.ts --maxWorkers=1
apps/web: node ../../node_modules/vitest/vitest.mjs run src/vehicles/persistence.test.ts --maxWorkers=1
packages/infrastructure/database: node ../../../node_modules/vitest/vitest.mjs run tests/client-receipt-boundary.test.ts tests/e3-client-trio-postcheck.test.ts tests/vehicle-module.test.ts tests/e3-a04-case-postcheck.test.ts tests/e3-a04-concurrency-postcheck.test.ts tests/e3-a04-incident.test.ts tests/e3-a04-postcheck.test.ts --maxWorkers=1
node --test scripts/stage-e-grouped/a04-browser.test.mjs scripts/stage-e-grouped/a04-case-operator.test.mjs scripts/stage-e-grouped/a04-file-transfer.test.mjs scripts/stage-e-grouped/a04-incident-recover.test.mjs scripts/stage-e-grouped/a04-recovery-operator.test.mjs scripts/stage-e-grouped/e3-concurrency-cutover.test.mjs scripts/stage-e-grouped/cloudflare-start.test.mjs
node --test scripts/stage-e-grouped/cloudflare-ingress.test.mjs
```

Les scripts temporaires d’inventaire, lint/AST et sensibilité restent dans `.tmp/`, ignorés ; ils ne font pas partie des fichiers à committer. Ces preuves sont locales, distinctes des preuves réelles Dev déjà rapportées. Le build HTTPS accepté est réutilisé ; aucun rebuild n’est requis pour des changements de documentation, attributs Git ou tests.

## Plan de commit + push — non exécuté

1. Après autorisation, refaire la comparaison HEAD/remote : si origin/main a changé depuis la base, arrêter avant push et revoir la divergence. Revalider le manifeste/son empreinte et les fichiers candidats ; ne pas reprendre aveuglément une liste devenue obsolète.
2. Préparer trois commits cohérents, dans cet ordre : `fix: confirm client and vehicle mutations and reject stale drafts` (lot 1), `test: qualify E3 fixtures and preserve operator evidence` (lot 2), `docs: close E3 managed acceptance before E4` (lot 3). Les chemins de chaque lot sont énumérés plus bas ; aucune nouvelle migration ou configuration privée.
3. Pour chaque lot, utiliser les chemins exacts du manifeste avec `git --literal-pathspecs add -- <chemins-du-lot>` (les crochets de routes sont littéraux), vérifier `git diff --cached --check` et la liste staged avant commit. Les seuls résidus prévus sont les deux pointeurs générés exclus ; tout autre résidu demande une revue.
4. Avant le push, vérifier à nouveau la pointe distante et la filiation, puis push normal `git push origin main`, sans force. Vérifier ensuite que le SHA distant égale le nouveau HEAD et que les seuls résidus sont les exclusions annoncées.
5. E4 commence uniquement après ce checkpoint effectivement committé et poussé. Pour le moment aucun commit/push n’est effectué ; aucune approbation n’est déduite de ce document.

## Liste complète par lot

### Lot 1

```text
apps/web/next.config.ts
apps/web/src/agency/mutation-feedback.ts
apps/web/src/app/[locale]/app/clients/[clientId]/page.tsx
apps/web/src/app/[locale]/app/clients/page.tsx
apps/web/src/app/[locale]/app/vehicles/[vehicleId]/page.tsx
apps/web/src/app/[locale]/app/vehicles/page.tsx
apps/web/src/clients/handler.test.ts
apps/web/src/clients/handler.ts
apps/web/src/components/client-creation-retry.test.tsx
apps/web/src/components/client-feedback.test.tsx
apps/web/src/components/client-form.tsx
apps/web/src/components/client-list.tsx
apps/web/src/components/clients.test.ts
apps/web/src/components/mutation-feedback.tsx
apps/web/src/components/mvp-journey.test.ts
apps/web/src/components/vehicle-archive.tsx
apps/web/src/components/vehicle-draft.tsx
apps/web/src/components/vehicle-feedback.test.tsx
apps/web/src/components/vehicle-list.tsx
apps/web/src/components/vehicle-module.test.tsx
apps/web/src/components/vehicle-persistence.test.ts
apps/web/src/components/vehicles.test.ts
apps/web/src/i18n/clients.ts
apps/web/src/i18n/vehicles.ts
apps/web/src/vehicles/data.ts
apps/web/src/vehicles/handler.ts
apps/web/src/vehicles/persistence.test.ts
apps/web/src/vehicles/save.ts
```

### Lot 2

```text
.gitattributes
.gitignore
apps/web/src/components/a04-capture-v2.test.tsx
apps/web/src/components/a04-case-resume.test.tsx
apps/web/src/components/a04-incident.test.tsx
apps/web/src/vehicles/a04-isolation.test.ts
packages/infrastructure/database/tests/client-receipt-boundary.test.ts
packages/infrastructure/database/tests/e3-a04-case-postcheck.test.ts
packages/infrastructure/database/tests/e3-a04-concurrency-postcheck.test.ts
packages/infrastructure/database/tests/e3-a04-incident.test.ts
packages/infrastructure/database/tests/e3-a04-postcheck.test.ts
packages/infrastructure/database/tests/e3-client-trio-postcheck.test.ts
packages/infrastructure/database/tests/vehicle-module.test.ts
scripts/stage-e-grouped/a04-artifact-audit.mjs
scripts/stage-e-grouped/a04-binding-download.browser.js
scripts/stage-e-grouped/a04-browser.test.mjs
scripts/stage-e-grouped/a04-capture-v2.browser.js
scripts/stage-e-grouped/a04-capture.browser.js
scripts/stage-e-grouped/a04-case-operator.ps1
scripts/stage-e-grouped/a04-case-operator.test.mjs
scripts/stage-e-grouped/a04-case-replay.browser.js
scripts/stage-e-grouped/a04-case-resume.browser.js
scripts/stage-e-grouped/a04-file-transfer.test.mjs
scripts/stage-e-grouped/a04-incident-recover.browser.js
scripts/stage-e-grouped/a04-incident-recover.test.mjs
scripts/stage-e-grouped/a04-isolation.browser.js
scripts/stage-e-grouped/a04-postcheck-from-file.ps1
scripts/stage-e-grouped/a04-recovery-operator.ps1
scripts/stage-e-grouped/a04-recovery-operator.test.mjs
scripts/stage-e-grouped/a04-replay-v2.browser.js
scripts/stage-e-grouped/a04-replay.browser.js
scripts/stage-e-grouped/build-team-roles.mjs
scripts/stage-e-grouped/check-team-roles-live.mjs
scripts/stage-e-grouped/cloudflare-start.mjs
scripts/stage-e-grouped/cloudflare-start.test.mjs
scripts/stage-e-grouped/e3-concurrency-cutover.test.mjs
scripts/stage-e-grouped/start-recovery.ps1
supabase/verification/stage-e-d04-fields-diagnostic.readonly.sql
supabase/verification/stage-e-d04-postcheck.readonly.sql
supabase/verification/stage-e-fixture-integrity-postcheck.readonly.sql
supabase/verification/stage-e-isolation-targets-precheck.readonly.sql
supabase/verification/stage-e-vehicle-a01-concurrency-postcheck.readonly.sql
supabase/verification/stage-e-vehicle-a01-postcheck.readonly.sql
supabase/verification/stage-e-vehicle-a01-version-diagnostic.readonly.sql
supabase/verification/stage-e-vehicle-a02-fields-diagnostic.readonly.sql
supabase/verification/stage-e-vehicle-a02-postcheck.readonly.sql
supabase/verification/stage-e-vehicle-a04-case-postcheck.readonly.sql
supabase/verification/stage-e-vehicle-a04-concurrency-postcheck.readonly.sql
supabase/verification/stage-e-vehicle-a04-incident.readonly.sql
supabase/verification/stage-e-vehicle-a04-postcheck.readonly.sql
```

### Lot 3

```text
docs/mvp-completion-plan.md
docs/mvp-tracker.md
docs/stage-e-a04-b-to-a-isolation.md
docs/stage-e-a04-concurrency-fr-ar.md
docs/stage-e-a04-existing-capture.md
docs/stage-e-a04-postcheck-file-transfer.md
docs/stage-e-a04-recovery-v2.md
docs/stage-e-e3-checkpoint-files.txt
docs/stage-e-e3-closure.md
docs/stage-e-e3-git-checkpoint.md
docs/stage-e-managed-acceptance-plan.md
```

**Verdicts : E3 CLOSED ; GIT CHECKPOINT READY (préparé, non committé/non poussé).**
