// Lantern Tide — hand-drawn fish. Each species has its own silhouette, markings and
// fins so a Glass Trout never reads as a Crown Carp, even shrunk to a thumbnail.
// Drawn facing +x, centred on (x, y); `len` is nose-to-tail in pixels.

function bodyPath(ctx, len, depth, shape) {
  const h = len * depth;
  ctx.beginPath();
  if (shape === 'eel') {
    // A long S-curve ribbon, handled by the caller segment by segment.
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, -h, len / 2, 0);
    ctx.quadraticCurveTo(0, h, -len / 2, 0);
  } else if (shape === 'pike') {
    ctx.moveTo(len / 2, 0);                                   // long snout
    ctx.quadraticCurveTo(len * 0.18, -h * 0.72, -len * 0.34, -h * 0.5);
    ctx.quadraticCurveTo(-len / 2, 0, -len * 0.34, h * 0.5);
    ctx.quadraticCurveTo(len * 0.18, h * 0.72, len / 2, 0);
  } else if (shape === 'catfish' || shape === 'sturgeon') {
    ctx.moveTo(len / 2, h * 0.08);
    ctx.quadraticCurveTo(len * 0.3, -h, -len * 0.3, -h * 0.72);
    ctx.quadraticCurveTo(-len / 2, 0, -len * 0.3, h * 0.72);
    ctx.quadraticCurveTo(len * 0.3, h, len / 2, h * 0.08);
  } else {
    ctx.moveTo(len / 2, 0);
    ctx.quadraticCurveTo(len * 0.12, -h, -len * 0.36, -h * 0.55);
    ctx.quadraticCurveTo(-len / 2, 0, -len * 0.36, h * 0.55);
    ctx.quadraticCurveTo(len * 0.12, h, len / 2, 0);
  }
  ctx.closePath();
}

const DEPTH = { minnow: 0.16, perch: 0.34, trout: 0.26, pike: 0.17, carp: 0.36, catfish: 0.3, eel: 0.12, sturgeon: 0.24 };

function tailFin(ctx, len, species, wag) {
  const h = len * DEPTH[species.shape];
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const sway = wag * len * 0.06;
  if (species.shape === 'eel') {
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.62, -h + sway, -len * 0.58, sway);
    ctx.quadraticCurveTo(-len * 0.62, h + sway, -len * 0.42, 0);
  } else if (species.shape === 'sturgeon') {
    // Shark-like tail: long upper lobe.
    ctx.moveTo(-len * 0.4, 0);
    ctx.quadraticCurveTo(-len * 0.66, -h * 1.5 + sway, -len * 0.6, -h * 0.4 + sway);
    ctx.quadraticCurveTo(-len * 0.56, sway, -len * 0.58, h * 0.7 + sway);
    ctx.quadraticCurveTo(-len * 0.5, h * 0.3, -len * 0.4, 0);
  } else {
    ctx.moveTo(-len * 0.4, 0);
    ctx.quadraticCurveTo(-len * 0.62, -h * 1.05 + sway, -len * 0.56, sway);
    ctx.quadraticCurveTo(-len * 0.62, h * 1.05 + sway, -len * 0.4, 0);
  }
  ctx.fill();
}

