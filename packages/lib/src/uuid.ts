/** A random id (UUID v4). Hermes has no `crypto`; this only has to tell requests apart, not to keep a secret. */
export const makeUuid = (): string =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const digit = Math.floor(Math.random() * 16);
    return (c === "x" ? digit : (digit & 0x3) | 0x8).toString(16);
  });
