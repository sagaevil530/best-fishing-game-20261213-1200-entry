// Lantern Tide — the interface. It hugs the edges of the frame (top bar, bottom
// prompt, side meters) so the water stays the picture, and every number the day
// is worth — coins, catches, the log, the shop — is one glance away.

import { SPOTS, BAITS, GEAR, SPECIES, RARITY_COLOUR, VIEW } from './config.js';
import { clamp, clockLabel, dayPhase, gearTier } from './world.js';
import { drawFish } from './fish-art.js';

const { w: W, h: H } = VIEW;
const INK = '#f4ecd8';
const DIM = 'rgba(244,236,216,0.72)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(10,22,38,0.78)';
  ctx.strokeStyle = 'rgba(255,215,150,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = 600) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawTopBar(ctx, w) {
  panel(ctx, 16, 14, 588, 58);
  text(ctx, 'LANTERN TIDE', 34, 36, 25, '#ffd76a', 'left', 900);
  text(ctx, `Day ${w.day} · ${clockLabel(w.hour)} ${dayPhase(w.hour)}`, 34, 60, 15, DIM);
  // Day arc: dawn to lantern-dark, with the sun's place on it.
  const arcX = 268, arcW = 150;
  ctx.strokeStyle = 'rgba(244,236,216,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(arcX, 52); ctx.quadraticCurveTo(arcX + arcW / 2, 18, arcX + arcW, 52); ctx.stroke();
  const u = clamp((w.hour - 6) / 16, 0, 1);
  const px = arcX + arcW * u, py = 52 - Math.sin(u * Math.PI) * 24;
  ctx.fillStyle = w.hour > 20.2 ? '#e8ecff' : '#ffd76a';
  ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, `🪙 ${w.coins}`, 452, 36, 23, '#ffd76a', 'left', 800);
  text(ctx, `🐟 ${w.caught} caught · ${w.collection.size}/${SPECIES.length} species`, 452, 60, 14.5, DIM);

  // Spot tabs, top right: where you fish is a decision, shown as one.
  SPOTS.forEach((spot, i) => {
    const x = W - 16 - (3 - i) * 196;
    const active = i === w.spot;
    ctx.fillStyle = active ? 'rgba(122,74,32,0.92)' : 'rgba(10,22,38,0.72)';
    ctx.strokeStyle = active ? '#ffd76a' : 'rgba(255,215,150,0.3)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, 14, 186, 58, 14); ctx.fill(); ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, 36, 17.5, active ? '#ffe9b0' : INK, 'center', 800);
    text(ctx, i === 0 ? 'pike in the reeds' : i === 1 ? 'trout at dawn' : 'legends after dark',
         x + 93, 58, 13.5, DIM, 'center');
  });
}

function drawBaitAndGear(ctx, w) {
  panel(ctx, 16, H - 118, 330, 102);
  text(ctx, 'BAIT  (Q / E)', 32, H - 98, 13, DIM, 'left', 800);
  text(ctx, BAITS[w.bait].name, 32, H - 74, 21, '#ffe9b0', 'left', 800);
  text(ctx, BAITS[w.bait].blurb, 32, H - 50, 14.5, DIM);
  text(ctx, `${gearTier(w, 'rod').name} · ${gearTier(w, 'line').name}`, 32, H - 28, 13.5, 'rgba(168,216,255,0.9)');
}

const PROMPTS = {
  ready: 'Hold SPACE or mouse to charge your cast — release to throw',
  charging: 'Release in the gold to reach the far shelf…',
  casting: 'Away it goes…',
  waiting: 'Watch the bobber. Nibbles tease — press only when it dunks under!',
  bite: 'NOW! Press SPACE to set the hook!',
  fighting: 'Hold to reel · release through the surge · keep tension in the green',
  landed: 'Press SPACE to cast again',
  dayend: 'Press SPACE to start the next day',
};

function drawPrompt(ctx, w) {
  const label = PROMPTS[w.state];
  if (!label) return;
  ctx.font = "700 19px system-ui, sans-serif";
  const tw = ctx.measureText(label).width + 44;
  panel(ctx, (W - tw) / 2, H - 64, tw, 46, 23);
  text(ctx, label, W / 2, H - 40, 19, w.state === 'bite' ? '#ffd76a' : INK, 'center', 700);
  text(ctx, '1-3 spot · Q/E bait · B shop · L log', W - 24, H - 84, 14, DIM, 'right');
}

