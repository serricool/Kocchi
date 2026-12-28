/* © 2026 Léo Fournier. All rights reserved. */
/* Manga : la rue à l'encre, les onomatopées dessinées, les cases. Dessins originaux ; manga-rue.webp et manga-panneau.webp portent l'encre et le blanc, la couleur chaud / froid passe au travers. */
const Manga = (() => {
const K = '#14101a', NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
// Onomatopées tracées trait par trait : l = une forme par signe, b = cadre du mot.
const MOTS = {loin: {l:["M51.8 3.3l-1.5-2.1-2.4-1-4.5 0.5-5.9 1.4-9.4 3.5-9.9 2.3-4.9 2-1.9 1.3-1.6 0.3-1.2 0.7-0.7 1.1 0.1 1.6 1.3 1.6 2 0.3 4.7-1.4 8.7-0.8-3.4 5.8-1 3.6 0 3.6 0.6 3.6 0.8 2.2 1.2 2 4.7 4.8 2.9 1.9 2.6 0.6 12.6 1.1 1.2-0.7 0.8-1.5-0-1.5-0.8-1.2-1.2-0.7-3.4-0.5-7.6-2.8-5-3.8-1.9-3.1-0.1-1 1.9-5 3.9-4.5 10.3-7.1 4-1.1 2.6-1.2 1.4-2.2z","M53.9 49.5l-0.3-1.2-0.8-1-1.2-0.5-1.5 0.2-10.3 6.2-4.1 3.2-7.7 3.6-3.2 2.6-1.8 3.3-0.2 1.9 0.4 1.8 0.6 1.4 1.7 2.2 11.3 9.3 9.6 9.4 1.5 0.6 1.1-0.1 1-0.8 0.4-1.2-0.3-1.3-5.2-6.2-3-4.9-5.6-7.1-4-4.1 12-7.4 7.2-6.1 2-2.6zM32.1 66.4l0.1 0.2 0 0.1zM31.9 67.7l-0.3-0.1 0.6-0.7-0 0.3z","M48.4 95l-1.5-2.1-1.2-0.7-1.8-0.3-1.9 0.3-3.4 1.5-6.3 1.4-3.5 0.4-6.2 1.9-2.6 1.4-7 2.9-6.8 1.6-2.2 2.2-0.2 2.1 1.2 1.5 2.3 0.5 5-0.8 3.9-1.6 6-0.9-2.2 2.2-1.5 2.1-2 6.1-0.2 5 0.8 2.4 1.3 2.1 4.2 5.4 6.1 3.6 5 1.3 5.7-0.3 3.5 0.3 1.4-1 0.6-1.3-0.1-1.5-0.8-1.2-1.5-0.8 0.1-0.3-9.6-1.6-1.7-0.7-4.1-3.1-2.3-4.1 0-0.7 0.8-4.9 3.8-6 10.2-6.3 2.6-1.1 3-0.8 1.4-0.9 1.2-1.3 0.6-1.2z","M52.1 143l-0.3-1.2-0.9-1-1.2-0.5-1.5 0.3-9.9 7.3-13.8 7.1-2 2.3-1.1 3.6 0.7 3.4 3.1 4.6 4.9 4 5.1 5.1 5.9 4.3 5.3 4.5 1.1 0.4 1.1-0.2 1-0.8 0.4-1.3-0.4-1.2-4.8-6.9-7.1-8.4-5-4-1.9-2.3 2.7-2 5.6-3.3 7.1-7.1 3-3.4 2.1-1.4z"],b:[4,0,54,187]},tiede: {l:["M19.9 14.1l12.8 0 8.6-1.3-7.7 9.9-6.1 6.8-20 17.4 0.4 0.7 12.9-8.7 7.7-5.9-6.1 5.1-14.4 9.8 0.5 0.9 16.7-9.4 8.7-6.1 2.3 3.3 4.7 4.7 4.1 6 1.6 1.2 5.8-6-10.6-9.5 2.6 1.8-2.4-2.1 11.5 8.6 2.2-2.4-3.2-2.1-5-4.2-8.3-4.3 5.9-6.8 8.9-12.1-4-2.2 1.2-0.3 0.1-2.8-17.8 3.6 17.8-4.6 0.1-2.9-10.1 3.2-5.2 1-11.3 2-5.8 0.1-1.5 7.9zM43.8 9.3l-5.5 0.9-3.9 0.5 9.8-2z","M25.1 64.6l6.1-0.8 3.3 0.3 4.2-0.4 2.1-0.4-7.3 11.6-3.4-2.1-3.4-1.5-5.5-1.4-3.1 4.5 2.7 1.4 6.8 6.1-4.6 4.4-9.3 7.7-8.4 5.9 0.2 0.6 13.5-7.9-13.4 8.1 0.2 0.5 15.6-7.7 10-6.6-8.3 5.9-17.2 8.7 9.2-3.7 10.1-4.8 7-5.2 0.5 0.5 0.9-0.9-0.4-0.5 0.7-0.7 0.4 0.4 0.6-0.6-0.3-0.4 0.6-0.7 0.5 0.3 4.9-5.1-0.3-0.2 6.7-9.1 5.8-11.5-3.8-1.5 1.5-0.3 0.4-6.2-4.9 0.8-7.5 2.4-6.8 0.9 3.4-4.5-8.4-4.1-0.6 1.5-4.6 6.7-2.4 4.5-13.2 16.7 12.4-14.2-13.3 15.6 1 1 14.8-12.1-14.6 12.3 0.4 0.5 6.3-5.2 9.2-6.5zM42.8 59.7l-2.7 0.4-1.1 0.1 2.7-0.6-2.7 0.3 4.1-0.8zM28.6 81l-1.1-1.2 1.2 1.1zM33.1 85.4l-0.4 0.3-0.2 0.2-0.1-0z","M19.8 115l6.1-0.5 9.8 0.3 8.9-1.5-3.8 5.6-12.7 13.8-9.1 8.1-7 5.4-2.6 2.7 17-13.4-16.9 13.7 0.3 0.4 13.5-9-13.4 9.2 0.3 0.6 14.5-7.2 7.6-4.9 4.4-3.8 1.9 2.8 5.6 5.7 4.3 6.2 1.7 1.3 1.3-1.4-9.5-11.2 10.4 10.3 2-2.1-6.6-7 7.5 6 4.4-4.6-3.5-2.1-5.2-4.4-3.6-2.2-5.3-2.5 5.5-5.6 5-6.3 5.1-7.7-3.4-1.9 0.6-0.1 0.2-7.5-10.5 3.3-5.4 1.1-11.8 2-6 0.2zM45.8 111.2l-2.9 0.5-2.9 0.4 6.3-1.4zM46.6 110.2l-5.1 0.9-4.1 0.5 9.5-1.9z","M24.9 168l10.5-0.3 7.1-1-4.6 7.6-3.5 4.9-11-4.7-2.5-0.6-3.4 5.1 2.2 1.1 8.3 7.2-2.9 2.9-19 15 16.1-11.2-18.6 13.3 16.1-10.4 9.7-7.7-5.3 4.8-4.3 3.2-16.2 10.4 0.6 1.4 3.2-1.8 16-7.1 9.8-6.3 0.5 0.3 8.4-8.8-0.4-0.1 5-6.8 9.2-15.8-2.9-1.2 0.3-4.4-5.4 0.7 5.4-1.8 0.2-2.6-2.3 0.3-7.9 2.7-10.3 1.7 2.9-4.9-8.8-4.4-3.7 5.4-4.7 8.6-15.9 19.5 1 1.1 12.8-11.4 6.2-6.3-4.6 5.1-10.1 9.2 13.1-11.4-1.3 1.3-15.7 13.9 0.4 0.4 1.7-1.4 10.8-7.3 6-5.2zM44 164.1l-2.5 0.3-1.2 0.1 4.1-0.7zM31.6 183.3l-2-1.7 0-0.1 2.2 1.6z"],b:[3,0,60,209]},chaud: {l:["M44.5 3.3l0.8 1.4 0.5 1.8 1.7 1.8 1 3.4 0.7 0.4 7.5-6.7-1.5-0.9-1.5-1.9-3.2-1.5-2.9-2.8-4.3 3.9zM34 8.8l0.8 3.5 1.6 1.9 0.4 1.8 1.3 2.1 7.8-6.1-1.4-2-3.1-1.8-2.8-3.1-1.6-0.8-4.2 3.3zM13.7 6l1.4 8.4 2.3 4 0.7 2.1 1.6 8.5-0.7 6.2 1.2 4.3 0.9 6.7 1.3 4.1-1 5.5 0.2 2.5 2.1-0.3-0.5-12.1 1.9 11.9 11.7-1.6-0.1-1.1-1.3-2.8 0.4-3.8-0.9-4.2 0.2-4.6-2.1-6.8 1.5 0.8 1.4 2.1 0.9 0.5 2.4 0.2 2.2 1.2 2.5 0.6 1.1 0.6 1.6 2.3 2.9 2.2 3.5-8.3-15.3-7.3 16 5.8 3-7.1-1.3-0.5-2.3 0.5-2.2-1.1-2.7-0.3-2.1-1.9-2.7-0.5-2.1-1.4-3.9 0.3-2.4-0.5-2.5 0.5-2-1.1-1-4.3 0.7-4.6-0.8-3.8 0.2-3.4-0.4-1.2-0.8-1-14.3 2.6z","M17.9 76.1l2.9 1.5 1.6 0.4 3.5-0 3.8 0.5 1.4-0.2-0 4.4-2.1 0.1-6.4 1.9-4-0.4-3.5 0.6-2.9-1-1.1 0.3 0.6 10.8 2.3-0.1 3.2 0.6 1.9-0.2 4-1.3 10.4 0.4 1.3 8.3-1 6.7 0.9 4.4 11.1-1.6-1.5-13.3 2.9 13.1 2.5-0.3-0.4-2.8-1.7-3.5-0.1-4.5-1.1-4.8 0.1-1.3 1.9-0 6.4-1.3 3.9 1 4.5 0.1 1.1 0.4-0.2-2.9-17.5 0.3 0.1-0.4 17.3-1.3-0.9-12.2-1.1-0.2-4.4 2-3.8 0.1-4.1 0.9-4.6-0.7-1.2-2.8 3.9 1.1 5.3-1.4 3.1-0.2 2.6-1.1 1 0.1 1 0.6-0.5-5.6-14.9 0.6 14.7-2-0.7-8.6-1.9 1.5-2.6 0.2-3.1 1.4-5.2-0.1-3.6 0.4-0.8-0.2 0.3-1.6-0.4-3.5 0.7-2.9-0.2-1.1-15.7 2.1 1.6 7.2 1 2-3.8 0.1-3.5 0.9-4.4-0.9-2.1 0.3 0.2 9.6z","M43.3 114.3l0.6 3 2.2 2.8 0.4 2 0.9 1.6 0.8 0.5 0.5 1.8 8.7-7-0.8-0.5-1.6-2.1-2.7-1.3-2.4-2.7-1.5-1.1-1.1-0.2zM31.6 120.7l0.7 1.7 0.2 2.1 2 3 0.5 3.1 1.3 1.3 9.1-6.4-3-2.3-2.3-2.9-2.7-1.5-1.5-2.3-5.1 3.6zM10.5 120.4l-0.2 4.1 2.9 6.6 0.6 4.9 1.3 4.7 0 2.3-1.1 4.5 0.9 7.1 0.2 5.1 1.5 4.7 0.1 2.3-0.9 4.2 0 3.3-0.3 1.3 3.2-0.3-0.3-18.3-0.8-14.2 2.7 32.4 12.7-1-0.2-1.3-1.7-3.1 0.2-4.1-0.9-4.7 0.7-5.1-1.1-6.4 2.8 1.7 3.8 0.4 2.1 2.2 3.4 2.6 1.7 2.5 1 0.5 2.2 0 0.6 0.4 1.4-2.7-4-3.4 4.8 1.8 6.4-13-2.6-0.6-2.8 0.1-2.3-1.6-2.9-0.7-2.3-2.2-2.8-0.6-2.4-1.3-4.4 0.4-2.5-0.8-2.7 0.2-0.9-0.7-1.3-5.2 0.8-4.9-0.5-4.3 0.9-3.8-0.1-1.4-0.8-1.1-16.5 2.1z","M17 196.8l3 0.3 5.7-0.5 5 2 0.8 4.4-7.2 1-4.6 1.6-4.2-0.3-3.6 0.6-2.6-1.2 0.4 12.4 2.5-0.9 3.6 0.1 4.2-0.9 2.3 0.2 4.8 1.6 7.3 0.3-0.3 5.6 0.4 5.2-0.9 4.7 0.3 2 1.5 2.9 5.9-0.8-1.7-19.6 0.4-0.1 2.9 19.5 7.8-0.9-0.1-3.1-1.3-4.1 0.2-7.7-0.8-4.6 6.4-0 6.7 1.6 3.5-1.1 2.6-0-0.7-12.2-20.4 0.9-0.1-0.2 20.4-2.3-0.2-3.9-2.6-0.1-5.5 2.1-4.5 0.2-4.7 1.2-3.3-0.5-0.1-1.6-1.2-3.1 0.8-0.2 4.1 0.7 4-0.1 5.5 1.3 4-1.5 0.9-0-0.1-1.5-12.4-0.2 12.3-1.3-0.9-13.6-3.6 0.6-3.1 1.6-3.7-0.2-3.9 0.9-4.3-1 0.5-3.4-0.8-3.5 0.2-2.6-17.4 2-0 1.2 1.7 2.9 1.1 5.5-6.2 1.6-3.7-0.8-3.1 0.4-2.3-1.2 0.1 12.9z"],b:[9,-2,68,238]},ici: {l:["M62.9 7.9l1.4 4.6 2.2 3.9 1.7 4.4 14.6-11.8-4.2-2.3-3.1-3.2-4.2-2.4-3.3-3-7.5 6 1 2.1zM45.2 16.1l2 4.2 0.3 2.5 2.3 3.9 0.5 2.4 14.8-10.3-3.2-3.4-5.6-4.3-5.1-4.8-7.5 5.3zM15.3 21.5l-0.2 5.4 2.9 10.2 0.8 5.3 1.6 4.9-0.1 5.2-0.9 5.4 0.2 10.8 0.2 5.4 1.4 5.3-0 10.9 12.8-1.1-0.1-16.3 2.7 16.1 11.4-1-0.6-5.4 0.3-5.4-1.3-5.3-0.4-5.4-2.8-10.6-0.2-2.4 3.7 1.7 4.1 4.7 8.1 4.7 3 0.8 4.9 4.2 6-12.2-21.7-12.3 23 9.7 6.1-12.6-3-0.9-2.5-1.9-9.1-2.8-3.4-0.1-2.9-1.2-6.8-1.7-2.4-1.2-2.7-0.4-2.4-1.4-3.7-0.2 0.2-6.9-1.2-5.1-0.5-5.3-2-10.4-24.3 3.1z","M3.6 99.1l4.8 4.8 1.8 1.2 1.6 1.7 1 2.3 1.5 1.7 1.3 3 1.9 1.1 1.4 1.6 2.7 3.6 1.8 4.4 1.6 1.4 15.7-16.8-8-7.3 9.8 5.4 1.9-2-4.1-2-1.4-1.7-1.9-1.1-3.2-3-2.2-0.8-2.3-1.8-5.3-1.4-4.3-1.6-1.6-1.5-6.2-2.9zM17.2 171.5l13.5-5 3.6-0.5 6.1-1.9 5-4.5 2.8-3.4 6.1-6 5.5-7 7.7-6.3 10.1-18.4 2-4.5 3.2-9.7 2.2-4.4-1.2-0.9-21.8 32.8 21.3-33.1-2.8-2-3.2 3.7-3.7 3.4-6 7.8-7.2 6.9-6 6.4-3.1 1-4 1.9-7.1 5-3.9 2-3.5 2.4-4.8 4.4-1.1-0.5-6.8 2.5-7.3 0.6-7 1.6-3.8 0 8.8 29.5z","M35.4 170.6l0.1 9-0.9 2.9-0.3 3 0.6 5.4 1.5 5.7-0.4 10.7 0.9 2.9 7.4 1.5 6.8-14.9-5.9 15.1 0.4 0.1 9.2-14.4 0.5-2.6 1.4-2.7 1.3-6 1.6-2.8 0.7-2.9 1.6-2.7 2.5-8.7-29.7-4.8-0.1 3zM30.8 220.3l-1.5 8.4 18.8 2.7-0-2.1 0.5-2.1-0.2-2.2 0.6-2.1z"],b:[2,-2,85,231]},don: {l:["M75.3 18.7l0.6 2.8 2.5 4.7 1.7 5.4 19.3-15.1-6.9-4.5-4.1-3.5-6.9-4.7-9.5 7.4zM54.2 27.9l2.9 7.8 1.5 5.4 20-13.5-6.1-5.6-4.6-3.3-6-5.7-10.4 7 1.2 2.4zM16.1 24.6l3.1 18.5 0.8 12.5 1.3 5.8-0 6.1 1.1 12.7-0.6 6.4-0.7 19.2 0.7 6.3 11.3-0.7-5.2-5.7 5-8.1-6.1-6.6 5-8-6-6.6 6.8 6.5-4.1 7.9 6.9 6.5-4.2 7.9 6.2 5.9 19.9-1.4-0.3-6.3-1-6.3-0.1-6.4-1.1-9.7-1.7 3.3 1.5-4.5-0.7-6.3 5.7 4.9 1.2-3.5 4.6 0.1 1.5-4.8 2.2 3.6-2 4.1-5-0.9-1.1 2.2 4.5 2.3 6.1 4.2 2.9 2.4 2.7 2.9 18.9-37.1-10.6-3.6-3.8-0.6-3.5-1.3-3.8-0.6-7.4-3.1-4-0.9-2.9-1.4-9.7-1.6-0.5-7.3 0.2-6.3-1.5-18.7-35.2 3.8 0.9 6.2zM28.1 32.4l-5.7-1.1 3.2-2.6 5.1 1.6-0.2 5.9 5.1 1.6-0.2 5.9 5.1 1.7-5.7-1.2-0.5-5.3-5.7-1.1z","M97.7 38.2l2.7 4.6 3.3 3.8 3.6 3.3 3.8 7.5 3.2 3.5 4.2 5.9 23.8-25.4-6.8-3.2-10.6-7.4-3.1-1.3-5-1.3-4.8-1.7-4.3-2.2-2.5-0.8-9.2 13zM104.2 121l11.2-3.6 7.1-3.7 13.9-5.7 16.2-14.3 14.5-14.8 4.7-11.7 5-9.6 4.5-9.9 5.1-9.5-6.3-4.4-4.2 3.6-7.3 8-7.8 7.6-7.2 8.1-3.2 2.5-6.7 4.2-8.5 4.5-7.8 5.3-5.9 3.3-6.5 1.4 2.1 6.1-5.4 3.7 2.3 6.7-4-1.6-1.4-6.3 6.1-3.4-1.1-5-7.9 2.3-11.7 1.8z","M209.4 -4.5l-0.8 5 0.9 10.4 0.1 10.2-0.5 8.9 1.7 14.2 1.4 4.9 1.1 14.1 17.3 3.7 1.8-4.2 8.1-12 3.2-3.9 6.7-12.8 1.2-5.3 2-4.8 1.2-4.9 2.4-4.7 5.9-14.3 1-5-54.2-9.7zM201.2 83.6l-2.6 10.6 35.5 5.7 0.1-3.6 0.7-3.6 0-3.7 0.8-3.5-34-5.6z"],b:[13,-15,264,121]},ban: {l:["M89.2 4.6l-0.1 1.8 0.5 3.1 1.4 2.5 0.6 6.4 1.8 3.9 19.7-15.1-4.1-3.9-2.3-1.7-1.7-0.4-2.5-1.6-2.8-3.1-2.5-1.5-9 6.8zM67.6 14.3l0.2 4.8 0.7 1.1 0.7 2.9-0 3.3 0.6 2.9 1.1 2.5-0.1 1.8-1.1-0.7-1.6-3.7-1.1-1.2-15.2 12.1-30.3-0.2 0.4 1.9-2.2 7.2-0.1 5.4-1.4 5.7 0.2 2.9 1.3 5.8-1.5 10.7-0.9 3.1-3.8 6.8-1.3 4-1.8 8.6-2.8 8-1.1 7.8-0.9 3.1-2.9 4.3 1.6 0.7 12.9-30.3 6.5-17.6-1.7 6.3-4.1 11.6-12.7 30.4 0.8 0.4 17-33.3-5.4 12-8.9 18 9.6-17.6 9.8-19.3 3.9-9.9-1.9 6.5-4.9 11.2-17.5 33.1 2 0.9 11.8-16.2-10.9 16.6 2.3 1.1 2.3-4.2 4.8-5.2 3.7-7.2 5.7-7.2 4.7-8 8.7-11 7.3-15.5 0.6-7.7 1.6-7.1-0.6-6.3 0.3-2.8 0.9-2.2 1.3 2.7 3.7 4 2.1 5.9 3 5.7 1.1 3.2 0.8 7.4 1.1 3 3.4 5.8 2.9 7.4 4.5 6.7 1.8 3.7 1.7 8.2 2.6 6.5 1.7 8 6.4-4.6-12.8-32.8 11 20.9 5.4 9.4 10.4-7.4-4.5-9.9-7.1-13.8 15.2 21.1 5.2-3.7-5.1-9.4-7.9-13.3 4.2 5.2-14.4-22 28.1 36 6.5-4.7-0.4-2.1-1.4-2-4.9-4.1-4.4-5.9-6.5-5.2-4.4-7-5.4-5.7-3.1-6.5-1.9-2.6-2.6-2.2-2.2-2.6-1.7-2.8-2.3-2.4-5.8-3.5-3.9-4.3-2.3-1.3 19.9-14-1.5-0.6-2.5-3.2-5-3.1-2.2-1.8-0.7-1.2-1.1-0.8-0.8-1.1-1.4-0.7z","M114.2 25.5l3.1 2 1.3 2.7 1.5 2.2 1.3 3.6 2.5 1.9 1.3 2.2 1.8 1.8 0.8 4 2.1 3.1 5.3-5.2-8.1-12.5 8.1 8.5-3.7-5.9 7.3 6.5 6.8-6.6-4.8-5.1-6-5.6 12.9 8.7-9-8.8 11.1 6.7 3.5-3.3-0.9-0.9-2.4-0.4-1.9-1.5-2.8-1.1-3.1-3-2.5-1.6-2.1-1.9-3.3-0.7-2.8-1.2-3.4-0.2-2.4-1.2-2.5-0.5-1.7-1.7-9.8 12.3zM114.1 96.8l8.5-2.9 7.9-3.5 11.6-4.3 4.9-3.1 11.5-9.1 2.1-2.2 5.5-7.3 8.5-9 2-2.8 11.6-17.7 1.4-3 2.9-7.9 1.7-3.4-1.8-1.2-15.4 20.4-10.8 12.2-6.2 5.6 7.9-8 4.2-4.8 2.9-3.5-7.3 8.1-6.1 5.8-8.5 7-6.4 4.6 10.4-8.4 10.1-9.5 8.6-9.9 15.9-20.1-0.6-0.4-19.9 21.4 9.1-10.1-9.7 9.7 19.9-21.4-0.8-0.6-2.5 3-4 3.7-6.1 7.4-2.5 2.4-8.2 6.4-4.4 4.1-2.1 1.5-7 3.7-5.9 4.6-6.2 3.5-5.2 4.2-1.8 1-10.7 3.8-6.4-0-5.9 1.1-5.2 0 5.2 31.3z","M226 -20l-0.5 3.1-0.2 7.1-1.9 6.6-0.7 6.8-0.9 2.9-2.9 5-0.6 2.9-0.4 6.3-1 6.2 1.1 6.6-0.2 2.9-1.6 4.7-0.5 4.1-0.7 1.4 2.7 1 7-24.5-5.5 25 2.8 1 17.5-36.9-6.8 17-9.1 20.5 4 1.4 16.2-21.3 9.4-13.1-6.5 10.7-9.9 14.1 15.3-18.8-9.4 13.4-12.6 15.9 1.5 0.5 0.9-1.3 0.4-1.7 1.1-1.9 4.8-3.6 3.9-4.7 6.2-4.4 2.4-2.5 1.7-2.8 4.9-5 1.6-2.7 2.2-5.9 4.1-6 2.7-6.6 5.1-5.6 3-5.6 4.2-4.2 0.9-1.9 0.1-1.7-50.7-15.6-2.2 6zM199.9 63.3l-1.4 1.9-0.9 2-0 1.1-2.5 3.8-1.3 4.1 32.9 9.6 0.5-3.3 1.8-2.8 0.9-4.3 1.7-4-31.4-9.1z"],b:[3,-31,282,130]},kira: {l:["M10.3 45.1l29.8-1.8 1.7 10.5-9.9 4.6-28.8 15.1 0.7 6.7 14.1-1.3 15.9-2 14.9-3 7.6 17 7 14.1 1.2-0.5 0.7-37.2 7.6-4.1 28.6-17.5-0.2-1.5-36.9 3.4-0.8-5.3-1.4-5.8 14.2-8.9 13.3-9.4 3.5-2.6-0.2-1-25.3 0.9-6.9 0.7-5.4 1.1-6.4-16.7-9.9 4 0.3 18.4-17.6 8.8-11.9 6.5z","M126.8 19.7l10.3 3.9 8.2 2.3 4.4 0.4 4.5-0.3 4.9-1.2 10.6-4.1 14.1-6.2 0.1-1-10.6-3.3-9.5-2.4-6.8-0.8-3.8-0-8.6 1.5-16.4 5zM109.5 44.9l15.3 3.8 8.9 1.7 9.2 0.6 5.9-0.6 6.5-1.3 13.6-3.9 7.8-2.9-5.7 7-9 10.1-13.3 12.2-9.3 7-8 5.3-11.9 7.3-16.6 9.3 20.6-2.6 11.5-2.4 14.9-5.7 7.4-3.9 7.2-4.7 4.4-3.9 4.2-4.7 5.1-8.1 4.4-11 3.7-11.5-4.2-1.7 5-1.9 0.1-0.9-17-3.6-12.6-2-5.9-0.3-8.4 0.3-12.5 2-20 4.7z","M217 55.3l0.6 3.6 2 13.3 0.9-0.3-0.8-17.3zM190.8 57.8l1.3 4.9 2.8 12.2 0.9-0.3-2.2-17.7zM255.5 56l-16.9 18-12.9 10.4-5.6 3.6-6.9 3.7-24.9 11.3 21.5-1.5 7.4-1.2 11.7-3 7.4-3.2 3.7-2.3 5.3-4.4 5.1-6.3 5.4-9.5 5.9-12.6z"],b:[3,1,262,105]}};
const clamp = x => Math.max(0, Math.min(1, x)), out = x => 1 - (1 - clamp(x)) ** 3, mix = (a, b, x) => a + (b - a) * x;
const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
const svg = (attrs, inner) => { const s = document.createElementNS(NS, 'svg'); for (const k in attrs) s.setAttribute(k, attrs[k]); s.innerHTML = inner; return s; };
const div = (c, ...kids) => { const d = document.createElement('div'); d.className = c; d.append(...kids); return d; };
const img = src => { const i = new Image(); i.src = src; i.alt = ''; i.decoding = 'async'; return i; };

// Un trait de plume de A à B : w0 à l'attaque, w1 à la sortie, bords irréguliers.
function plume(r, x0, y0, x1, y1, w0, w1, n = 7, rough = .3) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = [], b = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = mix(w0, w1, t) / 2, k = 1 + (r() - .5) * rough * 2, m = 1 + (r() - .5) * rough * 2;
    a.push(`${(x0 + dx * t + nx * w * k).toFixed(1)} ${(y0 + dy * t + ny * w * k).toFixed(1)}`); b.unshift(`${(x0 + dx * t - nx * w * m).toFixed(1)} ${(y0 + dy * t - ny * w * m).toFixed(1)}`);
  }
  return `M${a.join('L')}L${b.join('L')}Z`;
}
// Lignes de vitesse au pinceau : par paquets inégaux, certaines fendues par un poil sec.
function rayons(r, n, rx, ry, far, fat) {
  let d = '', a = r() * 6;
  for (let i = 0; i < n; i++) {
    a += TAU / n * (r() < .3 ? .35 : r() < .25 ? 2.1 : 1) * (.7 + r() * .6);
    const c = Math.cos(a), s = Math.sin(a), k = 1 + r() * r() * .75, w = fat * (.25 + r() * r() * 1.7);
    d += plume(r, c * far, s * far, c * rx * k, s * ry * k, w, .25);
    if (w > fat * .9) d += plume(r, Math.cos(a + .022) * far, Math.sin(a + .022) * far, c * rx * (k + .3) + 3, s * ry * (k + .3), w * .2, .2);
  }
  return d;
}

