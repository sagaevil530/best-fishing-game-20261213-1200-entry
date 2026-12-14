// Lantern Tide — the lake's cast of characters: species, spots, baits and gear.
// Every name, colour and number here is original to this game.

// A species knows where it lives, when it feeds, how it fights and what it is worth.
// depth: 0 = just under the surface, 1 = on the lake bed. fight: stamina and surge strength.
export const SPECIES = [
  { id: 'minnow',  name: 'Moon Minnow',   latin: 'Argenta lunaris',  rarity: 'common',   body: '#cfe6ef', belly: '#f4fbff', fin: '#8fc3d9', mark: '#5b8fb4', len: [9, 16],   coins: 4,  depth: 0.18, fight: 0.35, spots: [0, 1],       hours: [5, 21],  shape: 'minnow' },
  { id: 'perch',   name: 'Ember Perch',   latin: 'Perca ignis',      rarity: 'common',   body: '#f08a3c', belly: '#ffd9a3', fin: '#c6531f', mark: '#7a2d12', len: [18, 34],  coins: 9,  depth: 0.35, fight: 0.55, spots: [0, 1],       hours: [6, 20],  shape: 'perch' },
  { id: 'trout',   name: 'Glass Trout',   latin: 'Vitrum fluvialis', rarity: 'uncommon', body: '#7fd4d8', belly: '#e8feff', fin: '#3d9db5', mark: '#1f6f8b', len: [26, 48],  coins: 18, depth: 0.45, fight: 0.8,  spots: [1, 2],       hours: [5, 11],  shape: 'trout' },
  { id: 'pike',    name: 'Reed Pike',     latin: 'Esox harundinis',  rarity: 'uncommon', body: '#5d8a4a', belly: '#d9e6b8', fin: '#3c5f2e', mark: '#e8f2c8', len: [42, 78],  coins: 26, depth: 0.3,  fight: 1.05, spots: [0],          hours: [7, 19],  shape: 'pike' },
  { id: 'carp',    name: 'Crown Carp',    latin: 'Cyprinus coronae', rarity: 'rare',     body: '#e3b341', belly: '#ffe9a8', fin: '#b57e1e', mark: '#8a5c10', len: [38, 66],  coins: 45, depth: 0.75, fight: 1.15, spots: [1, 2],       hours: [10, 18], shape: 'carp' },
  { id: 'catfish', name: 'Lantern Catfish', latin: 'Silurus lucernae', rarity: 'rare',   body: '#4a5a8a', belly: '#a8b8dd', fin: '#2e3a5f', mark: '#ffd76a', len: [45, 85],  coins: 58, depth: 0.88, fight: 1.3,  spots: [2],          hours: [17, 24], shape: 'catfish' },
  { id: 'eel',     name: 'Velvet Eel',    latin: 'Anguilla velutina', rarity: 'rare',    body: '#7a4a9e', belly: '#c9a8e8', fin: '#552f73', mark: '#e8d4ff', len: [55, 95],  coins: 66, depth: 0.65, fight: 1.45, spots: [0, 2],       hours: [18, 24], shape: 'eel' },
  { id: 'sturgeon', name: 'Star Sturgeon', latin: 'Acipenser astrorum', rarity: 'legendary', body: '#5a6a72', belly: '#cfd8da', fin: '#39464c', mark: '#ffeeb0', len: [90, 150], coins: 140, depth: 0.92, fight: 1.9, spots: [2],        hours: [19, 24], shape: 'sturgeon' },
];

export const RARITY_COLOUR = { common: '#bfe3c8', uncommon: '#8fd0ff', rare: '#d9a8ff', legendary: '#ffd76a' };

// Three spots along one dock. Each changes the water, the depth profile and who is home.
export const SPOTS = [
  { name: 'Reed Shallows', key: '1', blurb: 'Warm, weedy, close in. Pike patrol the stems at midday.',
    skyTop: '#2e5a8a', skyMid: '#e8906a', skyLow: '#ffd9a3', waterTop: '#3d8a9e', waterDeep: '#14425e', bed: '#2e4a3a', cast: 0.72 },
  { name: 'Sunken Arch', key: '2', blurb: 'A drowned stone arch. Trout hold in its shadow at dawn.',
    skyTop: '#274a7d', skyMid: '#d97a63', skyLow: '#ffcf96', waterTop: '#357d96', waterDeep: '#0f3654', bed: '#33424e', cast: 0.9 },
  { name: 'Lantern Deep', key: '3', blurb: 'Black water past the lanterns. What glows down there feeds after dark.',
    skyTop: '#16264d', skyMid: '#8a5a7d', skyLow: '#f2a56b', waterTop: '#25607e', waterDeep: '#081f38', bed: '#1c2c3a', cast: 1.05 },
];

// Baits are a choice, not a stat: each one calls to different fish.
export const BAITS = [
  { id: 'crumb', name: 'Hearth Crumb', blurb: 'Small fish, fast bites.', loves: ['minnow', 'perch'], biteSpeed: 1.35 },
  { id: 'moth',  name: 'Dusk Moth',    blurb: 'Surface hunters rise for it.', loves: ['trout', 'pike'], biteSpeed: 1.0 },
  { id: 'glow',  name: 'Glow Grub',    blurb: 'Deep, old, curious things.', loves: ['catfish', 'eel', 'sturgeon', 'carp'], biteSpeed: 0.8 },
];

// Gear bought with the day's coins. Each tier visibly changes the cast or the fight.
export const GEAR = [
  { id: 'rod',  name: 'Rod',  tiers: [
    { name: 'Willow Switch', cost: 0,   power: 1.0,  note: 'casts to the near water' },
    { name: 'Split-Cane Rod', cost: 60,  power: 1.22, note: 'reaches the far shelf' },
    { name: 'Lanternwood Rod', cost: 160, power: 1.45, note: 'casts past the lanterns' } ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Twine', cost: 0,   strength: 1.0,  note: 'snaps if you bully it' },
    { name: 'Braided Silk', cost: 50,  strength: 1.35, note: 'forgives a hard surge' },
    { name: 'Starwire', cost: 140, strength: 1.8,  note: 'holds a legend, barely' } ] },
  { id: 'reel', name: 'Reel', tiers: [
    { name: 'Wooden Spool', cost: 0,   speed: 1.0,  note: 'slow, honest winding' },
    { name: 'Brass Reel', cost: 70,  speed: 1.3,  note: 'wins line back faster' },
    { name: 'Tidewheel Reel', cost: 180, speed: 1.65, note: 'smooth under load' } ] },
];

export const DAY_START_HOUR = 6;      // first light
export const DAY_END_HOUR = 22;       // lanterns out, day is weighed
export const HOURS_PER_CAST = 0.55;   // a cast, a wait and a fight take a while
export const VIEW = { w: 1280, h: 720, surfaceY: 300, bedY: 692, dockX: 252 };