function drawPowerMeter(ctx, w) {
  if (w.state !== 'charging') return;
  const x = W / 2 - 260, y = H - 132, mw = 520;
  panel(ctx, x - 18, y - 34, mw + 36, 84);
  text(ctx, 'CAST POWER', W / 2, y - 16, 14, DIM, 'center', 800);
  const grad = ctx.createLinearGradient(x, 0, x + mw, 0);
  grad.addColorStop(0, '#3d9db5'); grad.addColorStop(0.62, '#7fd48a');
  grad.addColorStop(0.85, '#ffd76a'); grad.addColorStop(1, '#e8483f');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, mw, 22, 11); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, mw * w.power, 22, 11); ctx.fill();
  text(ctx, 'near shallows', x + 4, y + 38, 13, DIM);
  text(ctx, 'far shelf ✦ deep fish', x + mw * 0.72, y + 38, 13, '#ffd76a', 'center', 700);
  text(ctx, 'too much!', x + mw - 4, y + 38, 13, '#ff9a8a', 'right', 700);
}

function drawFightMeter(ctx, w) {
  if (w.state !== 'fighting' || !w.fight) return;
  const f = w.fight;
  const x = W - 332, y = 96;
  panel(ctx, x, y, 316, 216);
  text(ctx, `${f.species.name} · ${f.lengthCm} cm`, x + 18, y + 26, 19, '#ffe9b0', 'left', 800);
  text(ctx, 'LINE TENSION', x + 18, y + 58, 13, DIM, 'left', 800);
  const mx = x + 18, mw = 280;
  ctx.fillStyle = 'rgba(232,72,63,0.75)'; ctx.fillRect(mx, y + 72, mw * 0.12, 18);        // slack
  ctx.fillStyle = 'rgba(127,212,138,0.9)'; ctx.fillRect(mx + mw * 0.3, y + 72, mw * 0.5, 18); // green
  ctx.fillStyle = 'rgba(232,72,63,0.9)'; ctx.fillRect(mx + mw * 0.82, y + 72, mw * 0.18, 18); // snap
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(mx + mw * 0.12, y + 72, mw * 0.18, 18);
  const tx = mx + mw * clamp(f.tension, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, y + 64); ctx.lineTo(tx - 8, y + 50); ctx.lineTo(tx + 8, y + 50);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2, y + 64, 4, 34);
  text(ctx, 'slack', mx, y + 106, 12.5, '#ff9a8a');
  text(ctx, 'GREEN = winning', mx + mw / 2, y + 106, 12.5, '#a8e8b0', 'center', 800);
  text(ctx, 'SNAP', mx + mw, y + 106, 12.5, '#ff9a8a', 'right', 800);
  text(ctx, 'DISTANCE TO DOCK', x + 18, y + 132, 13, DIM, 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(mx, y + 144, mw, 14, 7); ctx.fill();
  ctx.fillStyle = '#7fd4d8';
  ctx.beginPath(); ctx.roundRect(mx, y + 144, mw * (1 - f.distance), 14, 7); ctx.fill();
  // The surge tell, big enough to read at a glance.
  if (f.phase === 'warn') {
    text(ctx, f.lean < 0 ? '◀ it leans… EASE OFF' : 'it leans… EASE OFF ▶', x + 158, y + 196, 19, '#ffd76a', 'center', 900);
  } else if (f.phase === 'surge') {
    text(ctx, 'SURGE! Let it run!', x + 158, y + 196, 21, '#ff9a8a', 'center', 900);
  } else {
    text(ctx, 'Calm — wind it in!', x + 158, y + 196, 18, '#a8e8b0', 'center', 800);
  }
}

