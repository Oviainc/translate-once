# Traduire une fois (Translate Once)

Translate Once donne à tout site chaque langue, sans dérive : le texte est traduit une seule fois, au moment de la construction, conservé dans des fichiers dictionnaires du dépôt, puis servi par simple consultation au moment de la lecture, pour les propriétaires de sites qui veulent beaucoup de langues sans traduction automatique en direct.

![Aperçu de l’outil : la page de démonstration en français, avec le nombre de dictionnaires livrés, zéro appel réseau au changement de langue et zéro dérive](assets/preview.svg)

**Essayez-le :** https://oviainc.github.io/translate-once/

## Ce que nous avons construit

Nous avons construit cet outil pour le problème que tout site multilingue connaît : une traduction qui se fait en direct, pendant qu’un visiteur lit, peut formuler la même phrase autrement d’une visite à l’autre, aplatit les termes auxquels une marque tient, et coûte un appel réseau à chaque changement. Ici, la traduction se fait une fois, avant toute visite, et la page ne fait ensuite que consulter des mots.

Avec cet outil, nous :

- **Traduisons une fois, à la construction** : une chaîne de construction lit un dictionnaire source (`i18n/en.json`), produit un fichier dictionnaire par langue et les livre avec le site ; à l’exécution, la bibliothèque (`translate-once.js`) échange le texte depuis ces fichiers, et rien d’autre
- **Servons les mêmes mots à chaque visite** : une consultation rend le texte conservé caractère pour caractère, alors le texte ne peut dériver ni entre les visites, ni entre les appareils, ni entre des livraisons qui n’ont pas touché le dictionnaire
- **Changeons de langue instantanément, sans appel réseau** : les dictionnaires sont déjà sur la page quand un visiteur choisit une langue, alors le changement est une consultation locale ; la bibliothèque ne contient aucun appel de récupération, aucun code de requête, aucun service de traduction
- **Laissons le texte réglé à la main toujours gagner** : chaque texte peut être écrit ou corrigé par une personne dans un fichier réglé à la main ; la construction le prend d’abord et le verrouille, et les constructions suivantes le gardent même lorsque la source automatique formulerait le texte autrement
- **Protégeons les termes qui ne doivent jamais changer** : les noms de marque et les mots choisis figurent sur une liste protégée ; la construction les masque avant tout passage automatique et les restaure après, et la bibliothèque peut vérifier qu’aucun terme protégé ne manque dans un dictionnaire livré
- **Gardons les marqueurs exacts** : les jetons comme `{name}` et `{price}` sont masqués avant la traduction automatique et restaurés après, et l’exécution ne les remplit qu’avec les valeurs qu’une page transmet, sans jamais altérer le jeton lui-même
- **Publions l’état de qualité** : chaque dictionnaire part avec un manifeste (`i18n/manifest.json`) qui marque chaque texte comme réglé à la main ou généré et liste chaque manque, pour que ce qui est fini et ce qui est un point de départ reste ouvert à la relecture, texte par texte
- **Revenons à la source honnêtement** : une clé sans texte dans la langue choisie affiche le texte source, et une langue sans dictionnaire livré affiche le texte source partout, jamais une devinette automatique en direct déguisée en traduction
- **Prouvons le produit sur la page de démonstration elle-même** : la page de démonstration, au lien actif, tourne sur cette bibliothèque et ces dictionnaires, porte le sélecteur complet de 76 langues, comprend un site fictif de Verano Studio relié comme un vrai site s’y relie, et lance un contrôle sans dérive qui change de langue vingt fois et compare le texte après chaque changement
- **Restons local d’abord** : aucun compte, aucun serveur, et la langue qu’un visiteur choisit ne se conserve que dans le navigateur de cet appareil

## Pour qui nous l’avons construit

Les propriétaires de sites, studios, boutiques, cliniques, artisans et éditeurs qui servent des lecteurs en plus d’une langue et ne peuvent accepter un texte qui change entre les visites : sites de documentation, pages de produits, pages de réservation et de menus, et tout site où une phrase est une promesse et où une promesse doit se lire de la même façon à chaque fois.

## Comment ça fonctionne

1. **Écrire la source une fois.** Le site s’écrit dans une seule langue source, chaque texte sous une clé dans `i18n/en.json`, et les pages marquent les textes avec des attributs `data-i18n`.
2. **Traduire une fois.** `node build/extract.js` rassemble les clés dans une liste de travail ; `node build/generate.js` écrit un dictionnaire par langue dans `i18n/`, fichiers réglés à la main d’abord, une source automatique enfichable pour le reste, marqueurs et termes protégés masqués pendant le passage automatique ; `node build/bundle.js` rassemble les dictionnaires livrés dans `dictionaries.js` pour les pages qui préfèrent les balises de script.
3. **Servir pour toujours.** La page charge la bibliothèque et les dictionnaires une fois. Choisir une langue est une simple consultation. Ajouter une langue plus tard est une étape de construction, pas une refonte : générer, relire, verrouiller les textes qui comptent, livrer. Le code de la page ne change jamais.

