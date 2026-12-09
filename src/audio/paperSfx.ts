/**
 * Foldorio Procedural WebAudio Paper Craft SFX
 *
 * Tactile, muteable paper foley synthesized purely with WebAudio oscillators
 * and filtered pink/white noise buffers.
 *
 * STRICT INVARIANT: Zero human voice, zero TTS, zero external audio assets.
 * Safe no-op in Node/headless environments where WebAudio is unavailable.
 */

export interface PaperSfxEngine {
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  playSnapPlace(): void;
  playPaperFlip(): void;
  playBumpWarning(): void;
  playButtonClick(): void;
  playSnowToggle?(): void;
  onFoldScrub(angleDeg: number, velocityDegPerSec: number): void;
  dispose(): void;
}

type AudioContextConstructor = new () => AudioContext;

function resolveAudioContextCtor(): AudioContextConstructor | null {
  if (typeof globalThis === 'undefined') {
    return null;
  }
  const g = globalThis as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return g.AudioContext ?? g.webkitAudioContext ?? null;
}

/**
 * Generates a 1.5 s stereo-compatible mono pink-noise buffer using Paul Kellet's
 * 7-stage filter approximation so paper rustles sound warm and natural rather than harsh.
 */
function createPinkNoiseBuffer(ctx: AudioContext, durationSec = 1.5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < frameCount; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, pink));
  }

  return buffer;
}

/**
 * Generates a short white-noise burst buffer for crisp paper-edge transients.
 */
