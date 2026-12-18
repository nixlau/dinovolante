// Dino Volante HD — avvio dell'app: chiede a Windows la scheda video dedicata (Nvidia/AMD)
// invece di quella integrata Intel, poi parte esattamente come il gioco base (main.js).
const { app } = require('electron');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
require('./main.js');
