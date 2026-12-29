import { useCallback, useEffect, useRef, useState } from "react";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { restaurantApi } from "@/services/restaurant-api";
import type { ChatAnswer, ChatMode } from "@/services/restaurant-api/advisor";

export interface Turn {
  id: number;
  question: string;
  mode: ChatMode;
  /** None while it is on its way. */
  answer?: ChatAnswer;
  hasFailed?: boolean;
}

/** Outlives the sheet: whoever closes it finds the talk again. The phone keeps nothing of it. */
export function useAdvisorChat() {
  const { epoch } = useRestaurantSession();
  const [turns, setTurns] = useState<Turn[]>([]);
  const nextId = useRef(0);
  const running = useRef<AbortController | null>(null);

  // Someone else is signed in now
  useEffect(() => {
    setTurns([]);
    return () => running.current?.abort();
  }, [epoch]);

  const answerWith = useCallback(async (id: number, question: string, mode: ChatMode) => {
    const controller = new AbortController();
    running.current = controller;
    const change = (patch: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
    try {
      const answer = await restaurantApi.advisor.ask(question, mode, controller.signal);
      change({ answer });
    } catch {
      if (!controller.signal.aborted) change({ hasFailed: true });
    } finally {
      if (running.current === controller) running.current = null;
    }
  }, []);

  const ask = useCallback(
    (question: string, mode: ChatMode) => {
      const wanted = question.trim();
      if (!wanted || running.current) return false;
      const id = ++nextId.current;
      setTurns((all) => [...all, { id, question: wanted, mode }]);
      void answerWith(id, wanted, mode);
      return true;
    },
    [answerWith],
  );

  const again = useCallback(
    (turn: Turn, mode: ChatMode) => {
      if (running.current) return;
      setTurns((all) => all.map((one) => (one.id === turn.id ? { ...one, mode, hasFailed: false } : one)));
      void answerWith(turn.id, turn.question, mode);
    },
    [answerWith],
  );

  const last = turns.at(-1);
  return { turns, isWaiting: !!last && !last.answer && !last.hasFailed, ask, again };
}
