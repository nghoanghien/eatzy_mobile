import { useCallback, useMemo, useState } from "react";
import type { z } from "@repo/lib";

/**
 * Small form state for the auth sheets: checks on every change and on blur, and shows a field's message once
 * the field has been used (web `useZodForm` with `mode: "all"`).
 */
export function useAuthForm<T extends Record<string, string>>(
  initial: T,
  getIssues: (values: T) => z.ZodIssue[] | undefined,
) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});

  const touch = useCallback((name: keyof T) => setTouched((t) => (t[name] ? t : { ...t, [name]: true })), []);
  const setValue = useCallback(
    (name: keyof T, value: string) => {
      setValues((v) => ({ ...v, [name]: value }));
      touch(name);
    },
    [touch],
  );

  const issues = useMemo(() => getIssues(values) ?? [], [getIssues, values]);

  const field = (name: keyof T & string) => ({
    value: values[name],
    onChangeText: (text: string) => setValue(name, text),
    onBlur: () => touch(name),
    error: touched[name] ? issues.find((i) => i.path[0] === name)?.message : undefined,
  });

  return { values, setValue, touch, field, isValid: issues.length === 0 };
}
