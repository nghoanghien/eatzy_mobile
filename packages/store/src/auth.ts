import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { IUserLogin } from "@repo/types";
import { zustandStorage, clearStorage, EATZY_QUERY_ID } from "./storage";
import { secureStorage } from "./secureStorage";

export type AuthState = {
  token: string | null;
  user: IUserLogin | null;
  isAuthenticated: boolean;
  setLogin: (token: string, user: IUserLogin, refreshToken?: string) => void;
  setUser: (user: IUserLogin | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
  clearAuth: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      setToken: (token) => set({ token, isAuthenticated: Boolean(token) }),
      setUser: (user) => set({ user }),
      setLogin: (token, user, refreshToken) => {
        if (refreshToken) {
          secureStorage.setRefreshToken(refreshToken);
        }
        set({ token, user, isAuthenticated: true });
      },
      logout: () => {
        clearStorage(EATZY_QUERY_ID);
        secureStorage.clearRefreshToken();
        set({ token: null, user: null, isAuthenticated: false });
      },
      clearAuth: () => {
        clearStorage(EATZY_QUERY_ID);
        secureStorage.clearRefreshToken();
        set({ token: null, user: null, isAuthenticated: false });
      },
    }),
    {
      name: "eatzy-auth-storage",
      storage: createJSONStorage(() => zustandStorage),
      // SECURITY: Only persist user info, NEVER persist raw access token in unencrypted state
      partialize: (state) => ({ user: state.user }),
    }
  )
);
