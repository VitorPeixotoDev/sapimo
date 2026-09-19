"use server";

import { revalidatePath } from "next/cache";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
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
    revalidatePath(ORIGINAIS_HREF);
  }
  return result;
}
