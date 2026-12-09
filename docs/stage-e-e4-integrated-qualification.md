# E4.5 — Qualification locale intégrée et préparation de l'acceptation réelle

9 décembre 2026 UTC. E4.4 LOCAL QUALIFIED est explicitement accepté par le propriétaire. E3 reste CLOSED au checkpoint poussé `b1942c5f8c04820b8bca069e7da6d371faced981`. Ce lot ne commence pas E4.6 et n'autorise aucune activation distante. Les résultats historiques E4.1–4.4 restent distincts des nouvelles exécutions ci-dessous.

## 1. Baseline et intégrité

HEAD est le checkpoint E3, index vide. Les deux pointeurs Next restent modifiés comme à l'entrée, octets conservés et exclus du futur checkpoint. Aucun fichier métier, migration qualifiée, test E4.1–4.4 ou fixture existante n'est modifié dans E4.5. Le manifeste d'entrée local `.tmp/e45-baseline.json` contient 2 144 fichiers publics suivis ou non ignorés ; les fichiers privés ignorés ne sont pas ouverts pour ce contrôle.

| Migration non appliquée à Dev | SHA-256 exact, vérifié |
| --- | --- |
| 0033 — éligibilité | `AC023FC70F3C3CD2D09CF45F9049AE0B82D607C76189BD3636E2CF8FC084C925` |
| 0034 — inspections/disponibilité | `789BEA6C13A241F27C6A4465D43C11F7A3AD3C8BE1A1CBAB3FED66BD0F5F582B` |
| 0035 — commandes/finance | `0835442491C2372544302826AC4089E6AB51D061A51FAA862D4CCC65F9270525` |
| 0036 — parcours documentaire | `7FF2DF5D9FE8B1FBA12AE3F2874EAABBFCE824E63859A6D056D0197F7458DDE9` |

Le manifeste documentaire `supabase/migration-candidates/development-history-0029-0032.json` désigne les variantes appliquées 0029, 0030 V2, 0031 V2 et 0032 V2, 33 lignes d'histoire et aucun rejeu automatique. Il reste inchangé. Il n'est ni une nouvelle interrogation distante ni une preuve de la pointe distante actuelle.

## 2. Composition PostgreSQL

Le nouveau runner `scripts/stage-e-grouped/e4-integrated-qualification.local.mjs` réutilise la baseline synthétique d'éligibilité et les contrôles natifs E4.4 sans changer leurs fichiers. PostgreSQL natif **17.11**, binaires déjà présents vérifiés contre leur manifeste, nouveau répertoire `.tmp/e45-integration`, port éphémère sur **127.0.0.1**, aucune URL de base environnementale et vérification de `data_directory` pour chaque connexion. Cluster arrêté dans `finally` après vérification de son identité ; aucun répertoire supprimé.

**Portée exacte de la baseline :** schémas/contrats locaux représentatifs, sources historiques de fondation et des modules chargées par la fixture, façades Auth/Storage synthétiques, marqueurs d'histoire antérieurs et reconstruction de la fonction A1 courante à partir des six remplacements 0031, source finale vérifiée. La fixture ne réexécute pas toutes les migrations déployées 0000–0032 octet pour octet et ne contient pas l'environnement Supabase managé. Les marqueurs ne prouvent pas l'exécution historique, et l'on ne revendique pas la parité des rôles provider, PostgREST, JWT réels, Storage ou fonctions hors périmètre représenté. Les quatre **candidats E4 complets et non amputés de leurs gardes** sont en revanche installés séquentiellement.

| Étape native nouvellement exécutée | Résultat |
| --- | --- |
| Précheck indépendant 0033, installation complète, postcheck | PASS ; 33→34 lignes, garde et verrous permis, empreintes métier/politiques/autorités inchangées ; rejeu refusé |
| Précheck 0034, installation complète, postcheck | PASS ; 34→35, inspections/occupation, invariance métier/autorités ; rejeu refusé |
| Précheck 0035, installation complète, postcheck | PASS ; 35→36, reçus et nouvelles commandes, anciennes autorités/politiques préservées ; rejeu refusé |
| Précheck 0036, installation complète, postcheck | PASS ; 36→37, projection/fraîcheur, ACL/configuration/OID existants préservés ; rejeu refusé |
| Nouveau postcheck intégré indépendant | **12/12 PASS** : sources composées, histoire/pointe, quatre versions, RLS forcée, absence d'écriture directe, rôles, absence de CREATE, ACL lecteur, index/contraintes valides, absence d'inspection en attente |
| Concurrence après installation séquentielle | **5/5 PASS**, mêmes scénarios pertinents d'archivage/confirmation et changement de parties/lecture d'aperçu qu'E4.4, désormais sur ce nouvel enchaînement complet ; attentes vérifiées par `pg_blocking_pids` |
| Postcheck de location privé lié | PASS sur cible synthétique, mauvais attendu refusé ; aucune liaison privée réelle générée |

