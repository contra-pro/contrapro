# Qualification DOCX conteneurisée

**Qualification synthétique locale clôturée.** Le propriétaire a approuvé le moteur Linux qualifié sur Docker Desktop 29.8.2 avec cgroup v2 pour l'activation de développement. Le [profil groupé](stage-e-resource-activation-profile.json) lie l'image exacte. L'activation du serveur et l'acceptation métier restent à effectuer. Les investigations Windows LPAC sont closes et leurs preuves conservées.

Le convertisseur Linux utilise l'interface `DocxConverter` déjà appelée par la génération et par les workers. Il reçoit le DOCX rempli sur stdin et renvoie le PDF sur stdout. Les documents restent dans le conteneur. L'application valide le PDF avant publication. L'admission Windows, ses fichiers et ses preuves restent conservés.

## Environnement et limites

Docker Desktop local utilise le contexte `desktop-linux` et le pipe nommé du PC. Le démarrage a dépassé le délai du client, puis la version serveur 29.8.2 et les capacités cgroup v2 ont répondu. Mesures avant le démarrage ou la construction selon le relevé : i3-6006U, 2 cœurs/4 threads, 7,88 Gio visibles, 1,53 Gio disponibles au premier relevé et 23,97 Gio libres sur C:. Le moteur Linux expose 4 CPU et 4 041 789 440 octets de RAM. La RAM libre côté Windows est descendue à environ 0,85 Gio pendant le build. Une qualification séquentielle est préférable à faire cohabiter deux conversions et le build.

L'image est construite localement sur `linux/amd64` depuis `docker.io/library/debian@sha256:ab3b3c8c5159eebfca4376430132d53c4d425f869c765ecbe47177a030da575d`, avec le paquet Writer sans interface et le fichier Noto Sans Arabic/OFL existant. Le contexte de build est borné par `deploy/docx.Dockerfile.dockerignore`. Aucun fichier d'environnement, DOCX ou secret n'est inclus. Le build consulte les sources publiques de l'image et des paquets. Les conversions utilisent seulement l'ID SHA-256 local et `--pull=never`.

| Ressource | Borne |
| --- | --- |
| Réseau | `none`, vérifié par inspection Docker et interface interne `lo` seule avant lecture du document. Aucun port publié. |
| Permissions | UID/GID 65534, toutes capacités retirées, `no-new-privileges`, racine en lecture seule, aucun montage hôte ni socket. |
| Calcul | 1 CPU, 512 Mio sans swap pour le Job, 64 PID, cgroup v2 vérifié dans le conteneur. |
| Écriture | Profil et entrée sur `/tmp` de 128 Mio, sortie sur `/out` de 12 Mio et 32 inodes. Aucun log Docker persistant. Entrée et export PDF plafonnés à 10 Mio. |
| Durée | 26 s dans le conteneur avec grâce de 2 s, 30 s sur l'attachement du client. La création, l'inspection et le nettoyage ont leurs délais propres. |
| Nettoyage | ID créé par le moteur, contrôle de l'état de sortie et recherche de l'ID exact après suppression. En cas de création ambiguë ou de disparition non confirmée, le verrou et l'intention locale bloquent le Job suivant. |

Pour une coupure du démon, conserver `intent.json` dans `contratpro-docx-lock-*` sous le répertoire temporaire du compte opérateur. Sur le même moteur local, rechercher le Job par son nom exact et le label `org.contratpro.docx.job`. Vérifier digest, identité et état avant de supprimer uniquement son ID complet. Confirmer son absence et l'absence de processus client encore actif avant de retirer le verrou privé. Les fichiers de preuve de qualification n'utilisent pas ce répertoire.

