// sound-box.js — tiny WebAudio chimes for planting, watering, harvesting and
// the market till. No audio files: every note is an oscillator, made on click.

let audioCtx = null;

function ctx() {
  if (audioCtx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function tone(freq, start, dur, type, gain) {
  const ac = ctx();
  if (ac === null) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export function playPlantPop() {
  tone(320, 0, 0.09, "sine", 0.16);
  tone(520, 0.05, 0.1, "sine", 0.12);
}

export function playWaterSplash() {
  tone(700, 0, 0.16, "triangle", 0.1);
  tone(520, 0.06, 0.18, "triangle", 0.09);
  tone(880, 0.12, 0.12, "sine", 0.07);
}

export function playHarvestChime() {
  tone(660, 0, 0.12, "sine", 0.14);
  tone(880, 0.08, 0.16, "sine", 0.13);
  tone(1180, 0.16, 0.2, "sine", 0.1);
}

export function playCoinTill() {
  tone(990, 0, 0.08, "square", 0.06);
  tone(1320, 0.07, 0.14, "square", 0.06);
}

export function playDayBell() {
  tone(440, 0, 0.3, "sine", 0.13);
  tone(554, 0.12, 0.3, "sine", 0.11);
  tone(659, 0.24, 0.42, "sine", 0.1);
}

export function playSoftThud() {
  tone(140, 0, 0.1, "sine", 0.14);
}