Preuve native : `.tmp/e45-integration/1796841270093-1336/{integrated-installation.json,result.json,postgres.log}`. Le premier lancement restreint a échoué **avant démarrage** : `pg_ctl could not create restricted token: error code 87`. La même qualification a réussi dans le contexte hôte autorisé, sans modification système ni réduction de la sécurité PostgreSQL. Cet échec d'environnement est conservé ; il n'est pas présenté comme un échec de migration.

Les anciens pré/postchecks d'installation sont exécutés immédiatement dans leur phase : ne pas les exécuter tous à la fin en attendant leurs anciennes tailles d'histoire. Après 0036, utiliser le nouveau postcheck intégré. Les empreintes avant/après d'une phase doivent être comparées avant toute nouvelle activité métier.

## 3. Qualification fonctionnelle et régressions transversales

| Nouvelle exécution E4.5 | Résultat et limites |
| --- | --- |
| Web/backend, configuration offline | **2 506 tests PASS, 162 fichiers**, zéro échec et zéro test en attente dans cette sélection |
| Base : suite Vitest complète configurée | **860 tests PASS, 41 fichiers**, zéro échec et zéro test en attente ; mélange de PostgreSQL embarqué et tests statiques des sources/runner explicitement étiquetés |
| Préservation SQL des fixtures existantes, ajouté après la suite générale | Test ciblé distinct : résultat final consigné dans la section de vérification finale ; ne pas le compter comme une relance de la suite générale |
| Outils d'opérations/worker | **14 tests Node PASS** ; transports et tâches synthétiques, aucun worker de campagne lancé ni appel fournisseur |
| TypeScript | Web et base PASS, `tsc --noEmit --incremental false`, sans `next typegen` pour préserver les pointeurs |
| ESLint | Deux workspaces complets PASS, `--max-warnings=0` ; contrôle ciblé final du nouveau test base consigné ci-dessous |
| Diff/syntaxe | Contrôles finaux consignés ci-dessous ; aucun build exécuté |

Ne pas ajouter 1 365 + 2 506, 130 + 860 ou cinq anciens + cinq nouveaux : les sélections se recouvrent. Les rapports JSON de cette exécution restent `.tmp/e45-web-tests.json` et `.tmp/e45-database-tests.json`. Les exclusions explicites Web sont uniquement les deux acceptations Office native/conteneur : elles demandent les ressources E5 et ne sont pas lancées implicitement. La configuration offline bloque le chargement des `.env`, supprime les variables d'intégration héritées et ferme les connexions réseau externes. Les tests de worker ne démarrent pas de processus de worker réel.

| Couverture intégrée | Sources de preuve locales |
| --- | --- |
| Brouillons valides/expirés/incomplets ; principal/secondaire ; renouvellement courant | Suites éligibilité, commandes, persistance et PostgreSQL E4.1/E4.3/E4.4, nouvellement réexécutées dans la sélection générale |
| Disponibilité/calendrier, créneaux adjacents, chevauchements et occupation physique | Suites opérationnelles/locations/véhicules, gardes et concurrence native existantes ; seules les cinq courses documentaires sont nouvellement exécutées en natif ici, les autres résultats natifs antérieurs sont conservés |
| Modèle, archive avant confirmation, fraîcheur, mode sans modèle et numérotation | 20 tests composés E4.4 inclus dans la nouvelle suite ; RPC et PostgreSQL réels locaux ; preview PDF `pdf-lib` réel, Storage simulé |
| Départ inspecté, prolongation/recalcul, paiement/dépôt, retour inspecté, kilométrage/dette/historique | Parcours composé 36 h→60 h, deux conducteurs, inspection départ/retour, prix exact et dette/caution conservés ; suites E4.2/E4.3 et A1 |
| Idempotence et réponse perdue | Reçus E4.3, charges identiques, refus de clé réutilisée différemment, consultation sans effet, perte de réponse après commit et reprise même clé ; pas une preuve de durabilité navigateur |
| Isolation et permissions | SQL/handlers : autre agence, absence de droits, anon/service role, versions, ACL/RLS. JWT/claims synthétiques ; les sondes inter-agences réelles E3 ne sont pas rejouées |
| Documents/signatures historiques | Snapshots et octets PDF antérieurs conservés ; témoins SQL de signatures explicitement artificiels dans le composé ; tests internes de signature distincts. Aucune cérémonie E6 réelle déduite |
| Auth/sessions, agences/membres/rôles/signataires, clients, véhicules | Suites transversales Web et base incluses |
| Delivery/outbox, Sheets, abonnements/quotas/facturation, archives/opérations | Suites transversales incluses, API fournisseurs simulées/contrats locaux ; aucun envoi, OAuth réel, débit, fichier Sheets ou traitement de file réel |

