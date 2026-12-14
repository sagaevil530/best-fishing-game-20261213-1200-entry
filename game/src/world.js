// Lantern Tide — the simulation. One state machine carries the whole loop:
// title -> ready -> charging -> casting -> waiting -> bite -> fighting -> landed,
// with the tackle shop, the catch log and the end-of-day weighing as overlays.
// The fight is read, not mashed: the fish telegraphs its surges, and the angler
// feathers the reel to keep tension in the green.

import { SPECIES, SPOTS, BAITS, GEAR, DAY_START_HOUR, DAY_END_HOUR, HOURS_PER_CAST, VIEW } from './config.js';
import { sfx } from './audio.js';

export function createWorld(rng) {
  const w = {
    rng, t: 0, state: 'title', overlay: null, // overlay: 'shop' | 'log' | null
    day: 1, hour: DAY_START_HOUR + 10.6,      // first frame is golden hour, the lake at its best
    spot: 1, bait: 1, gear: { rod: 0, line: 0, reel: 0 },
    coins: 35, casts: 0, caught: 0, escaped: 0,
    log: [], collection: new Set(), dayCatch: [], bestLength: 0,
    power: 0, powerDir: 1, bobber: null, flight: null,
    wait: null, fight: null, landed: null, banner: null,
    ambient: [], particles: [], ripples: [], bubbles: [],
    shake: 0, flash: 0, shopRow: 0,
  };
  seedAmbient(w);
  return w;
}

function seedAmbient(w) {
  w.ambient = [];
  const here = SPECIES.filter(s => s.spots.includes(w.spot));
  for (let i = 0; i < 9; i++) {
    const sp = here[i % here.length];
    w.ambient.push({
      species: sp, x: w.rng.range(360, 1220), depth: clamp(sp.depth + w.rng.range(-0.14, 0.14), 0.06, 0.95),
      len: w.rng.range(46, 96) * (0.6 + sp.fight * 0.35), dir: w.rng.chance(0.5) ? 1 : -1,
      speed: w.rng.range(14, 34), phase: w.rng.range(0, 9),
    });
  }
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export function depthToY(depth) { return VIEW.surfaceY + 26 + depth * (VIEW.bedY - VIEW.surfaceY - 70); }
export function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function dayPhase(hour) {
  if (hour < 8) return 'Dawn';
  if (hour < 11) return 'Morning';
  if (hour < 15) return 'Midday';
  if (hour < 18) return 'Afternoon';
  if (hour < 20.2) return 'Golden hour';
  return 'Lantern dark';
}

function banner(w, title, sub, seconds = 2.6) { w.banner = { title, sub, until: w.t + seconds }; }

export function gearTier(w, id) { return GEAR.find(g => g.id === id).tiers[w.gear[id]]; }

// ---- choosing who bites -----------------------------------------------------
// Spot, hour, bait and cast distance all vote. A far cast in the dark with a
// glow grub is a different lake from a short cast at noon with crumbs.
function pickSpecies(w, castU) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(w.spot)) continue;
    let weight = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 16 : sp.rarity === 'rare' ? 7 : 2.2;
    const inHours = w.hour >= sp.hours[0] && w.hour <= sp.hours[1];
    weight *= inHours ? 1.6 : 0.12;                              // feeding windows matter
    if (BAITS[w.bait].loves.includes(sp.id)) weight *= 2.6;      // bait matters
    weight *= 0.35 + castU * (0.4 + sp.depth * 1.5);             // far casts reach deep fish
    if (castU < 0.3 && sp.depth > 0.7) weight *= 0.15;           // short casts stay shallow
    pool.push({ sp, weight });
  }
  let total = pool.reduce((s, p) => s + p.weight, 0);
  let roll = w.rng.next() * total;
  for (const p of pool) { roll -= p.weight; if (roll <= 0) return p.sp; }
  return pool[pool.length - 1].sp;
}

// ---- player actions ---------------------------------------------------------
export function pressAction(w) {
  if (w.overlay) { closeOverlay(w); return; }
  switch (w.state) {
    case 'title': w.state = 'ready'; sfx.uiMove(); break;
    case 'ready': w.state = 'charging'; w.power = 0; w.powerDir = 1; break;
    case 'waiting': reelInEarly(w); break;
    case 'bite': hookFish(w); break;
    case 'landed': finishLanded(w); break;
    case 'dayend': nextDay(w); break;
  }
}

export function releaseAction(w) {
  if (w.state === 'charging') castLine(w);
}

