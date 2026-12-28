import type { LoaderLook } from "@repo/app-ui";

/** A spatula and the hat of a cook. */
export const LOADER_LOOK: LoaderLook = {
  name: [{ text: "Eatzy ", isGreen: true }, { text: "Restaurant" }],
  width: 34,
  height: 34,
  reach: 15,
  green:
    "M12.5 2h9A2.5 2.5 0 0 1 24 4.5V14a4 4 0 0 1-4 4h-1.2v12.2a1.8 1.8 0 0 1-3.6 0V18H14a4 4 0 0 1-4-4V4.5A2.5 2.5 0 0 1 12.5 2Zm1.1 4v7.5h1.7V6Zm2.55 0v7.5h1.7V6Zm2.55 0v7.5h1.7V6Z",
  ink: "M17 3c-3 0-5.6 1.6-7 4A7.5 7.5 0 0 0 8 21.7V24h18v-2.3A7.5 7.5 0 0 0 24 7c-1.4-2.4-4-4-7-4ZM8 26.5V29a2.5 2.5 0 0 0 2.5 2.5h13A2.5 2.5 0 0 0 26 29v-2.5Z",
};
