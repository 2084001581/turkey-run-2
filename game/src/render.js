// Everything the eye sees, drawn fresh each frame on one canvas: the sky that slides from
// dawn to dusk to night as the run crosses its three zones, the farmyard, the cornfield and
// the forest edge, Tom the turkey, the farmer gaining behind him, the dangers, the corn,
// and the title / end screens. No images: every sprite is canvas paths.
import { VIEW, TURKEY, RUN, ZONES } from './config.js';
import { distanceM, zoneBlend } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WON = 'won';
export const SCREEN_CAUGHT = 'caught';

const FONT = '"Noto Sans CJK SC", "Noto Serif CJK SC", sans-serif';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}

function zoneColors(world) {
  const z = ZONES[world.zone];
  const next = ZONES[world.zone + 1];
  const t = zoneBlend(world);
  if (!next) return z;
  const out = {};
  for (const key of ['skyTop', 'skyBottom', 'sun', 'ground', 'grass', 'hill']) {
    out[key] = mix(z[key], next[key], t);
  }
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world, colors) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  grad.addColorStop(0, colors.skyTop);
  grad.addColorStop(1, colors.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);
  // Sun by day, moon by night: the same disc slides across the sky as the run goes on.
  const m = distanceM(world);
  const sunX = 120 + Math.min(1, m / RUN.winDistanceM) * 680;
  const sunY = world.zone === 2 ? 84 : 150 - Math.min(1, m / 300) * 70;
  ctx.fillStyle = colors.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, world.zone === 2 ? 34 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (world.zone === 2) {
    ctx.fillStyle = '#1c2a52';
    ctx.beginPath();
    ctx.arc(sunX - 14, sunY - 8, 30, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 173 + 41) % VIEW.width;
      const sy = (i * 97 + 13) % 170;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  // Clouds drift with the run.
  ctx.fillStyle = world.zone === 2 ? 'rgba(200,200,230,0.25)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 280 - world.distancePx * 0.12) % (VIEW.width + 260) + VIEW.width + 260) % (VIEW.width + 260) - 130;
    const cy = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, world, colors) {
  // Rolling hills behind the track.
  ctx.fillStyle = colors.hill;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.groundY);
  for (let x = 0; x <= VIEW.width; x += 60) {
    const h = 34 + Math.sin((x + world.distancePx * 0.3) / 180) * 18;
    ctx.lineTo(x, VIEW.groundY - h);
  }
  ctx.lineTo(VIEW.width, VIEW.groundY);
  ctx.closePath();
  ctx.fill();
  // The track itself.
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = colors.grass;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 10);
  // Fence posts in the farmyard, corn stalks in the field, pines at the forest edge.
  const spacing = world.zone === 1 ? 74 : 120;
  for (let x = -((world.distancePx * 0.9) % spacing); x < VIEW.width + spacing; x += spacing) {
    if (world.zone === 1) drawCornStalk(ctx, x, VIEW.groundY, 1);
    else if (world.zone === 2) drawPine(ctx, x, VIEW.groundY - 6, 0.8);
    else {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, VIEW.groundY - 34, 6, 34);
      ctx.fillRect(x, VIEW.groundY - 30, 26, 5);
    }
  }
  // Fireflies only come out at night.
  if (world.zone === 2) {
    for (let i = 0; i < 14; i += 1) {
      const fx = (i * 137 + world.time * 22) % VIEW.width;
      const fy = 300 + Math.sin(world.time * 2 + i) * 40 + (i % 5) * 18;
      ctx.fillStyle = `rgba(255, 230, 120, ${0.45 + 0.4 * Math.sin(world.time * 3 + i * 2)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCornStalk(ctx, x, baseY, s) {
  ctx.strokeStyle = '#4e7a2e';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 74 * s);
  ctx.stroke();
  ctx.fillStyle = '#e8b93a';
  ctx.beginPath();
  ctx.ellipse(x + 8 * s, baseY - 44 * s, 7 * s, 15 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8f36';
  ctx.beginPath();
  ctx.ellipse(x - 10 * s, baseY - 30 * s, 14 * s, 5 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPine(ctx, x, baseY, s) {
  ctx.fillStyle = '#2c4a2e';
  ctx.beginPath();
  ctx.moveTo(x, baseY - 96 * s);
  ctx.lineTo(x - 26 * s, baseY);
  ctx.lineTo(x + 26 * s, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(x - 4 * s, baseY, 8 * s, 12 * s);
}

function drawTurkey(ctx, world) {
  const p = world.player;
  const x = TURKEY.x;
  const ground = VIEW.groundY;
  const blink = world.invincible > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  const legSwing = p.grounded && !p.sliding ? Math.sin(p.runPhase * 9) * 10 : 0;
  const bodyY = p.sliding ? ground - 22 : p.y + 34;
  const bodyX = x + 29;
  // Legs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bodyX - 8, bodyY + 16);
  ctx.lineTo(bodyX - 12 + legSwing, ground);
  ctx.moveTo(bodyX + 8, bodyY + 16);
  ctx.lineTo(bodyX + 12 - legSwing, ground);
  ctx.stroke();
  // Tail feathers, fanned.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(bodyX - 22, bodyY - 6);
    ctx.rotate(i * 0.42 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-16, -12, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(bodyX, bodyY, p.sliding ? 34 : 26, p.sliding ? 15 : 24, p.sliding ? 0 : -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath();
  ctx.ellipse(bodyX - 2, bodyY + 2, 14, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak and wattle.
  const headX = bodyX + (p.sliding ? 30 : 20);
  const headY = p.sliding ? bodyY - 6 : bodyY - 26;
  ctx.fillStyle = '#a06a35';
  ctx.beginPath();
  ctx.arc(headX, headY, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 22, headY + 3);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9382b';
  ctx.beginPath();
  ctx.ellipse(headX + 8, headY + 10, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(headX + 4, headY - 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  // The farmer runs in from the left as his gap closes; at the start gap he is off screen.
  const gapPx = world.farmerGapM * 9;
  const x = TURKEY.x - 70 - gapPx;
  if (x < -90) return;
  const ground = VIEW.groundY;
  const bob = Math.abs(Math.sin(world.time * 10)) * 6;
  const y = ground - bob;
  ctx.save();
  // Legs and overalls.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const swing = Math.sin(world.time * 10) * 12;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 52);
  ctx.lineTo(x + 8 + swing, y);
  ctx.moveTo(x + 20, y - 52);
  ctx.lineTo(x + 32 - swing, y);
  ctx.stroke();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(x + 6, y - 78, 28, 30);
  // Shirt, arms reaching forward.
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(x + 4, y - 104, 32, 30);
  ctx.strokeStyle = '#c94f38';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 98);
  ctx.lineTo(x + 52, y - 84);
  ctx.stroke();
  // Head, hat and moustache.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x + 20, y - 116, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x + 2, y - 132, 36, 8);
  ctx.fillRect(x + 8, y - 146, 24, 16);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x + 12, y - 108, 16, 5);
  // Pitchfork, held high.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 52, y - 84);
  ctx.lineTo(x + 66, y - 150);
  ctx.stroke();
  ctx.restore();
  // Shout bubble when he is close.
  if (world.farmerGapM < 14) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, x + 30, y - 196, 118, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('站住，别跑！', x + 89, y - 173);
    ctx.textAlign = 'left';
  }
}

function drawObstacle(ctx, ob) {
  const ground = VIEW.groundY;
  if (ob.type === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(ob.x, ground - 66, 6, 66);
    ctx.fillRect(ob.x + 28, ground - 66, 6, 66);
    ctx.fillRect(ob.x, ground - 58, 34, 6);
    ctx.fillRect(ob.x, ground - 34, 34, 6);
  } else if (ob.type === 'haybale') {
    ctx.fillStyle = '#d9a83c';
    roundRect(ctx, ob.x, ground - 54, 62, 54, 12);
    ctx.fill();
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ob.x + 31, ground - 27, 18, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ob.type === 'branch') {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ob.x - 8, ground - 118);
    ctx.lineTo(ob.x + ob.width + 8, ground - 108);
    ctx.stroke();
    ctx.fillStyle = '#3f6b2e';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(ob.x + 8 + i * 14, ground - 96 + (i % 2) * 8, 12, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ob.type === 'oven') {
    ctx.fillStyle = '#3d3d3d';
    roundRect(ctx, ob.x, ground - 98, 74, 98, 8);
    ctx.fill();
    ctx.fillStyle = '#ff8c1a';
    roundRect(ctx, ob.x + 10, ground - 78, 54, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(ob.x + 22, ground - 42);
    ctx.lineTo(ob.x + 32, ground - 68);
    ctx.lineTo(ob.x + 42, ground - 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(ob.x + 10, ground - 28, 54, 8);
  } else if (ob.type === 'knife') {
    // A carving knife spinning low across the track.
    const spin = ob.x * 0.05;
    ctx.save();
    ctx.translate(ob.x + 23, ground - 18);
    ctx.rotate(Math.sin(spin) * 0.5);
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(14, -8);
    ctx.lineTo(22, 0);
    ctx.lineTo(14, 8);
    ctx.lineTo(-22, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-30, -5, 10, 10);
    ctx.restore();
  }
}

function drawPickup(ctx, pk) {
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y, 10, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fae4e';
    ctx.beginPath();
    ctx.ellipse(pk.x - 7, pk.y + 12, 8, 4, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pk.kind === 'golden') {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y, 13, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, 22, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y, 8, 14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(pk.x, pk.y, 4, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const m = distanceM(world);
  const progress = Math.min(1, m / RUN.winDistanceM);
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,8,0.55)';
  roundRect(ctx, 12, 10, 936, 58, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`分数 ${world.score}`, 28, 48);
  // Distance progress with zone name.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, 240, 26, 420, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, 240, 26, 420 * progress, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(m)} / ${RUN.winDistanceM} 米 · ${ZONES[world.zone].name}`, 450, 62);
  ctx.textAlign = 'left';
  // Lives as feathers.
  for (let i = 0; i < RUN.maxLives; i += 1) {
    ctx.globalAlpha = i < world.lives ? 1 : 0.25;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(700 + i * 34, 40, 8, 14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(700 + i * 34, 40, 4, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Farmer gap meter: how close the farmer is.
  ctx.fillStyle = '#fff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('农夫', 820, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, 820, 38, 112, 10, 5);
  ctx.fill();
  const danger = 1 - world.farmerGapM / RUN.farmerStartGapM;
  ctx.fillStyle = danger > 0.65 ? '#e74c3c' : '#ff9d5c';
  roundRect(ctx, 820, 38, 112 * danger, 10, 5);
  ctx.fill();
  // Corn count, bottom left.
  ctx.fillStyle = 'rgba(20,16,8,0.55)';
  roundRect(ctx, 12, 500, 150, 30, 10);
  ctx.fill();
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.ellipse(30, 515, 8, 12, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(`× ${world.corn}`, 46, 521);
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,14,6,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, 180, 92, 600, 356, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  roundRect(ctx, 180, 92, 600, 356, 18);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = `bold 46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(title, 480, 168);
  ctx.fillStyle = '#4a3220';
  ctx.font = `21px ${FONT}`;
  lines.forEach((line, i) => ctx.fillText(line, 480, 216 + i * 34));
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world, best) {
  panel(
    ctx,
    '火鸡汤姆大逃亡',
    [
      '感恩节到了，农夫要把汤姆做成晚餐！',
      '从农场院跑过玉米地，穿过森林边缘，逃出生天。',
      '跳：空格 / ↑ / 点 JUMP　　滑行：↓ / 点 SLIDE',
      '玉米加分，金玉米 50 分，羽毛多一条命。',
      `被绊倒农夫就追近了——别让他抓到你！`,
      best > 0 ? `最高分：${best}` : '第一次逃亡？祝你好运！',
      '按 Enter 或点 开始 开始逃亡',
    ],
    '#c94f38',
  );
}

function drawEnd(ctx, world, best, won) {
  const m = Math.floor(distanceM(world));
  if (won) {
    panel(
      ctx,
      '逃出生天！',
      [
        '汤姆冲进了森林，农夫只能望着月亮叹气。',
        `分数 ${world.score}　距离 ${m} 米　玉米 ${world.corn} 个`,
        `用时 ${Math.floor(world.time)} 秒　最高分 ${Math.max(best, world.score)}`,
        '感恩节的餐桌上，今年没有火鸡。',
        '按 Enter 或点 再跑一次 再逃一回',
      ],
      '#2e7d32',
    );
  } else {
    panel(
      ctx,
      '被农夫抓住了！',
      [
        world.lives <= 0 ? '汤姆被绊倒太多次，跑不动了……' : '农夫追上了汤姆，一把抓住了他！',
        `分数 ${world.score}　距离 ${m} 米　玉米 ${world.corn} 个`,
        `最高分 ${Math.max(best, world.score)}　还差 ${RUN.winDistanceM - m} 米就逃出去了`,
        '别灰心，火鸡的腿就是用来再跑一次的。',
        '按 Enter 或点 再跑一次 再逃一回',
      ],
      '#c0392b',
    );
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,14,6,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff';
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('暂停', 480, 260);
  ctx.font = `20px ${FONT}`;
  ctx.fillText('按 P 继续', 480, 306);
  ctx.textAlign = 'left';
}

/** Draw one frame: the world, then the HUD, then the screen overlay for the current state. */
export function drawFrame(ctx, world, screen, best) {
  const colors = zoneColors(world);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world, colors);
  drawGround(ctx, world, colors);
  drawFarmer(ctx, world);
  for (const ob of world.obstacles) drawObstacle(ctx, ob);
  for (const pk of world.pickups) {
    if (!pk.taken) drawPickup(ctx, pk);
  }
  drawTurkey(ctx, world);
  drawParticles(ctx, world);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, best);
    return;
  }
  drawHud(ctx, world);
  if (screen === SCREEN_WON) drawEnd(ctx, world, best, true);
  else if (screen === SCREEN_CAUGHT) drawEnd(ctx, world, best, false);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
}