function drawBanner(ctx, w) {
  if (!w.banner || w.t > w.banner.until || w.state === 'landed' || w.overlay) return;
  const remain = w.banner.until - w.t;
  ctx.save();
  ctx.globalAlpha = clamp(remain / 0.5, 0, 1);
  ctx.font = "800 30px system-ui, sans-serif";
  const tw = Math.max(ctx.measureText(w.banner.title).width, 420) + 56;
  panel(ctx, (W - tw) / 2, 92, tw, 78);
  text(ctx, w.banner.title, W / 2, 120, 30, '#ffe9b0', 'center', 800);
  text(ctx, w.banner.sub, W / 2, 150, 15.5, DIM, 'center');
  ctx.restore();
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(6,14,28,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 118, 800, 400, 22);
  text(ctx, 'LANTERN TIDE', W / 2, 182, 62, '#ffd76a', 'center', 900);
  text(ctx, 'One dock, three waters, and whatever feeds after dark.', W / 2, 228, 20, INK, 'center');
  const lines = [
    '🎣  Hold & release SPACE to cast — farther reaches deeper, rarer fish',
    '👀  Nibbles tease. Press only when the bobber dunks under',
    '🌀  Read the surge: reel in the calm, ease off in the run, stay in the green',
    '🗺️  Spots, hours and bait decide who bites — dawn trout, midnight legends',
    '🪙  Sell the day at the tackle shop (B) · admire it in the log (L)',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2 - 330, 282 + i * 40, 18.5, INK));
  const pulse = 0.75 + Math.sin(w.t * 4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE to fish the golden hour', W / 2, 492, 23, '#ffd76a', 'center', 900);
  ctx.restore();
}

function drawLandedCard(ctx, w) {
  if (w.state !== 'landed' || !w.landed) return;
  const e = w.landed, sp = e.species;
  const x = W / 2 - 300, y = 104;
  panel(ctx, x, y, 600, 356, 20);
  text(ctx, e.isNew ? '✦ NEW SPECIES ✦' : 'CAUGHT!', W / 2, y + 38, 21, RARITY_COLOUR[sp.rarity], 'center', 900);
  // The fish itself, big, still dripping.
  const bob = Math.sin(w.t * 5) * 5;
  drawFish(ctx, sp, W / 2 - 16, y + 142 + bob, 300, 1, w.t, { struggle: true, tilt: Math.sin(w.t * 6) * 0.06 });
  text(ctx, sp.name, W / 2, y + 240, 38, '#ffe9b0', 'center', 900);
  text(ctx, `${sp.latin} · ${sp.rarity}`, W / 2, y + 272, 16, DIM, 'center', 600);
  text(ctx, `${e.lengthCm} cm · ${e.weightKg.toFixed(2)} kg · +${e.coins} 🪙`, W / 2, y + 306, 23, INK, 'center', 800);
  text(ctx, `Catch #${w.caught} · ${w.collection.size}/${SPECIES.length} species in the log`, W / 2, y + 336, 15, DIM, 'center');
}

function drawShop(ctx, w) {
  ctx.fillStyle = 'rgba(6,14,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 96, 860, 500, 20);
  text(ctx, '🧰  TACKLE SHOP', W / 2, 142, 36, '#ffd76a', 'center', 900);
  text(ctx, `You have 🪙 ${w.coins} — gear changes the cast, the fight and what you can hold`, W / 2, 180, 17, DIM, 'center');
  GEAR.forEach((gear, row) => {
    const y = 232 + row * 104;
    const tier = w.gear[gear.id];
    const next = gear.tiers[tier + 1];
    panel(ctx, W / 2 - 390, y, 780, 88, 14);
    text(ctx, `${row + 1}`, W / 2 - 352, y + 44, 26, '#ffd76a', 'center', 900);
    text(ctx, `${gear.name}: ${gear.tiers[tier].name}`, W / 2 - 316, y + 30, 21, INK, 'left', 800);
    text(ctx, gear.tiers[tier].note, W / 2 - 316, y + 60, 15, DIM);
    // Tier pips.
    gear.tiers.forEach((_, i) => {
      ctx.fillStyle = i <= tier ? '#ffd76a' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(W / 2 + 150 + i * 26, y + 44, 8, 0, Math.PI * 2); ctx.fill();
    });
    if (next) {
      const afford = w.coins >= next.cost;
      text(ctx, `→ ${next.name}`, W / 2 + 238, y + 30, 17, afford ? '#a8e8b0' : DIM, 'left', 800);
      text(ctx, `🪙 ${next.cost} · ${next.note}`, W / 2 + 238, y + 60, 13.5, afford ? DIM : '#ff9a8a');
    } else {
      text(ctx, '★ finest on the lake', W / 2 + 238, y + 44, 16, '#ffd76a', 'left', 800);
    }
  });
  text(ctx, 'Press 1-3 to buy · B or SPACE to close', W / 2, 568, 16, DIM, 'center');
}

