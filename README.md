# Dino Volante — Vice City Adriatica

Gestionale di vita nella Pescara del 1961, in finta 3D alla GTA2.

## Struttura
```
web/index.html     ← il gioco come pagina web (Three.js e font da internet)
app/index.html     ← la stessa pagina per le app, con Three.js e font in locale (generata)
app/vendor, app/fonts
main.js            ← finestra Electron (Windows e macOS)
capacitor.config.json ← app Android
build/             ← icone e afterPack.js
tools/make_app.py  ← rigenera app/index.html da web/index.html
```

## Aggiornare il gioco
1. Copia la nuova versione in `web/index.html`.
2. `python3 tools/make_app.py`
3. Alza `"version"` in `package.json`, fai commit e push.
4. Per una Release: `git tag v0.2.0 && git push --tags`.

## Build automatiche (GitHub Actions)
Ogni push su `main` crea, tra gli Artifacts della run:
- **Windows**: `DinoVolante-Setup-x.y.z.exe` (installer) e `DinoVolante-Portable-x.y.z.exe`
- **macOS**: `DinoVolante-x.y.z-universal.dmg` (Intel + Apple Silicon) e zip
- **Android**: `DinoVolante-….apk` (solo orizzontale)

Ogni tag `vX.Y.Z` pubblica anche una Release con tutti i file.

## Primo avvio
- **Windows**: SmartScreen → *Ulteriori informazioni* → *Esegui comunque* (exe non firmato).
- **macOS**: avviso "Apple non può verificare…" → Impostazioni di Sistema → Privacy e sicurezza → *Apri comunque*.
  Oppure: `xattr -cr "/Applications/Dino Volante.app"`.
- **Android**: consenti l'installazione da origini sconosciute per il browser o il file manager.

I salvataggi stanno nella memoria del browser interno di ogni app (in chiesa, come nel gioco).
