import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";

/** Says what went wrong, but not when the user left in the meantime. */
export function tellFailure(title: string, error: unknown) {
  if (error instanceof Error && error.name === "CanceledError") return;
  sileo.error({ title, description: getErrorMessage(error) });
}

/** A field that is wrong can be far up in a long form, out of sight of the button that was pressed. */
export const tellIncomplete = (description = "Scroll up to the fields in red.") =>
  sileo.error({ title: "Something is missing", description });
