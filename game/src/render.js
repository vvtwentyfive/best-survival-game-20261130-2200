// Painting the vale: tiles, forager, night things, firelight, and the
// screens around the game. The camera leads the forager a little so danger
// walks into view before it arrives.
import {
  TILE, WORLD_W, WORLD_H, VIEW_W, VIEW_H, TILE_TREE, TILE_ROCK, TILE_BUSH,
  TILE_TUFT, TILE_WATER, FIRE_LIGHT_RADIUS, LANTERN_RADIUS, WEATHER_RAIN,
  WEATHER_FOG, WEATHER_WIND,
} from './config.js';
import { KIND_STALKER } from './threats.js';
import { drawHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hash2(tx, ty) {
  let h = (tx * 374761393 + ty * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W;
  lightCanvas.height = VIEW_H;
  const lightCtx = lightCanvas.getContext('2d');
  const camera = { x: 0, y: 0 };

  function updateCamera(state, snap) {
    const player = state.player;
    const leadX = player.vx * 0.35;
    const leadY = player.vy * 0.35;
    const targetX = player.x + leadX - VIEW_W / 2;
    const targetY = player.y + leadY - VIEW_H / 2;
    if (snap) {
      camera.x = targetX;
      camera.y = targetY;
    } else {
      camera.x += (targetX - camera.x) * 0.12;
      camera.y += (targetY - camera.y) * 0.12;
    }
    camera.x = Math.max(0, Math.min(WORLD_W * TILE - VIEW_W, camera.x));
    camera.y = Math.max(0, Math.min(WORLD_H * TILE - VIEW_H, camera.y));
  }

  function drawTile(tx, ty, kind, sx, sy, time) {
    const checker = (tx + ty) % 2 === 0;
    ctx.fillStyle = checker ? '#5d8a4a' : '#557f43';
    ctx.fillRect(sx, sy, TILE, TILE);
    const speck = hash2(tx, ty);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    if (speck > 0.5) ctx.fillRect(sx + 6 + speck * 14, sy + 8, 3, 3);
    if (kind === TILE_WATER) {
      ctx.fillStyle = '#3a6ea5';
      ctx.fillRect(sx, sy, TILE, TILE);
      ctx.strokeStyle = 'rgba(200,230,255,0.5)';
      ctx.lineWidth = 1.5;
      const wave = Math.sin(time * 2 + tx * 1.3 + ty) * 2;
      ctx.beginPath();
      ctx.moveTo(sx + 5, sy + 12 + wave);
      ctx.lineTo(sx + 15, sy + 10 + wave);
      ctx.lineTo(sx + 26, sy + 13 + wave);
      ctx.stroke();
    } else if (kind === TILE_TREE) {
      ctx.fillStyle = '#6e4a28';
      ctx.fillRect(sx + 13, sy + 16, 6, 14);
      ctx.fillStyle = '#2f5d33';
      ctx.beginPath(); ctx.arc(sx + 16, sy + 12, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a7040';
      ctx.beginPath(); ctx.arc(sx + 11, sy + 9, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 21, sy + 10, 7, 0, Math.PI * 2); ctx.fill();
    } else if (kind === TILE_ROCK) {
      ctx.fillStyle = '#8d97a0';
      ctx.beginPath();
      ctx.moveTo(sx + 5, sy + 26); ctx.lineTo(sx + 9, sy + 10); ctx.lineTo(sx + 20, sy + 7);
      ctx.lineTo(sx + 28, sy + 18); ctx.lineTo(sx + 25, sy + 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#aeb8c0';
      ctx.beginPath();
      ctx.moveTo(sx + 9, sy + 10); ctx.lineTo(sx + 20, sy + 7); ctx.lineTo(sx + 22, sy + 15);
      ctx.lineTo(sx + 13, sy + 17); ctx.closePath(); ctx.fill();
    } else if (kind === TILE_BUSH) {
      ctx.fillStyle = '#3f7a38';
      ctx.beginPath(); ctx.arc(sx + 16, sy + 18, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 9, sy + 21, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 23, sy + 21, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0456e';
      for (const [dx, dy] of [[11, 14], [20, 12], [16, 20], [23, 19]]) {
        ctx.beginPath(); ctx.arc(sx + dx, sy + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === TILE_TUFT) {
      ctx.strokeStyle = '#d8c27a';
      ctx.lineWidth = 2;
      for (const dx of [9, 16, 23]) {
        ctx.beginPath();
        ctx.moveTo(sx + dx, sy + 27);
        ctx.quadraticCurveTo(sx + dx + 3, sy + 16, sx + dx - 2, sy + 8);
        ctx.stroke();
      }
    }
  }

  function drawWall(sx, sy) {
    ctx.fillStyle = '#7a5327';
    ctx.fillRect(sx + 2, sy + 6, TILE - 4, TILE - 10);
    ctx.fillStyle = '#9c6b3f';
    ctx.fillRect(sx + 2, sy + 6, TILE - 4, 6);
    ctx.fillRect(sx + 2, sy + 16, TILE - 4, 5);
    ctx.fillStyle = '#c99a63';
    ctx.beginPath(); ctx.arc(sx + 8, sy + 10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 24, sy + 19, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawCampfire(fire, sx, sy, time) {
    ctx.fillStyle = '#6b6f75';
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + 16 + Math.cos(angle) * 11, sy + 18 + Math.sin(angle) * 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5a3d1e';
    ctx.fillRect(sx + 8, sy + 20, 16, 4);
    const flicker = 1 + Math.sin(time * 11 + fire.x) * 0.16;
    ctx.fillStyle = '#f2782c';
    ctx.beginPath();
    ctx.moveTo(sx + 16, sy + 4 * flicker);
    ctx.quadraticCurveTo(sx + 23, sy + 16, sx + 16, sy + 22);
    ctx.quadraticCurveTo(sx + 9, sy + 16, sx + 16, sy + 4 * flicker);
    ctx.fill();
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath();
    ctx.moveTo(sx + 16, sy + 10 * flicker);
    ctx.quadraticCurveTo(sx + 20, sy + 17, sx + 16, sy + 21);
    ctx.quadraticCurveTo(sx + 12, sy + 17, sx + 16, sy + 10 * flicker);
    ctx.fill();
  }

  function drawPlayer(player, sx, sy) {
    const bob = Math.abs(Math.sin(player.walkCycle)) * 2;
    const hurt = player.hurtTimer > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 12, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hurt ? '#d84a3a' : '#7a4a8f';
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy + 12 - bob);
    ctx.lineTo(sx, sy - 8 - bob);
    ctx.lineTo(sx + 10, sy + 12 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath(); ctx.arc(sx, sy - 10 - bob, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d3a70';
    ctx.beginPath(); ctx.arc(sx, sy - 13 - bob, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(sx - 8, sy - 13 - bob, 16, 3);
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.arc(sx + player.facing * 3, sy - 10 - bob, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9c6b3f';
    ctx.fillRect(sx - player.facing * 12 - 4, sy + 2 - bob, 8, 9);
    if (player.swingTimer > 0) {
      ctx.strokeStyle = '#e8e2d5';
      ctx.lineWidth = 3;
      const swing = 1 - player.swingTimer / 0.28;
      const angle = -1.2 + swing * 1.8;
      ctx.beginPath();
      ctx.moveTo(sx + player.facing * 8, sy - 2 - bob);
      ctx.lineTo(sx + player.facing * 8 + Math.cos(angle) * player.facing * 16, sy - 2 - bob + Math.sin(angle) * 16);
      ctx.stroke();
    }
  }

  function drawThreat(foe, sx, sy) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, foe.fade));
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(sx, sy + foe.radius, foe.radius, 4, 0, 0, Math.PI * 2); ctx.fill();
    if (foe.kind === KIND_STALKER) {
      ctx.fillStyle = '#23202e';
      ctx.fillRect(sx - 7, sy - 26, 14, 34);
      ctx.strokeStyle = '#23202e';
      ctx.lineWidth = 4;
      const sway = Math.sin(foe.wobble) * 3;
      ctx.beginPath(); ctx.moveTo(sx - 7, sy - 18); ctx.lineTo(sx - 16, sy + 8 + sway); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + 7, sy - 18); ctx.lineTo(sx + 16, sy + 8 - sway); ctx.stroke();
      ctx.fillStyle = '#e8e2d5';
      ctx.beginPath(); ctx.ellipse(sx, sy - 32, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(sx - 3, sy - 34, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 3, sy - 34, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(sx - 2, sy - 28, 4, 5);
    } else {
      const squash = 1 + Math.sin(foe.wobble * 1.6) * 0.08;
      ctx.fillStyle = '#2e2a3d';
      ctx.beginPath(); ctx.ellipse(sx, sy, foe.radius * squash, foe.radius / squash, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy - 8); ctx.lineTo(sx - 12, sy - 18); ctx.lineTo(sx - 4, sy - 11); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 9, sy - 8); ctx.lineTo(sx + 12, sy - 18); ctx.lineTo(sx + 4, sy - 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.arc(sx - 4.5, sy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 4.5, sy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWorld(state) {
    const { world, player, threats } = state;
    const time = state.time;
    const startTx = Math.max(0, Math.floor(camera.x / TILE));
    const startTy = Math.max(0, Math.floor(camera.y / TILE));
    const endTx = Math.min(WORLD_W - 1, Math.ceil((camera.x + VIEW_W) / TILE));
    const endTy = Math.min(WORLD_H - 1, Math.ceil((camera.y + VIEW_H) / TILE));
    ctx.fillStyle = '#4c7440';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let ty = startTy; ty <= endTy; ty += 1) {
      for (let tx = startTx; tx <= endTx; tx += 1) {
        drawTile(tx, ty, world.tileAt(tx, ty), tx * TILE - camera.x, ty * TILE - camera.y, time);
      }
    }
    for (const key of world.walls) {
      const tx = key % WORLD_W;
      const ty = Math.floor(key / WORLD_W);
      drawWall(tx * TILE - camera.x, ty * TILE - camera.y);
    }
    for (const fire of world.campfires) {
      drawCampfire(fire, fire.x - TILE / 2 - camera.x, fire.y - TILE / 2 - camera.y, time);
    }
    if (state.target) {
      ctx.strokeStyle = 'rgba(255, 220, 130, 0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(state.target.tx * TILE - camera.x + 2, state.target.ty * TILE - camera.y + 2, TILE - 4, TILE - 4);
    }
    for (const foe of threats.list) drawThreat(foe, foe.x - camera.x, foe.y - camera.y);
    drawPlayer(player, player.x - camera.x, player.y - camera.y);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, popup.life));
      ctx.fillStyle = '#fff3c9';
      ctx.strokeStyle = 'rgba(40,25,10,0.8)';
      ctx.lineWidth = 3;
      const px = popup.x - camera.x;
      const py = popup.y - camera.y - (1 - popup.life) * 26;
      ctx.strokeText(popup.text, px, py);
      ctx.fillText(popup.text, px, py);
    }
    ctx.globalAlpha = 1;
  }

  // Arrows at the screen edge pointing at off-screen night things, so the
  // danger announces itself before it walks into the firelight.
  function drawDangerArrows(state) {
    const { threats, player } = state;
    for (const foe of threats.list) {
      const sx = foe.x - camera.x;
      const sy = foe.y - camera.y;
      if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
      const px = player.x - camera.x;
      const py = player.y - camera.y;
      const angle = Math.atan2(sy - py, sx - px);
      const edgeX = Math.max(36, Math.min(VIEW_W - 36, px + Math.cos(angle) * 520));
      const edgeY = Math.max(110, Math.min(VIEW_H - 130, py + Math.sin(angle) * 300));
      ctx.save();
      ctx.translate(edgeX, edgeY);
      ctx.rotate(angle);
      ctx.fillStyle = foe.kind === KIND_STALKER ? '#ff7a5c' : '#ffb84d';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Fireflies drift when the light is low: the vale's own small lanterns.
  function drawFireflies(state) {
    const level = state.world.lightLevel();
    if (level > 0.55) return;
    const time = state.time;
    ctx.fillStyle = 'rgba(255, 230, 140, 0.85)';
    for (let i = 0; i < 26; i += 1) {
      const seedA = hash2(i * 7 + 1, i * 13 + 3);
      const seedB = hash2(i * 11 + 5, i * 3 + 9);
      const x = ((seedA * WORLD_W * TILE - camera.x + Math.sin(time * 0.7 + i * 2.1) * 26) % VIEW_W + VIEW_W) % VIEW_W;
      const y = ((seedB * WORLD_H * TILE - camera.y + Math.cos(time * 0.9 + i * 1.7) * 18) % VIEW_H + VIEW_H) % VIEW_H;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.8 + i * 2.7));
      ctx.globalAlpha = glow * (1 - level);
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWeather(state) {
    const { world } = state;
    const time = state.time;
    if (world.weather === WEATHER_RAIN) {
      ctx.strokeStyle = 'rgba(180, 210, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 90; i += 1) {
        const x = ((i * 137 + time * 420) % (VIEW_W + 60)) - 30;
        const y = ((i * 89 + time * 780) % (VIEW_H + 40)) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 15);
      }
      ctx.stroke();
    } else if (world.weather === WEATHER_FOG) {
      ctx.fillStyle = 'rgba(200, 210, 220, 0.16)';
      for (let i = 0; i < 5; i += 1) {
        const x = ((i * 320 + time * 22) % (VIEW_W + 400)) - 200;
        ctx.beginPath();
        ctx.ellipse(x, 120 + i * 130, 260, 55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (world.weather === WEATHER_WIND) {
      ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
      for (let i = 0; i < 36; i += 1) {
        const x = ((i * 173 + time * 260) % (VIEW_W + 40)) - 20;
        const y = (i * 61) % VIEW_H + Math.sin(time * 3 + i) * 8;
        ctx.fillRect(x, y, 4, 2);
      }
    }
  }

  function drawLighting(state) {
    const { world, player } = state;
    const darkness = 1 - world.lightLevel();
    if (darkness <= 0.03) return;
    lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.fillStyle = `rgba(8, 10, 38, ${(darkness * 0.82).toFixed(3)})`;
    lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'destination-out';
    const punch = (x, y, radius, strength) => {
      const gradient = lightCtx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = gradient;
      lightCtx.beginPath();
      lightCtx.arc(x, y, radius, 0, Math.PI * 2);
      lightCtx.fill();
    };
    punch(player.x - camera.x, player.y - camera.y, LANTERN_RADIUS, 0.75);
    for (const fire of world.campfires) {
      const flicker = 1 + Math.sin(state.time * 9 + fire.x * 0.1) * 0.07;
      punch(fire.x - camera.x, fire.y - camera.y, FIRE_LIGHT_RADIUS * flicker, 1);
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm glow over each fire so the light feels like flame, not a hole.
    for (const fire of world.campfires) {
      const fx = fire.x - camera.x;
      const fy = fire.y - camera.y;
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, FIRE_LIGHT_RADIUS);
      glow.addColorStop(0, 'rgba(255, 170, 70, 0.22)');
      glow.addColorStop(1, 'rgba(255, 170, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, FIRE_LIGHT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10, 14, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc94d';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('EMBERHOLLOW', VIEW_W / 2, 190);
    ctx.fillStyle = '#f5e8d5';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Gather by day. Build before dusk. Stay by the fire after dark.', VIEW_W / 2, 232);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#e8dcc4';
    const lines = [
      'WASD / Arrows — walk      E or Click — gather',
      'F — eat a berry (worth more by the fire)      1 — campfire (3 wood + 2 stone)',
      '2 — log wall (2 wood + 1 fiber)      B — weave bandage (2 fiber)      H — heal',
      'Esc / P — pause      Hunger never stops. Neither do the Gloamlings.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 300 + i * 30));
    ctx.fillStyle = '#ffc94d';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press Space or click to begin Day 1', VIEW_W / 2, 470);
    if (best > 0) {
      ctx.fillStyle = '#c9b18c';
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText(`Longest survival so far: ${best} day${best === 1 ? '' : 's'}`, VIEW_W / 2, 505);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 14, 24, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5e8d5';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Esc, P, or Space to keep surviving', VIEW_W / 2, VIEW_H / 2 + 30);
  }

  function drawGameOver(state, best) {
    const { world, bag } = state;
    ctx.fillStyle = 'rgba(14, 6, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8a33a';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('The hollow claims another', VIEW_W / 2, 210);
    ctx.fillStyle = '#f5e8d5';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Days survived: ${world.day}`, VIEW_W / 2, 280);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = '#e8dcc4';
    ctx.fillText(`Gathered ${bag.gathered} things  ·  Built ${bag.built} things  ·  Best: ${best} day${best === 1 ? '' : 's'}`, VIEW_W / 2, 322);
    ctx.fillStyle = '#ffc94d';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press Space or click to try again', VIEW_W / 2, 400);
  }

  return {
    draw(state, screen, best, snapCamera = false) {
      updateCamera(state, snapCamera);
      drawWorld(state);
      drawWeather(state);
      drawLighting(state);
      drawFireflies(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawDangerArrows(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawHud(ctx, state.world, state.player, state.bag, state.message);
      }
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawGameOver(state, best);
      if (state.player.hurtTimer > 0.2 && screen === SCREEN_PLAY) {
        ctx.fillStyle = 'rgba(200, 40, 30, 0.18)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
    },
  };
}
