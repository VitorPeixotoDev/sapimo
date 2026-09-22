"use client";

import { useSyncExternalStore } from "react";
import { isHandheldUserAgent } from "@/lib/device/handheld-ua";

type NavigatorWithHints = Navigator & {
  userAgentData?: { mobile?: boolean; platform?: string };
};

function subscribeHandheld() {
  return () => {};
}

export function isHandheldOperatingSystem() {
  if (typeof navigator === "undefined") return false;

  const nav = navigator as NavigatorWithHints;
  if (isHandheldUserAgent(nav.userAgent || "")) return true;

  const platform = nav.userAgentData?.platform ?? "";
  if (/android|ios/i.test(platform)) return true;
  if (nav.userAgentData?.mobile === true) return true;

  // iPadOS 13+ se identifica como Macintosh e ignora a orientação da tela.
  return nav.platform === "MacIntel" && nav.maxTouchPoints > 1;
}

export function useHandheldOperatingSystem() {
  return useSyncExternalStore(
    subscribeHandheld,
    isHandheldOperatingSystem,
    () => false,
  );
}
