"use server";

import { revalidatePath } from "next/cache";
import { publishOwnedAuthorSite } from "@/lib/author-site/dal";
import { SITE_HREF } from "@/lib/dashboard/section";
import type { AuthorPageData } from "@/lib/author-site/page-data";

export async function publishAuthorSite(pageData: AuthorPageData) {
  const result = await publishOwnedAuthorSite(pageData);
  if (result.ok) {
    revalidatePath(SITE_HREF);
    revalidatePath(result.href);
  }
  return result;
}
