import { cacheDirectory, writeAsStringAsync } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { financeFileName } from "./financeExport";

/** Writes the file and opens the share menu of the phone: to save it, or send it on. */
export async function shareCsv(csv: string) {
  if (!cacheDirectory || !(await Sharing.isAvailableAsync())) throw new Error("This device cannot share files.");
  const uri = cacheDirectory + financeFileName();
  await writeAsStringAsync(uri, csv);
  await Sharing.shareAsync(uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: "Save or send the transactions",
  });
}
