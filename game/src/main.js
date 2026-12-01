// STARFALL main: the game loop, state machine, collisions, scoring and
// lives. One clear job: run the game.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'title', // 'title' | 'playing' | 'gameover'
  paused: false,
  frozen: false, // screenshot staging freezes the simulation
  time: 0,
  blinkTimer: 0,
  blinkOn: true,
  score: 0,
  best: 0,
  kills: 0,
  bestCombo: 0,
  comboChain: 0,
  comboMult: 1,
  comboTimer: 0,
  wave: 0,
  waveName: '',
  spawnQueue: [],
  spawnTimer: 0,
  waveActive: false,
  waveClearTimer: 0,
  bannerText: '',
  bannerTimer: 0,
  shake: 0,
  stars: makeStarfield(liveRng),
  player: createPlayer(),
  enemies: [],
  bullets: [],
  enemyBullets: [],
  powerups: [],
  shards: [],
  particles: [],
  floatingTexts: [],
};

window.__playerRef = game.player;
Input.init(canvas);

function startGame() {
  game.state = 'playing';
  game.score = 0; game.kills = 0; game.bestCombo = 0;
  game.comboChain = 0; game.comboMult = 1; game.comboTimer = 0;
  game.enemies = []; game.bullets = []; game.enemyBullets = [];
  game.powerups = []; game.shards = []; game.particles = []; game.floatingTexts = [];
  game.player = createPlayer();
  window.__playerRef = game.player;
  game.shake = 0;
  startWave(game, 1);
  AudioEngine.resume();
  AudioEngine.startMusic();
}

function gameOver() {
  game.state = 'gameover';
  if (game.score > game.best) game.best = game.score;
  AudioEngine.sfxGameOver();
}

function firePlayerBullets() {
  const p = game.player;
  const base = p.aimAngle;
  const spread = p.spreadTimer > 0 ? [-0.22, 0, 0.22] : [0];
  for (const off of spread) {
    game.bullets.push(spawnBullet(p.x + Math.cos(base) * 18, p.y + Math.sin(base) * 18, base + off, BULLET_SPEED, true));
  }
  AudioEngine.sfxLaser();
}

function dropBomb() {
  const p = game.player;
  if (p.bombs <= 0 || game.state !== 'playing') return;
  p.bombs -= 1;
  AudioEngine.sfxBomb();
  game.shake = 16;
  for (const e of game.enemies) {
    if (e.type !== 'boss') killEnemy(game, e);
    else { e.hp -= 25; e.flash = 0.2; }
  }
  game.enemyBullets = [];
  spawnExplosion(game.particles, p.x, p.y, '#ffd75e', true);
}

function hurtPlayer() {
  const p = game.player;
  if (p.invulnerable > 0 || !p.alive) return;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = 1.2;
    AudioEngine.sfxPlayerHit();
    spawnExplosion(game.particles, p.x, p.y, '#7dff6a', false);
    game.floatingTexts.push({ x: p.x, y: p.y - 30, text: 'SHIELD DOWN', color: '#7dff6a', life: 1.2, maxLife: 1.2 });
    return;
  }
  p.lives -= 1;
  p.alive = false;
  p.respawnTimer = 1.4;
  game.comboChain = 0; game.comboMult = 1; game.comboTimer = 0;
  spawnExplosion(game.particles, p.x, p.y, '#7dff6a', true);
  AudioEngine.sfxPlayerHit();
  game.shake = 14;
  if (p.lives <= 0) {
    gameOver();
  }
}

function applyPowerup(kind) {
  const p = game.player;
  const def = POWERUP_TYPES[kind];
  AudioEngine.sfxPowerup();
  game.floatingTexts.push({ x: p.x, y: p.y - 34, text: def.label, color: def.color, life: 1.4, maxLife: 1.4 });
  if (kind === 'rapid') p.rapidTimer = def.duration;
  else if (kind === 'spread') p.spreadTimer = def.duration;
  else if (kind === 'shield') p.shield = true;
  else if (kind === 'magnet') p.magnetTimer = def.duration;
  else if (kind === 'bomb') p.bombs = Math.min(5, p.bombs + 1);
  else if (kind === 'life') p.lives = Math.min(5, p.lives + 1);
}

