import React, { useEffect, useState } from "react";
import { Text } from "react-native";

const secondsUntil = (time: number) => Math.max(0, Math.ceil((time - Date.now()) / 1000));
const two = (value: number) => String(value).padStart(2, "0");

interface CountdownProps {
  /** Milliseconds since 1970. */
  endsAt: number;
  onEnd?: () => void;
  className?: string;
}

/** Minutes and seconds that are left. Only this text renders each second. */
export function Countdown({ endsAt, onEnd, className }: CountdownProps) {
  const [left, setLeft] = useState(() => secondsUntil(endsAt));
  useEffect(() => {
    setLeft(secondsUntil(endsAt));
    const timer = setInterval(() => setLeft(secondsUntil(endsAt)), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);
  const isOver = left === 0;
  useEffect(() => {
    if (isOver) onEnd?.();
  }, [isOver]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Text className={className} style={{ fontVariant: ["tabular-nums"] }}>
      {two(Math.floor(left / 60))}:{two(left % 60)}
    </Text>
  );
}
