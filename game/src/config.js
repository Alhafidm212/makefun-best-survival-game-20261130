// Emberwood — survive three nights in the pine woods.
// Shared constants for the survival game (fresh code, written for this entry).
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FIELD_W = 2600;
export const FIELD_H = 1800;

// One full day lasts 150 seconds: 95 s of daylight, 55 s of night.
export const DAY_LENGTH = 150;
export const DAYLIGHT_END = 95; // seconds into the day when dusk starts
export const NIGHT_END = 140; // seconds into the day when dawn starts

export const PLAYER_SPEED = 210;
export const PLAYER_RADIUS = 16;
export const AXE_RANGE = 78;
export const AXE_ARC = 1.9; // radians, half-angle of the swing
export const AXE_COOLDOWN = 0.38;
export const GATHER_RANGE = 64;

export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const WOOD_PER_TREE = 2;
export const STONE_PER_ROCK = 2;
export const BERRIES_PER_BUSH = 2;
export const BUSH_REGROW = 25;

export const TORCH_WOOD = 3;
export const TORCH_STONE = 2;
export const TORCH_LIGHT = 200;
export const CAMPFIRE_LIGHT = 230;
export const WOLF_FEAR_RADIUS = 150; // wolves will not enter lit ground

export const HUNGER_DRAIN = 100 / 260; // full belly lasts ~260 s
export const STARVE_DPS = 2.5;
export const CAMPFIRE_HEAL = 3; // hp/s while near the fire and fed
export const WOLF_BITE = 9;
export const WOLF_BITE_COOLDOWN = 1.1;
export const WOLF_HITS = 2;
export const WOLF_SPEED = 165;

export const EAT_HUNGER = 28;
export const EAT_HEALTH = 6;

export const NIGHTS_TO_WIN = 3;
