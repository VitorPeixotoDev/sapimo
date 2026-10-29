import Image from "next/image";
import Link from "next/link";

export function Brand({ linked = true }: { linked?: boolean }) {
  const content = (
    <>
      <Image
        src="/icons/icon_sapo_pequeno.png"
        alt=""
        width={32}
        height={32}
        className="size-8 mix-blend-multiply object-contain"
      />
      <span className="font-landing-display text-lg leading-none font-medium tracking-tight text-landing-primary">
        Sapimo.
      </span>
    </>
  );

  if (!linked) {
    return <div className="flex items-center gap-2">{content}</div>;
  }

  return (
    <Link href="/" className="flex items-center gap-2">
      {content}
    </Link>
  );
}
