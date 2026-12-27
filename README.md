<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><img src=".github/assets/banner.webp" width="100%" alt="Kocchi! Three app screens: 640 metres on blue, 180 metres on orange, 24 metres on red."></a>
</p>

<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><b>Open the app</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#your-list-of-places">Your list of places</a> ·
  <a href="#twelve-styles">Styles</a>
</p>

**こっち** is pronounced "kotchi" and means "this way". Kocchi! is an iPhone web app that walks you to the places on your own list, with a single arrow and a countdown in metres. There is no map: you look up and walk.

Made by a French maker, with the help of [Claude](https://claude.com), Anthropic's AI assistant.

> [!NOTE]
> The app is currently in French only. More languages will be added in future versions.

## How it works

<p align="center">
  <img src=".github/assets/demo.webp" width="300" alt="Demo: tapping a place 340 metres away, the arrow turns, the metres count down and the screen goes from orange to red until arrival.">
</p>

1. **Pick a place.** Kocchi! shows the three closest to you. Tap the one you like.
2. **Follow the arrow.** The screen is blue when you are far away, orange as you get closer and red when you are almost there.
3. **Tap "Terminé" (done).** Every three places, you fill a page of your stamp book.

## Twelve styles

Each style has its own artwork, transitions and sounds. Change it in Menu, then Style. For now, the app lists them under their French names.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/styles-dark.webp">
    <img src=".github/assets/styles-light.webp" width="100%" alt="The twelve styles: The Number, Pixel, Manga, Up High, Jersey, Woodblock, Camcorder, Cassette, Neon, Due South, Odometer and Pool.">
  </picture>
</p>

## Install

1. On your iPhone, open [serricool.github.io/Kocchi](https://serricool.github.io/Kocchi/) in Safari.
2. Tap Share, then "Add to Home Screen".
3. Open Kocchi! from its new icon and import your list ("Importer mes lieux").

No list yet? Tap "Essayer autour de moi" and the app drops three random points near you.

## Your list of places

It is a plain CSV file, one line per place:

```csv
name,latitude,longitude,note
"🥐 Boulangerie Lucette · bakery",46.77000,2.43000,"Get there early for croissants"
"🍷 Bistrot Marcel · bistro",46.77310,2.42620,"Closed on Mondays"
```

The app shows the emoji, the name and the short line after the "·" dot. If you import another file later, it adds to your list and your progress stays.

## Privacy

Your places, your progress and your position stay on your iPhone. There is no account, no server and no analytics. Once installed, the app also opens offline.

> [!IMPORTANT]
> Deleting the icon also deletes your places and your progress. Use "Enregistrer une sauvegarde" (save a backup) in the menu first.

<details>
<summary><b>For the curious: the code</b></summary>

<br>

HTML, CSS and JavaScript, with no dependencies and no build step. To try it on a computer:

```sh
git clone https://github.com/serricool/Kocchi.git
cd Kocchi
python3 -m http.server
```

| File | Role |
| --- | --- |
| `app/app.js` | Screens, position, compass, menu |
| `app/geo.js` | Distances, directions, CSV reading |
| `app/skin.js`, `app/styles.js` | Choosing and plugging in styles |
| `app/decor-*.js`, `app/style-*.js`, `app/style-*.css` | The artwork of each style |
| `app/passage.js` | Transitions |
| `app/son.js` | Sounds |
| `app/fete.js` | Stamp book |
| `sw.js` | Offline support |

For each update, bump `VERSION` in `app/app.js` and `CACHE` in `sw.js`.

</details>

## How it's made

The idea, the design choices and the testing are human. The code, the artwork and this page were made with Claude. Kocchi! is a personal project, not affiliated with Anthropic.

## Credits

The fonts are open source, their licences are in [FONT-LICENSES.txt](app/FONT-LICENSES.txt). The places in the pictures are made up.
