// Configurazione di electron-builder per Dino Volante HD.
// Parte da quella del gioco base (package.json → "build") e cambia solo nome, id e file:
// così le due app si installano una accanto all'altra.
const base = require('../package.json').build;

module.exports = {
  ...base,
  appId: 'it.nicola.dinovolante.hd',
  productName: 'Dino Volante HD',
  extraMetadata: { main: 'main-hd.js' },
  files: [
    'main.js',
    { from: 'hd', to: '.', filter: ['main-hd.js'] },
    { from: 'hd/build', to: 'build', filter: ['icon.png'] },
    { from: 'hd/out/app', to: 'app', filter: ['**/*'] }
  ],
  nsis: { ...base.nsis, shortcutName: 'Dino Volante HD', artifactName: 'DinoVolante-HD-Setup-${version}.exe' },
  portable: { artifactName: 'DinoVolante-HD-Portable-${version}.exe' },
  mac: { ...base.mac, artifactName: 'DinoVolante-HD-${version}-mac-${arch}.${ext}' },
  dmg: { ...base.dmg, artifactName: 'DinoVolante-HD-${version}-${arch}.${ext}', title: 'Dino Volante HD' }
};
