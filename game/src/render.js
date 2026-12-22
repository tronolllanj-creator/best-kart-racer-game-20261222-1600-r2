import { CONFIG, PALETTE, ITEMS } from './config.js';
import { SAMPLES, LAP_LEN, pointAt, DECOR } from './track.js'; // circuit geometry for the renderer

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FINISHED = 'finished';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const scale = Math.min(w / CONFIG.width, h / CONFIG.height);
    canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
    canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
  }

  window.addEventListener('resize', resize);
  resize();

  function draw(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

    const player = state.racers.find(r => r.isPlayer) || state.racers[0];
    const targetCamX = player ? player.x + Math.cos(player.angle) * 120 : 0;
    const targetCamY = player ? player.y + Math.sin(player.angle) * 120 : 0;

    const camX = targetCamX;
    const camY = targetCamY;

    ctx.save();
    ctx.translate(CONFIG.width / 2, CONFIG.height / 2);
    ctx.scale(CONFIG.scale, CONFIG.scale);
    ctx.translate(-camX, -camY);

    drawGrassAndStripes(ctx);
    drawDecor(ctx, camX, camY);
    drawTrack(ctx);
    drawCheckeredStart(ctx);
    drawSkidsAndSlicks(ctx, state);
    drawPetals(ctx, state.petalsList);
    drawItems(ctx, state.boxes);
    drawParticles(ctx, state.particles);
    drawKarts(ctx, state.racers);

    ctx.restore();

    drawHUD(ctx, state);

    if (state.messageTime > 0 && state.message) {
      drawMessage(ctx, state.message);
    }

    if (state.phase === SCREEN_TITLE) {
      drawTitleOverlay(ctx, state);
    } else if (state.phase === SCREEN_COUNTDOWN) {
      drawCountdownOverlay(ctx, state);
    } else if (state.phase === SCREEN_PAUSED) {
      drawPausedOverlay(ctx);
    } else if (state.phase === SCREEN_FINISHED) {
      drawFinishedOverlay(ctx, state);
    }

    ctx.restore();
  }

  return { draw };
}

function drawGrassAndStripes(ctx) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(-3000, -3000, 6000, 6000);

  ctx.fillStyle = PALETTE.grassStripe;
  const stripeSize = 180;
  const startX = -3000;
  const endX = 3000;
  const startY = -3000;
  const endY = 3000;

  for (let x = startX; x < endX; x += stripeSize * 2) {
    ctx.fillRect(x, startY, stripeSize, endY - startY);
  }

  ctx.fillStyle = PALETTE.flowerPink;
  for (let i = -2000; i < 2000; i += 340) {
    const fx = Math.sin(i * 12.9898) * 1800;
    const fy = Math.cos(i * 78.233) * 1800;
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.flowerYellow;
    ctx.beginPath();
    ctx.arc(fx + 6, fy + 6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.flowerPink;
  }
}

