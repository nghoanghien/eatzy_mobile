// Makes the sounds of the interface: `node render.mjs` writes android/src/main/res/raw/ui_*.wav, which iOS plays as well.
//
// The recipes (pitches, lengths, envelopes) follow the component sounds of Pin UI,
// https://github.com/shadcn-labs/Pin-UI, Copyright (c) shadcn-labs, MIT License.
// There a browser makes them while they play; here they are worked out once.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const RATE = 44100;
const DRIVE = 1.6;
const OUT = path.join(import.meta.dirname, "android/src/main/res/raw");
/** Each step sounds right after the last, whatever the number of dishes. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

const ramp = (from, to, t) => from * (to / from) ** Math.min(Math.max(t, 0), 1);

/** Always the same noise, so that the files only change with the recipes. */
function noiseSource(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
}

/** Second-order filter whose frequency may move (RBJ cookbook). */
function filter(type, q) {
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x, freq) => {
    const w = (2 * Math.PI * freq) / RATE;
    const alpha = Math.sin(w) / (2 * q);
    const cos = Math.cos(w);
    const [b0, b1, b2] = type === "bandpass" ? [alpha, 0, -alpha] : [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / (1 + alpha);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    return y;
  };
}

const wave = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  triangle: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
};

/** A note, gliding to `to` when given. */
const tone = ({ freq, to = freq, dur = 0.18, glide = dur, type = "sine", vol = 0.12, at = 0, attack = 0.012 }) => ({
  end: at + dur,
  make() {
    let phase = 0;
    return (t) => {
      const s = t - at;
      if (s < 0 || s > dur) return 0;
      phase += ramp(freq, to, s / glide) / RATE;
      const gain = s < attack ? ramp(0.0001, vol, s / attack) : ramp(vol, 0.0001, (s - attack) / (dur - attack));
      return wave[type](phase) * gain;
    };
  },
});

/** A short knock: noise that dies away through a band. */
const hit = ({ freq = 1200, q = 1.2, vol = 0.06, dur = 0.06, at = 0 }) => ({
  end: at + dur,
  make() {
    const noise = noiseSource(7);
    const band = filter("bandpass", q);
    return (t) => {
      const s = t - at;
      return s < 0 || s > dur ? 0 : band(noise() * (1 - s / dur) ** 3, freq) * vol;
    };
  },
});

/** Noise whose band moves: air. */
const swish = ({ from, to, dur, vol, at = 0 }) => ({
  end: at + dur,
  make() {
    const noise = noiseSource(11);
    const band = filter("bandpass", 1.2);
    const attack = dur * 0.35;
    return (t) => {
      const s = t - at;
      if (s < 0 || s > dur) return 0;
      const gain = s < attack ? ramp(0.0001, vol, s / attack) : ramp(vol, 0.0001, (s - attack) / (dur - attack));
      return band(noise(), ramp(from, to, s / dur)) * gain;
    };
  },
});

const chord = (notes, step, dur, vol) => notes.map((n, i) => tone({ freq: SCALE[n], dur, vol, at: i * step }));

