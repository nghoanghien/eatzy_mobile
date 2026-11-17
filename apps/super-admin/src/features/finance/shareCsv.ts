import { cacheDirectory, writeAsStringAsync } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { financeFileName } from "./financeExport";

/** Writes the file and opens the share menu of the phone: to save it, or send it on. */
export async function shareCsv(csv: string) {
  if (!cacheDirectory || !(await Sharing.isAvailableAsync())) throw new Error("Máy này không hỗ trợ chia sẻ tệp.");
  const uri = cacheDirectory + financeFileName();
  await writeAsStringAsync(uri, csv);
  await Sharing.shareAsync(uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: "Lưu hoặc gửi sổ giao dịch",
  });
}
