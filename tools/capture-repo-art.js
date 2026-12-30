'use strict';
/* Capture real gameplay and repository artwork without opening a visible window. */
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'assets');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function capture(window, name) {
  const image = await window.webContents.capturePage();
  fs.writeFileSync(path.join(OUT, name), image.toPNG());
  console.log(`Captured docs/assets/${name} (${image.getSize().width}x${image.getSize().height})`);
}

async function waitForState(window, expected) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const state = await window.webContents.executeJavaScript('window.__DK_DEBUG__?.state');
    if (state === expected) return;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for game state: ${expected}`);
}

async function key(window, value) {
  const script = `(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '${value}', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: '${value}', bubbles: true }));
  })()`;
  await window.webContents.executeJavaScript(script);
}

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const window = new BrowserWindow({
    width: 800,
    height: 722,
    useContentSize: true,
    show: false,
    backgroundColor: '#080a1c',
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  try {
    await window.loadFile(path.join(ROOT, 'renderer', 'index.html'));
    await sleep(900);
    await capture(window, 'title-screen.png');

    await window.webContents.executeJavaScript('window.__DK_DEBUG__.forceChapter(0)');
    await sleep(600);
    await key(window, 'Enter');
    await waitForState(window, 'play');
    await sleep(1800);
    await capture(window, 'gameplay.png');

    await key(window, 'Escape');
    await waitForState(window, 'pause');
    await key(window, 'c');
    await waitForState(window, 'chapters');
    await sleep(350);
    await capture(window, 'chapter-select.png');

    await window.setContentSize(1280, 640);
    await window.loadFile(path.join(OUT, 'social-preview.svg'));
    await sleep(350);
    await capture(window, 'social-preview.png');
  } finally {
    window.destroy();
    app.quit();
  }
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