Aucun défaut métier d'intégration n'a nécessité de modification du code applicatif ou des migrations. Tout futur défaut de source/permission/transition doit être diagnostiqué et soumis au propriétaire avant correction de la lignée qualifiée ; ne pas adapter les gardes pour faire passer Dev.

## 4. Preuves navigateur conservées

E4.4 accepté : quatre vues finales FR/AR 320/1440, RTL, clavier, noms accessibles, lecture composée, absence de débordement et d'erreur console applicative. Le harnais qualifié reste inchangé (`526D642FA1CD45755D50F92FB9F803D31E11FAC5910D9860F2B861180039B454`), comme le script minimal (`693AB10D02D538B45363B17A4997C4B13FBF6406A386D2AA576F823CC9E230A2`). Les 875 entrées du manifeste original restent identiques ; les nouveaux fichiers de qualification ne modifient pas les composants rendus. **Aucun rejeu navigateur inutile en E4.5.**

Le mécanisme Windows précis de l'échec GPU/renderer reste indéterminé ; son diagnostic local comparatif et son contournement par contexte autorisé ne sont pas une réparation de la cause profonde Windows. Ne pas utiliser `--no-sandbox`, désactiver le sandbox GPU, modifier une politique système ou toucher aux profils personnels.

## 5. Commandes incertaines : état réel et décision requise

| Situation | Comportement actuel et consigne |
| --- | --- |
| Réponse perdue après validation, composant encore monté | Corps/clé originaux en mémoire ; consultation du reçu et rejeu identique explicitement choisi. Succès/refus/conflit/lecture indisponible/inconnu distincts. Aucune relance automatique |
| Actualisation/navigation détruisant le composant | La commande React n'est pas un journal durable. Avertissement de sortie sur résultat incertain, mais il ne garantit ni conservation ni annulation de fermeture |
| Fermeture d'onglet, navigateur ou redémarrage PC | Mémoire perdue. Les reçus SQL validés persistent, pas forcément les octets originaux privés disponibles à l'opérateur. Ne pas créer une nouvelle clé ni reconstruire un corps |
| Autre compte ou changement d'agence | La consultation et la mutation restent soumises à l'agence canonique et à l'acteur membre courant. Un reçu d'un autre acteur n'est pas révélé par le lecteur. Ne jamais importer/rejouer un journal sous un autre contexte ; une mémoire résiduelle n'est pas une autorisation |

Le reçu de cycle de vie est lié à `(agency_id,actor_membership_id,request_id)` et à la commande exacte `(cible,opération,version,données)`. Les reçus A1 comparent aussi l'agence/action/input exacts. Le lecteur ne fournit pas un inventaire libre des commandes perdues. Une absence de reçu peut coïncider avec une commande encore en cours : **elle n'établit jamais définitivement une non-exécution**.

**Le mécanisme actuel est insuffisant pour qualifier un scénario réel de récupération après fermeture complète/redémarrage.** Il suffit pour une reprise dans le même composant avec original conservé ; ne pas généraliser. Cette limite bloque ce scénario E4.6 tant qu'une stratégie est approuvée, pas l'exactitude des transactions locales déjà testées.

Options proposées, aucune implémentée dans E4.5 :

1. **Fichier privé préparé avant envoi**, export explicite et contrôlé par l'opérateur, corps exact/clé/empreinte, liaison utilisateur canonique + membre + agence + cible + version + origine/build. Conservation dans un emplacement privé chiffré contrôlé, jamais Git/log/rapport ; rétention proposée 24 h après rapprochement, plafond 7 jours pour incident ouvert à arbitrer. Import d'abord en lecture/consultation, comparaison stricte du contexte, aucune requête de mutation à l'import. C'est la préparation la plus bornée pour la campagne ; le chiffrement et sa gestion de clé doivent être qualifiés, pas supposés.
2. **Journal serveur privé** avec stockage minimal, accès acteur/agence, rétention et intégrité, état préparé/envoyé/réconcilié. Meilleure continuité multiappareil mais nouvelle conception/autorité/surface de données à approuver ; ne pas élargir les RPC actuelles silencieusement.
3. **Rapprochement opérateur indépendant sans rejeu après perte**, en conservant auparavant une référence privée suffisante. Aucun stockage navigateur persistant ; une lecture SQL/registre peut établir un résultat validé, mais ne recrée pas la preuve des octets originaux et ne permet pas un rejeu strict quand ils sont perdus.

