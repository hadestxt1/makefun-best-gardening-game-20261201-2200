// garden-view.js — paints the whole Hollow onto the canvas: sky and season
// light, the well, four raised beds with their crops, the gardener at the
// focused plot, and the little bursts of water and sparkle that answer a click.
import { cropById, stageIndexFor } from "./crop-book.js";
import { drawBedFrame, drawCropAtStage, drawGardener, drawSoilPlot, drawWateringCan } from "./plant-art.js";
import { BED_ROWS, PLOTS_PER_BED } from "./soil-bed.js";

export const VIEW_W = 880;
export const VIEW_H = 528;
const SKY_H = 66;
const BED_X = 24;
const BED_W = 784;
const BED_H = 96;
const BED_GAP = 12;
const PLOT_W = 124;
const PLOT_GAP = 8;

const SEASON_SKY = {
  Verdant: ["#aee3ff", "#e8f9d8", "#79c25e"],
  Sunhigh: ["#8fd4ff", "#fff3b0", "#8fce62"],
  Emberfall: ["#ffd9a0", "#ffe9c4", "#c98d4b"],
  Quietfrost: ["#cfe6f7", "#eef6fb", "#b9cdb4"],
};

export function bedTop(row) {
  return SKY_H + 18 + row * (BED_H + BED_GAP);
}

export function plotRect(row, col) {
  return {
    x: BED_X + col * (PLOT_W + PLOT_GAP),
    y: bedTop(row),
    w: PLOT_W,
    h: BED_H,
  };
}

export function plotFromPoint(px, py) {
  for (let row = 0; row < BED_ROWS; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const r = plotRect(row, col);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { row, col };
    }
  }
  return null;
}