function updatePlaying(dt) {
  const p = game.player;

  // Timers.
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.rapidTimer > 0) p.rapidTimer -= dt;
  if (p.spreadTimer > 0) p.spreadTimer -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) { game.comboChain = 0; game.comboMult = 1; }
  }
  if (game.bannerTimer > 0) game.bannerTimer -= dt;
  game.bestCombo = Math.max(game.bestCombo, game.comboMult);

  // Wave flow.
  updateWaveDirector(game, dt);
  if (!game.waveActive && game.waveClearTimer > 0) {
    game.waveClearTimer -= dt;
    if (game.waveClearTimer <= 0) startWave(game, game.wave + 1);
  }

  // Player movement and aim.
  if (p.alive) {
    const ax = Input.axis();
    p.x = Math.max(20, Math.min(GAME_WIDTH - 20, p.x + ax.x * PLAYER_SPEED * dt));
    p.y = Math.max(HUD_HEIGHT + 24, Math.min(GAME_HEIGHT - 20, p.y + ax.y * PLAYER_SPEED * dt));
    p.aimAngle = Math.atan2(Input.mouseY - p.y, Input.mouseX - p.x);
    p.thrust = (ax.x !== 0 || ax.y !== 0) ? 1 : 0;
    if (Math.random() < p.thrust * dt * 30) {
      game.particles.push({ x: p.x, y: p.y + 14, vx: liveRng.range(-12, 12), vy: liveRng.range(60, 120), color: '#ffb347', life: 0.3, maxLife: 0.3, size: 2.5, dead: false });
    }
    p.fireTimer -= dt;
    if (Input.firing() && p.fireTimer <= 0) {
      p.fireTimer = p.rapidTimer > 0 ? PLAYER_FIRE_COOLDOWN * 0.5 : PLAYER_FIRE_COOLDOWN;
      firePlayerBullets();
    }
  } else {
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0 && p.lives > 0) {
      p.alive = true;
      p.x = GAME_WIDTH / 2; p.y = GAME_HEIGHT - 90;
      p.invulnerable = 2.0;
      p.rapidTimer = 0; p.spreadTimer = 0; p.magnetTimer = 0;
    }
  }

  // Enemies.
  for (const e of game.enemies) updateEnemy(game, e, dt);

  // Bullets, power-ups, shards, particles, floating texts.
  game.bullets = updateBullets(game.bullets, dt);
  game.enemyBullets = updateBullets(game.enemyBullets, dt);
  game.powerups = updatePowerups(game.powerups, dt);
  game.shards = updateShards(game.shards, dt, p, p.magnetTimer > 0);
  game.particles = updateParticles(game.particles, dt);
  for (const t of game.floatingTexts) { t.y -= 34 * dt; t.life -= dt; }
  game.floatingTexts = game.floatingTexts.filter((t) => t.life > 0);

  // Player bullets vs enemies.
  for (const b of game.bullets) {
    if (b.dead) continue;
    for (const e of game.enemies) {
      if (e.dead || !circleHit(b, e)) continue;
      b.dead = true;
      e.hp -= 1;
      e.flash = 0.08;
      spawnParticle(game.particles, b.x, b.y, '#ffe27a', 3, 120, 0.25, 2);
      if (e.hp <= 0) killEnemy(game, e);
      else AudioEngine.sfxEnemyHit();
      break;
    }
  }
  game.enemies = game.enemies.filter((e) => !e.dead);
  game.bullets = game.bullets.filter((b) => !b.dead);

  // Enemy bullets and enemies vs the player.
  if (p.alive && p.invulnerable <= 0) {
    for (const b of game.enemyBullets) {
      if (!b.dead && circleHit(b, p)) { b.dead = true; hurtPlayer(); break; }
    }
    if (p.alive) {
      for (const e of game.enemies) {
        if (!e.dead && circleHit(e, p)) {
          if (e.type !== 'boss') killEnemy(game, e);
          hurtPlayer();
          break;
        }
      }
    }
  }
  game.enemyBullets = game.enemyBullets.filter((b) => !b.dead);

  // Pickups.
  if (p.alive) {
    for (const u of game.powerups) {
      if (!u.dead && circleHit(u, p)) { u.dead = true; applyPowerup(u.kind); }
    }
    for (const s of game.shards) {
      if (!s.dead && circleHit(s, p)) {
        s.dead = true;
        game.score += s.value * game.comboMult;
        spawnParticle(game.particles, s.x, s.y, '#8ef6ff', 4, 100, 0.3, 2);
      }
    }
  }
  game.powerups = game.powerups.filter((u) => !u.dead);
  game.shards = game.shards.filter((s) => !s.dead);

  if (game.shake > 0) game.shake = Math.max(0, game.shake - 40 * dt);
}

