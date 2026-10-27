function formatNoticeCount(count: number) {
  if (count > 999) return "+999";
  return String(count);
}

export function NoticeBadge({ count }: { count: number }) {
  if (count < 1) return null;
  const label = formatNoticeCount(count);
  return (
    <span
      className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f4c7c3] px-1.5 text-[10px] font-medium text-[#7a3e3e] tabular-nums"
      aria-label={
        count > 999
          ? "Mais de 999 avisos no Painel do Autor"
          : `${count} ${count === 1 ? "aviso" : "avisos"} no Painel do Autor`
      }
    >
      {label}
    </span>
  );
}