export function chooseSpot(w, i) {
  if (w.state !== 'ready' && w.state !== 'title') return;
  if (i === w.spot) return;
  w.spot = i; w.hour += 0.25; seedAmbient(w); sfx.uiMove();
  banner(w, SPOTS[i].name, SPOTS[i].blurb, 3.2);
}

export function cycleBait(w, step) {
  if (w.state !== 'ready' && w.state !== 'title') return;
  w.bait = (w.bait + step + BAITS.length) % BAITS.length;
  sfx.uiMove();
  banner(w, BAITS[w.bait].name, BAITS[w.bait].blurb, 2.2);
}

export function toggleOverlay(w, name) {
  if (w.state !== 'ready' && w.state !== 'title') return;
  w.overlay = w.overlay === name ? null : name;
  sfx.uiMove();
}
function closeOverlay(w) { w.overlay = null; sfx.uiMove(); }

export function buyGear(w, row) {
  const gear = GEAR[row];
  const next = gear.tiers[w.gear[gear.id] + 1];
  if (!next) { banner(w, gear.name, 'Already the finest on the lake.', 1.8); return; }
  if (w.coins < next.cost) { banner(w, 'Not enough coins', `${next.name} costs ${next.cost} — the log shows what the day has earned.`, 2.2); return; }
  w.coins -= next.cost;
  w.gear[gear.id] += 1;
  sfx.coin();
  banner(w, next.name, next.note, 2.4);
}

// ---- the cast ---------------------------------------------------------------
function castLine(w) {
  const rod = gearTier(w, 'rod');
  const castU = clamp(w.power * SPOTS[w.spot].cast * rod.power, 0.05, 1.12);
  const targetX = clamp(VIEW.dockX + 170 + castU * 740, 430, 1228);
  w.flight = { u: 0, fromX: VIEW.dockX + 96, fromY: 196, toX: targetX, toY: VIEW.surfaceY, castU, power: w.power };
  w.state = 'casting';
  w.casts += 1;
  w.hour += HOURS_PER_CAST * 0.4;
  sfx.castWhoosh();
}

function landBobber(w) {
  const { toX, castU, power } = w.flight;
  w.bobber = { x: toX, y: VIEW.surfaceY, dip: 0 };
  w.flight = null;
  ripple(w, toX, 1);
  splash(w, toX, VIEW.surfaceY, power > 0.92 ? 26 : 12);
  sfx.bobberPlip();
  const species = pickSpecies(w, clamp(castU, 0, 1));
  const scare = power > 0.92 ? 2.4 : 0;             // an overpowered cast spooks the water
  const biteIn = (w.rng.range(2.6, 5.6) / BAITS[w.bait].biteSpeed) + scare;
  w.wait = {
    species, castU, biteAt: w.t + biteIn, nibbles: 0,
    nextNibble: w.t + biteIn * w.rng.range(0.3, 0.55),
    fishX: clamp(toX + w.rng.range(180, 320) * (w.rng.chance(0.5) ? 1 : -1), 380, 1230),
    fishY: depthToY(species.depth),
  };
  w.state = 'waiting';
  if (scare) banner(w, 'Too much arm!', 'The splash scares the shallows — bites will be slow.', 2.2);
}

function reelInEarly(w) {
  w.state = 'ready'; w.bobber = null; w.wait = null;
  banner(w, 'Reeled in', 'No bite yet. Cast again, or change spot, bait or hour.', 2);
}

function startBite(w) {
  w.state = 'bite';
  w.biteUntil = w.t + (w.wait.species.rarity === 'legendary' ? 0.7 : 0.95);
  w.bobber.dip = 1;
  splash(w, w.bobber.x, VIEW.surfaceY, 30);
  ripple(w, w.bobber.x, 2.2);
  w.shake = Math.max(w.shake, 3);
  sfx.bite();
}

function missBite(w, why) {
  w.escaped += 1;
  w.state = 'ready'; w.bobber = null; w.wait = null;
  w.hour += HOURS_PER_CAST * 0.6;
  sfx.escape();
  banner(w, why, 'Watch the bobber: nibbles tease, a real bite dunks it under.', 2.8);
  checkDayEnd(w);
}

function hookFish(w) {
  const sp = w.wait.species;
  const sizeU = Math.pow(w.rng.next(), 1.4);                    // big ones are rare
  const lengthCm = Math.round(lerp(sp.len[0], sp.len[1], sizeU));
  w.fight = {
    species: sp, lengthCm, sizeU,
    distance: clamp(0.45 + w.wait.castU * 0.55, 0.45, 1),       // 1 = far, 0 = at the dock
    tension: 0.45, stamina: sp.fight * (0.75 + sizeU * 0.7),
    phase: 'calm', phaseUntil: w.t + w.rng.range(1.2, 2.2), lean: 1,
    slackTime: 0, strainTime: 0, fishX: w.bobber.x, fishY: depthToY(sp.depth),
    surgeWarned: false,
  };
  w.state = 'fighting';
  w.flash = 0.35;
  sfx.hookSet();
  banner(w, `${sp.name} on!`, 'Hold to reel. Ease off when it surges — keep tension in the green.', 2.6);
}