Décisions avant implémentation : option choisie, données autorisées, chiffrement et contrôle de clé, rétention, comportement si fichier absent/corrompu ou acteur révoqué, autorisation de rejeu humain après rapprochement. Tests requis : perte après commit et avant arrivée, commande encore en cours, F5/fermeture/PC, autre compte/agence, corruption/ancienne version/expiration, permissions révoquées, résultat non enregistré puis enregistré, aucun envoi à l'import, aucun effet double, aucune donnée sensible dans logs. Aucun stockage persistant navigateur ajouté.

## 6. Avenants : contrat actuel et arbitrages

Les licences courantes des deux conducteurs sont réévaluées aux transitions admises ; renouveler un permis ne modifie pas les parties ni les PDF historiques. Une prolongation incrémente la version/recalcule le prix et annule les sessions de signature en attente selon le contrat existant ; les signatures terminées restent dans l'historique. Ni une confirmation ni un retour ne signifient signature ou solde financier. Aucune obligation de signature avant départ n'est introduite dans ce lot.

| Décision à arbitrer | Options et implication |
| --- | --- |
| Permis renouvelé après confirmation/signature | Conserver seulement la preuve d'éligibilité courante dans l'historique ; ou émettre un avenant documentaire lié à la version et, si décidé, le faire signer. Dans les deux cas l'ancien PDF reste immuable |
| Prolongation modifiant prix/dates | Nouvelle version documentaire explicite ou avenant lié au contrat ; décider quand émission obligatoire et nouvelle signature agence puis client requise |
| Portée de signature et poursuite opérationnelle | Décider si l'attente d'une nouvelle signature bloque une transition future ; ne pas inférer ce blocage des règles actuelles qui n'en disposent pas |
| Inspection documentaire | Annexe versionnée liée aux véritables inspections persistées : exigences E5/E6 maintenues, pas remplacées par une note libre ou une reconstruction historique |

E5 doit fournir modèle actif/versionné, clauses/champs/zones, polices FR/AR, PDF/DOCX et Storage privé qualifiés ; E6 doit qualifier l'ordre agence→client, consentements, preuve et PDF final. Aucun arbitrage juridique n'est décidé silencieusement, aucune signature historique réécrite. Ces critères ne sont ni supprimés ni implicitement reportés hors MVP.

## 7. Activation Supabase Dev — procédure préparée, non exécutée

Ne pas lancer les migrations depuis le runner synthétique. Dans un futur créneau **explicitement autorisé**, l'opérateur utilise SQL Editor du projet Dev désigné. Aucun script de ce lot ne contacte ce projet.

1. Vérifier en privé l'identité du projet Dev, l'hôte, le compte SQL Editor et la version PostgreSQL exigée 17.11 ; ne pas se fier au seul nom de base `postgres`. Relire l'histoire distante exacte (33 entrées jusqu'à 0032 V2) et les sources attendues ; tout écart impose arrêt et diagnostic, jamais modification du SQL qualifié.
2. Préparer une sauvegarde Dev cohérente schémas/données/autorités/histoire et, séparément, les objets Storage référencés et leurs sommes. Vérifier date, cible, intégrité, emplacement privé et possibilité de restauration sur cible **isolée autorisée**, jamais écrasement du Dev actif. Si aucune restauration vérifiée ou point de récupération approprié n'est disponible, activation bloquée. Les tests de backup locaux ne prouvent pas une sauvegarde Dev actuelle.
3. Suspendre les écritures métier pendant chaque paire avant/après ; conserver en privé le snapshot des ressources et fixtures existantes. Le nouveau SQL de préservation compare toutes les lignes clients/véhicules des agences A/B, y compris archivées, sans les exposer ; A04 doit rester actif v2/31010, `renault/clio`, autres champs conformes. Il ne modifie aucune fixture et ne rejoue pas son idempotence ou ses sondes. Le vieux postcheck E3 d'inventaire antérieur n'est pas une baseline finale complète : il omet A04 et porte des effectifs historiques ; ne pas le substituer au nouveau snapshot.
4. Vérifier le SHA-256 de 0033 et de son SQL indépendant. Exécuter le **précheck** jusqu'à ROLLBACK : statut PRECHECK_READY et chaque contrôle vrai, conserver les empreintes. Exécuter une seule fois le fichier complet 0033 BEGIN→COMMIT. Puis exécuter le même SQL indépendant : POSTCHECK_PASSED, 34 entrées, pointe 0033 et égalité des empreintes prévues.
5. Même séquence pour 0034 (35 entrées), 0035 (36), 0036 (37), chacune avec ses propres sources/préconditions et postcheck immédiat. Ne pas utiliser une ancienne requête de phase pour conclure au stade suivant.
6. Exécuter le postcheck intégré final : 12/12 vrais, puis comparer le snapshot global des fixtures/ressources avec celui d'avant 0033. Aucune création de fixture E4 avant autorisation séparée.

