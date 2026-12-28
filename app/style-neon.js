/* © 2026 Léo Fournier. All rights reserved. */
/* Néon : « L'enseigne sous la pluie ». Une ruelle calculée une seule fois par notre propre lanceur de rayons, sans nombre et sans couleur de chaleur :
   une image des enseignes d'origine, une image des deux lumières (l'enseigne géante, le ciel). Le code leur donne trois ambiances : cyan au loin, ambre, rouge tout près.
   Les chiffres, la flèche et les pictogrammes sont des tubes dessinés par le code. Tous les dessins et les mots japonais sont à nous (commerces inventés). */
const Neon = (() => {
  const TAU = Math.PI * 2, $ = id => document.getElementById(id);
  const mk = (w, h, c) => { const n = document.createElement('canvas'); n.width = Math.max(1, Math.round(w)); n.height = Math.max(1, Math.round(h)); if (c) n.className = c; return n; };
  const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const lin = s => hex(s).map(v => (v / 255) ** 2.2);

  /* ---------- Ambiances ---------- */
  // ton : couleur des petits caissons, o : filtre sur les enseignes d'origine, n : lumière de l'enseigne, c : lumière du ciel (couleur, force) ; puis les teintes des tubes et des caissons.
  const TON = {
    froid: { ton: '#d0eaf5', o: [.86, 1.02, 1.08], n: ['#08ccf4', 5], c: ['#0c86c4', .72], face: '#2fb4da', lueur: '#a8f4ff', tube: '#12ceff', tube2: '#5fe4ff', flanc: '#0a3442', flanc2: '#17728a', caisson: '#eafcff', trait: '#10c4f4' },
    tiede: { ton: '#ffb45c', o: [1.2, .92, .6], n: ['#ff8c0c', 7.4], c: ['#ff7614', 1.5], face: '#ff9410', lueur: '#ffe28a', tube: '#ffb21e', tube2: '#ffd75a', flanc: '#4a1c08', flanc2: '#a84a10', caisson: '#fff6d2', trait: '#ff7a10' },
    chaud: { ton: '#ff5a30', o: [1.16, .7, .5], n: ['#ff2206', 6.2], c: ['#ea1c08', .62], face: '#e81408', lueur: '#ff7a48', tube: '#ff4a2a', tube2: '#ffb63a', flanc: '#3c0408', flanc2: '#94120c', caisson: '#ffd62a', trait: '#ff3410' }
  };
  const MOODS = ['froid', 'tiede', 'chaud'];
  // Part de tiède et de chaud, par petits crans. Le cyan cède vite à l'ambre (leur mélange serait vert), puis l'ambre rougit lentement jusqu'au rouge franc.
  const mood = d => { const t = Math.round(smooth(412, 400, d) * 4) / 4; return [t, t < 1 ? 0 : Math.max(Math.round(.3 * smooth(330, 62, d) * 10) / 10, Math.round(smooth(58, 50, d) * 5) / 5)]; };
  const mixed = (key, [t, c]) => { const [a, b, z] = MOODS.map(m => hex(TON[m][key])); return `rgb(${a.map((v, i) => Math.round((v + (b[i] - v) * t) * (1 - c) + z[i] * c)).join(',')})`; };
  // Dessine un même élément dans son ambiance, en fondu entre deux ambiances voisines.
  const tone = {}; // couleurs mélangées, gardées par cran
  function blend([t, c], put) { if (c < 1) { if (t < 1) put('froid', 1); if (t > 0) put('tiede', t); } if (c > 0) put('chaud', c); }

  /* ---------- Images et couleurs ---------- */
  const FILE = { rue: 'app/neon-rue.webp', lum: 'app/neon-lumieres.webp', cadre: 'app/neon-cadre.webp', tour: 'app/neon-tour.webp' };
  const pic = {}, wait = {};
  const load = k => wait[k] = wait[k] || new Promise(r => { const i = new Image(); i.onload = () => { pic[k] = i; r(i); }; i.onerror = () => { delete wait[k]; r(null); }; i.src = FILE[k]; });
  // Courbe de film, et son inverse : les images sont rangées déjà développées, on les remet en lumière avant d'ajouter la nôtre.
  const film = x => clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14));
  const raw = v => { const y = Math.min(.985, (v / 255) ** 2.2), a = 2.51 - 2.43 * y, b = .03 - .59 * y; return (-b + Math.sqrt(b * b + .56 * a * y)) / (2 * a); };
  let PRINT = null;
  const print = () => PRINT = PRINT || Uint8ClampedArray.from({ length: 6001 }, (_, i) => 255 * film(i / 1000 * 1.22) ** (1 / 2.2));
  const pixels = (img, x, y, w, h, W, H) => { const c = mk(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, x, y, w, h, 0, 0, W, H); return g.getImageData(0, 0, W, H); };
  // La ruelle dans une ambiance, bande par bande pour ne jamais figer l'écran.
  function* paintStreet(src, m) {
    const { W, H, own, N, S } = src, c = mk(W, H, m), g = c.getContext('2d'), T = TON[m], P = print(), O = 1000;
    // `a` : un peu de couleur jusque dans les ombres, qui ne sont jamais noires
    const row = (k, q, a = 0) => lin(T[k][0]).map(v => Float32Array.from({ length: 256 }, (_, i) => ((i / 255) ** 2 * q * T[k][1] + a) * v * O));
    const [b0, b1, b2] = T.o.map(k => Float32Array.from({ length: 256 }, (_, i) => raw(i) * O * k)), [n0, n1, n2] = row('n', .36), [s0, s1, s2] = row('c', .56, .03), step = 211;
    for (let y = 0; y < H; y += step) {
      const h = Math.min(step, H - y), im = g.createImageData(W, h), d = im.data, a = own.data, n = N.data, s = S.data;
      for (let i = 0, j = y * W * 4, e = W * h * 4; i < e; i += 4, j += 4) {
        const u = n[j], v = s[j];
        d[i] = P[Math.min(6000, b0[a[j]] + n0[u] + s0[v]) | 0]; d[i + 1] = P[Math.min(6000, b1[a[j + 1]] + n1[u] + s1[v]) | 0]; d[i + 2] = P[Math.min(6000, b2[a[j + 2]] + n2[u] + s2[v]) | 0]; d[i + 3] = 255;
      }
      g.putImageData(im, 0, y); yield;
    }
    return c;
  }
  // La charpente qui porte le nombre : une image grise, éclairée par l'enseigne.
  function paintFrame(m) {
    const i = pic.cadre, im = pixels(i, 0, 0, i.width, i.height, i.width, i.height), d = im.data, P = print(), T = TON[m], a = lin(T.n[0]), b = lin(T.c[0]);
    const tab = [0, 1, 2].map(k => Uint8ClampedArray.from({ length: 256 }, (_, v) => P[Math.min(6000, ((v / 255) ** 2 * .9 * (a[k] * 1.5 + b[k] * .5 + .035)) * 1000) | 0]));
    for (let q = 0; q < d.length; q += 4) { d[q] = tab[0][d[q]]; d[q + 1] = tab[1][d[q + 1]]; d[q + 2] = tab[2][d[q + 2]]; }
    const c = mk(i.width, i.height, m); c.getContext('2d').putImageData(im, 0, 0); return c;
  }

  /* ---------- Tubes ---------- */
  // Un tube : ses plots, sa lueur sur le fond, le verre coloré, le gaz blanc au cœur, ses bouts peints en noir.
  const NS = 'http://www.w3.org/2000/svg', beads = new Map();
  function points(d, gap) {
    const key = d + gap; if (beads.has(key)) return beads.get(key);
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); const L = p.getTotalLength(), n = Math.max(1, Math.round(L / gap)), l = [];
    for (let i = 0; i < n; i++) { const s = (i + .5) * L / n, a = p.getPointAtLength(s), b = p.getPointAtLength(Math.min(L, s + .5)); l.push([a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x)]); }
    const end = [0, L].map(s => { const a = p.getPointAtLength(s), b = p.getPointAtLength(s ? L - 2 : 2); return [a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x)]; });
    const r = { l, end }; beads.set(key, r); return r;
  }
  const glow = (g, p, r, color, steps, a) => { g.globalCompositeOperation = 'lighter'; g.strokeStyle = color; for (let i = steps; i > 0; i -= .4) { g.globalAlpha = a * .42 * (1 - i / (steps + 1)) ** 1.3; g.lineWidth = r * (2 + i * i * .42 + i * .9); g.stroke(p); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  function tube(g, d, r, color, { on = 1, gap = 24, core = '#fff', wide = 7, force = .16, cap = 1 } = {}) {
    const p = new Path2D(d), { l, end } = points(d, gap); g.lineCap = 'round'; g.lineJoin = 'round';
    // plots de verre et colliers
    l.forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(8,14,18,.5)'; g.fillRect(-r * .35, -r * 1.7, r * .7, r * 3.4); g.restore(); });
    if (on > 0) glow(g, p, r, color, wide, force * on);
    g.strokeStyle = '#1c2a30'; g.lineWidth = r * 2.5; g.globalAlpha = on ? .35 : .8; g.stroke(p); g.globalAlpha = 1;
    g.strokeStyle = on ? color : '#8fa6ac'; g.lineWidth = r * 2.2; g.stroke(p);
    if (on > 0) { g.globalAlpha = on; g.strokeStyle = core; g.globalAlpha = .5 * on; g.lineWidth = r * 1.7; g.stroke(p); g.globalAlpha = on; g.lineWidth = r * 1.15; g.stroke(p); g.globalAlpha = 1; }
    else { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r * .6; g.stroke(p); }
    // bouts : une gaine noire, deux colliers clairs
    g.lineCap = 'butt';
    end.forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(cap, cap < 1 ? .9 : 1); g.fillStyle = '#12181b'; g.fillRect(-r * .8, -r * 1.1, r * 3, r * 2.2); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(r * .2, -r * .8, r * .55, r * .8); g.restore(); });
  }

  /* ---------- Chiffres ---------- */
  // Tirés de Dela Gothic One, resserrés : [avance, contour, tubes], en millièmes du corps, deux signes en base 36 par coordonnée.
  const GL = {"0":[612,"4rgb4whc54ic5dj95pk363kw6jlm71m97mmt89na8ynn9qnyajo6bgoaceocddoae9o6f3nyfunngjnah6mthrm9i9lmipkwj3k3jej9joicjvhck1gbk4f7k5e0k4ctk1bpjvanjo9nje8qj37vip73i96dhr5qh656gj4pfu4bf340e93sdd3oce3mbf3oaj3s9p408y4b884p7l56715q6j6d63735p7v5d8q549n4wan4rbp4oct4ne04of7 foelfkfofhg6f8h3ewhyepibegime6iwdwj4dkjad7jecujhcfjic0jhbljeb8jaawj4aliwabima3ib9vhy9ohj9egn97fo95f593el93df97cc9ebd9jaw9va2a39pab9dal93aw8vb88pbl8lc08icf8hcu8id78ldk8pdw8ve693eg9dep9oewa2f8awfdbcfkccfmcvfodf","el49e745da40cd3zbg41an459u4c944m8e517v5f7b5y6t6l6f78627z5q8u5h9q59ap54bs51cu50e051f354g959h95gi85pj461jz6fkq6ulf7bm07vmj8gmz94nc9tnmamntbgnxcdnzdanye4ntf0nlfpnbgcmygymihhlzhyleiekpirjyj2j6jbiajihbjog8jrf5jsdzjrctjobqjiaojc9rj28tir81ie7ahy6khf5xgy5ggd50fp4nf04d eh8vep94f09if79vffabflasfqbafxc9g1dfg1elfxfrfqgqflh8ffhpf8i2eziiepiwegj5e4jedojmdajrcvjucgjvc1jubhjrb2jmapjfadj6a0it9rih9ji197h992gs8xg88ufn8qen8qdz8rcw8ucb91b997as9dab9j9x9s9ha195ae8taq8kb38dbi88bz85ce84cw85db88dp8de38k 5rhd5xi366iz6hjr6uki78l57nlo87m78qml98mv9xn5aqndbknhcenid8nhe2ndesn6fhmwg5mjgmm6h3lqhkl5i0kfibjrilj2iui6j2h7j7g7jaf4jbe1jacvj7bsj2atiu9til8yic88i07khk6uh469gm5sg35efi52et4se64md94hcf4gbl4hao4m9y4t99538o5e855t7m6c776v6t7i6g8965915x9u5qaq5lbt5icv5he15if55lg7 eq8gf38tfc95fo9qfva6g1ang6b4gbbpggcugidxgielgefrgbgcg6gwfuhvfnibfeirf1j7erjiecjtduk2dgk7cykbcgkcbykbbdk7awk2agjta2jj9rj89eis95ic8xhw8qhc8hgd8dft8af589e289de8dcb8hbn8mb38xa5959o9f969q8sa18haf87av7ybc7sbu7ocf7ncx7ode7rdv7xeb85"],"1":[392,"ch92ek95ek3w4r3w4r957r917rim7li37chm72h76rgt6egh5zg75jfz51fs50he4xix4skd4nlr5blx5wm36dmb6pmi73mv7fn981oa81occ3occ391","e78ie7495449548r7s8o7y8q808r838w848z84ik84iq82it7yix7siz7piz7kix7gis79i871hs6rhd6hh266gs5rgi5egb5aiz55kd51lg5qlo6alv6om26xm979mi7lmw7un889ny8bnzbnnzbqnybq8ybt8tbv8rc18oe78r 9z4q5n4q5l4r5l897w87858a8c8f8i8m8l8v8l948lim8kiv8gj38aj985jd7xjg7rjg7ije7cjc75j672j26sid6ni26fhp65he5uh45riy5kl464la6ilg6ylo78lv7lm77xmk88my8jng8lnib9nib98xbc8obh8hbo8bbw88c587dn89dq89dq4r"],"2":[557,"ik9iic8ei56ti05ahz3w4q3w4q554s5s4v6f547l5b855j8p5s976da66pan7fbl7uc18rcw9pdmbuf4cvfyddgidlgwdoh9dohwdkiadeindbitd1j3cpjacbjfbujibajharjdaaj59wit9lic9dhu9ahk95gx94g596fc6vfq4nfy4ph34ui753j859jq5oko67lj6tma76mm7yn88dnh8tnq9anw9so2abo6bfobckobdko7ehnzfbnng1n7gomph8m4holii0ktiak4igjfijipijhxifgsiag4i2fhhsewhgecgvdlgfd4flcee5badpb2bxaaak9m9t969a8rc490en9ags9kim9v","d34953495353555r5b6w5h7k5n815u8h63906d9j6zaf7eay83br94cr9xdcc2etd3fndcfwdngadtgkdzgye1h6e2hfe1hrdzi6dwifdqisdgj7d9jdd2jicljqc7jtbvjvbajvayjtamjqabjla4jg9uj99oj29fir96ib91i08vhd8rgm8sfs6vg352ga50gb51h254hn5bim5hj75sk160ki68ky6rlo73m27qmm84mx8kn690ne9enk9vnpacntaxnxc0nzclnydinvebnoesnhf6nbftmxg7mmgpm6gzlvhclbhpknhxk1i3jei5izi7ibi5hki2gthxg6hqfmhff0gzebgmdug5ddflcverc7dybmdlbebtanae9y9y9p9f9b91908y8v8x8p908j948f9a8ec78neo8xgt97i59fi59dhx81hs6who5nhm4bhl49 f5d4efcjdmbyanam9za99i9y8w9i8p9c8l988i928h8x8h8l8k8c8s83907z9b7xdk8bfv8lhi8uhk8thb6xh75rh64rh44q5m4q5k4r5l5o5p6c5x7b637v6a8b6j8u719p7da682b18gbg9fcda5cxccegcyewdgfcdufre6g8edgmeih3ejhfeihreficebine5j1dtjidkjqddjvcuk5cjk8c7kabjkcavkaajk6a8k29qjs9hjk99jb8vir8ki38dhd8bgy8agd6egm5igp5lhj5rij61je69jy6nko74ld7glq82ma8rmr95my9ln4a0n9ahndazngbznicknhd2ngdsnbean6ewmxf9mqfvmagdluglllgxl4h4krhek5hljihoixhqichphlhmgyhhgdhafth2fagsevggeeg2dy"],"3":[588,"gkebgueahbe6hrdzi5dqimdaizcqj6cajdbnjfb6jhapjg9yjc8xj88gix7kiq75i96dhp5ph154go4ufw4ef242e63td83ocq3mc83mau3p9k408f4h7f556j605s72558a4n9q6iaf7naw8ebb92br9eau9nac9y9xa49sai9iay9bbh97c196cy98dh9cdy9iec9qena0evaceyaqeyb6ewbdesbjekbqe4bxdoc0cuc3abc4abgzbugzcqh2dhh6doh7e0hde8hkebhoedhyeciae9ile3iudrj6dgjcd3jgcojic3jibijeb9jbarj2abipa4ih9ri09ghf92gd82gx70he5yhr4ui253is5cjh5nk45zkq6bla6pls74m97kmp82n38knf94np9onxaao4ayo8bmobcboccsocdpo8e4o5eynxfcnsg3nfgrmzhdmghmm6i3lkibl8imkjirk6iwjfiyiniyi6iwhrishcilgsidgfhwfvh9fcgqezg3eneze4ftea","9ril9gi69ahw94hj8vgw87h974hq64i35bib5ojc5yjy6akj6nl36zlk7dm07umg88ms8qn398nd9snlafnrb0nvbnnycbnzctnydknwe2ntehnpf6ngfmn9g7mxgkmoh4m7hklphtlci0kzi9kgiek2ijjfilj0iliiiki0ihhlich4i7gti2gmhsgahffyh1fmgkfbfzezerefeneaeme4eme1epdwerduewdrf2drfqdxg4dygpdxh7duhgdqhqdli2dciad3ijcriqceiwbxj1bcj3axj4agj39yiz91iw8jir85il7oi76xhq69hd5wgt5eg44xfd4kew4ee346dm43cp3zc73zav429n4d8k4t7o5e6u6863785i8f549i6la27jag87as8ub68wb492an9ca59j9v9w9ia59bal92aw8ybe8vc28tcq8udb8xdv93eb9aeq9ley9tf6a6f9affbaqfcb2f9bef6bmf1bueubzemc4eec8e2cbdccfclcharchaociaoglaqgmc5gnd2gqdtgve6h1eeh6ekhdenhiephreqi3eoifekiqefj1e9j8e0jgdsjldkjod9jscxjucfjvc3jvbfjrb4jnatjiajjca9j5a0iw 8kmf8zmp9fmx9yn5ainbb3nfbonhcrnidinfe0ncepn4fcmvfzmigim3h0lnhel4hpklhuk7i0jni3jci4j0i4iii3i3i1hrhxhchsh2hlgshbghh0g7glfwfqfeelevegereaele7ege5eae5e1e7dsecdlejdferdbf3dafndfg2dhgqdgh2ddhdd9hnd2hwcui5ciibc7igbtilb9imauinafil9lij93ib8ai57ths75hc6kgt60g85kfl56et4vec4qdl4kcr4hc64gax4j9s4t8v577y5s766j6i7h5w8o5p987k9y8mah8naf8z9u9e9b9u8yac8oaz8gbn8dce8cd58fdm8je18nek8wex94f89efh9qfna3fraffsaoftb3fsbcfobnfjbyfdc5f7cbexciedcqdncvcncxb5czb5g5c5g6ctg8degadwgeeagkemgrevh0f1haf5hlf7huf6i6f4ilf0iwevj7eojhefjpe6jwdsk3dhk7czkbchkcbzkbbck7axk3anjyaajqa0jj9pj99fiy93ih8vi48mhl7ci56pie5xin6djq6pkb70ks7dl97qlp83m2"],"4":[616,"hr7fhr3wdc3wdg7f4n7f4nd15pea6qfl7rgx8qia9ojoall3bhmkcco2hro2hrcnkacnka7f d8i3c2gcb3eya2dm98cndhcndjik","55d260e371fe81gq90i29yjgawkxcknphenpheclhgcghicdhncbhqcajwcajx7shr7shl7rhh7nhf7khe7ehd49dp49ds7fdr7ldq7ndl7rdi7s507s50cv 98cadicadoccdscgdtcjducpdwikdviqdriudlixdfixddivd8irbtglatf5a1e68ycw8wcq8vcn8wch90cd95ca gxn1gxcpgycgh1c7h7c0hfbwhkbuhqbtjebtjgbrjg89hm89hb84h27wgy7ogx7fgx4rgv4qe74qe97ke67se180du85do88dg895j895h8a5hcp7ef38fgf9ehsadj8bakmc6m4ctn7cvn8gvn8gxn7 9zbtdkbtdqbudybye2c2e8c9eacfebcoedilebiue8j0e3j6dyjadsjcdmjeddjdd8jcd2j9cwj3bfgvafff9pei8kd58hd08fcv8ecp8fcg8ic78oc18wbw94bt"],"5":[590,"jiajjf9lj98qj27yis78ig6ki260hl5ih352gj4ofy4cfc43eo3vdy3qd73ncf3mbr3nb33pah3t9v3y9a458p4e854o7m50745d6o5s686a5u6u5h7g56844w8u4n9m5f9t6ka87raq92bd9eak9oa49z9sac9iar9baz98bh94cd93cx96dg9cdx9keb9veia1erafeuanewaweybeexbxescfekcve8d9dtdldldpd1dwcee0bse0bcdxawdta9di9wd79lcv9bch94c14uc159f05mi75wlb61o2j2o2j2ioh2iufmiwa2iy9vheamhpb0htbthzcoi3dni3emhzfihrgbhfh0gzhnghi6fwimf8izehj9dpjfcvjjbz","fbbhf9bzf4cjeud2ehdie1dvdoe2d4e9cgecbsedbaeaaqe4aadx9vdn9hdb94cu8wcf8tce5bce59cf5mez5zi769la6enpinnpipnoipj3gmj8f7j9cajb9yja9tj89rj59pj09jhc9jh99nh49sh19yh1aqhdbjhkc9hocohqdlhqe3hof0hifsh9gggxh5gghofxi5fciherisdzj0d6j5ccj6bij5ajj29piw8sio7zig7di56rhr68hb5qgv5cgc4yft4of74fek48dx43d640cf3zbr40b642ai469y4b9e4i8u4q8c4z7u5a7d5n6y616i6j66705s7o5i89588y539d5t9k6o9v7ma98vau97a69k9p9x9daf92az8vbd8sbp8qcd8qd18udl90e197ee9ger9sf1a7f7alfbb2 999c9p8ya68naq8fbb8bc289cp8add8fdu8led8ueu97f69kfg9zfnaffrb0fsbffqc3fkcqfad9f0dnele2e6ecdneld6eqcfeubreub6eramela5ee9se69cdt8yde8mcx8kcv5tcv66fo6gi66okk6un8i7n8i8n6i8jlgnjpf5jrbnjs9wjr9qjq9jjl9ejg9aj998j091hf93h398gw9hgo9sgka4glawgxbah1byh6cch8d3h9dlh9e3h7euh2fkgug8gigug2h3fuhhffhweti3eficdtigdfilcripbyioajil9pig8yi885i07jhq70hc6gh063gk5pg35dfl53f14veh4pdr4kd64hcf4gbu4hb64jal4na44r9k4y91568k5e835p7o607b6c6x6s6j7b677w5y8f5p916c99749j8na88z9n"],"6":[571,"iy9yis8xih7zi273hj6agx5lg850fg4if04ae53yd83qc93mb83naq3pa93s9s3x9c438w4b8h4k7o566y5x6m6c61795j8a559f4vam4pbx4nda4oen4rfw4xh255i55gj55tk268kv6plm78m97tmt8gna94nn9unyamo6bfoac9ocdboaeao5f7nwg3njgwn3hnmjiclvj0l4igk7hxj9hfi9gyh7gkhlfsi4f7ife8isdbizcqj2c3j1bpizbciwaziraoilaciea2i59rhu9ihj9ah692gt8qfx8iey8fed8fe08wex9gfoa2gbaeglb4h0bvhcc8hgczhmddhoe4hnehhmf5hgfth6g4gzgpgjgzgahifphyf2i5epihdyimdkird6ixccizbxj0b2 ekbbegbqe9c5dzchdlctd6d2cpd8c7dbbodbb6d8apd2aact9wch9mc59fbq9bbb9bay9eaj9ka49u9ra79gam96b390bl8xc48wcm8zd394dj9cdx9ne8a0efaeejat","guhtgii3fyigfdiqenj0e0j7ddjccsjfc4jebmjcb8j8auj3agiwa4in9sie9ki598hs8yhd8rgz8kgj8eg289fi85f082e682dx85ds87dq8cdn8fdn8ldp8ndq8rdv98er9gf39rfi9zfqadg3amgab9goc1h0cch4czh9dehbdthbeeh9eqh7f2h3flgvg8ghghg9gyfsh8fhhlexhze7i5dtied3ihcpilbyinb1ila1if91i586hx7nhi6xgz66go5vgb5jfn51eu4meg4gdn47cr41br3zb940au41a9469h4f914n8o4v89557v5h78646v6l6c7f5v8f5h9i5ca554bb50cn50db51ek54fw5agy5ii35sj264jx6kkq70lf7im081mi8nmy98na9znmapntbgnycanzdanxe7nsf3nkfxn7gqmrhgm7i2lnijl2i4kchlje eoc4efcke0cydld9d2dhcidmc0dobfdnb0dkajdda1d39ncr9acb92bv8ybd8yav91ag94a89a9x9k9ja095ai8uat8qb58mbp8jca8kcv8ndf8vdx96ec9keoa1esa9evalexb3evbletbt 7ufv7pf47mek7le87ldw7pdk7vdd83d98bd68kd78qd890df95dm9lef9ueuacffanfpb6g3bjgac5gkctgqdggue1guemgqeygnfegffyg2gefpguf7h8enhje2htddhycvi3c8i6bhi6aki4a2i29khv8rhp8ahi7uh476gu6rgc67g15xfp5of359ep52e84vdj4nd44kcm4ibs4gba4hav4iah4l9z4r9b518y598j5j875t7k6g796v6s7m6b8m5x9p5oar5lbc5hcl5hd95iel5lfu5rgx5zhz69ix6kjp6ykg7el57uln8bm48xmk9kmxa4n6arncbhngc8nid5nge5nbeyn3fqmsggmdh4lvhqlbhyl2hykzh7jognikg8iufvj1f6jbe5jnd6jucfjwc0jvbljtb1joanjiacjd9uj19jis96if8thz8khm8ah483gn febafcbpfabxf5c9f0cjetcteld2e5dgdkdscye0cae4bpe5bae3aye1aedu9tdi9bd393cu8wck8nc18ibh8haz8kae8s9u939d9b949k8va48iaq89b286bg83c582cs85df8de18oeh91ep9aex9jf7a2fbadfdap"],"7":[518,"i2o3i2kih6iggcgdfkebeuc8e5a5dj82cy5zcf3w7f3w7y5s8j7n9sbeb6f5criv85is69ip4nil4no3","ebbsdta9d787c5497z497x4a8v7k9g9ea4baatd5bjf1cagvd3ipd4ivd3iyd2j1czj5cwj7cqj8abj785j550j050no50nqhpnqhokkguikfzghf8eg 946r9w98akb4b9d0bzevcqgqdjikdlisdkj1dhjadbjhd4jmctjp95jo75jl5hji5hn9h7n9h8kogeirfkgoereke2cjddaecq8bc568bs4rbq4q8k4q8j4r"],"8":[584,"j47riw75im6kia61hw5khg56gy4sge4hfs48f440ef3udo3pcv3nc13mb63nad3p9m3u8x4089487n4h734s6l56645k5q615e6k54754x7r4r8g4o964n9z4oan4qaz4wbo54cd5gd25mdd5udo6ae66sem72es6lf55zfr5og65fgm58h453hp51id51j552jk58kd5hl35nlg61m469mf6jmq74n97gnh87nw8mo29hoc9yogayolc1ond3oldmojekocf0o8funwgknhgwn9h7n0hrmfhzm4ielgijl3iskdiwjzizj5j0iqiyi0ixhpish3ipguihgdi6fyhtfjhdf5gveshgeehse3i4dqiedcincwivchj1c0jab2jdaeje9zjd96j98g ejiweejae6jmdujwdgk5d1kbckkfbtkgbbkdavk8agk1a3jr9ujg9qja9liw9jig9li09qhm9yh9a9gyangqb3gkbkggc2gfclggd2gkdhgqdvgze6haeehmeji0ekig ekawehbbeaboe0bzdnc9d9cgctclcbcobtcobbclavcgagc9a3bz9ubo9nbb9kaw9kag9na19u9na39cag92av8vbb8qbt8ncc8nct8qd98vdo92e19cea9oeha1ekag","hzlfi7kzickliijyiljjimj4imidikhsiihgidgzi9grhwg7hkfthcflglf1gkezgietgjengmeih2e9hidvhudii4d3ieclimc4irbnixb0j0aij1a0j099iw8iir7vil7bia6pi16ahn5uh85ggr53g84tfm4kf04cec47dm42cs40c13zba40ag429p47924c8f4j7t4t7b536t5f6e5t60695p6r5g7a597u548h519850a853aw59bm5lck5xd56bdp6qe37cej7dem7fer7feu7cf06uff6hfr69g05yge5qgr5nh05ghq5fi55eiq5ej55hjw5lka5skx5ylb6blv6smg7cmy81ne8snr9lo0aho6bhoackoadko6ego0f9nrg0negpmyh7miholx bwktb8kqarkla8kb9wk29pjw9fjh99j097io96if98hx9ehg9oh1a1gpajgeazg7bkg3cbg2cwg5dggbdwgkeagvejh7eqhhevhyexigeviyeqjfejjpeak0dvkbddklcvkqcekt bbcyarcta8cj9wca9qc49fbp9abe98b596an98a69b9x9f9m9o999u93a38vab8qao8jb88dbt8acb8acn8bd48fdo8ne38xeg9aeo9met9xexafexaxetbeeobpegc2e3cedtclddctcwcyced1btd1 6lgc6dgm66gz61hd5xhu5vif5vj35yjr61k668kq6el36kle6wlv74m47eme7vmr88mz8wna9bnf9pnjainpbintc3ntd0nre0nmeqnff4nafin4g3mtgomch3lxhcllhnl3hwkhi2jui4jfi6iri4i3hzhchxh4hrgthjghh6g4g8fbg2f0g1epg3egg8e8gde4gxdrh8dhhld1hwcji6bxicbdihaqija5ii98if8kib7zi47fhw6zhn6khb66gy5ugh5ifz57fi50ey4te84ndk4jct4hc24gb84hah4j9r4o934t8k5080587l5h735t6q656e6j656y5w7h5q7y5l8m5i995ha05ial5mb65sbq61cc66cn6hd56vdl79dx7le57pe97ueh7wet7tf47pfc6zfx bal8awl4akl0a1kr9rkk9ikd9ak493ju8zjm8ujb8riz8qik8qi58rhw8uhl8zh994gz9ags9igj9rgba9g0avfrbjfmc1flcdfld1fpdcfsdtfzebgaeqgof1h3f9hjfdi3feiofcj3f8jff4jnevk2eikfe4kqdll0d1l6cgl9bsla feadfeayfabif5btf1c1eqcgeacudsd5d9dccxdfcfdhbrdib3deasdbaed69tcu9dcf96c691by8ubi8qax8qac8v9s93989a8z9h8s9q8k9z8dai83b57wbq7tce7td27xdm83dx89e78fen8sf099f99s"],"9":[571,"iwc2iqawii9ti78thu7whf73gy6cgf5pft55f74oej4bdt40d13sc83obd3mac3o9d3t8g427k4f6r4v605f5b634n6u577r5q8p689p6par6waj7ba57u9t8f9i9e96a190aw8wbk8xby8zcb92cn97cz9ddb9kdl9tdwa4e5afedaselb5exc1f5d0f8dwf8dyf0dhehcndwbxdlbmd8bcciawc5apbeafb1acaaa89ja78tab85ai7uan77b06nbg6ebp5wc95icv56dk51dy4tep4ofi4nfx4ngz4phl4si650j95dk85lkp64lk6elx72mm7sn687nf91nt9yo4afo7awoabwoccfobcwo9deo6dvo1ebnvernnf6nefln4fzmsgpm1hcl6hvk7i4joiiijiohyiwgpj0fdj0eoizdb ech3e8hje1hydribddincyiwchj2bzj5bgj5ayj2ahiwa2in9oib9ehy97hj93h393gm97g69efs9ofea2f2ahetayenbgekc2elckeod0ewdgf5dsfhe2fve9gaecgq","erdsefd7dycjdmc5d2bocnbdbzb1baaramama7ak9jak8wao8bau7qb47dbc6ubr6ec85zcs5ndc5de156er51fi50g050gx52hl58ik5dj55jjp5xkj6elb6plp79mb7nmn8cn38snb96nh9znragnuaynxbvnzcdnycvnwdantdrnoe8nielnbeyn4fdmtfrmig4m5gglsh0l2hakkhkk1i0iyi6ieifhcilg0ineoimd9ijc3idayi59whv8xhj82h479gn6kg45xfk5ef150ed4ndo4ccy45c841be3zab419e468l4e7r4q6y57675q5j6d546v618j6ta47e9n7w9d8a969a8t9y8oaj8kb78jbm8kc08mcf8qct8vd692dj9adu9ke59veea6enajexb1f3bffabzficyfldmfle1fke3fge8fbebf5ebf0e8eye6 e7feedfoeifwelg4eoggepgpeph4elhmehhxeci5e1ijdmixd3j7ckjebzjibhjib5jgaljba2j29liq98id93i58xhv8she8qgw8sgb8yfu97ff9hf39uesacehatebbee7bwe7chead1ehdgeqdvf1 hl9mhf92h48agq7kga6ufs6afb5tep5de451dl4tcv4mc44hbd4gag4i9k4n8r4u7w57765l6i635w6o5o6x6g8b6z9c7r8w8i8l9k89aj83b782bm83c485cj89cx8edf8odu8ye697eg9ieu9yf4adfdawfpbrfvcbfzcwg2dtg2e2g0eafveifoeofgerf7esevepemeieiede1dhdtd5dkctd1c9cqc0c5bnbsbgb5b8aib39xb19cb28rb788be7pbo76c36sci6dd162dm5te85mev5ifj5hg15hgy5jhj5oij5tj064jv6ckb6lkr71ld7clq7xm889mh8zmw9on6a5nbazngbhnicbnhcqngd7ncdmn8ebmyeqmpf5mefplwg1ljgdl5gwkbhcjehjiuhvhqhzh5i4g0i6eoi5dci2c6hwb0hpa1 dsedeaesepfbezfuf3g5f5ghf6gtf6h5f4hhf1hsewi4eqieejioebixdtjcdjjjd2jqcojvccjxbojzb0jxapjua8jo9uji9kjb92iv8pif8fhw8bhf89gu8bg98hfp8qf993es9jefa4e2aqdubedqbzdqcndud7e1"],",":[181,"8d5k8c4v894582307v2a7o1m7a0s750j5l0j5x1b68246f2v6k3n643p5p3v5c44514i4s4y4l5g4h604g6l4h764l7q4o7z4w8g518o568v5h975o9b619h6f9j6m9i709e7c967i907t8k7y8b857r8b738c6q","6u346x3m6x3p6v3u6t3x6o3z69415x455q4a5h4i574x515a4w5s4u644t6m4u744x7l53825c8i5m8t5y9269966f966o956z8z748w7c8n7l887t7o7y70806d805m7y4j7s3g7j2e771g6y0x6w0w650w6k1z"],".":[181,"4g6l4h764l7q4o7z4w8g568v5c925o9b619h689j6m9j6z9f7c977n8v7s8o8287887p8a7g8d6w8c60885g824y7x4q7n4a7c3y753u6z3q6m3m683m5u3q5o3u5c44514i4s4y4l5g4j5q","806q7z627x5q7t5c7m4v7d4j774c71466t426k3z6e3z654060425u455l4d5f4k594u505d4u604t6l4u76507t578a5g8m5m8t5y9263946c966l956r946z90748w7c8o7h8h7q817x7e"],"…":[546,"9i6w9j769n7q9u889y8ga88vak97aw9fb39hbh9jbv9hc19fce97cp8vcz8fd487da7pde76df6wde60da5gd44ycz4qcp4ace3yc83uc13qbo3mba3mb33oaw3qak3ya84aa34i9y4q9q579n5g9j60 4g6l4h764l7q4o7z4w8g568v5c925o9b619h689j6m9j6z9f7c977n8v7s8o8287887p8a7g8d6w8c60885g824y7x4q7n4a7c3y753u6z3q6m3m683m5u3q5o3u5c44514i4s4y4l5g4j5q ek6len7ges7zf08gfa8vfg92fs9bg59hgc9jgq9jh39fhg97hr8vhx8oi687i97yif7gih6wig60ic5gi64yi24qhr4ahg3yha3uh33qgq3mgc3mfy3qfs3ufg44f54iew4yes57en5q","hu81i27ei472i56ki25thz5ihu54hq4vhi4jhc4ch245gu41gl3zgc40g442fy45fp4dfg4of754f05rex6cey6xf27lf782fg8hfo8rfu8xfz90g794gj96gp95gy93h88whg8ohm8h ck4pc94cbx43bl3zbc3zb640b143at47aj4ia94xa35ba05j9w619v6m9y7da27uaa8bai8nat8yb192b694bi96br95bz91c68wcf8ncn8bct80cy7md07dd26vd26dd161cy5mcv5bcr53 806q7z627x5q7t5c7m4v7d4j774c71466t426k3z6e3z654060425u455l4d5f4k594u505d4u604t6l4u76507t578a5g8m5m8t5y9263946c966l956r946z90748w7c8o7h8h7q817x7e"]};
  const MID = 368, PAD = 74, TALL = 736 + PAD * 2 + 16;
  const dots = s => s.split(' ').filter(Boolean).map(t => t.match(/.{4}/g).map(q => [parseInt(q.slice(0, 2), 36) - 140, MID - parseInt(q.slice(2), 36) + 140]));
  const line = (P, close = true) => P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('') + (close ? 'Z' : '');
  // Un tube s'arrête un peu avant son point de départ.
  function open(P, cut) { const Q = [...P, P[0]]; while (cut > 0 && Q.length > 2) { const a = Q[Q.length - 1], b = Q[Q.length - 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > cut) { Q[Q.length - 1] = [a[0] + (b[0] - a[0]) * cut / l, a[1] + (b[1] - a[1]) * cut / l]; break; } cut -= l; Q.pop(); } return line(Q, false); }
  const drawn = {};
  const shape = ch => drawn[ch] = drawn[ch] || (() => { const o = dots(GL[ch][1]), t = dots(GL[ch][2]); return { face: o.map(p => line(p)).join(''), tubes: t.map(p => open(p, 20)), outer: o.length }; })();
  const adv = ch => GL[ch] ? GL[ch][0] : /\s/.test(ch) ? 130 : 0;
  const wide = text => [...text].reduce((a, c) => a + adv(c), 0);
  // Une lettre en relief : caisse sombre, face éclairée par ses propres tubes, halo.
  function relief(g, face, T, { depth = 24, big = 1 } = {}) {
    const p = new Path2D(face);
    g.save(); g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round';
    g.strokeStyle = T.tube; for (let i = 9; i > 0; i--) { g.globalAlpha = .034 * (10 - i) / 3; g.lineWidth = i * i * 1.62 * big; g.stroke(p); }
    g.globalAlpha = 1;
    for (let k = depth; k > 0; k -= 2) { g.save(); g.translate(0, k); g.fillStyle = k > depth - 3 ? T.flanc2 : T.flanc; g.fill(p, 'evenodd'); g.restore(); }
    g.fillStyle = T.face; g.fill(p, 'evenodd');
    g.save(); g.clip(p, 'evenodd');
    return { p, end() { g.restore(); g.restore(); } };
  }
  function digit(ch, m, res) {
    const w = adv(ch) + PAD * 2, c = mk(w * res, TALL * res), g = c.getContext('2d'), T = TON[m], s = shape(ch), UP = -7;
    g.scale(res, res); g.translate(PAD, TALL / 2 - 8);
    const f = relief(g, s.face, T, { depth: 24 });
    // la lumière des tubes sur la face
    s.tubes.forEach((d, i) => { const q = new Path2D(d); g.save(); g.translate(0, UP + 3); g.lineJoin = 'round'; glow(g, q, 6.4, i < s.outer ? T.tube : T.lueur, 8, .13); g.restore(); });
    const v = g.createLinearGradient(0, -MID, 0, MID); v.addColorStop(0, 'rgba(255,255,255,.10)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = v; g.fillRect(-20, -400, w, 800);
    const r = dice(ch.charCodeAt(0) * 91 + 7); g.fillStyle = T.flanc; for (let i = 0; i < 26; i++) { g.globalAlpha = .1 + r() * .22; g.fillRect(r() * w, -MID + r() * 736, 1.6 + r() * 2.4, 2 + r() * r() * 20); } g.globalAlpha = 1;
    f.end();
    g.save(); g.translate(0, UP); s.tubes.forEach((d, i) => tube(g, d, 6.6, i < s.outer ? T.tube : T.tube2, { gap: 168, wide: 5, force: .17 })); g.restore();
    return c;
  }
  // La réserve d'images vit sur le décor : elle part avec lui quand le style change.
  const spare = {}, store = () => { const d = $('deco'); return d && d.neon || (spare.digits = spare.digits || {}, spare); };
  const RES = .5; // le corps vaut 290 points : un peu moins de deux pixels par point
  const sprite = (ch, m) => { const s = store().digits; return s[ch + m] = s[ch + m] || digit(ch, m, RES); };
  // Écrit un nombre centré en (x, y) ; `size` est le corps.
  function number(g, text, m, x, y, size) {
    const k = size / 1000; x -= wide(text) * k / 2;
    [...text].forEach(ch => { if (GL[ch]) blend(m, (t, a) => { g.globalAlpha = a; g.drawImage(sprite(ch, t), x - PAD * k, y - (TALL / 2 - 8) * k, (adv(ch) + PAD * 2) * k, TALL * k); }); x += adv(ch) * k; });
    g.globalAlpha = 1;
  }

  /* ---------- La flèche : un caisson en relief ---------- */
  const HEAD = [[0, -60], [47, 2], [19.5, 2], [19.5, 56], [-19.5, 56], [-19.5, 2], [-47, 2]];
  function round(P, r) { return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / l, p[1] + (q[1] - p[1]) * r / l]; }, [x, y] = u(a), [X, Y] = u(b); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}Q${p[0]} ${p[1]} ${X.toFixed(2)} ${Y.toFixed(2)}`; }).join('') + 'Z'; }
  const INNER = [[0, -51], [36, -3.2], [14.3, -3.2], [14.3, 50.8], [-14.3, 50.8], [-14.3, -3.2], [-36, -3.2]];
  let ARROW = null;
  function arrow(g, deg, m, size) {
    ARROW = ARROW || [new Path2D(round(HEAD, 4)), new Path2D(round(INNER, 3) .replace(/Z$/, ''))];
    const [body, wire] = ARROW, own = tone[m] = tone[m] || {}, col = k => own[k] = own[k] || mixed(k, m), a = deg * Math.PI / 180;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    const z = g.canvas.width / size, at = y => { g.setTransform(z, 0, 0, z, g.canvas.width / 2, g.canvas.height / 2 + (y - 5) * z); g.rotate(a); };
    g.lineJoin = g.lineCap = 'round';
    at(3); g.strokeStyle = col('trait'); for (let i = 6; i > 0; i--) { g.globalAlpha = .035 + .012 * (6 - i); g.lineWidth = 4 + i * 5; g.stroke(body); }
    g.globalAlpha = 1; for (let y = 12; y > 0; y -= 2) { at(y); g.fillStyle = g.strokeStyle = col(y > 10 ? 'flanc2' : 'flanc'); g.lineWidth = 2.4; g.fill(body); g.stroke(body); }
    at(0); g.fillStyle = g.strokeStyle = col('caisson'); g.fill(body); g.lineWidth = 1.6; g.stroke(body);
    // le tube éclaire la face, puis le tube lui-même, un peu en avant
    g.save(); g.clip(body); g.strokeStyle = col('trait'); for (let i = 5; i > 0; i--) { g.globalAlpha = .09; g.lineWidth = 2 + i * 3; g.stroke(wire); } g.restore();
    at(-1.6); g.globalAlpha = 1; g.strokeStyle = col('trait'); g.lineWidth = 5.4; g.stroke(wire); g.strokeStyle = '#fff'; g.globalAlpha = .55; g.lineWidth = 3.6; g.stroke(wire); g.globalAlpha = 1; g.lineWidth = 2.3; g.stroke(wire);
    // plots, bouts du tube et axe
    g.fillStyle = '#12181b'; [[24, -19], [-24, -19], [14.3, 30], [-14.3, 30]].forEach(([x, y]) => g.fillRect(x - 2.6, y - .9, 5.2, 1.8));
    g.fillRect(-9, 48.6, 7, 4.4); g.fillRect(3, 48.6, 7, 4.4); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-5, 49, 1.2, 1.8); g.fillRect(6, 49, 1.2, 1.8);
    at(0); g.fillStyle = 'rgba(10,20,24,.35)'; g.beginPath(); g.arc(0, 1.5, 6.4, 0, TAU); g.fill(); g.fillStyle = '#7d8c92'; g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); g.fill(); g.fillStyle = '#d9e4e6'; g.beginPath(); g.arc(-1.2, -1.4, 2.6, 0, TAU); g.fill();
  }

  /* ---------- Pictogrammes en tubes, dans un carré de 100 ---------- */
  const o = (x, y, r, a = 20, b = 340) => { const P = q => `${(x + r * Math.cos(q * TAU / 360)).toFixed(1)} ${(y + r * Math.sin(q * TAU / 360)).toFixed(1)}`, h = (a + b) / 2; return `M${P(a)}A${r} ${r} 0 0 1 ${P(h)}A${r} ${r} 0 0 1 ${P(b)}`; };
  const J = '#ffcf2a', C = '#22d6ff', R = '#ff4a3a', V = '#3cf08a', O = '#ff8a2a', L = '#fff0c4', P = '#ff6fb4';
  const PICTO = {
    disque: [[J, o(48, 52, 42, -52, 296)], [O, o(48, 52, 32, 15, 150)], [O, o(48, 52, 32, 195, 330)], [O, o(48, 52, 23, -30, 110)], [O, o(48, 52, 23, 150, 290)], [C, o(48, 52, 11, 10, 350)], [C, 'M92 4Q95 34 88 48T64 62']],
    sac: [[R, 'M50 32H78L84 92H16L22 32H46'], [C, 'M35 44V24Q35 8 50 8T65 24V44'], [C, 'M32 64Q41 54 50 64T68 64']],
    tasse: [[J, 'M46 40H72V60Q72 82 50 82H38Q16 82 16 60V40H42'], [J, 'M76 46Q92 46 90 58T74 70'], [C, 'M12 93H78'], [R, 'M34 30Q27 22 34 15T34 2'], [R, 'M54 30Q47 22 54 15T54 2']],
    verre: [[C, 'M46 16H88L50 56L12 16H42'], [C, 'M50 60V90'], [C, 'M28 93H72'], [V, o(56, 29, 6, 0, 330)], [R, 'M60 22L78 2']],
    chope: [[J, 'M20 40V92H68V40'], [L, 'M16 34Q12 18 28 20Q36 6 48 16Q66 8 70 24Q78 36 64 36Q56 44 48 36Q36 46 30 36Q22 42 16 34'], [J, 'M72 48H84Q90 48 90 56V70Q90 78 82 78H72'], [O, 'M34 54V80'], [O, 'M52 54V80']],
    bol: [[R, 'M54 48H94Q92 84 66 88H34Q8 84 6 48H50'], [C, 'M58 40L88 4'], [C, 'M70 42L97 12'], [J, 'M14 40Q20 30 26 40T38 40T50 40'], [L, 'M22 24Q15 17 22 10']],
    lotus: [[P, 'M50 78Q30 58 50 22Q70 58 50 78'], [P, 'M42 80Q16 74 20 40Q34 46 38 58'], [P, 'M58 80Q84 74 80 40Q66 46 62 58'], [P, 'M34 84Q8 86 4 62Q12 60 18 64'], [P, 'M66 84Q92 86 96 62Q88 60 82 64'], [C, 'M22 95H78']],
    portique: [[R, 'M6 16Q50 28 94 16'], [R, 'M14 38H86'], [R, 'M28 24L23 94'], [R, 'M72 24L77 94'], [J, 'M50 26V35']],
    pagode: [[C, 'M8 50Q30 46 34 28H66Q70 46 92 50Z'], [C, 'M26 26Q42 20 50 4Q58 20 74 26'], [J, 'M24 56V92H76V56'], [O, 'M42 92V72Q50 62 58 72V92']],
    lanterne: [[R, 'M36 22Q10 50 36 80H64Q90 50 64 22Z'], [J, 'M34 14H66'], [J, 'M34 88H66'], [O, 'M22 40H78'], [O, 'M20 52H80'], [O, 'M23 64H77'], [J, 'M50 12V2']],
    arbre: [[V, 'M42 66Q12 70 14 46Q16 32 28 32Q32 8 54 10Q74 12 74 32Q90 36 86 54Q82 68 58 66'], [O, 'M50 94V50'], [O, 'M50 68L64 52'], [J, 'M30 94H70']],
    musee: [[L, 'M50 8L92 36H8Z'], [C, 'M20 44V82'], [C, 'M40 44V82'], [C, 'M60 44V82'], [C, 'M80 44V82'], [L, 'M10 92H90']],
    immeuble: [[C, 'M34 94V8H76V94'], [P, 'M30 46H10V94H30'], [J, 'M46 24H64'], [J, 'M46 40H64'], [J, 'M46 56H64'], [J, 'M46 72H64'], [P, 'M16 62H24'], [P, 'M16 78H24']],
    habit: [[C, 'M46 23Q40 22 34 10L6 26L18 48L28 42V92H72V42L82 48L94 26L66 10Q60 22 50 23'], [R, 'M40 58H60']],
    jeu: [[C, 'M46 32H74Q92 34 95 66Q95 88 80 82L68 70H32L20 82Q5 88 5 66Q8 34 26 32H42'], [J, 'M30 42V60'], [J, 'M21 51H39'], [R, o(65, 56, 4, 0, 320)], [V, o(78, 47, 4, 0, 320)]],
    chat: [[J, 'M46 92Q12 90 14 54L18 14L38 32H62L82 14L86 54Q88 90 54 92'], [C, o(35, 56, 5, 0, 320)], [C, o(65, 56, 5, 0, 320)], [P, 'M42 74Q50 82 50 72Q50 82 58 74']],
    livre: [[L, 'M50 24Q32 12 8 18V80Q32 74 50 88Q68 74 92 80V18Q68 12 54 21'], [C, 'M50 32V78'], [O, 'M20 36Q30 34 39 40'], [O, 'M20 52Q30 50 39 56'], [O, 'M80 36Q70 34 61 40'], [O, 'M80 52Q70 50 61 56']],
    dango: [[P, o(62, 24, 15, -10, 320)], [L, o(48, 48, 15, -10, 320)], [V, o(34, 72, 15, -10, 320)], [O, 'M23 90L18 99'], [O, 'M73 6L77 0']],
    poisson: [[C, 'M70 50Q48 18 8 50Q48 82 70 50L94 28V72Z'], [J, o(26, 46, 3.5, 0, 320)], [O, 'M42 38Q50 50 42 62'], [O, 'M55 40Q61 50 55 60']],
    grillade: [[R, 'M52 14Q88 10 90 42Q92 72 62 74Q46 74 38 88Q24 98 12 82Q4 62 18 40Q30 18 48 14'], [L, o(64, 40, 10, 0, 330)], [O, 'M26 74Q30 56 44 50']],
    crepes: [[O, 'M14 70Q14 60 50 60T86 70T50 80T14 70'], [O, 'M14 54Q14 44 50 44T86 54'], [J, 'M12 38Q12 26 50 26T88 38T50 50T12 38'], [L, 'M40 26V16H58V26'], [C, 'M8 92H92']],
    voiture: [[R, 'M20 70H6V52L22 46L36 26H66L82 46L95 52V70H82'], [R, 'M40 70H62'], [C, o(30, 72, 10, -10, 320)], [C, o(72, 72, 10, -10, 320)], [J, 'M34 44L42 34H62L70 44Z']],
    eclair: [[J, 'M58 4L18 56H44L36 96L82 38H54L62 6']],
    basket: [[C, 'M8 34Q22 40 30 26L56 54Q88 58 92 74H8Z'], [R, 'M8 86H92'], [J, 'M40 36L50 28'], [J, 'M49 45L59 37']],
    note: [[J, o(28, 78, 13, -20, 310)], [J, o(76, 70, 13, -20, 310)], [C, 'M42 74V20L90 10V66'], [C, 'M46 36L86 27']],
    outil: [[C, 'M62 34L14 80Q8 92 20 92L68 42Q92 46 94 20L80 32L68 28L66 16L78 6Q54 6 60 32'], [O, 'M36 82L84 34']],
    crayon: [[J, 'M22 66L70 14L88 30L38 82L16 88Z'], [R, 'M60 26L78 42'], [C, 'M50 92H88']],
    train: [[V, 'M46 8H70Q80 8 80 20V66Q80 74 70 74H30Q20 74 20 66V20Q20 8 30 8H42'], [C, 'M30 22H70V44H30Z'], [J, 'M32 60H38'], [J, 'M62 60H68'], [O, 'M32 80L20 96'], [O, 'M68 80L80 96']],
    bain: [[C, 'M10 62Q10 92 50 92T90 62Q88 48 70 48'], [C, 'M30 48Q14 50 10 60'], [R, 'M32 66Q22 50 32 34T32 6'], [R, 'M50 66Q40 50 50 34T50 6'], [R, 'M68 66Q58 50 68 34T68 6']],
    boule: [[C, o(50, 56, 36, -84, 264)], [P, 'M16 46Q50 56 84 46'], [P, 'M16 68Q50 78 84 68'], [J, 'M50 22Q30 54 50 88'], [J, 'M50 22Q70 54 50 88'], [L, 'M50 14V2']],
    bague: [[J, o(50, 66, 28, -62, 242)], [C, 'M34 8H66L76 22L50 40L24 22Z'], [L, 'M36 22H64']],
    couteau: [[C, 'M10 70Q46 62 82 8Q96 34 70 58L36 82Z'], [O, 'M30 86L10 96']],
    sapin: [[V, 'M50 4Q54 40 50 96'], [V, 'M50 30Q74 26 84 10'], [V, 'M50 48Q24 42 14 24'], [V, 'M50 66Q78 62 90 46'], [R, 'M70 34V52H82V32'], [J, 'M22 42V60H34V46']],
    vague: [[C, 'M6 78Q20 20 60 22Q86 26 82 50Q72 40 62 46Q50 58 66 78'], [C, 'M4 92Q16 84 28 92T52 92T76 92T96 90'], [J, o(86, 14, 8, 0, 330)]],
    balle: [[L, o(50, 50, 40, -84, 264)], [R, 'M24 22Q42 50 24 78'], [R, 'M76 22Q58 50 76 78']],
    cible: [[R, o(50, 50, 42, -84, 264)], [L, o(50, 50, 27, 10, 350)], [R, o(50, 50, 12, 0, 330)]],
    fromage: [[J, 'M8 56L62 20Q90 24 92 50V84H8Z'], [J, 'M12 56H90'], [O, o(32, 70, 6, 0, 330)], [O, o(62, 71, 7, 0, 330)], [O, o(66, 41, 6, 0, 330)]],
    camera: [[C, 'M10 48H66V88H10Z'], [C, 'M66 62L92 50V86L66 74'], [R, o(24, 28, 15, -84, 264)], [J, o(56, 28, 15, -84, 264)]],
    soleil: [[O, 'M22 64A28 28 0 0 1 78 64'], [J, 'M50 24V8'], [J, 'M20 36L10 26'], [J, 'M80 36L90 26'], [C, 'M6 66H94'], [C, 'M20 80H80'], [C, 'M34 93H66']],
    theatre: [[J, 'M10 14Q50 30 90 14V46Q88 82 50 94Q12 82 10 46Z'], [C, 'M24 44Q33 34 42 44'], [C, 'M58 44Q67 34 76 44'], [R, 'M28 60Q50 88 72 60Q50 70 28 60']],
    chateau: [[L, 'M12 94V26H22V36H32V26H42V46H58V26H68V36H78V26H88V94H60'], [L, 'M40 94H12'], [O, 'M40 94V76Q50 62 60 76V94'], [R, 'M50 44V8L70 15L50 22'], [C, 'M27 52V64'], [C, 'M73 52V64']],
    palette: [[J, 'M52 10Q94 12 94 48Q92 66 72 62Q56 62 62 78Q62 92 46 92Q6 88 6 50Q10 12 48 10'], [R, o(30, 34, 6, 0, 330)], [V, o(56, 28, 6, 0, 330)], [C, o(76, 42, 6, 0, 330)], [P, o(24, 60, 6, 0, 330)]],
    etoile: [[J, 'M50 6L63 36L95 39L71 60L78 92L50 75L22 92L29 60L5 39L37 36L48 10'], [R, o(50, 53, 9, 0, 330)]]
  };
  const WHICH = { fromage: '🧀', camera: '🎥📽🎬🎞🍿', soleil: '🌅🌄☀🌞', theatre: '🎭🎪', chateau: '🏰🏯', palette: '🎨', disque: '🎧💿📀', sac: '🛍🏬🏪🎁', tasse: '☕🍵🫖🍰🧁🍩🍪', verre: '🍸🍹🍷🥂🥃🍶', chope: '🍺🍻', bol: '🍜🍲🥘🍛🍚🍱🥣🥗🍝', lotus: '🪷🌸🌺🌼🌷💐🏵', portique: '⛩', pagode: '🏯🛕🏠🏡', lanterne: '🏮🎐🎎', arbre: '🌳🌲🌿🍁🍂⛲🏞🦌🌱', musee: '🏛🖼🎨🏦', immeuble: '🌆🌃🏙🏢🗼🌇🌉🏨', habit: '👕👘👔👗🧥👖🧢👚🎽🧍', jeu: '🎮🕹👾🎲🃏', chat: '🐱🐈😺🐶🐕🦊🐾🐷', livre: '📚📖📕📗📘📰', dango: '🍡🍢🍭🍧🍨🍦', poisson: '🐟🍣🍤🐠🐙🦐🦀🦑🐡🥟', grillade: '🥩🍗🍖🍔🌶🥓🌭🍕', crepes: '🥞🍳🧇🍞🥐🥪', voiture: '🚗🏎🚙🏍🚕', eclair: '⚡🔌💡🔋📷📸', basket: '👟👞🥾👠', note: '🎷🎵🎶🎸🎹🎤🥁🎺', outil: '🔧🛠🔨⚙', crayon: '✏🖊🖋✒📝🖌', train: '🚉🚆🚇🚃🚄🚅', bain: '♨🛁🧖', boule: '🪩🎡🎢', bague: '💍💎⌚🕶', couteau: '🔪🍴🍽', sapin: '🎋🎍🎄', vague: '🏖🌊⛱🏝🗻⛰', balle: '⚾⚽🏀🎾🏟', cible: '🎯📍' };
  const which = e => { const c = [...(e || '')][0]; return Object.keys(WHICH).find(k => c && WHICH[k].includes(c)) || 'etoile'; };
  // Le pictogramme de l'emoji dans un carré de côté `z`, centré en (x, y). `on` : force de la lumière.
  function picto(g, e, x, y, z, on = 1) {
    g.save(); g.translate(x - z / 2, y - z / 2); g.scale(z / 100, z / 100);
    const r = 2.6; PICTO[which(e)].forEach(([c, d], i) => { g.save(); if (on) { g.translate(1.6, 3.2); g.lineCap = 'round'; glow(g, new Path2D(d), r, c, 7, .05 * on); g.restore(); g.save(); } tube(g, d, i ? r * .92 : r * 1.08, c, { on, gap: 62, wide: 5, force: .13, cap: .62 }); g.restore(); });
    g.restore();
  }

  /* ---------- Pluie : un voile de traits fins, qui se répète tous les 211 points ---------- */
  const DROP = 211;
  function rain(w, h, n, seed) {
    const c = mk(w, h, 'pluie'), g = c.getContext('2d'), r = dice(seed); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = r() * (w + 40) - 10, y0 = r() * DROP, l = (10 + r() * 34) * (r() < .85 ? 1 : 1.7), a = .16 + r() * .5, k = r() < .8 ? .8 : 1.4;
      g.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.lineWidth = k; for (let y = y0 - DROP; y < h; y += DROP) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * .13, y + l); g.stroke(); } }
    return c;
  }

  /* ---------- L'écran de la flèche ---------- */
  function make() {
    const box = document.createElement('div');
    const me = box.neon = { digits: {}, street: {}, frame: {}, rue: mk(780, 1688, 'rue'), cadre: mk(780, 730, 'cadre') }; box.append(me.rue, me.cadre);
    me.nb = mk(780, 540, 'nb'); me.lieu = mk(300, 300, 'lieu'); me.lieu.hidden = true; me.pluie = rain(390, 844 + DROP, 74, 77); box.append(me.nb, me.lieu, me.pluie);
    let src = null, job = null;
    const need = () => { const [t, c] = mood(me.d === undefined ? 700 : me.d), a = c > .5 ? 'chaud' : t > .5 ? 'tiede' : 'froid'; return [a, ...MOODS.filter(m => m !== a)]; };
    const alive = () => box.isConnected || !me.seen;
    const one = m => function* () { const c = yield* paintStreet(src, m); me.street[m] = c; me.frame[m] = paintFrame(m); refresh(box); };
    const list = function* () {
      const a = pic.rue, W = a.width, H = a.height, b = pic.lum;
      src = { W, H, own: pixels(a, 0, 0, W, H, W, H) }; yield; src.N = pixels(b, 0, 0, b.width, b.height / 2, W, H); yield; src.S = pixels(b, 0, b.height / 2, b.width, b.height / 2, W, H); yield;
      for (const m of need()) { yield* one(m)(); yield; }
      src = null; box.dataset.pret = '1';
      load('tour'); // la page de fin est prête d'avance
      for (const m of need()) for (const ch of '0123456789,') { if (!me.digits[ch + m]) { sprite(ch, m); yield; } }
    };
    // Par petits morceaux, entre deux images : l'écran ne se fige jamais.
    const next = () => { if (!alive()) return; me.seen = me.seen || box.isConnected; const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 7); if (!r.done) setTimeout(next, 12); };
    Promise.all(['rue', 'lum', 'cadre'].map(load)).then(l => { if (l.every(Boolean)) { job = list(); next(); } });
    return box;
  }
  const set = (n, p, v) => { if (n.style[p] !== v) n.style[p] = v; };
  // Deux ambiances voisines sont fondues dans la même image quand la chaleur change de cran.
  function layer(c, l, m) {
    const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
    blend(m, (t, a) => { if (l[t]) { g.globalAlpha = a; g.drawImage(l[t], 0, 0, w, h); } }); g.globalAlpha = 1;
  }
  // La ruelle est peinte hors écran puis affichée d'un bloc : entre deux changements, elle ne coûte plus rien.
  const BLOCK = 'createImageBitmap' in window && 'ImageBitmapRenderingContext' in window;
  let easel = null;
  function hang(c, l, m) {
    if (!BLOCK) return layer(c, l, m);
    if (!easel) easel = mk(c.width, c.height);
    const turn = c.turn = (c.turn || 0) + 1; layer(easel, l, m);
    createImageBitmap(easel).then(b => { if (c.turn === turn) c.getContext('bitmaprenderer').transferFromImageBitmap(b); else b.close(); }, () => {});
  }
  // On s'enfonce dans la ruelle : la carte graphique agrandit l'image sans à-coups, rien n'est repeint.
  const zoom = d => 1.05 + .15 * clamp(1 - Math.log2(Math.max(d, 10) / 10) / Math.log2(1200 / 10));
  const reste = matchMedia('(prefers-reduced-motion: reduce)');
  function avance(me, d) {
    const z = zoom(d).toFixed(4), pose = me.z === undefined || reste.matches || document.body.classList.contains('busy');
    if (z !== me.z) { if (!pose && !reste.matches) { set(me.pluie, 'animationPlayState', 'running'); clearTimeout(me.sec); me.sec = setTimeout(() => set(me.pluie, 'animationPlayState', 'paused'), 2600); } me.z = z; }
    set(me.rue, 'transition', pose ? 'none' : 'transform 1.1s linear'); set(me.rue, 'transform', `scale(${z})`);
  }
  function refresh(box) { const me = box.neon; if (me.last) quest(box, me.last); bands(); }
  function quest(box, o) {
    const me = box.neon, d = o.d; me.last = o; me.d = d;
    avance(me, d);
    const m = mood(d), text = $('num').textContent, key = m.join(), all = key + text, n = Object.keys(me.street).length, now = performance.now();
    // En marche, tout suit ; si la distance file (retour de position), le nombre se repeint 10 fois par seconde au plus et le fond 4 fois.
    const ripe = (k, ms) => !me[k] || now - me[k] >= ms ? me[k] = now : 0;
    let late = 0;
    if (all !== me.nbk) { if (ripe('nbAt', 100)) { me.nbk = all; const g = me.nb.getContext('2d'); g.clearRect(0, 0, 780, 540); number(g, text, m, 390, 270, 580 * (text.length < 3 ? 1 : text.length === 3 ? .676 : .44)); } else late = 100; }
    const far = key + n;
    if (far !== me.sk) {
      if (n !== me.n) me.back = 0;
      if (ripe('back', 250)) {
        me.sk = far;
        if (me.rk !== far) { me.rk = far; if (n) { hang(me.rue, me.street, m); layer(me.cadre, me.frame, m); } }
        if (me.mk !== key + n) { me.mk = key + n; o.q.style.setProperty('--ton', mixed('ton', m)); }
        me.n = n;
      } else late = late || 250;
    }
    if (late && !me.late) me.late = setTimeout(() => { me.late = 0; if (box.isConnected) quest(box, me.last); }, late);
    const lieu = o.here ? o.e : ''; if (lieu !== me.lk) { me.lk = lieu; me.lieu.hidden = !lieu; const g = me.lieu.getContext('2d'); g.clearRect(0, 0, 300, 300); if (lieu) picto(g, lieu, 150, 146, 200); }
    turn(box, me.deg === undefined ? o.deg : me.deg, true);
  }
  function turn(box, deg) {
    const me = box && box.neon; if (!me) return; me.deg = deg; if (deg === null) return;
    let c = $('pixarrow'); if (!c) { c = mk(340, 340); c.id = 'pixarrow'; $('arrow').append(c); me.ak = ''; }
    const m = mood(me.d === undefined ? 700 : me.d), key = Math.round(deg) + '/' + m; if (key === me.ak) return; me.ak = key;
    arrow(c.getContext('2d'), deg, m, 144);
  }

  /* ---------- Le choix : trois étages de la même ruelle, chacun dans sa lumière ---------- */
  const seen = new Map();
  function band(b, d) {
    seen.set(b, d); if (seen.size > 9) seen.forEach((_, n) => { if (n !== b && !n.isConnected) seen.delete(n); });
    const box = $('deco'), me = box && box.neon, big = b.querySelector('.big'), text = big.textContent; if (!me) return;
    let f = b.querySelector('.fond'), nb = big.querySelector('canvas'), mini = b.querySelector('.mini');
    if (!f) { f = mk(585, 1266, 'fond'); const i = [...b.parentNode.children].indexOf(b), p = rain(390, 300, 26, 31 + i * 9); p.className = 'gouttes'; b.prepend(f); mini = mk(780, 300, 'mini'); f.after(mini, p); }
    const m = mood(d), full = m.join() + (me.street.froid ? 1 : 0) + (me.street.tiede ? 1 : 0) + (me.street.chaud ? 1 : 0);
    if (f.dataset.key !== full) {
      f.dataset.key = full;
      const g = f.getContext('2d'); blend(m, (t, a) => { if (me.street[t]) { g.globalAlpha = a; g.drawImage(me.street[t], 0, 0, 585, 1266); } });
      const q = mini.getContext('2d'); q.clearRect(0, 0, 780, 300); blend(m, (t, a) => { const i = me.frame[t]; if (i) { q.globalAlpha = a; q.drawImage(i, 0, i.height * .26, i.width, i.height * .7, 0, 0, 780, 300); } });
    }
    const key = text + m.join(); if (nb && nb.dataset.key === key) return;
    const w = wide(text) + PAD * 2, px = .3;
    if (!nb) nb = mk(w * px, TALL * px); else { nb.width = w * px; nb.height = TALL * px; }
    nb.dataset.key = key; nb.style.width = w / 1000 + 'em'; nb.style.height = TALL / 1000 + 'em'; if (!nb.isConnected) big.append(nb);
    number(nb.getContext('2d'), text, m, w * px / 2, (TALL / 2 - 8) * px, 1000 * px);
  }
  const bands = () => seen.forEach((d, b) => { if (b.isConnected) band(b, d); else seen.delete(b); });
  const cut = () => ['0 0 390 20', '<path d="M0 2H390V16H0Z" fill="#0c1c24"/><path d="M0 2H390V4.500H0Z" fill="#7c9098"/><path d="M0 4.500H390V6H0Z" fill="#33484f"/><path d="M0 12.500H390V16H0Z" fill="#4c626a"/><path d="M0 16H390V20H0Z" fill="#000" opacity=".28"/>' + Array.from({ length: 12 }, (_, i) => `<circle cx="${18 + i * 32}" cy="9.300" r="1.700" fill="#8fa3aa"/>`).join('')];

  /* ---------- La fin : la tour d'enseignes, un étage s'allume par lieu ---------- */
  const FLOOR = [
    { bg: ['#fffdf0', '#ffe7a4'], ink: '#2a1206', no: '#d0381c', cell: '#0d4c66', glow: '#ffeeb4' },
    { bg: ['#ff5c36', '#dc2410'], ink: '#fff8de', no: '#ffd84a', cell: '#5c0f22', glow: '#ff6a3a' },
    { bg: ['#6ff0fa', '#17b9d2'], ink: '#04303c', no: '#0a5f74', cell: '#1c2f86', glow: '#4fe8ff' }
  ];
  // Allumage d'un étage : il monte, faiblit une seule fois, puis tient.
  const lit = s => s <= 0 ? 0 : s < .09 ? .72 * s / .09 : s < .2 ? .72 - .34 * smooth(.09, .2, s) : .38 + .62 * smooth(.2, .42, s);
  let stage = null;
  function floor(p, i, on, z, SYS, wrap, H = 166, n = 3) {
    const W = 264, c = mk(W * z, H * z), g = c.getContext('2d'), F = FLOOR[i % 3], r = dice(17 + i * 31); g.scale(z, z);
    // à gauche, le pictogramme en tubes sur sa tôle
    const v = g.createRadialGradient(52, 78, 8, 52, 83, 120); v.addColorStop(0, F.cell); v.addColorStop(1, '#07131f'); g.fillStyle = v; g.fillRect(0, 0, 102, H);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, 102, 1.5); g.fillStyle = 'rgba(210,230,235,.5)'; [[6, 6], [96, 6], [6, H - 6], [96, H - 6]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); });
    g.save(); g.beginPath(); g.rect(0, 0, 102, H); g.clip(); picto(g, p.emoji, 51, H / 2, Math.min(88, H * .72), on ? 1 : 0); g.restore();
    // à droite, le caisson : plexiglas éclairé par des tubes couchés
    const x0 = 105, w = W - x0, q = g.createRadialGradient(x0 + w * .5, H * .4, 10, x0 + w * .5, H * .45, 130); q.addColorStop(0, F.bg[0]); q.addColorStop(1, F.bg[1]); g.fillStyle = q; g.fillRect(x0, 0, w, H);
    for (let k = 0; k < 4; k++) { const y = 21 + k * 41.5, l = g.createLinearGradient(0, y - 18, 0, y + 18); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.2)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x0, y - 18, w, 36); }
    g.fillStyle = 'rgba(40,20,0,.16)'; for (let k = 0; k < 30; k++) { g.beginPath(); g.arc(x0 + r() * w, H - 2 - r() ** 3 * H * .8, .35 + r() * .7, 0, TAU); g.fill(); } g.fillRect(x0 + w * .62, 0, .7, H);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, 0, w, 1.4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x0, H - 2, w, 2);
    g.fillStyle = F.no; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.font = `400 19px KNeonTexte, ${SYS}`; g.fillText(`${n - i}F`, W - 8, 22);
    const max = w - (H < 150 ? 40 : 20); let size = Math.min(39, H * .3), lines, desc = p.desc || '';
    do { g.font = `400 ${size}px KNeonTexte, ${SYS}`; lines = wrap(g, p.name, max); } while ((lines.length > (size > 27 ? 2 : 3) || lines.some(l => g.measureText(l).width > max)) && --size > 13);
    let small = H < 150 ? 15 : 18; do g.font = `400 ${small}px KNeonTexte, ${SYS}`; while (desc && g.measureText(desc).width > max && --small > 11);
    const tall = lines.length * size * 1.02 + (desc ? small * 1.35 : 0), y0 = Math.max(H < 150 ? 8 : 26, (H - tall) / 2 + (H < 150 ? 1 : 5));
    g.fillStyle = F.ink; g.textAlign = 'left'; g.font = `400 ${size}px KNeonTexte, ${SYS}`; lines.forEach((l, j) => g.fillText(l, x0 + 11, y0 + size * .8 + j * size * 1.02));
    if (desc) { g.font = `400 ${small}px KNeonTexte, ${SYS}`; g.fillText(desc, x0 + 11, y0 + lines.length * size * 1.02 + small * .98); }
    if (!on) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6a99a8'; g.fillRect(x0, 0, w, H); g.fillStyle = '#7fb4c4'; g.fillRect(0, 0, 102, H); g.globalCompositeOperation = 'source-over'; }
    return c;
  }
  // Moins de trois lieux : un étage libre porte trois étoiles en tubes, qui s'allument avec le dernier lieu.
  function etoiles(i, on, z) {
    const W = 264, H = 166, c = mk(W * z, H * z), g = c.getContext('2d'), F = FLOOR[i], v = g.createRadialGradient(132, 78, 20, 132, 83, 190); g.scale(z, z);
    v.addColorStop(0, F.cell); v.addColorStop(1, '#07131f'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, W, 1.5); g.fillStyle = 'rgba(210,230,235,.5)'; [[6, 6], [258, 6], [6, 160], [258, 160]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); });
    [[52, 88, 54], [132, 80, 76], [212, 88, 54]].forEach(([x, y, s]) => picto(g, '⭐', x, y, s, on ? 1 : 0));
    if (!on) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#7fb4c4'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    return c;
  }
  // La lumière d'un étage déborde sur le métal, le mur et les câbles d'à côté.
  function spill(g, i, y, l, H = 166) {
    const [r, v, b] = hex(FLOOR[i % 3].glow), q = g.createRadialGradient(212, y + H / 2, 40, 212, y + H / 2, 200), c = a => `rgba(${r},${v},${b},${a})`; q.addColorStop(0, c(0)); q.addColorStop(.42, c(.26)); q.addColorStop(1, c(0));
    g.save(); g.globalAlpha = l; g.globalCompositeOperation = 'lighter'; g.beginPath(); g.rect(-50, y - 120, 500, 406); g.rect(30, y, 264, H); g.clip('evenodd'); g.fillStyle = q; g.fillRect(-50, y - 120, 500, 406); g.restore();
  }
  function fin(g, w, h, t, o, { wrap, SYS }) {
    load('tour'); const u = Math.max(w / 390, h / 844), ox = (w - 390 * u) / 2, oy = (h - 844 * u) * .12, dpr = Math.min(2, g.canvas.width / w), key = [w, h, o.trio.map(p => p.id || p.name).join()].join();
    if (!stage || stage.key !== key) { const r = dice(13); stage = { key, on: [], drops: Array.from({ length: 58 }, () => [r() * 430, r() * 900, 12 + r() * 34, .6 + r() * .9, .25 + r() * .45]) }; }
    // une fois la page finie, ses grandes images sont rendues
    clearTimeout(fin.bye); fin.bye = setTimeout(() => { stage = null; spare.digits = {}; }, 2500);
    const N = o.trio.length, HIT = Fete.coups(N), etages = Math.max(3, N), pas = 534 / etages, HE = N > 3 ? pas - 8 : 166, Y = i => 169 + pas * i, z = Math.min(2.4, u * dpr), tour = N === 1 ? [null, o.trio[0], null] : Array.from({ length: etages }, (_, i) => o.trio[i]), etage = (i, on) => tour[i] ? floor(tour[i], i, on, z, SYS, wrap, HE, etages) : etoiles(i, on, z);
    // Le fond : la tour éteinte. Chaque étage y est fixé dès qu'il tient, on ne le redessine plus.
    if (!stage.base || !stage.tour && pic.tour) {
      const c = stage.base = mk(w * dpr, h * dpr), b = c.getContext('2d'); stage.tour = !!pic.tour; stage.done = 0;
      b.fillStyle = '#0c4a5a'; b.fillRect(0, 0, c.width, c.height); b.scale(dpr, dpr); b.translate(ox, oy); b.scale(u, u); if (pic.tour) b.drawImage(pic.tour, 0, 0, 390, 844);
      if (N > 3) { b.fillStyle = '#062a38'; b.fillRect(26, 165, 272, 530); }
      tour.forEach((p, i) => b.drawImage(etage(i, false), 30, Y(i), 264, HE));
    } else { const i = tour.findIndex((p, k) => !stage.on[k]); if (i >= 0) stage.on[i] = etage(i, true); }
    const L = tour.map((p, i) => lit(t - (p ? HIT[N === 1 ? 0 : i] : HIT[N - 1] + .3))), n = HIT.filter(x => t >= x).length;
    for (let i; (i = L.findIndex((l, k) => l === 1 && stage.on[k] && !(stage.done & 1 << k))) >= 0;) { stage.done |= 1 << i; const b = stage.base.getContext('2d'); b.drawImage(stage.on[i], 30, Y(i), 264, HE); spill(b, i, Y(i), 1, HE); }
    g.drawImage(stage.base, 0, 0, w, h);
    g.save(); g.translate(ox, oy); g.scale(u, u);
    L.forEach((l, i) => { if (!(stage.done & 1 << i) && l > 0 && stage.on[i]) { g.globalAlpha = l; g.drawImage(stage.on[i], 30, Y(i), 264, HE); spill(g, i, Y(i), l, HE); } });
    // Le score : une enseigne, un petit sursaut à chaque lieu.
    const s = String(o.score - o.trio.length + n), tot = String(o.total), fit = Math.min(1, 246 / (wide(s) * .098 + 12 + (190 + wide(tot)) * .054)), size = 98 * fit, W = wide(s) * size / 1000, last = n ? t - HIT[n - 1] : 9, pop = 1 + .07 * Math.sin(clamp(last / .22) * Math.PI);
    g.save(); g.translate(40 + W / 2, 110); g.scale(pop, pop); number(g, s, [1, 0], 0, 0, size); g.restore();
    const S = 54 * fit, tx = 40 + W + 14, bar = S * .2, base = 110 + size * .36, put = (y, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(tx, y); g.lineTo(tx + bar * .8, y); g.lineTo(tx + bar * 2.1, y - S * .8); g.lineTo(tx + bar * 1.3, y - S * .8); g.fill(); g.fillText(tot, tx + bar * 2.3, y); };
    g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `400 ${S}px KNeon, ${SYS}`; for (let k = 5; k > 0; k--) put(base + k, '#0a2f3a'); put(base, '#eafcff');
    // La pluie tombe devant.
    g.strokeStyle = '#fff'; g.lineCap = 'round'; const f = clamp(t / .4);
    stage.drops.forEach(([x, y, l, k, a]) => { const v = (y + t * 520 * k) % 900 - 30, X = x - v * .13; g.globalAlpha = a * f; g.lineWidth = k; g.beginPath(); g.moveTo(X, v); g.lineTo(X - l * .13, v + l); g.stroke(); });
    g.globalAlpha = 1; g.restore();
  }

  /* ---------- La grande fête : toute la façade s'allume, une enseigne par lieu ---------- */
  let facade = null;
  const CASES = [['#0d4c66', '#ffeeb4'], ['#5c0f22', '#ff6a3a'], ['#1c2f86', '#4fe8ff'], ['#4a1266', '#ff7ae0']];
  function grande(g, w, h, t, o, { semis, tombe, rangs, out, SYS }) {
    load('tour'); const N = o.trio.length, S = semis(N, 28, 172, 268, 518, 96), hit = tombe(N, S.c), end = hit[N - 1], f = t - end - .2, u = Math.max(w / 390, h / 844), ox = (w - 390 * u) / 2, oy = (h - 844 * u) * .12, dpr = Math.min(2.5, g.canvas.width / w), z = u * dpr;
    if (!facade || facade.o !== o || facade.w !== w || facade.h !== h || facade.plein !== !!pic.tour) {
      const c = S.s * .93, r = dice(13), base = mk(w * dpr, h * dpr), b = base.getContext('2d'); b.fillStyle = '#0c4a5a'; b.fillRect(0, 0, base.width, base.height); b.scale(dpr, dpr); b.translate(ox, oy); b.scale(u, u); if (pic.tour) b.drawImage(pic.tour, 0, 0, 390, 844); b.fillStyle = '#062a38'; b.fillRect(26, 165, 272, 530); b.fillStyle = 'rgba(0,0,0,.28)'; b.fillRect(26, 165, 272, 5); b.fillRect(26, 165, 4, 530);
      facade = { o, w, h, plein: !!pic.tour, c, base, tole: [], signe: new Map(), drops: Array.from({ length: 58 }, () => [r() * 430, r() * 900, 12 + r() * 34, .6 + r() * .9, .25 + r() * .45]) };
      // Une case : sa tôle, ses rivets, son pictogramme en tubes. Les mêmes servent plusieurs fois.
      facade.fais = (i, on) => { const j = i % 4, p = which(o.trio[i].emoji), key = on ? [p, j].join() : p; if (!facade.signe.has(key)) { const a = mk(c * 1.4 * z, c * 1.4 * z), q = a.getContext('2d'); q.scale(z, z); q.translate(c * .2, c * .2); if (on) { const l = q.createRadialGradient(c / 2, c / 2, c * .3, c / 2, c / 2, c * .7); const [R, V, B] = hex(CASES[j][1]); l.addColorStop(0, `rgba(${R},${V},${B},.6)`); l.addColorStop(1, `rgba(${R},${V},${B},0)`); q.fillStyle = l; q.fillRect(-c * .2, -c * .2, c * 1.4, c * 1.4); }
        const v = q.createRadialGradient(c / 2, c * .46, c * .06, c / 2, c / 2, c * .8); v.addColorStop(0, on ? CASES[j][0] : '#123a48'); v.addColorStop(1, on ? '#0a1a2c' : '#07202c'); q.fillStyle = v; q.beginPath(); q.roundRect ? q.roundRect(0, 0, c, c, c * .07) : q.rect(0, 0, c, c); q.fill(); q.strokeStyle = on ? CASES[j][1] : '#24505e'; q.globalAlpha = on ? .8 : 1; q.lineWidth = Math.max(.6, c * .018); q.stroke(); q.globalAlpha = 1; picto(q, o.trio[i].emoji, c / 2, c / 2, c * .82, on ? 1 : 0); if (!on) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(8,40,54,.5)'; q.fillRect(0, 0, c, c); } facade.signe.set(key, a); } return facade.signe.get(key); };
      o.trio.forEach((_, i) => { const [x, y] = S.at(i); b.drawImage(facade.fais(i, 0), x - c * .7, y - c * .7, c * 1.4, c * 1.4); });
    }
    const F = facade, { c } = F, met = (q, i, a = 1) => { const [x, y] = S.at(i); q.globalAlpha = a; q.drawImage(F.fais(i, 1), x - c * .7, y - c * .7, c * 1.4, c * 1.4); q.globalAlpha = 1; }; clearTimeout(F.bye); F.bye = setTimeout(() => { if (facade === F) facade = null; }, 1500);
    if (!F.liste) F.liste = o.trio.map((_, i) => i); if (F.liste.length) F.fais(F.liste.shift(), 1); // préparées d'avance, une par image
    g.globalAlpha = 1; g.drawImage(F.base, 0, 0, w, h); g.save(); g.translate(ox, oy); g.scale(u, u);
    // Le courant saute, puis tout se rallume ensemble.
    const noir = f > .12 && f < .34, tout = f >= .34 ? lit(f - .34) : 1; const B = rangs(g, o, 390, 844, S, hit, t, (q, i) => met(q, i), { z });
    if (B) { // une longue liste : une rangée d'enseignes par coup de courant
      if (!noir && f < .34) B.montre(g, .42, (l, s) => { g.globalAlpha = lit(s); B.rangee(g, l); });
      else if (!noir) { g.globalAlpha = tout; B.bloc(g); g.globalAlpha = 1; }
      if (f > .8) { g.save(); g.globalCompositeOperation = 'lighter'; B.chacune(g, (l, y) => { const a = Math.max(0, Math.sin((f - .8) * 6 - y / 80)) ** 8; if (a > .05) { g.globalAlpha = a * .5; B.rangee(g, l); } }); g.restore(); }
    }
    if (!noir && !B) o.trio.forEach((_, i) => { const l = lit(t - hit[i]) * tout; if (l > 0) met(g, i, l); });
    if (f > .8 && !B) { g.save(); g.globalCompositeOperation = 'lighter'; o.trio.forEach((_, i) => { const [x, y] = S.at(i), a = Math.max(0, Math.sin((f - .8) * 6 - (x + y) / 80)) ** 8; if (a > .05) met(g, i, a * .5); }); g.restore(); }
    // Le cadre d'ampoules : elles courent autour de la façade.
    const tour = [], pas = 14.6; for (let x = 30; x < 296; x += pas) tour.push([x, 167.5]); for (let y = 170; y < 694; y += pas) tour.push([296, y]); for (let x = 294; x > 28; x -= pas) tour.push([x, 693]); for (let y = 690; y > 168; y -= pas) tour.push([28, y]);
    const part = (hit.filter(x => t >= x).length / N) * tour.length; tour.forEach(([x, y], i) => { const on = !noir && i < part && (f < .34 || (i + Math.floor(t * 9)) % 3 > 0); g.fillStyle = on ? '#fff2b8' : '#3a5a60'; if (on) { g.globalAlpha = .3; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.globalAlpha = 1; } g.beginPath(); g.arc(x, y, 2.1, 0, TAU); g.fill(); });
    // Le titre en tubes : rose, un halo, un cœur clair.
    const e = noir ? .12 : f >= .34 ? tout : lit(t - .35), m = o.titre; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; let s = 50; do g.font = `400 ${s}px KNeonTexte, ${SYS}`; while (g.measureText(m).width > 238 && --s > 14); const y = 106 + s * .16;
    g.fillStyle = '#0a2f3a'; g.fillText(m, 164, y + 3); if (e > .1) { g.save(); g.globalAlpha = e; g.shadowColor = '#ff2f8e'; g.shadowBlur = 22 * dpr; g.fillStyle = '#ff5aa6'; g.fillText(m, 162, y); g.shadowBlur = 8 * dpr; g.fillText(m, 162, y); g.shadowBlur = 0; g.strokeStyle = '#ff4f9e'; g.lineWidth = 2.4; g.strokeText(m, 162, y); g.fillStyle = '#fff2f8'; g.fillText(m, 162, y); g.restore(); } else { g.fillStyle = '#5e7f8a'; g.fillText(m, 162, y); }
    s = 21; do g.font = `400 ${s}px KNeonTexte, ${SYS}`; while (g.measureText(o.sous).width > 236 && --s > 10); g.fillStyle = '#d8fbff'; g.globalAlpha = noir ? .35 : 1; g.shadowColor = '#39dcff'; g.shadowBlur = 9 * dpr; g.fillText(o.sous, 162, 142); g.shadowBlur = 0; g.globalAlpha = 1;
    // La pluie, qui prend la couleur des enseignes à la fin.
    g.lineCap = 'round'; const j = clamp(t / .4); F.drops.forEach(([x, y, l, k, a], i) => { const v = (y + t * 520 * k) % 900 - 30, X = x - v * .13; g.strokeStyle = f > .4 ? ['#ffd9ec', '#d2fbff', '#fff4cc'][i % 3] : '#fff'; g.globalAlpha = a * j; g.lineWidth = k; g.beginPath(); g.moveTo(X, v); g.lineTo(X - l * .13, v + l); g.stroke(); });
    g.globalAlpha = 1; g.restore();
  }
  /* ---------- Passages ---------- */
  // Grands passages : le courant saute. L'écran s'éteint par bandes, le suivant se rallume de même : une seule extinction, un seul allumage.
  function passage(o, P) {
    const { to, from, W, H, back } = o, parts = [], list = [];
    if (o.big) {
      const n = 9, h = Math.ceil(H / n) + 1, ms = 640;
      for (let i = 0; i < n; i++) {
        const e = P.edge(W, h, 'linear-gradient(#1a6179, #124b60 45%, #0d3a4c)'), r = (back ? n - 1 - i : i) / (n - 1), a = .02 + r * .26, b = .54 + r * .3;
        e.style.top = i * (H / n) + 'px'; parts.push(e);
        list.push([e, { opacity: [0, 0, 1, 1, 0, 0], offset: [0, a, a + .13, b, b + .16, 1] }, { duration: ms, easing: 'linear', fill: 'both' }]);
      }
      // le filament : une seule ligne claire, qui suit l'allumage
      const w = P.edge(W, 3, '#bff4ff'); parts.push(w);
      list.push([w, { transform: back ? [`translateY(${H}px)`, `translateY(${H}px)`, 'translateY(0px)'] : ['translateY(0px)', 'translateY(0px)', `translateY(${H}px)`], opacity: [0, .8, .15], offset: [0, .56, 1] }, { duration: ms, easing: 'linear', fill: 'both' }]);
      list.push([to, { opacity: [0, 0, 1, 1], offset: [0, .48, .49, 1] }, { duration: ms, easing: 'linear', fill: 'both' }]);
      return { parts, list };
    }
    // Entre deux menus : le rideau métallique d'une boutique descend, puis remonte sur la page suivante.
    const e = P.edge(W, H + 30, ''), ms = 560; e.classList.add('rideau'); const y = v => `translateY(${v}px)`;
    return { parts: [e], list: [[e, { transform: [y(-H - 30), y(0), y(0), y(-H - 30)], offset: [0, .42, .52, 1], easing: ['cubic-bezier(.5, .1, .7, 1)', 'linear', 'cubic-bezier(.4, 0, .3, 1)'] }, { duration: ms, fill: 'both' }], [to, { opacity: [0, 0, 1, 1], offset: [0, .46, .47, 1] }, { duration: ms, easing: 'linear', fill: 'both' }]] };
  }
  // Du choix à la flèche, on s'enfonce : la ruelle s'approche, la pluie file autour du nombre.
  function flair(back, { svg, edge, W, H, dice }) {
    const [ms, easing] = Passage.FLY.neon, box = $('deco'), d = box && box.neon ? box.neon.d : 300;
    document.querySelectorAll('.band .fond').forEach(n => n.animate({ transform: ['scale(1)', `scale(${zoom(d)})`] }, { duration: ms, easing, fill: 'both', direction: back ? 'reverse' : 'normal' }).finished.then(a => setTimeout(() => a.cancel(), 60), () => {}));
    const r = dice(23); let p = ''; for (let i = 0; i < 46; i++) { const a = r() * TAU, R = 90 + r() * 130, l = 26 + r() * 90, q = (v) => `${(W / 2 + Math.cos(a) * v).toFixed(0)} ${(H * .6 + Math.sin(a) * v * 1.3).toFixed(0)}`; p += `<path d="M${q(R)}L${q(R + l)}" stroke-width="${(.8 + r() * 1.4).toFixed(1)}" opacity="${(.25 + r() * .5).toFixed(2)}"/>`; }
    const e = edge(W, H, svg(W, H, `<g fill="none" stroke="#fff" stroke-linecap="round">${p}</g>`)); e.style.transformOrigin = '50% 60%';
    return [e, { transform: back ? ['scale(2.4)', 'scale(.7)'] : ['scale(.7)', 'scale(2.6)'], opacity: [0, .8, .6, 0] }];
  }

  /* ---------- Sons : interrupteur, grésillement, relais, pluie, et la nuit au synthétiseur ---------- */
  const kit = S => {
    const click = (c, o, t, p, f = 2600) => { S.noise(c, o, t, 'bandpass', f, 2.4, p, .012); S.osc(c, o, t, 'square', f * .16, f * .1, p * .35, .001, .018); };
    const relay = (c, o, t, p) => { S.osc(c, o, t, 'triangle', 190, 70, p, .001, .07); click(c, o, t, p * .7, 1500); click(c, o, t + .022, p * .3, 3200); };
    // Le tube : deux ondes du secteur, un souffle aigu qui grésille et s'installe.
    const buzz = (c, o, t, p, d) => { const w = S.low(c, o, t, 1400, 700, d, 1.4); [100, 200.7, 300.4].forEach((f, i) => S.osc(c, w, t, 'sawtooth', f, f, p / (1 + i * .8), .012, d)); [0, .045, .11].forEach((s, i) => S.noise(c, o, t + s, 'highpass', 5200, .8, p * [.7, .5, .32][i], .02)); };
    const pluie = (c, o, t, p, d) => { S.noise(c, o, t, 'bandpass', [3400, 2600], .5, p, d * .7, d * .3); S.noise(c, o, t, 'highpass', 7000, .5, p * .5, d * .7, d * .3); };
    const lead = (c, o, t, n, p, d) => { const w = S.low(c, o, t, 4200, 900, d, 2.4); [1, 1.006].forEach(k => S.osc(c, w, t, 'sawtooth', S.hz(n) * k, S.hz(n) * k, p * .5, .006, d)); S.osc(c, o, t, 'sine', S.hz(n), S.hz(n), p * .6, .006, d); };
    const bass = (c, o, t, n, p, d) => { const w = S.low(c, o, t, 1500, 240, d, 5); [1, 1.008].forEach(k => S.osc(c, w, t, 'sawtooth', S.hz(n) * k, S.hz(n) * k, p, .004, d)); S.osc(c, o, t, 'triangle', S.hz(n) * 2, S.hz(n) * 2, p * .45, .004, d * .8); };
    const pad = (c, o, t, ns, p, d) => { const w = S.low(c, o, t, 700, 2600, d, .9); ns.forEach(n => [-.004, .004].forEach(k => S.osc(c, w, t, 'sawtooth', S.hz(n) * (1 + k), S.hz(n) * (1 + k), p, d * .3, d * .75))); };
    return {
      tap: (c, o, t) => { click(c, o, t, .3); click(c, o, t + .035, .14, 3400); },
      pick: (c, o, t) => { relay(c, o, t, .34); buzz(c, o, t + .06, .07, .34); lead(c, o, t + .1, 7, .07, .3); lead(c, o, t + .18, 14, .08, .4); },
      back: (c, o, t) => { relay(c, o, t, .26); lead(c, o, t + .02, 14, .06, .16); lead(c, o, t + .1, 7, .06, .24); },
      arrive: (c, o, t) => { buzz(c, o, t, .08, .5); pluie(c, o, t, .05, 1.4); [2, 9, 14, 18].forEach((n, i) => S.echo((s, k) => lead(c, o, s, n, .1 * k, .5), t + .12 + i * .1, .21)); },
      done: (c, o, t) => { relay(c, o, t, .4); buzz(c, o, t + .04, .08, .3); [9, 14, 21].forEach((n, i) => lead(c, o, t + .08 + i * .075, n, .13, .5)); },
      stamp: (c, o, t, i) => { relay(c, o, t, .5); buzz(c, o, t + .03, .13, .42); lead(c, o, t + .2, [2, 9, 14][i], .13, .45); if (!i) pluie(c, o, t, .04, 1.3); },
      // Boucle originale en si mineur, 104 à la minute : basse en croches, nappe, caisse claire, une phrase en écho.
      // Le courant saute, revient, et la nuit démarre : huit temps en si mineur.
      grande: (c, o, t) => {
        relay(c, o, t - .05 < 0 ? t : t, .5); buzz(c, o, t + .16, .16, .5); relay(c, o, t + .15, .5); const B = 60 / 118, E = B / 2, D = t + .18; pad(c, o, D, [-10, -3, 2, 5], .022, B * 2.2); pad(c, o, D + B * 2, [-14, -7, 0, 5], .022, B * 2.2); pad(c, o, D + B * 4, [-12, -5, 4, 7], .022, B * 1.8); pad(c, o, D + B * 5.6, [-10, -3, 2, 9], .024, B * 2);
        [-34, -34, -22, -34, -38, -38, -26, -38, -36, -36, -24, -29].forEach((n, i) => bass(c, o, D + i * E, n, .2, E * .85)); bass(c, o, D + B * 6, -34, .25, 1.1); [0, 1, 2, 3, 4, 5, 6].forEach(i => S.kick(c, o, D + i * B, .4)); [1, 3, 5, 5.5, 5.75].forEach(i => S.snare(c, o, D + i * B, .15)); for (let i = 0; i < 24; i++) S.hat(c, o, D + i * E / 2, i % 2 ? .02 : .045, .02);
        [[0, 21], [1.5, 17], [2, 14], [3, 17], [4, 19], [5.5, 17], [6, 12], [7, 17], [8, 16], [9, 19], [10, 23], [11, 24], [12, 26]].forEach(([s, n]) => S.echo((x, k) => lead(c, o, x, n, .1 * k, s === 12 ? .9 : .32), D + s * E, E * 1.5)); [2, 9, 14, 17].forEach(n => lead(c, o, D + B * 6, n, .055, 1));
      },
      party: (c, o, t) => {
        const B = 60 / 104, E = B / 2;
        pad(c, o, t, [-10, -3, 2, 5], .022, B * 2.3); pad(c, o, t + B * 2, [-14, -7, 2, 5], .022, B * 2.4);
        for (let i = 0; i < 9; i++) { const n = i < 4 ? -34 : -38 + (i > 6 ? 5 : 0); if (i < 8) bass(c, o, t + i * E, n + (i % 4 === 3 ? 12 : 0), .2, E * .85); }
        [0, 2].forEach(i => S.kick(c, o, t + i * B, .42)); [1, 3].forEach(i => S.snare(c, o, t + i * B, .16)); for (let i = 0; i < 16; i++) S.hat(c, o, t + i * E / 2, i % 2 ? .02 : .045, .02);
        [[0, 14], [1.5, 17], [2, 21], [3.5, 19], [4, 14], [5.5, 9], [6, 12], [7, 14]].forEach(([s, n]) => S.echo((x, k) => lead(c, o, x, n, .1 * k, .34), t + s * E, E * 1.5));
        bass(c, o, t + B * 4, -34, .24, .7); S.kick(c, o, t + B * 4, .4); [2, 9, 14, 17].forEach(n => lead(c, o, t + B * 4, n, .06, .8)); pluie(c, o, t, .035, 3);
      }
    };
  };
  return { make, quest, turn, band, cut, fin, grande, passage, flair, kit, picto };
})();
Styles.add('neon', {
  fonts: ['KNeon', 'KNeonTexte', 'KNeonLed', 'KNeonUnite'], long: 5.2,
  ...Neon, band: (b, { d }) => Neon.band(b, d), fly: [680, 'cubic-bezier(.4, .2, .12, 1)'],
});
