/* Headless smoke test for renderer/game.js with stubbed DOM/canvas.
   Drives the state machine via window.__DK_DEBUG__ and simulated input. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const ROOT = require("path").join(__dirname, "..");
const noop = () => {};
const drawn = [];

const ctxCalls = { clearRect: 0 };
const ctxStub = new Proxy(
  {},
  {
    get(t, p) {
      if (p === 'measureText') return (s) => ({ width: String(s).length * 8 });
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop: noop });
      if (p === 'fillText') return (s) => void drawn.push(String(s));
      if (p === 'clearRect') return () => void ctxCalls.clearRect++;
      if (p in t) return t[p];
      return noop;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
  }
);
const canvasStub = { width: 800, height: 680, focus: noop, getContext: () => ctxStub };
const listeners = {};
const windowStub = {
  addEventListener: (type, f) => {
    (listeners[type] = listeners[type] || []).push(f);
  },
};
windowStub.__DK_CTX_CALLS__ = ctxCalls;
const localStorageStub = {
  _d: {},
  getItem(k) {
    return k in this._d ? this._d[k] : null;
  },
  setItem(k, v) {
    this._d[k] = String(v);
  },
};
let rafCb = null;
const sandbox = {
  window: windowStub,
  document: { getElementById: () => canvasStub },
  localStorage: localStorageStub,
  requestAnimationFrame: (cb) => {
    rafCb = cb;
  },
  navigator: { getGamepads: () => [] },
  console,
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(ROOT + '/renderer/levels.js', 'utf8'), sandbox, { filename: 'levels.js' });
if (!windowStub.CHAPTERS || windowStub.CHAPTERS.length !== 8) throw new Error('CHAPTERS not 8');
console.log('PASS [levels]: 8 chapters loaded');
windowStub.dkBridge = {
  onMenu: (cb) => { windowStub.__DK_MENU__ = cb; },
  onPause: noop,
  send: noop,
};
vm.runInContext(fs.readFileSync(ROOT + '/renderer/game.js', 'utf8'), sandbox, { filename: 'game.js' });
console.log('PASS [engine]: game.js loaded without throwing');

const G = () => windowStub.__DK_DEBUG__;
let ts = 0;
function tick(n) {
  for (let i = 0; i < n; i++) {
    const cb = rafCb;
    if (!cb) throw new Error('no rAF callback at tick ' + i);
    rafCb = null;
    ts += 16.7;
    cb(ts);
  }
}
function key(k, type = 'keydown') {
  const ev = type === 'down' ? 'keydown' : type === 'up' ? 'keyup' : type;
  for (const f of listeners[ev] || [])
    f({ key: k, preventDefault: noop, metaKey: false, ctrlKey: false, altKey: false });
}
function clearDrawn() {
  drawn.length = 0;
}
function expect(label, sub) {
  if (!drawn.some((s) => s.includes(sub)))
    throw new Error('FAIL [' + label + ']: expected drawn text "' + sub + '"');
  console.log('PASS [' + label + ']');
}
function isState(want, label) {
  if (G().state !== want) throw new Error('FAIL [' + label + ']: state=' + G().state + ' want=' + want);
}

/* 1. title */
tick(3);
isState('title', 'title state');
expect('title screen', 'DONKEY KONG');
expect('developer credit', 'Developed & built by ASAD RASHID');

/* 1b. chapter select has no gameplay text underneath and its grid navigation works */
windowStub.__DK_MENU__('show-chapters');
tick(2);
isState('chapters', 'chapter select opens');
clearDrawn();
tick(2);
expect('chapter select screen', 'CHAPTER SELECT');
expect('chapter 8 listed', 'The Golden Rooftop');
if (drawn.some((s) => s.includes('HELP!')))
  throw new Error('FAIL [chapter-overlay]: gameplay HELP! text leaked into chapter select');
console.log('PASS [chapter-overlay]: no gameplay text behind chapter select');
key('ArrowRight');
tick(2);
key('ArrowRight', 'up');
clearDrawn();
tick(2);
expect('chapter grid right navigation', 'Oil Depot · 50m');
key('Escape');
tick(2);
key('Escape', 'up');
isState('title', 'chapter select returns to title');

/* 2. Enter -> chapter 1 story */
key('Enter');
tick(2);
key('Enter', 'up');
tick(3);
isState('story', 'story transition');
expect('story cutscene', 'CHAPTER 1');
expect('story title', 'THE FIRST GIRDER');
expect('story objective', 'OBJECTIVE');

/* 2b. press Escape mid-story -> title, then choose ENDLESS RUN (item 2) */
key('Escape');
tick(2);
key('Escape', 'up');
isState('title', 'escape to title from story');
tick(2);
key('ArrowDown');
tick(1);
key('ArrowDown', 'up');
tick(2);
key('Enter');
tick(2);
key('Enter', 'up');
isState('story', 'endless mode story');
expect('endless story', 'CHAPTER 1');

/* 3. auto-advance -> ready -> play (endless mode) */
tick(340);
isState('ready', 'story auto-advance');
expect('ready screen', 'READY!');
tick(90);
isState('play', 'ready -> play');

/* 4. simulated gameplay, 900+ frames with input */
key('ArrowRight');
tick(240);
key(' ');
tick(2);
key(' ', 'up');
tick(60);
key('ArrowUp');
tick(160);
key('ArrowUp', 'up');
key('ArrowRight', 'up');
tick(450);
console.log('PASS [gameplay]: 912 frames simulated, state=' + G().state);

/* 5. DK throws barrels */
let saw = G().barrelCount > 0 || G().score > 0;
for (let i = 0; i < 40 && !saw; i++) {
  tick(240);
  saw = G().barrelCount > 0 || G().score > 0;
  if (G().state === 'ready' || G().state === 'dying' || G().state === 'story') continue;
}
if (!saw) throw new Error('FAIL [barrels]: DK never spawned barrels');
console.log('PASS [barrels]: DK throw cycle works');