| Résultat d'une application | Décision opérateur |
| --- | --- |
| Non lancée, pas de SQL envoyé | Rester au précheck ; aucune migration présumée appliquée |
| Erreur transactionnelle explicite avec rollback confirmé | Vérifier histoire ET absence des nouveaux objets/source partielle ; conserver l'erreur. Toute nouvelle tentative demande rapprochement/autorisation, pas boucle automatique |
| Commit confirmé et postcheck PASS | Consommer l'étape, conserver la preuve, passer à la suivante ; jamais rejouer la même migration |
| Connexion/réponse perdue, résultat incertain | Arrêter. Lire histoire, sources, objets et postcheck avant toute décision. Une absence de ligne vue pendant l'exécution ne prouve pas l'annulation. Attendre la fin/établir l'absence de transaction active ; ne pas renvoyer aveuglément |
| Histoire/objets partiels ou empreinte modifiée | Arrêt de campagne, lecture indépendante et diagnostic. Pas de DROP, migration inverse, changement de garde ou restauration automatique |

Rollback applicatif et récupération base sont distincts. Remettre un ancien build ne supprime pas les migrations ni leurs effets ; le build E3 ne connaît pas tous les refus métier E4. Après incident, suspendre les écritures, diagnostiquer et n'utiliser une restauration ou correction forward qu'après autorisation concrète. Aucun SQL down destructif préparé.

Empreintes des SQL publics d'installation :

| SQL indépendant | SHA-256 |
| --- | --- |
| `stage-e-e4-driver-eligibility.readonly.sql` | `EFEBE685AC0E62037A266DD6DD897B5D63DD3EF87836D97F53AA277A2C737D78` |
| `stage-e-e4-operational.readonly.sql` | `5864788E26867614DDB6F8D5505FAE6E2848F72DFF69B54932F7DDC78ACB0BA1` |
| `stage-e-e4-financial.readonly.sql` | `21C463CED7827BCFD847459145CDA9D96C5FB204FB78E0A141E79BF01788ABDB` |
| `stage-e-e4-workflow.readonly.sql` | `2DBD13650BAA3A13DEE5422F59C4682C14F4A1D2B90D61A362FEC9A9B6173D54` |
| `stage-e-e4-integrated.readonly.sql` | `77F64D20A770CCA6D339E5010DAE8EDC414230EDAC5FE4C2E7C3022EAE9A76AB` |

