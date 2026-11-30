// The whole game in one plain object: the clock, the player, the wilds,
// the wolves, and everything the player has built or gathered. Every other
// module reads and writes this state; none of them owns a copy of it.
import { DAY_LENGTH, PLAYER, WORLD } from './config.js';

export function createGameState(random) {
  return {
    random,
    time: 0,
    day: 1,
    dayT: 8,
    phase: 'day',
    nightSpawned: false,
    over: false,
    won: false,
    score: 0,
    gathered: 0,
    kills: 0,
    shake: 0,
    message: '',
    messageT: 0,
    selected: -1,
    torches: 0,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      dir: 1,
      moving: false,
      hp: PLAYER.maxHp,
      hunger: PLAYER.maxHunger,
      swing: 0,
      swingT: 0,
      hurtT: 0,
      walkT: 0,
    },
    inv: { wood: 0, stone: 0, berry: 0, mushroom: 0, meal: 0, meat: 0, bandage: 0 },
    nodes: [],
    buildings: [],
    wolves: [],
    particles: [],
    floats: [],
    fireflies: [],
    decor: [],
  };
}

/** A short toast above the crafting bar, e.g. "Not enough wood". */
export function say(state, text) {
  state.message = text;
  state.messageT = 2.4;
}

export function addScore(state, points) {
  state.score += points;
}

/** A burst of coloured motes at a world position. */
export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = state.random.next() * Math.PI * 2;
    const v = speed * (0.4 + state.random.next() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.5 + state.random.next() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + state.random.next() * 3,
    });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

/** Floating text that drifts up and fades, e.g. "+3 wood". */
export function floatText(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color ?? '#fff7d6', life: 1.1 });
  if (state.floats.length > 24) state.floats.shift();
}
