import { Flame } from "lucide-react";
import { WordDesk } from "@/components/editor/word-desk";
import {
  getWritingFontSize,
  getWritingTheme,
  writingFontFamilyValue,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";

type WritingCanvasProps = {
  preferences: EditorPreferences;
  offensive?: boolean;
  children: React.ReactNode;
};

export function WritingCanvas({
  preferences,
  offensive = false,
  children,
}: WritingCanvasProps) {
  const theme = getWritingTheme(preferences.theme);
  const size = getWritingFontSize(preferences.fontSize);
  const fontStyle = {
    fontFamily: writingFontFamilyValue(preferences.fontFamily),
    "--word-page-bg": theme.swatch,
  } as React.CSSProperties;

  if (offensive) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 pt-8 pb-40">
        <div
          className={cn(
            "writing-canvas min-h-[70vh] rounded-xl p-8 shadow-inner sm:p-16",
            theme.className,
            size.className,
          )}
          style={fontStyle}
        >
          <p className="mb-6 flex items-center gap-2 text-sm opacity-70">
            <Flame size={16} />
            Ofensiva
          </p>
          {children}
        </div>
      </div>
    );
  }

  return (
    <WordDesk pageColor={theme.swatch} theme={preferences.theme}>
      <div
        className={cn(
          "writing-canvas writing-canvas-paged",
          theme.className,
          size.className,
        )}
        style={fontStyle}
      >
        {children}
      </div>
    </WordDesk>
  );
}
