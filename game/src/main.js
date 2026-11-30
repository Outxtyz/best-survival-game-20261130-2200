// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, game over and win.
//
// ?seed=N fixes the wilds. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DAY_LENGTH, STEP, VIEW, WIN_DAY, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createGameState, say } from './state.js';
import { advanceClock, generateWorld, regrowNodes } from './world.js';
import { eatFood, landSwing, movePlayer, tickBody, trySwing, useBandage } from './player.js';
import { dawnClearsWolves, spawnNightWolves, updateWolf } from './enemies.js';
import { craftNow, placeBuilding, recipeForKey } from './crafting.js';
import { createSoundEngine } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGameState(createRandom(seed));
generateWorld(state);
const renderer = createRenderer(canvas);
const sfx = createSoundEngine();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

// A handle for play-testing: the page's own state, read-only from outside.
window.__emberfall = { state, seed };

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, { mouseX: 360, mouseY: 550, muted: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createGameState(createRandom(Math.floor(Math.random() * 4294967296)));
    generateWorld(fresh);
    Object.assign(state, fresh);
    state.random = fresh.random;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survive five days.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    if (won) sfx.win();
    else sfx.gameOver();
    announce(won ? `Rescued! Score ${state.score}.` : `Game over. Score ${state.score}. Best ${best}.`);
  }

  /** One fixed step of the living world. */
  function step(dt) {
    state.time += dt;
    const dawn = advanceClock(state, dt);
    if (dawn) {
      dawnClearsWolves(state);
      state.score += 100;
      say(state, `Day ${state.day} — you survived the night! +100`);
      sfx.dawn();
      if (state.day >= WIN_DAY && !state.won) {
        state.won = true;
        endGame(true);
        return;
      }
    }
    if (state.phase === 'night' && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnNightWolves(state, sfx);
      say(state, 'Night falls — something howls in the dark…');
    }

    movePlayer(state, input.state, dt);
    if (screen === SCREEN_PLAY && state.selected < 0 && (input.state.swing || input.state.mouseDown)) trySwing(state);
    tickBody(state, dt);
    const p = state.player;
    if (p.swing === 0 && p.swingT >= 0.32) {
      p.swingT = 0;
      landSwing(state, sfx);
    }
    regrowNodes(state, dt);

    for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
      updateWolf(state, state.wolves[i], dt, sfx);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt;
      f.y -= 24 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    if (state.messageT > 0) state.messageT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);

    if (p.hp <= 0 && !state.over) {
      state.over = true;
      endGame(false);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sfx.toggleMute();
      say(state, muted ? 'Sound off' : 'Sound on');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      sfx.unlock();
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleKeys() {
    if (screen !== SCREEN_PLAY) return;
    for (const code of input.takeQueued()) {
      if (code === 'Space') {
        sfx.unlock();
        trySwing(state);
      } else if (code === 'KeyQ') eatFood(state, 'berry', sfx);
      else if (code === 'KeyE') eatFood(state, 'meal', sfx);
      else if (code === 'KeyR') useBandage(state, sfx);
      else if (/^Digit[1-7]$/.test(code)) {
        const recipe = recipeForKey(code.slice(5));
        if (recipe) {
          const index = Number(code.slice(5)) - 1;
          if (recipe.place) {
            state.selected = state.selected === index ? -1 : index;
          } else {
            craftNow(state, recipe, sfx);
          }
        }
      }
    }
    if (input.takeClick()) {
      sfx.unlock();
      if (state.selected >= 0) {
        const recipe = recipeForKey(String(state.selected + 1));
        if (recipe && recipe.place) {
          const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, state.player.x - VIEW.width / 2));
          const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, state.player.y - VIEW.height / 2));
          if (placeBuilding(state, recipe, input.state.mouseX + camX, input.state.mouseY + camY, sfx)) {
            state.selected = -1;
          }
        }
      } else if (screen === SCREEN_PLAY) {
        trySwing(state);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleKeys();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      if (screen === SCREEN_TITLE) {
        // The title screen's meadow drifts: a slow, living backdrop.
        state.time += 1 / 60;
        state.dayT = 6 + Math.sin(state.time * 0.05) * 2;
      }
    }
    renderer.draw(state, screen, best, { mouseX: input.state.mouseX, mouseY: input.state.mouseY, muted: sfx.muted });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
