export const TASTING_RATING_SCORES = [0, 1, 2] as const;

export type TastingRatingScore = (typeof TASTING_RATING_SCORES)[number];

export const TASTING_RATING_STATES = [
  {
    value: 0,
    label: "Ruim",
    subtext: "Que pena. Vamos trabalhar para melhorar o que chega até você.",
    background: "#ead5d2",
    faceColor: "#6f524f",
    eyeRadius: "120% 80% 40% 50% / 120% 80% 50% 40%",
    mouthRadius: "50% 50% 0% 0% / 100% 100% 0% 0%",
    mouthHeight: "16px",
  },
  {
    value: 1,
    label: "Regular",
    subtext: "Obrigado. Vamos seguir calibrando a sua experiência.",
    background: "#e6dcc0",
    faceColor: "#65583f",
    eyeRadius: "140% 40% 40% 40% / 140% 40% 40% 40%",
    mouthRadius: "0%",
    mouthHeight: "6px",
  },
  {
    value: 2,
    label: "Ótimo",
    subtext: "Que bom que este trecho te acompanhou.",
    background: "#d4e0d0",
    faceColor: "#4a5649",
    eyeRadius: "50%",
    mouthRadius: "0% 0% 50% 50% / 0% 0% 100% 100%",
    mouthHeight: "24px",
  },
] as const;

export function isTastingRatingScore(value: number): value is TastingRatingScore {
  return TASTING_RATING_SCORES.includes(value as TastingRatingScore);
}

export function estadoPorValor(value: number) {
  return (
    TASTING_RATING_STATES.find((estado) => estado.value === value) ??
    TASTING_RATING_STATES[1]
  );
}
