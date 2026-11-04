import { cache } from "react";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";

export const SUBSCRIBER_AUTHOR_DENIED =
  "Esta funcionalidade só é liberada com a assinatura de autor.";

export const getSubscriberAuthors = cache(async (userId: string) => {
  const [row] = await db
    .select({ subscriberAuthors: users.subscriberAuthors })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row?.subscriberAuthors === true;
});

export async function redirectUnlessSubscriberAuthor(userId: string) {
  if (await getSubscriberAuthors(userId)) return;
  redirect(`${ORIGINAIS_HREF}?assinatura=1`);
}
