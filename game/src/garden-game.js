// garden-game.js — the rules of a Sunpatch Hollow year: coins, seeds, the
// harvest basket, daily energy, the market stall, and how a day ends.
import { CROPS, cropById } from "./crop-book.js";
import { CAN_CAPACITY, agePlotOneDay, makeBeds, plantSeed, plotAt, pourWater, pullHarvest, workTrowel } from "./soil-bed.js";
import { SEASON_GOALS, seasonOfDay, weatherForDay } from "./season-calendar.js";

export const ENERGY_PER_DAY = 20;
export const TOOLS = ["hand", "seeds", "can", "trowel"];

export function newGardenGame(seed) {
  const seeds = {};
  const basket = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    basket[crop.id] = 0;
  }
  seeds.snappea = 6;
  seeds.sunberry = 3;
  seeds.frostleaf = 2;
  return {
    seed,
    day: 1,
    coins: 40,
    energy: ENERGY_PER_DAY,
    beds: makeBeds(),
    seeds,
    basket,
    canWater: CAN_CAPACITY,
    tool: "seeds",
    pickedSeed: "snappea",
    focus: { row: 0, col: 0 },
    seasonHarvested: 0,
    seasonEarned: 0,
    goalPaidForSeason: -1,
    totalHarvested: 0,
    totalEarned: 0,
    lastSummary: null,
  };
}

export function todayWeather(game) {
  return weatherForDay(game.day, game.seed);
}

export function todaySeason(game) {
  return seasonOfDay(game.day);
}

function spendEnergy(game) {
  if (game.energy <= 0) return false;
  game.energy -= 1;
  return true;
}

// Work the focused plot with the current tool. Returns a short outcome word
// the view turns into sound, particles and a toast.
export function workFocusedPlot(game) {
  const plot = plotAt(game.beds, game.focus.row, game.focus.col);
  if (game.tool === "seeds") {
    if (plot.cropId !== null) return "occupied";
    if (game.seeds[game.pickedSeed] <= 0) return "no-seeds";
    if (!spendEnergy(game)) return "tired";
    plantSeed(plot, game.pickedSeed);
    game.seeds[game.pickedSeed] -= 1;
    return "planted";
  }
  if (game.tool === "can") {
    if (game.canWater <= 0) return "can-empty";
    if (!spendEnergy(game)) return "tired";
    game.canWater -= 1;
    pourWater(plot);
    return "watered";
  }
  if (game.tool === "hand") {
    const picked = pullHarvest(plot);
    if (picked === null) return plot.cropId === null ? "empty" : "not-ripe";
    if (!spendEnergy(game)) {
      plot.cropId = picked;
      return "tired";
    }
    game.basket[picked] += 1;
    game.seasonHarvested += 1;
    game.totalHarvested += 1;
    return "harvested";
  }
  if (!spendEnergy(game)) return "tired";
  return workTrowel(plot);
}

export function refillCan(game) {
  const wasEmpty = game.canWater < CAN_CAPACITY;
  game.canWater = CAN_CAPACITY;
  return wasEmpty ? "refilled" : "already-full";
}

export function buySeeds(game, cropId, count) {
  const crop = cropById(cropId);
  const cost = crop.seedPrice * count;
  if (game.coins < cost) return "too-poor";
  game.coins -= cost;
  game.seeds[cropId] += count;
  return "bought";
}

export function basketValue(game) {
  let total = 0;
  for (const crop of CROPS) total += game.basket[crop.id] * crop.sellPrice;
  return total;
}

export function sellHarvest(game) {
  const value = basketValue(game);
  if (value <= 0) return 0;
  for (const crop of CROPS) game.basket[crop.id] = 0;
  game.coins += value;
  game.seasonEarned += value;
  game.totalEarned += value;
  return value;
}

export function seasonGoalProgress(game) {
  const goal = SEASON_GOALS[todaySeason(game)];
  const done = goal.kind === "harvest" ? game.seasonHarvested : game.seasonEarned;
  return { goal, done, complete: done >= goal.target };
}

// Night falls: weather soaks or dries every bed, crops grow or wilt, the
// goal may pay out, and a fresh day begins. Returns the summary lines.
export function endTheDay(game) {
  const season = todaySeason(game);
  const weather = todayWeather(game);
  let grew = 0;
  let ripened = 0;
  let wilted = 0;
  for (const bed of game.beds) {
    for (const plot of bed) {
      const event = agePlotOneDay(plot, weather, season);
      if (event.grew) grew += 1;
      if (event.ripened) ripened += 1;
      if (event.wilted) wilted += 1;
    }
  }
  const lines = [];
  lines.push(`${weather} skies over the Hollow: ${grew} crop${grew === 1 ? "" : "s"} grew overnight.`);
  if (ripened > 0) lines.push(`${ripened} crop${ripened === 1 ? " is" : "s are"} ripe and ready for the basket.`);
  if (wilted > 0) lines.push(`${wilted} plant${wilted === 1 ? "" : "s"} wilted from thirst — clear ${wilted === 1 ? "it" : "them"} with the trowel.`);
  const progress = seasonGoalProgress(game);
  const seasonKey = Math.floor((game.day - 1) / 14);
  if (progress.complete && game.goalPaidForSeason !== seasonKey) {
    game.goalPaidForSeason = seasonKey;
    game.coins += progress.goal.bonus;
    lines.push(`Season goal met: "${progress.goal.text}" pays ${progress.goal.bonus} bonus coins.`);
  }
  game.day += 1;
  game.energy = ENERGY_PER_DAY;
  if (todaySeason(game) !== season) {
    game.seasonHarvested = 0;
    game.seasonEarned = 0;
    lines.push(`The season turns to ${todaySeason(game)}. Check the calendar before you plant.`);
  }
  lines.push(`Tomorrow looks ${weatherForDay(game.day, game.seed).toLowerCase()}.`);
  game.lastSummary = { title: `Day ${game.day - 1} done — ${season}`, lines };
  return game.lastSummary;
}
