// Lantern Tide — boot, input and the frame loop. Keyboard and mouse both drive
// the same press/release verbs: hold to charge and to reel, release to cast,
// press the instant the bobber dunks.

import { createWorld, updateWorld, pressAction, releaseAction, chooseSpot, cycleBait, toggleOverlay, buyGear } from './world.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { makeRng, seedFromUrl } from './rng.js';
import { ensureAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const world = createWorld(makeRng(seedFromUrl()));
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(world, shot);

const input = { held: false };
let lastState = '';

function press() {
  ensureAudio();
  if (input.held) return;
  input.held = true;
  pressAction(world);
}
function release() {
  if (!input.held) return;
  input.held = false;
  releaseAction(world);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  ensureAudio();
  if (key === ' ' || key === 'enter') { event.preventDefault(); press(); }
  else if (world.overlay === 'shop' && ['1', '2', '3'].includes(key)) buyGear(world, Number(key) - 1);
  else if (['1', '2', '3'].includes(key)) chooseSpot(world, Number(key) - 1);
  else if (key === 'q') cycleBait(world, -1);
  else if (key === 'e') cycleBait(world, 1);
  else if (key === 'b') toggleOverlay(world, 'shop');
  else if (key === 'l' || key === 'tab') { event.preventDefault(); toggleOverlay(world, 'log'); }
  else if (key === 'escape' && world.overlay) toggleOverlay(world, world.overlay);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') release();
});
// Mouse players can click the spot tabs, the bait card and shop rows directly;
// anywhere else, the mouse is the same hold-and-release verb as Space.
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  ensureAudio();
  const { x, y } = canvasPoint(event);
  if (world.overlay === 'shop') {
    for (let row = 0; row < 3; row++) {
      const ry = 232 + row * 104;
      if (x > 250 && x < 1030 && y > ry && y < ry + 88) { buyGear(world, row); return; }
    }
    press(); return;
  }
  if (!world.overlay && y >= 14 && y <= 72 && x >= 676) {
    chooseSpot(world, Math.min(2, Math.floor((x - 676) / 196)));
    return;
  }
  if (!world.overlay && x >= 16 && x <= 346 && y >= 602 && y <= 704 && world.state === 'ready') {
    cycleBait(world, 1);
    return;
  }
  press();
});
window.addEventListener('pointerup', release);
window.addEventListener('blur', release);

// Keep the canvas at its design size and letterbox it into the window.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
  canvas.style.position = 'fixed';
  canvas.style.left = `${Math.floor((window.innerWidth - 1280 * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - 720 * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  updateWorld(world, dt, input);
  drawScene(ctx, world);
  drawHud(ctx, world);
  if (world.state !== lastState) {
    lastState = world.state;
    status.textContent = world.banner ? `${world.banner.title}. ${world.banner.sub}` : world.state;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for local verification scripts; harmless in play.
window.__lanternTide = { world, press, release };
