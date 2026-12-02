// soil-bed.js — the four raised beds and their soil. Moisture and fertility
// live here and carry from day to day; crops only grow as well as soil allows.
import { cropById, isRipe, moistureFit, seasonBonusFor } from "./crop-book.js";

export const BED_ROWS = 4;
export const PLOTS_PER_BED = 6;
export const CAN_CAPACITY = 8;
export const WATER_PER_POUR = 34;

export function makePlot() {
  return { cropId: null, points: 0, moisture: 45, fertility: 55, dryDays: 0, wilted: false };
}

export function makeBeds() {
  const beds = [];
  for (let row = 0; row < BED_ROWS; row += 1) {
    const bed = [];
    for (let col = 0; col < PLOTS_PER_BED; col += 1) bed.push(makePlot());
    beds.push(bed);
  }
  return beds;
}

export function plotAt(beds, row, col) {
  return beds[row][col];
}

export function plantSeed(plot, cropId) {
  if (plot.cropId !== null) return "occupied";
  plot.cropId = cropId;
  plot.points = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  return "planted";
}

export function pourWater(plot) {
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_POUR);
  return plot.moisture;
}

// Returns the crop id harvested, or null when nothing ripe stands here.
export function pullHarvest(plot) {
  if (plot.cropId === null || plot.wilted) return null;
  const crop = cropById(plot.cropId);
  if (!isRipe(crop, plot.points)) return null;
  const picked = plot.cropId;
  plot.cropId = null;
  plot.points = 0;
  plot.dryDays = 0;
  plot.fertility = Math.max(0, plot.fertility - 9);
  return picked;
}

// Trowel work: clear a wilted or unwanted plant, else till the soil richer.
export function workTrowel(plot) {
  if (plot.cropId !== null) {
    plot.cropId = null;
    plot.points = 0;
    plot.wilted = false;
    plot.dryDays = 0;
    return "cleared";
  }
  plot.fertility = Math.min(100, plot.fertility + 7);
  return "tilled";
}

// One night of weather and growth for a single plot. Returns what happened
// so the day summary can tell the story: {grew, ripened, wilted}.
export function agePlotOneDay(plot, weather, seasonName) {
  const event = { grew: false, ripened: false, wilted: false };
  const drift = weather === "Rain" ? 26 : weather === "Cloudy" ? -9 : weather === "Frost" ? -6 : -17;
  plot.moisture = Math.max(0, Math.min(100, plot.moisture + drift));
  if (plot.cropId === null) {
    plot.fertility = Math.min(100, plot.fertility + 2);
    return event;
  }
  if (plot.wilted) return event;
  const crop = cropById(plot.cropId);
  if (plot.moisture <= 4) plot.dryDays += 1;
  else plot.dryDays = 0;
  if (plot.dryDays >= 2) {
    plot.wilted = true;
    event.wilted = true;
    return event;
  }
  const wasRipe = isRipe(crop, plot.points);
  let gain = moistureFit(crop, plot.moisture);
  if (gain > 0) gain += seasonBonusFor(crop, seasonName);
  if (gain > 0 && plot.fertility >= 50) gain += 0.5;
  if (seasonName === "Quietfrost" && !crop.lovedSeasons.includes("Quietfrost")) gain *= 0.5;
  if (gain > 0) {
    plot.points += gain;
    event.grew = true;
    if (!wasRipe && isRipe(crop, plot.points)) event.ripened = true;
  }
  plot.fertility = Math.max(0, plot.fertility - 1);
  return event;
}

export function soilWords(plot) {
  const wet = plot.moisture >= 70 ? "soaked" : plot.moisture >= 40 ? "moist" : plot.moisture >= 15 ? "drying" : "parched";
  const rich = plot.fertility >= 65 ? "rich" : plot.fertility >= 35 ? "fair" : "tired";
  return { wet, rich };
}
