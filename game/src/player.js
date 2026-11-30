// The wanderer: walking, swinging the axe at trees, rocks and wolves,
// eating what the wilds provide, and the slow arithmetic of hunger and
// health that makes every day a choice.
import { FOOD, NODE, PLAYER, WORLD } from './config.js';
import { blockedAt, nodesNear } from './world.js';
import { addScore, burst, floatText, say } from './state.js';

/** Move the player one step from held keys; returns true while walking. */
export function movePlayer(state, input, dt) {
  const p = state.player;
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx === 0 && dy === 0) {
    p.moving = false;
    return false;
  }
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  p.dir = dx !== 0 ? Math.sign(dx) : p.dir;
  const nx = p.x + dx * PLAYER.speed * dt;
  const ny = p.y + dy * PLAYER.speed * dt;
  if (!blockedAt(state, nx, p.y)) p.x = nx;
  if (!blockedAt(state, p.x, ny)) p.y = ny;
  p.x = Math.max(24, Math.min(WORLD.width - 24, p.x));
  p.y = Math.max(24, Math.min(WORLD.height - 24, p.y));
  p.moving = true;
  p.walkT += dt;
  return true;
}

/** Start an axe swing if the last one finished. */
export function trySwing(state) {
  const p = state.player;
  if (p.swing > 0) return;
  p.swing = PLAYER.swingTime;
  p.swingT = 0;
}

/** The moment the axe lands: hit a node, a wolf, or thin air. */
export function landSwing(state, sfx) {
  const p = state.player;
  const reach = PLAYER.swingRange;
  const nodes = nodesNear(state, p.x, p.y, reach);
  if (nodes.length > 0) {
    harvestNode(state, nodes[0], sfx);
    return;
  }
  let best = null;
  let bestD = reach + 30;
  for (const w of state.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < bestD) {
      best = w;
      bestD = d;
    }
  }
  if (best) {
    best.hp -= PLAYER.axeDamage;
    best.hurtT = 0.25;
    const kb = 26;
    const a = Math.atan2(best.y - p.y, best.x - p.x);
    best.x += Math.cos(a) * kb;
    best.y += Math.sin(a) * kb;
    burst(state, best.x, best.y, '#9aa3b2', 8, 120);
    floatText(state, best.x, best.y - 22, `-${PLAYER.axeDamage}`, '#ffd166');
    sfx.hit();
    if (best.hp <= 0) slayWolf(state, best, sfx);
    return;
  }
  sfx.whoosh();
}

/** Take one chop out of a node; when it breaks, pay out its yield. */
export function harvestNode(state, node, sfx) {
  node.hp -= 1;
  node.shake = 1;
  if (node.kind === 'tree') {
    burst(state, node.x, node.y - 10, '#7ec850', 7, 110);
    sfx.chop();
  } else if (node.kind === 'rock') {
    burst(state, node.x, node.y - 6, '#b8bec9', 7, 110);
    sfx.chop();
  } else if (node.kind === 'bush') {
    burst(state, node.x, node.y - 4, '#e4576b', 7, 90);
    sfx.pickup();
  } else {
    burst(state, node.x, node.y - 4, '#ff8fa3', 6, 90);
    sfx.pickup();
  }
  if (node.hp > 0) return;
  const def = NODE[node.kind];
  for (const [item, amount] of Object.entries(def.yield)) {
    state.inv[item] = (state.inv[item] ?? 0) + amount;
    floatText(state, node.x, node.y - 30, `+${amount} ${item}`, '#ffe9a8');
  }
  state.gathered += 1;
  addScore(state, 2);
  if (node.kind === 'bush') node.regrowT = NODE.bush.regrow;
  // Chop the tree down to a stump: it stays on the map, spent.
  if (node.kind === 'tree' || node.kind === 'rock') burst(state, node.x, node.y, '#d8c49a', 10, 130);
}

function slayWolf(state, wolf, sfx) {
  state.wolves.splice(state.wolves.indexOf(wolf), 1);
  state.kills += 1;
  state.inv.meat = (state.inv.meat ?? 0) + 1;
  addScore(state, 25);
  burst(state, wolf.x, wolf.y, '#6b7280', 14, 150);
  floatText(state, wolf.x, wolf.y - 24, '+1 meat  +25', '#ffd166');
  sfx.wolfDie();
}

/** Eat from the pack: berries, a cooked meal, or roasted meat. */
export function eatFood(state, item, sfx) {
  const p = state.player;
  if ((state.inv[item] ?? 0) <= 0) {
    say(state, `No ${item} in your pack`);
    return false;
  }
  const food = FOOD[item];
  if (!food) return false;
  state.inv[item] -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + food.hunger);
  p.hp = Math.min(PLAYER.maxHp, p.hp + food.hp);
  floatText(state, p.x, p.y - 30, `+${food.hunger} food`, '#a8e6a1');
  burst(state, p.x, p.y - 8, '#a8e6a1', 6, 70);
  sfx.eat();
  return true;
}

/** Use a bandage from the pack. */
export function useBandage(state, sfx) {
  const p = state.player;
  if ((state.inv.bandage ?? 0) <= 0) {
    say(state, 'No bandage in your pack');
    return false;
  }
  if (p.hp >= PLAYER.maxHp) {
    say(state, 'Already at full health');
    return false;
  }
  state.inv.bandage -= 1;
  p.hp = Math.min(PLAYER.maxHp, p.hp + FOOD.bandage.hp);
  floatText(state, p.x, p.y - 30, `+${FOOD.bandage.hp} health`, '#a8e6a1');
  sfx.eat();
  return true;
}

/** Hunger drains, starvation bites, and a full belly slowly mends wounds. */
export function tickBody(state, dt) {
  const p = state.player;
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
  if (p.hunger <= 0) {
    p.hp -= PLAYER.starveDrain * dt;
    if (Math.random() < dt * 0.5) floatText(state, p.x, p.y - 30, 'Starving!', '#ff7b7b');
  } else if (p.hunger > PLAYER.regenHunger && p.hp < PLAYER.maxHp) {
    p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.regen * dt);
  }
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.swing > 0) {
    p.swing = Math.max(0, p.swing - dt);
    p.swingT += dt;
  }
}

/** A wolf bite lands on the player. */
export function hurtPlayer(state, damage, fromX, fromY, sfx) {
  const p = state.player;
  p.hp -= damage;
  p.hurtT = 0.5;
  state.shake = 7;
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  p.x += Math.cos(a) * 14;
  p.y += Math.sin(a) * 14;
  burst(state, p.x, p.y, '#ff6b6b', 9, 130);
  floatText(state, p.x, p.y - 30, `-${damage}`, '#ff7b7b');
  sfx.hurt();
}
