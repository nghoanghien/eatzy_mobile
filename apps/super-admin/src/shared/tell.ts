import { sileo } from "@repo/app-ui";

/** A field that is wrong can be far up in a long form, out of sight of the button that was pressed. */
export const tellIncomplete = () =>
  void sileo.error({ title: "Something is missing", description: "Scroll up to the fields in red." });
