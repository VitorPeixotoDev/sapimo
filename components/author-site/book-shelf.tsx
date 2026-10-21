import { cn } from "@/lib/utils";

export function bookShelfClassName(className?: string) {
  return cn(
    "flex flex-wrap items-start justify-center gap-x-8 gap-y-12",
    className,
  );
}

export function bookShelfItemClassName(count: number) {
  return cn(
    "relative flex min-w-0 flex-col items-center",
    shareWidth(count),
  );
}

function shareWidth(count: number) {
  if (count <= 1) return "w-full max-w-[16rem]";
  if (count === 2) return "w-[calc(50%-1rem)]";
  if (count === 3) {
    return "w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.333rem)]";
  }
  if (count === 4) return "w-[calc(50%-1rem)] lg:w-[calc(25%-1.5rem)]";
  if (count === 5) {
    return "w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.333rem)] xl:w-[calc(20%-1.6rem)]";
  }
  if (count === 6) return "w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.333rem)]";
  return "w-[calc(50%-1rem)] lg:w-[calc(25%-1.5rem)]";
}
