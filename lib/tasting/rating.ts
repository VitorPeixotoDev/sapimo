export const TASTING_RATING_SCORES = [0, 1, 2] as const;

export type TastingRatingScore = (typeof TASTING_RATING_SCORES)[number];

export const TASTING_RATING_STATES = [
  {
    value: 0,
    label: "Ruim",
    subtext: "Que pena. Vamos trabalhar para melhorar o que chega até você.",
    background: "rgb(239, 68, 68)",
    faceColor: "rgb(153, 27, 27)",
    eyeRadius: "120% 80% 40% 50% / 120% 80% 50% 40%",
    mouthRadius: "50% 50% 0% 0% / 100% 100% 0% 0%",
    mouthHeight: "16px",
  },
  {
    value: 1,
    label: "Regular",
    subtext: "Obrigado. Vamos seguir calibrando a sua experiência.",
    background: "rgb(234, 179, 8)",
    faceColor: "rgb(113, 63, 18)",
    eyeRadius: "140% 40% 40% 40% / 140% 40% 40% 40%",
    mouthRadius: "0%",
    mouthHeight: "6px",
  },
  {
    value: 2,
    label: "Ótimo",
    subtext: "Que bom que este trecho te acompanhou.",
    background: "rgb(132, 204, 22)",
    faceColor: "rgb(20, 83, 45)",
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
