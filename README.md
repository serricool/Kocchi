<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><img src=".github/assets/banner.webp" width="100%" alt="Kocchi! Three app screens: 640 metres on blue, 180 metres on orange, 24 metres on red."></a>
</p>

<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><b>Open the app</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#your-list-of-places">Your list of places</a> ·
  <a href="#twelve-styles">Styles</a> ·
  <a href="#seven-languages-eleven-colours">Languages</a>
</p>

**こっち** is pronounced "kotchi" and means "this way". Kocchi! is an iPhone web app that walks you to the places on your own list, with a single arrow and a countdown in metres. There is no map: you look up and walk.

Made by a French maker, with the help of [Claude](https://claude.com), Anthropic's AI assistant.

It speaks English, French, Dutch, Spanish, German, Italian and Portuguese (from Portugal).

## How it works

<p align="center">
  <img src=".github/assets/demo.webp" width="300" alt="Demo: tapping a place 340 metres away, the arrow turns, the metres count down and the screen goes from orange to red until arrival.">
</p>

1. **Pick a place.** Kocchi! shows the three closest to you, or [as many as you want](#one-three-five-or-all). Tap the one you like.
2. **Follow the arrow.** The screen is blue when you are far away, orange as you get closer and red when you are almost there.
3. **Tap "Done".** Every three places, you fill a page of your stamp book.

## One, three, five or all

<p align="center">
  <img src=".github/assets/how-many.webp" width="100%" alt="The choice screen with one place, three places, five places to scroll through, and the full list sorted by distance.">
</p>

Choose how many places you see at once in Menu, then "Places shown". One keeps it simple, three is the default, five scrolls, and "All" lists every place from nearest to farthest.

## Twelve styles

Each style has its own artwork, transitions and sounds. Change it in Menu, then Style.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/styles-dark.webp">
    <img src=".github/assets/styles-light.webp" width="100%" alt="The twelve styles: The number, Pixel, Manga, Up high, Football shirt, Woodblock, Camcorder, Cassette, Neon, Due south, Dashboard and Pool.">
  </picture>
</p>

## Seven languages, eleven colours

<p align="center">
  <img src=".github/assets/languages.webp" width="100%" alt="The start page in seven languages, each in a different menu colour, with a big arrow inside a ring of marks.">
</p>

Kocchi! starts in the language of your phone. To change it, tap the flag at the top left of the start page, or go to Menu, then Language. The menus come in eleven bright colours.

## Install

1. On your iPhone, open [serricool.github.io/Kocchi](https://serricool.github.io/Kocchi/) in Safari.
2. Tap Share, then "Add to Home Screen".
3. Open Kocchi! from its new icon and tap "Import my places".

No list yet? Tap "Try it around me" and the app drops three random points near you.

**Updates:** new in 3.3, a banner tells you when a new version is ready. Tap "Update" and you get the latest one, with your places, progress and settings untouched. It waits until your current walk is over. On an older version, there is no banner yet: open Kocchi! online, wait a minute, close it completely, then open it again.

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
> Deleting the icon also deletes your places and your progress. Use "Save a backup" in the menu first.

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
| `app/langues.js`, `app/langue-*.js` | Languages, one file each |
| `app/skin.js`, `app/styles.js` | Choosing and plugging in styles |
| `app/decor-*.js`, `app/style-*.js`, `app/style-*.css` | The artwork of each style |
| `app/passage.js` | Transitions |
| `app/son.js` | Sounds |
| `app/fete.js` | Stamp book |
| `sw.js`, `app/version.js` | Offline support, new version banner |

To fix a translation, edit its `app/langue-xx.js`. For each update, bump `VERSION` in `app/app.js` and `CACHE` in `sw.js`: the update banner then shows up by itself.

</details>

## How it's made

The idea, the design choices and the testing are human. The code, the artwork and this page were made with Claude. Kocchi! is a personal project, not affiliated with Anthropic.

## Credits

The fonts are open source, their licences are in [FONT-LICENSES.txt](app/FONT-LICENSES.txt). The places in the pictures are made up.
