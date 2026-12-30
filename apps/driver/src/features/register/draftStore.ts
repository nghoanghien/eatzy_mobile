import { copyAsync, deleteAsync, documentDirectory, getInfoAsync, makeDirectoryAsync } from "expo-file-system";
import { appStoreStorage, useAuthStore } from "@repo/store";
import type { FormValues } from "@/shared/form/fields";
import { pack, readDraft, type Draft } from "./draft";

const KEY = "driver-application";
/** Only this app can read it. The folder that photos are picked into is emptied by the system. */
const FOLDER = `${documentDirectory}application/`;

/** What the user who is signed in has filled in so far. */
export const loadDraft = (): Draft | null =>
  readDraft(appStoreStorage.getString(KEY), useAuthStore.getState().user?.id, FOLDER);

export const saveDraft = ({ values, ...draft }: Draft) =>
  appStoreStorage.set(KEY, JSON.stringify({ ...draft, values: pack(values, FOLDER) }));

export function clearDraft() {
  appStoreStorage.remove(KEY);
  void deleteAsync(FOLDER, { idempotent: true }).catch(() => undefined);
}

/** Puts a photo that was just picked with the draft, and gives back its new address. */
export async function keepPhoto(id: string, uri: string): Promise<string> {
  try {
    await makeDirectoryAsync(FOLDER, { intermediates: true });
    // Another name each time: a picture under the same address would not be drawn again
    const kept = `${FOLDER}${id}-${Date.now()}.${/\.(png|webp)$/i.exec(uri)?.[1] ?? "jpg"}`;
    await copyAsync({ from: uri, to: kept });
    return kept;
  } catch {
    // A full phone: it can still be sent, only not come back to
    return uri;
  }
}

export function dropPhoto(uri: string | undefined) {
  if (uri?.startsWith(FOLDER)) void deleteAsync(uri, { idempotent: true }).catch(() => undefined);
}

/** The photos of a draft that are no longer on the phone. */
export async function lostPhotos(values: FormValues): Promise<string[]> {
  const photos = Object.entries(values).filter(([, value]) => value.startsWith(FOLDER));
  const found = await Promise.all(photos.map(([, uri]) => getInfoAsync(uri).catch(() => ({ exists: true }))));
  return photos.flatMap(([id], i) => (found[i]!.exists ? [] : [id]));
}
