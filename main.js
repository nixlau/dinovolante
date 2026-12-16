// Dino Volante — wrapper Electron
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

// Una sola istanza del gioco alla volta
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 400,
    minHeight: 400,
    backgroundColor: '#14112b',
    title: 'Dino Volante',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });

  if (process.platform === 'darwin') {
    // Su macOS serve un menu minimo, altrimenti Cmd+Q / Cmd+H / Cmd+M non funzionano
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Dino Volante', submenu: [
        { role: 'about', label: 'Informazioni su Dino Volante' },
        { type: 'separator' },
        { role: 'hide', label: 'Nascondi Dino Volante' },
        { role: 'hideOthers', label: 'Nascondi altre' },
        { role: 'unhide', label: 'Mostra tutte' },
        { type: 'separator' },
        { role: 'quit', label: 'Esci da Dino Volante' }
      ]},
      { label: 'Vista', submenu: [
        { role: 'togglefullscreen', label: 'Schermo intero' }
      ]},
      { role: 'windowMenu', label: 'Finestra' }
    ]));
  } else {
    Menu.setApplicationMenu(null);
  }
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => { win.show(); win.focus(); });

  // F11 = schermo intero 
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });

  // Eventuali link esterni si aprono nel browser, non nella finestra del gioco
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
