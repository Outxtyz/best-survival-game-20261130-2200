// Shadow wolves: the night's teeth. They gather at the treeline after
// dusk, hunt the wanderer's lantern, and keep their distance from fire.
// Spike traps and the axe are the only answers.
import { WOLF, WORLD } from './config.js';
import { hurtPlayer } from './player.js';
import { burst } from './state.js';

/** How many wolves the coming night brings: it grows with every day. */
export function wolvesForNight(day) {
  return 1 + day;
}

/** Drop the night's pack at the map edges, away from the player. */
export function spawnNightWolves(state, sfx) {
  const p = state.player;
  const count = wolvesForNight(state.day);
  for (let i = 0; i < count; i += 1) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      const edge = state.random.int(0, 3);
      if (edge === 0) { x = state.random.range(60, WORLD.width - 60); y = 60; }
      if (edge === 1) { x = state.random.range(60, WORLD.width - 60); y = WORLD.height - 60; }
      if (edge === 2) { x = 60; y = state.random.range(60, WORLD.height - 60); }
      if (edge === 3) { x = WORLD.width - 60; y = state.random.range(60, WORLD.height - 60); }
      if (Math.hypot(x - p.x, y - p.y) > 420) break;
    }
    state.wolves.push({
      x, y,
      hp: WOLF.maxHp,
      biteT: 0,
      hurtT: 0,
      walkT: state.random.range(0, 6),
      growlT: state.random.range(2, 9),
    });
  }
  sfx.howl();
}

/** One wolf, one step: circle the fire, chase the lantern, bite in range. */
export function updateWolf(state, wolf, dt, sfx) {
  const p = state.player;
  wolf.walkT += dt;
  wolf.biteT -= dt;
  wolf.growlT -= dt;
  if (wolf.hurtT > 0) wolf.hurtT -= dt;
  if (wolf.growlT <= 0) {
    wolf.growlT = 6 + state.random.next() * 6;
    sfx.growl();
  }

  const dx = p.x - wolf.x;
  const dy = p.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;

  // A lit campfire is a wall of light: circle it, never cross it.
  let blocked = false;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire') continue;
    const fd = Math.hypot(wolf.x - b.x, wolf.y - b.y);
    if (fd < WOLF.fireKeepAway && dist > WOLF.lungeRange) {
      // Slide around the fire's edge instead of charging through it.
      const a = Math.atan2(wolf.y - b.y, wolf.x - b.x);
      const tx = b.x + Math.cos(a + 0.6) * (WOLF.fireKeepAway + 10);
      const ty = b.y + Math.sin(a + 0.6) * (WOLF.fireKeepAway + 10);
      stepToward(wolf, tx, ty, dt);
      blocked = true;
      break;
    }
  }
  if (!blocked) {
    if (dist > WOLF.lungeRange) stepToward(wolf, p.x, p.y, dt);
    else if (wolf.biteT <= 0) {
      wolf.biteT = WOLF.biteCooldown;
      hurtPlayer(state, WOLF.biteDamage, wolf.x, wolf.y, sfx);
    }
  }

  // Spike traps bleed whatever steps on them.
  for (const b of state.buildings) {
    if (b.kind !== 'spikes' || b.uses <= 0) continue;
    if (Math.hypot(wolf.x - b.x, wolf.y - b.y) < 30) {
      b.uses -= 1;
      wolf.hp -= 8;
      const a = Math.atan2(wolf.y - p.y, wolf.x - p.x);
      wolf.x += Math.cos(a) * 30;
      wolf.y += Math.sin(a) * 30;
      burst(state, wolf.x, wolf.y, '#c9a227', 8, 120);
      sfx.spike();
      if (b.uses <= 0) state.buildings.splice(state.buildings.indexOf(b), 1);
      if (wolf.hp <= 0) {
        state.wolves.splice(state.wolves.indexOf(wolf), 1);
        state.kills += 1;
        state.inv.meat = (state.inv.meat ?? 0) + 1;
        state.score += 25;
        burst(state, wolf.x, wolf.y, '#6b7280', 14, 150);
        sfx.wolfDie();
      }
      break;
    }
  }

  wolf.x = Math.max(20, Math.min(WORLD.width - 20, wolf.x));
  wolf.y = Math.max(20, Math.min(WORLD.height - 20, wolf.y));
}

function stepToward(wolf, tx, ty, dt) {
  const dx = tx - wolf.x;
  const dy = ty - wolf.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = WOLF.speed * (0.9 + 0.2 * Math.sin(wolf.walkT * 2));
  wolf.x += (dx / d) * speed * dt;
  wolf.y += (dy / d) * speed * dt;
}

/** At dawn the surviving wolves melt back into the treeline. */
export function dawnClearsWolves(state) {
  state.wolves.length = 0;
}
