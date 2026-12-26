# Kocchi!

こっち, « par ici ». Une appli web pour iPhone : elle propose les trois lieux les plus proches d'une liste, puis guide vers celui choisi avec une seule flèche et un décompte en mètres. Pas de carte.

- La liste vient d'un fichier CSV (`name`, `latitude`, `longitude`, `note`) importé dans l'appli.
- Lieux, score et position restent dans le téléphone. Aucun serveur, aucune dépendance.
- À chaque mise à jour, augmenter `VERSION` dans `app.js` et `CACHE` dans `sw.js`.
