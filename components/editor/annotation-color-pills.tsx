"use client";

import {
  ANNOTATION_COLORS,
  type AnnotationColorId,
} from "@/lib/editor/annotation";
import { cn } from "@/lib/utils";

type AnnotationColorPillsProps = {
  value?: AnnotationColorId | null;
  onSelect: (color: AnnotationColorId) => void;
  size?: "sm" | "md";
};

export function AnnotationColorPills({
  value,
  onSelect,
  size = "md",
}: AnnotationColorPillsProps) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Cor da marcação">
      {ANNOTATION_COLORS.map((color) => {
        const selected = value === color.id;
        return (
          <button
            key={color.id}
            type="button"
            aria-label={`Marcar em ${color.label.toLocaleLowerCase("pt-BR")}`}
            aria-pressed={selected}
            title={color.label}
            onClick={() => onSelect(color.id)}
            className={cn(
              "rounded-full border border-black/10 transition",
              size === "sm" ? "size-5" : "size-6",
              selected && "ring-2 ring-black/40 ring-offset-1",
            )}
            style={{ backgroundColor: color.swatch }}
          />
        );
      })}
    </div>
  );
}
