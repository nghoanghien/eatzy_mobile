import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { driverApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";
import type { DriverProfile } from "@repo/types";

export const PROFILE_KEY = ["auth", "driver-profile"] as const;
type Changes = Omit<Parameters<typeof driverApi.updateDriverProfile>[0], "id">;

/** Who drives, with what, and which documents were approved. */
export function useMyProfile() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async (): Promise<DriverProfile> => {
      const { data } = await driverApi.getMyProfile();
      if (!data) throw new Error("There is no driver profile for this account.");
      return data;
    },
    staleTime: 60_000,
    meta: { skipGlobalError: true },
  });
  const { data: profile } = query;

  const { mutateAsync, isPending: isSaving } = useMutation({
    mutationFn: async (changes: Changes) => {
      if (!profile) throw new Error("Your profile has not been loaded yet.");
      return driverApi.updateDriverProfile({ ...changes, id: profile.id });
    },
    meta: { skipGlobalError: true },
  });
  /** Says whether it worked, and never throws. */
  const save = async (changes: Changes, done: string) => {
    try {
      await mutateAsync(changes);
      await client.invalidateQueries({ queryKey: PROFILE_KEY });
      // The name is also on the card of the account
      const { user, setUser } = useAuthStore.getState();
      if (user && changes.user?.name) setUser({ ...user, name: changes.user.name });
      sileo.success({ title: done });
      return true;
    } catch (error) {
      sileo.error({ title: "Could not save", description: getErrorMessage(error) });
      return false;
    }
  };
  return { ...query, profile, isSaving, save, reload: () => client.invalidateQueries({ queryKey: PROFILE_KEY }) };
}
