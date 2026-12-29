import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { createCustomerProfile, getMyCustomerProfile, updateCustomerProfile } from "../api";
import type { CustomerProfileInput } from "@repo/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ResCustomerProfileDTO } from "@repo/types";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";

export const useCustomerProfile = () => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery<ResCustomerProfileDTO | null>({
    queryKey: ["customer", "profile", "me"],
    queryFn: async () => {
      try {
        return (await getMyCustomerProfile()).data ?? null;
      } catch (error) {
        // Somebody who has just registered has an account, and no profile until the first time it is saved
        const { statusCode, message } = error as { statusCode?: number; message?: string };
        if (statusCode === 400 && message === "Customer profile not found for current user") return null;
        throw error;
      }
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (input: CustomerProfileInput) =>
      data === null ? createCustomerProfile(input) : updateCustomerProfile(input),
    meta: { skipGlobalError: true },
    onSuccess: (_answer, input) => {
      sileo.success({
        actionType: "profile_update_success",
        title: "Update Successful",
        description: "Your personal info has been saved.",
        avatarUrl: input.user?.avatar ?? data?.user?.avatar
      });
      void queryClient.invalidateQueries({ queryKey: ["customer", "profile", "me"] });
      void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
    onError: (error) => {
      sileo.error({
        actionType: "profile_update_error",
        title: "Update Failed",
        description: getErrorMessage(error)
      });
    }
  });

  return {
    profile: data ?? null,
    isLoading,
    isError,
    error,
    refetch,
    updateProfile: updateProfileMutation.mutate,
    isUpdating: updateProfileMutation.isPending,
    refresh: useCallback(async () => {
      await Promise.all([
        queryClient.resetQueries({ queryKey: ["customer", "profile", "me"] }),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    }, [queryClient]),
  };
};
