// STARFALL shots: staged, deterministic scenes for the entry screenshots.
// Each shot builds a real game state from a fixed seed and freezes it, so
// the screenshot is a render of the game's own code. One clear job:
// compose the four screenshot scenes.

function stageShot(game, name) {
  const rng = makeRng(1337);
  game.frozen = true;
  game.stars = makeStarfield(rng);
  game.enemies = [];
  game.bullets = [];
  game.enemyBullets = [];
  game.particles = [];
  game.powerups = [];
  game.shards = [];
  game.comboChain = 0;
  game.comboMult = 1;
  game.comboTimer = 0;
  game.shake = 0;
  game.player = createPlayer();
  game.player.x = GAME_WIDTH / 2;
  game.player.y = GAME_HEIGHT - 110;

  if (name === 'cover') {
    game.state = 'playing';
    game.wave = 7; game.waveName = 'METEOR SHOWER';
    game.score = 18450; game.kills = 96;
    game.comboChain = 21; game.comboMult = 5; game.comboTimer = 2.0;
    game.player.bombs = 2;
    stageEnemyField(game, rng, 14);
    stageBulletStorm(game, rng, 10);
    stageShardField(game, rng, 16);
    game.powerups.push({ kind: 'spread', x: 700, y: 300, vy: 0, t: 0, dead: false, radius: 13 });
    game.bannerText = 'WAVE 07 — METEOR SHOWER';
    game.bannerTimer = 1;
  } else if (name === 'boss') {
    game.state = 'playing';
    game.wave = 5; game.waveName = 'VOID MAW';
    game.score = 32100; game.kills = 141;
    game.comboChain = 8; game.comboMult = 2; game.comboTimer = 1.4;
    game.player.bombs = 1;
    const boss = spawnEnemy('boss', GAME_WIDTH / 2, 175, rng, 5);
    boss.t = 2.4;
    game.enemies.push(boss);
    stageEnemyField(game, rng, 4);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.4;
      game.enemyBullets.push(spawnBullet(boss.x + Math.cos(a) * 70, boss.y + Math.sin(a) * 70, a, 150, false));
    }
    stageBulletStorm(game, rng, 8);
    spawnExplosion(game.particles, 300, 220, '#4de3ff', false);
    spawnExplosion(game.particles, 660, 180, '#ffb347', false);
    game.bannerText = '';
    game.bannerTimer = 0;
  } else if (name === 'power') {
    game.state = 'playing';
    game.wave = 9; game.waveName = 'SWARM TIDE';
    game.score = 47820; game.kills = 233;
    game.comboChain = 41; game.comboMult = 8; game.comboTimer = 2.4;
    game.player.bombs = 3;
    game.player.shield = true;
    game.player.rapidTimer = 8; game.player.spreadTimer = 9; game.player.magnetTimer = 6;
    stageEnemyField(game, rng, 12);
    stageBulletStorm(game, rng, 22);
    stageShardField(game, rng, 22);
    game.powerups.push({ kind: 'rapid', x: 220, y: 260, vy: 0, t: 0, dead: false, radius: 13 });
    game.powerups.push({ kind: 'magnet', x: 760, y: 330, vy: 0, t: 0, dead: false, radius: 13 });
    spawnExplosion(game.particles, 480, 200, '#ff7ad9', true);
    game.bannerText = 'COMBO x8 — SWARM TIDE';
    game.bannerTimer = 1;
  } else { // 'over' — the game-over screen with a final score.
    game.state = 'gameover';
    game.wave = 11; game.waveName = 'STARFALL';
    game.score = 47250; game.kills = 268; game.bestCombo = 8;
    game.best = 47250;
    game.player.lives = 0;
    stageEnemyField(game, rng, 6);
    spawnExplosion(game.particles, GAME_WIDTH / 2, GAME_HEIGHT - 110, '#7dff6a', true);
  }
  game.time = 3.0;
}

function stageEnemyField(game, rng, count) {
  const types = ['drifter', 'weaver', 'splitter', 'hunter', 'spitter'];
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    const e = spawnEnemy(type, rng.range(60, GAME_WIDTH - 60), rng.range(90, 380), rng, game.wave);
    e.t = rng.range(0, 6);
    e.baseX = e.x;
    game.enemies.push(e);
  }
}

function stageBulletStorm(game, rng, count) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + rng.range(-0.5, 0.5);
    game.bullets.push(spawnBullet(game.player.x + rng.range(-30, 30), game.player.y - 20 - rng.range(0, 260), a, BULLET_SPEED, true));
  }
}

function stageShardField(game, rng, count) {
  for (let i = 0; i < count; i++) {
    game.shards.push({ x: rng.range(50, GAME_WIDTH - 50), y: rng.range(120, 520), vx: 0, vy: 0, radius: 5, value: 25, t: rng.range(0, 3), dead: false });
  }
}
