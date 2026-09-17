export function isAppleMod() {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

export function shortcutHint(keys: string) {
  const mod = isAppleMod() ? "⌘" : "Ctrl";
  const alt = isAppleMod() ? "⌥" : "Alt";
  const shift = isAppleMod() ? "⇧" : "Shift";
  return keys
    .replaceAll("Mod-", `${mod}+`)
    .replaceAll("Alt-", `${alt}+`)
    .replaceAll("Shift-", `${shift}+`);
}

export function withShortcut(label: string, keys?: string) {
  if (!keys) return label;
  return `${label} · ${shortcutHint(keys)}`;
}