function landFish(w) {
  const f = w.fight, sp = f.species;
  const weightKg = Math.max(0.05, Math.pow(f.lengthCm / 32, 3) * 0.42);
  const coins = Math.round(sp.coins * (0.55 + f.sizeU * 1.15));
  const entry = {
    species: sp, lengthCm: f.lengthCm, weightKg, coins,
    hour: w.hour, spot: SPOTS[w.spot].name, day: w.day, isNew: !w.collection.has(sp.id),
  };
  w.log.unshift(entry);
  w.dayCatch.unshift(entry);
  w.collection.add(sp.id);
  w.caught += 1;
  w.coins += coins;
  w.bestLength = Math.max(w.bestLength, f.lengthCm);
  w.landed = entry;
  w.state = 'landed';
  w.bobber = null; w.wait = null; w.fight = null;
  w.hour += HOURS_PER_CAST * 0.6;
  splash(w, VIEW.dockX + 120, VIEW.surfaceY, 42);
  ripple(w, VIEW.dockX + 120, 2.6);
  w.shake = Math.max(w.shake, 4);
  sfx.landed(sp.rarity === 'rare' || sp.rarity === 'legendary');
  sfx.coin();
}

function finishLanded(w) {
  w.landed = null;
  w.state = 'ready';
  if (!checkDayEnd(w)) banner(w, 'Back to the water', 'B opens the tackle shop · L opens the catch log.', 2.2);
}

function loseFish(w, snapped) {
  const name = w.fight.species.name;
  w.escaped += 1;
  w.state = 'ready'; w.bobber = null; w.wait = null; w.fight = null;
  w.hour += HOURS_PER_CAST * 0.6;
  if (snapped) { sfx.snap(); banner(w, 'The line snapped!', `The ${name} was too much for ${gearTier(w, 'line').name}. Feather the reel in the red.`, 3); }
  else { sfx.escape(); banner(w, 'It shook the hook', `Too much slack and the ${name} is gone. Keep gentle pressure on.`, 3); }
  checkDayEnd(w);
}

function checkDayEnd(w) {
  if (w.hour >= DAY_END_HOUR && w.state === 'ready') {
    w.state = 'dayend';
    sfx.dayEnd();
    return true;
  }
  return false;
}

function nextDay(w) {
  w.day += 1;
  w.hour = DAY_START_HOUR;
  w.dayCatch = [];
  w.state = 'ready';
  seedAmbient(w);
  banner(w, `Day ${w.day} — first light`, 'Trout feed at dawn. Your gear and coins carry over.', 3);
}

// ---- particles ----------------------------------------------------------------
export function ripple(w, x, scale) { w.ripples.push({ x, r: 6, scale, born: w.t }); }
export function splash(w, x, y, count) {
  for (let i = 0; i < count; i++) {
    w.particles.push({
      x: x + w.rng.range(-8, 8), y, vx: w.rng.range(-70, 70), vy: w.rng.range(-190, -40),
      life: w.rng.range(0.35, 0.8), born: w.t, r: w.rng.range(1.4, 3.6),
    });
  }
}

