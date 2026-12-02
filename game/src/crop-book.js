// crop-book.js — the Sunpatch Hollow crop catalogue: what each crop costs,
// how fast it grows, which season it loves, and what its growth stages look like.

export const SEASONS = ["Verdant", "Sunhigh", "Emberfall", "Quietfrost"];
export const DAYS_PER_SEASON = 14;

// growthPoints: points needed to ripen. A well-watered crop in its favourite
// season earns 3 points a day; a thirsty one out of season may earn none.
// thirst: ideal moisture band [low, high] on the 0..100 soil scale.
export const CROPS = [
  {
    id: "snappea", name: "Snappea", seedPrice: 4, sellPrice: 11,
    growthPoints: 7, thirst: [35, 75], lovedSeasons: ["Verdant"],
    dot: "#7ec850", fruit: "#57b83e", leaf: "#74cf52", shape: "pods",
    blurb: "Fast spring pods, forgiving of a dry day.",
  },
  {
    id: "frostleaf", name: "Frostleaf", seedPrice: 6, sellPrice: 18,
    growthPoints: 10, thirst: [45, 85], lovedSeasons: ["Quietfrost", "Verdant"],
    dot: "#9fd8e8", fruit: "#bfe9f5", leaf: "#6fc3d8", shape: "rosette",
    blurb: "Pale winter leaves that crisp in deep cold.",
  },
  {
    id: "sunberry", name: "Sunberry", seedPrice: 7, sellPrice: 22,
    growthPoints: 13, thirst: [40, 80], lovedSeasons: ["Sunhigh"],
    dot: "#f2a03d", fruit: "#e86a2a", leaf: "#2f8f4e", shape: "berries",
    blurb: "Amber berries that ripen all through summer.",
  },
  {
    id: "emberpepper", name: "Emberpepper", seedPrice: 9, sellPrice: 30,
    growthPoints: 16, thirst: [30, 70], lovedSeasons: ["Sunhigh", "Emberfall"],
    dot: "#e0442e", fruit: "#d93a22", leaf: "#3f8f3a", shape: "peppers",
    blurb: "Slow heat, big payout, hates soggy soil.",
  },
  {
    id: "moonmelon", name: "Moonmelon", seedPrice: 14, sellPrice: 55,
    growthPoints: 24, thirst: [50, 90], lovedSeasons: ["Sunhigh"],
    dot: "#8fd0c2", fruit: "#5fbfae", leaf: "#3f9e6e", shape: "melon",
    blurb: "A thirsty giant that needs the whole summer.",
  },
  {
    id: "goldenroot", name: "Goldenroot", seedPrice: 16, sellPrice: 78,
    growthPoints: 30, thirst: [35, 75], lovedSeasons: ["Emberfall"],
    dot: "#f2c94c", fruit: "#e8a91c", leaf: "#c96a2e", shape: "roots",
    blurb: "Autumn gold: the slowest, richest root in the valley.",
  },
];

const BY_ID = new Map(CROPS.map((crop) => [crop.id, crop]));

export function cropById(id) {
  return BY_ID.get(id) || null;
}

export function seasonBonusFor(crop, seasonName) {
  return crop.lovedSeasons.includes(seasonName) ? 1 : 0;
}

// Growth stages shown on the beds, from bare seed to harvest-ready.
export const STAGE_NAMES = ["seed", "sprout", "young leaves", "budding", "ripe"];

export function stageIndexFor(crop, points) {
  if (points <= 0) return 0;
  const share = points / crop.growthPoints;
  if (share >= 1) return 4;
  if (share >= 0.66) return 3;
  if (share >= 0.38) return 2;
  return 1;
}

export function stageNameFor(crop, points) {
  return STAGE_NAMES[stageIndexFor(crop, points)];
}

export function isRipe(crop, points) {
  return points >= crop.growthPoints;
}

// How well today's soil moisture suits the crop: 1 inside the ideal band,
// 0 when parched or drowned, with a soft shoulder in between.
export function moistureFit(crop, moisture) {
  const [low, high] = crop.thirst;
  if (moisture >= low && moisture <= high) return 1;
  if (moisture < low - 20 || moisture > high + 15) return 0;
  return 0.5;
}
