// panels.js — everything around the beds: the HUD chips, the season calendar
// grid, the seed and harvest inventory, and the plot inspector. It paints DOM
// from game state and never decides a rule itself.
import { CROPS, cropById, stageNameFor } from "./crop-book.js";
import { basketValue, seasonGoalProgress, todaySeason, todayWeather } from "./garden-game.js";
import { SEASON_NOTES, WEATHER_ICONS, calendarCells, forecastWindow } from "./season-calendar.js";
import { CAN_CAPACITY, plotAt, soilWords } from "./soil-bed.js";

const el = (id) => document.getElementById(id);

export function paintHud(game) {
  el("coins-value").textContent = String(game.coins);
  el("day-value").textContent = String(game.day);
  el("energy-value").textContent = String(game.energy);
  el("weather-value").textContent = todayWeather(game);
  el("can-level").textContent = `${game.canWater}/${CAN_CAPACITY}`;
}

export function paintToolbelt(game) {
  for (const tool of ["hand", "seeds", "can", "trowel"]) {
    el(`tool-${tool}`).classList.toggle("active", game.tool === tool);
  }
}

export function paintSeedRow(game, onPick) {
  const row = el("seedrow");
  row.textContent = "";
  for (const crop of CROPS) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "seed-chip" + (game.pickedSeed === crop.id ? " active" : "") + (game.seeds[crop.id] <= 0 ? " empty" : "");
    chip.innerHTML = `${crop.name} <span class="chip-count">×${game.seeds[crop.id]}</span>`;
    chip.title = crop.blurb;
    chip.addEventListener("click", () => onPick(crop.id));
    row.appendChild(chip);
  }
}

export function paintCalendar(game) {
  const season = todaySeason(game);
  el("season-name").textContent = season;
  el("season-note").textContent = SEASON_NOTES[season];
  const grid = el("calendar-grid");
  grid.textContent = "";
  for (const cell of calendarCells(game.day, game.seed)) {
    const div = document.createElement("div");
    div.className = `cal-cell ${cell.state}`;
    div.innerHTML = `${cell.within}<span class="cal-wx">${WEATHER_ICONS[cell.weather]}</span>`;
    div.title = `Day ${cell.day}: ${cell.weather}`;
    grid.appendChild(div);
  }
  const forecast = el("forecast-row");
  forecast.textContent = "";
  for (const item of forecastWindow(game.day + 1, game.seed, 3)) {
    const chip = document.createElement("div");
    chip.className = "fc-chip";
    chip.innerHTML = `Day ${item.day}<strong>${WEATHER_ICONS[item.weather]} ${item.weather}</strong>`;
    forecast.appendChild(chip);
  }
  const progress = seasonGoalProgress(game);
  el("goal-text").textContent = progress.goal.text + ` (+${progress.goal.bonus})`;
  const pct = Math.min(100, Math.round((progress.done / progress.goal.target) * 100));
  el("goal-fill").style.width = `${pct}%`;
  el("goal-count").textContent = `${progress.done} / ${progress.goal.target}${progress.complete ? " — met!" : ""}`;
}

export function paintInventory(game, onBuy) {
  const seedList = el("seed-list");
  seedList.textContent = "";
  for (const crop of CROPS) {
    const li = document.createElement("li");
    const loved = crop.lovedSeasons.includes(todaySeason(game)) ? " · season" : "";
    li.innerHTML = `<span class="inv-dot" style="background:${crop.dot}"></span>` +
      `<span class="inv-name">${crop.name} <span class="inv-meta">sells ${crop.sellPrice} · ${crop.growthPoints} pts${loved}</span></span>` +
      `<span class="inv-count">×${game.seeds[crop.id]}</span>`;
    const buy = document.createElement("button");
    buy.type = "button";
    buy.className = "buy-btn";
    buy.textContent = `Buy ${crop.seedPrice}`;
    buy.disabled = game.coins < crop.seedPrice;
    buy.addEventListener("click", () => onBuy(crop.id));
    li.appendChild(buy);
    seedList.appendChild(li);
  }
  const harvestList = el("harvest-list");
  harvestList.textContent = "";
  let anyHarvest = false;
  for (const crop of CROPS) {
    if (game.basket[crop.id] <= 0) continue;
    anyHarvest = true;
    const li = document.createElement("li");
    li.innerHTML = `<span class="inv-dot" style="background:${crop.fruit}"></span>` +
      `<span class="inv-name">${crop.name}</span>` +
      `<span class="inv-meta">${crop.sellPrice} each</span>` +
      `<span class="inv-count">×${game.basket[crop.id]}</span>`;
    harvestList.appendChild(li);
  }
  if (!anyHarvest) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="inv-name">Basket is empty — ripe crops show a RIPE tag.</span>`;
    harvestList.appendChild(li);
  }
  el("basket-value").textContent = `Basket worth ${basketValue(game)} coins`;
}

export function paintPlotInspector(game) {
  const plot = plotAt(game.beds, game.focus.row, game.focus.col);
  const words = soilWords(plot);
  const soil = `Soil ${words.wet}, ${words.rich} — moisture ${Math.round(plot.moisture)}% ` +
    `<span class="soil-bar"><span class="soil-fill" style="width:${Math.round(plot.moisture)}%"></span></span> fertility ${Math.round(plot.fertility)}%.`;
  let cropLine = "Empty plot: plant a seed, or till it richer with the trowel.";
  if (plot.cropId !== null) {
    const crop = cropById(plot.cropId);
    cropLine = plot.wilted
      ? `${crop.name} has wilted. Clear it with the trowel and start again.`
      : `${crop.name} — ${stageNameFor(crop, plot.points)} (${Math.floor(plot.points)}/${crop.growthPoints} growth). ` +
        `Loves ${crop.lovedSeasons.join(" & ")}; sells for ${crop.sellPrice}.`;
  }
  el("plot-info").innerHTML = `${cropLine}<br>${soil}`;
}

let toastTimer = null;
export function showToast(text) {
  const toast = el("toast");
  toast.textContent = text;
  toast.classList.add("show");
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

export function showDaySummary(summary) {
  el("summary-title").textContent = summary.title;
  const list = el("summary-lines");
  list.textContent = "";
  for (const line of summary.lines) {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  }
  el("summary").hidden = false;
}

export function hideDaySummary() {
  el("summary").hidden = true;
}

export function summaryIsOpen() {
  return !el("summary").hidden;
}
