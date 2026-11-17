import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sileo } from "@repo/app-ui";

interface Options {
  /** What has to be loaded again. */
  refreshes: `admin-${string}`[];
  /** Said once it worked; what goes wrong is said by `configureApiRuntime`. */
  success?: { title: string; description?: string };
}

/** Changes something on the server. `run` says whether it worked, and never throws. */
export function useAdminMutation<Input>(change: (input: Input) => Promise<unknown>, { refreshes, success }: Options) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: change,
    onSuccess: () => {
      if (success) sileo.success(success);
      // Not waited for: the sheet can close while the list loads
      for (const key of refreshes) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
  const run = useCallback(
    (input: Input) =>
      mutateAsync(input).then(
        () => true,
        () => false,
      ),
    [mutateAsync],
  );
  return { run, isPending };
}
