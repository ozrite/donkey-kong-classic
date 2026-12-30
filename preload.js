/*
 * Preload script — runs before the renderer page loads.
 * Exposes a small, safe bridge between the Electron main process
 * (native menu bar, dialogs) and the game canvas.
 * Developed and built by Asad Rashid.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dkBridge', {
  /* main -> renderer: menu bar actions (new-game, pause, chapter-N, ...) */
  onMenu: (callback) => {
    ipcRenderer.on('menu', (_event, action) => callback(action));
  },
  onPause: (callback) => {
    ipcRenderer.on('pause-state', (_event, paused) => callback(paused));
  },
  /* renderer -> main: game state updates (progress unlocks, mute checkbox) */
  send: (channel, payload) => {
    ipcRenderer.send(channel, payload);
  },
  platform: process.platform,
});
