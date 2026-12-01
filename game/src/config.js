// STARFALL config: every number that tunes the game lives here.
// One clear job: constants, enemy types, power-ups and the wave table.

const GAME_WIDTH = 960;
const GAME_HEIGHT = 640;
const HUD_HEIGHT = 56;

const PLAYER_SPEED = 340;
const PLAYER_RADIUS = 14;
const PLAYER_START_LIVES = 3;
const PLAYER_FIRE_COOLDOWN = 0.16;
const BULLET_SPEED = 720;
const BULLET_RADIUS = 4;
const COMBO_WINDOW = 2.5;
const MAX_COMBO_MULT = 8;
const WAVE_CLEAR_BONUS = 500;
const BOMB_START_COUNT = 1;
const POWERUP_DROP_CHANCE = 0.12;

// Enemy type table: hp, speed, points, color, size, behaviour tag.
const ENEMY_TYPES = {
  drifter:  { hp: 1, speed: 80,  points: 50,  color: '#ffb347', radius: 16, behaviour: 'drift' },
  weaver:   { hp: 2, speed: 120, points: 100, color: '#4de3ff', radius: 15, behaviour: 'weave' },
  splitter: { hp: 3, speed: 70,  points: 150, color: '#ff7ad9', radius: 20, behaviour: 'drift' },
  mini:     { hp: 1, speed: 190, points: 40,  color: '#ff9ad9', radius: 9,  behaviour: 'chase' },
  hunter:   { hp: 2, speed: 135, points: 200, color: '#ff5e5e', radius: 15, behaviour: 'chase' },
  spitter:  { hp: 3, speed: 65,  points: 250, color: '#7dff6a', radius: 18, behaviour: 'shoot' },
  boss:     { hp: 90, speed: 45, points: 5000, color: '#c26bff', radius: 58, behaviour: 'boss' },
};

// Power-up table: letter shown on the pickup, colour, duration in seconds (0 = instant).
const POWERUP_TYPES = {
  rapid:  { letter: 'R', color: '#ffd75e', duration: 10, label: 'RAPID FIRE' },
  spread: { letter: 'S', color: '#4de3ff', duration: 12, label: 'SPREAD SHOT' },
  shield: { letter: 'H', color: '#7dff6a', duration: 0,  label: 'SHIELD UP' },
  magnet: { letter: 'M', color: '#ff7ad9', duration: 10, label: 'SHARD MAGNET' },
  bomb:   { letter: 'B', color: '#ff5e5e', duration: 0,  label: '+1 BOMB' },
  life:   { letter: '1', color: '#ffffff', duration: 0,  label: 'EXTRA LIFE' },
};

// Twelve authored waves. After wave 12 the director generates endless
// escalation waves from the same patterns with rising counts and speed.
const WAVES = [
  { name: 'FIRST LIGHT',   spawns: ['drifter', 'drifter', 'drifter', 'drifter', 'drifter', 'drifter'] },
  { name: 'DRIFT FIELD',   spawns: ['drifter', 'weaver', 'drifter', 'weaver', 'drifter', 'drifter', 'weaver'] },
  { name: 'SPLIT DECISION', spawns: ['splitter', 'drifter', 'drifter', 'splitter', 'weaver', 'drifter'] },
  { name: 'HUNTERS MOON',  spawns: ['hunter', 'drifter', 'weaver', 'hunter', 'drifter', 'weaver', 'hunter'] },
  { name: 'VOID MAW',      spawns: ['boss'], boss: true },
  { name: 'SPORE RAIN',    spawns: ['spitter', 'drifter', 'spitter', 'weaver', 'drifter', 'spitter', 'hunter'] },
  { name: 'METEOR SHOWER', spawns: ['drifter', 'drifter', 'weaver', 'splitter', 'hunter', 'drifter', 'weaver', 'splitter', 'hunter', 'drifter'] },
  { name: 'CROSSFIRE',     spawns: ['spitter', 'hunter', 'weaver', 'spitter', 'hunter', 'weaver', 'spitter', 'hunter'] },
  { name: 'SWARM TIDE',    spawns: ['drifter', 'drifter', 'drifter', 'weaver', 'weaver', 'splitter', 'splitter', 'hunter', 'hunter', 'spitter', 'drifter', 'weaver'] },
  { name: 'VOID MAW II',   spawns: ['boss', 'weaver', 'weaver'], boss: true },
  { name: 'STARFALL',      spawns: ['hunter', 'spitter', 'splitter', 'weaver', 'hunter', 'spitter', 'splitter', 'weaver', 'hunter', 'spitter', 'drifter', 'drifter'] },
  { name: 'THE LONG NIGHT', spawns: ['spitter', 'spitter', 'hunter', 'hunter', 'weaver', 'weaver', 'splitter', 'splitter', 'drifter', 'drifter', 'drifter', 'drifter'] },
];

const BOSS_NAMES = ['VOID MAW', 'VOID MAW II', 'THE HOLLOW STAR', 'EVENT HORIZON'];