function drawLog(ctx, w) {
  ctx.fillStyle = 'rgba(6,14,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 460, 76, 920, 548, 20);
  const dayCoins = w.dayCatch.reduce((s, e) => s + e.coins, 0);
  text(ctx, '📖  CATCH LOG', W / 2, 118, 34, '#ffd76a', 'center', 900);
  text(ctx, `Day ${w.day}: ${w.dayCatch.length} fish worth 🪙 ${dayCoins} · all-time ${w.caught} caught, best ${w.bestLength} cm, ${w.escaped} escaped`,
       W / 2, 152, 16.5, DIM, 'center');
  // Species collection strip: silhouettes still to find.
  SPECIES.forEach((sp, i) => {
    const x = W / 2 - 392 + i * 112, y = 212;
    const found = w.collection.has(sp.id);
    panel(ctx, x - 50, y - 42, 100, 92, 12);
    drawFish(ctx, sp, x, y - 8, 76, 1, w.t, { alpha: found ? 1 : 0.16 });
    text(ctx, found ? sp.name.replace(' ', '\n') : '? ? ?', x, y + 30, 11.5, found ? INK : DIM, 'center', 700);
  });
  if (!w.log.length) {
    text(ctx, 'Nothing yet — the first cast is waiting.', W / 2, 330, 19, DIM, 'center');
  } else {
    w.log.slice(0, 7).forEach((e, i) => {
      const y = 306 + i * 40;
      drawFish(ctx, e.species, W / 2 - 386, y, 64, 1, w.t + i);
      text(ctx, e.species.name, W / 2 - 336, y, 18, RARITY_COLOUR[e.species.rarity], 'left', 800);
      text(ctx, `${e.lengthCm} cm · ${e.weightKg.toFixed(2)} kg`, W / 2 - 96, y, 16, INK);
      text(ctx, `${e.spot} · day ${e.day} ${clockLabel(e.hour)}`, W / 2 + 116, y, 15, DIM);
      text(ctx, `+${e.coins} 🪙`, W / 2 + 392, y, 17, '#ffd76a', 'right', 800);
    });
  }
  text(ctx, 'L or SPACE to close', W / 2, 598, 15, DIM, 'center');
}

function drawDayEnd(ctx, w) {
  ctx.fillStyle = 'rgba(4,10,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  const dayCoins = w.dayCatch.reduce((s, e) => s + e.coins, 0);
  const best = w.dayCatch.reduce((b, e) => (!b || e.lengthCm > b.lengthCm ? e : b), null);
  panel(ctx, W / 2 - 380, 110, 760, 452, 20);
  text(ctx, `🌙  DAY ${w.day} WEIGHED`, W / 2, 164, 40, '#ffd76a', 'center', 900);
  text(ctx, `${w.dayCatch.length} fish · 🪙 ${dayCoins} earned · ${w.collection.size}/${SPECIES.length} species known`,
       W / 2, 210, 19, INK, 'center', 700);
  if (best) {
    drawFish(ctx, best.species, W / 2, 300, 300, 1, w.t);
    text(ctx, `Best of the day: ${best.species.name}, ${best.lengthCm} cm`, W / 2, 372, 21, '#ffe9b0', 'center', 800);
  } else {
    text(ctx, 'An empty creel. The lake keeps its secrets another day.', W / 2, 300, 19, DIM, 'center');
  }
  w.dayCatch.slice(0, 4).forEach((e, i) => {
    text(ctx, `${e.species.name} — ${e.lengthCm} cm — +${e.coins} 🪙`, W / 2, 414 + i * 30, 16.5, DIM, 'center');
  });
  text(ctx, 'Press SPACE for first light', W / 2, 532, 19, '#ffd76a', 'center', 800);
}

export function drawHud(ctx, w) {
  if (w.state === 'title') { drawTitle(ctx, w); return; }
  drawTopBar(ctx, w);
  drawBaitAndGear(ctx, w);
  drawBanner(ctx, w);
  drawPowerMeter(ctx, w);
  drawFightMeter(ctx, w);
  drawLandedCard(ctx, w);
  if (w.state === 'dayend') drawDayEnd(ctx, w);
  if (w.overlay === 'shop') drawShop(ctx, w);
  if (w.overlay === 'log') drawLog(ctx, w);
  if (!w.overlay && w.state !== 'dayend') drawPrompt(ctx, w);
}