/** Loudness (peak) and layers of each sound. What is heard often is quieter. */
const SOUNDS = {
  tap: [
    0.7,
    [
      tone({ freq: 250, to: 105, dur: 0.06, vol: 0.27, type: "triangle", attack: 0.003 }),
      hit({ freq: 2900, q: 1.1, vol: 0.3, dur: 0.045 }),
      tone({ freq: 560, to: 300, dur: 0.13, vol: 0.08, at: 0.014 }),
    ],
  ],
  open: [
    0.75,
    [hit({ freq: 1500, vol: 0.045, dur: 0.07 }), tone({ freq: 392, to: 784, dur: 0.24, type: "triangle", vol: 0.075 })],
  ],
  close: [
    0.65,
    [
      tone({ freq: 700, to: 320, dur: 0.2, type: "triangle", vol: 0.065 }),
      hit({ freq: 700, vol: 0.035, dur: 0.09, at: 0.1 }),
    ],
  ],
  ...Object.fromEntries(
    SCALE.map((freq, i) => [
      `count${i + 1}`,
      [0.85, [hit({ freq: 2000, vol: 0.05, dur: 0.06 }), tone({ freq, dur: 0.16, type: "triangle", vol: 0.11 })]],
    ]),
  ),
  added: [
    0.95,
    [
      hit({ freq: 2000, vol: 0.05, dur: 0.06 }),
      tone({ freq: SCALE[0], dur: 0.16, type: "triangle", vol: 0.11 }),
      tone({ freq: SCALE[3], dur: 0.5, vol: 0.085, at: 0.09 }),
      tone({ freq: SCALE[5], dur: 0.65, vol: 0.06, at: 0.15 }),
    ],
  ],
  removed: [
    0.8,
    [
      tone({ freq: 520, to: 260, dur: 0.16, type: "triangle", vol: 0.09 }),
      hit({ freq: 700, vol: 0.05, dur: 0.09, at: 0.05 }),
    ],
  ],
  like: [
    0.9,
    [tone({ freq: SCALE[2], dur: 0.11, vol: 0.13 }), tone({ freq: SCALE[5], dur: 0.18, vol: 0.1, at: 0.055 })],
  ],
  unlike: [0.75, [tone({ freq: 420, to: 262, dur: 0.14, vol: 0.08 })]],
  grab: [0.7, [hit({ freq: 900, vol: 0.04, dur: 0.05 })]],
  tick: [0.6, [hit({ freq: 2600, q: 2.4, vol: 0.028, dur: 0.035 })]],
  slide_back: [0.75, [tone({ freq: 330, to: 208, dur: 0.16, type: "triangle", vol: 0.07 })]],
  confirmed: [
    0.95,
    [
      hit({ freq: 2000, vol: 0.05, dur: 0.06 }),
      tone({ freq: SCALE[2], dur: 0.16, type: "triangle", vol: 0.11 }),
      tone({ freq: SCALE[4], dur: 0.3, type: "triangle", vol: 0.1, at: 0.08 }),
    ],
  ],
  ordered: [
    0.98,
    [
      ...chord([0, 2, 3], 0.075, 0.3, 0.11),
      tone({ freq: SCALE[5], dur: 0.6, vol: 0.09, at: 0.225 }),
      hit({ freq: 3000, vol: 0.035, dur: 0.05 }),
    ],
  ],
  sent: [
    0.8,
    [
      swish({ from: 900, to: 3200, dur: 0.22, vol: 0.05 }),
      tone({ freq: 420, to: 760, dur: 0.16, glide: 0.096, vol: 0.32, attack: 0.006 }),
      tone({ freq: 1520, dur: 0.18, vol: 0.06, at: 0.05, attack: 0.006 }),
    ],
  ],
  received: [
    0.95,
    [
      tone({ freq: 587.33, dur: 0.32, vol: 0.22, type: "triangle", attack: 0.006 }),
      tone({ freq: 1174.66, dur: 0.22, vol: 0.04, attack: 0.006 }),
      tone({ freq: 880, dur: 0.42, vol: 0.24, type: "triangle", at: 0.09, attack: 0.006 }),
      tone({ freq: 1760, dur: 0.3, vol: 0.05, at: 0.09, attack: 0.006 }),
    ],
  ],
  // Again and again while a driver is looked for: soft, and gone before the next one
  ping: [
    0.4,
    [
      tone({ freq: 1174.66, dur: 0.5, vol: 0.1, attack: 0.008 }),
      tone({ freq: 2349.32, dur: 0.22, vol: 0.02, attack: 0.008 }),
      tone({ freq: 1174.66, dur: 0.4, vol: 0.025, at: 0.2, attack: 0.02 }),
    ],
  ],
  found: [
    0.98,
    [
      hit({ freq: 2400, vol: 0.05, dur: 0.05 }),
      tone({ freq: SCALE[2], dur: 0.22, type: "triangle", vol: 0.1, attack: 0.006 }),
      tone({ freq: SCALE[3], dur: 0.24, type: "triangle", vol: 0.1, at: 0.1, attack: 0.006 }),
      tone({ freq: SCALE[5], dur: 0.7, type: "triangle", vol: 0.11, at: 0.2, attack: 0.006 }),
      tone({ freq: SCALE[5] * 2, dur: 0.45, vol: 0.03, at: 0.2, attack: 0.006 }),
    ],
  ],
  success: [
    0.95,
    [tone({ freq: SCALE[3], dur: 0.7, vol: 0.085 }), tone({ freq: SCALE[5], dur: 0.9, vol: 0.06, at: 0.06 })],
  ],
  warning: [
    0.9,
    [
      tone({ freq: 880, dur: 0.2, vol: 0.2, type: "triangle", attack: 0.006 }),
      tone({ freq: 659.25, dur: 0.34, vol: 0.2, type: "triangle", at: 0.11, attack: 0.006 }),
    ],
  ],
  error: [
    0.95,
    [
      tone({ freq: 330, to: 262, dur: 0.14, type: "triangle", vol: 0.1 }),
      tone({ freq: 262, to: 175, dur: 0.26, type: "triangle", vol: 0.1, at: 0.12 }),
    ],
  ],
};

mkdirSync(OUT, { recursive: true });
for (const [name, [peak, layers]] of Object.entries(SOUNDS)) {
  const length = Math.ceil((Math.max(...layers.map((l) => l.end)) + 0.02) * RATE);
  const play = layers.map((l) => l.make());
  const soften = filter("lowpass", 0.707);
  const samples = Array.from({ length }, (_, i) =>
    soften(
      play.reduce((sum, f) => sum + f(i / RATE), 0),
      5200,
    ),
  );
  // Rounding the tops off makes a sound louder at the same peak, which a phone speaker needs
  const top = Math.max(...samples.map(Math.abs));
  const level = (s) => ((peak * 32767) / Math.tanh(DRIVE)) * Math.tanh((DRIVE * s) / top);

  const wav = Buffer.alloc(44 + length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + length * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(length * 2, 40);
  samples.forEach((s, i) => wav.writeInt16LE(Math.round(level(s)), 44 + i * 2));
  writeFileSync(path.join(OUT, `ui_${name}.wav`), wav);
}
