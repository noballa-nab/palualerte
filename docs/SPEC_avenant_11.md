# Avenant n° 11 : solidité des résultats, analyses complémentaires, normes de rédaction et intégrité (version 5.0)

À lire avec les avenants 1 à 10. Toutes les règles du projet restent valables : chaque calcul vérifié contre R, un commit par lot avec l'accord de l'auteur, références vérifiées sur une source primaire, rien n'est envoyé à un serveur, rien n'est modifié sans l'accord de l'auteur.

Cet avenant rassemble ce qui manquait encore après les dix précédents. Les lots 1, 5 et 8 sont peu coûteux et très visibles pour un jury : ils peuvent être avancés dès la version 4.5 si l'auteur le demande.

## 1. Lot 1 : affirmation « PaluAlerte ne contient aucune intelligence artificielle »

PaluAlerte est un logiciel **déterministe** : les mêmes données produisent toujours exactement le même résultat. Cette propriété est une garantie scientifique, et elle doit être affirmée explicitement.

- Page « À propos » et page « Méthodes », en français et en anglais : « PaluAlerte ne contient aucun modèle d'intelligence artificielle. Tous les calculs sont déterministes et vérifiés contre le logiciel R. Le moteur d'analyse guidée repose sur un lexique de mots-clés et des règles explicites, dont le résultat est affiché et modifiable par l'auteur. »
- La même phrase, en une ligne, dans la section Méthodes de chaque rapport académique.
- **Modèle de déclaration d'usage de l'IA**, à compléter par l'auteur et destiné à son mémoire, à sa thèse ou à son article : usage éventuel d'une IA pour le développement du logiciel, pour la rédaction ou pour la traduction, en précisant que l'analyse des données n'en a fait aucun usage et que l'auteur a vérifié l'ensemble. Rien n'est prérempli à la place de l'auteur, hormis la phrase sur l'absence d'IA dans les calculs, qui est un fait vérifiable.

## 2. Lot 2 : solidité des résultats

- **Valeur E (E-value)** pour les associations observationnelles : force minimale qu'aurait dû avoir un facteur de confusion non mesuré pour annuler l'association, calculée pour l'estimation et pour la borne de l'intervalle de confiance la plus proche de 1 ; phrase d'interprétation et mise en garde. Contrôle R : `EValue::evalues.RR`, `evalues.OR`.
- **Indice de fragilité** pour un essai ou une comparaison de deux proportions : nombre d'événements à déplacer pour perdre la significativité, et quotient de fragilité rapporté à la taille des groupes.
- **Analyses de sensibilité**, confirmées ici comme section à part entière en format thèse : cas complets comparés à l'imputation multiple, modèle logistique comparé au modèle de Poisson à variance robuste, résultat sans les valeurs extrêmes signalées par l'audit, autre définition d'une variable clé. Une phrase conclut si le résultat principal tient.
- **Script R unique** reproduisant l'ensemble du rapport, avec la liste des paquets et de leurs versions, la graine aléatoire, et l'appel de `sessionInfo()` ; en complément des sorties R déjà produites par analyse.
- **Analyse de puissance par simulation**, pour les plans que les formules ne couvrent pas (grappes, mesures répétées, plans croisés) : nombre de répétitions déclaré, graine enregistrée.

## 3. Lot 3 : analyses complémentaires

- **Analyse de médiation** : effet total, effet direct, **effet indirect** par la méthode du produit des coefficients, intervalle de confiance par bootstrap percentile et corrigé du biais, part de l'effet médiée ; schéma du modèle ; mise en garde sur les conditions d'interprétation causale (pas de confusion non mesurée entre médiateur et résultat). Contrôle R : `mediation`, `lavaan`.
- **Modération et pentes simples** : terme d'interaction, effets marginaux à plusieurs valeurs du modérateur, graphique des pentes simples, région de significativité. Contrôle R : `emmeans`, `interactions`.
- **Analyses de sous-groupes** présentées avec le **test d'interaction**, jamais comme une série de tests séparés ; mise en garde sur la multiplicité.
- **Analyse factorielle des correspondances (AFC)** : tableau croisé, valeurs propres, contributions, cosinus carrés, plan factoriel. Contrôle R : `FactoMineR::CA`.
- **Analyse factorielle discriminante** : fonctions discriminantes, taux de bon classement, validation croisée. Contrôle R : `MASS::lda`.
- **Risques compétitifs** : incidence cumulée par la méthode d'Aalen-Johansen, test de Gray, modèle de Fine et Gray. Contrôle R : `cmprsk`, `survival`.
- **Comparaison de deux courbes ROC appariées** : test de DeLong, différence d'aires avec intervalle. Contrôle R : `pROC::roc.test`.
- **Modèles log-linéaires** pour les tableaux croisés à trois dimensions ou plus : effets principaux, interactions, ajustement. Contrôle R : `MASS::loglm`.
- **Capture-recapture** à deux ou trois sources : estimation d'une population incomplètement recensée (cas non déclarés, populations mobiles), estimateur de Chapman et modèles log-linéaires, avec les hypothèses rappelées.
- **Interpolation spatiale** : inverse des distances et **krigeage ordinaire** avec variogramme expérimental et modèle ajusté, validation croisée, carte continue et carte de l'écart type de prédiction ; très utile pour l'air, l'eau et les sols. Contrôle R : `gstat`.
- **Double saisie et contrôle de concordance** : comparaison de deux fichiers saisis indépendamment, liste des divergences par variable et par enregistrement, taux d'erreur de saisie ; pratique courante et vérifiable des mémoires sur questionnaires papier.
- **Analyse d'impact budgétaire**, en complément du ratio coût-efficacité : coût total sur plusieurs années pour une population donnée, avec analyse de sensibilité.

