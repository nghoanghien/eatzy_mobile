import { useCallback, useState } from "react";
import type { UpdateDriverProfileDto } from "@repo/types";
import { toast } from "@repo/ui";
import {
  INITIAL_MOCK_DRIVER_PROFILE,
  INITIAL_MOCK_KYC_HISTORY,
  type DriverKycDocuments,
  type DriverKycRevision,
  type DriverProfileWithKyc,
} from "../data/mockProfileData";

const PAGE_SIZE = 5;

/**
 * Local mock driver profile hook.
 */
export function useDriverProfile() {
  const [profile, setProfile] = useState<DriverProfileWithKyc>(INITIAL_MOCK_DRIVER_PROFILE);
  const [kycHistory, setKycHistory] = useState<DriverKycRevision[]>(INITIAL_MOCK_KYC_HISTORY);
  const [isUpdating, setIsUpdating] = useState(false);

  const updateProfile = useCallback((patch: UpdateDriverProfileDto) => {
    setIsUpdating(true);
    setTimeout(() => {
      setProfile((prev) => ({ ...prev, ...patch }));
      setIsUpdating(false);
      toast.success("Profile Updated (Mock)", {
        description: "Your information has been saved locally.",
      });
    }, 300);
  }, []);

  const submitKycRevision = useCallback(async (patch: DriverKycDocuments) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    setProfile((prev) => {
      const currentState = prev.kycRevisionState ?? {
        activeRevisionNumber: 1,
        legacyApproved: false,
        pendingRevision: null,
      };
      const nextRevisionNumber =
        currentState.pendingRevision?.revisionNumber ?? currentState.activeRevisionNumber + 1;
      const mergedDocuments: DriverKycDocuments = {
        ...(currentState.pendingRevision?.documents ?? {}),
        ...patch,
      };
      return {
        ...prev,
        kycRevisionState: {
          ...currentState,
          pendingRevision: {
            revisionNumber: nextRevisionNumber,
            lockVersion: (currentState.pendingRevision?.lockVersion ?? 0) + 1,
            documents: mergedDocuments,
          },
        },
      };
    });

    setKycHistory((prev) => {
      const latestRevision = prev[0]?.revisionNumber ?? 1;
      const hasPending = prev.some((item) => item.status === "PENDING");
      if (hasPending) {
        return prev.map((item) =>
          item.status === "PENDING"
            ? { ...item, submittedAt: new Date().toISOString() }
            : item
        );
      }
      return [
        {
          id: Date.now(),
          revisionNumber: latestRevision + 1,
          status: "PENDING",
          reviewSource: "MANUAL",
          submittedAt: new Date().toISOString(),
          reason: null,
        },
        ...prev,
      ];
    });
  }, []);

  const getKycHistory = useCallback(
    async (page: number) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const pages = Math.max(1, Math.ceil(kycHistory.length / PAGE_SIZE));
      const start = page * PAGE_SIZE;
      return {
        result: kycHistory.slice(start, start + PAGE_SIZE),
        pages: kycHistory.length === 0 ? 0 : pages,
      };
    },
    [kycHistory]
  );

  const refresh = useCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 400));
  }, []);

  return {
    profile,
    isLoading: false,
    isError: false,
    error: null,
    refetch: async () => ({ data: profile }),
    updateProfile,
    submitKycRevision,
    getKycHistory,
    isUpdating,
    refresh,
  };
}
