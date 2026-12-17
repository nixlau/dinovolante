# Dino Volante HD

La versione con la grafica pesante. Vive nel ramo **`hd`** e non tocca i file del gioco:
il gioco base resta su `main` (web/*.html) e la parte HD è uno "strato" che si aggiunge
sopra a tutti e tre gli atti al momento della build.

## Come funziona

```
web/index.html, web/atto2.html, web/atto3.html   ← il gioco base, identico a main
hd/src/*.js                                      ← lo strato grafico HD (un solo codice per i tre atti)
hd/vendor/three-r128-postfx.js                   ← post-produzione di Three.js r128 (bloom)
tools/make_hd.py                                 ← inserisce l'HD nei tre atti
hd/electron-builder.hd.js, hd/build/             ← nome, id e icone dell'app HD
.github/workflows/build-hd.yml                   ← exe, dmg e apk della HD
```

`tools/make_hd.py` inserisce il codice HD in tre punti di ogni atto:

| file in `hd/src` | dove finisce | cosa fa |
|---|---|---|
| `0*.js` | subito dopo `three.min.js` | sceglie la qualità, chiede la scheda video più potente |
| `1*.js`, `2*.js` | dentro il gioco, dopo `const tex=` | renderer, materiali PBR, macchine e persone 3D |
| `3*.js`, `4*.js` | dentro il gioco, alla fine | palazzi, suolo, acqua, alberi, lampioni, luce e resa |

Se un giorno il gioco base cambia e un punto di aggancio sparisce, `make_hd.py` si ferma con un
errore chiaro (meglio che pubblicare una HD rotta). Ogni parte HD è isolata: se una fallisce,
il gioco continua a funzionare con la grafica normale per quella parte.

## Le correzioni di main entrano da sole

La build HD su GitHub unisce l'ultima versione di `main` prima di compilare: ogni bug corretto
sul gioco base finisce anche nella HD alla build successiva. Per allineare anche il ramo:

```
git checkout hd && git merge main
```

Non ci sono conflitti, perché il ramo `hd` non modifica nessun file del gioco.

## Provare in locale

```
python3 tools/make_hd.py                                   # → hd/out/web/*.html (Three.js da internet)
python3 tools/make_app.py && python3 tools/make_hd.py --app # → hd/out/app/ (tutto in locale)
```

## Nel gioco

- **F9** (o il bottone sulla schermata del titolo, o il menu FREGHETE): qualità ULTRA → ALTA → MEDIA.
  Di base: ULTRA sul computer, ALTA sul telefono. Se va sotto i 24 fps la qualità scende da sola.
- **P** (o il menu FREGHETE): contatore di FPS, chiamate di disegno e triangoli.

## Cosa c'è nella HD

- Sole che si muove con l'ora del gioco (ombre lunghe all'alba e al tramonto), luna di notte, cielo e riflessi.
- Palazzi con facciate disegnate (persiane, tapparelle, vetrine con insegne, portoni, zoccolo in travertino),
  cornicioni, balconi in ferro battuto, tende da sole, tetti in coppi o terrazzi con cisterne, antenne,
  comignoli, vasi e panni stesi. Le scritte dei luoghi sui tetti di notte diventano insegne al neon.
- Persone 3D che camminano (vestiti, capelli e cappelli dai dati del gioco) e macchine 3D
  (Seicento, Cinquecento, Giulietta, berline, Ferrari) con fari, stop e fascio di luce di notte.
- Asfalto, marciapiedi, sampietrini, sabbia, prato, massicciata e assi del molo con rilievo;
  cordoli in pietra; ombre di contatto ai piedi dei palazzi.
- Mare e fiume con onde, schiuma sulla battigia e riflessi del sole.
- Pini a ombrello, latifoglie, oleandri e palme mossi dal vento (più forte nei giorni di maestrale, con la sabbia).
- Lampioni con la pozza di luce; finestre che si accendono la sera e si spengono a notte fonda.
- Telecamera leggermente inclinata, che in macchina guarda avanti; sagoma di Dino quando è dietro un palazzo.
- Fumo dello scarico (nero se la macchina è guasta), fumo delle gomme in sbandata, scintille negli urti.
- Bloom, toni cinematografici, vignettatura, grana da pellicola e un'atmosfera diversa per ogni epoca
  (1961 caldo, Monaco 1964 più freddo, 1985 con più magenta).
- La città è divisa in quartieri: si disegna solo quello che si vede.