## 4. Lot 4 : styles bibliographiques

Aujourd'hui, la liste des références suit un seul style. L'auteur pourra choisir :

- **Vancouver** (santé, par défaut) ;
- **APA 7** ;
- **Harvard** ;
- **ISO 690**, courant dans les universités francophones.

Le style choisi s'applique aux appels dans le texte (numéro entre crochets, ou auteur-date) et à la liste finale, dans le rapport affiché comme dans l'export Word. L'export vers Zotero et Mendeley (`.ris`, `.bib`) reste disponible pour un style non prévu. Chaque style est vérifié sur son manuel officiel, et les exemples produits sont contrôlés dans les tests.

## 5. Lot 5 : pages liminaires et page de garde

Formulaire simple, dont le contenu nourrit le rapport et l'export Word :

- **Page de garde** : logo de l'établissement déposé par l'auteur, nom de l'université, de la faculté et du département, intitulé exact du diplôme, titre du travail, nom de l'auteur, nom et qualité du directeur et du codirecteur, composition du jury, lieu et année académique ;
- **pages liminaires** : dédicace, remerciements, résumé et abstract avec mots-clés, sommaire, listes des tableaux, des figures et des sigles, glossaire ;
- **modèles par type de document** : mémoire, thèse, article, livre, rapport ; les mises en page d'établissement peuvent être enregistrées et réutilisées.

Rien n'est inventé : un champ non renseigné reste marqué « à compléter par l'auteur ».

## 6. Lot 6 : mots-clés et enregistrement de l'étude

- **Mots-clés proposés** à partir du vocabulaire médical normalisé, en français et en anglais, d'après les termes réellement présents dans le rapport ; l'auteur choisit et complète. La liste de termes embarquée est limitée aux descripteurs libres de droits.
- **Numéro d'enregistrement de l'étude** : champ pour un registre d'essais (registre panafricain ou international), affiché dans les Méthodes et dans la grille CONSORT ; rappel que l'enregistrement doit précéder le recrutement.
- **Déclaration des contributions des auteurs** selon une taxonomie reconnue, sous forme de tableau.
- **Financement et conflits d'intérêts** : champs déclaratifs repris dans le rapport.

## 7. Lot 7 : éthique et gestion des données

- **Contrôle d'anonymat avant partage** : repérage des combinaisons de variables rendant une personne identifiable (contrôle de type k-anonymat), avec la liste des variables en cause et des suggestions de regroupement ; aucun identifiant n'est affiché.
- **Plan de gestion des données** : trame à compléter (nature des données, volume, stockage, sauvegarde, durée de conservation, responsable, accès, dépôt éventuel), exportable en Word.
- **Dépôt des données selon les principes FAIR** : aide à préparer un jeu de données anonymisé et son dictionnaire, prêt pour un dépôt institutionnel ; PaluAlerte ne dépose rien lui-même.
- **Section éthique du rapport** complétée : autorisation, numéro d'avis du comité, consentement éclairé, anonymisation, conservation.

## 8. Lot 8 : mode avancé à étudier (ne pas commencer)

Exécution de R directement dans le navigateur, par une version de R compilée pour le web, afin de vérifier les calculs en direct devant l'utilisateur. Avantage : vérification visible. Inconvénient : plusieurs dizaines de méga-octets à télécharger, contraire au choix d'un outil léger et utilisable hors ligne en zone de faible connexion. À envisager seulement comme **module séparé et facultatif**, jamais comme condition de fonctionnement.

## 9. Exclusions (complétées)

Restent hors du champ : la **détection de plagiat ou de similarité**, qui exigerait un corpus sous licence et l'envoi du texte de l'auteur à un service en ligne ; les **trajectoires par classes latentes** et la **régression PLS**, qui relèvent de l'apprentissage automatique ; la **méta-analyse en réseau** et les **modèles d'équations structurelles complets**, reportés à une étude ultérieure ; toutes les exclusions déjà fixées par les avenants précédents.

## 10. Tests et compte rendu

Chaque calcul est vérifié contre R sur un jeu fictif dédié. Chaque style bibliographique est contrôlé sur des références d'exemple. Chaque nouvelle référence de méthode (VanderWeele et Ding pour la valeur E, Walsh et collaborateurs pour l'indice de fragilité, Baron et Kenny puis Preacher et Hayes pour la médiation, Fine et Gray, DeLong, Chapman, Matheron ou Krige pour le krigeage) est vérifiée sur une source primaire avant d'entrer dans la liste. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
