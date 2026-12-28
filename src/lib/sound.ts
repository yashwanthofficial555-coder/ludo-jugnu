/** All sound effects are synthesised with the Web Audio API — no audio files. */
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function audio() {
  if (!enabled || typeof window === "undefined") return null;
  // Browsers block audio until the player has tapped or pressed something.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  if (!ctx) {
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, duration: number, type: OscillatorType = "sine", volume = 0.15, delay = 0, slideTo?: number) {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sfx = {
  dice() {
    for (let i = 0; i < 7; i++) {
      tone(220 + Math.random() * 500, 0.045, "square", 0.05, i * 0.07 + Math.random() * 0.02);
    }
  },
  hop() {
    tone(520, 0.08, "triangle", 0.12, 0, 760);
  },
  capture() {
    tone(700, 0.35, "sawtooth", 0.12, 0, 90);
    tone(160, 0.25, "square", 0.08, 0.2, 60);
  },
  home() {
    [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.18, "triangle", 0.13, i * 0.08));
  },
  power() {
    tone(300, 0.3, "sine", 0.14, 0, 1400);
  },
  turn() {
    tone(880, 0.12, "sine", 0.08);
    tone(1175, 0.14, "sine", 0.08, 0.09);
  },
  win() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.28, "triangle", 0.15, i * 0.13));
  },
  pop() {
    tone(420, 0.09, "sine", 0.12, 0, 840);
  },
};
