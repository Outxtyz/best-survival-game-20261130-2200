// Everything the eye sees: the meadow, the pond, the trees and rocks, the
// wanderer and the wolves, the campfire's light, and the night itself.
// The HUD is drawn in the same art as the world, so a screenshot reads
// the whole game at a glance.
import { DAY_LENGTH, RECIPES, VIEW, WORLD } from './config.js';
import { darknessOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const light = document.createElement('canvas');
  light.width = VIEW.width;
  light.height = VIEW.height;
  const lctx = light.getContext('2d');

  function camera(state) {
    const p = state.player;
    const shx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2)) + shx,
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2)) + shy,
    };
  }

  function drawGround(state, cam) {
    ctx.fillStyle = '#5d8a45';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const d of state.decor) {
      const x = d.x - cam.x;
      const y = d.y - cam.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      if (d.kind === 'grass') {
        ctx.strokeStyle = d.hue % 2 ? '#527d3c' : '#6fa055';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 3 * d.s, y);
        ctx.lineTo(x - 4 * d.s, y - 8 * d.s);
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 10 * d.s);
        ctx.moveTo(x + 3 * d.s, y);
        ctx.lineTo(x + 4 * d.s, y - 8 * d.s);
        ctx.stroke();
      } else {
        const cols = ['#e8e36a', '#f2a0c0', '#ffffff', '#d98cf0'];
        ctx.fillStyle = cols[d.hue];
        ctx.beginPath();
        ctx.arc(x, y - 4 * d.s, 3 * d.s, 0, TAU);
        ctx.fill();
      }
    }
    const pond = state.pond;
    if (pond) {
      const px = pond.x - cam.x;
      const py = pond.y - cam.y;
      ctx.fillStyle = '#3f7fa8';
      ctx.beginPath();
      ctx.ellipse(px, py, pond.rx, pond.ry, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(px - 30, py - 18, pond.rx * 0.55, pond.ry * 0.4, -0.2, 0, TAU);
      ctx.fill();
    }
  }

  function drawTree(node, cam) {
    const x = node.x - cam.x + (node.shake > 0 ? Math.sin(node.shake * 40) * 3 : 0);
    const y = node.y - cam.y;
    if (node.hp <= 0) {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 9, y - 12, 18, 12);
      return;
    }
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 5, y - 14, 10, 16);
    const autumn = (node.x * 7 + node.y * 13) % 5 === 0;
    ctx.fillStyle = autumn ? '#c97b2e' : '#3f7a34';
    ctx.beginPath(); ctx.arc(x, y - 34, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = autumn ? '#d98a3a' : '#4c8a3e';
    ctx.beginPath(); ctx.arc(x - 14, y - 20, 16, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y - 20, 16, 0, TAU); ctx.fill();
    ctx.fillStyle = autumn ? '#e8a04c' : '#5da24a';
    ctx.beginPath(); ctx.arc(x, y - 44, 13, 0, TAU); ctx.fill();
  }

  function drawRock(node, cam) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (node.hp <= 0) {
      ctx.fillStyle = '#8d939e';
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 7, 0, 0, TAU);
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#7d838d';
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 4);
    ctx.lineTo(x - 12, y - 16);
    ctx.lineTo(x + 6, y - 20);
    ctx.lineTo(x + 18, y - 2);
    ctx.lineTo(x + 10, y + 6);
    ctx.lineTo(x - 10, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9aa0ab';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 16);
    ctx.lineTo(x + 6, y - 20);
    ctx.lineTo(x + 2, y - 6);
    ctx.lineTo(x - 8, y - 6);
    ctx.closePath();
    ctx.fill();
  }

  function drawBush(node, cam) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (node.hp <= 0) {
      ctx.fillStyle = '#4a6b38';
      ctx.beginPath(); ctx.arc(x, y - 4, 10, 0, TAU); ctx.fill();
      return;
    }
    ctx.fillStyle = '#3c6e2f';
    ctx.beginPath(); ctx.arc(x - 10, y - 6, 11, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 10, y - 6, 11, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 12, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e4576b';
    ctx.beginPath(); ctx.arc(x - 8, y - 12, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y - 8, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 1, y - 16, 3, 0, TAU); ctx.fill();
  }

  function drawMushroom(node, cam) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (node.hp <= 0) return;
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(x - 2, y - 8, 4, 9);
    ctx.fillStyle = '#d94545';
    ctx.beginPath(); ctx.arc(x, y - 8, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 3, y - 11, 1.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3, y - 12, 1.6, 0, TAU); ctx.fill();
  }

  function drawCampfire(b, cam, t) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#8d939e';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 16, y + Math.sin(a) * 9, 4, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 3); ctx.lineTo(x + 10, y + 3);
    ctx.moveTo(x + 10, y - 3); ctx.lineTo(x - 10, y + 3);
    ctx.stroke();
    const fl = 1 + Math.sin(t * 9 + b.flicker) * 0.15;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * fl);
    ctx.quadraticCurveTo(x + 9, y - 8, x, y + 2);
    ctx.quadraticCurveTo(x - 9, y - 8, x, y - 26 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * fl);
    ctx.quadraticCurveTo(x + 5, y - 4, x, y + 2);
    ctx.quadraticCurveTo(x - 5, y - 4, x, y - 16 * fl);
    ctx.fill();
  }

  function drawSpikes(b, cam) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#c9a227';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12 - 5, y + 6);
      ctx.lineTo(x + i * 12, y - 12);
      ctx.lineTo(x + i * 12 + 5, y + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#8a6d1a';
    ctx.fillRect(x - 18, y + 4, 36, 4);
  }

  function drawWall(b, cam) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x - 20, y - 26, 40, 28);
    ctx.fillStyle = '#a1763f';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 20 + i * 10, y - 26, 3, 28);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 22, y - 28, 44, 4);
  }

  function drawWolf(w, cam, night, playerX) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    const bob = Math.sin(w.walkT * 10) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 12, 18, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = w.hurtT > 0 ? '#8a8f9c' : '#4a4f5e';
    ctx.beginPath(); ctx.ellipse(x, y + bob * 0.4, 20, 11, 0, 0, TAU); ctx.fill();
    const dir = w.x < playerX ? -1 : 1;
    ctx.beginPath(); ctx.arc(x + dir * 18, y - 6 + bob * 0.4, 9, 0, TAU); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dir * 14, y - 12);
    ctx.lineTo(x + dir * 18, y - 20);
    ctx.lineTo(x + dir * 22, y - 11);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - dir * 16, y + 2);
    ctx.lineTo(x - dir * 30, y - 4 + bob);
    ctx.lineTo(x - dir * 28, y + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = night ? '#ffd166' : '#1d2130';
    ctx.beginPath(); ctx.arc(x + dir * 21, y - 8 + bob * 0.4, 2.2, 0, TAU); ctx.fill();
    if (w.hp < 30) {
      ctx.fillStyle = '#3a0d0d';
      ctx.fillRect(x - 14, y - 26, 28, 4);
      ctx.fillStyle = '#e05252';
      ctx.fillRect(x - 14, y - 26, 28 * (w.hp / 30), 4);
    }
  }

  function drawPlayer(state, cam, t) {
    const p = state.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const bob = p.moving ? Math.sin(p.walkT * 12) * 2 : Math.sin(t * 2) * 1;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + 14, 15, 5, 0, 0, TAU); ctx.fill();
    if (p.hurtT > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.55;
    // Cloak.
    ctx.fillStyle = '#2e6b4f';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 + bob * 0.3);
    ctx.quadraticCurveTo(x - 14, y + 2, x - 11, y + 13);
    ctx.lineTo(x + 11, y + 13);
    ctx.quadraticCurveTo(x + 14, y + 2, x, y - 26 + bob * 0.3);
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = '#245741';
    ctx.beginPath(); ctx.arc(x, y - 20 + bob * 0.3, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath(); ctx.arc(x + p.dir * 3, y - 19 + bob * 0.3, 5.5, 0, TAU); ctx.fill();
    // Lantern, swinging at the hip.
    const lx = x - p.dir * 13;
    const ly = y + 2 + Math.sin(t * 3) * 1.5;
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - p.dir * 8, y + 2); ctx.lineTo(lx, ly - 4); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(lx, ly, 4, 0, TAU); ctx.fill();
    // The axe, mid-swing.
    if (p.swing > 0) {
      const prog = 1 - p.swing / 0.32;
      const ang = -1.9 + prog * 3.2;
      const ax = x + p.dir * 10;
      const ay = y - 8;
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(ang) * 26 * p.dir, ay + Math.sin(ang) * 26);
      ctx.stroke();
      ctx.fillStyle = '#c7ccd6';
      ctx.beginPath();
      ctx.arc(ax + Math.cos(ang) * 28 * p.dir, ay + Math.sin(ang) * 28, 6, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(state, cam) {
    for (const pt of state.particles) {
      const a = 1 - pt.life / pt.maxLife;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(state, cam) {
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }

  /** Night darkness with lantern holes punched out around lights. */
  function drawNight(state, cam) {
    const dark = darknessOf(state);
    if (dark <= 0.01) return;
    lctx.clearRect(0, 0, VIEW.width, VIEW.height);
    lctx.fillStyle = `rgba(6,10,34,${dark})`;
    lctx.fillRect(0, 0, VIEW.width, VIEW.height);
    lctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    const p = state.player;
    holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: 150 + state.torches * 55 });
    for (const b of state.buildings) {
      if (b.kind === 'campfire') holes.push({ x: b.x - cam.x, y: b.y - cam.y, r: 210 });
    }
    for (const h of holes) {
      const g = lctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(h.x, h.y, h.r, 0, TAU);
      lctx.fill();
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(light, 0, 0);
    // Fireflies sparkle in the dark.
    if (state.phase === 'night') {
      for (const f of state.fireflies) {
        const a = 0.4 + 0.6 * Math.abs(Math.sin(state.time * f.speed + f.phase));
        ctx.globalAlpha = a * 0.8;
        ctx.fillStyle = '#d8f79a';
        ctx.beginPath();
        ctx.arc(f.x - cam.x, f.y - cam.y, 2, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function bar(x, y, w, h, frac, fill, label, text) {
    ctx.fillStyle = 'rgba(10,14,10,0.65)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.max(0, w * frac), h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
    if (text) {
      ctx.textAlign = 'right';
      ctx.fillText(text, x + w - 6, y + h - 4);
    }
  }

  function drawHud(state, ui) {
    const p = state.player;
    ctx.textAlign = 'left';
    bar(16, 16, 220, 18, p.hp / 100, p.hp > 30 ? '#58b368' : '#e05252', 'HP', `${Math.ceil(p.hp)}`);
    bar(16, 40, 220, 18, p.hunger / 100, p.hunger > 25 ? '#e8a13c' : '#e05252', 'FOOD', `${Math.ceil(p.hunger)}`);

    // Day dial: a sun/moon arc over the top centre.
    const cx = VIEW.width / 2;
    const frac = state.dayT / DAY_LENGTH;
    ctx.fillStyle = 'rgba(10,14,10,0.65)';
    ctx.beginPath(); ctx.arc(cx, 34, 26, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f2e6c8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, 34, 26, 0, TAU); ctx.stroke();
    const ang = Math.PI + frac * Math.PI;
    const ox = cx + Math.cos(ang) * 18;
    const oy = 34 + Math.sin(ang) * 18;
    ctx.fillStyle = state.phase === 'night' ? '#e8e6d0' : '#ffd166';
    ctx.beginPath(); ctx.arc(ox, oy, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    const phaseName = state.phase === 'day' ? 'Day' : state.phase === 'dusk' ? 'Dusk' : 'Night';
    ctx.fillText(`Day ${state.day} — ${phaseName}`, cx, 78);
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.day >= 6 ? 'Rescue at dawn!' : `${6 - state.day} day${6 - state.day === 1 ? '' : 's'} to rescue`, cx, 96);

    // Score, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.fillText(`Score ${state.score}`, VIEW.width - 16, 30);
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`Wolves slain ${state.kills}   Gathered ${state.gathered}`, VIEW.width - 16, 50);
    if (ui.muted) {
      ctx.fillStyle = '#ffb3b3';
      ctx.fillText('Muted (M)', VIEW.width - 16, 70);
    }

    // Inventory chips, bottom left.
    const items = [
      ['wood', '#a1763f', 'Wood'],
      ['stone', '#9aa0ab', 'Stone'],
      ['berry', '#e4576b', 'Berry'],
      ['mushroom', '#d94545', 'Shroom'],
      ['meal', '#e8a13c', 'Meal'],
      ['meat', '#c96f4a', 'Meat'],
      ['bandage', '#f2ead8', 'Bandage'],
    ];
    let ix = 16;
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    for (const [key, color, name] of items) {
      const count = state.inv[key] ?? 0;
      ctx.fillStyle = 'rgba(10,14,10,0.65)';
      ctx.fillRect(ix - 2, VIEW.height - 46, 74, 30);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(ix + 10, VIEW.height - 31, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = count > 0 ? '#fff' : '#8a8f98';
      ctx.textAlign = 'left';
      ctx.fillText(`${name} ${count}`, ix + 20, VIEW.height - 26);
      ix += 80;
    }

    // Crafting bar, bottom centre.
    const bw = 96;
    const total = RECIPES.length * (bw + 6);
    let bx = (VIEW.width - total) / 2 + 3;
    const by = VIEW.height - 92;
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    for (let i = 0; i < RECIPES.length; i += 1) {
      const r = RECIPES[i];
      const afford = Object.entries(r.cost).every(([k, v]) => (state.inv[k] ?? 0) >= v);
      const selected = state.selected === i;
      ctx.fillStyle = selected ? 'rgba(255,209,102,0.9)' : 'rgba(10,14,10,0.7)';
      ctx.fillRect(bx - 2, by - 2, bw + 4, 56);
      ctx.fillStyle = afford ? '#2a2118' : '#4a4038';
      ctx.fillRect(bx, by, bw, 52);
      ctx.fillStyle = selected ? '#2a2118' : '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText(`[${r.key}] ${r.name}`, bx + bw / 2, by + 16);
      ctx.fillStyle = afford ? '#fff' : '#9a8f80';
      ctx.font = '11px Trebuchet MS, sans-serif';
      ctx.fillText(Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + '), bx + bw / 2, by + 32);
      ctx.fillStyle = '#c9c2b4';
      ctx.fillText(r.place ? 'click to place' : 'craft now', bx + bw / 2, by + 46);
      ctx.font = 'bold 12px Trebuchet MS, sans-serif';
      bx += bw + 6;
    }

    if (state.messageT > 0) {
      ctx.globalAlpha = Math.min(1, state.messageT);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, 122);
      ctx.globalAlpha = 1;
    }
  }

  function drawGhost(state, ui, cam) {
    if (state.selected < 0) return;
    const recipe = RECIPES[state.selected];
    if (!recipe || !recipe.place) return;
    const wx = ui.mouseX + cam.x;
    const wy = ui.mouseY + cam.y;
    const ok = Math.hypot(wx - state.player.x, wy - state.player.y) <= 190;
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = ok ? '#a8e6a1' : '#ff7b7b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx - cam.x, wy - cam.y, 26, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.45;
    const fake = { kind: recipe.place, x: wx, y: wy, uses: 3, flicker: 0 };
    if (recipe.place === 'campfire') drawCampfire(fake, cam, state.time);
    else if (recipe.place === 'spikes') drawSpikes(fake, cam);
    else drawWall(fake, cam);
    ctx.globalAlpha = 1;
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(8,12,8,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.width / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = '20px Trebuchet MS, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 268 + i * 32));
  }

  function draw(state, screen, best, ui) {
    const cam = camera(state);
    const t = state.time;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawGround(state, cam);

    // Depth order: everything that stands on the ground, by its feet.
    const drawables = [];
    for (const node of state.nodes) drawables.push({ y: node.y, fn: () => {
      if (node.kind === 'tree') drawTree(node, cam);
      else if (node.kind === 'rock') drawRock(node, cam);
      else if (node.kind === 'bush') drawBush(node, cam);
      else drawMushroom(node, cam);
    } });
    for (const b of state.buildings) drawables.push({ y: b.y, fn: () => {
      if (b.kind === 'campfire') drawCampfire(b, cam, t);
      else if (b.kind === 'spikes') drawSpikes(b, cam);
      else drawWall(b, cam);
    } });
    for (const w of state.wolves) drawables.push({ y: w.y, fn: () => drawWolf(w, cam, state.phase === 'night', state.player.x) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state, cam, t) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    drawParticles(state, cam);
    drawFloats(state, cam);
    drawNight(state, cam);
    drawGhost(state, ui, cam);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, ui);

    if (screen === SCREEN_TITLE) {
      panel('EMBERFALL', [
        'Survive five days in the Ashen Wilds.',
        'Gather wood and stone. Eat. Build a fire before dark.',
        'When the wolves come, the fire is your only friend.',
        '',
        'WASD move   •   Space / click swing axe   •   1–7 craft & build',
        'Q eat berry   •   E eat meal   •   R bandage   •   P pause   •   M mute',
        '',
        'Press SPACE or click to begin',
      ], '#ffd166');
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '15px Trebuchet MS, sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 268 + 8 * 32);
    } else if (screen === SCREEN_PAUSED) {
      panel('Paused', ['The wilds wait for no one — except now.', 'Press P or Space to keep going.'], '#e8e6d0');
    } else if (screen === SCREEN_OVER) {
      panel('The wilds claimed you.', [
        `You survived ${state.day - 1} day${state.day - 1 === 1 ? '' : 's'} and gathered ${state.gathered} times.`,
        `Wolves slain: ${state.kills}    Score: ${state.score}    Best: ${Math.max(best, state.score)}`,
        '',
        'Press SPACE to try again.',
      ], '#ff7b7b');
    } else if (screen === SCREEN_WIN) {
      panel('Dawn breaks. You made it.', [
        'Five nights behind you — the rescue flare rises over the meadow.',
        `Score: ${state.score}    Wolves slain: ${state.kills}    Best: ${Math.max(best, state.score)}`,
        '',
        'Press SPACE to play again.',
      ], '#a8e6a1');
    }
  }

  return { draw };
}