Un environnement Linux de développement séparé reste possible en cas de manque de mémoire sur le PC. Cible de départ : 2 vCPU, 4 Gio et au moins 20 Gio sur x86-64, Docker rootless sous le compte de conversion, cgroups v2 avec les contrôleurs nécessaires, une conversion à la fois. Une instance Hetzner CX23 de 2 vCPU/4 Go/40 Go est affichée à 5,49 €/mois hors TVA et IPv4 par la grille, sous réserve de disponibilité. Lancer la qualification par SSH avec les fixtures synthétiques uniquement. L'image exportée et réimportée doit conserver l'ID vérifié. Le VPS Hostinger/Coolify existant est exclu. [Caractéristiques CX23](https://www.hetzner.com/cloud/cost-optimized/) · [Tarifs Hetzner](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/) · [Cgroups rootless](https://docs.docker.com/engine/security/rootless/tips/#limiting-resources).

## Admission et intégrations

Le manifeste local de l'image LibreOffice 26.8.3.1 est `contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749`, taille rapportée 655 058 576 octets. La première inspection a mis en évidence des listes Docker nulles pour les montages absents. Le contrôle lit désormais leur présence sans appliquer `len` à une valeur nulle. Les deux essais suivants sont passés avec la même image.

| Fixture | Durée mesurée jusqu'au PDF | Pic cgroup | Temps CPU | PDF de LibreOffice |
| --- | ---: | ---: | ---: | ---: |
| FR | 5 300 ms | 74 567 680 o | 2 420 981 µs | 13 119 o |
| AR | 8 187 ms | 75 059 200 o | 4 680 888 µs | 16 973 o |

Les deux PDF finaux sont liés aux reçus sous `.verification/docx-container-Vhatj8` et `.verification/docx-container-fFZQNh`. Noto Sans Arabic est embarquée et les fichiers ont passé le validateur applicatif. La qualification réelle du confinement confirme loopback interne seul, racine en lecture seule, UID, absence du socket Docker, capacités nulles, `no-new-privileges` et limites cgroup. L'écriture d'un treizième Mio a échoué à 12 Mio occupés. Après arrêt du client attaché et après expiration interne constatée par le code 124, les conteneurs exacts ont été supprimés et leur absence confirmée. Les 33,2 s observées pour l'essai d'expiration incluent le démarrage et les inspections Docker. Le temps interne est borné séparément.

La revue visuelle a utilisé Poppler dans une image de contrôle séparée, `contratpro-docx-review@sha256:4ade220ae7e6cc84a4d43bb4533e120ff76d201500d6cf55b94ba98e6838e057`. Les pages FR et AR sont lisibles et les champs ne débordent pas. Le français conserve les accents et « Référence spéciale 7318 ». L'arabe conserve la liaison des lettres, l'alignement RTL et « مرجع خاص ٧٣١٨ ». Les reçus générés avant revue ont été conservés. Les images inspectées sont `docx-container-Vhatj8/contract-fr.png` (SHA-256 `4c364d358b77527b8d30694c54946e614b2ff4a0be1d1ed62018c65bb129ca74`) et `docx-container-fFZQNh/contract-ar.png` (SHA-256 `eb72a4e1109cc3bb10e91bf1e7b124deabc75ab96a08f83dcfc7d4fe0a98e83d`). Cette revue couvre les fixtures synthétiques examinées. Les modèles et contrats réels restent dans la campagne fonctionnelle.

Le test ciblé `container-office-acceptance.test.ts` est opt-in via `CONTRATPRO_DOCX_QUALIFICATION_IMAGE` injectée seulement dans son processus. Il utilise les deux fixtures existantes et leur manifeste, vérifie un champ personnalisé distinct pour chaque langue, appelle le pipeline applicatif, contrôle la police Noto embarquée et écrit des PDF synthétiques et des mesures séparées dans `.verification/docx-container-*`. Les images issues de ces PDF sont soumises à la revue visuelle. Le test ne démarre aucun serveur.

Après admission et décision de bascule, lier le digest dans `CONTRATPRO_DOCX_IMAGE` uniquement dans le runtime de conversion autorisé. Garder un moteur local dédié. Une future application empaquetée séparément ne doit pas recevoir le socket du démon. Une séparation de service sur le futur VPS devra préserver le contrat existant de transport de bytes et être validée dans le profil de production.

Valeur proposée pour la bascule de développement : `CONTRATPRO_DOCX_IMAGE=contratpro-docx@sha256:2a3ff6bb915abdb293fd0a00328bb3e57982fbeb036159411fdddd07a8645749`. L'adaptateur courant refuse une configuration native simultanée. Le moteur local est utilisable pour la qualification et un essai séquentiel. Pour un usage continu avec l'IDE et les serveurs actifs, la marge mémoire observée de 648 528 Kio justifie l'option de développement Linux séparée si le poste sature.

Contrôles de cette intervention : 65 tests applicatifs ciblés PASS sur sept fichiers ainsi que deux conversions réelles PASS sur un huitième fichier. TypeScript sans émission et ESLint ciblé PASS. Les trois scénarios Docker réels ont vérifié la disparition de leur conteneur. Le serveur ContratPro sur le port 3002 et ses artefacts sont conservés.

HTTPS, Storage, Resend et Google Sheets restent indépendants du choix du moteur. Ordre de préparation : choisir l'origine HTTPS contrôlée, enregistrer les deux callbacks Sheets `/fr/app/sheets/callback` et `/ar/app/sheets/callback` et le webhook `/api/delivery/resend`, préparer l'expéditeur métier et les clés existantes, puis valider l'autorité Storage serveur sur le bucket privé `contract-documents`. Les tests utilisent des transports simulés. Les effets externes réels et la bascule groupée restent soumis aux autorisations et prérequis existants.
