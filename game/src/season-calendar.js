// season-calendar.js — the turning year: four 14-day seasons, seeded weather,
// and the calendar grid the player plans plantings against.
import { DAYS_PER_SEASON, SEASONS } from "./crop-book.js";

export const SEASON_NOTES = {
  Verdant: "Snappeas and Frostleaf love this season.",
  Sunhigh: "Sunberries and Moonmelons race ahead.",
  Emberfall: "Goldenroot and Emberpepper pay best now.",
  Quietfrost: "Only Frostleaf thrives; everything else crawls.",
};

export const SEASON_GOALS = {
  Verdant: { kind: "harvest", target: 8, text: "Harvest 8 crops", bonus: 30 },
  Sunhigh: { kind: "earn", target: 150, text: "Earn 150 coins selling", bonus: 45 },
  Emberfall: { kind: "harvest", target: 12, text: "Harvest 12 crops", bonus: 60 },
  Quietfrost: { kind: "earn", target: 90, text: "Earn 90 coins selling", bonus: 40 },
};

export const WEATHER_ICONS = { Sunny: "☀", Cloudy: "☁", Rain: "☂", Frost: "❄" };

// Small seeded generator so weather is stable for a given garden seed.
export function makeWeatherRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextWeatherRoll() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function seasonIndexOfDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function dayWithinSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function weatherForDay(day, seed) {
  const roll = makeWeatherRng(seed * 7919 + day * 104729)();
  const season = seasonOfDay(day);
  if (season === "Quietfrost") return roll < 0.3 ? "Frost" : roll < 0.55 ? "Cloudy" : roll < 0.75 ? "Rain" : "Sunny";
  if (season === "Verdant") return roll < 0.3 ? "Rain" : roll < 0.55 ? "Cloudy" : "Sunny";
  if (season === "Sunhigh") return roll < 0.12 ? "Rain" : roll < 0.32 ? "Cloudy" : "Sunny";
  return roll < 0.22 ? "Rain" : roll < 0.5 ? "Cloudy" : "Sunny";
}

export function forecastWindow(day, seed, count) {
  const days = [];
  for (let offset = 0; offset < count; offset += 1) {
    days.push({ day: day + offset, weather: weatherForDay(day + offset, seed) });
  }
  return days;
}

// The 14 cells of the current season, each with its weather and whether it
// is past, today, or still to come.
export function calendarCells(day, seed) {
  const within = dayWithinSeason(day);
  const seasonStart = day - within + 1;
  const cells = [];
  for (let index = 0; index < DAYS_PER_SEASON; index += 1) {
    const cellDay = seasonStart + index;
    cells.push({
      day: cellDay,
      within: index + 1,
      weather: weatherForDay(cellDay, seed),
      state: index + 1 < within ? "past" : index + 1 === within ? "today" : "ahead",
    });
  }
  return cells;
}
