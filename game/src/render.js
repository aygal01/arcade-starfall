// STARFALL render: everything drawn on the canvas — starfield, ships,
// enemies, bullets, particles, the HUD and the title / game-over screens.
// One clear job: turn game state into pixels.

function makeStarfield(rng) {
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rng.range(0, GAME_WIDTH), y: rng.range(0, GAME_HEIGHT), size: rng.range(0.6, 2.2), speed: rng.range(12, 60), tw: rng.range(0, Math.PI * 2) });
  }
  return stars;
}

function drawBackground(ctx, stars, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  grad.addColorStop(0, '#070a1e');
  grad.addColorStop(0.55, '#0a0d2a');
  grad.addColorStop(1, '#12082e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  // A soft nebula wash, drawn with radial gradients.
  const neb = ctx.createRadialGradient(720, 150, 10, 720, 150, 320);
  neb.addColorStop(0, 'rgba(90,40,160,0.20)');
  neb.addColorStop(1, 'rgba(90,40,160,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  const neb2 = ctx.createRadialGradient(180, 520, 10, 180, 520, 280);
  neb2.addColorStop(0, 'rgba(20,90,140,0.16)');
  neb2.addColorStop(1, 'rgba(20,90,140,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, color, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(scale || 1, scale || 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(11, 12); ctx.lineTo(4, 7); ctx.lineTo(0, 11); ctx.lineTo(-4, 7); ctx.lineTo(-11, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dff6ff';
  ctx.beginPath(); ctx.arc(0, -3, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  ctx.strokeStyle = flash ? '#ffffff' : e.color;
  ctx.lineWidth = 2;
  if (e.type === 'drifter') {
    ctx.rotate(e.t * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = e.radius * (i % 2 === 0 ? 1 : 0.72);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1030';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'weaver') {
    ctx.rotate(e.t * 1.2);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius * 0.8, 0); ctx.lineTo(0, e.radius); ctx.lineTo(-e.radius * 0.8, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#06222e';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'splitter' || e.type === 'mini') {
    ctx.rotate(e.t * 0.8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * e.radius * 0.5, Math.sin(a) * e.radius * 0.5, e.radius * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2b0a1e';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'hunter') {
    const p = window.__playerRef;
    const a = p ? Math.atan2(p.y - e.y, p.x - e.x) : Math.PI / 2;
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius * 0.85, e.radius * 0.7); ctx.lineTo(0, e.radius * 0.3); ctx.lineTo(-e.radius * 0.85, e.radius * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2e0505';
    ctx.beginPath(); ctx.arc(0, -2, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'spitter') {
    ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a2e0a';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d6ffd6';
    ctx.beginPath(); ctx.arc(Math.cos(e.t * 2) * 5, Math.sin(e.t * 2) * 5, 3, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'boss') {
    ctx.save();
    ctx.rotate(Math.sin(e.t * 0.5) * 0.15);
    ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e9c6ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.78, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#1c0530';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.5, 0, Math.PI * 2); ctx.fill();
    const pulse = 0.6 + 0.4 * Math.sin(e.t * 5);
    ctx.fillStyle = 'rgba(255,80,120,' + pulse.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.28, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + e.t * 0.6;
      ctx.fillStyle = '#c26bff';
      ctx.beginPath(); ctx.arc(Math.cos(a) * e.radius * 0.92, Math.sin(a) * e.radius * 0.92, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Boss health bar above the boss, drawn unrotated.
    const w = 150, frac = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-w / 2, -e.radius - 26, w, 10);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-w / 2, -e.radius - 26, w * frac, 10);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -e.radius - 26, w, 10);
  }
  ctx.restore();
}

function drawBullets(ctx, bullets) {
  for (const b of bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.friendly) {
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-b.vx * 0.018, -b.vy * 0.018); ctx.stroke();
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#ff5e8a';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd7e2';
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawPowerups(ctx, powerups, time) {
  for (const p of powerups) {
    const def = POWERUP_TYPES[p.kind];
    const bob = Math.sin(time * 4 + p.x) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(def.letter, 0, 1);
    ctx.restore();
  }
}

function drawShards(ctx, shards, time) {
  for (const s of shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(time * 3 + s.x);
    ctx.fillStyle = '#8ef6ff';
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(4, 0); ctx.lineTo(0, 6); ctx.lineTo(-4, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  // Top bar background.
  ctx.fillStyle = 'rgba(4,6,20,0.72)';
  ctx.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#2a2f5e';
  ctx.fillRect(0, HUD_HEIGHT, GAME_WIDTH, 2);

  // Left: wave number and name.
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('WAVE', 18, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText(String(game.wave).padStart(2, '0'), 18, 36);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText(game.waveName, 64, 36);

  // Centre: score.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('SCORE', GAME_WIDTH / 2, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Verdana, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), GAME_WIDTH / 2, 36);
  if (game.comboMult > 1) {
    ctx.fillStyle = '#ff9ad9';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText('COMBO x' + game.comboMult, GAME_WIDTH / 2, 52);
  }

  // Right: lives as ships, bombs, shield.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('LIVES', GAME_WIDTH - 18, 14);
  for (let i = 0; i < Math.max(0, game.player.lives); i++) {
    drawShip(ctx, GAME_WIDTH - 30 - i * 26, 36, -Math.PI / 2, '#7dff6a', 0.75);
  }
  ctx.fillStyle = '#8b93c9';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('BOMBS ' + game.player.bombs + (game.player.shield ? '   SHIELD' : ''), GAME_WIDTH - 18, 52);
  ctx.textAlign = 'left';
}

function drawWeaponBar(ctx, game) {
  const p = game.player;
  const parts = [];
  if (p.rapidTimer > 0) parts.push('RAPID ' + Math.ceil(p.rapidTimer) + 's');
  if (p.spreadTimer > 0) parts.push('SPREAD ' + Math.ceil(p.spreadTimer) + 's');
  if (p.magnetTimer > 0) parts.push('MAGNET ' + Math.ceil(p.magnetTimer) + 's');
  if (parts.length === 0) return;
  ctx.fillStyle = 'rgba(4,6,20,0.6)';
  const w = 260;
  ctx.fillRect(14, GAME_HEIGHT - 30, w, 20);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(parts.join('  ·  '), 22, GAME_HEIGHT - 20);
}

function drawBanner(ctx, game) {
  if (game.bannerTimer <= 0) return;
  const a = Math.min(1, game.bannerTimer);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 18;
  ctx.fillText(game.bannerText, GAME_WIDTH / 2, 150);
  ctx.restore();
}

function drawTitleScreen(ctx, game, time) {
  ctx.fillStyle = 'rgba(4,6,20,0.55)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const bob = Math.sin(time * 1.6) * 6;
  ctx.font = 'bold 74px Verdana, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.shadowColor = '#ff7ad9'; ctx.shadowBlur = 26;
  ctx.fillText('STARFALL', GAME_WIDTH / 2, 190 + bob);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillStyle = '#4de3ff';
  ctx.fillText('— SALVAGE RUN —', GAME_WIDTH / 2, 246 + bob);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Blast the wreck-field. Catch the shards. Survive the Void Maw.', GAME_WIDTH / 2, 310);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('WASD / Arrows to fly · Mouse to aim · Hold Click or Space to fire', GAME_WIDTH / 2, 350);
  ctx.fillText('B drops a bomb · Grab R S H M B power-ups · Chain kills for COMBO x8', GAME_WIDTH / 2, 378);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(game.blinkOn ? 'CLICK OR PRESS ENTER TO LAUNCH' : '', GAME_WIDTH / 2, 440);
  ctx.fillStyle = '#8b93c9';
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('12 authored waves + endless escalation · Boss every 5th wave · Best: ' + String(game.best).padStart(6, '0'), GAME_WIDTH / 2, 500);
  ctx.fillText('An original game — no borrowed ships, names or music.', GAME_WIDTH / 2, 528);
}

function drawGameOverScreen(ctx, game) {
  ctx.fillStyle = 'rgba(8,4,18,0.72)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.fillStyle = '#ff5e5e';
  ctx.shadowColor = '#ff5e5e'; ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', GAME_WIDTH / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', GAME_WIDTH / 2, 280);
  ctx.font = 'bold 52px Verdana, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText(String(game.score).padStart(6, '0'), GAME_WIDTH / 2, 336);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillText('Wave reached: ' + game.wave + '  ·  Kills: ' + game.kills + '  ·  Best combo: x' + game.bestCombo, GAME_WIDTH / 2, 396);
  ctx.fillText(game.score >= game.best ? 'NEW BEST SCORE!' : 'Best: ' + String(game.best).padStart(6, '0'), GAME_WIDTH / 2, 428);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(game.blinkOn ? 'PRESS R OR CLICK TO FLY AGAIN' : '', GAME_WIDTH / 2, 490);
}

function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(4,6,20,0.6)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', GAME_WIDTH / 2, GAME_HEIGHT / 2);
}
