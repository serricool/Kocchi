<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><img src=".github/assets/banniere.webp" width="100%" alt="Kocchi! Trois écrans de l'appli : 640 mètres sur fond bleu, 180 mètres sur fond orange, 24 mètres sur fond rouge."></a>
</p>

<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><b>Ouvrir l'appli</b></a> ·
  <a href="#installer">Installer</a> ·
  <a href="#ta-liste-de-lieux">Ta liste de lieux</a> ·
  <a href="#douze-styles">Styles</a> ·
  <a href="README.en.md">English</a>
</p>

**こっち** se lit « kotchi » et veut dire « par ici ». Kocchi! est une appli web pour iPhone qui te guide à pied vers les lieux de ta propre liste, avec une seule flèche et un décompte en mètres. Il n'y a pas de carte : tu lèves la tête et tu marches.

## Comment ça marche

<p align="center">
  <img src=".github/assets/demo.webp" width="300" alt="Démonstration : on touche un lieu à 340 mètres, la flèche tourne, les mètres descendent et l'écran passe de l'orange au rouge jusqu'à l'arrivée.">
</p>

1. **Choisis.** Kocchi! affiche les trois lieux les plus proches de toi. Touche celui qui te tente.
2. **Suis la flèche.** L'écran est bleu quand tu es loin, orange quand tu approches et rouge quand tu y es presque.
3. **Touche « Terminé ».** Tous les trois lieux, tu remplis une page de ton carnet de tampons.

## Douze styles

Chaque style a son décor, ses transitions et ses sons. On en change dans Menu, puis Style.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/styles-sombre.webp">
    <img src=".github/assets/styles-clair.webp" width="100%" alt="Les douze styles : Le chiffre, Pixel, Manga, Là-haut, Maillot, Estampe, Caméscope, Cassette, Néon, Plein sud, Compteur et Piscine.">
  </picture>
</p>

## Installer

1. Sur ton iPhone, ouvre [serricool.github.io/Kocchi](https://serricool.github.io/Kocchi/) dans Safari.
2. Touche Partager, puis « Sur l'écran d'accueil ».
3. Ouvre Kocchi! depuis sa nouvelle icône et importe ta liste.

Pas encore de liste ? Touche « Essayer autour de moi » : l'appli place trois points au hasard près de toi.

## Ta liste de lieux

C'est un simple fichier CSV, une ligne par lieu :

```csv
name,latitude,longitude,note
"☕ Café Suzume · café",20.00177,-29.99932,
"🎧 Disques Midori · boutique vinyles",19.99719,-29.99873,"Fermé le lundi"
```

L'emoji, le nom et la petite ligne après le point médian s'affichent dans l'appli. Si tu importes un nouveau fichier plus tard, il complète ta liste et ta progression reste.

## Vie privée

Tes lieux, ta progression et ta position restent dans ton iPhone. Il n'y a ni compte, ni serveur, ni mesure d'audience. Une fois installée, l'appli s'ouvre aussi sans réseau.

> [!IMPORTANT]
> Supprimer l'icône efface aussi tes lieux et ta progression. Pense à « Enregistrer une sauvegarde » dans le menu.

<details>
<summary><b>Pour les curieux : le code</b></summary>

<br>

Du HTML, du CSS et du JavaScript, sans dépendance ni étape de construction. Pour l'essayer sur un ordinateur :

```sh
git clone https://github.com/serricool/Kocchi.git
cd Kocchi
python3 -m http.server
```

| Fichier | Rôle |
| --- | --- |
| `app.js` | Écrans, position, boussole, menu |
| `geo.js` | Distances, directions, lecture du CSV |
| `skin.js`, `styles.js` | Choix et branchement des styles |
| `decor-*.js`, `style-*.js`, `style-*.css` | Le dessin de chaque style |
| `passage.js` | Transitions |
| `son.js` | Sons |
| `fete.js` | Carnet de tampons |
| `sw.js` | Ouverture sans réseau |

À chaque mise à jour, augmenter `VERSION` dans `app.js` et `CACHE` dans `sw.js`.

</details>

## Crédits

Les polices sont libres, leurs licences sont dans [LICENCES-polices.txt](LICENCES-polices.txt). Les lieux visibles sur les images sont inventés.
