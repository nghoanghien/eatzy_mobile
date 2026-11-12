import { useEffect, useState, useTransition } from "react";
// Not the one of expo-router: that renders the page again whenever the address changes
import { useNavigation } from "@react-navigation/native";

/** The end of the slide is not always reported, for one when the page is opened from a link. */
const SLIDE_LIMIT_MS = 700;
const NEXT_STAGE_MS = 50;

interface TransitionEvents {
  addListener: (event: "transitionEnd", listener: (e: { data: { closing: boolean } }) => void) => () => void;
}

/**
 * For pages that take long to render: 0 while the page slides in, then one more after the other up to `last`. With
 * little to render at 0 the page comes at the tap, and with nothing to render meanwhile it slides smoothly.
 */
export function useScreenStages(last: number) {
  const navigation = useNavigation() as unknown as TransitionEvents;
  const [stage, setStage] = useState(0);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const begin = () => startTransition(() => setStage((s) => Math.max(s, 1)));
    const timer = setTimeout(begin, SLIDE_LIMIT_MS);
    const unsubscribe = navigation.addListener("transitionEnd", (e) => {
      if (!e.data.closing) begin();
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [navigation, startTransition]);

  useEffect(() => {
    if (stage === 0 || stage >= last) return;
    const timer = setTimeout(() => startTransition(() => setStage(stage + 1)), NEXT_STAGE_MS);
    return () => clearTimeout(timer);
  }, [stage, last, startTransition]);

  return stage;
}
