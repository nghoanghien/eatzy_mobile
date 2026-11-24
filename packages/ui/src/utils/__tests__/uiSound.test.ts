import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { configureUiSound, playCountSound, playUiSound, type UiSoundName } from "../uiSound";

const listen = () => {
  const heard: UiSoundName[] = [];
  configureUiSound((name) => heard.push(name));
  return heard;
};

describe("Interface sounds", () => {
  afterEach(() => configureUiSound(null));

  it("stays silent in an app that has no sounds", () => {
    configureUiSound(null);
    assert.doesNotThrow(() => playUiSound("tap"));
  });

  it("climbs with the number and starts over after the sixth note", () => {
    const heard = listen();
    [1, 2, 6, 7, 12, 13].forEach(playCountSound);
    assert.deepEqual(heard, ["count1", "count2", "count6", "count1", "count6", "count1"]);
  });

  it("says that nothing is left", () => {
    const heard = listen();
    playCountSound(0);
    assert.deepEqual(heard, ["removed"]);
  });
});
