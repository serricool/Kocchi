<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><img src=".github/assets/banner.webp" width="100%" alt="Kocchi! Three app screens: 640 metres on blue, 180 metres on orange, 24 metres on red."></a>
</p>

<p align="center">
  <a href="https://serricool.github.io/Kocchi/"><b>Open the app</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#add-a-place">Add a place</a> ·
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
3. **Tap "Done".** A page of your stamp book celebrates your finds. It follows "Places shown": every place, every three or every five, and always when you finish your list. It shows exactly the places you just found, up to five.

## Add a place

<p align="center">
  <img src=".github/assets/add-a-place.webp" width="100%" alt="Adding a place: the start page asks Where to?, a search shows matching places, the chosen place can be edited, then a small 1 next to Menu leads to it.">
</p>

New in 3.4: no file needed. Tap "Where to?", type a name and pick the right result. Places near you come first, and faraway ones are still there: type "Tokyo Tower" from Paris and you will find it. You can change its name, emoji, description and note before adding it. A small number next to Menu, then next to "My places", shows you where your new place went.

The search uses [OpenStreetMap](https://www.openstreetmap.org/copyright) data through [Photon](https://photon.komoot.io). Landmarks, parks and stations are easy to find, small shops not always. If a place is missing, paste its coordinates from Google Maps. Links that contain the position work too, but the short links from the Share button (maps.app.goo.gl) do not: type the name instead.

## One, three, five or all

<p align="center">
  <img src=".github/assets/how-many.webp" width="100%" alt="The choice screen with one place, three places, five places to scroll through, and the full list sorted by distance.">
</p>

Choose how many places you see at once in Menu, then Settings, then "Places shown". One keeps it simple, three is the default, five scrolls, and "All" lists every place from nearest to farthest.

## Twelve styles

Each style has its own artwork, transitions and sounds. Change it in Menu, then Look, then Style.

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

Kocchi! starts in the language of your phone. To change it, tap the flag at the top left of the start page, or go to Menu, then Settings, then Language. The menus come in eleven bright colours: Menu, then Look, then Colour, shows the three shades of each one.

## Install

1. On your iPhone, open [serricool.github.io/Kocchi](https://serricool.github.io/Kocchi/) in Safari.
2. Tap Share, then "Add to Home Screen".
3. Open Kocchi! from its new icon, then search for a place or import your own list.

Just want to try the arrow? Go to Menu, then Settings, then "Try it around me": the app drops three random points near you.

**Updates:** a banner tells you when a new version is ready. Tap "Update" and you get the latest one, with your places, progress and settings untouched. It waits until your current walk is over. Versions before 3.3 have no banner: open Kocchi! online, wait a minute, close it completely, then open it again.

## Your list of places

Already have a list? Import it all at once. It is a plain CSV file, one line per place:

```csv
name,latitude,longitude,note
"🥐 Boulangerie Lucette · bakery",46.77000,2.43000,"Get there early for croissants"
"🍷 Bistrot Marcel · bistro",46.77310,2.42620,"Closed on Mondays"
```

The app shows the emoji, the name and the short line after the "·" dot. If you import another file later, it adds to your list and your progress stays.

To remove a place, open it from "My places" and tap "Delete". To remove several at once, tap "Select" at the top of the list. Kocchi! shows your new score and asks before deleting, and you can undo right after. A deleted place comes back if you import a file that contains it.

## Privacy

Your places, your progress and your exact position stay on your iPhone. There is no account and no analytics. When you tap the search bar, the app asks for your position so that nearby places come first. If you say no, search still works. Only when you search for a place, the text you type and your position rounded to about 10 km go to Photon, the search service run by komoot. If it is down, "Try again" sends the same thing to [Nominatim](https://nominatim.org), the search service run by OpenStreetMap. Once installed, the app also opens offline; only the search needs a connection.

> [!IMPORTANT]
> Deleting the icon also deletes your places and your progress. Go to Menu, then Settings, then "Back up my places" first.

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
| `app/lieux.js` | Place search, links and coordinates |
| `app/emojis.js` | Centres every emoji, whatever the phone draws |
| `app/langues.js`, `app/langue-*.js` | Languages, one file each |
| `app/skin.js`, `app/styles.js` | Choosing and plugging in styles |
| `app/decor-*.js`, `app/style-*.js`, `app/style-*.css` | The artwork of each style |
| `app/passage.js` | Transitions |
| `app/son.js` | Sounds |
| `app/fete.js` | Stamp book |
| `sw.js`, `app/version.js` | Offline support, new version banner |

Each translation is in its `app/langue-xx.js`. For each update, bump `VERSION` in `app/app.js` and `CACHE` in `sw.js`: the update banner then shows up by itself.

</details>

## How it's made

Kocchi! was created by **Léo Fournier (serricool)**, who came up with the idea, directs the design and tests every version. The code, the artwork and this page were made with the help of Claude. Kocchi! is a personal project, not affiliated with Anthropic.

## Credits and copyright

The fonts are open source, their licences are in [FONT-LICENSES.txt](app/FONT-LICENSES.txt). The places in the pictures are made up.

You can look at the code and try the app, but not reuse, modify, redistribute or sell it without written permission: see [LICENSE](LICENSE).

<p align="center"><b>Created by Léo Fournier (serricool)</b><br>© 2026 Léo Fournier. All rights reserved.</p>
