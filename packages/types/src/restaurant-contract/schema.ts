// Dependency-free contract checks shared by HTTP decoding and the mock router.
// They do not import React Native, app code or another shared package.
export type Issue = { path: (string | number)[]; message: string };
export class ContractValidationError extends Error {
  readonly issues: Issue[];
  constructor(message: string, path: (string | number)[] = []) {
    super(message);
    this.issues = [{ path, message }];
  }
}
export function fail(
  message = "The data is not valid.",
  path: (string | number)[] = [],
): never {
  throw new ContractValidationError(message, path);
}
export function schema<T>(parse: (input: unknown) => T) {
  return {
    parse,
    safeParse(
      input: unknown,
    ):
      | { success: true; data: T }
      | { success: false; error: ContractValidationError } {
      try {
        return { success: true, data: parse(input) };
      } catch (error) {
        return {
          success: false,
          error:
            error instanceof ContractValidationError
              ? error
              : new ContractValidationError(
                  error instanceof Error
                    ? error.message
                    : "The data is not valid.",
                ),
        };
      }
    },
  };
}
export type Schema<T> = ReturnType<typeof schema<T>>;
export function record(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== "object" || Array.isArray(input))
    fail();
  return input as Record<string, unknown>;
}
export function strict(input: unknown, keys: string[]) {
  const value = record(input);
  if (Object.keys(value).some((key) => !keys.includes(key)))
    fail("This field is not supported.");
  return value;
}
export function text(input: unknown): string {
  if (typeof input !== "string") fail("A text is needed.");
  return input;
}
export function numeric(input: unknown): number {
  if (typeof input !== "number" || !Number.isFinite(input))
    fail("A number is needed.");
  return input;
}
export function integer(input: unknown, min = 0): number {
  const value = numeric(input);
  if (!Number.isSafeInteger(value) || value < min)
    fail("A whole number is needed.");
  return value;
}
export function list(input: unknown): unknown[] {
  if (!Array.isArray(input)) fail("A list is needed.");
  return input;
}
export function bool(input: unknown): boolean {
  if (typeof input !== "boolean") fail("Yes or no is needed.");
  return input;
}
export function instant(input: unknown): string {
  const value = text(input);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) ||
    !Number.isFinite(Date.parse(value))
  )
    fail("The time needs a time zone.");
  return value;
}

/** On the server, or on the phone itself while the app runs on sample data. */
export const isPicture = (address: string) => /^(?:https?|file):\/\/\S+$/.test(address);
