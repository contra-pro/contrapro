# E3 — clôture fonctionnelle Dev

## Verdict au 8 décembre 2026 UTC

**E3 CLOSED**, sur les scénarios Clients/Conducteurs/Véhicules de la campagne et les preuves réelles rapportées par le propriétaire. La concurrence A04 FR/AR est officiellement close. Le build HTTPS accepté reste `6vNajJ4W7ezYwAwrbY99V`. Aucun scénario n'est à rejouer pour cette clôture.

La confirmation finale de l'opérateur établit que la sauvegarde gagnante vise le même identifiant A04, que les deux propositions obsolètes FR/AR ont été refusées, que le message AR était en arabe et que les boutons « Actualiser la fiche » et « إعادة تحميل البطاقة » étaient présents et fonctionnels. Après leurs actions, les deux interfaces affichaient 31010 km. Les réponses HTTP attendues du protocole sont 200/v2 pour le gagnant et 409/stale-version pour les propositions v1 ; la confirmation finale porte sur les observations opérateur, sans publication ni reconstruction de payloads privés ou de journaux réseau.

Le postcheck indépendant réel `E3_VEHICLE_A04_CONCURRENCY_POSTCHECK_PASSED` retourne `passed=true`, **11/11 contrôles vrais**, variante `captured_lowercase_make_model`, version attendue/observée 2, kilométrage attendu/observé 31010, une fiche tous états et active, zéro archivée. Les huit autres champs, les métadonnées de création, l'agence unique, la visibilité SQL et les contraintes d'unicité concordent. La preuve SQL établit l'état final ; les messages et actions sont établis séparément par l'opérateur.

## Revue des critères E3

| Critère | Preuve retenue et limite |
| --- | --- |
| Clients : création, mise à jour, Unicode/FR/AR | Client 01 créé, ville modifiée et relue en AR/RTL ; téléphone invalide refusé ; permis du conducteur 02 persisté. |
| Archivage Clients et intégrité | Archive 03 archivée v2, trio indépendant 9/9, fiches actives conservées ; exclusion des archives de la liste active et des choix acceptée dans la campagne. |
| Confirmation et retour Clients/Conducteurs | Création D04 et retour à la liste AR confirmés, fiche unique, permis relu en FR. |
| Idempotence Clients | Rejeu unique D04 HTTP 200, même ID/v1, une fiche et un reçu ; diagnostic `E3_D04_PERSISTED_ORIGINAL_VERIFIED`. L'ancien résultat 7/9 reste historique. |
| Véhicules : création, attributs, lecture, archivage | Retours aux listes acceptés, A01/A03 conservés ; A02 archivée v2 avec variante `clio` documentée ; postcheck groupé 12/12. |
| Sélections et témoins | Actifs proposés et archives exclues sans enregistrer de location ; six témoins positifs et sélecteurs d'agence confirmés. |
| Idempotence Véhicules | A04 création et rejeu HTTP 200, même ID/v1 ; SQL indépendant 11/11, une fiche et une clé. Variante exacte `renault`/`clio`, aucun rejeu à refaire. |
| Isolation en lecture | Listes, recherches, détails directs et choix de location négatifs dans les deux sens, avec témoins positifs. |
| Mutations interagences bornées | Un update A → B sur client synthétique et un update B → A sur A04 refusés HTTP 404 ; relectures propriétaire avec identité/version/champs inchangés. Aucun autre rôle, module, RPC direct ou Storage n'est couvert par extrapolation. |
| Concurrence Véhicules FR/AR | Trois formulaires v1 préparés ; sauvegarde gagnante 31010, deux refus obsolètes, messages/rafraîchissements FR/AR confirmés ; SQL final unique v2/31010, huit autres champs conformes. |

## Historique et obligations conservés

Les incidents A01 (confirmation ambiguë et incréments initiaux non attribués), A02 (postcheck d'origine 9/10, casse `clio`), D04 (postcheck d'origine 7/9, ville `rabat`, permis expiré) et A04 V1/V2 (capture, casse, presse-papiers puis transfert privé par fichier) restent documentés, sans réécrire leurs verdicts initiaux. Les preuves ultérieures qualifient les scénarios bornés ; elles ne donnent pas une cause historique non observée.

Le permis expiré de D04 demeure une donnée E3 acceptée pour suivi, **pas une éligibilité à confirmer/démarrer une location**. Le défaut d'éligibilité E4 déjà identifié reste à qualifier avant confirmation/départ ; aucune implémentation E4 n'est effectuée ici. Les obligations E1/E2, E4–E11, sécurité/RLS/Storage étendue, fournisseurs, workers, UX et production restent dans leurs groupes respectifs. Les **14 groupes** du profil d'activation et le MVP intégral sont conservés sans suppression ni report implicite.

Toutes les fixtures et marqueurs privés restent préservés. Aucun SQL distant, nouvelle création, rejeu, sonde, changement de permissions ou déploiement n'a été exécuté par l'agent pour clôturer E3.

## Suite

Le [checkpoint complet depuis `4482af9`](stage-e-e3-git-checkpoint.md) est préparé et examiné : secrets, captures/liaisons et SQL privés, fichiers temporaires et builds exclus. **GIT CHECKPOINT READY**, sans commit ni push exécuté ; obtenir l'autorisation explicite avant ces actions. Le checkpoint commit + push vers `origin/main` doit être terminé avant E4. Voir le bilan lié pour la liste explicite des fichiers, les validations et le plan en trois commits.