// ---- per-frame update -----------------------------------------------------------
export function updateWorld(w, dt, input) {
  w.t += dt;
  w.shake = Math.max(0, w.shake - dt * 9);
  w.flash = Math.max(0, w.flash - dt);
  if (w.state !== 'title' && w.state !== 'dayend' && !w.overlay) {
    w.hour += dt / 150;                                    // the light moves while you fish
    if (w.state === 'ready') checkDayEnd(w);
  }

  // Ambient fish drift and turn at the edges of their water.
  for (const f of w.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1245) f.dir = -1;
    if (f.x < 345) f.dir = 1;
  }
  w.particles = w.particles.filter(p => w.t - p.born < p.life);
  for (const p of w.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  w.ripples = w.ripples.filter(r => w.t - r.born < 1.6);
  if (w.rng.chance(dt * 2.2)) {
    w.bubbles.push({ x: w.rng.range(360, 1240), y: VIEW.bedY - 8, r: w.rng.range(1.5, 4), born: w.t });
  }
  w.bubbles = w.bubbles.filter(b => { b.y -= 26 * dt; return b.y > VIEW.surfaceY + 14; });

  if (w.overlay) return;

  switch (w.state) {
    case 'charging': {
      w.power += w.powerDir * dt * 0.85;
      if (w.power >= 1) { w.power = 1; w.powerDir = -1; }
      if (w.power <= 0) { w.power = 0; w.powerDir = 1; }
      break;
    }
    case 'casting': {
      w.flight.u += dt / 0.85;
      if (w.flight.u >= 1) landBobber(w);
      break;
    }
    case 'waiting': {
      const wait = w.wait;
      // The interested fish closes in under the bobber — you can watch it decide.
      wait.fishX = lerp(wait.fishX, w.bobber.x + Math.sin(w.t * 1.7) * 26, dt * 0.85);
      wait.fishY = lerp(wait.fishY, VIEW.surfaceY + 44, dt * 0.6);
      w.bobber.dip = Math.max(0, w.bobber.dip - dt * 3);
      if (w.t >= wait.nextNibble && w.t < wait.biteAt - 0.5) {
        wait.nibbles += 1;
        w.bobber.dip = 0.45;
        ripple(w, w.bobber.x, 0.8);
        sfx.nibble();
        wait.nextNibble = w.t + w.rng.range(0.7, 1.5);
      }
      if (w.t >= wait.biteAt) startBite(w);
      break;
    }
    case 'bite': {
      w.bobber.dip = 1;
      if (w.t > w.biteUntil) missBite(w, 'Too slow — it spat the bait');
      break;
    }
    case 'fighting': updateFight(w, dt, input); break;
  }
}

function updateFight(w, dt, input) {
  const f = w.fight;
  const line = gearTier(w, 'line'), reel = gearTier(w, 'reel');

  // The fish cycles calm -> warning lean -> surge. The lean is the tell:
  // release through the surge, wind hard in the calm.
  if (w.t >= f.phaseUntil) {
    if (f.phase === 'calm') {
      f.phase = 'warn'; f.phaseUntil = w.t + 0.55;
      f.lean = w.rng.chance(0.5) ? -1 : 1;
    } else if (f.phase === 'warn') {
      f.phase = 'surge'; f.phaseUntil = w.t + w.rng.range(0.8, 1.5) * (0.6 + f.stamina * 0.4);
      splash(w, f.fishX, VIEW.surfaceY, 16);
    } else {
      f.phase = 'calm'; f.phaseUntil = w.t + w.rng.range(1.1, 2.1);
    }
  }
  const surging = f.phase === 'surge';
  const surgeForce = surging ? 0.34 * f.species.fight * (0.5 + f.stamina * 0.5) : 0;

  if (input.held) {
    f.tension += dt * (0.42 + surgeForce * 1.5) / line.strength;
    const green = f.tension > 0.3 && f.tension < 0.8;
    f.distance -= dt * 0.085 * reel.speed * (green ? 1.35 : 0.55);
    f.stamina -= dt * (green ? 0.16 : 0.06);
    if (w.rng.chance(dt * 14)) sfx.reelClick();
  } else {
    f.tension -= dt * 0.55;
    f.distance += dt * (surging ? 0.055 * f.species.fight : 0.006);
    f.stamina += dt * 0.012;
  }
  f.tension = clamp(f.tension, 0, 1.05);
  f.distance = clamp(f.distance, 0, 1);
  f.stamina = Math.max(0.12, f.stamina);

  if (f.tension > 0.82) { sfx.lineStrain(f.tension); w.shake = Math.max(w.shake, 1.6); }
  if (f.tension >= 1) { loseFish(w, true); return; }
  if (f.tension < 0.07 && surging) f.slackTime += dt; else f.slackTime = Math.max(0, f.slackTime - dt * 2);
  if (f.slackTime > 1.1) { loseFish(w, false); return; }
  if (f.distance <= 0.04) { landFish(w); return; }

  // Where the fish is drawn: distance maps onto the water, surges drag it sideways.
  const targetX = VIEW.dockX + 130 + f.distance * 800 + (f.phase !== 'calm' ? f.lean * 46 : 0);
  f.fishX = lerp(f.fishX, clamp(targetX, 380, 1235), dt * 2.4);
  f.fishY = lerp(f.fishY, depthToY(f.species.depth) + Math.sin(w.t * 2.2) * 12 - (surging ? 26 : 0), dt * 2);
  if (surging && w.rng.chance(dt * 9)) splash(w, f.fishX, VIEW.surfaceY, 7);
  if (w.rng.chance(dt * 3)) ripple(w, f.fishX, 1.1);
}
