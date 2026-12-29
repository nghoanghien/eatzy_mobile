import { useCallback, useMemo, useRef, useState } from "react";

interface FormIssue {
  path: (string | number)[];
  message: string;
}

/**
 * Small form state for the auth sheets. A field says what is wrong once it was left, not from the first letter on;
 * from then on it is checked with every letter, so that the message goes as soon as it is right.
 */
export function useAuthForm<T extends Record<string, string>>(
  initial: T,
  getIssues: (values: T) => FormIssue[] | undefined,
) {
  const [values, setValues] = useState(initial);
  const latest = useRef(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});

  const touch = useCallback((name: keyof T) => setTouched((t) => (t[name] ? t : { ...t, [name]: true })), []);
  const change = useCallback((name: keyof T, value: string) => {
    latest.current = { ...latest.current, [name]: value };
    setValues(latest.current);
  }, []);
  /** For what is chosen rather than typed: it is complete at once. */
  const setValue = useCallback(
    (name: keyof T, value: string) => {
      change(name, value);
      touch(name);
    },
    [change, touch],
  );

  const issues = useMemo(() => getIssues(values) ?? [], [getIssues, values]);

  const field = (name: keyof T & string) => ({
    value: values[name],
    onChangeText: (text: string) => change(name, text),
    onBlur: () => touch(name),
    error: touched[name] ? issues.find((i) => i.path[0] === name)?.message : undefined,
  });

  /**
   * For the "done" key of the keyboard: on a slow phone it comes before the last letters are drawn, and what was
   * drawn last lacks them.
   */
  const read = () => ({ values: latest.current, isValid: !getIssues(latest.current)?.length });

  return { read, values, setValue, touch, field, isValid: issues.length === 0 };
}
