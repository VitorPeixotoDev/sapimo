import { cn } from "@/lib/utils";

export function SapoMark({
  className,
  onDark = false,
}: {
  className?: string;
  onDark?: boolean;
}) {
  return (
    <img
      src="/icons/icon_sapo_pequeno.png"
      alt=""
      className={cn(
        "shrink-0 object-contain",
        onDark && "invert mix-blend-screen",
        className,
      )}
    />
  );
}
