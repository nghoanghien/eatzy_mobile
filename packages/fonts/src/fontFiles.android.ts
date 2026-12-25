import type { FontName } from "./fontNames";

/** Nothing for JavaScript to load: the native part of `@repo/app-ui` brings the files and loads them as the app starts. */
export const fontFiles: Partial<Record<FontName, number>> = {};
