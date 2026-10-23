import { useCallback } from "react";
import { create } from "zustand";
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

interface DriverProfileMockState {
  profile: DriverProfileWithKyc;
  kycHistory: DriverKycRevision[];
  isUpdating: boolean;
  setProfile: (updater: (prev: DriverProfileWithKyc) => DriverProfileWithKyc) => void;
  setKycHistory: (updater: (prev: DriverKycRevision[]) => DriverKycRevision[]) => void;
  setIsUpdating: (val: boolean) => void;
}

const useDriverProfileMockStore = create<DriverProfileMockState>((set) => ({
  profile: INITIAL_MOCK_DRIVER_PROFILE,
  kycHistory: INITIAL_MOCK_KYC_HISTORY,
  isUpdating: false,
  setProfile: (updater) => set((state) => ({ profile: updater(state.profile) })),
  setKycHistory: (updater) => set((state) => ({ kycHistory: updater(state.kycHistory) })),
  setIsUpdating: (val) => set({ isUpdating: val }),
}));

export function useDriverProfile() {
  const profile = useDriverProfileMockStore((s) => s.profile);
  const kycHistory = useDriverProfileMockStore((s) => s.kycHistory);
  const isUpdating = useDriverProfileMockStore((s) => s.isUpdating);
  const setProfile = useDriverProfileMockStore((s) => s.setProfile);
  const setKycHistory = useDriverProfileMockStore((s) => s.setKycHistory);
  const setIsUpdating = useDriverProfileMockStore((s) => s.setIsUpdating);

  const updateProfile = useCallback(
    (patch: UpdateDriverProfileDto, options?: { onSuccess?: () => void }) => {
      setIsUpdating(true);
      setTimeout(() => {
        setProfile((prev) => ({
          ...prev,
          ...patch,
          user: patch.user ? { ...prev.user, ...patch.user } : prev.user,
        }));
        setIsUpdating(false);
        toast.success("Cập nhật hồ sơ thành công", {
          description: "Thông tin cá nhân của bạn đã được lưu cục bộ.",
        });
        options?.onSuccess?.();
      }, 300);
    },
    [setIsUpdating, setProfile]
  );

  const submitKycRevision = useCallback(
    async (patch: DriverKycDocuments) => {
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
    },
    [setKycHistory, setProfile]
  );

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