function createWhiteNoiseBuffer(ctx: AudioContext, durationSec = 0.35): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < frameCount; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createPaperSfxEngine(): PaperSfxEngine {
  let muted = false;
  let disposed = false;
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let pinkBuffer: AudioBuffer | null = null;
  let whiteBuffer: AudioBuffer | null = null;

  // Persistent scrub whisper graph (lazily initialized on first scrub)
  let scrubSource: AudioBufferSourceNode | null = null;
  let scrubFilter: BiquadFilterNode | null = null;
  let scrubGain: GainNode | null = null;
  let lastScrubMs = 0;

  function ensureContext(): AudioContext | null {
    if (disposed || muted) {
      return null;
    }
    if (!ctx) {
      const Ctor = resolveAudioContextCtor();
      if (!Ctor) {
        return null;
      }
      try {
        ctx = new Ctor();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.85;
        masterGain.connect(ctx.destination);
        pinkBuffer = createPinkNoiseBuffer(ctx, 1.5);
        whiteBuffer = createWhiteNoiseBuffer(ctx, 0.35);
      } catch {
        ctx = null;
        masterGain = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        // Autoplay policy may keep context suspended until next user gesture.
      });
    }
    return ctx;
  }

  function ensureScrubChain(audioCtx: AudioContext): boolean {
    if (scrubSource && scrubFilter && scrubGain) {
      return true;
    }
    if (!pinkBuffer || !masterGain) {
      return false;
    }
    try {
      const src = audioCtx.createBufferSource();
      src.buffer = pinkBuffer;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 1.6;

      const gain = audioCtx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start();

      scrubSource = src;
      scrubFilter = filter;
      scrubGain = gain;
      return true;
    } catch {
      return false;
    }
  }

  function playSnapPlace(): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain || !whiteBuffer) {
      return;
    }
    const now = audioCtx.currentTime;

    // 1. Crisp paper-edge settle (short bandpass noise)
    const noise = audioCtx.createBufferSource();
    noise.buffer = whiteBuffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(900, now + 0.065);
    filter.Q.value = 1.4;

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noise.start(now);
    noise.stop(now + 0.085);

    // 2. Soft hollow paper-pop body resonance
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    const popGain = audioCtx.createGain();
    popGain.gain.setValueAtTime(0.0001, now);
    popGain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(popGain);
    popGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playPaperFlip(): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain || !pinkBuffer) {
      return;
    }
    const now = audioCtx.currentTime;

    const noise = audioCtx.createBufferSource();
    noise.buffer = pinkBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.08);
    filter.frequency.exponentialRampToValueAtTime(950, now + 0.17);
    filter.Q.value = 1.1;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    noise.start(now, Math.random() * 0.4);
    noise.stop(now + 0.19);
  }

  function playBumpWarning(): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) {
      return;
    }
    const now = audioCtx.currentTime;

    // Warm muted cardstock desk thump — gentle, never harsh or alarming
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(84, now + 0.11);

    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 340;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function playButtonClick(): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain || !whiteBuffer) {
      return;
    }
    const now = audioCtx.currentTime;

    const noise = audioCtx.createBufferSource();
    noise.buffer = whiteBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2400;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    noise.start(now);
    noise.stop(now + 0.03);
  }

  function playSnowToggle(): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain || !whiteBuffer) {
      return;
    }
    const now = audioCtx.currentTime;

    // 1. Crisp soft snow-crunch whisper (filtered white noise)
    const noise = audioCtx.createBufferSource();
    noise.buffer = whiteBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.085);
    filter.Q.value = 2.2;

    const crunchGain = audioCtx.createGain();
    crunchGain.gain.setValueAtTime(0.0001, now);
    crunchGain.gain.linearRampToValueAtTime(0.065, now + 0.015);
    crunchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    noise.connect(filter);
    filter.connect(crunchGain);
    crunchGain.connect(masterGain);
    noise.start(now);
    noise.stop(now + 0.105);

    // 2. Delicate two-note crystal frost chime (G6 -> D7)
    const chime1 = audioCtx.createOscillator();
    chime1.type = 'sine';
    chime1.frequency.setValueAtTime(1567.98, now);

    const chime1Gain = audioCtx.createGain();
    chime1Gain.gain.setValueAtTime(0.0001, now);
    chime1Gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
    chime1Gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    chime1.connect(chime1Gain);
    chime1Gain.connect(masterGain);
    chime1.start(now);
    chime1.stop(now + 0.27);

    const chime2Start = now + 0.045;
    const chime2 = audioCtx.createOscillator();
    chime2.type = 'sine';
    chime2.frequency.setValueAtTime(2349.32, chime2Start);

    const chime2Gain = audioCtx.createGain();
    chime2Gain.gain.setValueAtTime(0.0001, chime2Start);
    chime2Gain.gain.linearRampToValueAtTime(0.042, chime2Start + 0.008);
    chime2Gain.gain.exponentialRampToValueAtTime(0.0001, chime2Start + 0.28);

    chime2.connect(chime2Gain);
    chime2Gain.connect(masterGain);
    chime2.start(chime2Start);
    chime2.stop(chime2Start + 0.29);
  }

  function onFoldScrub(angleDeg: number, velocityDegPerSec: number): void {
    const audioCtx = ensureContext();
    if (!audioCtx || !ensureScrubChain(audioCtx) || !scrubFilter || !scrubGain) {
      return;
    }

    const nowMs = Date.now();
    if (nowMs - lastScrubMs < 18) {
      return;
    }
    lastScrubMs = nowMs;

    const speed = Math.abs(velocityDegPerSec);
    const now = audioCtx.currentTime;
    const clampedAngle = Math.max(0, Math.min(180, angleDeg));

    // Slightly brighter rustle near closed crease (0°) and softer when wide open (180°)
    const angleFactor = 1 - clampedAngle / 180;
    const targetFreq = 900 + angleFactor * 1100 + Math.min(speed, 240) * 3.5;
    const targetGain = speed < 4 ? 0 : Math.min(0.11, (speed / 220) * 0.095);

    scrubFilter.frequency.setTargetAtTime(targetFreq, now, 0.035);
    scrubGain.gain.setTargetAtTime(targetGain, now, 0.025);
    // Smoothly decay back to silence shortly after scrubbing pauses
    scrubGain.gain.setTargetAtTime(0, now + 0.075, 0.05);
  }

  function setMuted(nextMuted: boolean): void {
    muted = nextMuted;
    if (ctx && scrubGain) {
      scrubGain.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    }
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.015);
    }
  }

  function dispose(): void {
    if (disposed) {
      return;
    }
    disposed = true;
    try {
      scrubSource?.stop();
      scrubSource?.disconnect();
    } catch {
      // Already stopped or disconnected.
    }
    scrubSource = null;
    scrubFilter = null;
    scrubGain = null;
    pinkBuffer = null;
    whiteBuffer = null;
    masterGain = null;
    if (ctx) {
      void ctx.close().catch(() => {
        // Ignore close errors.
      });
      ctx = null;
    }
  }

  return {
    isMuted: () => muted,
    setMuted,
    playSnapPlace,
    playPaperFlip,
    playBumpWarning,
    playButtonClick,
    playSnowToggle,
    onFoldScrub,
    dispose,
  };
}
