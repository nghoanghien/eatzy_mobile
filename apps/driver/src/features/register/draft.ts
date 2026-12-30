import type { FormValues } from "@/shared/form/fields";

/** An application that has not been sent yet. */
export interface Draft {
  userId: number;
  /** The step that was open. */
  index: number;
  values: FormValues;
}

const KEPT = "kept:";
const mapValues = (values: FormValues, change: (value: string) => string) =>
  Object.fromEntries(Object.entries(values).flatMap(([id, value]) => (change(value) ? [[id, change(value)]] : [])));

/**
 * As it is saved. The photos go by their name only, because an iPhone moves the folder of an app with every update.
 * One that is still outside the folder would be gone the next time.
 */
export const pack = (values: FormValues, folder: string): FormValues =>
  mapValues(values, (value) =>
    value.startsWith(folder) ? KEPT + value.slice(folder.length) : /^(file|content):/.test(value) ? "" : value,
  );

export const unpack = (values: FormValues, folder: string): FormValues =>
  mapValues(values, (value) => (value.startsWith(KEPT) ? folder + value.slice(KEPT.length) : value));

/** The draft of this user in what was saved, if there is one that can be read. */
export function readDraft(saved: string | null | undefined, userId: number | undefined, folder: string): Draft | null {
  if (!saved || userId === undefined) return null;
  try {
    const draft = JSON.parse(saved) as Partial<Draft>;
    if (draft.userId !== userId || typeof draft.index !== "number" || !draft.values) return null;
    return { userId, index: draft.index, values: unpack(draft.values, folder) };
  } catch {
    return null;
  }
}