function paintSky(ctx, season, weather) {
  const [top, mid, grass] = SEASON_SKY[season];
  const grad = ctx.createLinearGradient(0, 0, 0, SKY_H + 30);
  grad.addColorStop(0, top);
  grad.addColorStop(1, mid);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, SKY_H + 30);
  ctx.fillStyle = grass;
  ctx.fillRect(0, SKY_H + 6, VIEW_W, VIEW_H - SKY_H);
  ctx.fillStyle = "rgba(255,255,255,.16)";
  for (let i = 0; i < 26; i += 1) {
    const gx = (i * 173) % VIEW_W;
    const gy = SKY_H + 24 + ((i * 97) % (VIEW_H - SKY_H - 40));
    ctx.fillRect(gx, gy, 14, 3);
  }
  if (weather === "Sunny") {
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.arc(806, 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2b52a";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = weather === "Rain" || weather === "Frost" ? "rgba(150,165,180,.95)" : "rgba(255,255,255,.92)";
  for (const [cx, cy, s] of [[130, 30, 1], [330, 22, 0.8], [560, 34, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * s, cy + 4, 30 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (weather === "Rain") {
    ctx.strokeStyle = "rgba(70,140,220,.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = (i * 61) % VIEW_W;
      const ry = (i * 37) % 90;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
  if (weather === "Frost") {
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 34; i += 1) {
      ctx.beginPath();
      ctx.arc((i * 79) % VIEW_W, (i * 43) % 110, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#6b4a26";
  ctx.fillRect(0, SKY_H - 4, VIEW_W, 6);
  ctx.fillStyle = "#8a5a2b";
  for (let x = 14; x < VIEW_W; x += 56) ctx.fillRect(x, SKY_H - 14, 7, 18);
}

function paintWell(ctx) {
  const x = 824;
  const y = 108;
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(x - 4, y - 34, 6, 34);
  ctx.fillRect(x + 22, y - 34, 6, 34);
  ctx.fillStyle = "#a5713d";
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 32);
  ctx.lineTo(x + 12, y - 46);
  ctx.lineTo(x + 34, y - 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#9aa7b1";
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 8, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5d6d78";
  ctx.fillRect(x - 10, y, 44, 12);
  ctx.fillStyle = "#3f9be0";
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 4, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#37511f";
  ctx.font = "bold 11px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WELL", x + 12, y + 26);
}

function paintPlotTags(ctx, rect, plot, stage) {
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i <= stage ? "#7ec850" : "rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.arc(rect.x + 14 + i * 11, rect.y + rect.h - 9, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.moisture < 18 && plot.cropId !== null && !plot.wilted) {
    ctx.fillStyle = "#1d6fb8";
    ctx.beginPath();
    ctx.moveTo(rect.x + rect.w - 14, rect.y + 8);
    ctx.quadraticCurveTo(rect.x + rect.w - 6, rect.y + 18, rect.x + rect.w - 14, rect.y + 22);
    ctx.quadraticCurveTo(rect.x + rect.w - 22, rect.y + 18, rect.x + rect.w - 14, rect.y + 8);
    ctx.fill();
  }
  ctx.font = "bold 11px Verdana, sans-serif";
  ctx.textAlign = "center";
  if (stage === 4 && !plot.wilted) {
    ctx.fillStyle = "#f2b52a";
    ctx.fillRect(rect.x + rect.w - 52, rect.y + 6, 46, 16);
    ctx.fillStyle = "#5c3a06";
    ctx.fillText("RIPE!", rect.x + rect.w - 29, rect.y + 18);
  }
  if (plot.wilted) {
    ctx.fillStyle = "#8a8f6a";
    ctx.fillRect(rect.x + rect.w - 60, rect.y + 6, 54, 16);
    ctx.fillStyle = "#2e331f";
    ctx.fillText("WILTED", rect.x + rect.w - 33, rect.y + 18);
  }
}

export function renderGarden(ctx, game, view) {
  const season = view.season;
  paintSky(ctx, season, view.weather);
  paintWell(ctx);
  ctx.fillStyle = "#37511f";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${season} · Day ${game.day} · ${view.weather}`, 16, 30);
  for (let row = 0; row < BED_ROWS; row += 1) {
    drawBedFrame(ctx, BED_X - 4, bedTop(row) - 4, BED_W + 8, BED_H + 8);
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const plot = game.beds[row][col];
      const rect = plotRect(row, col);
      drawSoilPlot(ctx, rect.x, rect.y, rect.w, rect.h, plot, row * 6 + col + 3);
      if (plot.cropId !== null) {
        const crop = cropById(plot.cropId);
        const stage = stageIndexFor(crop, plot.points);
        drawCropAtStage(ctx, rect.x + rect.w / 2, rect.y + rect.h - 20, crop, stage, plot.wilted, row * 6 + col + 3);
        paintPlotTags(ctx, rect, plot, stage);
      }
    }
  }
  const focusRect = plotRect(game.focus.row, game.focus.col);
  ctx.strokeStyle = "#fff3b0";
  ctx.lineWidth = 4;
  ctx.strokeRect(focusRect.x - 3, focusRect.y - 3, focusRect.w + 6, focusRect.h + 6);
  ctx.strokeStyle = "#d97b26";
  ctx.lineWidth = 2;
  ctx.strokeRect(focusRect.x - 6, focusRect.y - 6, focusRect.w + 12, focusRect.h + 12);
  drawGardener(ctx, focusRect.x + focusRect.w - 20, focusRect.y + focusRect.h - 38, game.tool, view.pouring);
  for (const drop of view.drops) {
    ctx.fillStyle = "rgba(80,170,240,.9)";
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y, 2.6, 4.4, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const spark of view.sparks) {
    ctx.fillStyle = "rgba(255,220,90,.95)";
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (view.mouse && game.tool === "can") {
    drawWateringCan(ctx, view.mouse.x + 18, view.mouse.y + 14, 0.85, view.pouring ? -0.5 : -0.12);
  }
}

export function spawnDroplets(view, rect) {
  for (let i = 0; i < 16; i += 1) {
    view.drops.push({
      x: rect.x + rect.w * 0.52 + ((i * 29) % 52) - 26,
      y: rect.y + 14 + ((i * 17) % 40),
      vy: 1.6 + (i % 4) * 0.35,
    });
  }
}

export function spawnSparks(view, rect) {
  for (let i = 0; i < 10; i += 1) {
    view.sparks.push({
      x: rect.x + 16 + ((i * 37) % (rect.w - 32)),
      y: rect.y + 14 + ((i * 23) % 40),
      vy: -0.5 - (i % 3) * 0.2,
    });
  }
}

export function tickParticles(view) {
  view.drops = view.drops.filter((d) => (d.y += d.vy) < VIEW_H);
  view.sparks = view.sparks.filter((s) => (s.y += s.vy) > 0);
  if (view.drops.length > 90) view.drops.splice(0, view.drops.length - 90);
  if (view.sparks.length > 60) view.sparks.splice(0, view.sparks.length - 60);
}
