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
    | { kind: "date"; yearsAhead?: number; startYear?: number }
    | { kind: "photo"; /** Width over height. */ ratio: number }
  );

export const atLeast = (length: number, message: string) => (value: string) =>
  value.trim().length < length ? message : undefined;

/** The first of some forms that is not complete yet, or the last one. */
export function firstOpen(forms: readonly { fields: readonly FormField[] }[], values: FormValues): number {
  const at = forms.findIndex(({ fields }) => Object.keys(issuesOf(fields, values)).length > 0);
  return at < 0 ? forms.length - 1 : at;
}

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
            : kind === "date"
              ? "Choose a date"
              : "Choose one";
    if (issue) issues[id] = issue;
  }
  return issues;
}
