import { createContext, useContext } from "react";

export interface AuthDrawerContextType {
  /**
   * Snappy slide-down exit animation (200ms) with callback when complete.
   * Useful for route navigation so drawer exits smoothly before new screen mounts.
   */
  animateExit: (onComplete?: () => void) => void;
  /**
   * Flag indicating that exit animation is currently running
   */
  isExiting: boolean;
}

export const AuthDrawerContext = createContext<AuthDrawerContextType>({
  animateExit: (cb) => cb?.(),
  isExiting: false,
});

export const useAuthDrawer = () => useContext(AuthDrawerContext);
