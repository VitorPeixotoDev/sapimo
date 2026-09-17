"use client";

import { estadoPorValor, type TastingRatingScore } from "@/lib/tasting/rating";

export function RostinhoAnimado({
  estado,
}: {
  estado: TastingRatingScore;
}) {
  return <Rostinho estado={estado} size="lg" />;
}

export function RostinhoEstatico({
  estado,
}: {
  estado: TastingRatingScore;
}) {
  return <Rostinho estado={estado} size="md" />;
}

export function RostinhoMini({
  estado,
}: {
  estado: TastingRatingScore;
}) {
  const config = estadoPorValor(estado);
  const mouthHeight = estado === 0 ? "3px" : estado === 1 ? "1.5px" : "4.5px";

  return (
    <span
      className="inline-flex size-4 items-center justify-center rounded-full ring-1 ring-ink/10"
      style={{ backgroundColor: config.background, color: config.faceColor }}
      aria-hidden
    >
      <span className="flex flex-col items-center justify-center">
        <span className="flex items-center gap-[2.5px]">
          <span
            className="size-[4px] bg-current"
            style={{ borderRadius: config.eyeRadius }}
          />
          <span
            className="size-[4px] bg-current"
            style={{ borderRadius: config.eyeRadius }}
          />
        </span>
        <span
          className="mt-[1.5px] w-[7px] bg-current"
          style={{
            borderRadius: config.mouthRadius,
            height: mouthHeight,
          }}
        />
      </span>
    </span>
  );
}

function Rostinho({
  estado,
  size,
}: {
  estado: TastingRatingScore;
  size: "md" | "lg";
}) {
  const config = estadoPorValor(estado);
  const large = size === "lg";

  return (
    <div
      className={
        large
          ? "flex h-28 w-32 flex-col items-center justify-center"
          : "flex h-24 w-28 flex-col items-center justify-center"
      }
      style={{ color: config.faceColor }}
      aria-hidden
    >
      <div className="flex items-center gap-5">
        <span
          className="size-8 bg-current transition-all duration-300"
          style={{ borderRadius: config.eyeRadius }}
        />
        <span
          className="size-8 bg-current transition-all duration-300"
          style={{ borderRadius: config.eyeRadius }}
        />
      </div>
      <span
        className="mt-5 w-14 bg-current transition-all duration-300"
        style={{
          borderRadius: config.mouthRadius,
          height: config.mouthHeight,
        }}
      />
    </div>
  );
}
