import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { URL } from "node:url";

test("Restaurant chime contains playable PCM samples rather than an empty WAV header", () => {
  const wav = readFileSync(
    new URL("../../../../assets/sounds/new-order.wav", import.meta.url),
  );
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
  const duration = (wav.length - 44) / 2 / wav.readUInt32LE(24);
  assert.ok(duration >= 1 && duration <= 3);
  let peak = 0;
  for (let offset = 44; offset < wav.length; offset += 2)
    peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)));
  assert.ok(peak > 0 && peak < 16384);
});
