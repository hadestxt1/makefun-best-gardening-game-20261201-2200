// boot.js — wires the Hollow together: mouse and keyboard input, the render
// loop, and turning each rule outcome into sound, particles and a toast.
import { cropById } from "./crop-book.js";
import { stageDemoScene } from "./demo-scenes.js";
import { buySeeds, endTheDay, newGardenGame, refillCan, sellHarvest, todaySeason, todayWeather, workFocusedPlot } from "./garden-game.js";
import { plotFromPoint, plotRect, renderGarden, spawnDroplets, spawnSparks, tickParticles } from "./garden-view.js";
import { hideDaySummary, paintCalendar, paintHud, paintInventory, paintPlotInspector, paintSeedRow, paintToolbelt, showDaySummary, showToast, summaryIsOpen } from "./panels.js";
import { playCoinTill, playDayBell, playHarvestChime, playPlantPop, playSoftThud, playWaterSplash } from "./sound-box.js";
import { BED_ROWS, PLOTS_PER_BED } from "./soil-bed.js";

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get("seed") || "7", 10);
const game = newGardenGame(Number.isFinite(seedParam) ? seedParam : 7);
const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
const view = { season: todaySeason(game), weather: todayWeather(game), pouring: false, drops: [], sparks: [], mouse: null };

function repaint() {
  view.season = todaySeason(game);
  view.weather = todayWeather(game);
  paintHud(game);
  paintToolbelt(game);
  paintSeedRow(game, pickSeed);
  paintCalendar(game);
  paintInventory(game, buyOne);
  paintPlotInspector(game);
  renderGarden(ctx, game, view);
}

function focusRect() {
  return plotRect(game.focus.row, game.focus.col);
}

function answerOutcome(outcome) {
  const crop = cropById(game.pickedSeed);
  switch (outcome) {
    case "planted":
      playPlantPop();
      spawnSparks(view, focusRect());
      showToast(`${crop.name} planted. Keep it watered!`);
      break;
    case "watered":
      playWaterSplash();
      view.pouring = true;
      spawnDroplets(view, focusRect());
      setTimeout(() => { view.pouring = false; }, 450);
      showToast(game.canWater > 0 ? `Watered. Can: ${game.canWater} pours left.` : "Watered. The can is empty — refill at the well.");
      break;
    case "harvested":
      playHarvestChime();
      spawnSparks(view, focusRect());
      showToast("Harvested into the basket. Sell it when the basket is worth it.");
      break;
    case "tilled":
      playSoftThud();
      showToast("Tilled: this soil is richer now.");
      break;
    case "cleared":
      playSoftThud();
      showToast("Cleared. Fresh soil, fresh start.");
      break;
    case "occupied":
      showToast("That plot already grows something. Harvest or clear it first.");
      break;
    case "no-seeds":
      showToast(`No ${crop.name} seeds left — buy more in the inventory.`);
      break;
    case "can-empty":
      showToast("The watering can is empty. Refill at the well.");
      break;
    case "not-ripe":
      showToast("Not ripe yet — watch the growth pips under the plant.");
      break;
    case "empty":
      showToast("Nothing to harvest here yet.");
      break;
    case "tired":
      showToast("Out of energy for today. End the day to rest.");
      break;
    default:
      break;
  }
  repaint();
}

function workHere() {
  if (summaryIsOpen()) return;
  answerOutcome(workFocusedPlot(game));
}

function pickSeed(cropId) {
  game.pickedSeed = cropId;
  game.tool = "seeds";
  repaint();
}

function buyOne(cropId) {
  const result = buySeeds(game, cropId, 1);
  if (result === "bought") {
    playCoinTill();
    showToast(`Bought a ${cropById(cropId).name} seed.`);
  } else {
    showToast("Not enough coins for that seed.");
  }
  repaint();
}

function setTool(tool) {
  game.tool = tool;
  repaint();
}

function finishDay() {
  if (summaryIsOpen()) return;
  const summary = endTheDay(game);
  playDayBell();
  repaint();
  showDaySummary(summary);
}

function canvasPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * canvas.width,
    y: ((event.clientY - box.top) / box.height) * canvas.height,
  };
}

canvas.addEventListener("pointermove", (event) => {
  view.mouse = canvasPoint(event);
  renderGarden(ctx, game, view);
});
canvas.addEventListener("pointerleave", () => {
  view.mouse = null;
  renderGarden(ctx, game, view);
});
canvas.addEventListener("click", (event) => {
  const point = canvasPoint(event);
  const spot = plotFromPoint(point.x, point.y);
  if (spot !== null) {
    game.focus = spot;
    workHere();
  }
});

for (const tool of ["hand", "seeds", "can", "trowel"]) {
  document.getElementById(`tool-${tool}`).addEventListener("click", () => setTool(tool));
}
document.getElementById("refill-can").addEventListener("click", () => {
  const result = refillCan(game);
  playWaterSplash();
  showToast(result === "refilled" ? "Can refilled at the well." : "The can is already full.");
  repaint();
});
document.getElementById("sell-all").addEventListener("click", () => {
  const earned = sellHarvest(game);
  if (earned > 0) {
    playCoinTill();
    showToast(`Sold the harvest for ${earned} coins.`);
  } else {
    showToast("The basket is empty — harvest something ripe first.");
  }
  repaint();
});
document.getElementById("end-day").addEventListener("click", finishDay);
document.getElementById("summary-ok").addEventListener("click", hideDaySummary);
document.getElementById("welcome-start").addEventListener("click", () => {
  document.getElementById("welcome").style.display = "none";
  repaint();
});

const TOOL_KEYS = { q: "hand", w: "seeds", e: "can", r: "trowel" };
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (summaryIsOpen()) {
    if (key === "enter" || key === " ") hideDaySummary();
    return;
  }
  if (key === "arrowup") game.focus.row = Math.max(0, game.focus.row - 1);
  else if (key === "arrowdown") game.focus.row = Math.min(BED_ROWS - 1, game.focus.row + 1);
  else if (key === "arrowleft") game.focus.col = Math.max(0, game.focus.col - 1);
  else if (key === "arrowright") game.focus.col = Math.min(PLOTS_PER_BED - 1, game.focus.col + 1);
  else if (TOOL_KEYS[key]) setTool(TOOL_KEYS[key]);
  else if (key === " ") {
    event.preventDefault();
    workHere();
    return;
  } else if (key === "enter") {
    finishDay();
    return;
  } else if (/^[1-6]$/.test(key)) {
    pickSeed(["snappea", "frostleaf", "sunberry", "emberpepper", "moonmelon", "goldenroot"][Number(key) - 1]);
    return;
  } else return;
  repaint();
});

function frame() {
  tickParticles(view);
  renderGarden(ctx, game, view);
  requestAnimationFrame(frame);
}

const shot = params.get("shot");
if (shot !== null) {
  document.getElementById("welcome").style.display = "none";
  stageDemoScene(shot, game, view);
  repaint();
  window.__shotReady = true;
} else {
  repaint();
  requestAnimationFrame(frame);
}
