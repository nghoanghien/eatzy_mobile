import { createContext } from "react";

/** What the buttons of the bar at the top of a tablet do. The same functions for as long as the shell is there. */
export interface BarActions {
  onMenuPress: () => void;
  onBackPress: () => void;
  /** Leaves the list of restaurants on Home. */
  onLeaveList: () => void;
  onLogoPress: () => void;
  onOrdersPress: () => void;
  onMessagesPress: () => void;
  onSearchPress: () => void;
  onCartPress: () => void;
}

const nothing = () => {};

export const BarActionsContext = createContext<BarActions>({
  onMenuPress: nothing,
  onBackPress: nothing,
  onLeaveList: nothing,
  onLogoPress: nothing,
  onOrdersPress: nothing,
  onMessagesPress: nothing,
  onSearchPress: nothing,
  onCartPress: nothing,
});
