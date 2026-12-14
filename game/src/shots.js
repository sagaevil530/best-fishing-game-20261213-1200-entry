// Lantern Tide — deterministic screenshot states (?shot=cover|bite|landed|shop).
// Each one is a real moment of the game, set up through the same state the
// simulation uses, so the screenshots show exactly what a player sees.

import { SPECIES } from './config.js';
import { depthToY } from './world.js';

const byId = id => SPECIES.find(s => s.id === id);

function stockTheDay(w) {
  // A day already well fished: coins earned, species found, a log with entries.
  w.coins = 148;
  w.caught = 7;
  w.casts = 11;
  w.escaped = 2;
  w.bestLength = 72;
  w.gear = { rod: 1, line: 1, reel: 0 };
  const entries = [
    { species: byId('catfish'), lengthCm: 72, weightKg: 4.86, coins: 71, hour: 19.4, spot: 'Lantern Deep', day: 1, isNew: false },
    { species: byId('trout'), lengthCm: 44, weightKg: 1.12, coins: 24, hour: 17.9, spot: 'Sunken Arch', day: 1, isNew: false },
    { species: byId('perch'), lengthCm: 31, weightKg: 0.42, coins: 13, hour: 17.2, spot: 'Sunken Arch', day: 1, isNew: false },
    { species: byId('carp'), lengthCm: 58, weightKg: 2.64, coins: 52, hour: 16.6, spot: 'Sunken Arch', day: 1, isNew: false },
    { species: byId('minnow'), lengthCm: 14, weightKg: 0.05, coins: 6, hour: 16.1, spot: 'Reed Shallows', day: 1, isNew: false },
  ];
  w.log = entries;
  w.dayCatch = entries;
  w.collection = new Set(['catfish', 'trout', 'perch', 'carp', 'minnow', 'pike']);
}

export function applyShot(w, name) {
  stockTheDay(w);
  if (name === 'cover') {
    // Golden hour at the Sunken Arch, a Crown Carp surging against a bent rod.
    w.state = 'fighting';
    w.spot = 1; w.bait = 2; w.hour = 18.35;
    w.fight = {
      species: byId('carp'), lengthCm: 61, sizeU: 0.82,
      distance: 0.52, tension: 0.62, stamina: 0.7,
      phase: 'surge', phaseUntil: w.t + 9, lean: 1,
      slackTime: 0, strainTime: 0, fishX: 842, fishY: depthToY(0.62),
    };
    w.banner = null;
  } else if (name === 'bite') {
    // Lantern Deep after dark: the bobber dunks, a Lantern Catfish is on it.
    w.state = 'bite';
    w.spot = 2; w.bait = 2; w.hour = 20.1;
    w.bobber = { x: 930, y: 300, dip: 1 };
    w.biteUntil = w.t + 9;
    w.wait = {
      species: byId('catfish'), castU: 0.9, biteAt: w.t, nibbles: 3,
      nextNibble: w.t + 9, fishX: 918, fishY: 352,
    };
    w.banner = null;
  } else if (name === 'landed') {
    w.state = 'landed';
    w.spot = 2; w.bait = 2; w.hour = 19.65;
    w.landed = {
      species: byId('catfish'), lengthCm: 72, weightKg: 4.86, coins: 71,
      hour: 19.65, spot: 'Lantern Deep', day: 1, isNew: true,
    };
    w.banner = null;
  } else if (name === 'shop') {
    w.state = 'ready';
    w.spot = 1; w.bait = 1; w.hour = 18.6;
    w.overlay = 'shop';
    w.banner = null;
  } else if (name === 'log') {
    w.state = 'ready';
    w.spot = 1; w.bait = 1; w.hour = 18.6;
    w.overlay = 'log';
    w.banner = null;
  } else if (name === 'title') {
    w.state = 'title';
    w.spot = 1; w.hour = 18.2;
  }
  return w;
}
