'use strict';
const { spawn } = require('child_process');
const path = require('path');
const ROOT = require('path').join(__dirname, '..');
const electron = require('electron');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const child = spawn(electron, ['.', '--remote-debugging-port=9223'], {
    cwd: ROOT,
    env: { ...process.env, ELECTRON_ENABLE_LOGGING: '1' },
    stdio: 'ignore',
  });
  let ws;
  try {
    let page;
    for (let i = 0; i < 60 && !page; i++) {
      await delay(250);
      try {
        const targets = await (await fetch('http://127.0.0.1:9223/json/list')).json();
        page = targets.find((t) => t.type === 'page' && t.url.includes('renderer/index.html'));
      } catch (_) {}
    }
    if (!page) throw new Error('Electron page did not become available');

    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, { resolve, reject });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    const waitState = async (wanted) => {
      for (let i = 0; i < 100; i++) {
        const state = await evaluate('window.__DK_DEBUG__ && window.__DK_DEBUG__.state');
        if (state === wanted) return;
        await delay(100);
      }
      throw new Error('State did not become ' + wanted + '; currently ' + await evaluate('window.__DK_DEBUG__.state'));
    };
    const key = async (key, type) => evaluate(`window.dispatchEvent(new KeyboardEvent('${type}', {key:'${key}', bubbles:true}))`);

    let toolbarReady = false;
    for (let i = 0; i < 60 && !toolbarReady; i++) {
      toolbarReady = await evaluate("!!document.getElementById('menuBar') && !!window.__DK_DEBUG__");
      if (!toolbarReady) await delay(100);
    }
    if (!toolbarReady) throw new Error('Game DOM did not finish loading');

    const toolbar = await evaluate(`(() => { const e=document.getElementById('menuBar'); const r=e.getBoundingClientRect(); return {visible:getComputedStyle(e).display!=='none',height:r.height,menus:document.querySelectorAll('.menu-title').length,pause:!!document.getElementById('pauseButton')}; })()`);
    if (!toolbar.visible || toolbar.height < 35 || toolbar.menus !== 3 || !toolbar.pause)
      throw new Error('Visible toolbar missing or incorrect: ' + JSON.stringify(toolbar));
    console.log('PASS [toolbar]: visible Game/View/Help menu and Pause button (' + toolbar.height + 'px)');

    await evaluate('window.__DK_DEBUG__.forceChapter(0)');
    await waitState('story');
    await delay(400); // Story confirmation is enabled after the first 20 frames.
    await key('Enter', 'keydown');
    await key('Enter', 'keyup');
    await waitState('play');
    console.log('PASS [story-flow]: Enter confirms the chapter story and reaches gameplay');

    await key('Escape', 'keydown');
    await key('Escape', 'keyup');
    await waitState('pause');
    console.log('PASS [escape-pause]: Escape pauses live gameplay');
    await key('Escape', 'keydown');
    await key('Escape', 'keyup');
    await waitState('play');
    console.log('PASS [escape-resume]: Escape resumes gameplay');

    await evaluate("document.getElementById('pauseButton').click()");
    await waitState('pause');
    console.log('PASS [click-pause]: toolbar Pause button pauses the game');
    await evaluate("document.getElementById('pauseButton').click()");
    await waitState('play');
    console.log('PASS [click-resume]: toolbar button resumes the game');

    await evaluate("document.querySelector('.menu-title').click()");
    const dropdownVisible = await evaluate("getComputedStyle(document.querySelector('.dropdown')).display !== 'none'");
    if (!dropdownVisible) throw new Error('Game dropdown did not open');
    console.log('PASS [dropdown]: Game menu opens visibly');

    await evaluate("document.querySelector('[data-action=show-chapters]').click()");
    await waitState('chapters');
    console.log('PASS [chapter-select]: Chapter Select opens from the visible Game menu');
    await key('Escape', 'keydown');
    await key('Escape', 'keyup');
    await waitState('pause');
    await key('Escape', 'keydown');
    await key('Escape', 'keyup');
    await waitState('play');
    console.log('PASS [chapter-select-exit]: Escape returns from Chapter Select and resumes safely');
    console.log('ALL ELECTRON UI TESTS PASSED');
  } finally {
    if (ws) ws.close();
    child.kill('SIGTERM');
  }
})().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
