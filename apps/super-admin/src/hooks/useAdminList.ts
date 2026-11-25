import { usePagedList } from "@repo/app-ui/kit";

export type { ListParams } from "@repo/app-ui/kit";

/** The keys start with `admin-`: what they hold is about people and must not be written to the phone's storage. */
export const useAdminList = <T extends { id: number | string }>(
  key: `admin-${string}`,
  ...rest: Parameters<typeof usePagedList<T>> extends [string, ...infer Rest] ? Rest : never
) => usePagedList<T>(key, ...rest);

export type AdminList<T extends { id: number | string }> = ReturnType<typeof useAdminList<T>>;
