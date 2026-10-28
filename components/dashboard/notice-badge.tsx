import { cn } from "@/lib/utils";

function formatNoticeCount(count: number) {
  if (count > 999) return "+999";
  return String(count);
}

function noticeWord(count: number, noun: "aviso" | "notificação") {
  if (noun === "notificação") return count === 1 ? "notificação" : "notificações";
  return count === 1 ? "aviso" : "avisos";
}

export function NoticeBadge({
  count,
  area = "no Painel do Autor",
  noun = "aviso",
  className = "",
}: {
  count: number;
  area?: string;
  noun?: "aviso" | "notificação";
  className?: string;
}) {
  if (count < 1) return null;
  const label = formatNoticeCount(count);
  const word = noticeWord(count, noun);
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f4c7c3] px-1.5 text-[10px] font-medium text-[#7a3e3e] tabular-nums",
        className || "ml-auto",
      )}
      aria-label={
        count > 999 ? `Mais de 999 ${noticeWord(2, noun)} ${area}` : `${count} ${word} ${area}`
      }
    >
      {label}
    </span>
  );
}