function drawDecor(ctx, camX, camY) {
  const viewDist = 1200;
  for (const d of DECOR) {
    const dx = d.x - camX;
    const dy = d.y - camY;
    if (dx * dx + dy * dy > viewDist * viewDist) continue;

    if (d.type === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 12, d.r * 0.9, d.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(d.x - 6, d.y - 10, 12, 20);

      ctx.fillStyle = PALETTE.treeCanopy;
      ctx.beginPath();
      ctx.arc(d.x, d.y - 15, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.treeCanopyLight;
      ctx.beginPath();
      ctx.arc(d.x - 6, d.y - 20, d.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === 'sunflower') {
      ctx.fillStyle = PALETTE.stem;
      ctx.fillRect(d.x - 2, d.y - 15, 4, 25);
      ctx.fillStyle = PALETTE.petalGold;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        ctx.beginPath();
        ctx.ellipse(d.x + Math.cos(a) * 8, d.y - 18 + Math.sin(a) * 8, 6, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.centerBrown;
      ctx.beginPath();
      ctx.arc(d.x, d.y - 18, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === 'flowerbed') {
      ctx.fillStyle = PALETTE.flowerBed;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.w, d.h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.flowerPink;
      for (let i = 0; i < 5; i++) {
        const bx = d.x + Math.sin(i * 4) * (d.w * 0.5);
        const by = d.y + Math.cos(i * 3) * (d.h * 0.5);
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.type === 'tent') {
      ctx.fillStyle = PALETTE.tentRoof;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - 30);
      ctx.lineTo(d.x - 25, d.y + 15);
      ctx.lineTo(d.x + 25, d.y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.tentWall;
      ctx.fillRect(d.x - 25, d.y + 15, 50, 20);
    } else if (d.type === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ctx.fillRect(d.x - 16, d.y - 10, 32, 20);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(d.x - 16, d.y - 10, 32, 20);
    } else if (d.type === 'flag') {
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(d.x - 2, d.y - 30, 4, 40);
      ctx.fillStyle = PALETTE.petalGold;
      ctx.beginPath();
      ctx.moveTo(d.x + 2, d.y - 30);
      ctx.lineTo(d.x + 25, d.y - 20);
      ctx.lineTo(d.x + 2, d.y - 10);
      ctx.closePath();
      ctx.fill();
    } else if (d.type === 'grandstand') {
      ctx.fillStyle = PALETTE.grandstand;
      ctx.fillRect(d.x - 60, d.y - 20, 120, 40);
      ctx.fillStyle = PALETTE.grandstandRoof;
      ctx.fillRect(d.x - 65, d.y - 30, 130, 10);
      ctx.fillStyle = PALETTE.petalGold;
      ctx.fillRect(d.x - 50, d.y - 10, 8, 8);
      ctx.fillRect(d.x - 30, d.y - 5, 8, 8);
      ctx.fillRect(d.x - 10, d.y - 10, 8, 8);
      ctx.fillRect(d.x + 10, d.y - 5, 8, 8);
      ctx.fillRect(d.x + 30, d.y - 10, 8, 8);
    }
  }
}

function drawTrack(ctx) {
  const trackWidth = CONFIG.trackWidth;

  ctx.lineWidth = trackWidth + 38;
  ctx.strokeStyle = PALETTE.kerbRed;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();

  ctx.strokeStyle = PALETTE.kerbWhite;
  ctx.setLineDash([52, 52]);
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = trackWidth;
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();

  ctx.lineWidth = trackWidth * 0.55;
  ctx.strokeStyle = PALETTE.asphaltLight;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1.0;

  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.lineYellow;
  ctx.setLineDash([20, 20]);
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.lineWhite;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const p = pointAt(i * (LAP_LEN / SAMPLES.length), trackWidth / 2 - 6);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const p = pointAt(i * (LAP_LEN / SAMPLES.length), -trackWidth / 2 + 6);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawCheckeredStart(ctx) {
  const p0 = pointAt(0, 0);
  const angle = SAMPLES[0].angle;
  const perp = angle + Math.PI / 2;
  const tw = CONFIG.trackWidth;

  ctx.save();
  ctx.translate(p0.x, p0.y);
  ctx.rotate(angle);

  const rows = 3;
  const cols = 8;
  const w = tw;
  const h = 24;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(-w / 2 + c * cw, -h / 2 + r * ch, cw, ch);
    }
  }
  ctx.restore();

  const pLeft = pointAt(0, -tw / 2 - 10);
  const pRight = pointAt(0, tw / 2 + 10);
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(pLeft.x - 6, pLeft.y - 6, 12, 12);
  ctx.fillRect(pRight.x - 6, pRight.y - 6, 12, 12);

  ctx.fillStyle = PALETTE.grandstandRoof;
  ctx.fillRect(pLeft.x - 30, pLeft.y - 25, pRight.x - pLeft.x + 60, 16);
  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNPETAL GP', (pLeft.x + pRight.x) / 2, pLeft.y - 13);
}

function drawSkidsAndSlicks(ctx, state) {
  for (const s of state.skid) {
    ctx.fillStyle = `rgba(30, 30, 30, ${Math.min(1, s.life)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const slick of state.slicks) {
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.ellipse(slick.x, slick.y, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#444444';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawPetals(ctx, petalsList) {
  for (const p of petalsList) {
    if (!p.active) continue;
    const bob = Math.sin(Date.now() * 0.008 + p.x) * 4;
    ctx.fillStyle = PALETTE.petalGold;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 2.5) {
      ctx.beginPath();
      ctx.ellipse(p.x + Math.cos(a) * 6, p.y + bob + Math.sin(a) * 6, 5, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.centerBrown;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItems(ctx, boxes) {
  for (const b of boxes) {
    if (!b.active) continue;
    const glow = Math.sin(Date.now() * 0.01) * 4 + 10;
    ctx.fillStyle = 'rgba(255, 220, 50, 0.4)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, glow + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.itemBox;
    ctx.fillRect(b.x - 14, b.y - 14, 28, 28);
    ctx.strokeStyle = PALETTE.itemBoxBorder;
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x - 14, b.y - 14, 28, 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', b.x, b.y + 1);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

function drawKarts(ctx, racers) {
  const sorted = [...racers].sort((a, b) => a.y - b.y);

  for (const r of sorted) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.fillRect(-12, -14, 6, 8);
    ctx.fillRect(8, -14, 6, 8);
    ctx.fillRect(-12, 6, 6, 8);
    ctx.fillRect(8, 6, 6, 8);

    if (r.spinTimer > 0) {
      ctx.rotate(Date.now() * 0.05);
    }

    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.roundRect(-16, -10, 32, 20, 8);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = r.color2;
    ctx.fillRect(-6, -6, 12, 12);

    ctx.fillStyle = '#444';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#88ccff';
    ctx.beginPath();
    ctx.arc(2, -2, 4, -Math.PI / 2, Math.PI / 2);
    ctx.fill();

    ctx.fillStyle = r.color2;
    ctx.fillRect(-16, -12, 6, 4);
    ctx.fillRect(-16, 8, 6, 4);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.id + 1, 0, 2);

    if (r.boostTimer > 0) {
      ctx.fillStyle = '#ff4400';
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-28 + Math.random() * 6, 0);
      ctx.lineTo(-16, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffaa00';
      ctx.beginPath();
      ctx.moveTo(-16, -3);
      ctx.lineTo(-22 + Math.random() * 4, 0);
      ctx.lineTo(-16, 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();

    if (r.shieldTimer > 0) {
      ctx.strokeStyle = 'rgba(100, 220, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(100, 220, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (r.isPlayer) {
      ctx.fillStyle = PALETTE.petalGold;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y - 38);
      ctx.lineTo(r.x - 6, r.y - 50);
      ctx.lineTo(r.x + 6, r.y - 50);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#111';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', r.x, r.y - 58);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(r.x - 24, r.y - 44, 48, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.name, r.x, r.y - 36);
    }
  }
}

function drawHUD(ctx, state) {
  const player = state.racers.find(r => r.isPlayer) || state.racers[0];
  const lap = player ? Math.max(1, Math.min(3, player.lap)) : 1;
  const lapLabel = 'LAP ' + lap + '/3'; // the grid already races lap one

  ctx.fillStyle = PALETTE.hudBg;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(20, 20, 240, 95, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(lapLabel, 38, 52); // lap counter, always legible

  ctx.font = '18px sans-serif';
  const m = Math.floor(state.raceTime / 60);
  const s = Math.floor(state.raceTime % 60);
  const t = Math.floor((state.raceTime % 1) * 10);
  const timeStr = `${m}:${s < 10 ? '0' : ''}${s}.${t}`;
  ctx.fillText(`Time: ${timeStr}`, 38, 80);

  ctx.font = '14px sans-serif';
  const lastStr = state.lastLap > 0 ? `LAST ${formatTime(state.lastLap)}` : 'LAST --:--.-';
  ctx.fillText(lastStr, 38, 102);

  ctx.fillStyle = PALETTE.petalGold;
  ctx.beginPath();
  ctx.arc(225, 46, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(player ? player.petals : 0, 225, 46);

  ctx.beginPath();
  ctx.roundRect(CONFIG.width - 290, 20, 270, 220, 12);
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  const posStr = formatOrdinal(player ? player.position : 1);
  ctx.fillText(`${posStr} / 8`, CONFIG.width - 155, 60);

  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  const sortedRacers = [...state.racers].sort((a, b) => a.position - b.position);
  for (let i = 0; i < sortedRacers.length; i++) {
    const r = sortedRacers[i];
    const y = 85 + i * 16;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
      ctx.fillRect(CONFIG.width - 275, y - 2, 240, 16);
      ctx.fillStyle = PALETTE.petalGold;
    } else {
      ctx.fillStyle = PALETTE.hudText;
    }
    ctx.fillStyle = r.color;
    ctx.fillRect(CONFIG.width - 270, y + 2, 10, 10);
    ctx.fillStyle = r.isPlayer ? PALETTE.petalGold : PALETTE.hudText;
    ctx.fillText(`${i + 1}. ${r.name}`, CONFIG.width - 250, y + 10);
  }

  ctx.beginPath();
  ctx.roundRect(20, CONFIG.height - 180, 210, 160, 12);
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(125, CONFIG.height - 100);
  ctx.scale(0.09, 0.09);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 12;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i++) {
    const s = SAMPLES[i % SAMPLES.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.stroke();

  for (const r of state.racers) {
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.isPlayer ? 45 : 30, 0, Math.PI * 2);
    ctx.fill();
    if (r.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 12;
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(CONFIG.width - 260, CONFIG.height - 110, 240, 90, 12);
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  const speedVal = player ? Math.floor(player.speed * 0.36) : 0; // garden karts top out near 170 km/h
  ctx.fillText(`${speedVal} km/h`, CONFIG.width - 240, CONFIG.height - 75);

  ctx.font = '13px sans-serif';
  const itemText = player && player.item ? `ITEM: ${player.item.toUpperCase()}` : 'ITEM ---';
  ctx.fillText(itemText, CONFIG.width - 240, CONFIG.height - 50);

  ctx.fillStyle = '#444';
  ctx.fillRect(CONFIG.width - 240, CONFIG.height - 35, 200, 10);
  if (player && player.driftCharge > 0) {
    ctx.fillStyle = PALETTE.petalGold;
    ctx.fillRect(CONFIG.width - 240, CONFIG.height - 35, 200 * player.driftCharge, 10);
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '10px sans-serif';
  ctx.fillText('DRIFT', CONFIG.width - 150, CONFIG.height - 27);
}

function formatOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const t = Math.floor((seconds % 1) * 10);
  return `${m}:${s < 10 ? '0' : ''}${s}.${t}`;
}

function drawMessage(ctx, msg) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, CONFIG.height / 2 - 50, CONFIG.width, 100);

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 12;
  ctx.fillText(msg, CONFIG.width / 2, CONFIG.height / 2);
  ctx.restore();
}

function drawTitleOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.62)'; // the grid stays visible through the title
  ctx.beginPath();
  ctx.roundRect(60, 110, 560, 470, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.petalGold;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SUNPETAL GP', 120, 150);

  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText('Garden Kart Racing Championship', 120, 190);

  ctx.font = '16px sans-serif';
  const lines = [
    'Steer with WASD or Arrow Keys, Mouse, or Touch.',
    'Drift around corners with SHIFT to charge a Boost.',
    'Grab Item Boxes for Chili, Bubble Shield, Ink, or Bell.',
    'Collect Sunpetals for speed and cross 3 laps first!',
    '',
    'Press ENTER to Start Race'
  ];

  for (let i = 0; i < lines.length; i++) {
    if (i === lines.length - 1) {
      ctx.fillStyle = PALETTE.petalGold;
      ctx.font = 'bold 20px sans-serif';
    } else {
      ctx.fillStyle = '#ddffdd';
    }
    ctx.fillText(lines[i], 120, 250 + i * 45);
  }
}

function drawCountdownOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 120px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const text = state.countdown > 0 ? Math.ceil(state.countdown) : 'GO!';
  ctx.fillText(text, CONFIG.width / 2, CONFIG.height / 2);
}

function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', CONFIG.width / 2, CONFIG.height / 2 - 30);

  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P or ESC to Resume, R to Restart', CONFIG.width / 2, CONFIG.height / 2 + 30);
}

function drawFinishedOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.9)';
  ctx.beginPath();
  ctx.roundRect(CONFIG.width - 520, 80, 480, 560, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.petalGold;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH!', CONFIG.width - 280, 140);

  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffffff';
  const sorted = [...state.racers].sort((a, b) => a.position - b.position);

  for (let i = 0; i < sorted.length; i++) {
    const r = sorted[i];
    const y = 180 + i * 40;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
      ctx.fillRect(CONFIG.width - 490, y - 14, 440, 32);
    }
    ctx.fillStyle = r.color;
    ctx.fillRect(CONFIG.width - 480, y - 5, 16, 16);

    ctx.fillStyle = r.isPlayer ? PALETTE.petalGold : '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${r.name}`, CONFIG.width - 450, y + 8);

    ctx.textAlign = 'right';
    const timeStr = r.finishTime > 0 ? formatTime(r.finishTime) : 'DNF';
    ctx.fillText(timeStr, CONFIG.width - 60, y + 8);
  }

  ctx.fillStyle = PALETTE.petalGold;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER to Race Again', CONFIG.width - 280, 600);
}
