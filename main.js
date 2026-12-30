/*
 * =====================================================================
 *  DONKEY KONG CLASSIC — Electron Edition
 *  Main process: window creation + native menu bar + app lifecycle
 *
 *  Developed and built by: Asad Rashid
 *  A non-commercial fan tribute to the 1981 arcade classic by Nintendo.
 * =====================================================================
 */
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const DEVELOPER = 'Asad Rashid';

app.name = 'Donkey Kong Classic'; // shown in the macOS app menu & used for userData paths

const CHAPTER_NAMES = [
  'The First Girder',
  'The Fat Factory',
  "Jumpman's Challenge",
  'The Cement Factory',
  'The Skyline Swing',
  'The Warehouse Labyrinth',
  'The Clockwork Tower',
  'The Golden Rooftop',
];

let win = null;
let pageReady = false;
const menuQueue = [];
let unlocked = 1; // highest chapter number the player may start

/* ------------------------------------------------------------ prefs */
function prefsPath() {
  return path.join(app.getPath('userData'), 'dk-prefs.json');
}
function loadPrefs() {
  try {
    const data = JSON.parse(fs.readFileSync(prefsPath(), 'utf8'));
    unlocked = Math.max(1, Math.min(CHAPTER_NAMES.length, data.unlocked | 0));
  } catch (e) {
    unlocked = 1;
  }
}
function savePrefs() {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(prefsPath(), JSON.stringify({ unlocked, version: app.getVersion() }, null, 2));
  } catch (e) {
    /* prefs are cosmetic; never block the game */
  }
}

/* --------------------------------------------------------- messaging */
function sendToGame(action) {
  if (win && !win.isDestroyed()) {
    if (pageReady) win.webContents.send('menu', action);
    else menuQueue.push(action);
  }
}
function flushQueue() {
  pageReady = true;
  while (menuQueue.length) win.webContents.send('menu', menuQueue.shift());
}

/* ---------------------------------------------------------- about box */
function showAbout() {
  dialog.showMessageBox(win, {
    type: 'info',
    title: 'About Donkey Kong Classic',
    message: 'Donkey Kong Classic — Electron Edition',
    detail: [
      `Version ${app.getVersion()}`,
      '',
      `Developer / Builder: ${DEVELOPER}`,
      'A cross-platform HTML5 Canvas tribute to the 1981 arcade',
      'classic "Donkey Kong". Climb the girders, dodge the barrels,',
      'and rescue Pauline across 8 chapters.',
      '',
      `Engine: Electron ${process.versions.electron}`,
      `Chromium ${process.versions.chrome} · Node ${process.versions.node}`,
      `Platform: ${process.platform} (${process.arch})`,
      '',
      'Fan-made, non-commercial. Donkey Kong is a trademark of Nintendo.',
    ].join('\n'),
    buttons: ['OK'],
  });
}

/* ----------------------------------------------------------- window */
function createWindow() {
  win = new BrowserWindow({
    width: 880,
    height: 780,
    minWidth: 640,
    minHeight: 560,
    useContentSize: false,
    autoHideMenuBar: false, // keep the Windows/Linux in-window menu visible
    fullscreen: false,
    backgroundColor: '#000010',
    title: 'Donkey Kong Classic',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('did-finish-load', flushQueue);
  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });
  if (process.platform !== 'darwin') {
    win.setMenu(Menu.getApplicationMenu());
    win.setMenuBarVisibility(true);
  }
  win.on('closed', () => { win = null; });
}

/* ---------------------------------------------------------- menu bar */
function buildMenu() {
  const isMac = process.platform === 'darwin';

  const chapterSubmenu = CHAPTER_NAMES.map((name, i) => ({
    label: `Chapter ${i + 1} — ${name}${unlocked >= i + 1 ? '' : '  (locked)'}`,
    accelerator: `CmdOrCtrl+${i + 1}`,
    enabled: unlocked >= i + 1,
    click: () => sendToGame('chapter-' + (i + 1)),
  }));

  const template = [
    /* macOS application menu */
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { label: `About ${app.name}`, click: showAbout },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),

    /* Game menu */
    {
      label: 'Game',
      submenu: [
        { label: 'New Game', accelerator: 'CmdOrCtrl+N', click: () => sendToGame('new-game') },
        {
          label: 'Endless Run',
          accelerator: 'CmdOrCtrl+E',
          click: () => sendToGame('endless'),
        },
        {
          label: 'Restart Chapter',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => sendToGame('restart'),
        },
        {
          label: 'Pause / Resume',
          accelerator: 'CmdOrCtrl+P',
          click: () => sendToGame('toggle-pause'),
        },
        { type: 'separator' },
        { label: 'Select Chapter…', accelerator: 'CmdOrCtrl+S', click: () => sendToGame('show-chapters') },
        { label: 'Jump to Chapter', submenu: chapterSubmenu },
        { type: 'separator' },
        {
          id: 'mute',
          label: 'Mute Sound',
          type: 'checkbox',
          checked: false,
          click: (item) => sendToGame(item.checked ? 'mute-on' : 'mute-off'),
        },
        { type: 'separator' },
        ...(isMac ? [] : [{ role: 'quit', label: 'Quit Game' }]),
      ],
    },

    /* View menu */
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },

    /* Window menu */
    {
      label: 'Window',
      role: 'windowMenu',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [{ type: 'separator' }, { role: 'front' }, { type: 'separator' }, { role: 'window' }]
          : [{ role: 'close' }]),
      ],
    },

    /* Help menu */
    {
      role: 'help',
      label: 'Help',
      submenu: [
        { label: 'How to Play', accelerator: 'F1', click: () => sendToGame('show-help') },
        { label: 'Chapter Details', accelerator: 'F2', click: () => sendToGame('show-chapters') },
        { label: 'Credits', click: () => sendToGame('show-credits') },
        { type: 'separator' },
        { label: 'About Donkey Kong Classic', click: showAbout },
        {
          label: 'Electron Documentation',
          click: () => shell.openExternal('https://www.electronjs.org/docs'),
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ------------------------------------------- renderer -> main events */
ipcMain.on('init', (_e, n) => {
  if (typeof n === 'number' && n > unlocked) {
    unlocked = n;
    savePrefs();
    buildMenu();
  }
});
ipcMain.on('progress', (_e, n) => {
  if (typeof n === 'number' && n > unlocked) {
    unlocked = n;
    savePrefs();
    buildMenu();
    sendToGame('toast-unlocked');
  }
});
ipcMain.on('game-action', (_e, action) => {
  /* The visible in-window toolbar uses the same actions as the native menu. */
  const allowed = new Set([
    'new-game', 'endless', 'restart', 'toggle-pause', 'show-chapters',
    'show-help', 'show-credits', 'toggle-fullscreen',
  ]);
  if (allowed.has(action)) {
    if (action === 'toggle-fullscreen') {
      if (win) win.setFullScreen(!win.isFullScreen());
    } else sendToGame(action);
  }
});
ipcMain.on('pause-state', (_e, paused) => {
  if (win && !win.isDestroyed()) win.webContents.send('pause-state', !!paused);
});
ipcMain.on('mute-state', (_e, on) => {
  const menu = Menu.getApplicationMenu();
  const item = menu && menu.getMenuItemById('mute');
  if (item) item.checked = !!on;
});

/* ------------------------------------------------------ app lifecycle */
app.whenReady().then(() => {
  loadPrefs();
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
