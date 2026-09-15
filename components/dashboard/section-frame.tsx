import type { ReactNode } from "react";

export function SectionFrame({
  kicker,
  title,
  subtitle,
  action,
  children,
}: {
  kicker: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
            {kicker}
          </p>
          <h1 className="mt-2 max-w-xl text-2xl font-medium tracking-tight text-ink sm:text-[1.7rem]">
            {title}
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
            {subtitle}
          </p>
        </div>
        {action}
      </div>
      <div className="mt-8 flex-1">{children}</div>
    </div>
  );
}
