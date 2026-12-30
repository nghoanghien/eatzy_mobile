import { restaurantApi, userApi } from "@repo/api";
import type { Restaurant, RestaurantOwner, RestaurantType, UpdateRestaurantRequest } from "@repo/types";
import type { ListParams } from "@/hooks/useAdminList";

/** A store, or the empty one that a new store starts from. */
export type StoreRow = Restaurant | { id: 0 };

export const NEW_STORE: StoreRow = { id: 0 };

export const isStore = (row: StoreRow): row is Restaurant => row.id !== 0;

/** The accounts that may own a store. */
export const OWNERS = "role.name ~~ 'RESTAURANT'";

const accountsWhere = async (filter: string) =>
  ((await userApi.getAllUsers({ filter, size: 100 })).data?.result ?? []) as RestaurantOwner[];

export const lockedOwnerIds = async () => (await accountsWhere(`isActive:false and ${OWNERS}`)).map(({ id }) => id);

/** The server sends a list, whatever the type of the app says. */
const typesOf = (types?: RestaurantType | RestaurantType[] | null) =>
  ([] as (RestaurantType | null | undefined)[]).concat(types).filter((type) => !!type);

const idsOf = (types?: { id: number } | { id: number }[]) =>
  ([] as ({ id: number } | undefined)[])
    .concat(types)
    .flatMap((type) => type?.id ?? [])
    .sort((a, b) => a - b)
    .join();

/** The stores with their owners: the server keeps accounts elsewhere and gives only `ownerId`. */
export async function loadStores(params: ListParams) {
  const answer = await restaurantApi.getAllRestaurants(params);
  if (!answer.data) return answer;
  const ids = [...new Set(answer.data.result.flatMap(({ ownerId }) => ownerId ?? []))];
  // A store without the name of its owner is better than no list
  const accounts = ids.length ? await accountsWhere(`id in [${ids.join(",")}]`).catch(() => []) : [];
  const owners = new Map(accounts.map(({ id, name, isActive }) => [id, { id, name, isActive }]));
  const result = answer.data.result.map((store) => {
    const foodTypes = typesOf(store.restaurantTypes);
    return { ...store, owner: owners.get(store.ownerId ?? 0), foodTypes, restaurantTypes: foodTypes[0] };
  });
  return { ...answer, data: { ...answer.data, result } };
}

/** What was asked for but did not change. The server leaves out some fields of a store without saying so. */
export const notKept = (asked: UpdateRestaurantRequest, saved?: Partial<Restaurant> | null) => [
  ...(
    [
      ["commissionRate", "commission"],
      ["avatarUrl", "logo"],
      ["coverImageUrl", "cover photo"],
    ] as const
  )
    .filter(([key]) => saved && String(asked[key] ?? "") !== String(saved[key] ?? ""))
    .map(([, label]) => label),
  ...(saved && asked.restaurantTypes && idsOf(asked.restaurantTypes) !== idsOf(saved.restaurantTypes)
    ? ["food types"]
    : []),
];
