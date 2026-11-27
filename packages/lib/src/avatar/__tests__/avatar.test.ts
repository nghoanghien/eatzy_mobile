import assert from "node:assert/strict";
import { test } from "node:test";
import { drawnAvatar, personPhoto, realPhoto } from "..";

test("somebody keeps the same drawing, and the name stays on the phone", () => {
  const drawing = drawnAvatar("Nguyễn Hoàng Ý");
  assert.equal(drawnAvatar(" nguyễn hoàng ý "), drawing);
  assert.notEqual(drawnAvatar("Trần Mai"), drawing);
  assert.ok(!/nguy|ho%C3|hoàng/i.test(drawing));
});

test("the hair goes with the gender, where that is known", () => {
  assert.match(drawnAvatar("An", "FEMALE"), /top=bigHair.*facialHairProbability=0$/);
  assert.match(drawnAvatar("An", "male"), /top=shaggy/);
  assert.equal(drawnAvatar("An", "OTHER"), drawnAvatar("An"));
});

test("without a gender the middle name decides, and otherwise there is no beard", () => {
  assert.equal(drawnAvatar("Phan Thị Hoa"), drawnAvatar("Phan Thị Hoa", "FEMALE"));
  assert.equal(drawnAvatar("Lê Văn Nam"), drawnAvatar("Lê Văn Nam", "MALE"));
  assert.equal(drawnAvatar("Lê Văn Nam", "FEMALE").includes("bigHair"), true);
  assert.match(drawnAvatar("Bùi Thu Hải"), /facialHairProbability=0$/);
  assert.ok(!drawnAvatar("Bùi Thu Hải").includes("top="));
});

test("a stand-in picture is no photo", () => {
  assert.equal(realPhoto("https://placehold.co/400x400?text=Tai+xe"), undefined);
  assert.equal(realPhoto(""), undefined);
  assert.equal(personPhoto("https://cdn.eatzy.test/a.jpg", "An"), "https://cdn.eatzy.test/a.jpg");
  assert.equal(personPhoto(null, "An", "MALE"), drawnAvatar("An", "MALE"));
});