/* ---------- La page : une grande case à fond perdu, la gouttière, la dernière case ---------- */
function make() {
  const r = dice(23), line = (y0, y1, w) => plume(r, -6, y0, 396, y1, w, w * .8, 18, .16);
  const speed = svg({ viewBox: '-195 -390 390 844', class: 'speed' }, [[30, 214, 262, 15], [36, 200, 214, 19], [44, 188, 176, 24]].map(([n, x, y, w], i) => `<path class="l${i + 1}" fill="${K}" d="${rayons(r, n, x, y, 500, w)}"/>`).join('') + `<path class="l4" fill="#fff" d="${rayons(r, 30, 186, 150, 500, 12)}"/>`);
  const marge = svg({ viewBox: '0 0 390 844', class: 'marge' }, `<path d="M-6 751L396 735V745L-6 761Z" fill="#fff"/><path d="${line(750, 734, 3.6)}${line(762, 746, 3)}" fill="${K}"/>`);
  const emo = document.createElement('span'), say = document.createElement('p'); emo.className = 'memo'; say.id = 'say';
  const ar = document.querySelector('#arrow svg');
  if (ar && !ar.querySelector('.encre')) { // la flèche : un versant à l'ombre, haché
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'encre'); let d = '';
    for (let i = 0; i < 11; i++) { const y = 33 + i * 5.6, x = 50 + (y - 4) * .4222 - 1; d += plume(r, x, y, mix(x, 51, .5 + r() * .38), y + 6 + r() * 3, 2.5, .3, 4, .25); }
    g.innerHTML = `<path d="${d}M49.3 14L50.7 14 50.5 72 49.5 72Z"/>`; ar.append(g);
  }
  return div('manga', div('vue', div('planche', div('case', img('app/manga-rue.webp'), speed), marge, div('panneau', img('app/manga-panneau.webp'), emo))), say);
}
const mot = (k, pad = 6) => { const { l, b } = MOTS[k], w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2; return svg({ viewBox: `${b[0] - pad} ${b[1] - pad} ${w} ${h}`, class: 'mot ' + k }, ['bord', 'papier', 'trait'].map(c => `<g class="${c}">${l.map(d => `<path d="${d}"/>`).join('')}</g>`).join('')); };
function quest(deco, d, e, here) {
  const $1 = c => deco.querySelector(c), step = (n, k, v) => { if (n[k] !== v) n[k] = v; };
  const near = clamp(1 - (d - 30) / 600), pas = clamp(1 - Math.log2(Math.max(d, 12) / 12) / Math.log2(1000 / 12));
  ['l1', 'l2', 'l3'].forEach((c, i) => step($1('.' + c).style, 'opacity', near * 3 - i > .5 ? '1' : '0'));
  step($1('.l4').style, 'opacity', d < 55 ? '1' : '0');
  // On avance dans la rue : le décor grandit depuis le point de fuite, le panneau un peu plus vite.
  $1('.case img').style.transform = `scale(${(1 + pas * .16).toFixed(3)})`;
  $1('.panneau').style.transform = `scale(${(.8 + pas * .32).toFixed(3)})`;
  Emojis.met($1('.memo'), e);
  const k = here ? 'ici' : d < 60 ? 'chaud' : d < 300 ? 'tiede' : 'loin', s = $1('#say');
  if (s.dataset.k !== k) { s.dataset.k = k; s.replaceChildren(mot(k)); }
}

