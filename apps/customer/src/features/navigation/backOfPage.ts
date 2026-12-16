/** What the back button in the bar of a tablet does, for a page that has more to do than go back. */
export const backOfPage = {
  current: null as (() => void) | null,
  /** For an effect: gives back what ends it. */
  hold(leave: () => void) {
    backOfPage.current = leave;
    return () => {
      if (backOfPage.current === leave) backOfPage.current = null;
    };
  },
};
