import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/src/db";
import { dailyWords } from "@/src/db/schema";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_WORDS = 10_000_000;
const MAX_IMPORTS = 400;

export type DailyWordRecord = {
  date: string;
  words: number;
};

async function requireUserId() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  return userId;
}

export function parseDateKey(value: unknown) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== (month ?? 1) - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return value;
}

function clampWords(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAX_WORDS, Math.round(value)));
}

export async function addOwnedDailyWords(
  userId: string,
  date: string,
  delta: number,
) {
  const day = parseDateKey(date);
  const amount = Math.round(delta);
  if (!day || !Number.isFinite(amount) || amount <= 0) return;

  await db
    .insert(dailyWords)
    .values({
      userId,
      date: day,
      words: Math.min(MAX_WORDS, amount),
    })
    .onConflictDoUpdate({
      target: [dailyWords.userId, dailyWords.date],
      set: {
        words: sql`LEAST(${MAX_WORDS}, ${dailyWords.words} + ${amount})`,
      },
    });
}

export const listOwnedDailyWords = cache(
  async (): Promise<DailyWordRecord[]> => {
    const userId = await requireUserId();
    const rows = await db
      .select({
        date: dailyWords.date,
        words: dailyWords.words,
      })
      .from(dailyWords)
      .where(eq(dailyWords.userId, userId));

    return rows.map((row) => ({
      date: row.date,
      words: row.words,
    }));
  },
);

export async function importOwnedDailyWords(
  records: DailyWordRecord[],
  skipDate?: string,
) {
  const userId = await requireUserId();
  const skip = parseDateKey(skipDate);
  const incoming = records
    .map((record) => {
      const date = parseDateKey(record.date);
      const words = clampWords(record.words);
      if (!date || words <= 0 || date === skip) return null;
      return { date, words };
    })
    .filter((row): row is DailyWordRecord => row !== null)
    .slice(0, MAX_IMPORTS);

  if (incoming.length === 0) return { imported: 0 };

  for (const record of incoming) {
    await db
      .insert(dailyWords)
      .values({
        userId,
        date: record.date,
        words: record.words,
      })
      .onConflictDoUpdate({
        target: [dailyWords.userId, dailyWords.date],
        set: {
          words: sql`GREATEST(${dailyWords.words}, ${record.words})`,
        },
      });
  }

  return { imported: incoming.length };
}
