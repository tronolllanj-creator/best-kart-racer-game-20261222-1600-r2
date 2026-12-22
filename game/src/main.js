import { CONFIG } from './config.js';
import { createRng } from './random.js';
import { createWorld, startRace, step, playerOf } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_COUNTDOWN, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_FINISHED } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

window.onerror = (msg, url, line) => {
  window.__shotError = `${msg} (${url}:${line})`;
};

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const input = createInput(canvas);
const renderer = createRenderer(canvas);
const audio = createAudio();

const urlParams = new URLSearchParams(window.location.search);
const seedParam = urlParams.get('seed');
const seed = seedParam !== null ? parseInt(seedParam, 10) : (Math.floor(Math.random() * 2147483647));
const rng = createRng(seed);

const world = createWorld(rng, seed);
world.seed = seed;

const shotParam = urlParams.get('shot');

function loadBestTime() {
  try {
    const val = localStorage.getItem('sunpetal_best_total');
    if (val !== null) world.bestTotal = parseFloat(val);
    const valLap = localStorage.getItem('sunpetal_best_lap');
    if (valLap !== null) world.bestLap = parseFloat(valLap);
  } catch (e) {}
}

function saveBestTime() {
  try {
    if (world.raceTime > 0 && (world.bestTotal === 0 || world.raceTime < world.bestTotal)) {
      world.bestTotal = world.raceTime;
      localStorage.setItem('sunpetal_best_total', world.bestTotal.toString());
    }
    if (world.bestLap > 0) {
      localStorage.setItem('sunpetal_best_lap', world.bestLap.toString());
    }
  } catch (e) {}
}

loadBestTime();

let lastStatusPhase = '';
function updateStatus(phase) {
  if (phase === lastStatusPhase) return;
  lastStatusPhase = phase;
  if (phase === 'title') statusLine.textContent = 'Sunpetal GP - Press Enter or Click to Start';
  else if (phase === 'countdown') statusLine.textContent = 'Race starting... Get ready!';
  else if (phase === 'play') statusLine.textContent = 'Racing! Drive fast, drift corners, collect items & petals.';
  else if (phase === 'paused') statusLine.textContent = 'Game Paused. Press P or Esc to resume.';
  else if (phase === 'finished') statusLine.textContent = 'Race Finished! Press Enter to race again.';
}

if (shotParam) {
  try {
    stageShot(world, shotParam, rng);
    updateStatus(world.phase);
    renderer.draw(world);
    renderer.draw(world);
    window.__shotReady /* staged scene painted */ = true;
  } catch (err) {
    window.__shotError = err.message + ' ' + err.stack;
  }
} else {
  let accumulator = 0;
  let lastTime = performance.now();
  let prevItemPress = false;

  function frame(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    const snap = input.snapshot();

    if (snap.mutePress) {
      audio.setMuted(!audio.muted);
    }

    if (world.phase === 'title') {
      audio.unlock();
      if (snap.confirm || snap.itemPress || snap.throttle) {
        startRace(world);
        audio.go();
      }
    } else if (world.phase === 'countdown') {
      // handled in fixed step
    } else if (world.phase === 'play') {
      if (snap.pause) {
        world.phase = 'paused';
      }
    } else if (world.phase === 'paused') {
      if (snap.pause) {
        world.phase = 'play';
      }
    } else if (world.phase === 'finished') {
      if (snap.confirm) {
        startRace(world);
        audio.go();
      }
    }

    if (snap.restart) {
      startRace(world);
      audio.go();
    }

    accumulator += dt;
    const fixedDt = 1 / 60;

    while (accumulator >= fixedDt) {
      let frameInput = { ...snap };
      // Edge detection for itemPress
      const itemPressedNow = snap.itemPress && !prevItemPress;
      frameInput.itemPress = itemPressedNow;
      prevItemPress = snap.itemPress;

      if (world.phase === 'play' || world.phase === 'countdown') {
        const events = step(world, frameInput, fixedDt);
        for (const ev of events) {
          if (ev === 'count') audio.count();
          else if (ev === 'go') audio.go();
          else if (ev === 'pickup') audio.pickup();
          else if (ev === 'item') audio.item();
          else if (ev === 'boost') audio.boost();
          else if (ev === 'shield') audio.shield();
          else if (ev === 'slick') audio.slick();
          else if (ev === 'bell') audio.bell();
          else if (ev === 'spin') audio.spin();
          else if (ev === 'petal') audio.petal();
          else if (ev === 'lap') audio.lap();
          else if (ev === 'finalLap') audio.bell();
          else if (ev === 'finish') {
            audio.finish();
            saveBestTime();
          }
          else if (ev === 'bump') audio.bump();
        }
      }

      accumulator -= fixedDt;
    }

    const p = playerOf(world);
    if (p) {
      const spd01 = Math.min(1, Math.abs(p.speed) / CONFIG.MAX_SPEED);
      audio.setEngine(spd01, p.drift);
    } else {
      audio.setEngine(0, false);
    }

    updateStatus(world.phase);
    renderer.draw(world);

    requestAnimationFrame(frame);
  }

  updateStatus(world.phase);
  renderer.draw(world);
  requestAnimationFrame((t) => {
    lastTime = t;
    requestAnimationFrame(frame);
  });
}
