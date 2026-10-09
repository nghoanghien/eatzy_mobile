import React, { createContext, useContext } from "react";

export interface AuthDrawerContextType {
  /**
   * Triggers the drawer to slide down off-screen.
   * Invokes `onComplete` once the exit animation finishes.
   */
  animateExit: (onComplete?: () => void) => void;
  /**
   * True while the drawer is animating down off-screen.
   */
  isExiting: boolean;
}

export const AuthDrawerContext = createContext<AuthDrawerContextType>({
  animateExit: (onComplete) => onComplete?.(),
  isExiting: false,
});

export const useAuthDrawer = () => useContext(AuthDrawerContext);
