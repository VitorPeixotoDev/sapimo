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
import {
  PAGE_FOOTER_MODES,
  PAGE_MARGIN_PRESETS,
  PAGE_ORIENTATIONS,
  PAGE_SIZES,
  type PageSetup,
} from "@/lib/editor/page-setup";
import { cn } from "@/lib/utils";

type StyleSettingsProps = {
  preferences: EditorPreferences;
  pageSetup: PageSetup;
  onChange: (patch: Partial<EditorPreferences>) => void;
  onPageSetupChange: (patch: Partial<PageSetup>) => void;
};

const FOOTER_LABELS: Record<(typeof PAGE_FOOTER_MODES)[number], string> = {
  number: "Número",
  ofTotal: "Página X / Y",
  none: "Nenhum",
};

const ORIENTATION_LABELS: Record<(typeof PAGE_ORIENTATIONS)[number], string> = {
  portrait: "Retrato",
  landscape: "Paisagem",
};

export function StyleSettings({
  preferences,
  pageSetup,
  onChange,
  onPageSetupChange,
}: StyleSettingsProps) {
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

      <div className="mt-6 rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
        <h3 className="mb-2 text-xl font-bold text-gray-800">Página</h3>
        <p className="mb-8 text-gray-500">
          Tamanho, margens e cabeçalho desta obra. O Padrão Editora continua a
          usar Times 12 pt.
        </p>

        <section className="mb-8">
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Formato
          </h4>
          <div className="flex flex-wrap gap-2">
            {PAGE_SIZES.map((size) => (
              <button
                key={size.id}
                type="button"
                onClick={() => onPageSetupChange({ size: size.id })}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  pageSetup.size === size.id
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                )}
              >
                {size.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {PAGE_ORIENTATIONS.map((orientation) => (
              <button
                key={orientation}
                type="button"
                onClick={() => onPageSetupChange({ orientation })}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  pageSetup.orientation === orientation
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                )}
              >
                {ORIENTATION_LABELS[orientation]}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Margens
          </h4>
          <div className="flex flex-wrap gap-2">
            {PAGE_MARGIN_PRESETS.map((margin) => (
              <button
                key={margin}
                type="button"
                onClick={() => onPageSetupChange({ marginMm: margin })}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  pageSetup.marginMm === margin
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                )}
              >
                {margin === 25.4 ? "2,54 cm" : `${margin} mm`}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h4 className="mb-4 text-sm font-semibold tracking-wide text-gray-700 uppercase">
            Cabeçalho e rodapé
          </h4>
          <input
            value={pageSetup.header}
            onChange={(event) => onPageSetupChange({ header: event.target.value })}
            placeholder="Título da obra, autor…"
            className="mb-3 h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-gray-300"
          />
          <div className="flex flex-wrap gap-2">
            {PAGE_FOOTER_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onPageSetupChange({ footerMode: mode })}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  pageSetup.footerMode === mode
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                )}
              >
                {FOOTER_LABELS[mode]}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <ToggleRow
            label="Recuo de primeira linha"
            description="Parágrafos do modo Escrever com recuo de manuscrito."
            checked={pageSetup.firstLineIndent}
            onChange={(checked) => onPageSetupChange({ firstLineIndent: checked })}
          />
          <ToggleRow
            label="Hifenização"
            description="Quebra palavras no texto justificado e no Padrão Editora."
            checked={pageSetup.hyphenate}
            onChange={(checked) => onPageSetupChange({ hyphenate: checked })}
          />
          <ToggleRow
            label="Marcas de formatação"
            description="Mostra o fim de cada parágrafo (¶)."
            checked={preferences.showFormattingMarks}
            onChange={(checked) => onChange({ showFormattingMarks: checked })}
          />
        </section>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-gray-100 px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-gray-800">{label}</span>
        <span className="mt-0.5 block text-xs text-gray-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 accent-indigo-600"
      />
    </label>
  );
}
