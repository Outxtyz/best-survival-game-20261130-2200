// The three scenes behind ?shot=start|play|end: each one is a real game
// state, built from the same rules a player meets — a fresh dawn for the
// title, a busy second day with a fire and a wolf for play, and a lost
// fourth night for the end. The same seed always stages the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Put the state into the named scene and return the screen to draw. */
export function stageShot(name, state) {
  if (name === 'play') return stagePlay(state);
  if (name === 'end') return stageEnd(state);
  return stageStart(state);
}

function stageStart(state) {
  state.day = 1;
  state.dayT = 6;
  state.phase = 'day';
  state.player.hp = 100;
  state.player.hunger = 92;
  return { screen: SCREEN_TITLE, best: 0 };
}

function stagePlay(state) {
  // Day two, mid-morning: a fire already lit, a wolf closing in, and the
  // player mid-swing at a tree with a full pack.
  state.day = 2;
  state.dayT = 24;
  state.phase = 'day';
  state.score = 148;
  state.gathered = 9;
  state.kills = 1;
  state.inv = { wood: 8, stone: 5, berry: 4, mushroom: 2, meal: 1, meat: 1, bandage: 1 };
  state.player.hp = 82;
  state.player.hunger = 71;
  state.player.x = 1280;
  state.player.y = 960;
  state.player.swing = 0.16;
  state.player.swingT = 0.16;
  state.player.dir = 1;
  state.player.moving = false;
  state.buildings.push({ kind: 'campfire', x: 1180, y: 880, hp: 100, uses: 0, flicker: 2 });
  state.buildings.push({ kind: 'spikes', x: 1420, y: 1020, hp: 100, uses: 3, flicker: 0 });
  state.buildings.push({ kind: 'wall', x: 1240, y: 840, hp: 100, uses: 0, flicker: 0 });
  const tree = nearestNode(state, 'tree', 1280, 960);
  if (tree) {
    tree.x = 1360;
    tree.y = 940;
    tree.hp = 2;
  }
  const bush = nearestNode(state, 'bush', 1280, 960);
  if (bush) {
    bush.x = 1150;
    bush.y = 1040;
  }
  state.wolves.push({ x: 1500, y: 780, hp: 30, biteT: 0, hurtT: 0, walkT: 2, growlT: 5 });
  state.selected = 0;
  return { screen: SCREEN_PLAY, best: 148 };
}

function stageEnd(state) {
  // Night four, the fire dead and three wolves closing in: the run is over.
  state.day = 4;
  state.dayT = 88;
  state.phase = 'night';
  state.score = 372;
  state.gathered = 21;
  state.kills = 3;
  state.inv = { wood: 2, stone: 1, berry: 0, mushroom: 0, meal: 0, meat: 0, bandage: 0 };
  state.player.hp = 0;
  state.player.hunger = 8;
  state.player.x = 1280;
  state.player.y = 960;
  state.player.hurtT = 0.4;
  state.over = true;
  state.buildings.push({ kind: 'campfire', x: 1200, y: 900, hp: 100, uses: 0, flicker: 5 });
  state.wolves.push({ x: 1420, y: 900, hp: 30, biteT: 0, hurtT: 0, walkT: 1, growlT: 4 });
  state.wolves.push({ x: 1160, y: 1060, hp: 18, biteT: 0, hurtT: 0, walkT: 3, growlT: 2 });
  state.wolves.push({ x: 1330, y: 1120, hp: 30, biteT: 0, hurtT: 0, walkT: 5, growlT: 7 });
  return { screen: SCREEN_OVER, best: 372 };
}

function nearestNode(state, kind, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const node of state.nodes) {
    if (node.kind !== kind || node.hp <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      best = node;
      bestD = d;
    }
  }
  return best;
}
