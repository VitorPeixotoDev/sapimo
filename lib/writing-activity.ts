import { countWords, db, type DailyWordRecord } from "@/lib/db";
import type { ManuscriptNode } from "@/lib/manuscript";

export const ACTIVITY_LEVELS = 5;
export const HEATMAP_WEEKS = 53;

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

export function formatWordCount(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatActivityDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatMonthLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(date)
    .replace(".", "");
}

export function activityLevel(
  words: number,
  goal: number | null,
): 0 | 1 | 2 | 3 | 4 | 5 {
  if (words <= 0 || !goal) return 0;
  return Math.min(ACTIVITY_LEVELS, Math.floor(words / goal)) as
    | 0
    | 1
    | 2
    | 3
    | 4
    | 5;
}

const chapterWordCache = new Map<string, { words: number; content: unknown }>();

export function countManuscriptWords(
  nodes: ManuscriptNode[],
  active?: { id: string; text?: string; words?: number },
): number {
  let total = 0;
  const visit = (list: ManuscriptNode[]) => {
    for (const node of list) {
      if (node.type === "folder") {
        visit(node.children);
        continue;
      }
      if (active && node.id === active.id) {
        const words = active.words ?? countWords(active.text);
        chapterWordCache.set(node.id, { words, content: node.content });
        total += words;
        continue;
      }
      const cached = chapterWordCache.get(node.id);
      if (cached && cached.content === node.content) {
        total += cached.words;
        continue;
      }
      const words = countWords(node.content);
      chapterWordCache.set(node.id, { words, content: node.content });
      total += words;
    }
  };
  visit(nodes);
  return total;
}

export async function addDailyWords(delta: number) {
  if (!Number.isFinite(delta) || delta <= 0) return;
  const date = localDateKey();
  const amount = Math.round(delta);
  await db.transaction("rw", db.dailyWords, async () => {
    const current = await db.dailyWords.get(date);
    await db.dailyWords.put({
      date,
      words: (current?.words ?? 0) + amount,
    });
  });
}

export async function listDailyWords(): Promise<DailyWordRecord[]> {
  return db.dailyWords.toArray();
}

export function mergeDailyWordCounts(
  server: { date: string; words: number }[],
  local: { date: string; words: number }[],
) {
  const wordsByDate = new Map<string, number>();
  for (const record of server) {
    wordsByDate.set(record.date, record.words);
  }
  for (const record of local) {
    wordsByDate.set(
      record.date,
      Math.max(wordsByDate.get(record.date) ?? 0, record.words),
    );
  }
  return wordsByDate;
}

export type HeatmapDay = {
  key: string;
  date: Date;
  weekday: number;
  inFuture: boolean;
  isToday: boolean;
};

export type HeatmapMonthLabel = {
  weekIndex: number;
  label: string;
};

export const WEEKDAY_SHORT = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
] as const;

export function buildRecentDays(count = 7, now = new Date()): HeatmapDay[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = localDateKey(today);
  const days: HeatmapDay[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = localDateKey(date);
    days.push({
      key,
      date,
      weekday: date.getDay(),
      inFuture: false,
      isToday: key === todayKey,
    });
  }

  return days;
}

export function buildHeatmap(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = localDateKey(today);
  const weekday = today.getDay();
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + (6 - weekday));

  const start = new Date(weekEnd);
  start.setDate(weekEnd.getDate() - (HEATMAP_WEEKS * 7 - 1));

  const days: HeatmapDay[] = [];
  const cursor = new Date(start);

  while (cursor <= weekEnd) {
    const key = localDateKey(cursor);
    days.push({
      key,
      date: new Date(cursor),
      weekday: cursor.getDay(),
      inFuture: cursor > today,
      isToday: key === todayKey,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  const weeks: HeatmapDay[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }

  const months: HeatmapMonthLabel[] = [];
  weeks.forEach((week, weekIndex) => {
    const monthStart = week.find((day) => day.date.getDate() === 1);
    if (monthStart) {
      months.push({
        weekIndex,
        label: formatMonthLabel(monthStart.date),
      });
      return;
    }
    if (weekIndex === 0) {
      months.push({
        weekIndex: 0,
        label: formatMonthLabel(week[0]?.date ?? today),
      });
    }
  });

  return { days, weeks, months, todayKey };
}

export function activityCaption(words: number, date: Date) {
  const when = formatActivityDate(date);
  if (words <= 0) return `Nenhuma palavra em ${when}`;
  if (words === 1) return `1 palavra em ${when}`;
  return `${formatWordCount(words)} palavras em ${when}`;
}
