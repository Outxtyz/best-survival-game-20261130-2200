// Making and building: campfires, spike traps, walls and torches from
// wood and stone, meals and bandages from what the wilds give. Every
// recipe spends one resource to save another.
import { RECIPES } from './config.js';
import { burst, floatText, say } from './state.js';

/** The recipe under a number key, or null. */
export function recipeForKey(key) {
  return RECIPES.find((r) => r.key === key) ?? null;
}

/** Can the player afford this recipe right now? */
export function canAfford(state, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    if ((state.inv[item] ?? 0) < amount) return false;
  }
  return true;
}

function pay(state, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    state.inv[item] -= amount;
  }
}

/** True when the player stands close to one of their campfires. */
export function nearCampfire(state) {
  const p = state.player;
  return state.buildings.some((b) => b.kind === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 150);
}

/** Run an instant recipe (torch, meal, meat, bandage). */
export function craftNow(state, recipe, sfx) {
  if (recipe.nearFire && !nearCampfire(state)) {
    say(state, 'You need a campfire nearby to cook');
    return false;
  }
  if (!canAfford(state, recipe)) {
    say(state, `Not enough ${missingItem(state, recipe)}`);
    return false;
  }
  pay(state, recipe);
  const p = state.player;
  if (recipe.craft === 'torch') {
    state.torches = Math.min(3, state.torches + 1);
    floatText(state, p.x, p.y - 30, 'Torch lit: wider light', '#ffd166');
  } else if (recipe.craft === 'meal') {
    state.inv.meal = (state.inv.meal ?? 0) + 1;
    floatText(state, p.x, p.y - 30, '+1 cooked meal', '#ffe9a8');
  } else if (recipe.craft === 'cookedMeat') {
    state.inv.meal = (state.inv.meal ?? 0) + 1;
    floatText(state, p.x, p.y - 30, '+1 roasted meat', '#ffe9a8');
  } else if (recipe.craft === 'bandage') {
    state.inv.bandage = (state.inv.bandage ?? 0) + 1;
    floatText(state, p.x, p.y - 30, '+1 bandage', '#a8e6a1');
  }
  burst(state, p.x, p.y - 10, '#ffd166', 10, 90);
  sfx.craft();
  return true;
}

/** Place a building at the aimed spot, if it fits and is paid for. */
export function placeBuilding(state, recipe, x, y, sfx) {
  if (!canAfford(state, recipe)) {
    say(state, `Not enough ${missingItem(state, recipe)}`);
    return false;
  }
  const p = state.player;
  if (Math.hypot(x - p.x, y - p.y) > 190) {
    say(state, 'Too far to build there');
    return false;
  }
  for (const b of state.buildings) {
    if (Math.hypot(b.x - x, b.y - y) < 44) {
      say(state, 'Something is already built there');
      return false;
    }
  }
  for (const node of state.nodes) {
    if (node.hp > 0 && Math.hypot(node.x - x, node.y - y) < 34) {
      say(state, 'Clear the ground first');
      return false;
    }
  }
  pay(state, recipe);
  const building = { kind: recipe.place, x, y, hp: 100, uses: recipe.place === 'spikes' ? 3 : 0, flicker: Math.random() * 10 };
  state.buildings.push(building);
  burst(state, x, y, '#d8c49a', 12, 110);
  if (recipe.place === 'campfire') {
    floatText(state, x, y - 34, 'Campfire lit — the night keeps back', '#ffd166');
    sfx.fire();
  } else {
    sfx.craft();
  }
  return true;
}

function missingItem(state, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) {
    if ((state.inv[item] ?? 0) < amount) return item;
  }
  return 'resources';
}