// Entre deux cases du choix : deux filets d'encre et le papier au milieu.
function cut(i) {
  const [a, b] = i % 2 ? [24, 5] : [5, 24], r = dice(31 + i), f = (o, w) => plume(r, -4, a + o, 394, b + o, w, w * .8, 18, .16);
  return ['0 0 390 32', `<path class="p" d="M0 0H390V${b}L0 ${a}Z"/><path d="M-5 ${a - 5}L395 ${b - 5}V${b + 5}L-5 ${a + 5}Z" fill="#fff"/><path d="${f(-5.5, 4)}${f(5.5, 4)}" fill="${K}"/>`];
}
// La lame des passages : un coup de pinceau chargé, du blanc, deux filets.
function lame(w, h) {
  const r = dice(17), v = (x, a, b, n = 26, q = .12) => plume(r, x, -10, x, h + 10, a, b, n, q);
  let sec = ''; for (let i = 0; i < 9; i++) { const y = r() * h, x = w * (.24 + r() * .16); sec += plume(r, x, y, x + r() * 2, y + h * (.08 + r() * .22), 1.3, .2, 4); }
  return svg({ viewBox: `0 0 ${w} ${h}`, width: w, height: h }, `<path d="M${w * .3} 0H${w * .8}V${h}H${w * .3}Z" fill="#fff"/><path d="${v(w * .28, w * .3, w * .22)}${v(w * .76, w * .1, w * .07)}${v(w * .9, 2.5, 1.5)}" fill="${K}"/><path d="${sec}" fill="#fff"/>`);
}

