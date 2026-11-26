import { WordDesk } from "@/components/editor/word-desk";
import {
  getWritingFontSize,
  getWritingTheme,
  writingFontFamilyValue,
  type EditorPreferences,
} from "@/lib/editor-preferences";
import { pageDimensions, type PageSetup } from "@/lib/editor/page-setup";
import type { ZoomValue } from "@/lib/editor/zoom";
import { cn } from "@/lib/utils";

type WritingCanvasProps = {
  preferences: EditorPreferences;
  pageSetup: PageSetup;
  zoom?: ZoomValue;
  children: React.ReactNode;
};

export function WritingCanvas({
  preferences,
  pageSetup,
  zoom = "fit",
  children,
}: WritingCanvasProps) {
  const theme = getWritingTheme(preferences.theme);
  const size = getWritingFontSize(preferences.fontSize);
  const page = pageDimensions(pageSetup);
  const fontStyle = {
    fontFamily: writingFontFamilyValue(preferences.fontFamily),
    "--word-page-bg": theme.swatch,
    "--word-page-width": page.width,
    "--word-page-height": page.height,
    "--word-page-margin": page.margin,
  } as React.CSSProperties;

  return (
    <WordDesk pageColor={theme.swatch} theme={preferences.theme} pageWidth={page.width} zoom={zoom}>
      <div
        className={cn(
            "writing-canvas writing-canvas-paged",
            theme.className,
            size.className,
            pageSetup.firstLineIndent && "literary-indent",
            pageSetup.hyphenate && "hyphenate",
            preferences.showFormattingMarks && "show-formatting-marks",
          )}
        style={fontStyle}
      >
        {children}
      </div>
    </WordDesk>
  );
}
