"use client";

import { isHandheldOperatingSystem } from "@/lib/device/handheld-os";

type InstallOutcome = "accepted" | "dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: InstallOutcome; platform: string }>;
};

export type DesktopInstallSnapshot = {
  canPrompt: boolean;
  safari: boolean;
  installed: boolean;
};

const HIDDEN: DesktopInstallSnapshot = {
  canPrompt: false,
  safari: false,
  installed: false,
};

let snapshot: DesktopInstallSnapshot = HIDDEN;
let promptEvent: BeforeInstallPromptEvent | null = null;
let installed = false;
let offerSafari = false;
let listening = false;
let watchingViewport = false;
const listeners = new Set<() => void>();

function isInstalledDisplayMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches
  );
}

function isDesktopSurface() {
  if (isHandheldOperatingSystem()) return false;
  return window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;
}

function isSafariBrowser() {
  const ua = navigator.userAgent;
  return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Firefox|Android/i.test(ua);
}

function publish() {
  const next: DesktopInstallSnapshot = {
    canPrompt: promptEvent !== null && !installed,
    safari: offerSafari && promptEvent === null && !installed,
    installed,
  };
  if (
    next.canPrompt === snapshot.canPrompt &&
    next.safari === snapshot.safari &&
    next.installed === snapshot.installed
  ) {
    return;
  }
  snapshot = next;
  for (const listener of listeners) listener();
}

function onBeforeInstallPrompt(event: Event) {
  if (!isDesktopSurface() || isInstalledDisplayMode()) return;
  event.preventDefault();
  promptEvent = event as BeforeInstallPromptEvent;
  offerSafari = false;
  publish();
}

function onAppInstalled() {
  promptEvent = null;
  offerSafari = false;
  installed = true;
  publish();
}

function watchViewport() {
  if (watchingViewport || listening) return;
  watchingViewport = true;
  const query = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
  const onChange = () => {
    if (query.matches) ensureDesktopInstallListener();
  };
  query.addEventListener("change", onChange);
}

export function ensureDesktopInstallListener() {
  if (typeof window === "undefined" || listening) return;
  if (isHandheldOperatingSystem()) return;

  if (isInstalledDisplayMode()) {
    installed = true;
    publish();
    return;
  }

  if (!isDesktopSurface()) {
    watchViewport();
    return;
  }

  listening = true;
  offerSafari = isSafariBrowser();
  window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  window.addEventListener("appinstalled", onAppInstalled);
  publish();
}

export function subscribeDesktopInstall(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDesktopInstallSnapshot() {
  return snapshot;
}

export function getDesktopInstallServerSnapshot() {
  return HIDDEN;
}

export function promptDesktopInstall() {
  const event = promptEvent;
  if (!event) return Promise.resolve<InstallOutcome | null>(null);
  promptEvent = null;
  const pending = event.prompt();
  publish();
  return pending
    .then(() => event.userChoice)
    .then((choice) => {
      if (choice.outcome === "accepted") {
        installed = true;
        publish();
      }
      return choice.outcome;
    })
    .catch(() => null);
}
