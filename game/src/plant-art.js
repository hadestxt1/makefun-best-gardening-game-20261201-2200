// plant-art.js — every brush stroke of the garden: soil, crops at each growth
// stage, the watering can, and the gardener who holds it. Pure canvas drawing,
// deterministic per plot so a scene always renders the same frame.

function wobble(seed, salt) {
  const x = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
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

export function drawSoilPlot(ctx, x, y, w, h, plot, seed) {
  const dry = [186, 140, 84];
  const wet = [104, 70, 40];
  const t = plot.moisture / 100;
  const r = Math.round(dry[0] + (wet[0] - dry[0]) * t);
  const g = Math.round(dry[1] + (wet[1] - dry[1]) * t);
  const b = Math.round(dry[2] + (wet[2] - dry[2]) * t);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(70,45,20,.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(60,38,16,.35)";
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = y + (h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x + 8, fy);
    ctx.lineTo(x + w - 8, fy);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,240,200,.5)";
  for (let i = 0; i < 5; i += 1) {
    const px = x + 10 + wobble(seed, i) * (w - 20);
    const py = y + 8 + wobble(seed, i + 9) * (h - 16);
    ctx.fillRect(px, py, 3, 3);
  }
  if (plot.moisture >= 78) {
    ctx.fillStyle = "rgba(110,180,235,.4)";
    ctx.beginPath();
    ctx.ellipse(x + w * (0.38 + wobble(seed, 31) * 0.24), y + h * 0.84, w * 0.19, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * (0.6 + wobble(seed, 32) * 0.2), y + h * 0.7, w * 0.11, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fruitCluster(ctx, cx, cy, crop, seed) {
  ctx.fillStyle = crop.fruit;
  ctx.strokeStyle = "rgba(60,30,10,.5)";
  ctx.lineWidth = 1.6;
  const spots = [[-14, 2], [0, -8], [14, 2], [-7, 10], [8, 10]];
  for (let i = 0; i < spots.length; i += 1) {
    const [dx, dy] = spots[i];
    const jx = (wobble(seed, i + 20) - 0.5) * 5;
    ctx.beginPath();
    if (crop.shape === "pods") ctx.ellipse(cx + dx + jx, cy + dy, 5, 11, 0.35, 0, Math.PI * 2);
    else if (crop.shape === "peppers") ctx.ellipse(cx + dx + jx, cy + dy, 6, 10, -0.25, 0, Math.PI * 2);
    else if (crop.shape === "melon") ctx.ellipse(cx + dx * 0.7 + jx, cy + dy + 8, 13, 9, 0, 0, Math.PI * 2);
    else if (crop.shape === "roots") ctx.ellipse(cx + dx + jx, cy + dy + 12, 6, 12, 0.15, 0, Math.PI * 2);
    else if (crop.shape === "rosette") ctx.ellipse(cx + dx + jx, cy + dy, 9, 6, 0.4, 0, Math.PI * 2);
    else ctx.arc(cx + dx + jx, cy + dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// Draw one crop centred in its plot. stage: 0 seed .. 4 ripe.
export function drawCropAtStage(ctx, cx, baseY, crop, stage, wilted, seed) {
  if (stage === 0) {
    ctx.fillStyle = "#7a5527";
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.dot;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    leaf(ctx, cx, baseY - 4, 12, -1.15, crop.leaf);
    leaf(ctx, cx, baseY - 4, 12, -1.95, crop.leaf);
    return;
  }
  const heights = [0, 20, 36, 50, 58];
  const height = heights[stage];
  const droop = wilted ? 0.55 : 0;
  const stemColor = wilted ? "#8a8f6a" : "#3e7d33";
  const leafColor = wilted ? "#9aa578" : crop.leaf;
  ctx.strokeStyle = stemColor;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 3, baseY - height * 0.55, cx + droop * 16, baseY - height);
  ctx.stroke();
  const leafCount = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leafCount; i += 1) {
    const ly = baseY - 8 - (i * (height - 10)) / leafCount;
    const side = i % 2 === 0 ? 1 : -1;
    const angle = side > 0 ? -0.5 + droop : Math.PI + 0.5 - droop;
    leaf(ctx, cx + (side > 0 ? 2 : -2), ly, 20 + stage * 3.4, angle, leafColor);
  }
  const topX = cx + droop * 16;
  const topY = baseY - height;
  if (stage === 3) {
    ctx.fillStyle = crop.dot;
    for (const [dx, dy] of [[-10, 6], [0, -3], [10, 6], [-5, 14], [6, 14]]) {
      ctx.beginPath();
      ctx.arc(topX + dx, topY + dy, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    fruitCluster(ctx, topX, topY + 12, crop, seed);
    ctx.fillStyle = "rgba(255,244,170,.95)";
    for (const [dx, dy] of [[-24, -6], [22, -12], [4, -20]]) {
      const sx = topX + dx;
      const sy = topY + dy;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 2, sy - 2);
      ctx.lineTo(sx + 6, sy);
      ctx.lineTo(sx + 2, sy + 2);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 2, sy + 2);
      ctx.lineTo(sx - 6, sy);
      ctx.lineTo(sx - 2, sy - 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// The watering can, drawn big enough to read at a glance. tilt pours it.
export function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#3f9be0";
  ctx.strokeStyle = "#1d6fb8";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, -10);
  ctx.lineTo(12, -10);
  ctx.lineTo(16, 16);
  ctx.lineTo(-13, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(-30, 6);
  ctx.lineTo(-34, 2);
  ctx.lineTo(-16, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1d6fb8";
  ctx.beginPath();
  ctx.ellipse(-33, 4, 5, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1d6fb8";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(15, 0, 11, -1.1, 1.35);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.fillRect(-11, -6, 6, 18);
  ctx.restore();
}

// The gardener standing at the focused plot, tool in hand.
export function drawGardener(ctx, x, y, tool, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.beginPath();
  ctx.ellipse(0, 34, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b7fa6";
  ctx.fillRect(-9, 14, 7, 20);
  ctx.fillRect(3, 14, 7, 20);
  ctx.fillStyle = "#e8b04b";
  roundRect(ctx, -13, -12, 26, 28, 6);
  ctx.fill();
  ctx.strokeStyle = "#b57f24";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f2c894";
  ctx.beginPath();
  ctx.arc(0, -24, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c98f4e";
  ctx.stroke();
  ctx.fillStyle = "#7a5527";
  ctx.beginPath();
  ctx.ellipse(0, -31, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -40, 18, 9);
  ctx.strokeStyle = "#e8b04b";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(24, 6);
  ctx.stroke();
  ctx.restore();
  if (tool === "can") drawWateringCan(ctx, x + 34, y + 8, 1.05, pouring ? -0.5 : -0.12);
  else if (tool === "seeds") {
    ctx.fillStyle = "#a5713d";
    ctx.strokeStyle = "#6b4420";
    ctx.lineWidth = 2;
    roundRect(ctx, x + 20, y - 2, 20, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2c94c";
    ctx.beginPath();
    ctx.arc(x + 30, y + 5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === "trowel") {
    ctx.fillStyle = "#b9c4cc";
    ctx.strokeStyle = "#5d6d78";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 22, y);
    ctx.lineTo(x + 36, y + 16);
    ctx.lineTo(x + 26, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = "#f2b26b";
    ctx.strokeStyle = "#9c5f24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 27, y + 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawBedFrame(ctx, x, y, w, h) {
  ctx.fillStyle = "#8a5a2b";
  roundRect(ctx, x - 7, y - 7, w + 14, h + 14, 10);
  ctx.fill();
  ctx.fillStyle = "#a5713d";
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(70,45,20,.5)";
  for (const px of [x - 4, x + w - 2]) {
    ctx.beginPath();
    ctx.arc(px, y + 2, 3, 0, Math.PI * 2);
    ctx.arc(px, y + h - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
