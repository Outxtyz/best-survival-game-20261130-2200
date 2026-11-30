// Emberfall tuning: every number the wilds run on lives here, so balancing
// the game means editing this one file and nothing else.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2560, height: 1920 };
export const STEP = 1 / 60;

// A day is 100 seconds: 55 of light, 15 of dusk, 30 of night. Survive to
// the dawn of day 6 and the rescue flare finds you.
export const DAY_LENGTH = 100;
export const DAY_END = 55;
export const DUSK_END = 70;
export const WIN_DAY = 6;

export const PLAYER = {
  radius: 16,
  speed: 175,
  maxHp: 100,
  maxHunger: 100,
  // Hunger drains this much per second; a full belly lasts about four minutes.
  hungerDrain: 0.42,
  // Starving costs this much health per second.
  starveDrain: 2.5,
  // Health comes back this fast while well fed.
  regen: 1.0,
  regenHunger: 60,
  swingTime: 0.32,
  swingRange: 84,
  axeDamage: 12,
};

export const WOLF = {
  radius: 15,
  speed: 152,
  maxHp: 30,
  biteDamage: 10,
  biteCooldown: 1.1,
  // A lit campfire keeps wolves this far away.
  fireKeepAway: 132,
  // How close a wolf gets before it lunges.
  lungeRange: 40,
};

// What each node gives, and how many axe swings it takes.
export const NODE = {
  tree: { hp: 3, yield: { wood: 3 } },
  rock: { hp: 3, yield: { stone: 2 } },
  bush: { hp: 1, yield: { berry: 2 }, regrow: 40 },
  mushroom: { hp: 1, yield: { mushroom: 1 } },
};

// Crafting and building. `nearFire` means the recipe only works close to a
// lit campfire. `place` recipes are aimed with the mouse and clicked to build.
export const RECIPES = [
  { key: '1', name: 'Campfire', cost: { wood: 5, stone: 3 }, place: 'campfire', blurb: 'Light that holds the night back' },
  { key: '2', name: 'Spike trap', cost: { wood: 3, stone: 1 }, place: 'spikes', blurb: 'Wolves that step on it bleed' },
  { key: '3', name: 'Wooden wall', cost: { wood: 4 }, place: 'wall', blurb: 'A wall between you and teeth' },
  { key: '4', name: 'Torch', cost: { wood: 2 }, craft: 'torch', blurb: 'Carry more light with you' },
  { key: '5', name: 'Cook meal', cost: { berry: 2 }, craft: 'meal', nearFire: true, blurb: 'Berries, roasted: +30 food' },
  { key: '6', name: 'Cook meat', cost: { meat: 1 }, craft: 'cookedMeat', nearFire: true, blurb: 'Wolf meat, roasted: +35 food' },
  { key: '7', name: 'Bandage', cost: { mushroom: 2 }, craft: 'bandage', blurb: 'Mushroom poultice: +25 health' },
];

export const FOOD = {
  berry: { hunger: 14, hp: 2 },
  meal: { hunger: 30, hp: 8 },
  cookedMeat: { hunger: 35, hp: 6 },
  bandage: { hunger: 0, hp: 25 },
};

export const BEST_KEY = 'emberfall-best-score';
