// demo-scenes.js — the screenshot scenes behind ?shot=cover|watering|harvest|
// autumn. Each one plays the real rules forward with a scripted gardener —
// harvesting, selling, buying seed, planting for the season, watering dry
// soil, ending days — so the frame is what honest play really looks like,
// and the same seed always grows the same garden.
import { cropById, isRipe } from "./crop-book.js";
import { buySeeds, endTheDay, refillCan, sellHarvest, todaySeason, workFocusedPlot } from "./garden-game.js";
import { plotRect, spawnDroplets, spawnSparks } from "./garden-view.js";
import { BED_ROWS, PLOTS_PER_BED } from "./soil-bed.js";

const SEASON_PICKS = {
  Verdant: ["snappea", "frostleaf", "snappea", "sunberry"],
  Sunhigh: ["sunberry", "emberpepper", "moonmelon", "sunberry"],
  Emberfall: ["goldenroot", "emberpepper", "goldenroot", "snappea"],
  Quietfrost: ["frostleaf", "frostleaf", "snappea", "frostleaf"],
};

function focusOn(game, row, col) {
  game.focus = { row, col };
}

function harvestRipe(game) {
  game.tool = "hand";
  for (let row = 0; row < BED_ROWS && game.energy > 0; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED && game.energy > 0; col += 1) {
      const plot = game.beds[row][col];
      if (plot.cropId !== null && !plot.wilted && isRipe(cropById(plot.cropId), plot.points)) {
        focusOn(game, row, col);
        workFocusedPlot(game);
      }
    }
  }
}

// Pick only the first few ripe plots, leaving the rest standing ripe so the
// frame shows both a filling basket and harvest-ready beds.
function harvestSome(game, maxPick) {
  game.tool = "hand";
  let picked = 0;
  for (let row = 0; row < BED_ROWS && picked < maxPick && game.energy > 0; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED && picked < maxPick && game.energy > 0; col += 1) {
      const plot = game.beds[row][col];
      if (plot.cropId !== null && !plot.wilted && isRipe(cropById(plot.cropId), plot.points)) {
        focusOn(game, row, col);
        if (workFocusedPlot(game) === "harvested") picked += 1;
      }
    }
  }
  return picked;
}

function ripeCount(game) {
  let count = 0;
  for (const bed of game.beds) {
    for (const plot of bed) {
      if (plot.cropId !== null && !plot.wilted && isRipe(cropById(plot.cropId), plot.points)) count += 1;
    }
  }
  return count;
}

// Let a few more nights pass (watering, never picking) until enough crops
// stand ripe for the frame.
function ripenGuard(game, wanted) {
  for (let extra = 0; extra < 5 && ripeCount(game) < wanted; extra += 1) {
    refillCan(game);
    waterDryPlots(game);
    endTheDay(game);
    game.energy = 20;
  }
}

function clearWilted(game) {
  game.tool = "trowel";
  for (let row = 0; row < BED_ROWS && game.energy > 0; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED && game.energy > 0; col += 1) {
      if (game.beds[row][col].wilted) {
        focusOn(game, row, col);
        workFocusedPlot(game);
      }
    }
  }
}

function plantEmptyPlots(game) {
  const picks = SEASON_PICKS[todaySeason(game)];
  game.tool = "seeds";
  let pickIndex = 0;
  for (let row = 0; row < BED_ROWS && game.energy > 0; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED && game.energy > 0; col += 1) {
      const plot = game.beds[row][col];
      if (plot.cropId !== null) continue;
      const cropId = picks[pickIndex % picks.length];
      pickIndex += 1;
      if (game.seeds[cropId] <= 0) buySeeds(game, cropId, 3);
      if (game.seeds[cropId] <= 0) continue;
      game.pickedSeed = cropId;
      focusOn(game, row, col);
      workFocusedPlot(game);
    }
  }
}

function waterDryPlots(game) {
  game.tool = "can";
  for (let row = 0; row < BED_ROWS && game.energy > 0; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED && game.energy > 0; col += 1) {
      const plot = game.beds[row][col];
      if (plot.cropId === null || plot.wilted || plot.moisture >= 58) continue;
      if (game.canWater <= 0) refillCan(game);
      focusOn(game, row, col);
      workFocusedPlot(game);
    }
  }
}

function tendOneDay(game) {
  refillCan(game);
  harvestRipe(game);
  sellHarvest(game);
  clearWilted(game);
  plantEmptyPlots(game);
  waterDryPlots(game);
  endTheDay(game);
}

function playDays(game, days) {
  for (let i = 0; i < days; i += 1) tendOneDay(game);
  refillCan(game);
  game.energy = 20;
}

function findPlot(game, wanted) {
  for (let row = 0; row < BED_ROWS; row += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      if (wanted(game.beds[row][col])) return { row, col };
    }
  }
  return { row: 1, col: 2 };
}

export function stageDemoScene(name, game, view) {
  if (name === "watering") {
    playDays(game, 5);
    harvestSome(game, 2);
    plantEmptyPlots(game);
    const spot = findPlot(game, (p) => p.cropId !== null && p.moisture < 62 && !p.wilted);
    focusOn(game, spot.row, spot.col);
    game.tool = "can";
    game.canWater = 5;
    view.pouring = true;
    const rect = plotRect(spot.row, spot.col);
    spawnDroplets(view, rect);
    spawnDroplets(view, rect);
    spawnDroplets(view, rect);
    const hover = plotRect(0, 3);
    view.mouse = { x: hover.x + 30, y: hover.y + 10 };
    return;
  }
  if (name === "harvest") {
    playDays(game, 17);
    ripenGuard(game, 7);
    harvestSome(game, 4);
    plantEmptyPlots(game);
    waterDryPlots(game);
    const spot = findPlot(game, (p) => p.cropId !== null && isRipe(cropById(p.cropId), p.points));
    focusOn(game, spot.row, spot.col);
    game.tool = "hand";
    game.energy = 8;
    view.pouring = false;
    spawnSparks(view, plotRect(spot.row, spot.col));
    view.mouse = null;
    return;
  }
  if (name === "autumn") {
    playDays(game, 34);
    ripenGuard(game, 4);
    const spot = findPlot(game, (p) => p.cropId === "goldenroot" && p.points > 8);
    focusOn(game, spot.row, spot.col);
    game.tool = "can";
    game.canWater = 6;
    view.pouring = true;
    spawnDroplets(view, plotRect(spot.row, spot.col));
    view.mouse = null;
    return;
  }
  // cover: a lush Verdant garden mid-season, can in hand.
  playDays(game, 9);
  ripenGuard(game, 5);
  harvestSome(game, 3);
  plantEmptyPlots(game);
  waterDryPlots(game);
  const spot = findPlot(game, (p) => p.cropId !== null && p.points > 4 && p.points < 12);
  focusOn(game, spot.row, spot.col);
  game.tool = "can";
  game.canWater = 7;
  view.pouring = true;
  spawnDroplets(view, plotRect(spot.row, spot.col));
  view.mouse = null;
}
