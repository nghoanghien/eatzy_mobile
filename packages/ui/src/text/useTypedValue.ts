import { useEffect, useState } from "react";
import type { NativeSyntheticEvent, TextInputChangeEventData } from "react-native";

type ChangeEvent = NativeSyntheticEvent<TextInputChangeEventData>;

interface InputProps {
  value?: string;
  onChange?: (event: ChangeEvent) => void;
}

/** How long the form gets to answer. One that turns a letter down (only digits, say) has it taken out again after this. */
const PATIENCE_MS = 120;

/**
 * What is in a sheet is drawn by the host of the overlays, one commit after the state of the form changed. In the commit
 * between the two the input knows of the new letter but still gets the old `value`, so React Native put the old text back:
 * every letter came, went and came again. Here the input keeps what was typed until the form has given another value.
 */
export function useTypedValue({ value, onChange }: InputProps): InputProps {
  /** `over`: the value at the time of typing. */
  const [typed, setTyped] = useState<{ text: string; over: string } | null>(null);
  useEffect(() => {
    if (!typed) return;
    const timer = setTimeout(() => setTyped(null), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  if (typeof value !== "string") return { value, onChange };
  return {
    value: typed?.over === value ? typed.text : value,
    onChange: (event) => {
      setTyped({ text: event.nativeEvent.text, over: value });
      onChange?.(event);
    },
  };
}
