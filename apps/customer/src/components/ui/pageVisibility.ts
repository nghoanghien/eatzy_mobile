import { createContext, useContext } from "react";

/** `false` inside a tab that is mounted but not the one on screen. */
export const PageVisibleContext = createContext(true);

export const useIsPageVisible = () => useContext(PageVisibleContext);
