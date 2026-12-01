// STARFALL waves: the wave director — spawning, boss fights and the
// endless escalation after the twelve authored waves. One clear job:
// decide what comes at the player, and when.

function waveDefinition(waveNumber) {
  if (waveNumber <= WAVES.length) return WAVES[waveNumber - 1];
  const n = waveNumber - WAVES.length;
  const pool = ['drifter', 'weaver', 'splitter', 'hunter', 'spitter'];
  const count = 8 + n * 2;
  const spawns = [];
  for (let i = 0; i < count; i++) spawns.push(liveRng.pick(pool));
  if (n % 3 === 0) spawns.unshift('boss');
  return { name: n % 3 === 0 ? BOSS_NAMES[Math.min(3, Math.floor(n / 3))] : 'ENDLESS ' + waveNumber, spawns, boss: n % 3 === 0 };
}

function startWave(game, waveNumber) {
  const def = waveDefinition(waveNumber);
  game.wave = waveNumber;
  game.waveName = def.name;
  game.spawnQueue = def.spawns.slice();
  game.spawnTimer = 0.6;
  game.waveActive = true;
  game.bannerText = 'WAVE ' + waveNumber + ' — ' + def.name;
  game.bannerTimer = 2.2;
  if (def.boss) AudioEngine.sfxBossAlarm();
}

function updateWaveDirector(game, dt) {
  if (!game.waveActive) return;
  if (game.spawnQueue.length > 0) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      const type = game.spawnQueue.shift();
      const def = waveDefinition(game.wave);
      const x = type === 'boss' ? GAME_WIDTH / 2 : liveRng.range(40, GAME_WIDTH - 40);
      const y = type === 'boss' ? -80 : liveRng.range(-60, -20);
      game.enemies.push(spawnEnemy(type, x, y, liveRng, game.wave));
      game.spawnTimer = def.boss && type === 'boss' ? 2.5 : liveRng.range(0.35, 0.9);
    }
  } else if (game.enemies.length === 0) {
    game.waveActive = false;
    game.waveClearTimer = 2.0;
    game.score += WAVE_CLEAR_BONUS * game.wave;
    AudioEngine.sfxWaveClear();
    game.bannerText = 'WAVE CLEAR  +' + (WAVE_CLEAR_BONUS * game.wave);
    game.bannerTimer = 2.0;
  }
}

function updateEnemy(game, e, dt) {
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  const p = game.player;
  if (e.behaviour === 'drift') {
    e.y += e.speed * dt;
    e.x += Math.sin(e.t * 1.5) * 22 * dt;
  } else if (e.behaviour === 'weave') {
    e.y += e.speed * dt;
    e.x = e.baseX + Math.sin(e.t * 3.2) * 110;
  } else if (e.behaviour === 'chase') {
    if (p.alive) {
      const dx = p.x - e.x, dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * e.speed * dt;
      e.y += (dy / d) * e.speed * dt;
    } else {
      e.y += e.speed * 0.5 * dt;
    }
  } else if (e.behaviour === 'shoot') {
    e.y += e.speed * dt;
    if (e.y > 90 && e.y < GAME_HEIGHT - 160) {
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && p.alive) {
        e.shootTimer = 2.2;
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        game.enemyBullets.push(spawnBullet(e.x, e.y + e.radius, a, 190, false));
        AudioEngine.tone(160, 0.12, 'sawtooth', 0.08, 90);
      }
    }
  } else if (e.behaviour === 'boss') {
    const targetY = 120;
    if (e.y < targetY) { e.y += 60 * dt; }
    else {
      e.x = GAME_WIDTH / 2 + Math.sin(e.t * 0.7) * 260;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        e.shootTimer = e.hp < e.maxHp * 0.5 ? 1.1 : 1.7;
        const burst = e.hp < e.maxHp * 0.5 ? 12 : 8;
        for (let i = 0; i < burst; i++) {
          const a = (i / burst) * Math.PI * 2 + e.t;
          game.enemyBullets.push(spawnBullet(e.x, e.y + 30, a, 150, false));
        }
        AudioEngine.tone(90, 0.25, 'sawtooth', 0.16, 50);
      }
    }
  }
  if (e.y > GAME_HEIGHT + 80 && e.behaviour !== 'boss') {
    e.dead = true; // slipped past: no points, no penalty, the wave moves on
  }
}

function killEnemy(game, e) {
  e.dead = true;
  game.comboChain += 1;
  game.comboTimer = COMBO_WINDOW;
  const mult = Math.min(MAX_COMBO_MULT, 1 + Math.floor(game.comboChain / 5));
  game.comboMult = mult;
  game.score += e.points * mult;
  game.kills += 1;
  spawnExplosion(game.particles, e.x, e.y, e.color, e.type === 'boss');
  AudioEngine.sfxExplosion(e.type === 'boss' || e.type === 'splitter');
  game.shake = Math.min(14, game.shake + (e.type === 'boss' ? 14 : 4));
  if (e.type === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const m = spawnEnemy('mini', e.x + (i === 0 ? -24 : 24), e.y, liveRng, game.wave);
      m.t = liveRng.range(0, 6);
      game.enemies.push(m);
    }
  }
  if (e.type === 'boss') {
    game.score += 1000 * mult;
    for (let i = 0; i < 6; i++) game.shards.push(spawnShard(e.x, e.y, liveRng));
    game.bannerText = 'BOSS DOWN  +5000';
    game.bannerTimer = 2.0;
  }
  for (let i = 0; i < 3; i++) game.shards.push(spawnShard(e.x, e.y, liveRng));
  if (liveRng.chance(POWERUP_DROP_CHANCE)) {
    game.powerups.push(spawnPowerup(e.x, e.y, liveRng));
  }
}
