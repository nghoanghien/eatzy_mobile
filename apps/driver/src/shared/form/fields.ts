import type { TextInputProps } from "react-native";

export type FormValues = Record<string, string>;

interface FieldBase {
  id: string;
  label: string;
  hint?: string;
  isOptional?: boolean;
  /** What is wrong with a value that was filled in. */
  check?: (value: string) => string | undefined;
}

/** One field of a form that is described by a list, see `FormFields`. */
export type FormField = FieldBase &
  (
    | ({ kind: "text"; placeholder?: string } & Pick<TextInputProps, "keyboardType" | "autoCapitalize" | "maxLength">)
    | { kind: "choice"; options: readonly { value: string; label: string }[] }
    | { kind: "select"; options: readonly string[]; placeholder: string }
    | { kind: "date"; yearsAhead?: number }
    | { kind: "photo"; /** Width over height. */ ratio: number }
  );

export const atLeast = (length: number, message: string) => (value: string) =>
  value.trim().length < length ? message : undefined;

/** What is wrong with each field; nothing when the form is complete. */
export function issuesOf(fields: readonly FormField[], values: FormValues): FormValues {
  const issues: FormValues = {};
  for (const { id, kind, isOptional, check } of fields) {
    const value = (values[id] ?? "").trim();
    const issue = value
      ? check?.(value)
      : isOptional
        ? undefined
        : kind === "photo"
          ? "Choose a photo"
          : kind === "text"
            ? "Fill in this field"
            : "Choose one";
    if (issue) issues[id] = issue;
  }
  return issues;
}
