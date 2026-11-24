import { cacheDirectory, writeAsStringAsync } from "expo-file-system";
import * as Sharing from "expo-sharing";

/** Hands the file to the phone, which asks where it should go. */
export async function shareCsv(csv: string, name: string) {
  if (!cacheDirectory || !(await Sharing.isAvailableAsync())) throw new Error("This device cannot share files.");
  const uri = `${cacheDirectory}${name}`;
  await writeAsStringAsync(uri, csv);
  await Sharing.shareAsync(uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: "Save or send the orders",
  });
}
