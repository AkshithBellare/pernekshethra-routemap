/**
 * Procedural Web Audio API sound engine for the Perne Kshetra interactive map.
 * Zero external audio files — instant, warm, culturally resonant audio cues
 * inspired by the Puttur City interactive map.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getCtx(): AudioContext | null {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/** Warm resonant brass temple bell (richer dual-harmonic chime for Perne Kshetra) */
function playTempleBell(isHero: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  const base = isHero ? 528 : 587.33; // C5-ish / D5
  const partials = [
    { ratio: 1, gain: isHero ? 0.14 : 0.1, dur: isHero ? 1.55 : 1.05 },
    { ratio: 2.0, gain: isHero ? 0.065 : 0.045, dur: isHero ? 1.0 : 0.7 },
    { ratio: 2.756, gain: isHero ? 0.04 : 0.028, dur: isHero ? 0.65 : 0.45 },
    { ratio: 4.07, gain: 0.018, dur: 0.35 },
  ];
  for (const p of partials) {
    playTone(ctx, base * p.ratio, 0, p.dur, p.gain, 'sine');
  }
  if (isHero) {
    // Second auspicious harmonic chime
    playTone(ctx, base * 1.5, 0.14, 1.35, 0.085, 'sine');
    playTone(ctx, base * 3.0, 0.14, 0.8, 0.03, 'sine');
  }
}

/** Airy coastal marimba chime for seaside hubs */
function playCoastalChime() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 440, 0, 0.42, 0.09, 'triangle');
  playTone(ctx, 554.37, 0.075, 0.5, 0.085, 'sine');
  playTone(ctx, 659.25, 0.15, 0.6, 0.075, 'sine');
}

/** Soft bamboo-flute / Malnad hill pluck */
function playHillPluck() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 392, 0, 0.35, 0.08, 'sine');
  playTone(ctx, 493.88, 0.065, 0.48, 0.075, 'triangle');
}

/** Royal heritage harp interval for palaces & major cities */
function playHeritageChime() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.45, 0.085, 'triangle');
  playTone(ctx, 659.25, 0.06, 0.48, 0.08, 'sine');
  playTone(ctx, 783.99, 0.12, 0.62, 0.07, 'sine');
}

/** Playful bus-stop / crossroads pop */
function playJunctionPop(isBusStop: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  if (isBusStop) {
    // Friendly soft double-chime for Perne Bus Stop
    playTone(ctx, 520, 0, 0.11, 0.07, 'triangle');
    playTone(ctx, 660, 0.11, 0.16, 0.07, 'triangle');
  } else {
    playTone(ctx, 480, 0, 0.14, 0.075, 'sine');
    playTone(ctx, 640, 0.045, 0.18, 0.06, 'sine');
  }
}

const TEMPLE_IDS = new Set([
  'perne',
  'udupi',
  'kolluru',
  'dharmasthala',
  'kukke_subhramanya',
  'puttur',
  'kumbla',
  'uppinangadi',
]);

const COASTAL_IDS = new Set(['mangalore', 'kasaragod', 'kundapura']);
const HERITAGE_IDS = new Set(['mysore', 'bangalore', 'maipady']);
const HILL_IDS = new Set([
  'madikeri',
  'sullia',
  'mulleria',
  'badiadka',
  'gundiya',
  'nellyadi',
  'nellikata',
  'bovikanam',
]);

/** Context-aware sound when tapping any landmark on the map */
export function playLandmarkSound(nodeId: string): void {
  if (nodeId === 'perne') {
    playTempleBell(true);
  } else if (TEMPLE_IDS.has(nodeId)) {
    playTempleBell(false);
  } else if (COASTAL_IDS.has(nodeId)) {
    playCoastalChime();
  } else if (HERITAGE_IDS.has(nodeId)) {
    playHeritageChime();
  } else if (HILL_IDS.has(nodeId)) {
    playHillPluck();
  } else {
    playJunctionPop(nodeId === 'perne_bus_stop');
  }
}

/** Soft ascending tick when switching between possible routes */
export function playRouteSwitch(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 540, 0, 0.12, 0.06, 'sine');
  playTone(ctx, 720, 0.05, 0.16, 0.055, 'sine');
}

/** Subtle UI zoom/recenter tick */
export function playZoomTick(zoomIn: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, zoomIn ? 620 : 440, 0, 0.09, 0.045, 'sine');
}

/** Gentle twilight / daylight toggle chime */
export function playThemeToggle(isDark: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (isDark) {
    playTone(ctx, 440, 0, 0.4, 0.06, 'sine');
    playTone(ctx, 329.63, 0.09, 0.55, 0.055, 'sine');
  } else {
    playTone(ctx, 392, 0, 0.3, 0.06, 'sine');
    playTone(ctx, 587.33, 0.08, 0.45, 0.06, 'sine');
  }
}

/** Soft muted pop when dismissing the card */
export function playCloseSoft(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.09, 0.04, 'sine');
  playTone(ctx, 320, 0.04, 0.1, 0.035, 'sine');
}