/* ---------- Page de fin : trois cases, trois bruits ---------- */
const P = d => new Path2D(d);
const poly = p => P('M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z');
// Trame à 45 degrés ; k(x, y) = part de noir.
function trame(g, x0, y0, x1, y1, pas, k, c = K) {
  const h = pas / 2; g.fillStyle = c; g.beginPath();
  for (let j = Math.floor(y0 / h); j <= y1 / h; j++) for (let i = Math.floor(x0 / pas); i <= x1 / pas; i++) { const x = i * pas + (j & 1 ? h : 0), y = j * h, v = k(x, y); if (v > .02) { const q = Math.sqrt(v * pas * h / Math.PI); g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } }
  g.fill();
}
const cadre = (g, p, w, r) => { g.fillStyle = K; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], l = Math.hypot(u - x, v - y), e = 1.5 / l; g.fill(P(plume(r, x - (u - x) * e, y - (v - y) * e, u + (u - x) * e, v + (v - y) * e, w, w * .8, 12, .14))); }); };
const eclat = (r, n, rx, ry, lo, hi) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i + (r() - .5) * .7) / n * Math.PI, z = i % 2 ? lo * (.9 + r() * .2) : 1 + r() * r() * hi; p.push([Math.cos(a) * rx * z, Math.sin(a) * ry * z]); } return poly(p); };
const etoile = (x, y, a, b) => P(`M${x} ${y - a}Q${x + b * .16} ${y - b * .16} ${x + b} ${y}Q${x + b * .16} ${y + b * .16} ${x} ${y + a}Q${x - b * .16} ${y + b * .16} ${x - b} ${y}Q${x - b * .16} ${y - b * .16} ${x} ${y - a}Z`);
const FX = [
  (g, r, w, h, x, y) => { // ドン : le sol encaisse
    const sol = y + 40; g.fillStyle = K;
    for (let i = 0; i < 34; i++) { const u = x + (r() - .5) * 150, z = Math.abs(u - x) / 75; if (z < .52) continue; g.fill(P(plume(r, u, -8, u + (r() - .5) * 2, sol - 20 - r() * 90 * z, 1 + r() * r() * 7, .3))); }
    trame(g, 0, sol - 6, w, h, 5, (a, b) => clamp((b - sol) / 90) * .55 + .06);
    g.fill(P(plume(r, -5, sol + 2, w + 5, sol - 3, 3.2, 2.2, 16)));
    for (let i = 0; i < 11; i++) { // fissures
      const a = -.12 + i / 10 * 3.38, L = 60 + r() * 150; let px = x + Math.cos(a) * 26, py = sol + 7 + Math.sin(a) * 5, W = 9 - Math.abs(i - 5) * .5;
      for (let k = 0; k < 6; k++) { const b = a + (k % 2 ? .5 : -.5) * (.6 + r() * .6), l = L / 6, qx = px + Math.cos(b) * l, qy = py + Math.sin(b) * l * .5; g.fill(P(plume(r, px, py, qx, qy, W, W * .72, 3, .2))); if (k === 2) g.fill(P(plume(r, px, py, px + Math.cos(b + 1) * l * 1.2, py + Math.sin(b + 1) * l * .6, W * .5, .3, 3))); px = qx; py = qy; W *= .72; }
    }
    g.beginPath(); g.ellipse(x, sol + 5, 50, 11, 0, 0, TAU); g.fill();
    for (let i = 0; i < 17; i++) { // gravats : trois faces, une à l'ombre
      const a = -Math.PI * (.04 + r() * .92), R = 62 + r() * 66, X = x + Math.cos(a) * R * 1.15, Y = sol + Math.sin(a) * R * .9, z = 3 + r() * r() * 11, t = r() * 6, c = [0, 1, 2, 3, 4].map(k => { const q = t + k / 5 * TAU, m = z * (.75 + r() * .5); return [X + Math.cos(q) * m, Y + Math.sin(q) * m]; });
      const p = poly(c); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(p); g.lineWidth = 2.2; g.strokeStyle = K; g.stroke(p); g.fillStyle = '#fff'; g.fill(p); g.fillStyle = K; if (z > 4.5) g.fill(poly([c[0], c[1], c[2], [X, Y]]));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { // poussière
      const X = x + s * (50 + i * 17), Y = sol + 3 - (i % 2) * 7, q = 15 - i * 1.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, q, 0, TAU); g.fill(); g.strokeStyle = K; g.lineWidth = 2.2; g.beginPath(); g.arc(X, Y, q, s > 0 ? -2.7 : -2.2, s > 0 ? -.4 : .1); g.stroke(); g.lineWidth = 1.1; g.beginPath(); g.arc(X - s * 2, Y + 2, q * .55, -2.4, -.8); g.stroke();
    }
  },
  (g, r, w, h, x, y, spot) => { // バン : l'air explose
    g.save(); g.translate(x, y); g.fillStyle = K; g.fill(P(rayons(r, 74, 104, 84, 460, 20)));
    const b = dice(6), e = eclat(b, 17, 84, 76, .66, .5); g.lineJoin = 'miter'; g.miterLimit = 9; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(e); g.strokeStyle = K; g.lineWidth = 4; g.stroke(e); g.fillStyle = spot; g.fill(e);
    g.save(); g.clip(e); trame(g, -140, -130, 140, 130, 5, (a, c) => clamp((Math.hypot(a, c) - 52) / 60) * .6); g.restore();
    const f = eclat(b, 13, 62, 56, .7, .22); g.fillStyle = '#fff'; g.fill(f); g.lineWidth = 2.2; g.strokeStyle = K; g.stroke(f);
    for (let i = 0; i < 26; i++) { const a = r() * TAU, R = 112 + r() * 70, z = 2 + r() * r() * 7; g.fillStyle = K; const c = [0, 1, 2].map(k => [Math.cos(a) * R + Math.cos(a + k * 2.1) * z * (k ? 1 : 2.6), Math.sin(a) * R * .85 + Math.sin(a + k * 2.1) * z * (k ? 1 : 2.6)]), p = poly(c); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(p); g.fill(p); }
    g.restore();
  },
  (g, r, w, h, x, y, spot) => { // キラッ : l'éclat dans le noir
    g.fillStyle = K; g.fillRect(-10, -20, w + 20, h + 40);
    trame(g, -10, -20, w + 10, h + 20, 6, (a, b) => clamp(1 - Math.hypot(a - x, (b - y) * 1.2) / 190) * .62, '#fff');
    g.save(); g.translate(x, y); g.fillStyle = '#fff';
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + r() * .06, L = i % 8 === 0 ? 260 : 74 + r() * r() * 120; g.fill(P(plume(r, Math.cos(a) * 40, Math.sin(a) * 40, Math.cos(a) * L, Math.sin(a) * L * .9, i % 8 ? 2.6 : 6, .2, 5, .15))); }
    g.beginPath(); g.arc(0, 0, 53, 0, TAU); g.fill(); g.strokeStyle = K; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, 48.5, 0, TAU); g.stroke(); g.restore();
    [[x + 62, y - 50, 27, 16], [x - 66, y + 40, 17, 10], [w - 40, h - 34, 34, 20], [w - 86, h - 22, 14, 8], [x + 96, y + 18, 12, 7], [x - 62, y - 58, 11, 6], [w - 26, 30, 15, 9]].forEach(([a, b, c, d]) => { const e = etoile(a, b, c, d); g.strokeStyle = K; g.lineWidth = 6; g.stroke(e); g.fillStyle = '#fff'; g.fill(e); });
  }
];
const NOM = ['don', 'ban', 'kira'];
const SORTE = [0, [1], [0, 1], [0, 1, 2], [0, 1, 0, 2], [0, 1, 2, 0, 1]]; // un seul lieu : l'explosion remplit la page
let page = null;
function prepare(g, w, h, o, T) {
  const z = g.canvas.width / w, css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim(), r = dice(63);
  const top = 100 + o.plus, bas = h - 20, N = o.trio.length, H = (bas - top) / N, X = 10, G = 4.5, edge = [[0, 0], [13, -11], [-11, 13], [13, -11], [-11, 13]].slice(0, N).concat([[0, 0]]).map(([a, b], i) => [top + H * i + a, top + H * i + b]);
  const at = (e, x) => mix(e[0], e[1], x / w);
  const cases = o.trio.map((_, i) => i).map(i => { const a = edge[i], b = edge[i + 1], p = i ? G : 0, q = i < N - 1 ? G : 0; return [[X, at(a, X) + p], [w - X, at(a, w - X) + p], [w - X, at(b, w - X) - q], [X, at(b, X) - q]]; });
  const sheet = f => { const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = Math.ceil((H + 60) * z); const k = c.getContext('2d'); k.scale(z, z); k.lineJoin = 'round'; f(k); return c; };
  return { o, z, H, spot: v('--go'), ink: v('--menuink'), paper: v('--menu'), list: o.trio.map((p, i) => {
    const n = SORTE[N][i];
    const y0 = top + H * i - 30, y = 30 + H * (H < 200 ? .34 : .4), x = 98, box = poly(cases[i].map(([a, b]) => [a, b - y0]));
    const fx = sheet(k => { k.translate(0, 30); FX[n](k, r, w, H, x, y - 30, v('--go')); });
    const cad = sheet(k => cadre(k, cases[i].map(([a, b]) => [a, b - y0]), 4, r));
    // Le nom, dans son cartouche : deux lignes au plus.
    const nom = sheet(k => {
      let s = 21, L; do { k.font = `800 ${s}px ${T.SYS}`; L = T.wrap(k, p.name, w - 150); } while ((L.length > 2 || L.some(l => k.measureText(l).width > w - 150)) && --s > 13);
      const W1 = Math.max(...L.map(l => k.measureText(l).width)); k.font = `400 16px ${T.SYS}`; const W2 = p.desc ? k.measureText(p.desc).width : 0, W = Math.max(W1, W2) + 24, hh = L.length * s * 1.18 + (p.desc ? 20 : 0) + 15, bx = 20, by = at(edge[i + 1], 80) - y0 - hh - 13 + (i < N - 1 ? 6 : 0);
      const c = [[bx, by + 1], [bx + W, by - 1], [bx + W + 1, by + hh], [bx - 1, by + hh + 1]]; k.fillStyle = K; k.fill(poly(c.map(([a, b]) => [a + 4, b + 4]))); k.fillStyle = '#fff'; k.fill(poly(c)); cadre(k, c, 2.8, r);
      k.fillStyle = K; k.textBaseline = 'alphabetic'; k.font = `800 ${s}px ${T.SYS}`; L.forEach((l, j) => k.fillText(l, bx + 12, by + 7 + s * (.9 + j * 1.18))); if (p.desc) { k.font = `400 16px ${T.SYS}`; k.fillText(p.desc, bx + 12, by + hh - 12); }
    });
    return { box, y0, x, y, fx, cad, nom, n, mot: MOTS[NOM[n]].l.map(P), b: MOTS[NOM[n]].b };
  }) };
}
function fin(g, w, h, t, o, T) {
  if (!page || page.o !== o) page = prepare(g, w, h, o, T);
  const HIT = Fete.coups(o.trio.length), Q = Math.min(1, page.H / 225), { H, list, ink, paper, spot } = page, seen = HIT.filter(x => t >= x).length;
  g.globalAlpha = 1; g.fillStyle = paper; g.fillRect(0, 0, w, h);
  g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `400 ${21 * o.ech}px KManga, sans-serif`; g.fillText(`${o.score - o.trio.length + seen} / ${o.total}`, 20, 76 + o.plus);
  const put = (c, q) => g.drawImage(c, 0, q.y0, w, c.height / page.z);
  list.forEach((q, rang) => {
    const i = q.n, s = t - HIT[rang], on = s > 0, sh = on ? Math.sin(s * 62) * 6 * (1 - clamp(s / .24)) : 0;
    g.save(); g.translate(0, sh);
    g.save(); g.translate(0, q.y0); g.clip(q.box); g.fillStyle = i === 2 && on ? K : '#fff'; g.fillRect(0, 0, w, H + 60); g.translate(0, -q.y0);
    const cy = q.y0 + q.y;
    if (on) { const k = mix(1.35, 1, out(s / .16)); g.save(); g.translate(q.x, cy); g.scale(k, k); g.translate(-q.x, -cy); put(q.fx, q); g.restore(); }
    // L'emoji tombe, saute, puis brille.
    const a = clamp((s + .2) / .2), zoom = i === 0 ? 1 : on ? mix([0, 1.5, 1.3][i], 1, out(s / .22)) : .86, fall = i === 0 ? (1 - a * a) * -190 : 0, sq = i === 0 && on ? 1 - .28 * Math.sin(clamp(s / .2) * Math.PI) : 1;
    g.save(); g.translate(q.x, cy + fall + 34 * Q); g.scale(zoom * (2 - sq), zoom * sq); T.emoji(g, o.trio[rang].emoji, 0, -34 * Q, 72 * Q, i === 0 ? clamp((s + .22) / .05) : on ? 1 : clamp((t - .3) / .2)); g.restore();
    g.restore();
    put(q.cad, q); put(q.nom, q);
    if (s > -.14) { // le bruit frappe la page et sort de sa case
      const k = clamp((s + .14) / .14) ** 3, Z = mix(2.7, 1, k) * (on ? 1 + .07 * Math.sin(clamp(s / .16) * Math.PI) : 1), [x0, y0, x1, y1] = q.b, z = (w - 188) * Q / (x1 - x0) * Z * .97;
      g.save(); g.globalAlpha = k; g.translate(w - 13 - (w - 188) * Q / 2, cy - 14 * Q + [4, 0, 2][i]); g.scale(z, z); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); g.lineJoin = i === 1 ? 'miter' : 'round'; g.miterLimit = 3;
      const neg = i > 0; [[17, '#fff'], [9.5, neg ? K : '#fff']].forEach(([lw, c]) => { g.strokeStyle = c; g.lineWidth = lw; q.mot.forEach(m => g.stroke(m)); });
      if (neg) { g.fillStyle = K; g.save(); g.translate(4.5, 5); q.mot.forEach(m => g.fill(m)); g.restore(); }
      g.fillStyle = [K, spot, '#fff'][i]; q.mot.forEach(m => g.fill(m));
      g.restore();
    }
    if (list.length > 3) put(q.nom, q); // petites cases : le nom passe devant le bruit
    g.restore();
  });
  g.globalAlpha = 1;
}
/* ---------- La grande fête : une page entière, une case par lieu, et le titre qui frappe la grande case du haut ---------- */
let une = null;
function planche(g, w, h, o, T) {
  const z = g.canvas.width / w, css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim(), r = dice(71), N = o.trio.length, bas = Math.min(292, h * .335), X = 10;
  const sheet = (W, H, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(W * z); c.height = Math.ceil(H * z); const k = c.getContext('2d'); k.scale(z, z); k.lineJoin = 'round'; f(k); return c; };
  const box = [[X, 58], [w - X, 58], [w - X, bas - 12], [X, bas + 8]], cy = (58 + bas) / 2, cx = w / 2, spot = v('--go');
  // La case du haut, avant puis après le choc.
  const haut = choc => sheet(w, bas + 20, k => {
    k.save(); k.clip(poly(box)); k.fillStyle = choc ? '#fff' : K; k.fillRect(0, 0, w, bas + 20);
    if (!choc) { trame(k, 0, 50, w, bas + 20, 6, (a, b) => clamp(1 - Math.hypot(a - cx, (b - cy) * 1.4) / 210) * .6, '#fff'); k.translate(cx, cy); k.fillStyle = '#fff'; k.fill(P(rayons(dice(9), 40, 122, 84, 420, 7))); }
    else { k.translate(cx, cy); k.fillStyle = K; k.fill(P(rayons(dice(12), 84, 172, 104, 460, 19))); }
    k.restore(); cadre(k, box, 4.4, dice(5));
  });
  const L = w - 74, M = bas - 58, e = eclat(dice(4), 19, w * .47, M * .47, .74, .2), cri = sheet(w, bas + 20, k => {
    k.translate(cx, cy - 4); k.lineJoin = 'miter'; k.miterLimit = 6; k.strokeStyle = '#fff'; k.lineWidth = 10; k.stroke(e); k.strokeStyle = K; k.lineWidth = 5; k.stroke(e); k.fillStyle = spot; k.fill(e); k.save(); k.clip(e); trame(k, -w / 2, -M / 2, w / 2, M / 2, 5, (a, b) => clamp((Math.hypot(a, b * 1.7) - w * .27) / 130) * .5); k.restore();
    // Le titre, sur une ou deux lignes, aussi gros que possible.
    const mots = o.titre.toUpperCase(); let s = 58, l; do { k.font = `400 ${s}px KManga, sans-serif`; l = T.wrap(k, mots, L * .84); } while ((l.length > 2 || l.length * s * 1.02 > M * .5 || l.some(x => k.measureText(x).width > L * .84)) && --s > 16);
    k.rotate(-.05); k.textAlign = 'center'; k.textBaseline = 'alphabetic'; k.lineJoin = 'round';
    l.forEach((x, j) => { const y = (j - (l.length - 1) / 2) * s * 1.04 + s * .36; k.fillStyle = k.strokeStyle = K; k.lineWidth = s * .2; k.strokeText(x, 0, y); k.fillText(x, s * .07, y + s * .09); k.lineWidth = s * .2; k.strokeText(x, s * .05, y + s * .07); k.fillStyle = '#fff'; k.fillText(x, 0, y); });
  });
  const sous = sheet(w, 60, k => { let s = 17; do k.font = `800 ${s}px ${T.SYS}`; while (k.measureText(o.sous).width > w - 90 && --s > 10); const W = k.measureText(o.sous).width + 26, x = w - X - W - 12, c = [[x, 13], [x + W, 11], [x + W + 1, 41], [x - 1, 43]]; k.fillStyle = K; k.fill(poly(c.map(([a, b]) => [a + 4, b + 4]))); k.fillStyle = '#fff'; k.fill(poly(c)); cadre(k, c, 2.8, r); k.fillStyle = K; k.textAlign = 'left'; k.textBaseline = 'alphabetic'; k.font = `800 ${s}px ${T.SYS}`; k.fillText(o.sous, x + 13, 33); });
  // Les cases du bas : des rangées pleines, coupées en biais.
  const S = T.semis(N, X, bas + 14, w - 2 * X, h - bas - 14 - 20, 200), H = (h - bas - 34) / S.l, G = Math.min(3.4, S.s * .045), cases = o.trio.map((_, i) => {
    const l = i / S.c | 0, m = Math.min(S.c, N - l * S.c), q = i % S.c, W = (w - 2 * X) / m, p = Math.min(9, W * .09), biais = (n, up) => n === 0 || n === m ? 0 : ((n + l) % 2 ? 1 : -1) * p * (up ? 1 : -1), y = n => bas + 14 + H * n + (n === 0 ? 0 : 0), pente = x => (l === 0 ? -((x - X) / (w - 2 * X)) * 20 + 8 : 0), x0 = X + W * q + (q ? G : 0), x1 = X + W * (q + 1) - (q < m - 1 ? G : 0), y0 = y(l) + (l ? G : 0), y1 = y(l + 1) - (l < S.l - 1 ? G : 0);
    return { p: [[x0 + biais(q, 1), y0 + pente(x0)], [x1 + biais(q + 1, 1), y0 + pente(x1)], [x1 + biais(q + 1, 0), y1], [x0 + biais(q, 0), y1]], x: (x0 + x1) / 2, y: (y0 + y1) / 2 + pente((x0 + x1) / 2) / 2, W, H };
  });
  return { o, z, w, h, bas, cy, spot, S, rang: l => [bas + 14 + H * l, H], avant: haut(false), apres: haut(true), cri, sous, cases, sheet };
}
// Une case : quatre fonds qui tournent, l'emoji au milieu.
function vignette(c, q, i, e, T, spot) {
  const r = dice(101 + i * 17), m = Math.min(q.W, q.H), n = i % 4, z = m / 100, forme = poly(q.p); c.save(); c.clip(forme); c.fillStyle = n === 2 ? K : '#fff'; c.fillRect(q.x - q.W, q.y - q.H, q.W * 2, q.H * 2); c.translate(q.x, q.y);
  if (n === 0) { c.fillStyle = K; c.fill(P(rayons(r, m < 44 ? 20 : 38, m * .43, m * .4, q.W + q.H, 9 * z))); }
  else if (n === 1) { trame(c, -q.W * .6, -q.H * .6, q.W * .6, q.H * .6, Math.max(3.4, 5.5 * Math.min(1, z * 1.4)), (a, b) => clamp((b + a * .4) / q.H + .3) * .5); }
  else if (n === 2) { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, m * .34, 0, TAU); c.fill(); c.fill(P(rayons(r, m < 44 ? 14 : 30, m * .4, m * .4, m * .62, 3.4 * z))); if (m > 40) [[-.36, -.34, .1], [.38, .32, .13], [.36, -.36, .07]].forEach(([a, b, k]) => c.fill(etoile(a * q.W, b * q.H, k * m, k * m * .6))); }
  else { c.fillStyle = K; let d = ''; for (let k = 0; k < (m < 44 ? 6 : 13); k++) { const a = (k / (m < 44 ? 6 : 13) - .5) * 2 * q.W; d += plume(r, a + q.H * .5, -q.H * .7, a - q.H * .5, q.H * .7, 5 * z * r(), 1.2 * z, 4); } c.fill(P(d)); const b = eclat(r, 12, m * .43, m * .41, .78, .16); c.fillStyle = spot; c.strokeStyle = '#fff'; c.lineWidth = 4 * z; c.stroke(b); c.fill(b); c.strokeStyle = K; c.lineWidth = 2 * z; c.stroke(b); }
  c.restore(); T.emoji(c, e, q.x, q.y, m * .56); cadre(c, q.p, Math.max(1.3, 3.6 * Math.min(1, z * 1.1)), r);
}
function grande(g, w, h, t, o, T) {
  if (!une || une.o !== o || une.w !== w || une.h !== h) une = planche(g, w, h, o, T);
  const N = o.trio.length, u = une, hit = T.tombe(N, u.S.c), fin = hit[N - 1], f = t - fin - .3, coup = f > 0 ? Math.exp(-f * 9) : 0, css = getComputedStyle(document.body), ink = css.getPropertyValue('--menuink').trim();
  g.globalAlpha = 1; g.fillStyle = css.getPropertyValue('--menu').trim(); g.fillRect(0, 0, w, h); g.save(); g.translate(Math.sin(f * 70) * 9 * coup, Math.sin(f * 58 + 1) * 7 * coup);
  const pl = (c, x = 0, y = 0) => g.drawImage(c, x, y, c.width / u.z, c.height / u.z);
  pl(f > 0 ? u.apres : u.avant);
  if (f <= 0) { // le compte, avant le choc
    const n = hit.filter(x => t >= x).length, s = n ? t - hit[n - 1] : 1, z = 1 + .16 * Math.exp(-Math.max(0, s) * 14); g.save(); g.translate(w / 2, u.cy); g.scale(z, z); g.globalAlpha = out((t - .2) / .3); g.font = `400 ${Math.min(104, u.bas * .4)}px KManga, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = K; g.lineWidth = 16; g.strokeText(n, 0, 0); g.fillStyle = '#fff'; g.fillText(n, 0, 0); g.restore();
  } else { const k = clamp(f / .13), z = f < .13 ? mix(1.9, 1, k * k) : 1 + .05 * Math.exp(-(f - .13) * 8) * Math.cos((f - .13) * 30); g.save(); g.translate(w / 2, u.cy); g.scale(z, z); g.translate(-w / 2, -u.cy); pl(u.cri); g.restore(); const q = clamp((f - .35) / .12); if (q > 0) { g.globalAlpha = q; pl(u.sous, (1 - q) * 60, u.bas - 46); g.globalAlpha = 1; } }
  // Les cases claquent sur la page.
  const B = T.rangs(g, o, w, h, u.S, hit, t, (c, i) => vignette(c, u.cases[i], i, o.trio[i].emoji, T, u.spot), { bord: u.rang });
  if (B) B.montre(g, .12, (l, s, y) => { const k = clamp((s + .05) / .16), z = mix(1.35, 1, k * k); g.globalAlpha = k; g.translate(w / 2, y); g.scale(z, z); g.translate(-w / 2, -y); B.rangee(g, l); }, .05); // une rangée entière claque
  const C = !B && T.pose(o, w, h, hit, t, .16, (c, i) => vignette(c, u.cases[i], i, o.trio[i].emoji, T, u.spot)); if (C) g.drawImage(C.c, 0, 0, w, h);
  for (let i = B ? N : C ? C.n : 0; i < N; i++) { const s = t - hit[i]; if (s < -.05) break; const q = u.cases[i], k = clamp((s + .05) / .16), z = mix(1.7, 1, k * k); g.save(); g.globalAlpha = k; g.translate(q.x, q.y); g.scale(z, z); g.translate(-q.x, -q.y); vignette(g, q, i, o.trio[i].emoji, T, u.spot); g.restore(); }
  // Des éclats dans les cases, une fois la page finie.
  if (f > .4) for (let j = 0; j < 11; j++) { const s = (f - .4 - j * .26) / .5; if (s <= 0 || s >= 1) continue; const q = u.cases[j * 7 % N], m = Math.max(17, Math.min(q.W, q.H) * .3) * Math.sin(s * Math.PI), e = etoile(q.x + q.W * (j % 2 ? .3 : -.3), q.y - q.H * (j % 3 ? .28 : -.26), m, m * .62); g.strokeStyle = K; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(e); g.fillStyle = '#fff'; g.fill(e); }
  g.restore(); if (f > 0 && f < .1) { g.globalAlpha = 1 - f / .1; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } g.globalAlpha = 1;
}
return { make, quest, cut, lame, rayons, dice, fin, grande, free: () => { page = une = null; } };
})();
