"use client";

import {
  FONT_GROUP_LABELS,
  WRITING_FONT_GROUPS,
  WRITING_FONT_SIZES,
  WRITING_FONTS,
  WRITING_THEMES,
  writingFontFamilyValue,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";

type StyleSettingsProps = {
  preferences: EditorPreferences;
  onChange: (patch: Partial<EditorPreferences>) => void;
};

export function StyleSettings({ preferences, onChange }: StyleSettingsProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16">
      <div className="rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
        <h3 className="mb-2 text-xl font-bold text-gray-800">Suas preferências de escrita</h3>
        <p className="mb-8 text-gray-500">
          Estes ajustes afetam apenas como você vê a tela de escrita, não a
          exportação do arquivo.
        </p>

        <section className="mb-8">
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Família tipográfica
          </h4>
          <div className="flex flex-col gap-6">
            {WRITING_FONT_GROUPS.map((group) => (
              <div key={group}>
                <p className="mb-2 text-xs font-medium text-gray-500">
                  {FONT_GROUP_LABELS[group]}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {WRITING_FONTS.filter((font) => font.group === group).map((font) => {
                    const selected = preferences.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onChange({ fontFamily: font.id })}
                        className={cn(
                          "rounded-xl border px-4 py-3 text-left transition-colors",
                          selected
                            ? "border-indigo-600 bg-indigo-50"
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50",
                        )}
                        style={{ fontFamily: writingFontFamilyValue(font.id) }}
                      >
                        <span className="block text-base">{font.label}</span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {font.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Tamanho da fonte
          </h4>
          <div className="flex flex-wrap gap-2">
            {WRITING_FONT_SIZES.map((size) => {
              const selected = preferences.fontSize === size.id;
              return (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => onChange({ fontSize: size.id })}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    selected
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                  )}
                >
                  {size.label}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Cor de fundo
          </h4>
          <div className="flex flex-wrap gap-3">
            {WRITING_THEMES.map((theme) => {
              const selected = preferences.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChange({ theme: theme.id })}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition-colors",
                    selected
                      ? "border-indigo-600 bg-indigo-50 text-indigo-950"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50",
                  )}
                >
                  <span
                    className="size-5 rounded-full border border-black/10"
                    style={{ backgroundColor: theme.swatch }}
                  />
                  {theme.label}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