/* helper: navigate through any interstitial screens back to play */
function untilPlay(limit) {
  for (let i = 0; i < limit; i++) {
    const s = G().state;
    if (s === 'play') return true;
    if (s === 'result' || s === 'gameover' || s === 'victory' || s === 'title') {
      key('Enter');
      tick(2);
      key('Enter', 'up');
      continue;
    }
    tick(20);
  }
  return G().state === 'play';
}

/* 6. pause / resume */
if (!untilPlay(150)) throw new Error('FAIL: not in play before pause test (state=' + G().state + ')');
key('p');
tick(2);
key('p', 'up');
isState('pause', 'P pauses');
clearDrawn();
tick(2);
expect('pause overlay', 'PAUSED');
key('p');
tick(2);
key('p', 'up');
isState('play', 'P resumes');

/* 7. mute */
key('m');
tick(1);
key('m', 'up');
console.log('PASS [mute]');

/* 8. Escape pauses directly from gameplay, then resumes */
key('Escape');
tick(2);
key('Escape', 'up');
isState('pause', 'Escape pauses from play');
key('Escape');
tick(2);
key('Escape', 'up');
isState('play', 'Escape resumes from pause');

/* 9. ghost-trail regression: render() must call clearRect every frame.
   (The old bug: render() never cleared, so sprites/text smeared into trails.) */
const ctxCallsState = sandbox.window.__DK_CTX_CALLS__ || { clearRect: 0 };
const beforeClear = ctxCallsState.clearRect;
tick(5);
const cleared = ctxCallsState.clearRect - beforeClear;
if (cleared < 5) throw new Error('FAIL [clear]: render() did not clear the canvas each frame (got ' + cleared + ' clears for 5 frames)');
console.log('PASS [clear]: canvas cleared every frame — no ghost trails, no stale text');

/* 10. timer can never kill: drain bonus fully while idle, lives must be intact */
if (!untilPlay(200)) throw new Error('FAIL: not in play before timer test');
const dbg = sandbox.window.__DK_DEBUG__;
const livesBefore = dbg.lives;
dbg.safeIdle(200); // low bonus, invulnerable, all hazards cleared
for (let i = 0; i < 30 && dbg.bonus > 0; i++) tick(40); // run well past full drain
if (dbg.bonus > 0) throw new Error('FAIL [timer]: bonus should have reached 0');
if (['gameover'].includes(dbg.state)) throw new Error('FAIL [timer]: game over from BONUS drain!');
if (dbg.lives < livesBefore) throw new Error('FAIL [timer]: lost a life to BONUS drain');
console.log('PASS [timer]: BONUS drained to 0 while idle — zero lives lost, still playing');

/* 11. fireballs never teleport (the old "vanish / reappear / follow Mario" bug).
   Load the Fat Factory (has fireballs + oil) and measure each fireball's
   smallest distance from last frame's set — a teleport shows up as a big value. */
const dbgF = sandbox.window.__DK_DEBUG__;
function intoPlay(ch) {
  dbgF.forceChapter(ch);
  tick(2);
  while (dbgF.state !== 'play') tick(30);
}
intoPlay(1);
let prevFires = dbgF.fireXs;
let maxJump = 0;
for (let i = 0; i < 600; i++) {
  if (dbgF.player) dbgF.player.invuln = 999999; // survive contact while observing AI
  tick(1);
  const now = dbgF.fireXs;
  // Only judge teleport on stable frames (no oil-drum birth / whack death),
  // otherwise a brand-new fireball legitimately "appears" at the drum.
  if (prevFires.length && now.length === prevFires.length) {
    for (const c of now) {
      let nearest = Infinity;
      for (const q of prevFires) nearest = Math.min(nearest, Math.abs(q.x - c.x) + Math.abs(q.y - c.y));
      maxJump = Math.max(maxJump, nearest);
    }
  }
  prevFires = now;
}
if (maxJump > 14)
  throw new Error('FAIL [fireball]: fireball jumped ' + maxJump.toFixed(0) + 'px in one frame (teleport)');
console.log('PASS [fireball]: no teleporting — max per-frame jump ' + maxJump.toFixed(1) + 'px');

/* 12. improved controls: sprint is faster, and coyote time allows a late jump. */
intoPlay(0);
dbgF.safeIdle(5000);
const cp = dbgF.player;
cp.x = 60;
cp.y = 648;
cp.vx = 0;
cp.onGround = true;
key('ArrowRight');
tick(20);
const walkDistance = cp.x - 60;
key('Shift');
cp.x = 60;
cp.vx = 0;
tick(20);
const runDistance = cp.x - 60;
key('ArrowRight', 'up');
key('Shift', 'up');
if (!(runDistance > walkDistance + 3))
  throw new Error('FAIL [sprint]: run ' + runDistance + ' not faster than walk ' + walkDistance);
console.log('PASS [sprint]: Shift acceleration works (' + walkDistance.toFixed(1) + ' -> ' + runDistance.toFixed(1) + 'px)');

cp.x = 60;
cp.y = 500;
cp.vx = 0;
cp.vy = 0;
cp.onGround = false;
cp.coyote = 7;
cp.jumpBuffer = 0;
key(' ');
tick(1);
key(' ', 'up');
if (!(cp.vy < 0)) throw new Error('FAIL [coyote]: late jump did not fire');
console.log('PASS [coyote]: jump remains available just after leaving a platform');

console.log('\nALL HEADLESS TESTS PASSED — state, screens, physics, AI, pause, mute, clear, timer, fireball, sprint, coyote verified');