function renderGame() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate(liveRng.range(-game.shake, game.shake) * 0.5, liveRng.range(-game.shake, game.shake) * 0.5);
  }
  for (const s of game.stars) {
    s.y += s.speed * 0.016;
    if (s.y > GAME_HEIGHT) { s.y = -2; s.x = liveRng.range(0, GAME_WIDTH); }
  }
  drawBackground(ctx, game.stars, game.time);
  drawShards(ctx, game.shards, game.time);
  drawPowerups(ctx, game.powerups, game.time);
  for (const e of game.enemies) drawEnemy(ctx, e);
  if (game.player.alive && game.state !== 'title') {
    const p = game.player;
    if (p.invulnerable <= 0 || Math.floor(game.time * 12) % 2 === 0) {
      drawShip(ctx, p.x, p.y, p.aimAngle, '#7dff6a', 1);
      if (p.shield) {
        ctx.strokeStyle = 'rgba(125,255,106,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  drawBullets(ctx, game.bullets.concat(game.enemyBullets));
  drawParticles(ctx, game.particles);
  ctx.restore();

  // Floating pickup texts.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of game.floatingTexts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  if (game.state === 'playing' || game.state === 'gameover') drawHud(ctx, game);
  if (game.state === 'playing') {
    drawWeaponBar(ctx, game);
    drawBanner(ctx, game);
  }
  if (game.state === 'title') drawTitleScreen(ctx, game, game.time);
  if (game.state === 'gameover') drawGameOverScreen(ctx, game);
  if (game.paused && game.state === 'playing') drawPausedScreen(ctx);
}

function update(dt) {
  game.time += dt;
  game.blinkTimer += dt;
  if (game.blinkTimer > 0.55) { game.blinkTimer = 0; game.blinkOn = !game.blinkOn; }

  if (Input.consumePressed('m') || Input.consumePressed('M')) AudioEngine.toggleMute();

  if (game.state === 'title') {
    if (Input.consumePressed('Enter') || Input.consumeClick()) {
      AudioEngine.resume();
      startGame();
    }
    return;
  }
  if (game.state === 'gameover') {
    if (Input.consumePressed('r') || Input.consumePressed('R') || Input.consumePressed('Enter') || Input.consumeClick()) {
      startGame();
    }
    return;
  }
  // Playing.
  if (Input.consumePressed('p') || Input.consumePressed('P')) game.paused = !game.paused;
  if (game.paused) return;
  if (Input.consumePressed('b') || Input.consumePressed('B')) dropBomb();
  updatePlaying(dt);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!game.frozen) update(dt);
  renderGame();
  requestAnimationFrame(frame);
}

// Staged screenshot mode: ?shot=cover|boss|power|over
const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  stageShot(game, shotParam);
  renderGame();
  document.title = 'STARFALL — shot ' + shotParam;
} else {
  requestAnimationFrame(frame);
}

// Signal for automated play-tests that the game has booted.
window.__starfallReady = true;