Les dictionnaires de démonstration de ce dépôt portent l’anglais comme source, le français, l’espagnol, l’allemand, le portugais et l’italien entièrement réglés à la main et verrouillés, et d’autres langues générées une fois par une source automatique locale lorsqu’une est disponible ; le manifeste déclare, par langue, exactement combien de textes sont réglés à la main, combien sont générés, et quelles clés restent des manques.

## Comment l’avantage se construit

- **Le dictionnaire livré est un actif qui s’accumule.** Chaque correction réglée à la main se verrouille pour toujours et se compose : la dixième page qu’un site traduit réutilise le texte verrouillé des neuf premières, alors le dictionnaire devient plus exact et plus précieux à chaque page et à chaque correction.
- **Le coût de changement grandit avec le dictionnaire.** Un outil rival peut copier une bibliothèque de consultation en un jour ; il ne peut pas copier deux ans de textes verrouillés, relus, exacts à la marque, sur quarante pages. Partir veut dire abandonner cet actif ou le reconstruire texte par texte.
- **La profondeur de langue est le créneau.** Les modules de traduction en direct traitent chaque langue comme une devinette automatique fraîche. Ici, les langues auxquelles une entreprise tient le plus reçoivent un texte réglé à la main et verrouillé, et les autres reçoivent un départ généré honnête, avec l’état de qualité publié dans le manifeste.
- **Le rythme hebdomadaire est l’habitude.** Les sites changent chaque semaine, et chaque changement passe par la même construction : extraire, générer, relire, verrouiller, livrer. Le dictionnaire est l’endroit où vit le texte, alors la routine y revient sans cesse.
- **L’absence de dérive est la confiance.** Un prix, une condition, une ligne de sécurité se lit de la même façon à la première visite et à la cinq centième. Cette constance se vérifie par quiconque, au grand jour, dans les fichiers livrés.

## Vitesse

Il n’y a aucun appel de traduction au moment de la lecture. Les dictionnaires voyagent avec la page, changer de langue est une consultation locale dans des fichiers déjà chargés, et le travail qu’un service de traduction en direct ferait à chaque visite a été fait une fois, à la construction, sur la machine du constructeur.

## Local d’abord et privé

Il n’y a aucun compte et aucun serveur. La bibliothèque ne récupère jamais rien, les choix de langue des visiteurs restent dans le stockage local du navigateur de l’appareil, et rien au sujet d’un visiteur ne quitte la page. La source automatique de la construction, lorsqu’une est utilisée, tourne sur la machine du constructeur au moment de la construction et ne voit que les textes du site, jamais les données des visiteurs.

## Limites honnêtes

Un texte généré est un point de départ, pas une traduction finie : il porte le sens, et une personne qui connaît la langue le rend exact. Ici, la qualité se verrouille texte par texte, alors un dictionnaire n’est fini qu’à hauteur de sa part réglée à la main, et le manifeste dit clairement quelle est cette part. Les sources automatiques varient en qualité selon la langue, et une langue que la source automatique ne peut pas atteindre reste un manque consigné jusqu’à ce qu’un dictionnaire soit écrit pour elle. La bibliothèque traduit les textes qu’un site marque ; elle ne réécrit pas la structure des pages, et les langues qui se lisent de droite à gauche demandent encore une mise en page qui se lit bien dans ce sens.

## Utilisation

Ouvrez la démonstration, choisissez une langue dans l’en-tête, et regardez toute la page, site fictif compris, changer d’un coup. Lancez ensuite le contrôle sans dérive. Pour l’adopter : copiez `translate-once.js` et les dictionnaires `i18n/` dans un site, marquez les textes, lancez la construction, et livrez.

## La version gérée : Never Miss a Customer

Nous avons conçu Translate Once comme la porte d’entrée gratuite de **Never Miss a Customer**, le système OVIA pour répondre à chaque client qui arrive et le servir. Les dictionnaires restent gratuits dans tous les cas, et ils restent les vôtres. Lorsqu’un site dépasse les dictionnaires tenus à la main, le système géré reprend le même rythme : textes extraits à mesure que les pages changent, dictionnaires reconstruits et relus, nouvelles langues ajoutées sur les mêmes clés, et le texte verrouillé porté sur chaque page. Le système est simplement là lorsque le travail mérite d’être confié.

## Licence

MIT, voir `LICENSE`.
