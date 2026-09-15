"use server";

import { revalidatePath } from "next/cache";
import {
  importOwnedDailyWords as importOwnedDailyWordRecords,
  type DailyWordRecord,
} from "@/lib/writing/dal";

export async function importOwnedDailyWords(
  records: DailyWordRecord[],
  skipDate?: string,
) {
  const result = await importOwnedDailyWordRecords(records, skipDate);
  if (result.imported > 0) {
    revalidatePath("/dashboard");
  }
  return result;
}
