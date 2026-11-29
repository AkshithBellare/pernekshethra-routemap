/**
 * Procedural Web Audio API sound engine for the Perne Kshetra interactive map.
 * Handles iOS Safari / Chrome autoplay unlock and async AudioContext resume
 * so every tap plays reliably.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let unlocked = false;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

/**
 * Call on the earliest user gesture (pointerdown / touchstart) to unlock
 * Web Audio on iOS Safari and mobile Chrome.
 */
export function unlockAudio(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
  }
  if (!unlocked) {
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      unlocked = true;
    } catch {
      // Ignore unlock errors on restricted contexts
    }
  }
}

/** Runs the sound synthesis only once AudioContext is actively running. */
function withAudio(fn: (ctx: AudioContext) => void): void {
  if (!soundEnabled) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'running') {
    fn(ctx);
  } else {
    ctx
      .resume()
      .then(() => {
        if (soundEnabled && ctx.state === 'running') {
          fn(ctx);
        }
      })
      .catch(() => {});
  }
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
  osc.stop(now + duration + 0.04);
}

/** Warm resonant brass temple bell (richer dual-harmonic chime for Perne Kshetra) */
function playTempleBell(isHero: boolean) {
  withAudio((ctx) => {
    const base = isHero ? 528 : 587.33;
    const partials = [
      { ratio: 1, gain: isHero ? 0.19 : 0.14, dur: isHero ? 1.6 : 1.1 },
      { ratio: 2.0, gain: isHero ? 0.085 : 0.06, dur: isHero ? 1.05 : 0.72 },
      { ratio: 2.756, gain: isHero ? 0.05 : 0.038, dur: isHero ? 0.68 : 0.48 },
      { ratio: 4.07, gain: 0.024, dur: 0.36 },
    ];
    for (const p of partials) {
      playTone(ctx, base * p.ratio, 0, p.dur, p.gain, 'sine');
    }
    if (isHero) {
      playTone(ctx, base * 1.5, 0.14, 1.4, 0.11, 'sine');
      playTone(ctx, base * 3.0, 0.14, 0.85, 0.04, 'sine');
    }
  });
}

/** Airy coastal marimba chime for seaside hubs */
function playCoastalChime() {
  withAudio((ctx) => {
    playTone(ctx, 440, 0, 0.44, 0.13, 'triangle');
    playTone(ctx, 554.37, 0.075, 0.52, 0.12, 'sine');
    playTone(ctx, 659.25, 0.15, 0.62, 0.1, 'sine');
  });
}

/** Soft bamboo-flute / Malnad hill pluck */
function playHillPluck() {
  withAudio((ctx) => {
    playTone(ctx, 392, 0, 0.38, 0.12, 'sine');
    playTone(ctx, 493.88, 0.065, 0.5, 0.11, 'triangle');
  });
}

/** Royal heritage harp interval for palaces & major cities */
function playHeritageChime() {
  withAudio((ctx) => {
    playTone(ctx, 523.25, 0, 0.46, 0.12, 'triangle');
    playTone(ctx, 659.25, 0.06, 0.5, 0.11, 'sine');
    playTone(ctx, 783.99, 0.12, 0.64, 0.095, 'sine');
  });
}

/** Playful bus-stop / crossroads pop */
function playJunctionPop(isBusStop: boolean) {
  withAudio((ctx) => {
    if (isBusStop) {
      playTone(ctx, 520, 0, 0.12, 0.1, 'triangle');
      playTone(ctx, 660, 0.11, 0.18, 0.1, 'triangle');
    } else {
      playTone(ctx, 480, 0, 0.16, 0.11, 'sine');
      playTone(ctx, 640, 0.045, 0.2, 0.09, 'sine');
    }
  });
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
  withAudio((ctx) => {
    playTone(ctx, 540, 0, 0.13, 0.09, 'sine');
    playTone(ctx, 720, 0.05, 0.18, 0.08, 'sine');
  });
}

/** Subtle UI zoom/recenter tick */
export function playZoomTick(zoomIn: boolean): void {
  withAudio((ctx) => {
    playTone(ctx, zoomIn ? 620 : 440, 0, 0.1, 0.065, 'sine');
  });
}

/** Gentle twilight / daylight toggle chime */
export function playThemeToggle(isDark: boolean): void {
  withAudio((ctx) => {
    if (isDark) {
      playTone(ctx, 440, 0, 0.42, 0.09, 'sine');
      playTone(ctx, 329.63, 0.09, 0.56, 0.08, 'sine');
    } else {
      playTone(ctx, 392, 0, 0.32, 0.09, 'sine');
      playTone(ctx, 587.33, 0.08, 0.46, 0.085, 'sine');
    }
  });
}

/** Soft muted pop when dismissing the card */
export function playCloseSoft(): void {
  withAudio((ctx) => {
    playTone(ctx, 420, 0, 0.1, 0.06, 'sine');
    playTone(ctx, 320, 0.04, 0.11, 0.05, 'sine');
  });
}
