/* © 2026 Léo Fournier. All rights reserved. */
Langues.add('fr', {
  locale: 'fr-FR', flag: '🇫🇷', name: 'Français', comma: ',',
  // Installation and first screens
  install: 'Mets Kocchi! sur ton écran d’accueil',
  stepShare: {
    lignes: 'Touche les trois lignes\u00a0{lignes} à gauche de l’adresse, puis Partager\u00a0{partage} (parfois déjà affiché).',
    points: 'Touche «\u00a0···\u00a0» à droite de l’adresse, puis Partager\u00a0{partage} (parfois déjà affiché).',
    vu: 'Touche Partager\u00a0{partage}.',
  },
  steps: ['Choisis « Sur l’écran d’accueil » (affiche plus d’options si besoin) et laisse « Ouvrir comme app web » activé.', 'Ouvre Kocchi! depuis son icône, puis importe tes lieux là-bas.'],
  stay: 'Continuer dans Safari',
  openTitle: 'Ouvre Kocchi! dans Safari', openWhy: 'Kocchi! s’installe depuis Safari, pas depuis une autre appli.',
  openElse: 'Rien ne se passe ? Touche « ··· », souvent en haut à droite, puis choisis d’ouvrir dans le navigateur.',
  openSteps: ['Touche « ··· », souvent en haut à droite.', 'Choisis d’ouvrir dans le navigateur.', 'Pas trouvé ? Copie le lien et colle-le dans Safari.'],
  openSafari: 'Ouvrir dans Safari', copyLink: 'Copier le lien', copied: 'Copié ! Colle-le dans Safari', stayHere: 'Rester ici',
  tagline: 'Suis la flèche jusqu’à tes lieux.',
  toFind: ['lieu à découvrir', 'lieux à découvrir'], start: 'Démarrer', resume: 'Reprendre',
  language: 'Langue', close: 'Fermer', back: 'Retour', more: 'Plus', toChoice: 'Revenir au choix', done: 'Terminé', placeFile: 'Fichier de lieux', upright: 'Remets ton iPhone droit',
  // Menu
  look: 'Apparence', settings: 'Réglages',
  menu: 'Menu', tests: 'Quêtes d’essai', places: 'Mes lieux', loadFile: 'Importer un fichier', backup: 'Sauvegarder mes lieux', backupFile: 'kocchi-sauvegarde',
  endTest: 'Finir l’essai', threeTests: 'Essayer autour de moi', offer: 'Lieux proposés', offers: { 1: ['Un seul', 'Le plus proche'], 3: ['Trois', 'Les plus proches'], 5: ['Cinq', 'Glisse pour voir la suite'], all: ['Tous', 'La liste complète'] },
  style: 'Style', colour: 'Couleur', sounds: 'Sons', yes: 'Oui', no: 'Non',
  erase: 'Tout effacer', eraseAsk: 'Tout effacer ?', eraseYes: 'Oui, effacer', eraseNo: 'Non',
  keepIcon: 'Supprimer l’icône de Kocchi! efface aussi tes lieux et ton score.', version: 'Version {v}', about: 'Rien ne quitte ton iPhone, sauf si tu cherches un lieu ou ouvres Google Maps.', author: 'Créé par Léo Fournier', rights: '© 2026, tous droits réservés',
  // Adding a place
  whereTo: 'Où veux-tu aller ?', typeName: 'Tape le nom d’un lieu', haveCsv: 'J’ai déjà un fichier .csv', csvReady: 'Ma liste de lieux est prête', addPlace: 'Ajouter un lieu', placeName: 'Nom du lieu', nameOrLink: 'Nom ou lien du lieu',
  searchIt: 'Rechercher', retry: 'Réessayer', nearHint: 'Ta position sert juste à montrer d’abord ce qui est près de toi.', typeHint: 'Un nom, ou un lien Google Maps ou Plans.', shortLink: 'Ce lien ne donne pas la position du lieu. Tape son nom à la place.', notFound: 'Rien trouvé. Ajoute la ville, ou colle les coordonnées du lieu depuis Google Maps.', searchDown: 'La recherche ne répond pas. Réessaie dans un instant.', credit: 'Recherche : © les contributeurs d’OpenStreetMap',
  yourPlace: 'Ton lieu', changeEmoji: 'Changer d’emoji', change: 'Changer', nameField: 'Nom', about2: 'Description', noteField: 'Note', optional: 'Facultatif', addIt: 'Ajouter', myPlace: 'Mon lieu', unseen: '{n} à voir', fresh: 'Nouveau',
  kinds: ['Café', 'Boulangerie', 'Glacier', 'Sur le pouce', 'Restaurant', 'Bar', 'Club', 'Lieu de culte', 'Musée', 'Art', 'Tour', 'Château', 'Point de vue', 'Gare ou arrêt', 'Parc', 'Plage', 'Sommet', 'Librairie', 'Musique', 'Vêtements', 'Marché', 'Hôtel', 'Spectacle', 'Animaux', 'Sport', 'Monument', 'À voir', 'Boutique'],
  // Places
  test: 'Essai', testName: 'Essai {n}', testNote: 'Point au hasard. S’il tombe dans un bâtiment ou un jardin, arrête-toi devant.',
  tabTodo: 'À faire', tabDone: 'Faits', tabSkip: 'Passés', search: 'Rechercher', searchPlace: 'Rechercher un lieu', noMatch: 'Aucun lieu trouvé', nothing: 'Rien ici',
  // Lists
  list: 'Liste', noList: 'Aucune', whichList: 'Dans quelle liste ?', newList: 'Nouvelle liste', listName: 'Nom de la liste', create: 'Créer', rename: 'Renommer la liste', saveName: 'Enregistrer', sameList: 'Une autre liste porte déjà ce nom.', follow: 'Que veux-tu suivre ?', followHint: 'Touche ton score pour choisir une liste.', allPlaces: 'Tous mes lieux', loose: 'En vrac', placesIn: ['{n} lieu', '{n} lieux'], put: ['Ranger {n} lieu', 'Ranger {n} lieux'], putHint: 'Touche les lieux à ranger', selHint: 'Touche les lieux que tu veux', moved: ['{n} lieu rangé', '{n} lieux rangés'], addTo: 'Ajouter des lieux', delList: 'Supprimer la liste', delListAsk: 'Supprimer la liste « {name} » ?', delListNote: ['Son lieu reste, en vrac.', 'Ses {n} lieux restent, en vrac.'], delListEmpty: 'Elle est vide.', keepList: 'La garder', listGone: 'Liste supprimée', listDone: 'Tu as fini « {name} ».', seeAll: 'Voir tous mes lieux',
  del: 'Supprimer', select: 'Sélectionner', delMany: ['Supprimer {n} lieu', 'Supprimer {n} lieux'], delOne: 'Supprimer « {name} » ?', delSome: 'Supprimer ces {n} lieux ?', delScore: 'Ton score passe de {a} à {b}.', delEmpty: 'Il ne te restera aucun lieu.', delKeep: ['Le garder', 'Les garder'], deleted: ['{n} lieu supprimé', '{n} lieux supprimés'],
  goThere: 'Y aller', reopen: 'Remettre à faire', already: 'Déjà fait', skip: 'Passer ce lieu', maps: 'Ouvrir dans Google Maps',
  others: ['Un autre', '{n} autres'], nearest: 'Au plus près', cancel: 'Annuler', undo: 'Annuler', undoLast: 'Annuler le dernier',
  fullList: 'Liste terminée !', found: ['lieu découvert', 'lieux découverts'], skippedAre: 'Les quêtes passées sont dans « Mes lieux ».', allDone: ['Ta liste est terminée.', 'Tu les as tous faits.'],
  kmAway: '{u} jusqu’à ton lieu le plus proche', kmAwayList: '{u} jusqu’au lieu le plus proche dans « {name} »', meanwhile: 'En attendant, essaie la flèche là où tu es.', testsShort: '{n} quêtes d’essai',
  saidThree: 'Trois lieux découverts', saidDone: 'Quête terminée', saidSkip: 'Quête passée', saidHere: 'Tu y es',
  // Files
  newVersion: 'Nouvelle version disponible', update: 'Mettre à jour', updating: 'Mise à jour…',
  noSave: 'Ton téléphone refuse d’enregistrer (navigation privée ou stockage plein). Lieux et score disparaîtront à la fermeture.',
  badFile: 'Aucun lieu dans ce fichier. Il faut le CSV de tes lieux, ou une sauvegarde de l’appli.',
  added: ['{n} lieu ajouté, {total} au total.', '{n} lieux ajoutés, {total} au total.'], updated: ['{n} lieu à jour, score gardé.', '{n} lieux à jour, score gardé.'],
  removed: ['{n} lieu retiré.', '{n} lieux retirés.'], ignored: ['{n} ligne sans position ignorée.', '{n} lignes sans position ignorées.'],
  // Position and compass
  gpsDenied: 'Position refusée. Autorise-la : Réglages, Confidentialité et sécurité, Service de localisation, Sites Safari. Puis rouvre Kocchi!',
  gpsNone: 'Position introuvable. Sors à ciel ouvert, je continue d’essayer.', gpsSearch: 'Je cherche ta position…', gpsNoneShort: 'Pas de position', gpsLost: 'Signal GPS perdu depuis {n} s.',
  gpsRough: 'Position approximative. Active « Position exacte » dans Réglages, Confidentialité et sécurité, Service de localisation, Sites Safari.', gpsWide: 'GPS précis à {n} {u} seulement.',
  waiting: 'J’attends une position précise', waitNow: '{n} {u} pour l’instant. Sors à ciel ouvert.', waitOut: 'Sors à ciel ouvert.',
  here: 'Tu y es, regarde autour', compassNo: 'Boussole refusée : rouvre l’appli pour l’accepter, ou marche.', compassWalk: 'Marche quelques pas, la flèche arrive.',
  flat: 'Tiens ton iPhone plus à plat.', eight: 'Boussole imprécise : dessine un 8 avec ton iPhone.', train: 'Prends un train, je te guide à l’arrivée.',
  sides: { ahead: 'tout droit', bitLeft: 'un peu à gauche', bitRight: 'un peu à droite', left: 'à gauche', right: 'à droite', behind: 'derrière toi' },
  winds: ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'],
  metres: 'mètres', kilometres: 'kilomètres', feet: 'pieds', miles: 'miles', distances: 'Distances', units: { m: ['Mètres', 'Mètres, puis kilomètres'], mi: ['Miles', 'Pieds, puis miles'] },
  // Styles: [name, one line]
  styles: { chiffre: ['Le chiffre', 'L’original'], pixel: ['Pixel', 'Un voyageur en chemin'], manga: ['Manga', 'La ville à l’encre'], lahaut: ['Là-haut', 'Tours et nuages'], maillot: ['Maillot', 'Floqué dans le dos'], estampe: ['Estampe', 'Soleil, Fuji et mer'],
    hi8: ['Caméscope', 'La rue sur bande Hi8'], cassette: ['Cassette', 'Étiquetée au feutre'], neon: ['Néon', 'Une enseigne sous la pluie'], sud: ['Plein sud', 'La plage au soleil couchant'], compteur: ['Compteur', 'Un vieux tableau de bord'], piscine: ['Piscine', 'Mosaïque et bouées'] },
  colours: { kocchi: ['Kocchi!', 'Rouge, blanc, jaune'], soleil: ['Soleil', 'Jaune, pruneau, rouge'], mandarine: ['Mandarine', 'Orange, aubergine, violet'], flamant: ['Flamant', 'Rose vif, bordeaux, bleu'], pomme: ['Pomme', 'Vert vif, sapin, fuchsia'], lagon: ['Lagon', 'Turquoise et bleu nuit'], azur: ['Azur', 'Bleu ciel, marine, orange'], cobalt: ['Cobalt', 'Bleu franc et jaune'], violette: ['Violette', 'Violet vif et citron'], prune: ['Prune', 'Violet intense et or'], foret: ['Forêt', 'Vert profond et pêche'] },
  // Last page of some styles
  endPlaces: ['LIEU TROUVÉ', 'LIEUX TROUVÉS'], endOf: 'sur {n}', endRoad: 'Belle route !', endLights: ['Le voyant est allumé', 'Tous les voyants sont allumés'], endDay: 'Belle journée !', endWell: 'BIEN JOUÉ', endCount: ['{n} lieu trouvé, {score} sur {total}', '{n} lieux trouvés, {score} sur {total}']
});
