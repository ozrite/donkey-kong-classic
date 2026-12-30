/* =====================================================================
   DONKEY KONG CLASSIC — game engine (HTML5 Canvas, zero dependencies)
   Physics, enemies, scoring, screens, chapter flow, sound, input.

   Developed and built by: Asad Rashid  ·  © 2026
   Fan-made, non-commercial tribute to Nintendo's 1981 arcade classic.
   ===================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------ bootstrap */
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width; // 800
  const H = canvas.height; // 680
  const bridge = window.dkBridge || null;

  /* --------------------------------------------------------- utils */
  let frame = 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const approach = (v, target, amount) => v < target ? Math.min(v + amount, target) : Math.max(v - amount, target);
  const padN = (n, len) => String(Math.max(0, n | 0)).padStart(len, '0');
  function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  function text(s, x, y, size, color, align) {
    ctx.fillStyle = color || '#fff';
    ctx.font = 'bold ' + size + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 0;
    ctx.fillText(s, x, y);
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  function logoText(s, x, y, size, color) {
    ctx.save();
    ctx.font = '900 ' + size + 'px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 12);
    ctx.strokeStyle = '#250817';
    ctx.shadowColor = '#000';
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 5;
    ctx.strokeText(s, x, y);
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function panel(x, y, w, h, border) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = 'rgba(6,8,22,0.95)';
    ctx.fill();
    ctx.strokeStyle = border || '#e33';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 12, y + 5, w - 24, 1);
  }
  function blinkEvery(n) {
    return Math.floor(frame / n) % 2 === 0;
  }

  /* Art direction: every chapter gets its own night skyline and steel colour. */
  const PALETTES = [
    { top: '#171a3b', bottom: '#070914', steel: '#d83b55', brace: '#ff7b91', floor: '#3e4358', accent: '#ffd166' },
    { top: '#172b35', bottom: '#061014', steel: '#e15b35', brace: '#ff9b54', floor: '#354b50', accent: '#7ae1ff' },
    { top: '#251746', bottom: '#0b0718', steel: '#bd4eff', brace: '#e79aff', floor: '#44395d', accent: '#70f0ff' },
    { top: '#292522', bottom: '#0d0b0a', steel: '#d1493f', brace: '#ff8974', floor: '#51483f', accent: '#ffe29a' },
    { top: '#102b49', bottom: '#040d18', steel: '#e64175', brace: '#ff81ad', floor: '#354a61', accent: '#9be7ff' },
    { top: '#1e2730', bottom: '#080c10', steel: '#d65a31', brace: '#ff9d66', floor: '#424b51', accent: '#ffd45e' },
    { top: '#271537', bottom: '#0c0712', steel: '#ae4bca', brace: '#e38df2', floor: '#4c3c58', accent: '#f4d35e' },
    { top: '#35251a', bottom: '#100b08', steel: '#d69b35', brace: '#ffda73', floor: '#5c4c37', accent: '#fff1a8' },
  ];
  const STARS = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 137 + 31) % W,
    y: 48 + ((i * 83 + 17) % 350),
    r: i % 9 === 0 ? 2 : 1,
  }));
  const SKYLINE = Array.from({ length: 22 }, (_, i) => ({
    x: i * 39 - 12,
    w: 28 + (i * 17) % 25,
    h: 65 + (i * 43) % 150,
  }));
  function palette() {
    return PALETTES[Math.abs(levelIndex || 0) % PALETTES.length];
  }
  function glow(x, y, radius, inner, outer) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer || 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  /* --------------------------------------------------------- audio */
  let muted = false;
  const Sound = (function () {
    let ac = null;
    function beep(freq, dur, type, vol, delay) {
      if (muted) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
        const t = ac.currentTime + (delay || 0);
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'square';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(vol || 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(ac.destination);
        o.start(t);
        o.stop(t + dur + 0.03);
      } catch (e) {
        /* audio is optional */
      }
    }
    function seq(arr, d, v, type) {
      arr.forEach((f, i) => beep(f, d, type, v, i * d * 1.1));
    }
    return {
      jump() {
        beep(280, 0.12, 'square', 0.1);
        beep(560, 0.1, 'square', 0.07, 0.06);
      },
      points() {
        beep(900, 0.06, 'square', 0.12);
        beep(1350, 0.08, 'square', 0.12, 0.06);
      },
      pickup() {
        beep(660, 0.08, 'triangle', 0.15);
        beep(990, 0.1, 'triangle', 0.15, 0.07);
      },
      whack() {
        beep(140, 0.1, 'sawtooth', 0.22);
        beep(70, 0.12, 'sawtooth', 0.2, 0.05);
      },
      die() {
        seq([520, 420, 320, 220, 160], 0.14, 0.16, 'square');
      },
      clear() {
        seq([523, 659, 784, 1047, 784, 1047, 1319], 0.13, 0.15, 'square');
      },
      over() {
        seq([392, 330, 262, 196, 147, 110], 0.22, 0.18, 'triangle');
      },
      start() {
        seq([784, 587, 523, 587, 784, 1047, 784], 0.11, 0.13, 'square');
      },
      extra() {
        seq([659, 784, 988, 1319], 0.1, 0.14, 'triangle');
      },
      land() {
        beep(95, 0.05, 'triangle', 0.05);
      },
      throwBarrel() {
        beep(115, 0.12, 'sawtooth', 0.1);
      },
    };
  })();

  /* --------------------------------------------------------- input */
  const keys = new Set();
  const just = new Set();
  let pad = {};
  let prevPad = {};

  function normKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return null;
    return e.key === ' ' ? ' ' : e.key.toLowerCase();
  }
  window.addEventListener('keydown', (e) => {
    const k = normKey(e);
    if (!k) return;
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) just.add(k);
    keys.add(k);
    canvas.focus({ preventScroll: true });
  });
  window.addEventListener('keyup', (e) => {
    const k = normKey(e);
    if (k) keys.delete(k);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    setPaused(true); // losing focus always freezes live gameplay
  });

  function pollPad() {
    try {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      const g = pads[0];
      if (!g) {
        pad = {};
        return;
      }
      const b = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
      const ax = g.axes[0] || 0;
      const ay = g.axes[1] || 0;
      pad = {
        left: ax < -0.4 || b(14),
        right: ax > 0.4 || b(15),
        up: ay < -0.4 || b(12),
        down: ay > 0.4 || b(13),
        jump: b(0),
        run: b(2) || b(5),
        ok: b(0) || b(9),
        back: b(1),
      };
    } catch (e) {
      pad = {};
    }
  }
  const padTapped = (n) => !!(pad[n] && !prevPad[n]);
  const held = (...ks) => ks.some((k) => keys.has(k));
  const tapped = (...ks) => ks.some((k) => just.has(k));
  const inLeft = () => held('arrowleft', 'a') || !!pad.left;
  const inRight = () => held('arrowright', 'd') || !!pad.right;
  const inUp = () => held('arrowup', 'w') || !!pad.up;
  const inDown = () => held('arrowdown', 's') || !!pad.down;
  const inJump = () => tapped(' ') || padTapped('jump');
  const inJumpHeld = () => held(' ') || !!pad.jump;
  const inRun = () => held('shift') || !!pad.run;
  const inOk = () => tapped('enter', ' ') || padTapped('ok');
  const inBack = () => tapped('escape') || padTapped('back');

  /* --------------------------------------------------------- state */
  let state = 'title';
  let overlayReturn = 'title';
  let level = null;
  let levelIndex = 0;

  let score = 0;
  let lives = 3;
  let bonus = 0;
  let bonusAcc = 0;
  let high = +(localStorage.getItem('dk_high') || 0);
  let unlocked = Math.max(1, +(localStorage.getItem('dk_unlocked') || 1));

  let player = null;
  let dk = null;
  let barrels = [];
  let fires = [];
  let hammers = [];
  let pops = [];
  let particles = [];
  let shake = 0;
  let combo = 0;
  let comboTimer = 0;
  let oilT = 0;
  let roundStats = null;

  let introT = 0;
  let readyT = 0;
  let deadT = 0;
  let clearT = 0;
  let selIdx = 0;
  let lockedFlash = 0;
  let titleIdx = 0;
  let paulSpot = { x: 0, y: 0 };

  const TITLE_ITEMS = ['START GAME', 'ENDLESS RUN', 'CHAPTER SELECT', 'HOW TO PLAY', 'CREDITS'];

  if (bridge) {
    bridge.send('init', unlocked);
    bridge.onMenu(onMenuAction);
  }

  /* ------------------------------------------------- scoring / effects */
  function award(points, x, y, label) {
    const before = score;
    score += points;
    if (x !== undefined && x !== null) {
      pops.push({ x, y, t: 60, str: label || String(points) });
    }
    if (Math.floor(score / 20000) > Math.floor(before / 20000)) {
      lives++;
      pops.push({ x: player ? player.x + 10 : W / 2, y: player ? player.y - 65 : 300, t: 100, str: 'EXTRA LIFE!' });
      emit(player ? player.x + 10 : W / 2, player ? player.y - 25 : 300, '#ffe66d', 24, 4);
      Sound.extra();
    }
  }
  function emit(x, y, color, count, power) {
    for (let i = 0; i < (count || 8); i++) {
      const life = 18 + Math.random() * 24;
      particles.push({
        x, y,
        vx: rnd(-power, power),
        vy: rnd(-power * 1.25, 0.5),
        life,
        maxLife: life,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }
  function updateEffects() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.vx *= 0.98;
      p.life--;
      if (p.life <= 0) particles.splice(i, 1);
    }
    shake *= 0.82;
    if (shake < 0.15) shake = 0;
    if (comboTimer > 0) {
      comboTimer--;
      if (comboTimer === 0) combo = 0;
    }
  }

  /* ------------------------------------------------- level helpers */
  function platAt(y) {
    return level.platforms.find((q) => q.y === y) || null;
  }
  function platBelow(fromP, x) {
    let best = null;
    for (const q of level.platforms) {
      if (q.y > fromP.y + 4 && x >= q.x - 6 && x <= q.x + q.w + 6) {
        if (!best || q.y < best.y) best = q;
      }
    }
    return best;
  }

  function makeFires() {
    return level.fires.map((f) => ({
      x: f.x,
      p: level.platforms[f.p],
      dir: f.dir || 1,
      y: level.platforms[f.p].y - 9,
      birth: 0,
      mode: 'patrol',
    }));
  }

  function resetRound() {
    const p0 = level.platforms[0];
    player = {
      x: p0.x + 44,
      y: p0.y, // feet anchor
      w: 20,
      h: 28,
      vy: 0,
      vx: 0,
      face: 1,
      onGround: true,
      coyote: 7,
      jumpBuffer: 0,
      land: 0,
      platform: p0,
      climb: null,
      hammer: 0,
      invuln: 110,
      anim: 0,
    };
    const dp = level.platforms[level.dkP];
    dk = {
      p: dp,
      x: dp.x + dp.w - 40,
      pileX: dp.x + dp.w - 40,
      target: 0,
      dir: -1,
      face: -1,
      phase: 'lift',
      timer: 0,
    };
    barrels = [];
    fires = makeFires();
    hammers = level.hammers.map((h) => ({
      x: h.x,
      y: level.platforms[h.p].y - 14,
      taken: false,
    }));
    pops = [];
    particles = [];
    shake = 0;
    combo = 0;
    comboTimer = 0;
    oilT = 0;
    bonus = level.bonus;
    bonusAcc = 0;
    roundStats = null;
  }

  /* ---------------------------------------------------- menu bridge */
  function setPaused(paused) {
    if (paused && state === 'play') state = 'pause';
    else if (!paused && state === 'pause') state = 'play';
  }
  function togglePause() {
    if (state === 'play') setPaused(true);
    else if (state === 'pause') setPaused(false);
  }
  let lastPauseUiState = null;
  function syncPauseUI() {
    const paused = state === 'pause';
    if (bridge && paused !== lastPauseUiState) {
      lastPauseUiState = paused;
      bridge.send('pause-state', paused);
    }
  }
  function openOverlay(s) {
    overlayReturn = state === 'play' || state === 'dying' ? 'pause' : state;
    state = s;
  }
  function onMenuAction(a) {
    if (a === 'new-game') {
      score = 0;
      lives = 3;
      endlessOn = false;
      startChapter(0);
    } else if (a === 'endless') {
      score = 0;
      lives = 3;
      startEndless();
    } else if (a === 'restart') {
      startChapter(levelIndex);
    } else if (a === 'toggle-pause') {
      togglePause();
    } else if (a.startsWith('chapter-')) {
      const n = +a.slice(8);
      if (n >= 1 && n <= unlocked) {
        score = 0;
        lives = 3;
        endlessOn = false;
        startChapter(n - 1);
      }
    } else if (a === 'show-help') openOverlay('help');
    else if (a === 'show-credits') openOverlay('credits');
    else if (a === 'show-chapters') openOverlay('chapters');
    else if (a === 'mute-on') muted = true;
    else if (a === 'mute-off') muted = false;
    else if (a === 'toast-unlocked') pops.push({ x: W / 2, y: 300, t: 90, str: 'NEW CHAPTER UNLOCKED!' });
  }

  /* ------------------------------------------------------ game flow */
  function die() {
    if (state !== 'play' || player.invuln > 0) return;
    state = 'dying';
    deadT = 0;
    lives--;
    combo = 0;
    comboTimer = 0;
    shake = 9;
    emit(player.x + player.w / 2, player.y - player.h / 2, '#ff4d6d', 24, 4);
    Sound.die();
  }
  function afterDeath() {
    if (lives <= 0) {
      if (score > high) {
        high = score;
        localStorage.setItem('dk_high', String(high));
      }
      state = 'gameover';
      Sound.over();
    } else {
      resetRound();
      readyT = 0;
      state = 'ready';
    }
  }
  function clearRound() {
    roundStats = { rescue: 5000, bonus: bonus };
    award(5000 + bonus);
    if (score > high) {
      high = score;
      localStorage.setItem('dk_high', String(high));
    }
    unlocked = Math.max(unlocked, Math.min(window.CHAPTERS.length, levelIndex + 2));
    localStorage.setItem('dk_unlocked', String(unlocked));
    if (bridge) bridge.send('progress', unlocked);
    state = 'clear';
    clearT = 0;
    shake = 4;
    emit(paulSpot.x, paulSpot.y - 25, '#ff8fab', 28, 3.5);
    Sound.clear();
  }
  function nextAfterClear() {
    if (endlessOn) {
      levelIndex++;
      startChapter(levelIndex); // wraps via endlessChapter()
    } else if (levelIndex + 1 < window.CHAPTERS.length) {
      startChapter(levelIndex + 1);
    } else {
      state = 'victory';
    }
  }

  /* --------------------------------------------------- entities: DK */
  function spawnBarrel() {
    const dp = level.platforms[level.dkP];
    const dir = dk.x - dp.x < dp.w / 2 ? 1 : -1;
    dk.face = dir;
    barrels.push({
      x: dk.x + dir * 26,
      y: dp.y - 10,
      px: dk.x + dir * 26,
      py: dp.y - 10,
      p: dp,
      dir: dir,
      v: level.barrelSpeed,
      mode: 'roll',
      vy: 0,
      dest: 0,
      rot: 0,
      scored: false,
    });
    Sound.throwBarrel();
    emit(dk.x + dir * 20, dp.y - 30, '#d9a25e', 5, 1.4);
  }
  function updateDK() {
    const dp = level.platforms[level.dkP];
    dk.timer++;
    const sp = 1.5;
    if (dk.phase === 'toThrow') {
      dk.x += dk.dir * sp;
      dk.face = dk.dir;
      if (Math.abs(dk.x - dk.target) < 3) {
        dk.phase = 'throw';
        dk.timer = 0;
      }
    } else if (dk.phase === 'throw') {
      dk.face = dk.x > dp.x + dp.w / 2 ? -1 : 1;
      if (dk.timer > 36) {
        spawnBarrel();
        dk.phase = 'toPile';
        dk.dir = dk.pileX > dk.x ? 1 : -1;
        dk.timer = 0;
      }
    } else if (dk.phase === 'toPile') {
      dk.x += dk.dir * sp;
      dk.face = dk.dir;
      if (Math.abs(dk.x - dk.pileX) < 3) {
        dk.phase = 'lift';
        dk.timer = 0;
      }
    } else {
      /* lift: heft a barrel from the pile, pause, then pick a throw spot */
      if (dk.timer > Math.max(20, level.throwEvery - 60)) {
        dk.target = rnd(dp.x + 50, dp.x + dp.w - 50);
        dk.phase = 'toThrow';
        dk.dir = dk.target > dk.x ? 1 : -1;
        dk.timer = 0;
      }
    }
    dk.x = clamp(dk.x, dp.x + 30, dp.x + dp.w - 30);
  }

  /* ------------------------------------------------- entities: barrels */
  function updateBarrels() {
    const floorP = level.platforms[0];
    for (let i = barrels.length - 1; i >= 0; i--) {
      const b = barrels[i];
      b.px = b.x; // remember previous position for swept collision
      b.py = b.y;
      if (b.mode === 'roll') {
        b.rot += 0.18 * b.dir;
        b.x += b.v * b.dir + (b.p.conveyor || 0) * 0.8;
        /* chance to descend a ladder whose bottom sits on this platform */
        if (Math.random() < 0.04) {
          /* a ladder whose TOP is attached to this platform leads down */
          for (const l of level.ladders) {
            if (!l.broken && l.top === b.p.y && Math.abs(b.x - l.x) < 6) {
              b.mode = 'down';
              b.x = l.x;
              b.dest = l.bottom;
              break;
            }
          }
        }
        if (b.mode === 'roll' && (b.x < b.p.x + 4 || b.x > b.p.x + b.p.w - 4)) {
          b.mode = 'air';
          b.vy = 0.4;
        }
      } else if (b.mode === 'down') {
        b.y += 1.8;
        if (b.y >= b.dest - 10) {
          b.y = b.dest - 10;
          b.mode = 'roll';
          const q = platAt(b.dest);
          if (q) {
            b.p = q;
            b.dir = b.x - q.x < q.x + q.w - b.x ? 1 : -1;
          }
        }
      } else {
        /* air */
        b.vy += 0.28;
        if (b.vy > 8) b.vy = 8; // terminal speed — keeps collisions readable
        b.y += b.vy;
        const q = platBelow(b.p, b.x);
        if (q && b.y >= q.y - 10) {
          b.y = q.y - 10;
          b.mode = 'roll';
          b.p = q;
          b.dir = b.x - q.x < q.x + q.w - b.x ? 1 : -1;
          b.v = level.barrelSpeed;
        }
      }
      /* remove: sunk in the oil drain, or off screen */
      if (b.x < 22 && b.p === floorP) {
        barrels.splice(i, 1);
        continue;
      }
      if (b.x < -30 || b.x > W + 30 || b.y > H + 40) barrels.splice(i, 1);
    }
  }

  /* ------------------------------------------------- entities: fireballs */
  function updateFires() {
    const sp = 1.1 + levelIndex * 0.18;
    for (const f of fires) {
      if (f.birth > 0) {
        f.birth--;
        continue; // visible spawn animation before becoming dangerous
      }
      if (f.mode === 'patrol') {
        let d = sp * f.dir;
        if (
          !player.climb &&
          f.p === player.platform &&
          Math.abs(player.x + player.w / 2 - f.x) < 120
        ) {
          /* drift toward the player at normal patrol speed, never sprinting */
          d = sp * f.dir + (player.x + player.w / 2 > f.x ? 0.25 : -0.25);
        }
        f.x += d + (f.p.conveyor || 0) * 0.9;
        f.y = f.p.y - 9;
        if (f.x < f.p.x + 10) {
          f.x = f.p.x + 10;
          f.dir = 1;
        }
        if (f.x > f.p.x + f.p.w - 10) {
          f.x = f.p.x + f.p.w - 10;
          f.dir = -1;
        }
        /* climb ONLY when already standing on a ladder, so fireballs never
           teleport sideways across the stage */
        if (Math.random() < 0.01) {
          for (const l of level.ladders) {
            if (l.broken || Math.abs(f.x - l.x) > 5) continue;
            if (l.bottom === f.p.y) {
              f.mode = 'climb';
              f.l = l;
              f.dest = l.top;
              f.dirC = -1;
              break;
            }
            if (l.top === f.p.y) {
              f.mode = 'climb';
              f.l = l;
              f.dest = l.bottom;
              f.dirC = 1;
              break;
            }
          }
        }
      } else {
        f.x = f.l.x;
        f.y += f.dirC * 1.5;
        if ((f.dirC < 0 && f.y <= f.dest - 9) || (f.dirC > 0 && f.y >= f.dest - 9)) {
          f.mode = 'patrol';
          const q = platAt(f.dest);
          if (q) f.p = q;
          f.y = f.p.y - 9;
          f.dir = Math.random() < 0.5 ? -1 : 1; // pick a fresh patrol direction
        }
      }
    }
    /* oil drum periodically births a new fireball on the floor */
    if (level.oil) {
      oilT++;
      if (oilT > level.oil.every && fires.length < level.fires.length + 3) {
        oilT = 0;
        fires.push({ x: level.oil.x + 26, p: level.platforms[0], dir: 1, y: level.platforms[0].y - 9, birth: 36, mode: 'patrol' });
        emit(level.oil.x + 26, level.platforms[0].y - 22, '#ff9f1c', 14, 2.4);
      }
    }
  }

  /* --------------------------------------------------- entities: player */
  function detachAt(y) {
    const q = platAt(y);
    player.climb = null;
    player.y = y;
    if (q) {
      player.platform = q;
      player.onGround = true;
    }
    player.vy = 0;
    player.coyote = 7;
    player.jumpBuffer = 0;
  }
  function updatePlayer() {
    const p = player;
    if (!p) return;
    p.anim++;
    if (p.hammer > 0) p.hammer--;
    if (p.invuln > 0) p.invuln--;
    if (p.land > 0) p.land--;

    /* Ladders: faster climbing and Space to leap away at any point. */
    if (p.climb) {
      if (inJump()) {
        p.climb = null;
        p.vy = -8.4;
        p.vx = p.face * 2.5;
        p.onGround = false;
        p.jumpBuffer = 0;
        Sound.jump();
        emit(p.x + p.w / 2, p.y - 5, '#70d6ff', 7, 1.8);
      } else {
        const l = p.climb;
        let mv = 0;
        if (inUp()) mv = -1;
        else if (inDown()) mv = 1;
        if (mv) p.y += mv * 2.6;
        p.x = l.x - p.w / 2 + 2;
        if (p.y <= l.top) detachAt(l.top);
        else if (p.y >= l.bottom) detachAt(l.bottom);
        return;
      }
    }

    /* Responsive acceleration, optional sprint, coyote time and jump buffer. */
    const left = inLeft();
    const right = inRight();
    const wish = (right ? 1 : 0) - (left ? 1 : 0);
    if (wish) p.face = wish;
    const maxSpeed = inRun() ? 3.55 : 2.75;
    const target = wish * maxSpeed;
    const accel = p.onGround ? 0.38 : 0.2;
    const drag = p.onGround ? 0.32 : 0.07;
    p.vx = approach(p.vx, target, wish ? accel : drag);
    p.x += p.vx + (p.onGround ? (p.platform.conveyor || 0) * 1.4 : 0);

    p.coyote = p.onGround ? 7 : Math.max(0, p.coyote - 1);
    p.jumpBuffer = inJump() ? 7 : Math.max(0, p.jumpBuffer - 1);

    if (p.onGround) {
      if (inUp()) {
        for (const l of level.ladders) {
          if (!l.broken && l.bottom === p.platform.y && Math.abs(p.x + p.w / 2 - l.x) < 16) {
            p.climb = l;
            p.y = l.bottom;
            p.onGround = false;
            p.vx = 0;
            p.jumpBuffer = 0;
            return;
          }
        }
      }
      if (inDown()) {
        for (const l of level.ladders) {
          if (!l.broken && l.top === p.platform.y && Math.abs(p.x + p.w / 2 - l.x) < 16) {
            p.climb = l;
            p.y = l.top + 6;
            p.onGround = false;
            p.vx = 0;
            p.jumpBuffer = 0;
            return;
          }
        }
      }
    }

    if (p.jumpBuffer > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = -9.5;
      p.onGround = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      Sound.jump();
      emit(p.x + p.w / 2, p.y - 2, '#c8d6e5', 6, 1.5);
    }

    const wasAirborne = !p.onGround;
    const prevFeet = p.y;
    /* Releasing jump early gives a short hop; holding it gives a full arc. */
    p.vy += p.vy < 0 && !inJumpHeld() ? 0.82 : 0.5;
    if (p.vy > 12) p.vy = 12;
    p.y += p.vy;
    p.onGround = false;
    if (p.vy >= 0) {
      for (const q of level.platforms) {
        if (p.y >= q.y && prevFeet <= q.y + 4 && p.x + p.w > q.x && p.x < q.x + q.w) {
          p.y = q.y;
          p.vy = 0;
          p.onGround = true;
          p.platform = q;
          if (wasAirborne) {
            p.land = 6;
            emit(p.x + p.w / 2, p.y - 1, '#9aa7bd', 5, 1.2);
            Sound.land();
          }
          break;
        }
      }
    }
    p.x = clamp(p.x, 4, W - 4 - p.w);
    if (p.y > H + 40) {
      die();
      return;
    }

    /* Chain barrel hops before the combo timer expires: 100, 200, 300, 400. */
    if (!p.onGround) {
      for (const b of barrels) {
        if (
          !b.scored &&
          Math.abs(b.x - (p.x + p.w / 2)) < 18 &&
          b.y - p.y > 8 &&
          b.y - p.y < 72
        ) {
          b.scored = true;
          combo = Math.min(4, combo + 1);
          comboTimer = 110;
          award(100 * combo, b.x, b.y - 16, String(100 * combo) + (combo > 1 ? ' COMBO x' + combo : ''));
          emit(b.x, b.y - 8, '#ffe66d', 7, 1.8);
          Sound.points();
        }
      }
    }
  }

  /* ------------------------------------------------------- collisions */
  function playerRect() {
    return { x: player.x + 2, y: player.y - player.h + 2, w: player.w - 4, h: player.h - 4 };
  }
  function hammerRect() {
    /* the swinging hammer covers the column in front of Jumpman */
    const hx = player.face > 0 ? player.x + player.w / 2 : player.x + player.w / 2 - 26;
    return { x: hx, y: player.y - 54, w: 26, h: 54 };
  }
  function collide() {
    const p = player;
    const r = playerRect();

    if (p.invuln <= 0) {
      for (let i = barrels.length - 1; i >= 0; i--) {
        const b = barrels[i];
        /* swept box: covers the whole path the barrel travelled this frame,
           so fast falls can never tunnel onto (or through) Jumpman's head */
        const bbx = b.x - 9;
        const bby = Math.min(b.y, b.py) - 10;
        const bbw = 18;
        const bbh = Math.abs(b.y - b.py) + 20;
        if (overlap(r.x, r.y, r.w, r.h, bbx, bby, bbw, bbh)) {
          const hr = hammerRect();
          if (p.hammer > 0 && overlap(hr.x, hr.y, hr.w, hr.h, bbx, bby, bbw, bbh)) {
            barrels.splice(i, 1);
            award(300, b.x, b.y - 14);
            emit(b.x, b.y, '#ffd166', 14, 3.2);
            shake = Math.max(shake, 5);
            Sound.whack();
          } else {
            die();
            return;
          }
        }
      }
      for (let i = fires.length - 1; i >= 0; i--) {
        const f = fires[i];
        if (f.birth > 0) continue;
        if (overlap(r.x, r.y, r.w, r.h, f.x - 10, f.y - 9, 20, 18)) {
          const hr = hammerRect();
          if (p.hammer > 0 && overlap(hr.x, hr.y, hr.w, hr.h, f.x - 10, f.y - 9, 20, 18)) {
            fires.splice(i, 1);
            award(500, f.x, f.y - 14);
            emit(f.x, f.y, '#70d6ff', 18, 3.5);
            shake = Math.max(shake, 6);
            Sound.whack();
          } else {
            die();
            return;
          }
        }
      }
    }

    /* hammer pickups */
    for (const h of hammers) {
      if (!h.taken && overlap(r.x, r.y - 14, r.w, r.h + 14, h.x - 11, h.y - 14, 22, 28)) {
        h.taken = true;
        p.hammer = 480;
        pops.push({ x: h.x, y: h.y - 20, t: 70, str: 'HAMMER!' });
        emit(h.x, h.y, '#ffe66d', 16, 2.5);
        Sound.pickup();
      }
    }

    /* reach Pauline */
    if (overlap(r.x, r.y, r.w, r.h, paulSpot.x - 16, paulSpot.y - 44, 32, 44)) {
      clearRound();
    }
  }

  function updatePops() {
    for (let i = pops.length - 1; i >= 0; i--) {
      pops[i].t--;
      if (pops[i].t <= 0) pops.splice(i, 1);
    }
  }

  /* ---------------------------------------------------- play update */
  function updatePlay() {
    updateDK();
    updateBarrels();
    updateFires();
    updatePlayer();
    if (state !== 'play') return; // died mid-update
    collide();
    if (state !== 'play') return; // cleared or died
    /* BONUS drains over time but NEVER costs a life — it's purely score.
       Clear the stage by reaching Pauline, or die to barrels/fireballs. */
    bonusAcc++;
    if (bonusAcc >= 30) {
      bonusAcc = 0;
      if (bonus > 0) bonus -= 100;
    }
    updateEffects();
  }

  /* ============================== RENDERING ============================== */

  /* ------------------------------------------------ girders / ladders */
  function drawGirder(p) {
    const pal = palette();
    const isFloor = p === level.platforms[0];
    if (isFloor) {
      const concrete = ctx.createLinearGradient(0, p.y, 0, p.y + 22);
      concrete.addColorStop(0, pal.floor);
      concrete.addColorStop(1, '#171b27');
      ctx.fillStyle = concrete;
      ctx.fillRect(p.x, p.y, p.w, 22);
      ctx.fillStyle = '#8790a8';
      ctx.fillRect(p.x, p.y, p.w, 3);
      for (let xx = p.x + 12; xx < p.x + p.w; xx += 44) {
        ctx.fillStyle = '#242a39';
        ctx.fillRect(xx, p.y + 8, 24, 3);
        ctx.fillStyle = '#70798d';
        ctx.fillRect(xx, p.y + 13, 3, 3);
      }
      ctx.fillStyle = '#060910';
      ctx.fillRect(0, p.y - 6, 22, 28);
      ctx.fillStyle = '#566074';
      ctx.fillRect(22, p.y - 6, 4, 28);
    } else {
      /* Dark outline, bright top edge, rivets and cross-braced steel. */
      ctx.fillStyle = '#190b16';
      ctx.fillRect(p.x - 2, p.y - 2, p.w + 4, 22);
      const steel = ctx.createLinearGradient(0, p.y, 0, p.y + 18);
      steel.addColorStop(0, pal.brace);
      steel.addColorStop(0.35, pal.steel);
      steel.addColorStop(1, '#551b35');
      ctx.fillStyle = steel;
      ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillRect(p.x, p.y + 13, p.w, 5);
      ctx.strokeStyle = pal.brace;
      ctx.lineWidth = 2;
      for (let xx = p.x; xx < p.x + p.w - 18; xx += 30) {
        ctx.beginPath();
        ctx.moveTo(xx, p.y + 5);
        ctx.lineTo(xx + 15, p.y + 13);
        ctx.moveTo(xx + 15, p.y + 5);
        ctx.lineTo(xx, p.y + 13);
        ctx.stroke();
        ctx.fillStyle = '#ffe0e7';
        ctx.fillRect(xx + 2, p.y + 1, 2, 2);
      }
    }
    if (p.conveyor) {
      ctx.fillStyle = '#111824';
      ctx.fillRect(p.x, p.y - 9, p.w, 9);
      ctx.fillStyle = '#5d6a7f';
      ctx.fillRect(p.x, p.y - 9, p.w, 2);
      ctx.fillStyle = pal.accent;
      const off = (frame * 1.4 * p.conveyor) % 40;
      for (let xx = -40; xx < p.w + 40; xx += 40) {
        const sx = p.x + ((xx + off + 4000) % (p.w + 40)) - 20;
        ctx.beginPath();
        if (p.conveyor > 0) {
          ctx.moveTo(sx, p.y - 7);
          ctx.lineTo(sx + 7, p.y - 4);
          ctx.lineTo(sx, p.y - 1);
        } else {
          ctx.moveTo(sx + 7, p.y - 7);
          ctx.lineTo(sx, p.y - 4);
          ctx.lineTo(sx + 7, p.y - 1);
        }
        ctx.fill();
      }
    }
  }
  function drawLadder(l) {
    ctx.fillStyle = '#071019';
    ctx.fillRect(l.x - 10, l.top - 1, 20, l.bottom - l.top + 2);
    ctx.fillStyle = l.broken ? '#39717b' : '#53d7f5';
    ctx.fillRect(l.x - 8, l.top, 3, l.bottom - l.top);
    ctx.fillRect(l.x + 5, l.top, 3, l.bottom - l.top);
    ctx.fillStyle = l.broken ? '#6b9198' : '#c2f4ff';
    ctx.fillRect(l.x - 8, l.top, 1, l.bottom - l.top);
    const gapA = l.broken ? (l.top + l.bottom) / 2 - 14 : 0;
    const gapB = l.broken ? (l.top + l.bottom) / 2 + 14 : 0;
    for (let yy = l.top + 5; yy < l.bottom - 2; yy += 11) {
      if (l.broken && yy > gapA && yy < gapB) continue;
      ctx.fillStyle = l.broken ? '#39717b' : '#53d7f5';
      ctx.fillRect(l.x - 8, yy, 16, 3);
      ctx.fillStyle = l.broken ? '#6b9198' : '#c2f4ff';
      ctx.fillRect(l.x - 7, yy, 14, 1);
    }
    if (l.broken) {
      ctx.fillStyle = '#ffcf56';
      ctx.fillRect(l.x - 12, gapA - 4, 4, 4);
      ctx.fillRect(l.x + 8, gapB, 4, 4);
    }
  }

  /* --------------------------------------------------------- actors */
  function drawBarrelAt(x, y, rot) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    ctx.fillStyle = '#28130a';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    const wood = ctx.createLinearGradient(-10, -10, 10, 10);
    wood.addColorStop(0, '#e0a24f');
    wood.addColorStop(0.5, '#a96328');
    wood.addColorStop(1, '#633116');
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0bd6c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(8, -6);
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.moveTo(-8, 6);
    ctx.lineTo(8, 6);
    ctx.stroke();
    ctx.fillStyle = '#3b1c0d';
    ctx.fillRect(-2, -9, 4, 18);
    ctx.fillStyle = '#ffe0a0';
    ctx.fillRect(-7, -8, 3, 2);
    ctx.restore();
  }
  function drawBarrels() {
    for (const b of barrels) {
      if (b.mode === 'roll') {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 12, 13, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBarrelAt(b.x, b.y, b.mode === 'roll' ? b.rot : 0);
    }
  }
  function drawFires() {
    for (const f of fires) {
      const spawning = f.birth > 0;
      const pulse = 0.85 + Math.sin(frame * 0.3 + f.x) * 0.15;
      ctx.globalAlpha = spawning ? 0.25 + 0.5 * Math.sin(frame * 0.5) ** 2 : 1;
      glow(f.x, f.y, 26 * pulse, 'rgba(255,100,30,0.28)');
      ctx.fillStyle = spawning ? '#ffd166' : (frame % 8 < 4 ? '#ff4d1c' : '#ff8c1a');
      ctx.beginPath();
      ctx.moveTo(f.x - 10, f.y + 9);
      ctx.quadraticCurveTo(f.x - 15, f.y - 3, f.x - 5, f.y - 10);
      ctx.quadraticCurveTo(f.x - 3, f.y - 17 - pulse * 4, f.x + 2, f.y - 8);
      ctx.quadraticCurveTo(f.x + 13, f.y - 4, f.x + 10, f.y + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(f.x, f.y + 1, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#65d9ff';
      ctx.beginPath();
      ctx.arc(f.x - f.dir * 9, f.y + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(f.x - 4, f.y - 3, 3, 3);
      ctx.fillRect(f.x + 2, f.y - 3, 3, 3);
      ctx.fillStyle = '#101018';
      ctx.fillRect(f.x - 3, f.y - 2, 1, 2);
      ctx.fillRect(f.x + 3, f.y - 2, 1, 2);
      ctx.globalAlpha = 1;
    }
  }
  function drawHammers() {
    for (const h of hammers) {
      if (h.taken) continue;
      const bob = Math.sin(frame * 0.08) * 3;
      ctx.save();
      ctx.translate(h.x, h.y + bob);
      ctx.fillStyle = '#a6691f';
      ctx.fillRect(-2, -4, 4, 18);
      ctx.fillStyle = '#bbbbcc';
      ctx.fillRect(-10, -12, 20, 10);
      ctx.restore();
      if (frame % 40 < 6) {
        ctx.fillStyle = '#ff0';
        ctx.fillRect(h.x + 12, h.y - 16 + bob, 3, 3);
        ctx.fillRect(h.x - 16, h.y - 4 + bob, 3, 3);
      }
    }
  }
  function drawOilDrum() {
    if (!level.oil) return;
    const x = level.oil.x;
    const y = level.platforms[0].y;
    ctx.fillStyle = '#1a1a22';
    ctx.fillRect(x - 14, y - 28, 28, 28);
    ctx.fillStyle = '#c33';
    ctx.fillRect(x - 14, y - 22, 28, 4);
    ctx.fillRect(x - 14, y - 8, 28, 4);
    const flame = (frame / 4) % 2 < 1;
    ctx.fillStyle = flame ? '#f80' : '#fc3';
    ctx.beginPath();
    ctx.arc(x, y - 34, 7, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#39f';
    ctx.beginPath();
    ctx.arc(x, y - 38, 3, 0, 7);
    ctx.fill();
  }
  function drawPauline() {
    const pp = level.platforms[level.paulineP];
    const x = pp.x + pp.w - 45;
    const y = pp.y;
    paulSpot = { x: x, y: y };
    const wave = Math.sin(frame * 0.09) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    /* Waving arms behind a shaded gown. */
    ctx.fillStyle = '#f7b48c';
    ctx.fillRect(x - 13, y - 27 - wave, 4, 12);
    ctx.fillRect(x + 9, y - 27 + wave, 4, 12);
    const dress = ctx.createLinearGradient(x - 10, y - 24, x + 10, y);
    dress.addColorStop(0, '#ff86c8');
    dress.addColorStop(1, '#a91d68');
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 25);
    ctx.lineTo(x + 6, y - 25);
    ctx.lineTo(x + 12, y - 3);
    ctx.lineTo(x - 12, y - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffbadf';
    ctx.fillRect(x - 3, y - 23, 3, 15);
    /* Hair, bow, face and shoes. */
    ctx.fillStyle = '#6e2418';
    ctx.fillRect(x - 8, y - 38, 16, 12);
    ctx.fillRect(x - 10, y - 32, 5, 13);
    ctx.fillStyle = '#f7b48c';
    ctx.fillRect(x - 5, y - 33, 11, 10);
    ctx.fillStyle = '#3a1520';
    ctx.fillRect(x - 2, y - 30, 2, 2);
    ctx.fillRect(x + 3, y - 30, 2, 2);
    ctx.fillStyle = '#d94b75';
    ctx.fillRect(x + 1, y - 26, 4, 1);
    ctx.fillStyle = '#ff4f91';
    ctx.fillRect(x - 10, y - 41, 6, 4);
    ctx.fillRect(x - 3, y - 41, 6, 4);
    ctx.fillStyle = '#ffe0ef';
    ctx.fillRect(x - 6, y - 40, 3, 3);
    ctx.fillStyle = '#65123c';
    ctx.fillRect(x - 8, y - 3, 6, 3);
    ctx.fillRect(x + 3, y - 3, 6, 3);
    if (state !== 'clear' && blinkEvery(45)) {
      panel(x + 9, y - 70, 68, 26, '#ff8fab');
      text('HELP!', x + 43, y - 56, 12, '#fff', 'center');
    }
    if (state === 'clear') {
      for (let i = 0; i < 3; i++) {
        const hy = y - 50 - ((frame * 0.6 + i * 26) % 70);
        text('♥', x - 14 + i * 14, hy, 12, '#f6a', 'center');
      }
    }
  }
  function drawDK() {
    const dp = level.platforms[level.dkP];
    const x = Math.round(dk.x);
    const y = dp.y;
    const breathe = Math.sin(frame * 0.08) * 1.5;
    const heaving = dk.phase === 'throw' || dk.phase === 'lift';
    const look = player && player.x < x ? -1 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 39, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y + breathe);
    /* Feet and dark fur silhouette. */
    ctx.fillStyle = '#211006';
    ctx.fillRect(-25, -17, 20, 17);
    ctx.fillRect(6, -17, 20, 17);
    ctx.fillStyle = '#4a2c12';
    ctx.fillRect(-23, -5, 18, 5);
    ctx.fillRect(6, -5, 18, 5);
    ctx.fillStyle = '#32190a';
    ctx.fillRect(-27, -49, 54, 37);
    const fur = ctx.createLinearGradient(-24, -48, 24, -10);
    fur.addColorStop(0, '#8d5327');
    fur.addColorStop(0.55, '#613518');
    fur.addColorStop(1, '#351a0b');
    ctx.fillStyle = fur;
    ctx.fillRect(-24, -47, 48, 35);
    /* Chest and pectoral highlights. */
    ctx.fillStyle = '#c78d54';
    ctx.fillRect(-15, -41, 30, 23);
    ctx.fillStyle = '#e0ab70';
    ctx.fillRect(-12, -39, 10, 7);
    ctx.fillRect(3, -39, 10, 7);
    ctx.fillStyle = '#9c6437';
    ctx.fillRect(-1, -39, 2, 19);
    /* Head, ears and expressive face. */
    ctx.fillStyle = '#32190a';
    ctx.fillRect(-21, -77, 42, 32);
    ctx.fillRect(-27, -71, 9, 14);
    ctx.fillRect(18, -71, 9, 14);
    ctx.fillStyle = '#6b3f1f';
    ctx.fillRect(-18, -74, 36, 28);
    ctx.fillStyle = '#a86c3c';
    ctx.fillRect(-25, -68, 5, 8);
    ctx.fillRect(20, -68, 5, 8);
    ctx.fillStyle = '#c78d54';
    ctx.fillRect(-13, -62, 26, 16);
    ctx.fillStyle = '#e3b077';
    ctx.fillRect(-10, -60, 20, 6);
    ctx.fillStyle = '#3a1c0c';
    ctx.fillRect(-14, -76, 28, 6);
    ctx.fillStyle = '#f4e6c8';
    ctx.fillRect(-11, -68, 8, 6);
    ctx.fillRect(3, -68, 8, 6);
    ctx.fillStyle = '#111';
    ctx.fillRect(look < 0 ? -10 : -7, -67, 3, 4);
    ctx.fillRect(look < 0 ? 4 : 7, -67, 3, 4);
    ctx.fillRect(-8, -54, 5, 3);
    ctx.fillRect(3, -54, 5, 3);
    ctx.fillStyle = '#f7eee0';
    ctx.fillRect(-7, -50, 4, 3);
    ctx.fillRect(3, -50, 4, 3);
    /* Red tie with a gold knot. */
    ctx.fillStyle = '#ef3340';
    ctx.fillRect(-6, -44, 12, 8);
    ctx.beginPath();
    ctx.moveTo(-4, -36);
    ctx.lineTo(4, -36);
    ctx.lineTo(7, -22);
    ctx.lineTo(0, -16);
    ctx.lineTo(-7, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-3, -43, 6, 3);
    /* Animated shoulders, arms and hands. */
    ctx.fillStyle = '#4a2710';
    if (heaving) {
      ctx.fillRect(-41, -69, 15, 31);
      ctx.fillRect(26, -69, 15, 31);
      ctx.fillStyle = '#9a5a2a';
      ctx.fillRect(-42, -73, 16, 9);
      ctx.fillRect(26, -73, 16, 9);
      if (dk.phase === 'lift') drawBarrelAt(0, -88, frame * 0.05);
    } else {
      const bob = blinkEvery(30) ? 0 : 3;
      ctx.fillRect(-40, -46 + bob, 15, 32);
      ctx.fillRect(25, -46 + bob, 15, 32);
      ctx.fillStyle = '#9a5a2a';
      ctx.fillRect(-41, -18 + bob, 16, 8);
      ctx.fillRect(25, -18 + bob, 16, 8);
    }
    ctx.restore();
    if (dk.phase === 'throw' && dk.timer > 18) {
      text('!', x, y - 103, 24, '#ffd166', 'center');
    }
    drawBarrelAt(dk.pileX + 22, y - 10, 0);
    drawBarrelAt(dk.pileX + 22, y - 31, 0);
    drawBarrelAt(dk.pileX + 43, y - 10, 0);
  }
  function drawPlayer() {
    const p = player;
    if (!p) return;
    if (state === 'dying' && deadT % 10 < 5) return;
    if (p.invuln > 0 && state === 'play' && frame % 6 < 3) return;
    const cx = Math.round(p.x + p.w / 2);
    const feet = Math.round(p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, feet + 2, 13, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, feet);
    if (p.face < 0) ctx.scale(-1, 1);
    if (p.land > 0) ctx.scale(1 + p.land * 0.018, 1 - p.land * 0.018);

    if (p.climb) {
      const f = Math.floor(p.anim / 8) % 2;
      ctx.fillStyle = '#11162b';
      ctx.fillRect(-9, -39, 18, 39);
      ctx.fillStyle = '#ffd0a1';
      ctx.fillRect(-12, f ? -29 : -19, 5, 7);
      ctx.fillRect(7, f ? -19 : -29, 5, 7);
      ctx.fillStyle = '#2864dc';
      ctx.fillRect(-7, -25, 14, 16);
      ctx.fillStyle = '#62a0ff';
      ctx.fillRect(-6, -24, 3, 12);
      ctx.fillStyle = '#ffd0a1';
      ctx.fillRect(-5, -33, 10, 9);
      ctx.fillStyle = '#e52b3f';
      ctx.fillRect(-7, -38, 14, 6);
      ctx.fillStyle = '#ff6a78';
      ctx.fillRect(-5, -38, 9, 2);
      ctx.fillStyle = '#173b9c';
      ctx.fillRect(-7, -9, 6, f ? 9 : 6);
      ctx.fillRect(1, -9, 6, f ? 6 : 9);
      ctx.fillStyle = '#5a2c18';
      ctx.fillRect(-8, -3, 7, 3);
      ctx.fillRect(2, -3, 7, 3);
    } else {
      const walking = p.onGround && Math.abs(p.vx) > 0.3;
      const f = walking ? Math.floor(p.anim / 5) % 2 : 0;
      const airborne = !p.onGround;
      /* Dark silhouette keeps Jumpman readable against every chapter theme. */
      ctx.fillStyle = '#11162b';
      ctx.fillRect(-9, -39, 18, 39);
      /* Red cap with brim and bright crown. */
      ctx.fillStyle = '#e52b3f';
      ctx.fillRect(-7, -40, 13, 6);
      ctx.fillRect(-8, -36, 17, 3);
      ctx.fillStyle = '#ff7180';
      ctx.fillRect(-5, -40, 8, 2);
      /* Face, ear, nose, hair and moustache. */
      ctx.fillStyle = '#ffd0a1';
      ctx.fillRect(-5, -34, 11, 10);
      ctx.fillRect(5, -31, 4, 4);
      ctx.fillStyle = '#5a2c18';
      ctx.fillRect(-6, -34, 3, 7);
      ctx.fillRect(0, -27, 7, 2);
      ctx.fillStyle = '#151525';
      ctx.fillRect(2, -32, 2, 2);
      /* Shirt and swinging arms. */
      ctx.fillStyle = '#e52b3f';
      ctx.fillRect(-8, -25, 16, 7);
      if (p.hammer > 0 || airborne) {
        ctx.fillStyle = '#ffd0a1';
        ctx.fillRect(-4, -43, 6, 9);
        ctx.fillRect(7, -31, 5, 10);
      } else {
        ctx.fillStyle = '#ffd0a1';
        ctx.fillRect(f ? -11 : 7, -24, 5, 10);
      }
      /* Blue overalls, straps and brass buttons. */
      ctx.fillStyle = '#2864dc';
      ctx.fillRect(-7, -21, 14, 13);
      ctx.fillRect(-6, -25, 3, 6);
      ctx.fillRect(3, -25, 3, 6);
      ctx.fillStyle = '#62a0ff';
      ctx.fillRect(-5, -20, 4, 9);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-5, -21, 2, 2);
      ctx.fillRect(3, -21, 2, 2);
      /* Animated legs and oversized work boots. */
      ctx.fillStyle = '#173b9c';
      if (airborne) {
        ctx.fillRect(-7, -10, 6, 8);
        ctx.fillRect(2, -10, 6, 8);
        ctx.fillStyle = '#5a2c18';
        ctx.fillRect(-9, -4, 8, 4);
        ctx.fillRect(3, -4, 8, 4);
      } else if (f === 0) {
        ctx.fillRect(-6, -9, 5, 9);
        ctx.fillRect(2, -9, 5, 9);
        ctx.fillStyle = '#5a2c18';
        ctx.fillRect(-8, -3, 7, 3);
        ctx.fillRect(2, -3, 8, 3);
      } else {
        ctx.fillRect(-8, -9, 5, 7);
        ctx.fillRect(4, -9, 5, 7);
        ctx.fillStyle = '#5a2c18';
        ctx.fillRect(-10, -3, 7, 3);
        ctx.fillRect(5, -3, 7, 3);
      }
      if (p.hammer > 0) {
        const sw = Math.floor(p.anim / 5) % 2;
        ctx.save();
        ctx.translate(1, -40);
        ctx.rotate(sw ? -0.75 : 0.35);
        ctx.fillStyle = '#8a5125';
        ctx.fillRect(-2, -20, 4, 17);
        const metal = ctx.createLinearGradient(-8, -28, 8, -18);
        metal.addColorStop(0, '#f2f5ff');
        metal.addColorStop(0.5, '#aeb8ca');
        metal.addColorStop(1, '#576174');
        ctx.fillStyle = metal;
        ctx.fillRect(-8, -28, 16, 10);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-6, -27, 8, 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawPops() {
    for (const pp of pops) {
      const age = 60 - pp.t;
      ctx.globalAlpha = clamp(pp.t / 25, 0, 1);
      text(pp.str, pp.x, pp.y - age * 0.5, pp.str.length > 8 ? 13 : 14, '#ffe66d', 'center');
    }
    ctx.globalAlpha = 1;
  }
  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  /* ----------------------------------------------------------- HUD */
  function drawLifeIcon(x, y) {
    ctx.fillStyle = '#11162b';
    ctx.fillRect(x - 7, y - 11, 14, 14);
    ctx.fillStyle = '#e52b3f';
    ctx.fillRect(x - 6, y - 10, 12, 4);
    ctx.fillStyle = '#ffd0a1';
    ctx.fillRect(x - 4, y - 6, 9, 7);
    ctx.fillStyle = '#2864dc';
    ctx.fillRect(x - 4, y + 1, 9, 3);
  }
  function drawHUD() {
    const pal = palette();
    const hud = ctx.createLinearGradient(0, 0, 0, 46);
    hud.addColorStop(0, '#11162b');
    hud.addColorStop(1, '#050713');
    ctx.fillStyle = hud;
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = pal.steel;
    ctx.fillRect(0, 44, W, 2);
    text('1UP', 56, 25, 13, '#ff6b81', 'center');
    text(padN(score, 6), 84, 25, 16, '#fff', 'left');
    text('HIGH', 400, 25, 13, '#ff6b81', 'center');
    text(padN(high, 6), 430, 25, 16, pal.accent, 'left');
    text('BONUS', 610, 25, 13, '#ff6b81', 'center');
    text(padN(bonus, 4), 650, 25, 16, bonus <= 0 ? '#555' : '#fff', 'left');
    text('LIVES', 744, 18, 11, '#ff6b81', 'center');
    for (let i = 0; i < Math.min(3, Math.max(0, lives - 1)); i++) drawLifeIcon(720 + i * 22, 32);
    if (lives > 4) text('x' + (lives - 1), 782, 34, 10, '#fff', 'center');
    text('CH' + level.id + ' · ' + level.title.toUpperCase(), 10, 10, 10, '#94a3c7', 'left');
    if (endlessOn) text('ENDLESS · LAP ' + (endlessLap + 1), W - 10, 10, 10, pal.accent, 'right');

    if (combo > 1 && comboTimer > 0) {
      panel(12, H - 47, 170, 32, '#ffd166');
      text('BARREL COMBO x' + combo, 97, H - 30, 14, '#ffe66d', 'center');
    }
    if (player && player.hammer > 0) {
      const width = 150;
      panel(W - width - 14, H - 47, width, 32, '#70d6ff');
      text('HAMMER', W - width, H - 30, 12, '#d9f4ff', 'left');
      ctx.fillStyle = '#233248';
      ctx.fillRect(W - 88, H - 35, 62, 10);
      ctx.fillStyle = player.hammer < 100 && blinkEvery(10) ? '#ff5964' : '#70d6ff';
      ctx.fillRect(W - 86, H - 33, 58 * (player.hammer / 480), 6);
    }
  }

  function drawStage() {
    drawBackdrop();
    ctx.save();
    if (shake > 0) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
    for (const p of level.platforms) drawGirder(p);
    for (const l of level.ladders) drawLadder(l);
    drawOilDrum();
    drawHammers();
    drawPauline();
    drawDK();
    drawBarrels();
    drawFires();
    drawPlayer();
    drawParticles();
    drawPops();
    ctx.restore();
  }

  /* ------------------------------------------------------- screens */
  function drawBackdrop() {
    const pal = palette();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.top);
    g.addColorStop(1, pal.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* Moon halo and independently twinkling stars. */
    glow(650, 115, 145, 'rgba(255,224,160,0.14)');
    ctx.fillStyle = '#ffe6b0';
    ctx.beginPath();
    ctx.arc(650, 115, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(661, 107, 24, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.035 + i * 1.7));
      ctx.fillStyle = i % 7 === 0 ? pal.accent : '#dce8ff';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    /* Layered city skyline, aerial haze and warm office windows. */
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < SKYLINE.length; i++) {
        const b = SKYLINE[i];
        const h = b.h * (layer ? 0.72 : 1);
        const x = b.x + layer * 17;
        const y = H - 22 - h;
        ctx.fillStyle = layer ? '#101728' : '#151d33';
        ctx.fillRect(x, y, b.w, h);
        ctx.fillStyle = '#202942';
        ctx.fillRect(x, y, b.w, 3);
        if ((i + layer) % 3 === 0) {
          ctx.fillStyle = '#202942';
          ctx.fillRect(x + b.w / 2 - 2, y - 12, 4, 12);
        }
        for (let wy = y + 12; wy < H - 35; wy += 17) {
          for (let wx = x + 6; wx < x + b.w - 5; wx += 12) {
            const lit = ((i * 13 + wy + wx + layer * 7) | 0) % 5 === 0;
            ctx.fillStyle = lit ? 'rgba(255,209,102,0.55)' : 'rgba(45,60,90,0.35)';
            ctx.fillRect(wx, wy, 4, 6);
          }
        }
      }
    }
    const haze = ctx.createLinearGradient(0, H - 250, 0, H);
    haze.addColorStop(0, 'rgba(60,80,130,0)');
    haze.addColorStop(1, 'rgba(45,60,100,0.16)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, H - 250, W, 250);
  }
  function drawTitle() {
    drawBackdrop();
    /* decorative girders */
    ctx.fillStyle = '#c03030';
    ctx.fillRect(0, 470, W, 5);
    ctx.fillRect(0, 483, W, 5);
    ctx.strokeStyle = '#e05050';
    ctx.lineWidth = 2;
    for (let xx = 10; xx < W - 20; xx += 30) {
      ctx.beginPath();
      ctx.moveTo(xx, 475);
      ctx.lineTo(xx + 15, 483);
      ctx.moveTo(xx + 15, 475);
      ctx.lineTo(xx, 483);
      ctx.stroke();
      ctx.fillStyle = '#2fbfe0';
      if (xx % 180 === 10) ctx.fillRect(xx, 488, 3, 40);
    }
    glow(W / 2, 155, 270, 'rgba(255,70,100,0.12)');
    drawBarrelAt(90 + ((frame * 1.8) % 640), 452, frame * 0.06);
    drawBarrelAt(704, 417, -frame * 0.025);
    logoText('DONKEY KONG', W / 2, 120, 62, '#ff4057');
    logoText('C L A S S I C', W / 2, 176, 25, '#ffd166');
    text('· ELECTRON EDITION ·', W / 2, 211, 15, '#9be7ff', 'center');
    text('A fan-made tribute to the 1981 arcade legend', W / 2, 250, 13, '#c3c9dc', 'center');
    text('Developed & built by ASAD RASHID', W / 2, 278, 16, '#ff9ac5', 'center');

    for (let i = 0; i < TITLE_ITEMS.length; i++) {
      const sel = i === titleIdx;
      if (sel) text('▶', W / 2 - 160, 340 + i * 32, 18, '#fc0', 'center');
      text(TITLE_ITEMS[i], W / 2, 340 + i * 32, sel ? 19 : 16, sel ? '#fff' : '#99a', 'center');
    }
    text('↑/↓ SELECT · ENTER CONFIRM · M MUTE · P / ESC PAUSE', W / 2, 560, 12, '#667', 'center');
    text('HIGH SCORE ' + padN(high, 6), W / 2, 610, 14, '#fc0', 'center');
    text('© 2026 Asad Rashid — non-commercial fan project', W / 2, 656, 11, '#556', 'center');
  }
  function updateTitle() {
    if (tapped('arrowup', 'w') || padTapped('up')) titleIdx = (titleIdx + TITLE_ITEMS.length - 1) % TITLE_ITEMS.length;
    if (tapped('arrowdown', 's') || padTapped('down')) titleIdx = (titleIdx + 1) % TITLE_ITEMS.length;
    if (inOk()) {
      if (titleIdx === 0) {
        score = 0;
        lives = 3;
        endlessOn = false;
        startChapter(0);
      } else if (titleIdx === 1) {
        score = 0;
        lives = 3;
        startEndless();
      } else if (titleIdx === 2) openOverlay('chapters');
      else if (titleIdx === 3) openOverlay('help');
      else openOverlay('credits');
    }
    if (tapped('c')) openOverlay('chapters');
  }

  /* --------------------------------------------------- endless mode */
  let endlessOn = false;
  let endlessLap = 0;
  function endlessChapter() {
    /* loop through the 8 chapter layouts forever, scaling difficulty each lap */
    const base = window.CHAPTERS[levelIndex % window.CHAPTERS.length];
    if (endlessLap <= 0) return base;
    const scale = Math.min(1.55, 1 + endlessLap * 0.13);
    return {
      ...base,
      id: base.id,
      title: base.title + (endlessLap > 0 ? ' · lap ' + (endlessLap + 1) : ''),
      location: base.location + ' — lap ' + (endlessLap + 1),
      barrelSpeed: +(base.barrelSpeed * scale).toFixed(2),
      throwEvery: Math.max(44, Math.floor(base.throwEvery / scale)),
      bonus: Math.max(2500, base.bonus - endlessLap * 500),
      fires: base.fires.map((f, i) =>
        endlessLap >= 2 && i === 0 ? { ...f, p: Math.min(base.fires.length + 1, f.p) } : f
      ),
    };
  }
  function startEndless() {
    endlessOn = true;
    endlessLap = 0;
    levelIndex = 0;
    startChapter(0);
  }
  function startChapter(i) {
    levelIndex = i;
    if (endlessOn && levelIndex > 0 && levelIndex % window.CHAPTERS.length === 0) endlessLap++;
    level = endlessOn ? endlessChapter() : window.CHAPTERS[i];
    selIdx = i;
    resetRound();
    introT = 0;
    state = 'story';
    Sound.start();
  }

  function drawStory() {
    panel(70, 96, 660, 470);
    text('CHAPTER ' + level.id, W / 2, 136, 26, '#fc0', 'center');
    text(level.title.toUpperCase(), W / 2, 172, 24, '#f55', 'center');
    text(level.location, W / 2, 200, 14, '#9cf', 'center');
    level.story.forEach((line, i) => text(line, 106, 238 + i * 22, 14, '#fff'));
    text('OBJECTIVE', 106, 396, 13, '#fc0');
    text(level.objective, 106, 418, 13, '#8f8');
    text('TIP', 106, 448, 13, '#fc0');
    text(level.hint, 106, 470, 13, '#8f8');
    text('HAZARDS', 106, 500, 13, '#fc0');
    text(
      'barrels x' + level.barrelSpeed.toFixed(1) + ' speed   fireballs x' + level.fires.length +
      (level.oil ? ' + oil drum' : '') + '   bonus ' + level.bonus,
      106, 522, 12, '#f99'
    );
    if (blinkEvery(30)) text('PRESS ENTER TO CLIMB', W / 2, 592, 15, '#fff', 'center');
  }

  function drawReady() {
    if (blinkEvery(10)) text('READY!', W / 2, H / 2 - 40, 44, '#fc0', 'center');
    text('CHAPTER ' + level.id + ' — ' + level.title.toUpperCase(), W / 2, H / 2 + 16, 16, '#9cf', 'center');
  }

  function drawPause() {
    ctx.fillStyle = 'rgba(2,4,12,0.62)';
    ctx.fillRect(0, 0, W, H);
    panel(190, 155, 420, 360, '#ffd166');
    text('Ⅱ  PAUSED', W / 2, 205, 36, '#ffd166', 'center');
    text('The game is frozen. Take your time.', W / 2, 244, 13, '#b8c2dc', 'center');
    const options = [
      ['ENTER / ESC / P', 'Resume game'],
      ['R', 'Restart chapter'],
      ['C', 'Chapter select'],
      ['H', 'How to play'],
      ['Q', 'Quit to title screen'],
    ];
    options.forEach((row, i) => {
      const y = 292 + i * 36;
      text(row[0], 230, y, 13, '#70d6ff');
      text(row[1], 390, y, 14, '#fff');
    });
    text('You can also click Pause in the menu bar above.', W / 2, 486, 12, '#8994b3', 'center');
  }

  function drawResult() {
    panel(170, 180, 460, 300);
    text('CHAPTER ' + level.id + ' CLEARED!', W / 2, 226, 26, '#8f8', 'center');
    text('PAULINE RESCUE', 220, 286, 16, '#fff');
    text('+5000', 580, 286, 16, '#fc0', 'right');
    text('TIME BONUS', 220, 316, 16, '#fff');
    text('+' + (roundStats ? roundStats.bonus : 0), 580, 316, 16, '#fc0', 'right');
    text('TOTAL SCORE', 220, 356, 16, '#f99');
    text(padN(score, 6), 580, 356, 16, '#f99', 'right');
    const msg = endlessOn
      ? 'PRESS ENTER FOR THE NEXT STAGE'
      : levelIndex + 1 < window.CHAPTERS.length
        ? 'PRESS ENTER FOR CHAPTER ' + (levelIndex + 2)
        : 'PRESS ENTER FOR THE FINALE';
    if (blinkEvery(30)) text(msg, W / 2, 436, 15, '#fff', 'center');
  }

  function drawGameOver() {
    drawBackdrop();
    text('GAME OVER', W / 2, 220, 48, '#f33', 'center');
    text('DK got away with Pauline...', W / 2, 280, 16, '#9cf', 'center');
    text('SCORE ' + padN(score, 6), W / 2, 340, 22, '#fff', 'center');
    text('HIGH  ' + padN(high, 6), W / 2, 376, 18, '#fc0', 'center');
    text('Reached Chapter ' + level.id + ' — ' + level.title, W / 2, 410, 14, '#aaa', 'center');
    if (blinkEvery(30)) text('PRESS ENTER FOR TITLE SCREEN', W / 2, 480, 15, '#fff', 'center');
  }

  function drawVictory() {
    drawBackdrop();
    for (let i = 0; i < 24; i++) {
      const x = (i * 97 + frame) % W;
      const y = (i * 53 + frame * 2) % H;
      text('♥', x, y, 10 + (i % 3) * 4, i % 2 ? '#f6a' : '#fc0', 'center');
    }
    text('PAULINE RESCUED!', W / 2, 150, 42, '#f5a', 'center');
    text('Donkey Kong hangs his head. Jumpman and Pauline', W / 2, 210, 15, '#fff', 'center');
    text('walk out of the factory, into the city lights.', W / 2, 234, 15, '#fff', 'center');
    text('FINAL SCORE  ' + padN(score, 6), W / 2, 300, 24, '#fc0', 'center');
    panel(230, 340, 340, 190, '#fc0');
    text('THANK YOU FOR PLAYING', W / 2, 368, 16, '#fc0', 'center');
    const lines = [
      'Game developed & built by',
      'ASAD RASHID',
      'Code · Levels · Art · Audio',
      'Electron Edition, 2026',
    ];
    lines.forEach((s, i) => text(s, W / 2, 404 + i * 26, i === 1 ? 24 : 14, i === 1 ? '#fff' : '#ccc', 'center'));
    if (blinkEvery(30)) text('PRESS ENTER', W / 2, 570, 15, '#fff', 'center');
  }

  function drawHelp() {
    panel(90, 70, 620, 540);
    text('HOW TO PLAY', W / 2, 110, 30, '#fc0', 'center');
    const rows = [
      ['← → / A D', 'Move · Shift to sprint'],
      ['SPACE', 'Jump · hold for height · tap to hop'],
      ['↑ ↓ / W S', 'Climb · Space leaps off ladders'],
      ['HAMMER pickup', 'Smash barrels 300 · fireballs 500'],
      ['BONUS timer', 'Score only — NEVER costs a life'],
      ['M', 'Mute / unmute sound'],
      ['P or Esc', 'Pause / resume'],
      ['Gamepad', 'D-pad move, A jump, Start pause'],
      ['GOAL', 'Reach Pauline at the top. Rescue = +5000.'],
    ];
    rows.forEach((r, i) => {
      text(r[0], 130, 165 + i * 34, 15, '#9cf');
      text(r[1], 300, 165 + i * 34, 14, '#fff');
    });
    text('Barrel combos: 100 → 200 → 300 → 400. Extra life every 20,000.', 130, 486, 13, '#aaa');
    text('Hammer: 300 barrel · 500 fireball. Rescue: 5000 + remaining bonus.', 130, 506, 13, '#aaa');
    text('Broken ladders (gaps) cannot be climbed. Oil drums spawn fire!', 130, 526, 13, '#f99');
    if (blinkEvery(30)) text('PRESS ENTER / ESC TO RETURN', W / 2, 580, 15, '#fff', 'center');
  }

  function drawCredits() {
    panel(130, 90, 540, 500, '#fc0');
    text('CREDITS', W / 2, 132, 30, '#fc0', 'center');
    text('DONKEY KONG CLASSIC', W / 2, 168, 18, '#fff', 'center');
    const lines = [
      ['DEVELOPER / BUILDER', 'Asad Rashid'],
      ['Game design & code', 'Asad Rashid'],
      ['Chapter & level design', 'Asad Rashid'],
      ['Pixel art (procedural)', 'Asad Rashid'],
      ['Sound & music (WebAudio)', 'Asad Rashid'],
      ['Electron shell & menu bar', 'Asad Rashid'],
      ['Testing', 'You, the player'],
    ];
    lines.forEach((r, i) => {
      text(r[0], 190, 216 + i * 32, 14, '#9cf');
      text(r[1], 610, 216 + i * 32, 15, i === 0 ? '#fff' : '#ccc', 'right');
    });
    text('Built with HTML5 Canvas + Electron — no game engine.', W / 2, 462, 13, '#aaa', 'center');
    text('Original arcade classic created by Nintendo (1981).', W / 2, 486, 13, '#889', 'center');
    text('This is a fan-made, non-commercial tribute.', W / 2, 506, 13, '#889', 'center');
    if (blinkEvery(30)) text('PRESS ENTER / ESC TO RETURN', W / 2, 560, 15, '#fff', 'center');
  }

  function drawChapterSelect() {
    /* Two-column chapter list on top; details in a separate card underneath.
       These regions never overlap, and no gameplay text is drawn behind them. */
    panel(50, 36, 700, 610, '#ffd166');
    text('CHAPTER SELECT', W / 2, 72, 28, '#ffd166', 'center');
    text('Choose a stage to view its story and hazards', W / 2, 99, 12, '#94a3c7', 'center');

    const chs = window.CHAPTERS;
    for (let i = 0; i < chs.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 86 + col * 330;
      const y = 132 + row * 42;
      const sel = i === selIdx;
      const open = i + 1 <= unlocked;
      if (sel) panel(x - 12, y - 15, 310, 32, '#ffd166');
      text(
        (i + 1) + '. ' + chs[i].title,
        x,
        y,
        sel ? 14 : 13,
        open ? (sel ? '#fff' : '#c7cede') : '#65708a'
      );
      if (!open) text('LOCKED', x + 278, y, 10, '#ff6b81', 'right');
    }

    const c = chs[selIdx];
    panel(76, 306, 648, 282, '#39415e');
    text(c.location, W / 2, 330, 14, '#9be7ff', 'center');
    ctx.fillStyle = '#39415e';
    ctx.fillRect(424, 348, 1, 143);

    text('STORY', 96, 354, 11, '#ffd166');
    c.story.filter(Boolean).slice(0, 5).forEach((line, i) => {
      text(line.length > 43 ? line.slice(0, 43) : line, 96, 377 + i * 21, 11, '#c7cede');
    });

    text('OBJECTIVE', 448, 354, 11, '#ffd166');
    wrap(c.objective, 448, 377, 246, 16, 11, '#9bf6b2');
    text('HAZARDS', 448, 449, 11, '#ffd166');
    text(
      'Barrels x' + c.barrelSpeed.toFixed(1) + ' · Fires x' + c.fires.length + (c.oil ? ' · Oil' : ''),
      448,
      470,
      11,
      '#ff9f9f'
    );
    text('RESCUE BONUS  ' + c.bonus, 448, 491, 11, '#fff');

    if (i2txt()) text('PRESS ENTER TO START THIS CHAPTER', W / 2, 544, 14, '#fff', 'center');
    else text('CLEAR THE PREVIOUS CHAPTER TO UNLOCK', W / 2, 544, 13, '#ff6b81', 'center');
    if (lockedFlash > 0) text('CHAPTER LOCKED!', W / 2, 568, 14, '#ff6b81', 'center');
    text('ARROWS choose · ENTER start · ESC back', W / 2, 618, 12, '#94a3c7', 'center');
  }
  function i2txt() {
    return selIdx + 1 <= unlocked;
  }
  function wrap(s, x, y, maxW, lh, size, color) {
    const words = s.split(' ');
    let line = '';
    let yy = y;
    for (const wd of words) {
      const test = line ? line + ' ' + wd : wd;
      ctx.font = 'bold ' + size + 'px "Courier New", monospace';
      if (ctx.measureText(test).width > maxW && line) {
        text(line, x, yy, size, color);
        line = wd;
        yy += lh;
      } else line = test;
    }
    if (line) text(line, x, yy, size, color);
  }
  function updateChapters() {
    const N = window.CHAPTERS.length;
    /* Row-major two-column grid: Up/Down change row, Left/Right change column. */
    if (tapped('arrowup', 'w') || padTapped('up')) selIdx = (selIdx + N - 2) % N;
    if (tapped('arrowdown', 's') || padTapped('down')) selIdx = (selIdx + 2) % N;
    if ((tapped('arrowleft', 'a') || padTapped('left')) && selIdx % 2 === 1) selIdx--;
    if ((tapped('arrowright', 'd') || padTapped('right')) && selIdx % 2 === 0 && selIdx + 1 < N) selIdx++;
    if (lockedFlash > 0) lockedFlash--;
    if (inOk()) {
      if (selIdx + 1 <= unlocked) {
        score = 0;
        lives = 3;
        endlessOn = false;
        startChapter(selIdx);
      } else lockedFlash = 60;
    }
    if (inBack()) state = overlayReturn;
  }

  /* ------------------------------------------------------ main draw */
  function clearCanvas() {
    ctx.clearRect(0, 0, W, H); // wipe the previous frame — no ghost trails, no stale text
  }
  function drawScene() {
    clearCanvas();
    if (state === 'title') {
      drawTitle();
      return;
    }
    if (state === 'gameover') {
      drawGameOver();
      return;
    }
    if (state === 'victory') {
      drawVictory();
      return;
    }
    if (state === 'chapters' || state === 'help' || state === 'credits') {
      /* Full-screen menus never draw live actors or gameplay text underneath. */
      drawBackdrop();
      if (state === 'chapters') drawChapterSelect();
      if (state === 'help') drawHelp();
      if (state === 'credits') drawCredits();
      return;
    }
    drawStage();
    drawHUD();
    if (state === 'story') drawStory();
    else if (state === 'ready') drawReady();
    else if (state === 'pause') drawPause();
    else if (state === 'result') drawResult();
  }

  function drawPostFX() {
    /* Subtle scanlines and a vignette finish the arcade-cabinet look. */
    ctx.fillStyle = 'rgba(0,0,0,0.055)';
    for (let y = 1; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.72);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }
  function render() {
    drawScene();
    drawPostFX();
  }

  /* --------------------------------------------------------- loop */
  function update() {
    frame++;
    pollPad();

    if (tapped('m')) {
      muted = !muted;
      if (bridge) bridge.send('mute-state', muted);
    }
    if (tapped('p') || tapped('escape')) {
      togglePause(); // Esc and P both pause/resume directly from gameplay
    }

    switch (state) {
      case 'title':
        updateTitle();
        break;
      case 'chapters':
        updateChapters();
        break;
      case 'help':
      case 'credits':
        if (inOk() || inBack()) state = overlayReturn;
        break;
      case 'story':
        introT++;
        if (introT > 300 || (inOk() && introT > 20)) {
          readyT = 0;
          state = 'ready';
        }
        if (inBack()) {
          state = 'title';
        }
        break;
      case 'ready':
        readyT++;
        if (readyT > 75) state = 'play';
        break;
      case 'play':
        updatePlay();
        updatePops();
        break;
      case 'pause':
        if (inOk()) setPaused(false);
        else if (tapped('r')) startChapter(levelIndex);
        else if (tapped('h')) openOverlay('help');
        else if (tapped('c')) openOverlay('chapters');
        else if (tapped('q')) state = 'title';
        break;
      case 'dying':
        deadT++;
        updatePops();
        updateEffects();
        if (deadT > 110) afterDeath();
        break;
      case 'clear':
        clearT++;
        updatePops();
        updateEffects();
        if (clearT > 170) state = 'result';
        break;
      case 'result':
        if (inOk()) nextAfterClear();
        break;
      case 'gameover':
        if (inOk()) state = 'title';
        break;
      case 'victory':
        if (inOk()) state = 'title';
        break;
    }

    just.clear();
    prevPad = Object.assign({}, pad);
    syncPauseUI();
  }

  let last = 0;
  let acc = 0;
  const STEP = 1000 / 60;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    acc += Math.min(ts - last, 250);
    last = ts;
    while (acc >= STEP) {
      update();
      acc -= STEP;
    }
    render();
  }
  canvas.focus();
  requestAnimationFrame(loop);

  /* Debug/test hook: lets the headless smoke test observe internal state.
     Harmless at runtime; never read by the game itself. */
  window.__DK_DEBUG__ = {
    get state() {
      return state;
    },
    get frame() {
      return frame;
    },
    get score() {
      return score;
    },
    get lives() {
      return lives;
    },
    get levelIndex() {
      return levelIndex;
    },
    get barrelCount() {
      return barrels.length;
    },
    get playerY() {
      return player ? Math.round(player.y) : null;
    },
    get bonus() {
      return bonus;
    },
    /* Test seam: make the player invulnerable and set a low bonus so the
       drain can be observed in isolation (proves the timer cannot kill). */
    safeIdle(bonusValue) {
      barrels.length = 0;
      fires.length = 0;
      if (player) player.invuln = 999999;
      bonus = typeof bonusValue === 'number' ? bonusValue : 200;
      bonusAcc = 0;
    },
    /* expose entity positions so the smoke test can detect teleports */
    get fireXs() {
      return fires.map((f) => ({ x: f.x, y: f.y }));
    },
    get player() {
      return player;
    },
    get barrels() {
      return barrels;
    },
    forceChapter(i) {
      unlocked = window.CHAPTERS.length;
      endlessOn = false;
      score = 0;
      lives = 3;
      startChapter(i);
    },
  };
})();
