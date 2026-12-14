// Lantern Tide — painting the lake. Layered sky that follows the hour, far hills,
// a pine shore, the dock and angler, then a cutaway of the water so the fish,
// the line and the fight are always readable in the frame.

import { SPOTS, VIEW } from './config.js';
import { clamp, lerp, depthToY } from './world.js';
import { drawFish } from './fish-art.js';

const { w: W, h: H, surfaceY: SURF, bedY: BED, dockX: DOCK } = VIEW;

// Sky palettes keyed by hour: dawn, midday, golden hour, lantern dark.
const SKY = [
  { hour: 6,  top: '#3a5a8c', mid: '#e8a06a', low: '#ffd9a3', sun: '#fff0c0', water: '#3d8a9e', deep: '#14425e' },
  { hour: 11, top: '#4a90c4', mid: '#9fd0e8', low: '#e8f4f0', sun: '#fffbe8', water: '#3f9db5', deep: '#17506e' },
  { hour: 17.5, top: '#2e5a8a', mid: '#e8906a', low: '#ffd9a3', sun: '#ffe9a8', water: '#3d8a9e', deep: '#14425e' },
  { hour: 20.2, top: '#1c2c54', mid: '#a85a6e', low: '#f2995c', sun: '#ffb060', water: '#2a6a86', deep: '#0c2c48' },
  { hour: 22, top: '#0c1830', mid: '#24365e', low: '#5a4a6e', sun: '#e8ecff', water: '#1c4a66', deep: '#06182c' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, u) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`;
}
export function skyAt(hour) {
  let i = 0;
  while (i < SKY.length - 2 && hour > SKY[i + 1].hour) i++;
  const a = SKY[i], b = SKY[i + 1];
  const u = clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'water', 'deep']) out[k] = mix(a[k], b[k], u);
  return out;
}

function ridge(ctx, baseY, amp, seed, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, SURF);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed) * amp + Math.sin(x * 0.011 + seed * 2) * amp * 0.4);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURF);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (26 - i * 6) * s, top = y - (18 + i * 15) * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, top + 18 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + wdt / 2, top + 18 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawSky(ctx, w, sky) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURF);
  grad.addColorStop(0, sky.top); grad.addColorStop(0.62, sky.mid); grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURF + 2);
  // Sun (or moon after dark) travels the sky with the hour.
  const u = clamp((w.hour - 6) / 16, 0, 1);
  const sunX = lerp(180, 1120, u), sunY = SURF - 40 - Math.sin(u * Math.PI) * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, sky.sun); glow.addColorStop(0.25, 'rgba(255,220,150,0.45)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, w.hour > 20.6 ? 21 : 30, 0, Math.PI * 2); ctx.fill();
  if (w.hour > 20.6) { // crescent bite
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(sunX + 11, sunY - 6, 18, 0, Math.PI * 2); ctx.fill();
  }
  if (w.hour > 19.4) { // early stars
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % W, y = (i * 97) % 190;
      ctx.globalAlpha = 0.25 + ((i * 31) % 10) / 14;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Slow clouds, lit from underneath.
  ctx.fillStyle = 'rgba(255,240,225,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + w.t * (4 + i)) % (W + 260)) - 130;
    const cy = 52 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ridge(ctx, 252, 96, 1.7, 'rgba(38,58,92,0.55)');
  ridge(ctx, 282, 62, 4.2, 'rgba(26,46,66,0.8)');
  for (let i = 0; i < 26; i++) {
    const x = 300 + i * 40 + ((i * 53) % 17);
    pine(ctx, x, SURF + 2, 0.7 + ((i * 29) % 10) / 16, 'rgba(18,38,44,0.92)');
  }
  // Birds heading home at dusk.
  ctx.strokeStyle = 'rgba(20,30,50,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((w.t * 22 + i * 90) % (W + 200)) - 100;
    const by = 84 + i * 16 + Math.sin(w.t * 2 + i) * 5;
    const flap = Math.sin(w.t * 7 + i * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, w, sky) {
  const grad = ctx.createLinearGradient(0, SURF, 0, H);
  grad.addColorStop(0, sky.water); grad.addColorStop(0.45, mix('#2a6a86', '#0c2c48', 0.5)); grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURF, W, H - SURF);
  // Sun glitter path on the surface.
  const u = clamp((w.hour - 6) / 16, 0, 1);
  const sunX = lerp(180, 1120, u);
  for (let i = 0; i < 30; i++) {
    const y = SURF + 6 + i * 9;
    const spread = 30 + i * 4.4;
    const x = sunX + Math.sin(i * 12.9 + w.t * 1.6) * spread;
    ctx.fillStyle = `rgba(255,225,160,${0.26 - i * 0.007})`;
    ctx.fillRect(x - 12 - i * 0.5, y, 24 + i, 2.2);
  }
  // God rays slanting down.
  ctx.save();
  ctx.globalAlpha = w.hour > 20 ? 0.035 : 0.075;
  ctx.fillStyle = '#ffeec0';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(w.t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, SURF); ctx.lineTo(x + 44, SURF); ctx.lineTo(x + 150, BED); ctx.lineTo(x + 60, BED);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Surface line with a living wave.
  ctx.strokeStyle = 'rgba(230,250,255,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = SURF + Math.sin(x * 0.03 + w.t * 2.1) * 2.2 + Math.sin(x * 0.008 - w.t) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Lake bed, stones and weed.
  ctx.fillStyle = SPOTS[w.spot].bed;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, BED + Math.sin(x * 0.01 + w.spot * 3) * 12);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 22; i++) {
    const x = 330 + ((i * 211) % 920), y = BED + 8 + ((i * 37) % 18);
    ctx.fillStyle = i % 3 ? 'rgba(90,110,118,0.8)' : 'rgba(64,84,92,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, 16 + (i % 5) * 7, 8 + (i % 3) * 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,150,110,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    const x = 340 + ((i * 167) % 910);
    const sway = Math.sin(w.t * 1.3 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.moveTo(x, BED + 16);
    ctx.quadraticCurveTo(x + sway * 0.4, BED - 34, x + sway, BED - 62 - (i % 4) * 13);
    ctx.stroke();
  }
}

function drawSpotFeature(ctx, w) {
  if (w.spot === 0) {
    // Reed beds the pike hide in.
    for (const baseX of [560, 860, 1130]) {
      for (let i = 0; i < 9; i++) {
        const x = baseX + (i - 4) * 13;
        const sway = Math.sin(w.t * 1.1 + i) * 5;
        ctx.strokeStyle = i % 2 ? '#4a7d4e' : '#5d9457';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, BED - 6);
        ctx.quadraticCurveTo(x + sway * 0.5, SURF + 60, x + sway, SURF - 66 - (i % 3) * 18);
        ctx.stroke();
        ctx.fillStyle = '#7a5230';
        ctx.beginPath(); ctx.ellipse(x + sway, SURF - 78 - (i % 3) * 18, 4.5, 15, sway * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (w.spot === 1) {
    // The sunken arch, trout holding in its shadow.
    ctx.strokeStyle = 'rgba(96,116,128,0.95)';
    ctx.lineWidth = 30;
    ctx.beginPath(); ctx.arc(880, BED + 6, 168, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(130,152,164,0.9)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(880, BED + 6, 184, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < 7; i++) { // voussoir joints
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.strokeStyle = 'rgba(40,58,70,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(880 + Math.cos(a) * 152, BED + 6 + Math.sin(a) * 152);
      ctx.lineTo(880 + Math.cos(a) * 186, BED + 6 + Math.sin(a) * 186);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,130,96,0.8)';
    for (let i = 0; i < 12; i++) {
      const a = Math.PI + (i / 11) * Math.PI;
      ctx.beginPath();
      ctx.ellipse(880 + Math.cos(a) * 186, BED + 2 + Math.sin(a) * 186, 13, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Lanterns on posts marching into the deep, reflections trembling.
    for (let i = 0; i < 4; i++) {
      const x = 620 + i * 190, top = SURF - 92 - i * 8;
      ctx.fillStyle = '#3a2c22';
      ctx.fillRect(x - 3, top + 16, 6, SURF - top + 60);
      const flicker = 0.85 + Math.sin(w.t * 9 + i * 2.4) * 0.15;
      const glow = ctx.createRadialGradient(x, top, 2, x, top, 64 * flicker);
      glow.addColorStop(0, 'rgba(255,205,110,0.95)');
      glow.addColorStop(0.3, 'rgba(255,170,80,0.4)');
      glow.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 70, top - 70, 140, 140);
      ctx.fillStyle = '#2c2118';
      ctx.fillRect(x - 11, top - 15, 22, 30);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(x - 7, top - 10, 14, 20);
      ctx.fillStyle = 'rgba(255,190,100,0.35)';
      for (let j = 0; j < 7; j++) {
        ctx.fillRect(x - 9 + Math.sin(w.t * 3 + j * 2 + i) * 6, SURF + 8 + j * 13, 18 - j * 1.4, 3);
      }
    }
  }
}

function drawDockAndAngler(ctx, w) {
  // Shore bank and dock planks.
  ctx.fillStyle = '#2c4638';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, SURF - 26); ctx.quadraticCurveTo(150, SURF - 8, 300, SURF + 30);
  ctx.quadraticCurveTo(240, 520, 210, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 7; i++) pine(ctx, 24 + i * 30, SURF - 22 - (i % 3) * 8, 1.15, '#16302c');
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(70, SURF - 34, 300, 13);
  ctx.fillStyle = '#86633f';
  for (let x = 76; x < 364; x += 34) ctx.fillRect(x, SURF - 34, 29, 13);
  ctx.fillStyle = '#543d28';
  for (const x of [104, 210, 332]) ctx.fillRect(x, SURF - 22, 13, 150);
  // Tackle crate, bucket and the day's lantern.
  ctx.fillStyle = '#8a5c34'; ctx.fillRect(96, SURF - 66, 52, 32);
  ctx.fillStyle = '#a87344'; ctx.fillRect(96, SURF - 66, 52, 8);
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath(); ctx.moveTo(162, SURF - 34); ctx.lineTo(170, SURF - 62); ctx.lineTo(196, SURF - 62); ctx.lineTo(204, SURF - 34); ctx.closePath(); ctx.fill();
  const flicker = 0.9 + Math.sin(w.t * 8) * 0.1;
  const glow = ctx.createRadialGradient(128, SURF - 92, 2, 128, SURF - 92, 58 * flicker);
  glow.addColorStop(0, 'rgba(255,205,110,0.9)'); glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(64, SURF - 156, 128, 128);
  ctx.fillStyle = '#2c2118'; ctx.fillRect(118, SURF - 108, 20, 28);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(122, SURF - 103, 12, 18);

  // The angler: mustard coat, teal scarf, leaning into the cast or the fight.
  const ax = DOCK, ay = SURF - 34;
  const lean = w.state === 'charging' ? -w.power * 0.16
    : w.state === 'fighting' ? 0.1 + (w.fight ? w.fight.tension * 0.14 : 0)
    : w.state === 'bite' ? 0.22 : Math.sin(w.t * 1.4) * 0.02;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean);
  ctx.fillStyle = '#33404f';                                    // legs and boots
  ctx.fillRect(-13, -52, 11, 52); ctx.fillRect(4, -52, 11, 52);
  ctx.fillStyle = '#22282e';
  ctx.fillRect(-16, -8, 17, 8); ctx.fillRect(3, -8, 19, 8);
  ctx.fillStyle = '#d9a441';                                    // coat
  ctx.beginPath();
  ctx.moveTo(-19, -118); ctx.quadraticCurveTo(0, -128, 19, -118);
  ctx.lineTo(23, -46); ctx.quadraticCurveTo(0, -38, -23, -46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9822e'; ctx.fillRect(-3, -118, 6, 74);
  ctx.fillStyle = '#2e7d86';                                    // scarf, tail in the breeze
  ctx.fillRect(-13, -126, 26, 11);
  ctx.beginPath();
  ctx.moveTo(-12, -118);
  ctx.quadraticCurveTo(-34 - Math.sin(w.t * 3) * 5, -102, -30 - Math.sin(w.t * 3 + 1) * 6, -80);
  ctx.lineTo(-16, -84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48c';                                    // head
  ctx.beginPath(); ctx.arc(2, -140, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3d28';                                    // hair and flat cap
  ctx.beginPath(); ctx.arc(0, -146, 15, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillRect(-15, -152, 34, 7);
  ctx.fillRect(12, -147, 16, 4);
  ctx.fillStyle = '#20303c';
  ctx.beginPath(); ctx.arc(11, -140, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod grip.
  const grip = rodGrip(w);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -108); ctx.lineTo(grip.x - ax - 16, grip.y - ay + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(grip.x - ax - 4, grip.y - ay + 22); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x - ax - 14, grip.y - ay + 13, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - ax - 2, grip.y - ay + 23, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawRod(ctx, w);
}

// Rod tip bends with charge power and fight tension — the line's story in one curve.
export function rodTip(w) {
  const bend = w.state === 'charging' ? w.power * 46
    : w.state === 'fighting' && w.fight ? 18 + w.fight.tension * 58
    : w.state === 'bite' ? 52 : 10 + Math.sin(w.t * 1.4) * 3;
  return { x: DOCK + 168 - bend * 0.55, y: 148 + bend };
}
function rodGrip(w) { return { x: DOCK + 34, y: SURF - 118 }; }

function drawRod(ctx, w) {
  const grip = rodGrip(w), tip = rodTip(w);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 30); ctx.lineTo(grip.x + 16, grip.y - 6); ctx.stroke();
  ctx.strokeStyle = w.gear.rod === 2 ? '#7a4a8a' : w.gear.rod === 1 ? '#8a6a3d' : '#6e5230';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(grip.x + 10, grip.y - 2);
  ctx.quadraticCurveTo(DOCK + 118, 168, tip.x, tip.y);
  ctx.stroke();
  // Reel spool that spins while winding.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c10';
  const spin = w.state === 'fighting' ? w.t * 9 : 0.6;
  ctx.beginPath(); ctx.arc(grip.x + 2 + Math.cos(spin) * 7, grip.y + 16 + Math.sin(spin) * 7, 3.4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, w) {
  const tip = rodTip(w);
  let end = null;
  if (w.state === 'casting' && w.flight) {
    const u = w.flight.u;
    end = {
      x: lerp(w.flight.fromX, w.flight.toX, u),
      y: lerp(w.flight.fromY, w.flight.toY, u) - Math.sin(u * Math.PI) * 150,
    };
  } else if (w.bobber) {
    end = { x: w.bobber.x, y: SURF - 4 + w.bobber.dip * 16 + Math.sin(w.t * 2.4) * 2 };
  } else if (w.state === 'fighting' && w.fight) {
    end = { x: w.fight.fishX - 30, y: w.fight.fishY - 6 };
  }
  if (!end) { // idle line dangles from the tip with the bait
    const sway = Math.sin(w.t * 1.8) * 8;
    ctx.strokeStyle = 'rgba(240,248,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14 + sway, tip.y + 62, tip.x + 6 + sway, tip.y + 104);
    ctx.stroke();
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(tip.x + 6 + sway, tip.y + 108, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath(); ctx.arc(tip.x + 6 + sway, tip.y + 104, 6, Math.PI, 0); ctx.fill();
    return;
  }
  const tension = w.state === 'fighting' && w.fight ? w.fight.tension : 0.25;
  const sag = (1 - tension) * 54;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.min(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (w.bobber && w.state !== 'fighting') {
    // Red-and-white bobber; a bite dunks it under with a ring.
    ctx.fillStyle = '#e8483f';
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath(); ctx.arc(end.x, end.y - 2, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.strokeStyle = '#20303c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(end.x, end.y - 8); ctx.lineTo(end.x, end.y - 20); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(end.x, end.y - 22, 3.4, 0, Math.PI * 2); ctx.fill();
    // Leader down to the bait, where the interested fish hovers.
    ctx.strokeStyle = 'rgba(240,248,255,0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(end.x, end.y + 6); ctx.lineTo(end.x + Math.sin(w.t * 2) * 5, end.y + 52); ctx.stroke();
  }
  if (w.state === 'bite') {
    // The bite reads in the frame: a starburst and a shout.
    ctx.save();
    ctx.translate(end.x, end.y - 56);
    ctx.rotate(Math.sin(w.t * 22) * 0.12);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = i % 2 ? 17 : 30;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a2d12';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
    ctx.restore();
  }
}

export function drawScene(ctx, w) {
  const sky = skyAt(w.hour);
  ctx.save();
  if (w.shake > 0) ctx.translate(Math.sin(w.t * 70) * w.shake, Math.cos(w.t * 61) * w.shake * 0.6);
  drawSky(ctx, w, sky);
  drawWater(ctx, w, sky);
  drawSpotFeature(ctx, w);

  // Ambient fish, dimmer with depth.
  for (const f of w.ambient) {
    drawFish(ctx, f.species, f.x, depthToY(f.depth) + Math.sin(w.t * 1.6 + f.phase) * 7,
             f.len, f.dir, w.t, { phase: f.phase, alpha: 0.82 });
  }
  // The fish deciding about your bait, close under the bobber.
  if ((w.state === 'waiting' || w.state === 'bite') && w.wait) {
    const dir = w.bobber && w.wait.fishX < w.bobber.x ? 1 : -1;
    drawFish(ctx, w.wait.species, w.wait.fishX, w.wait.fishY, 92 + w.wait.species.fight * 34,
             dir, w.t, { struggle: w.state === 'bite' });
  }
  // The hooked fish, thrashing against the line.
  if (w.state === 'fighting' && w.fight) {
    const f = w.fight;
    drawFish(ctx, f.species, f.fishX, f.fishY, 104 + f.species.fight * 40 + f.sizeU * 30,
             -1, w.t, { struggle: true, tilt: Math.sin(w.t * 9) * 0.14 });
  }
  // Bubbles, ripples, splash droplets.
  ctx.strokeStyle = 'rgba(220,245,255,0.6)';
  for (const b of w.bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); }
  for (const r of w.ripples) {
    const u = (w.t - r.born) / 1.6;
    ctx.strokeStyle = `rgba(230,250,255,${0.55 * (1 - u)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, SURF + 3, (10 + u * 58) * r.scale, (3 + u * 13) * r.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,250,255,0.92)';
  for (const p of w.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }

  drawDockAndAngler(ctx, w);
  drawLineAndBobber(ctx, w);
  ctx.restore();

  if (w.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${w.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Gentle vignette keeps the eye on the water.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(4,10,20,0)');
  vig.addColorStop(1, 'rgba(4,10,20,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
