import type { RestaurantDto } from "../../services/restaurant-api/contracts";
import type { StoreApplication } from "../../services/restaurant-api/store";

/** What the owner fills in. The photos are addresses on the phone until they are sent. */
export interface StoreForm {
  name: string;
  contactPhone: string;
  description: string;
  typeId?: number;
  address: string;
  latitude?: number;
  longitude?: number;
  avatarUrl: string;
  coverImageUrl: string;
}

const EMPTY: StoreForm = {
  name: "",
  contactPhone: "",
  description: "",
  address: "",
  avatarUrl: "",
  coverImageUrl: "",
};
/** The server keeps no longer ones. */
export const MAX_ABOUT = 255;

/** A store that was refused is filled in already. */
export const formOf = (store?: RestaurantDto | null): StoreForm =>
  store
    ? {
        name: store.name,
        contactPhone: store.contactPhone ?? "",
        description: store.description ?? "",
        typeId: store.restaurantTypes?.id,
        address: store.address,
        latitude: store.latitude,
        longitude: store.longitude,
        avatarUrl: store.avatarUrl ?? "",
        coverImageUrl: store.coverImageUrl ?? "",
      }
    : EMPTY;

/** What is wrong with each field; nothing when the form can be sent. */
export function issuesOf(form: StoreForm): Partial<Record<keyof StoreForm, string>> {
  const digits = form.contactPhone.replace(/\D/g, "").length;
  return {
    ...(form.name.trim().length < 2 && { name: "At least 2 letters." }),
    ...((!/^\+?[\d ()-]+$/.test(form.contactPhone.trim()) || digits < 8 || digits > 15) && {
      contactPhone: "Enter a valid phone number.",
    }),
    ...(form.typeId === undefined && { typeId: "Choose what you mostly sell." }),
    ...((form.address.trim().length < 5 || form.latitude === undefined || form.longitude === undefined) && {
      address: "Choose the place of your store.",
    }),
    ...(!form.avatarUrl && { avatarUrl: "Choose a logo." }),
  };
}

/** Without what was left empty. */
export function applicationOf({ description, coverImageUrl, ...form }: StoreForm): StoreApplication {
  return {
    ...form,
    ...(description.trim() && { description: description.trim() }),
    ...(coverImageUrl && { coverImageUrl }),
  };
}

const TEXTS = ["name", "contactPhone", "description", "address", "avatarUrl", "coverImageUrl"] as const;

/**
 * What this user had filled in when the app was closed. The photos have to be chosen again: the phone empties the
 * folder they were picked into.
 */
export function readForm(saved: string | null | undefined, userId: number | undefined): StoreForm | null {
  if (!saved || userId === undefined) return null;
  try {
    const draft = JSON.parse(saved) as { userId?: unknown; form?: Partial<StoreForm> } | null;
    if (draft?.userId !== userId || !draft.form) return null;
    const form = { ...EMPTY, ...draft.form };
    return TEXTS.every((key) => typeof form[key] === "string") ? form : null;
  } catch {
    return null;
  }
}

export const packForm = (userId: number, form: StoreForm) =>
  JSON.stringify({
    userId,
    form: Object.fromEntries(Object.entries(form).filter(([, value]) => !/^(file|content):/.test(String(value)))),
  });
