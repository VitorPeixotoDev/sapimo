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
