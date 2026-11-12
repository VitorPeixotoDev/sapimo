import type { SaveState, WriterChrome } from "@/components/editor/editor-status-bar";
import type { ZoomValue } from "@/lib/editor/zoom";

export type WriterChromeStats = {
  ready: boolean;
  canUndo: boolean;
  canRedo: boolean;
  saveState: SaveState;
  pageCount: number;
  currentPage: number;
  selectionWords: number;
  selectionCharacters: number;
  selectionCharactersWithoutSpaces: number;
  chapterWords: number;
  chapterCharacters: number;
  chapterCharactersWithoutSpaces: number;
  zoom: ZoomValue;
  paged: boolean;
};

const EMPTY_STATS: WriterChromeStats = {
  ready: false,
  canUndo: false,
  canRedo: false,
  saveState: "synced",
  pageCount: 1,
  currentPage: 1,
  selectionWords: 0,
  selectionCharacters: 0,
  selectionCharactersWithoutSpaces: 0,
  chapterWords: 0,
  chapterCharacters: 0,
  chapterCharactersWithoutSpaces: 0,
  zoom: "fit",
  paged: true,
};

function toStats(chrome: WriterChrome): WriterChromeStats {
  return {
    ready: true,
    canUndo: chrome.canUndo,
    canRedo: chrome.canRedo,
    saveState: chrome.saveState,
    pageCount: chrome.pageCount,
    currentPage: chrome.currentPage,
    selectionWords: chrome.selectionWords,
    selectionCharacters: chrome.selectionCharacters,
    selectionCharactersWithoutSpaces: chrome.selectionCharactersWithoutSpaces,
    chapterWords: chrome.chapterWords,
    chapterCharacters: chrome.chapterCharacters,
    chapterCharactersWithoutSpaces: chrome.chapterCharactersWithoutSpaces,
    zoom: chrome.zoom,
    paged: chrome.paged,
  };
}

function sameStats(current: WriterChromeStats, chrome: WriterChrome) {
  return (
    current.ready &&
    current.canUndo === chrome.canUndo &&
    current.canRedo === chrome.canRedo &&
    current.saveState === chrome.saveState &&
    current.pageCount === chrome.pageCount &&
    current.currentPage === chrome.currentPage &&
    current.selectionWords === chrome.selectionWords &&
    current.selectionCharacters === chrome.selectionCharacters &&
    current.selectionCharactersWithoutSpaces === chrome.selectionCharactersWithoutSpaces &&
    current.chapterWords === chrome.chapterWords &&
    current.chapterCharacters === chrome.chapterCharacters &&
    current.chapterCharactersWithoutSpaces === chrome.chapterCharactersWithoutSpaces &&
    current.zoom === chrome.zoom &&
    current.paged === chrome.paged
  );
}

export type WriterChromeStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => WriterChromeStats;
  getServerSnapshot: () => WriterChromeStats;
  getChrome: () => WriterChrome | null;
  publish: (chrome: WriterChrome | null) => void;
};

export function createWriterChromeStore(): WriterChromeStore {
  let chrome: WriterChrome | null = null;
  let snapshot = EMPTY_STATS;
  const listeners = new Set<() => void>();

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_STATS,
    getChrome: () => chrome,
    publish(next) {
      chrome = next;
      if (!next) {
        if (!snapshot.ready) return;
        snapshot = EMPTY_STATS;
        emit();
        return;
      }
      if (sameStats(snapshot, next)) return;
      snapshot = toStats(next);
      emit();
    },
  };
}