Copie opérateur future d'un fichier public vérifié, sans JSON privé ni effet SQL automatique :

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro'
function Copy-E45VerifiedSql {
    param([Parameter(Mandatory)][string]$RelativePath,
          [Parameter(Mandatory)][ValidatePattern('^[A-Fa-f0-9]{64}$')][string]$ExpectedSha256)
    $e45Path = (Resolve-Path -LiteralPath $RelativePath).Path
    $e45Root = (Resolve-Path -LiteralPath '.').Path + [IO.Path]::DirectorySeparatorChar
    if (-not $e45Path.StartsWith($e45Root, [StringComparison]::OrdinalIgnoreCase)) { throw 'Chemin hors depot.' }
    if ((Get-FileHash -LiteralPath $e45Path -Algorithm SHA256).Hash -ine $ExpectedSha256) { throw 'SHA-256 different : arret.' }
    Set-Clipboard -Value ([IO.File]::ReadAllText($e45Path))
    if ((Get-Clipboard -Raw).TrimEnd() -cne ([IO.File]::ReadAllText($e45Path)).TrimEnd()) { throw 'Copie non confirmee.' }
}
Copy-E45VerifiedSql -RelativePath '.\supabase\verification\stage-e-e4-driver-eligibility.readonly.sql' -ExpectedSha256 'EFEBE685AC0E62037A266DD6DD897B5D63DD3EF87836D97F53AA277A2C737D78'
```

Cette commande ne constitue pas une autorisation d'application. Pour les fichiers de migration et étapes suivantes, réutiliser la fonction avec le chemin exact du manifeste et son SHA approuvé, une étape à la fois après contrôle opérateur. Si le presse-papiers public ne fonctionne pas, ouvrir le fichier public exact et comparer son hash ; aucune liaison privée JSON ne doit dépendre de cette copie. Les futurs postchecks de cible utilisent une copie privée liée par fichier, jamais un UUID dans Git.

## 8. Préparation du build et de la bascule — aucune compilation

Scripts examinés : `build-team-roles.mjs`, `start-recovery.ps1`, `cloudflare-start.mjs`, `check-team-roles-live.mjs`, `next.config.ts`. Ils protègent les builds précédents, identités/manifestes, ressources encodées, copies statiques, ports loopback, relais et profils privés. **Ils ne disposent pas actuellement d'un mode E4 dédié.** Ne pas passer un flag inventé `--e4` : le sélecteur actuel de build retomberait sur une phase E3/team-roles, et Next n'a pas de `distDir` E4 déclaré. Ce constat est un prérequis technique restant, pas un motif pour lancer un ancien script sous une fausse identité E4.

Préparation proposée avant toute compilation autorisée : ajouter puis qualifier localement un mode E4 explicite aux outils de build/lancement/HTTPS et à la sélection de sortie, sans modifier le parcours métier ni compiler. Rejeter les modes inconnus, choisir un dossier candidat neuf `.next-srs-e4-dev`, conserver le build E3 `6vNajJ4W7ezYwAwrbY99V` et son standalone/server/static intacts par empreintes. Le futur manifeste doit lier sources, quatre migrations, flags et BUILD_ID ; garder les pointeurs Next exacts dans un `finally`.

Procédure future après qualification de ces outils ET autorisation de build distincte :

1. Vérifier le checkpoint local approuvé, la source, les SHA, l'absence de sortie candidate existante et l'intégrité du build E3 ; ne pas remplacer un dossier existant.
2. Dans un environnement privé lié au Dev, activer uniquement les capacités autorisées. Les nouveaux flags `CONTRATPRO_RENTAL_INSPECTIONS_VERIFIED`, `CONTRATPRO_RENTAL_COMMANDS_VERIFIED` et `CONTRATPRO_RENTAL_WORKFLOW_VERIFIED` doivent correspondre à 0034/35/36 réellement vérifiées ; Locations/A1/Documents/A2/signatures gardent leurs propres prérequis. Ne pas activer Delivery/Sheets/workers pour satisfaire E4.
3. Compiler le candidat une seule fois sur sortie séparée ; vérifier BUILD_ID local/standalone, routes FR/AR locations/new/détail et rental/document/operations-action, présence des codes/refus/guards et absence de secrets dans les bundles navigateur. Vérifier toutes les références de manifestes et ressources JS/CSS/polices.
4. Copier public/static dans le standalone candidat, refuser liens/répertoires inattendus, comparer les nombres ET chaque SHA-256 et les chemins encodés. Aucun simple compte de fichiers ne suffit.
5. Bascule autorisée : identifier les seuls processus SmartRentSign/ports 3000, 3001, 3010 et le parent relais attendu. Arrêt manuel du seul serveur reconnu à l'invite ; tunnel conservé ; aucun arrêt de processus inconnu. Démarrer le candidat lié à son BUILD_ID.
6. Vérifier HTTPS contre les octets du candidat : FR/AR, routes protégées et redirections Access, pages invitées sign/contract publiques, ressources statiques et chemins encodés. Les nombres E3 historiques 123/18/4 ne sont pas des constantes imposées au candidat E4 : calculer la couverture attendue depuis ses manifestes et routes, conserver au moins les contrôles initiaux.
7. Avec sessions normales autorisées, vérifier origine/cookies/JWT réel, agence canonique, droits et RLS en lecture avant tout scénario métier. Un PASS d'assets HTTPS ne prouve pas l'autorisation RPC. Les tests métier/fixtures E4.6 attendent leur enveloppe spécifique.

En cas d'échec : pas de nouveau build automatique ; conserver les logs assainis, suspendre les écritures. Un retour à E3 doit avoir un mode explicitement lié à l'artefact préservé et qualifié face à la nouvelle base ; ne pas réutiliser le rollback E3 historique vers le build listes. Le présent lot prépare ce protocole mais n'annonce pas de commandes d'activation E4 exécutables tant que les modes dédiés ne sont pas qualifiés.

## 9. E4.6 — fixtures proposées et acceptation bornée, non autorisée

Ne pas réutiliser A04/A01 ou les conducteurs E3 pour les mutations E4. Lire leur état et les préserver. Une référence existante n'est jamais une autorisation de la modifier. Les ressources E4 nouvelles ont des références synthétiques distinctes réservées après précheck tous états.

| Enveloppe proposée | Besoin et plafond |
| --- | --- |
| 4 conducteurs agence A | Deux valides, un expiré, un incomplet ; aucune identité réelle. Dates relatives au créneau réel et fuseau de l'agence ; ne pas recopier des dates de test périmées |
| 2 véhicules dédiés A | Un cycle de location, un témoin opérationnel/calendrier ; autoriser précisément les changements disponible/maintenance et relevés synthétiques |
| Jusqu'à 6 locations A | Cycle positif ; négatifs d'éligibilité ; calendrier adjacent/chevauchant ; mode sans modèle ; concurrence. Réutiliser les brouillons refusés quand l'opération est explicitement prévue, sans multiplier les créations |
| Jusqu'à 1 location B | Uniquement si nécessaire à l'isolation E4 et après vérification que B possède conducteur/véhicule synthétiques admissibles et entitlement. Sinon ressources supplémentaires B à désigner et autoriser, pas création implicite |
| Documents et signatures | Au moins un modèle actif autorisé avec version/clauses/champs/zones et ressources FR/AR ; aucun modèle privé/objet existant modifié. Budget d'aperçus/émissions/signatures à chiffrer après arbitrage E5/E6, distinct des six locations |

L'enveloppe globale historique proposée (12 clients, 8 véhicules, 20 locations, 4 modèles, 24 sessions) n'est pas un droit nouveau ni la preuve des quotas disponibles. Lire les consommations actuelles, quotas et dates de la période. L'essai E2 historique expire le 19 décembre 2026 UTC ; vérifier sa validité à la date réelle. Prévoir au minimum +4 clients/+2 véhicules/+6 locations A et, si retenu, +1 location B ; documents/Storage/versions peuvent consommer leurs propres quotas. Si une ressource B, un quota ou un modèle manque, arrêt et désignation/autorisation séparée.

| Ordre opérateur proposé | Résultat attendu / preuve indépendante |
| --- | --- |
| 0. Entrée réelle | Projet/build/flags/37 versions, sessions A/B, permissions et ressources, quotas ; snapshot E3/resources privé et références E4 libres tous états |
| 1. Créations dédiées une fois, UI normale | Corps/clé préservés selon stratégie approuvée, unicité postcheck SQL, pas de rejeu après doute |
| 2. Brouillons | Conducteurs expiré/incomplet admis au brouillon. Deux valides distincts pour le positif ; dates/lieux/36 h et prix contrôlés, principal/secondaire et véhicule de l'agence |
| 3. Refus d'éligibilité/opérationnels | Confirmation expiré/incomplet, véhicule maintenance/archivé et chevauchement refusés ; pas de numéro/reçu/snapshot partiel. Adjacent admis ; véhicule loué sur créneau futur possible, départ physique incompatible refusé |
| 4. Documents | Modèle actif, aperçu consultable ; modification pertinente invalide ; archive avant confirmation refusée puis modèle actif/nouvel aperçu. Une confirmation sans modèle reste positive et distincte d'un PDF/signature |
| 5. Confirmation et départ | Une numérotation, version attendue ; inspection complète obligatoire, versions véhicule/location et plancher kilométrique ; historique et occupation SQL. Signature/départ selon contrat existant, pas d'obligation nouvelle implicite |
| 6. Prolongation/finance | Couverture permis sur toute nouvelle période, recalcul journées commencées, refus chevauchement ; acompte/paiement/caution séparés et bornés ; contre-écriture motivée unique, refus double/clé altérée. Tous effets en enveloppe autorisée |
| 7. Retour | Inspection complète, odomètre non régressif, un historique retour ; clôture opérationnelle avec impayé/dépôt encore détenu, registre inchangé par le retour |
| 8. Idempotence/concurrence/incertitude | Clé/charge strictes, une seule mutation par commande prévue, conflits de version explicites FR/AR ; reprise par reçu et postcheck privé. Fermeture complète uniquement après stratégie durable qualifiée |
| 9. Isolation/droits | Contrôle positif propre agence, lecture étrangère refusée, tentative mutante unique spécifiquement autorisée, relecture propriétaire intégrité/version/champs ; ne pas rejouer les sondes E3 |
| 10. Sortie | Postchecks SQL indépendants de transition/inspection/finance/workflow et snapshot E3 inchangé ; documents historiques/empreintes/signatures préservés ; FR/AR/RTL/messages et interfaces rafraîchies cohérents |

Réutiliser les modèles SQL publics `stage-e-e4-driver-transition`, `stage-e-e4-inspection-postcheck`, `stage-e-e4-financial-postcheck`, `stage-e-e4-workflow-postcheck` : lier les cibles/attendus **en privé par fichier**, vérifier les SHA et ne retourner que résultats/compteurs/empreintes. Aucun de ces modèles n'est exécuté automatiquement ni transformé en PASS réel. Les checks d'installation ne remplacent pas les postchecks métier.

## 10. Checkpoint Git préparé

[Manifeste d'inclusion proposé](stage-e-e4-git-inclusion-manifest.json), chemins explicites + SHA-256, base E3 ; zéro `git add .`/`-A`. Il couvre les changements E4 depuis E3, pas seulement les ajouts E4.5. Le manifeste lui-même rejoint le commit documentaire sans hash récursif. Répartition proposée : application et tests Web ; migrations et tests PostgreSQL ; outils et SQL publics ; documentation/preuves. Les nombres finaux sont consignés après stabilisation documentaire.

Exclusions : secrets/environnements privés, captures/JSON/SQL privés, temporaires, clusters/logs/rapports machine/captures synthétiques `.tmp`, builds et deux pointeurs Next. Un manifeste public de revue est une source intentionnelle, pas un build généré à embarquer. Scan des chemins et motifs de credentials effectué sans imprimer de donnée ; revue humaine finale de chaque diff stagé toujours requise lors de l'autorisation Git.

Moment recommandé : **checkpoint local qualifié avant activation Dev et avant fixtures E4.6**, après acceptation du rapport, en conservant explicitement les prérequis de bascule encore ouverts. Ce checkpoint de sources locales qualifiées peut précéder la préparation des modes E4 manquants ; il ne vaut pas autorisation de les activer. Il n'est pas nécessaire d'attendre la fin de tous les tests distants pour préserver le travail local. L'autorisation de commit/push est distincte de celle des migrations/builds/fixtures ; rien n'est stagé, committé ou poussé ici.

## 11. Verdict, décisions et première action

La composition locale et les régressions sont PASS dans leur périmètre synthétique déclaré. Le build Dev actif et le tunnel sont inchangés. Les migrations 0033–0036 restent non appliquées à Dev ; aucun effet distant, permission métier, fournisseur, worker, VPS, commit/push ou E4.6.

**L'activation Dev n'est pas encore déclarée prête de bout en bout.** Pré-requis restants : préparer/qualifier les modes E4 dédiés de build/bascule/HTTPS (les scripts actuels sont E3), établir la sauvegarde/récupération et la pointe managée au futur précheck autorisé. Avant les scénarios réels concernés, choisir et qualifier la récupération durable ; arbitrer avenants/nouvelle signature et désigner les ressources E5/E6. Les preuves locales ne permettent pas de marquer ces points PASS.

Première action opérateur nécessaire : **arbitrer la stratégie de récupération durable** proposée en section 5 (fichier privé préalable, journal serveur ou rapprochement indépendant sans rejeu après perte) avant sa nouvelle implémentation. La préparation des modes E4 dédiés reste une tâche locale identifiée à réaliser avant toute autorisation de compilation/bascule ; ne pas lancer un ancien mode E3 en attendant. Un checkpoint Git des sources qualifiées actuelles est recommandé dès acceptation du bilan, sous autorisation Git spécifique, sans attendre toute l'acceptation distante.

**E4.5 — LOCAL INTEGRATION PASS ; DEV ACTIVATION PREPARATION BLOCKED ON EXPLICIT E4 TOOLING AND MANAGED PREREQUISITES.**

Le MVP complet et les 14 groupes E0–E11 restent requis ; aucun E5/E6/E7/E8/E9/E10/E11 clos par anticipation. Les phases d'authentification et d'onboarding restantes, fournisseurs, quotas, sauvegarde et opérations conservent leurs critères d'acceptation et autorisations.

## Vérification finale

- Nouveau test SQL de préservation : **1/1 PASS**, fichier distinct, PostgreSQL embarqué sur tables minimales synthétiques (pas une copie Dev). Il vérifie répétabilité sans mutation, inclusion des archivés, changement d'empreinte, état A04 et agence homonyme.
- Après cet ajout : TypeScript base et ESLint ciblé PASS ; TypeScript/lint complets Web/base déjà PASS sur le reste inchangé. Syntaxe du nouveau runner MJS PASS.
- Revue d'intégrité finale : seuls les quatre documents MVP d'entrée sont modifiés ; ajouts E4.5 = ce rapport, manifeste Git public, runner natif intégré, deux SQL publics et un test SQL. Application, anciennes migrations/fixtures/tests et harnais navigateur inchangés.
- Les 875 entrées du manifeste navigateur restent exactes, les deux pointeurs Next restent identiques à l'entrée. Index vide, HEAD E3 inchangé. Aucun nouveau secret/liaison privée dans le manifeste public ; .tmp et artefacts exclus.
- SHA-256 du runner intégré : `EFFA6902AFFF20647764BFBFEF3344A4224B5DECF639B708E3DEDF3A7A9C7D85`.
- SHA-256 du SQL de préservation A/B : `ABDCEC51A515C10EBA11A461962D8412A3826146BEE147E609062AF4042C44A6`.
- Qualification globale nouvelle : Web environ 427 s, base environ 368 s ; ces durées de sélection ne sont pas des benchmarks. Aucun échec applicatif préexistant/nouveau ni non-reproductible observé dans les sélections exécutées. Échec d'environnement natif initial déclaré en section 2.
- Manifeste proposé : **84 fichiers** dont le manifeste lui-même, quatre groupes : 39 application/tests Web, 14 PostgreSQL/migrations/tests, 21 outils/SQL publics, 10 documentation/manifeste. Deux pointeurs Next hors inclusion. Les hashes du manifeste doivent être revérifiés avant tout futur staging ; aucune autorisation de commit/push n'est donnée par ce fichier.
- `git diff --check` final PASS ; les suites historiques et nouvelles restent séparées.
