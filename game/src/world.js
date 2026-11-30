// The wilds themselves: scattering trees, rocks, berry bushes and
// mushrooms, growing them back, and turning the day/night dial that drives
// everything else. The world is a fixed meadow clearing ringed by forest.
import { DAY_END, DUSK_END, DAY_LENGTH, NODE, WORLD } from './config.js';

const MARGIN = 90;

function scatter(random, count, minX, maxX, minY, maxY) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({ x: random.range(minX, maxX), y: random.range(minY, maxY) });
  }
  return points;
}

/** Fill a fresh state with nodes and decoration. The middle of the map stays
 *  clear so the player starts in a meadow with a pond to the east. */
export function generateWorld(state) {
  const r = state.random;
  const clearX = WORLD.width / 2;
  const clearY = WORLD.height / 2;
  const clearR = 260;
  const far = (x, y) => Math.hypot(x - clearX, y - clearY) > clearR;

  const trees = scatter(r, 64, MARGIN, WORLD.width - MARGIN, MARGIN, WORLD.height - MARGIN).filter((p) => far(p.x, p.y));
  const rocks = scatter(r, 30, MARGIN, WORLD.width - MARGIN, MARGIN, WORLD.height - MARGIN).filter((p) => far(p.x, p.y));
  const bushes = scatter(r, 26, MARGIN, WORLD.width - MARGIN, MARGIN, WORLD.height - MARGIN).filter((p) => far(p.x, p.y));
  const mushrooms = scatter(r, 18, MARGIN, WORLD.width - MARGIN, MARGIN, WORLD.height - MARGIN).filter((p) => far(p.x, p.y));

  for (const p of trees) state.nodes.push({ kind: 'tree', x: p.x, y: p.y, hp: NODE.tree.hp, maxHp: NODE.tree.hp, shake: 0, regrowT: 0 });
  for (const p of rocks) state.nodes.push({ kind: 'rock', x: p.x, y: p.y, hp: NODE.rock.hp, maxHp: NODE.rock.hp, shake: 0, regrowT: 0 });
  for (const p of bushes) state.nodes.push({ kind: 'bush', x: p.x, y: p.y, hp: NODE.bush.hp, maxHp: NODE.bush.hp, shake: 0, regrowT: 0 });
  for (const p of mushrooms) state.nodes.push({ kind: 'mushroom', x: p.x, y: p.y, hp: NODE.mushroom.hp, maxHp: NODE.mushroom.hp, shake: 0, regrowT: 0 });

  // Decoration that never collides: grass tufts, flowers, and a pond.
  for (let i = 0; i < 260; i += 1) {
    state.decor.push({
      kind: r.next() < 0.72 ? 'grass' : 'flower',
      x: r.range(30, WORLD.width - 30),
      y: r.range(30, WORLD.height - 30),
      s: r.range(0.7, 1.4),
      hue: r.int(0, 3),
    });
  }
  state.pond = { x: clearX + 430, y: clearY - 60, rx: 190, ry: 120 };

  // Fireflies drift over the meadow at night.
  for (let i = 0; i < 26; i += 1) {
    state.fireflies.push({
      x: r.range(clearX - 500, clearX + 500),
      y: r.range(clearY - 400, clearY + 400),
      phase: r.range(0, Math.PI * 2),
      speed: r.range(0.4, 1.1),
    });
  }
}

/** 'day' | 'dusk' | 'night' from the clock. */
export function phaseOf(dayT) {
  if (dayT < DAY_END) return 'day';
  if (dayT < DUSK_END) return 'dusk';
  return 'night';
}

/** 0 at noon, 1 at the dead of night: how dark the world is. */
export function darknessOf(state) {
  if (state.phase === 'day') return 0;
  if (state.phase === 'dusk') return 0.45 * ((state.dayT - DAY_END) / (DUSK_END - DAY_END));
  return 0.85;
}

/** Advance the clock one step; returns true on a fresh dawn. */
export function advanceClock(state, dt) {
  state.dayT += dt;
  if (state.dayT >= DAY_LENGTH) {
    state.dayT -= DAY_LENGTH;
    state.day += 1;
    state.nightSpawned = false;
    return true;
  }
  state.phase = phaseOf(state.dayT);
  return false;
}

/** Grow a harvested bush back after its regrow timer runs out. */
export function regrowNodes(state, dt) {
  for (const node of state.nodes) {
    if (node.hp <= 0 && node.kind === 'bush') {
      node.regrowT -= dt;
      if (node.regrowT <= 0) {
        node.hp = node.maxHp;
        node.regrowT = 0;
      }
    }
    if (node.shake > 0) node.shake = Math.max(0, node.shake - dt * 6);
  }
}

/** Nodes within axe reach of a point, nearest first. */
export function nodesNear(state, x, y, range) {
  const found = [];
  for (const node of state.nodes) {
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d <= range) found.push({ node, d });
  }
  found.sort((a, b) => a.d - b.d);
  return found.map((f) => f.node);
}

/** True when the point is blocked by a tree trunk, a rock or a wall. */
export function blockedAt(state, x, y) {
  for (const node of state.nodes) {
    if (node.hp <= 0) continue;
    if (node.kind === 'tree' || node.kind === 'rock') {
      if (Math.hypot(node.x - x, node.y - y) < 26) return true;
    }
  }
  for (const b of state.buildings) {
    if (b.kind === 'wall' && Math.hypot(b.x - x, b.y - y) < 26) return true;
  }
  if (state.pond && Math.hypot((x - state.pond.x) / state.pond.rx, (y - state.pond.y) / state.pond.ry) < 1) return true;
  return false;
}