function markings(ctx, len, species) {
  const h = len * DEPTH[species.shape];
  ctx.save();
  bodyPath(ctx, len, DEPTH[species.shape], species.shape);
  ctx.clip();
  // Pale belly first, so every fish is lit from above.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fillRect(-len / 2, -h, len, h * 2);

  ctx.fillStyle = species.mark;
  ctx.strokeStyle = species.mark;
  if (species.shape === 'perch') {
    for (let i = 0; i < 5; i++) {                       // ember bars
      const x = len * (0.28 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(x, -h); ctx.lineTo(x - len * 0.05, h); ctx.lineTo(x - len * 0.11, h); ctx.lineTo(x - len * 0.06, -h);
      ctx.fill();
    }
  } else if (species.shape === 'trout') {
    for (let i = 0; i < 14; i++) {                      // glass spots
      const x = -len * 0.38 + (i % 7) * len * 0.12;
      const y = (i < 7 ? -1 : 1) * h * (0.25 + (i % 3) * 0.18);
      ctx.beginPath(); ctx.arc(x, y, len * 0.022, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(-len * 0.45, -h * 0.09, len * 0.9, h * 0.18);   // lateral stripe
  } else if (species.shape === 'carp') {
    ctx.lineWidth = Math.max(1, len * 0.012);           // overlapping gold scales
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = -len * 0.36 + col * len * 0.12 + (row % 2) * len * 0.06;
        const y = -h * 0.66 + row * h * 0.42;
        ctx.beginPath(); ctx.arc(x, y, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    // The little crown of finlets that gives it its name.
    ctx.fillStyle = '#ffd76a';
    for (let i = 0; i < 3; i++) {
      const x = len * (0.3 - i * 0.09);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.78); ctx.lineTo(x + len * 0.03, -h * 1.18); ctx.lineTo(x + len * 0.06, -h * 0.78);
      ctx.fill();
    }
  } else if (species.shape === 'pike') {
    for (let i = 0; i < 12; i++) {                      // pale bean spots in the reeds
      const x = -len * 0.4 + (i % 6) * len * 0.15;
      const y = (i < 6 ? -1 : 1) * h * 0.4;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.035, h * 0.22, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.shape === 'minnow') {
    ctx.beginPath();                                    // crescent moon on the flank
    ctx.arc(len * 0.05, 0, h * 0.52, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(len * 0.16, 0, h * 0.42, Math.PI * 1.6, Math.PI * 0.4, true);
    ctx.fill();
  } else if (species.shape === 'catfish') {
    for (let i = 0; i < 5; i++) {                       // glowing lantern dots
      const x = -len * 0.3 + i * len * 0.16;
      const glow = ctx.createRadialGradient(x, h * 0.2, 0, x, h * 0.2, len * 0.07);
      glow.addColorStop(0, 'rgba(255,215,106,0.95)');
      glow.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, h * 0.2, len * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.shape === 'eel') {
    ctx.globalAlpha = 0.55;                             // velvet sheen bands
    for (let i = 0; i < 6; i++) ctx.fillRect(-len * 0.42 + i * len * 0.15, -h, len * 0.05, h * 2);
    ctx.globalAlpha = 1;
  } else if (species.shape === 'sturgeon') {
    for (let i = 0; i < 7; i++) {                       // bony star scutes along the back
      const x = len * (0.32 - i * 0.11);
      ctx.save(); ctx.translate(x, -h * 0.55); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-len * 0.028, -len * 0.028, len * 0.056, len * 0.056);
      ctx.restore();
    }
  }
  ctx.restore();
}

function finsAndFace(ctx, len, species, t) {
  const h = len * DEPTH[species.shape];
  ctx.fillStyle = species.fin;
  // Dorsal fin (spiny for perch and pike, soft for the rest).
  ctx.beginPath();
  if (species.shape === 'perch' || species.shape === 'pike') {
    for (let i = 0; i <= 5; i++) {
      const x = len * (0.22 - i * 0.1);
      const y = -h * (0.82 + Math.sin(i * 1.7) * 0.1);
      if (i === 0) ctx.moveTo(x, y); else { ctx.lineTo(x + len * 0.05, -h * 1.28); ctx.lineTo(x, y); }
    }
    ctx.lineTo(-len * 0.3, -h * 0.6);
  } else if (species.shape !== 'eel') {
    ctx.moveTo(len * 0.16, -h * 0.85);
    ctx.quadraticCurveTo(-len * 0.05, -h * 1.45, -len * 0.26, -h * 0.7);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.95, len * 0.16, -h * 0.85);
  }
  ctx.fill();
  // Pectoral fin, rowing gently.
  const row = Math.sin(t * 6) * 0.25;
  ctx.save();
  ctx.translate(len * 0.18, h * 0.35);
  ctx.rotate(0.7 + row);
  ctx.beginPath();
  ctx.ellipse(len * 0.09, 0, len * 0.1, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(10,20,30,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.72, -1.1, 1.1);
  ctx.stroke();
  const eyeX = len * (species.shape === 'pike' ? 0.34 : 0.36);
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(eyeX, -h * 0.28, Math.max(1.6, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX + len * 0.012, -h * 0.4, Math.max(0.8, len * 0.013), 0, Math.PI * 2); ctx.fill();
  // Mouth; catfish get long whiskers, carp get barbels.
  ctx.strokeStyle = 'rgba(10,20,30,0.55)';
  ctx.lineWidth = Math.max(1, len * 0.016);
  ctx.beginPath();
  ctx.moveTo(len * 0.5, h * 0.1);
  ctx.quadraticCurveTo(len * 0.42, h * 0.22, len * 0.36, h * 0.16);
  ctx.stroke();
  if (species.shape === 'catfish' || species.shape === 'carp') {
    const reach = species.shape === 'catfish' ? 0.24 : 0.09;
    ctx.lineWidth = Math.max(1, len * 0.011);
    ctx.strokeStyle = species.shape === 'catfish' ? '#dfe8ff' : '#8a5c10';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.12 * s);
      ctx.quadraticCurveTo(len * (0.48 + reach * 0.6), h * (0.5 * s) + Math.sin(t * 3 + s) * 2,
                           len * (0.48 + reach), h * (0.85 * s));
      ctx.stroke();
    }
  }
}

export function drawFish(ctx, species, x, y, len, dir, t, opts = {}) {
  const wag = Math.sin(t * (opts.struggle ? 16 : 5) + (opts.phase || 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (species.shape === 'eel') {
    // Segmented ribbon so the eel actually swims in an S.
    const segs = 9;
    for (let i = segs - 1; i >= 0; i--) {
      const u = i / (segs - 1);
      const sx = len / 2 - u * len;
      const sy = Math.sin(t * (opts.struggle ? 11 : 4.2) - u * 5.2 + (opts.phase || 0)) * len * 0.07 * u;
      const r = len * DEPTH.eel * (1 - u * 0.55) * (0.75 + Math.sin(u * Math.PI) * 0.45);
      ctx.fillStyle = i % 2 ? species.body : species.fin;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, r), 0, Math.PI * 2); ctx.fill();
    }
    finsAndFace(ctx, len, species, t);
  } else {
    tailFin(ctx, len, species, wag);
    markings(ctx, len, species);
    bodyPath(ctx, len, DEPTH[species.shape], species.shape);
    ctx.strokeStyle = 'rgba(8,24,38,0.45)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.stroke();
    finsAndFace(ctx, len, species, t);
  }
  ctx.restore();
}
