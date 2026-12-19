# Matrice de passage des conseils de classe

Outil hors ligne (un seul fichier HTML) pour organiser un **conseil de classe autrement** : des entretiens de 6 minutes entre chaque élève, sa famille et l'équipe pédagogique, précédés d'un mini conseil de classe. Il part d'un fichier Excel de disponibilités des familles et produit les ordres de passage, les convocations et un classeur d'analyse.

## Le conseil de classe autrement

L'idée : remplacer le conseil de classe classique par un temps de rencontre où l'élève est acteur. Chaque élève prépare un livret (bilan du semestre, points forts, difficultés, engagements) et présente ses réponses à l'équipe pédagogique, en présence de sa famille, en 5 à 6 minutes.

Déroulé d'une soirée (modulable dans l'outil) :

| Horaire | Temps |
|---|---|
| 15h00 - 15h30 | **Mini conseil de classe** : équipe pédagogique et parents délégués, bilan général de la classe |
| 15h30 - 16h30 | **Début de soirée** : le parent délégué et son enfant passent en premier, s'ils le souhaitent, puis les entretiens des élèves dont la famille ne souhaite pas de rendez-vous (l'élève vient seul) |
| dès 16h30 | **Entretiens avec les familles**, par créneaux de 6 minutes, selon les plages choisies par chaque famille |

Un entretien de 6 minutes suit la trame : 1 min de bilan par l'élève, 2 min de réponse de l'équipe pédagogique, 2 min d'engagements réciproques, 1 min de signature. Plusieurs divisions peuvent siéger en parallèle le même soir, chacune devant sa propre équipe.

## Utilisation

1. Ouvrir `index.html` dans Chrome ou Firefox.
2. Glisser le fichier Excel (colonnes : Division, Nom de famille, Pas de rendez-vous, plages horaires du type « 16h30 - 17h00 », Numéro de téléphone, Observation).
3. Indiquer la date de chaque division (les divisions de même date passent en parallèle), les horaires du mini conseil et du début de soirée, et les **noms des parents délégués** : l'outil coche l'enfant correspondant (tolérance sur l'orthographe), à vérifier dans la liste.
4. Calculer, ajuster par clic (échange de deux cases), puis télécharger le classeur Excel ou les convocations en CSV.

Un modèle de fichier et un exemple fictif sont proposés dans l'outil.

## Ce que fait l'outil

- Mini conseil de classe, puis parents délégués et leur enfant en premier (ou sur le 1er créneau des familles, au choix).
- Entretiens des élèves seuls pour les familles sans rendez-vous.
- Fratries d'une même division en créneaux consécutifs ; fratries sur deux divisions le même jour enchaînées.
- « À partir de 19h30 », « de préférence » et « temps scolaire » reconnus dans les cellules et observations.
- Une marge de créneaux libres par plage pour absorber les retards.
- Alertes : familles à rappeler, parents délégués sans enfant trouvé, divisions en parallèle (vérifier les professeurs communs), cellules non reconnues.
- Classeur produit : plan par soirée, convocations, familles à rappeler, disponibilités, analyse de charge (avec formules).

## Données

Tout le calcul se fait dans le navigateur : aucune donnée n'est envoyée sur Internet. Le fichier ne contient aucune donnée d'élève (seul l'exemple fictif est intégré). Les classeurs produits contiennent des noms et des téléphones : à ranger dans un espace du collège. Le fichier Excel des familles ne doit pas être déposé dans ce dépôt.

Le fichier embarque la bibliothèque [ExcelJS](https://github.com/exceljs/exceljs) (licence MIT).

## Technique

- **Un seul fichier HTML.** ExcelJS 4.4 est embarqué. La politique de sécurité interdit toute connexion réseau.
- **Exception `unsafe-eval`.** La politique de sécurité garde cette autorisation : la version d'ExcelJS embarquée, qui est la dernière publiée, en a besoin pour fonctionner.
- **Noms de division.** Ils peuvent contenir des guillemets ou des apostrophes (par exemple `3e "A"`) : ils sont protégés partout où l'outil s'en sert pour retrouver une case.
- **Charte.** L'outil garde le Bleu France de l'État, parce que ses documents vont aux familles. Un lien « ← Répertoire » ramène au répertoire des projets.
- **Accessibilité.** Vérifiée avec axe-core (critères RGAA/WCAG A et AA) : aucune anomalie, sur ordinateur comme sur téléphone.

## Tests

```bash
npm test
```

Aucune dépendance n'est nécessaire. Le test extrait le calcul d'`index.html`, sans l'interface, et vérifie sur l'exemple fictif :
- chaque famille placée l'est une seule fois, dans une plage où elle est disponible, sans chevauchement ;
- les fratries passent à la suite ;
- les familles sans rendez-vous passent seules en début de soirée ;
- les familles sans disponibilité sont à rappeler ;
- « à partir de 19h30 » est respecté ;
- le calcul donne toujours le même résultat ;
- les heures sont bien lues et les parents délégués bien reconnus.
