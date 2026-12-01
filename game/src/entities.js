// STARFALL entities: the player ship, enemies, bullets, power-ups,
// shards and particles. One clear job: create and update game objects.

function createPlayer() {
  return {
    x: GAME_WIDTH / 2, y: GAME_HEIGHT - 90,
    vx: 0, vy: 0, radius: PLAYER_RADIUS,
    lives: PLAYER_START_LIVES,
    fireTimer: 0, invulnerable: 0, shield: false,
    rapidTimer: 0, spreadTimer: 0, magnetTimer: 0,
    bombs: BOMB_START_COUNT, alive: true, respawnTimer: 0,
    aimAngle: -Math.PI / 2, thrust: 0,
  };
}

function spawnEnemy(type, x, y, rng, wave) {
  const t = ENEMY_TYPES[type];
  const hpBonus = type === 'boss' ? (wave - 5) * 12 : 0;
  return {
    type, x, y, hp: t.hp + hpBonus, maxHp: t.hp + hpBonus,
    radius: t.radius, speed: t.speed * (1 + Math.min(0.6, (wave - 1) * 0.04)),
    points: t.points, color: t.color, behaviour: t.behaviour,
    t: rng.range(0, Math.PI * 2), shootTimer: rng.range(1.2, 2.4),
    baseX: x, flash: 0, dead: false, entered: false,
  };
}

function spawnBullet(x, y, angle, speed, friendly) {
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: BULLET_RADIUS, friendly, dead: false, life: 1.6 };
}

function spawnPowerup(x, y, rng) {
  const roll = rng.next();
  let kind = 'rapid';
  if (roll < 0.22) kind = 'rapid';
  else if (roll < 0.44) kind = 'spread';
  else if (roll < 0.62) kind = 'shield';
  else if (roll < 0.80) kind = 'magnet';
  else if (roll < 0.95) kind = 'bomb';
  else kind = 'life';
  return { kind, x, y, vy: 55, t: 0, dead: false, radius: 13 };
}

function spawnShard(x, y, rng) {
  return { x: x + rng.range(-8, 8), y: y + rng.range(-8, 8), vx: rng.range(-30, 30), vy: rng.range(20, 70), radius: 5, value: 25, t: 0, dead: false };
}

function spawnParticle(list, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    const a = liveRng.range(0, Math.PI * 2);
    const s = liveRng.range(speed * 0.3, speed);
    list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: liveRng.range(life * 0.5, life), maxLife: life, size: liveRng.range(size * 0.5, size * 1.4), dead: false });
  }
}

function spawnExplosion(list, x, y, color, big) {
  spawnParticle(list, x, y, color, big ? 42 : 18, big ? 320 : 220, big ? 0.9 : 0.55, big ? 5 : 3.5);
  spawnParticle(list, x, y, '#ffffff', big ? 10 : 5, 140, 0.35, 2.5);
}

function updateParticles(list, dt) {
  for (const p of list) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= (1 - 2.2 * dt); p.vy *= (1 - 2.2 * dt);
    p.life -= dt;
    if (p.life <= 0) p.dead = true;
  }
  return list.filter((p) => !p.dead);
}

function updateBullets(list, dt) {
  for (const b of list) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > GAME_WIDTH + 20 || b.y < -20 || b.y > GAME_HEIGHT + 20) b.dead = true;
  }
  return list.filter((b) => !b.dead);
}

function updatePowerups(list, dt) {
  for (const p of list) {
    p.t += dt; p.y += p.vy * dt;
    p.x += Math.sin(p.t * 3) * 18 * dt;
    if (p.y > GAME_HEIGHT + 20) p.dead = true;
  }
  return list.filter((p) => !p.dead);
}

function updateShards(list, dt, player, magnetOn) {
  for (const s of list) {
    s.t += dt;
    if (magnetOn && player.alive) {
      const dx = player.x - s.x, dy = player.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = 520 * dt;
      s.vx += (dx / d) * pull; s.vy += (dy / d) * pull;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.vx *= (1 - 1.5 * dt); s.vy *= (1 - 1.5 * dt);
    if (s.y > GAME_HEIGHT + 20) s.dead = true;
  }
  return list.filter((s) => !s.dead);
}

function circleHit(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}
