export type UiSoundName =
  | "tap"
  | "open"
  | "close"
  | "count1"
  | "count2"
  | "count3"
  | "count4"
  | "count5"
  | "count6"
  | "added"
  | "removed"
  | "like"
  | "unlike"
  | "grab"
  | "tick"
  | "slideBack"
  | "confirmed"
  | "ordered"
  | "sent"
  | "received"
  | "ping"
  | "found"
  | "success"
  | "warning"
  | "error";

let play: ((name: UiSoundName) => void) | null = null;

/** For apps that have sounds for the interface; the others stay silent. */
export function configureUiSound(player: ((name: UiSoundName) => void) | null): void {
  play = player;
}

/** The answer to something the user has just done. Not for scrolling, typing or plain links. */
export function playUiSound(name: UiSoundName): void {
  play?.(name);
}

const STEPS = 6;

/** A number that went up or down to `count`: the higher, the higher the note. */
export function playCountSound(count: number): void {
  playUiSound(count < 1 ? "removed" : (`count${((count - 1) % STEPS) + 1}` as UiSoundName));
}
