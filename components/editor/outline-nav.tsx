"use client";

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  CircleHelp,
  EllipsisVertical,
  FileText,
  Folder,
  GripVertical,
  Plus,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { EditorSectionTabs } from "@/components/editor/editor-section-tabs";
import { TastingContextDialog } from "@/components/editor/tasting-context-dialog";
import {
  eligibleTastingChapterIds,
  useManuscript,
} from "@/components/editor/manuscript-provider";
import type { TastingPublishInput } from "@/lib/tasting/audience";
import { MAX_TASTING_WORDS, tastingBundleChapterId } from "@/lib/tasting/constants";
import type { TastingMeasure } from "@/lib/tasting/measure";
import {
  isCreationDefaultBookTitle,
  tastingTitleIssue,
} from "@/lib/tasting/titles";
import { formatWordCount } from "@/lib/writing-activity";
import {
  collectFolderIds,
  findNode,
  isActLabelTaken,
  parseActNumber,
  resolveOutlineDrop,
  type ManuscriptNode,
  type OutlineDropWhere,
} from "@/lib/manuscript";
import { cn } from "@/lib/utils";

type DragType = "document" | "folder";

type DropHint = {
  targetId: string;
  where: OutlineDropWhere;
};

type OutlineDragContextValue = {
  dragId: string | null;
  dropHint: DropHint | null;
  beginPointerDrag: (
    id: string,
    type: DragType,
    event: ReactPointerEvent<HTMLElement>,
  ) => void;
};

const OutlineDragContext = createContext<OutlineDragContextValue | null>(null);
const TastingPickUiContext = createContext<((message?: string) => void) | null>(
  null,
);

function useOutlineDrag() {
  const context = useContext(OutlineDragContext);
  if (!context) {
    throw new Error("useOutlineDrag deve ser usado dentro do índice.");
  }
  return context;
}

function dropZone(
  kind: DragType,
  dragType: DragType,
  clientY: number,
  rect: DOMRect,
): OutlineDropWhere {
  const rel = (clientY - rect.top) / Math.max(rect.height, 1);
  if (kind === "folder" && dragType === "document") {
    if (rel < 0.28) return "before";
    if (rel > 0.72) return "after";
    return "inside";
  }
  return rel < 0.5 ? "before" : "after";
}

function isValidDrop(
  nodes: ManuscriptNode[],
  dragId: string,
  dragType: DragType,
  targetId: string,
  where: OutlineDropWhere,
) {
  if (dragId === targetId && where !== "inside") return false;
  const target = resolveOutlineDrop(nodes, targetId, where);
  if (!target) return false;
  if (dragType === "folder" && target.parentId !== null) return false;
  if (target.parentId === dragId) return false;
  return true;
}

export const OutlineNav = memo(function OutlineNav({ docId }: { docId: string }) {
  const {
    nodes,
    templateName,
    freeLayout,
    activeNodeId,
    tastingChapterIds,
    selectNode,
    addChapter,
    addSection,
    moveNode,
    deleteNode,
    renameNode,
    setSectionActLabel,
    setChapterAvailableForTasting,
    setSectionAvailableForTasting,
    withdrawTasting,
    tastingPick,
    chapterMeasures,
  } = useManuscript();
  const [expanded, setExpanded] = useState(() => new Set(collectFolderIds(nodes)));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string>();
  const [menuChapter, setMenuChapter] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [menuSection, setMenuSection] = useState<{
    id: string;
    title: string;
    actLabel?: string;
    showActLabel: boolean;
  } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<DropHint | null>(null);
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(
    null,
  );
  const nodesRef = useRef(nodes);
  const moveNodeRef = useRef(moveNode);
  const dragIdRef = useRef<string | null>(null);
  const dragTypeRef = useRef<DragType | null>(null);
  const dropHintRef = useRef<DropHint | null>(null);
  nodesRef.current = nodes;
  moveNodeRef.current = moveNode;

  const hasRootFolder = nodes.some((node) => node.type === "folder");
  const dragged = dragId ? findNode(nodes, dragId) : null;

  function toggleFolder(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleAddChapter(folderId: string | null) {
    if (folderId) {
      setExpanded((current) => new Set(current).add(folderId));
    }
    const id = addChapter(folderId);
    if (id) setEditingId(id);
  }

  function handleAddSection() {
    const id = addSection();
    if (id) {
      setExpanded((current) => new Set(current).add(id));
      setEditingId(id);
    }
  }

  const applyDropFromPoint = useCallback((x: number, y: number) => {
    const currentId = dragIdRef.current;
    const currentType = dragTypeRef.current;
    if (!currentId || !currentType) return;

    const el = document.elementFromPoint(x, y);
    const target = el?.closest("[data-outline-drop]") as HTMLElement | null;
    if (!target) {
      dropHintRef.current = null;
      setDropHint(null);
      return;
    }

    const targetId = target.dataset.outlineId;
    const kind = target.dataset.outlineKind as DragType | undefined;
    const mode = target.dataset.outlineDrop;
    if (!targetId || !kind) {
      dropHintRef.current = null;
      setDropHint(null);
      return;
    }

    const rect = target.getBoundingClientRect();
    const clientY =
      mode === "end"
        ? rect.bottom
        : mode === "inside"
          ? rect.top + rect.height / 2
          : y;
    const where = dropZone(kind, currentType, clientY, rect);
    if (!isValidDrop(nodesRef.current, currentId, currentType, targetId, where)) {
      dropHintRef.current = null;
      setDropHint(null);
      return;
    }

    const next = { targetId, where };
    dropHintRef.current = next;
    setDropHint((current) => {
      if (current?.targetId === targetId && current.where === where) {
        return current;
      }
      return next;
    });
  }, []);

  const beginPointerDrag = useCallback(
    (id: string, type: DragType, event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();

      const pending = { id, type, x: event.clientX, y: event.clientY };
      let started = false;
      const handle = event.currentTarget;
      handle.setPointerCapture(event.pointerId);

      const stop = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        if (handle.hasPointerCapture(event.pointerId)) {
          handle.releasePointerCapture(event.pointerId);
        }
        document.body.style.removeProperty("cursor");
        document.body.style.removeProperty("user-select");
      };

      const onMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - pending.x;
        const dy = moveEvent.clientY - pending.y;
        if (!started) {
          if (dx * dx + dy * dy < 36) return;
          started = true;
          dragIdRef.current = pending.id;
          dragTypeRef.current = pending.type;
          dropHintRef.current = null;
          document.body.style.cursor = "grabbing";
          document.body.style.userSelect = "none";
          setDragId(pending.id);
          setDropHint(null);
        }
        moveEvent.preventDefault();
        setDragPoint({ x: moveEvent.clientX, y: moveEvent.clientY });
        applyDropFromPoint(moveEvent.clientX, moveEvent.clientY);
      };

      const onUp = () => {
        stop();
        const currentId = dragIdRef.current;
        const currentHint = dropHintRef.current;
        if (currentId && currentHint) {
          const target = resolveOutlineDrop(
            nodesRef.current,
            currentHint.targetId,
            currentHint.where,
          );
          if (target) {
            if (target.parentId) {
              setExpanded((current) =>
                new Set(current).add(target.parentId as string),
              );
            }
            moveNodeRef.current(currentId, target.parentId, target.index);
          }
        }
        dragIdRef.current = null;
        dragTypeRef.current = null;
        dropHintRef.current = null;
        setDragId(null);
        setDropHint(null);
        setDragPoint(null);
      };

      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [applyDropFromPoint],
  );

  const [trackedPick, setTrackedPick] = useState(tastingPick);
  if (tastingPick !== trackedPick) {
    setTrackedPick(tastingPick);
    if (tastingPick) {
      setExpanded(new Set(collectFolderIds(nodes)));
    } else {
      setPickError(undefined);
    }
  }

  useEffect(() => {
    if (dropHint?.where !== "inside") return;
    const timer = window.setTimeout(() => {
      setExpanded((current) => new Set(current).add(dropHint.targetId));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [dropHint]);

  const dragValue = {
    dragId,
    dropHint,
    beginPointerDrag,
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <EditorSectionTabs
        docId={docId}
        active="estrutura"
        className="mt-4"
      />
      {templateName ? (
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {freeLayout ? `${templateName} · Livre` : templateName}
        </p>
      ) : null}
      <Separator className="my-3" />
      {tastingPick ? (
        <TastingPickNote
          error={pickError}
          onError={setPickError}
          nodes={nodes}
          measures={chapterMeasures}
        />
      ) : null}
      <TastingPickUiContext.Provider value={setPickError}>
      <OutlineDragContext.Provider value={dragValue}>
      <nav
        aria-label="Estrutura do original"
        className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1"
      >
        {nodes.map((node) => (
          <OutlineItem
            key={node.id}
            node={node}
            depth={0}
            freeLayout={freeLayout}
            expanded={expanded}
            activeNodeId={activeNodeId}
            editingId={editingId}
            onToggle={toggleFolder}
            onSelect={selectNode}
            onRename={renameNode}
            onStartEdit={setEditingId}
            onAddChapter={handleAddChapter}
            onOpenChapterMenu={setMenuChapter}
            onOpenSectionMenu={setMenuSection}
            tastingChapterIds={tastingChapterIds}
          />
        ))}
        {freeLayout ? (
          <NewSectionButton onClick={handleAddSection} />
        ) : !hasRootFolder ? (
          <NewChapterButton depth={0} onClick={() => handleAddChapter(null)} />
        ) : null}
        {dragId ? <RootEndDrop /> : null}
      </nav>
      </OutlineDragContext.Provider>
      </TastingPickUiContext.Provider>
      {dragId && dragPoint && dragged ? (
        createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed z-50 max-w-56 truncate rounded-md bg-ink px-2 py-1 text-xs font-medium text-paper shadow-lg"
            style={{ left: dragPoint.x + 12, top: dragPoint.y + 12 }}
          >
            {dragged.title.trim() ||
              (dragged.type === "document" ? "Sem nome" : dragged.title)}
          </div>,
          document.body,
        )
      ) : null}
      {menuChapter ? (
        <ChapterMenuDialog
          title={menuChapter.title}
          tasting={tastingChapterIds.has(menuChapter.id)}
          bundleTasting={tastingChapterIds.has(tastingBundleChapterId(docId))}
          onClose={() => setMenuChapter(null)}
          onToggleTasting={async (available, input) => {
            const result = await setChapterAvailableForTasting(
              menuChapter.id,
              available,
              input,
            );
            return result;
          }}
          onWithdrawBundle={async () => withdrawTasting("bundle")}
          onDelete={() => deleteNode(menuChapter.id)}
        />
      ) : null}
      {menuSection ? (
        <SectionMenuDialog
          title={menuSection.title}
          actLabel={menuSection.actLabel}
          showActLabel={menuSection.showActLabel}
          tasting={tastingChapterIds.has(menuSection.id)}
          isActTaken={(label) =>
            isActLabelTaken(nodes, label, menuSection.id)
          }
          onClose={() => setMenuSection(null)}
          onSetActLabel={(actLabel) => {
            setSectionActLabel(menuSection.id, actLabel);
            setMenuSection((current) =>
              current ? { ...current, actLabel: actLabel ?? undefined } : current,
            );
          }}
          onToggleTasting={async (available, input) => {
            const result = await setSectionAvailableForTasting(
              menuSection.id,
              available,
              input,
            );
            return result;
          }}
          onDelete={() => deleteNode(menuSection.id)}
        />
      ) : null}
    </div>
  );
});

function OutlineItem({
  node,
  depth,
  freeLayout,
  expanded,
  activeNodeId,
  editingId,
  onToggle,
  onSelect,
  onRename,
  onStartEdit,
  onAddChapter,
  onOpenChapterMenu,
  onOpenSectionMenu,
  tastingChapterIds,
}: {
  node: ManuscriptNode;
  depth: number;
  freeLayout: boolean;
  expanded: Set<string>;
  activeNodeId: string;
  editingId: string | null;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onStartEdit: (id: string | null) => void;
  onAddChapter: (folderId: string | null) => void;
  onOpenChapterMenu: (chapter: { id: string; title: string }) => void;
  onOpenSectionMenu: (section: {
    id: string;
    title: string;
    actLabel?: string;
    showActLabel: boolean;
  }) => void;
  tastingChapterIds: Set<string>;
}) {
  const paddingLeft = 8 + depth * 12;

  if (node.type === "folder") {
    const open = expanded.has(node.id);

    if (freeLayout) {
      return (
        <div>
          <OutlineDropRow id={node.id} kind="folder">
            <SectionRow
              id={node.id}
              title={node.title}
              actLabel={node.actLabel}
              open={open}
              editing={editingId === node.id}
              paddingLeft={paddingLeft}
              tasting={tastingChapterIds.has(node.id)}
              onToggle={() => onToggle(node.id)}
              onRename={(title) => onRename(node.id, title)}
              onStartEdit={() => onStartEdit(node.id)}
              onStopEdit={() => onStartEdit(null)}
              onOpenMenu={() =>
                onOpenSectionMenu({
                  id: node.id,
                  title: node.title,
                  actLabel: node.actLabel,
                  showActLabel: true,
                })
              }
            />
          </OutlineDropRow>
          {open ? (
            <>
              {node.children.map((child) => (
                <OutlineItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  freeLayout={freeLayout}
                  expanded={expanded}
                  activeNodeId={activeNodeId}
                  editingId={editingId}
                  onToggle={onToggle}
                  onSelect={onSelect}
                  onRename={onRename}
                  onStartEdit={onStartEdit}
                  onAddChapter={onAddChapter}
                  onOpenChapterMenu={onOpenChapterMenu}
                  onOpenSectionMenu={onOpenSectionMenu}
                  tastingChapterIds={tastingChapterIds}
                />
              ))}
              <NewChapterButton
                depth={depth + 1}
                folderId={node.id}
                onClick={() => onAddChapter(node.id)}
              />
            </>
          ) : null}
        </div>
      );
    }

    return (
      <div>
        <OutlineDropRow id={node.id} kind="folder">
          <div
            className="group/folder flex w-full items-center gap-0.5 rounded-md py-0.5 pr-0.5"
            style={{ paddingLeft }}
          >
            <DragHandle
              id={node.id}
              type="folder"
              label={node.title}
            />
            <button
              type="button"
              onClick={() => onToggle(node.id)}
              aria-expanded={open}
              className="text-sidebar-foreground/80 hover:bg-sidebar-accent flex min-w-0 flex-1 items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition"
            >
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 transition-transform",
                  !open && "-rotate-90",
                )}
                strokeWidth={1.6}
              />
              <Folder className="size-3.5 shrink-0 opacity-70" strokeWidth={1.6} />
              <span className="min-w-0 truncate font-medium">{node.title}</span>
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Ações de ${node.title}`}
              onClick={() =>
                onOpenSectionMenu({
                  id: node.id,
                  title: node.title,
                  actLabel: node.actLabel,
                  showActLabel: false,
                })
              }
              className="text-muted-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
            >
              <EllipsisVertical className="size-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </OutlineDropRow>
        {open ? (
          <>
            {node.children.map((child) => (
              <OutlineItem
                key={child.id}
                node={child}
                depth={depth + 1}
                freeLayout={freeLayout}
                expanded={expanded}
                activeNodeId={activeNodeId}
                editingId={editingId}
                onToggle={onToggle}
                onSelect={onSelect}
                onRename={onRename}
                onStartEdit={onStartEdit}
                onAddChapter={onAddChapter}
                onOpenChapterMenu={onOpenChapterMenu}
                onOpenSectionMenu={onOpenSectionMenu}
                tastingChapterIds={tastingChapterIds}
              />
            ))}
            <NewChapterButton
              depth={depth + 1}
              folderId={node.id}
              onClick={() => onAddChapter(node.id)}
            />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <OutlineDropRow id={node.id} kind="document">
      <ChapterRow
        id={node.id}
        title={node.title}
        active={node.id === activeNodeId}
        editing={editingId === node.id}
        paddingLeft={paddingLeft}
        onSelect={() => onSelect(node.id)}
        onRename={(title) => onRename(node.id, title)}
        onStartEdit={() => onStartEdit(node.id)}
        onStopEdit={() => onStartEdit(null)}
        onOpenMenu={() => onOpenChapterMenu({ id: node.id, title: node.title })}
        tasting={tastingChapterIds.has(node.id)}
      />
    </OutlineDropRow>
  );
}

function selectionWordCount(
  nodes: ManuscriptNode[],
  selection: Set<string>,
  measures: Record<string, TastingMeasure>,
) {
  let words = 0;

  function walk(list: ManuscriptNode[]) {
    for (const node of list) {
      if (node.type === "folder") {
        walk(node.children);
        continue;
      }
      if (!selection.has(node.id)) continue;
      words += measures[node.id]?.words ?? 0;
    }
  }

  walk(nodes);
  return words;
}

function TastingPickNote({
  error,
  onError,
  nodes,
  measures,
}: {
  error?: string;
  onError: (message?: string) => void;
  nodes: ManuscriptNode[];
  measures: Record<string, TastingMeasure>;
}) {
  const {
    tastingSelection,
    documentTitle,
    publishTastingSelection,
    withdrawTasting,
    toggleTastingPick,
    tastingChapterIds,
    measuresReady,
    markAllTastingChapters,
    clearTastingSelection,
  } = useManuscript();
  const [pending, setPending] = useState<"publish" | "withdraw" | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const words = selectionWordCount(nodes, tastingSelection, measures);
  const coverTitleIsDefault = isCreationDefaultBookTitle(documentTitle);
  const overLimit = words > MAX_TASTING_WORDS;
  const canPublish =
    tastingSelection.size > 0 && !coverTitleIsDefault && pending === null;
  const published = tastingChapterIds.size > 0;
  const eligible = eligibleTastingChapterIds(nodes, measures);
  const allMarked =
    eligible.length > 0 && eligible.every((id) => tastingSelection.has(id));
  const publishTitle = coverTitleIsDefault
    ? "Troque o título da obra no topo. Ele vai para a capa da degustação."
    : tastingSelection.size === 0
      ? "Marque ao menos um capítulo."
      : undefined;

  async function publish(input: TastingPublishInput) {
    if (!canPublish) return { ok: false as const, error: "Marque ao menos um capítulo." };
    setPending("publish");
    onError(undefined);
    try {
      const result = await publishTastingSelection(input);
      if (!result.ok) {
        onError(result.error ?? "Não foi possível disponibilizar a seleção.");
        return result;
      }
      setContextOpen(false);
      toggleTastingPick();
      return result;
    } finally {
      setPending(null);
    }
  }

  async function withdraw() {
    if (pending || !published) return;
    setPending("withdraw");
    onError(undefined);
    try {
      const result = await withdrawTasting("all");
      if (!result.ok) {
        onError(result.error ?? "Não foi possível retirar da degustação.");
        return;
      }
      toggleTastingPick();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mb-2">
      <div className="flex items-center gap-1">
        <TastingPickHelp
          words={words}
          overLimit={overLimit}
          coverTitleIsDefault={coverTitleIsDefault}
        />
        <p
          className={cn(
            "min-w-0 flex-1 truncate text-[11px] tabular-nums",
            overLimit ? "font-medium text-amber-800" : "text-muted-foreground",
          )}
        >
          {formatWordCount(words)} palavras
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          if (allMarked) clearTastingSelection();
          else markAllTastingChapters();
        }}
        disabled={!measuresReady || eligible.length === 0 || pending !== null}
        title={
          !measuresReady
            ? "Contando os capítulos…"
            : eligible.length === 0
              ? "Nenhum capítulo com texto para marcar."
              : undefined
        }
        className="mt-1.5 inline-flex h-8 w-full items-center justify-center rounded-xl bg-white px-3 text-[12px] font-medium text-ink ring-1 ring-ink/15 transition hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {allMarked ? "Desmarcar todos" : "Marcar todos"}
      </button>
      <button
        type="button"
        onClick={() => setContextOpen(true)}
        disabled={!canPublish}
        title={publishTitle}
        className="mt-1.5 inline-flex h-8 w-full items-center justify-center rounded-xl bg-ink px-3 text-[12px] font-medium text-paper transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending === "publish" ? "Disponibilizando…" : "Disponibilizar"}
      </button>
      {published ? (
        <button
          type="button"
          onClick={() => void withdraw()}
          disabled={pending !== null}
          className="mt-1.5 inline-flex h-8 w-full items-center justify-center rounded-xl bg-white px-3 text-[12px] font-medium text-ink ring-1 ring-ink/15 transition hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending === "withdraw" ? "Retirando…" : "Retirar da degustação"}
        </button>
      ) : null}
      {error ? <p className="mt-1.5 text-[11px] text-rose-700">{error}</p> : null}
      {contextOpen ? (
        <TastingContextDialog
          onClose={() => {
            if (pending) return;
            setContextOpen(false);
          }}
          onConfirm={publish}
        />
      ) : null}
    </div>
  );
}

function TastingPickHelp({
  words,
  overLimit,
  coverTitleIsDefault,
}: {
  words: number;
  overLimit: boolean;
  coverTitleIsDefault: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const noteId = useId();

  useLayoutEffect(() => {
    if (!open) return;

    function place() {
      const button = buttonRef.current;
      const note = noteRef.current;
      if (!button || !note) return;
      const rect = button.getBoundingClientRect();
      const width = note.offsetWidth;
      const height = note.offsetHeight;
      const margin = 8;
      let left = rect.left;
      if (left + width > window.innerWidth - margin) {
        left = Math.max(margin, window.innerWidth - width - margin);
      }
      let top = rect.bottom + 6;
      if (top + height > window.innerHeight - margin) {
        top = Math.max(margin, rect.top - height - 6);
      }
      setBox({ top, left });
    }

    place();
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [open, words, overLimit, coverTitleIsDefault]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (buttonRef.current?.contains(target) || noteRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={noteId}
        aria-label="O que vai para a degustação?"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
      >
        <CircleHelp className="size-3.5" strokeWidth={1.6} />
      </button>
      {open
        ? createPortal(
            <div
              ref={noteRef}
              id={noteId}
              role="region"
              aria-label="O que vai para a degustação?"
              style={{ top: box?.top ?? -9999, left: box?.left ?? 0 }}
              className="fixed z-50 w-72 rounded-2xl border border-ink/10 bg-white p-3 text-left text-[11px] leading-relaxed text-ink/70 shadow-lg shadow-black/10"
            >
              <p className="font-medium text-ink">O que vai para a degustação?</p>
              <p className="mt-2">
                Marque os capítulos que entram, ou use Marcar todos. Eles só
                vão juntos, na ordem da barra, quando você clicar em
                Disponibilizar.
              </p>
              <p className="mt-1">
                Para um trecho do texto, selecione no editor e use Disponibilizar
                para degustação. No público, o trecho cabe em 5.000 palavras.
                Para leitores beta, não há esse limite.
              </p>
              <p className="mt-1">
                Um capítulo pode ficar sem nome. O nome que veio da estrutura
                automática continua inacessível: troque ou apague. Se escrever
                um nome, use pelo menos 5 caracteres.
              </p>
              <p
                className={cn(
                  "mt-2",
                  coverTitleIsDefault ? "font-medium text-amber-800" : "text-ink/55",
                )}
              >
                {coverTitleIsDefault
                  ? "O título no topo ainda é o da estrutura. Troque-o: ele vai para a capa da degustação."
                  : "O título no topo é o que aparece na capa."}
              </p>
              <p className="mt-2 font-medium text-ink tabular-nums">
                {formatWordCount(words)} palavras na seleção
              </p>
              <p className={cn("mt-1", overLimit ? "text-amber-800" : "text-ink/55")}>
                {overLimit
                  ? `No público, entram até ${formatWordCount(MAX_TASTING_WORDS)} palavras. Para leitores beta, o texto vai inteiro.`
                  : `No público, o limite é ${formatWordCount(MAX_TASTING_WORDS)} palavras. Para leitores beta, não há esse limite.`}
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function spokenChapterTitle(title: string) {
  return title.trim() || "capítulo sem nome";
}

function ChapterTastingMeter({
  measure,
  titleIssue,
  waiting,
  scopeNote,
}: {
  measure?: TastingMeasure;
  titleIssue: string | null;
  waiting: boolean;
  scopeNote?: string | null;
}) {
  let reading = "Contando…";
  if (!waiting) {
    if (!measure || measure.words <= 0) {
      reading = "Sem texto para degustação";
    } else {
      const count = `${formatWordCount(measure.characters)} / ${formatWordCount(measure.publishableCharacters)} caracteres`;
      reading = measure.fitsEntirely ? count : `${count} · passa do limite`;
    }
  }

  return (
    <p
      className={cn(
        "pb-1 text-[10px] leading-snug",
        measure && !measure.fitsEntirely && measure.words > 0
          ? "text-amber-800"
          : "text-ink/50",
      )}
    >
      {reading}
      {titleIssue ? ` · ${titleIssue}` : ""}
      {scopeNote ? ` · ${scopeNote}` : ""}
    </p>
  );
}

function ChapterRow({
  id,
  title,
  active,
  editing,
  paddingLeft,
  onSelect,
  onRename,
  onStartEdit,
  onStopEdit,
  onOpenMenu,
  tasting,
}: {
  id: string;
  title: string;
  active: boolean;
  editing: boolean;
  paddingLeft: number;
  onSelect: () => void;
  onRename: (title: string) => void;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onOpenMenu: () => void;
  tasting: boolean;
}) {
  const {
    tastingPick,
    tastingPickMode,
    tastingSelection,
    toggleTastingSelection,
    activeNodeId,
    chapterMeasures,
    measuresReady,
  } = useManuscript();
  const [draft, setDraft] = useState(title);
  const ignoreBlurRef = useRef(false);
  const measure = chapterMeasures[id];
  const nameForTasting = editing ? draft : title;
  const titleIssue = tastingTitleIssue(nameForTasting);
  const selected = tastingSelection.has(id);
  const waiting = tastingPick && !measure && !measuresReady;
  const empty = Boolean(measure && measure.words <= 0);
  const outsideSingle =
    tastingPickMode === "single" && id !== activeNodeId;
  const waitingForMode = tastingPickMode === null;
  const blocked =
    Boolean(titleIssue) ||
    outsideSingle ||
    waitingForMode ||
    empty ||
    !measure;
  const checkboxDisabled = waiting || (blocked && !selected);

  function togglePicked() {
    if (checkboxDisabled) return;
    if (!selected && blocked) return;
    toggleTastingSelection(id);
  }

  function commit() {
    const next = draft.trim().replace(/\s+/g, " ");
    setDraft(next);
    if (next !== title) onRename(next);
    onStopEdit();
  }

  return (
    <div
      className={cn(
        "group/chapter flex w-full gap-0.5 rounded-md py-0.5 pr-0.5 text-sm transition",
        tastingPick ? "items-start" : "items-center",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
      )}
      style={{ paddingLeft }}
    >
      <DragHandle id={id} type="document" label={spokenChapterTitle(title)} disabled={editing} />
      {tastingPick ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          aria-label={
            selected
              ? `Tirar ${spokenChapterTitle(title)} da seleção`
              : `Incluir ${spokenChapterTitle(title)} na seleção`
          }
          disabled={checkboxDisabled}
          onClick={togglePicked}
          className={cn(
            "mt-1.5 inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition",
            selected ? "border-ink bg-ink text-paper" : "border-ink/40 bg-white",
            checkboxDisabled && "cursor-not-allowed opacity-35",
          )}
        >
          {selected ? <Check className="size-3" strokeWidth={2.4} /> : null}
        </button>
      ) : null}
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        aria-label={`Abrir ${spokenChapterTitle(title)}`}
        className="flex size-6 shrink-0 items-center justify-center"
      >
        <FileText className="size-3.5 opacity-70" strokeWidth={1.6} />
      </button>

      <div className="min-w-0 flex-1">
      {editing ? (
        <input
          autoFocus
          value={draft}
          placeholder="Sem nome"
          aria-label="Nome do capítulo"
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (ignoreBlurRef.current) {
              ignoreBlurRef.current = false;
              return;
            }
            commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              ignoreBlurRef.current = true;
              setDraft(title);
              onStopEdit();
            }
          }}
          className="min-w-0 w-full bg-transparent py-1 font-medium outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            onSelect();
            setDraft(title);
            onStartEdit();
          }}
          className={cn(
            "min-w-0 w-full truncate py-1 text-left",
            active && "font-medium",
          )}
        >
          {title.trim() ? (
            title
          ) : (
            <span className="italic opacity-50">Sem nome</span>
          )}
        </button>
      )}
      {tastingPick ? (
        <ChapterTastingMeter
          measure={measure}
          titleIssue={titleIssue}
          waiting={waiting}
          scopeNote={
            outsideSingle && !selected ? "só o capítulo aberto" : null
          }
        />
      ) : null}
      </div>

      {tasting ? (
        <span
          title="Disponível para degustação"
          aria-label="Disponível para degustação"
          className="bg-ink/30 size-1.5 shrink-0 rounded-full"
        />
      ) : null}

      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ações de ${spokenChapterTitle(title)}`}
        onClick={onOpenMenu}
        className="text-muted-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
      >
        <EllipsisVertical className="size-3.5" strokeWidth={1.6} />
      </button>
    </div>
  );
}

function SectionRow({
  id,
  title,
  actLabel,
  open,
  editing,
  paddingLeft,
  tasting,
  onToggle,
  onRename,
  onStartEdit,
  onStopEdit,
  onOpenMenu,
}: {
  id: string;
  title: string;
  actLabel?: string;
  open: boolean;
  editing: boolean;
  paddingLeft: number;
  tasting: boolean;
  onToggle: () => void;
  onRename: (title: string) => void;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onOpenMenu: () => void;
}) {
  const [draft, setDraft] = useState(title);
  const ignoreBlurRef = useRef(false);

  function commit() {
    const next = draft.trim() || "Sem título";
    setDraft(next);
    if (next !== title) onRename(next);
    onStopEdit();
  }

  return (
    <div
      className="group/section text-sidebar-foreground/80 hover:bg-sidebar-accent flex w-full items-center gap-0.5 rounded-md py-0.5 pr-0.5 text-sm transition"
      style={{ paddingLeft }}
    >
      <DragHandle id={id} type="folder" label={title} disabled={editing} />
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? `Recolher ${title}` : `Expandir ${title}`}
        className="flex size-6 shrink-0 items-center justify-center"
      >
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            !open && "-rotate-90",
          )}
          strokeWidth={1.6}
        />
      </button>
      <Folder className="size-3.5 shrink-0 opacity-70" strokeWidth={1.6} />
      <div className="min-w-0 flex-1">
        {actLabel ? (
          <p className="truncate text-[10px] font-medium tracking-[0.16em] text-ink/45 uppercase">
            {actLabel}
          </p>
        ) : null}
        {editing ? (
          <input
            autoFocus
            value={draft}
            aria-label="Nome da seção"
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              if (ignoreBlurRef.current) {
                ignoreBlurRef.current = false;
                return;
              }
              commit();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                ignoreBlurRef.current = true;
                setDraft(title);
                onStopEdit();
              }
            }}
            className="min-w-0 w-full bg-transparent py-0.5 font-medium outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(title);
              onStartEdit();
            }}
            className="min-w-0 w-full truncate py-0.5 text-left font-medium"
          >
            {title}
          </button>
        )}
      </div>
      {tasting ? (
        <span
          title="Seção disponível para degustação"
          aria-label="Seção disponível para degustação"
          className="bg-ink/30 size-1.5 shrink-0 rounded-full"
        />
      ) : null}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ações de ${title}`}
        onClick={onOpenMenu}
        className="text-muted-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
      >
        <EllipsisVertical className="size-3.5" strokeWidth={1.6} />
      </button>
    </div>
  );
}

function OutlineDropRow({
  id,
  kind,
  children,
}: {
  id: string;
  kind: DragType;
  children: ReactNode;
}) {
  const drag = useOutlineDrag();
  const hint = drag.dropHint?.targetId === id ? drag.dropHint.where : null;
  const dragging = drag.dragId === id;

  return (
    <div
      data-outline-drop="row"
      data-outline-id={id}
      data-outline-kind={kind}
      className={cn("relative", dragging && "pointer-events-none opacity-50")}
    >
      {hint === "before" ? <DropLine position="top" /> : null}
      {hint === "after" ? <DropLine position="bottom" /> : null}
      {hint === "inside" ? (
        <div className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-ink/35" />
      ) : null}
      {children}
    </div>
  );
}

function DragHandle({
  id,
  type,
  label,
  disabled,
}: {
  id: string;
  type: DragType;
  label: string;
  disabled?: boolean;
}) {
  const drag = useOutlineDrag();

  return (
    <span
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      aria-label={`Reordenar ${label}`}
      onPointerDown={(event) => {
        if (disabled) return;
        drag.beginPointerDrag(id, type, event);
      }}
      className={cn(
        "text-muted-foreground inline-flex size-6 shrink-0 touch-none items-center justify-center rounded-md opacity-40 transition hover:bg-black/5 hover:opacity-100",
        disabled ? "cursor-default opacity-20" : "cursor-grab active:cursor-grabbing",
      )}
    >
      <GripVertical className="size-3.5" strokeWidth={1.6} />
    </span>
  );
}

function DropLine({ position }: { position: "top" | "bottom" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute right-1 left-1 z-10 h-0.5 rounded-full bg-ink",
        position === "top" ? "top-0" : "bottom-0",
      )}
    />
  );
}

function RootEndDrop() {
  const { nodes } = useManuscript();
  const drag = useOutlineDrag();
  const last = nodes[nodes.length - 1];
  if (!last) return null;

  return (
    <div
      data-outline-drop="end"
      data-outline-id={last.id}
      data-outline-kind={last.type}
      className="relative min-h-6"
    >
      {drag.dropHint?.targetId === last.id && drag.dropHint.where === "after" ? (
        <DropLine position="top" />
      ) : null}
    </div>
  );
}

function NewChapterButton({
  depth,
  folderId,
  onClick,
}: {
  depth: number;
  folderId?: string;
  onClick: () => void;
}) {
  const drag = useOutlineDrag();
  const hint =
    folderId && drag.dropHint?.targetId === folderId && drag.dropHint.where === "inside"
      ? "inside"
      : null;

  return (
    <button
      type="button"
      onClick={onClick}
      data-outline-drop={folderId ? "inside" : undefined}
      data-outline-id={folderId}
      data-outline-kind={folderId ? "folder" : undefined}
      className={cn(
        "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground mt-0.5 flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition",
        hint === "inside" && "bg-sidebar-accent ring-1 ring-ink/25",
      )}
      style={{ paddingLeft: 8 + depth * 12 }}
    >
      <Plus className="size-3.5 shrink-0" strokeWidth={1.6} />
      Novo capítulo
    </button>
  );
}

function NewSectionButton({ onClick }: { onClick: () => void }) {
  const drag = useOutlineDrag();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground mt-1 flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition",
        drag.dragId && "pointer-events-none",
      )}
      style={{ paddingLeft: 8 }}
    >
      <Plus className="size-3.5 shrink-0" strokeWidth={1.6} />
      Nova seção
    </button>
  );
}

function ChapterMenuDialog({
  title,
  tasting,
  bundleTasting,
  onClose,
  onToggleTasting,
  onWithdrawBundle,
  onDelete,
}: {
  title: string;
  tasting: boolean;
  bundleTasting: boolean;
  onClose: () => void;
  onToggleTasting: (available: boolean, input?: TastingPublishInput) => Promise<{
    ok: boolean;
    tasting: boolean;
    error?: string;
    truncated?: boolean;
  }>;
  onWithdrawBundle: () => Promise<{ ok: boolean; error?: string }>;
  onDelete: () => { ok: boolean; error?: string };
}) {
  const titleId = useId();
  const displayTitle = title.trim() || "Sem nome";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [truncated, setTruncated] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending || contextOpen) return;
      if (confirmingDelete) setConfirmingDelete(false);
      else onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmingDelete, contextOpen, onClose, pending]);

  async function handleToggle(input?: TastingPublishInput) {
    if (pending) return;
    if (!tasting && input === undefined) {
      setContextOpen(true);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      const result = await onToggleTasting(!tasting, input);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível atualizar a degustação.");
        return result;
      }
      setTruncated(Boolean(result.tasting && result.truncated));
      setContextOpen(false);
      return result;
    } finally {
      setPending(false);
    }
  }

  async function handleWithdrawBundle() {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      const result = await onWithdrawBundle();
      if (!result.ok) {
        setError(result.error ?? "Não foi possível retirar da degustação.");
        return;
      }
      onClose();
    } finally {
      setPending(false);
    }
  }

  function handleDelete() {
    if (pending) return;
    setPending(true);
    setError(undefined);
    const result = onDelete();
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Não foi possível excluir o capítulo.");
      return;
    }
    onClose();
  }

  return (
    <>
    {createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        {confirmingDelete ? (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Capítulo
            </p>
            <h2
              id={titleId}
              className="mt-2 text-xl font-medium tracking-tight text-ink"
            >
              Excluir este capítulo?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              “{displayTitle}” será apagado de forma permanente. Essa ação não pode ser
              desfeita.
            </p>
            {error ? (
              <p className="mt-3 text-sm text-rose-700">{error}</p>
            ) : null}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={pending}
                className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
              >
                {pending ? "Excluindo…" : "Excluir"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Capítulo
            </p>
            <h2
              id={titleId}
              className="mt-2 text-xl font-medium tracking-tight text-ink"
            >
              {displayTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              {tasting
                ? "Este capítulo está em degustação. No público, vale o limite de 5.000 palavras. Para leitores beta, o texto vai inteiro."
                : "Disponibilize o capítulo para degustação. No público, entram até 5.000 palavras. Para leitores beta, o texto vai inteiro."}
            </p>
            {truncated ? (
              <p className="mt-2 text-sm leading-relaxed text-ink/55">
                Só as primeiras 5.000 palavras foram publicadas.
              </p>
            ) : null}
            {error ? (
              <p className="mt-3 text-sm text-rose-700">{error}</p>
            ) : null}
            <button
              type="button"
              onClick={() => void handleToggle()}
              disabled={pending}
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
            >
              {pending
                ? "Salvando…"
                : tasting
                  ? "Remover da degustação"
                  : "Disponibilizar para degustação"}
            </button>
            {bundleTasting ? (
              <button
                type="button"
                onClick={() => void handleWithdrawBundle()}
                disabled={pending}
                className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
              >
                {pending ? "Salvando…" : "Retirar o texto da degustação"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setError(undefined);
                setConfirmingDelete(true);
              }}
              disabled={pending}
              className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border border-rose-200/80 bg-white/50 px-5 text-sm font-medium text-rose-700 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-rose-50 disabled:opacity-50"
            >
              Excluir capítulo
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            >
              Fechar
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )}
      {contextOpen ? (
        <TastingContextDialog
          onClose={() => {
            if (pending) return;
            setContextOpen(false);
          }}
          onConfirm={handleToggle}
        />
      ) : null}
    </>
  );
}

function SectionMenuDialog({
  title,
  actLabel,
  showActLabel,
  tasting,
  isActTaken,
  onClose,
  onSetActLabel,
  onToggleTasting,
  onDelete,
}: {
  title: string;
  actLabel?: string;
  showActLabel: boolean;
  tasting: boolean;
  isActTaken: (label: string) => boolean;
  onClose: () => void;
  onSetActLabel: (actLabel: string | null) => void;
  onToggleTasting: (available: boolean, input?: TastingPublishInput) => Promise<{
    ok: boolean;
    tasting: boolean;
    error?: string;
    truncated?: boolean;
  }>;
  onDelete: () => { ok: boolean; error?: string };
}) {
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [truncated, setTruncated] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [actDraft, setActDraft] = useState(
    () => parseActNumber(actLabel)?.toString() ?? "",
  );
  const actConflict =
    actDraft !== "" &&
    Number.isInteger(Number(actDraft)) &&
    Number(actDraft) > 0 &&
    isActTaken(`Ato ${Number(actDraft)}`) &&
    parseActNumber(actLabel) !== Number(actDraft);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending || contextOpen) return;
      if (confirmingDelete) setConfirmingDelete(false);
      else onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmingDelete, contextOpen, onClose, pending]);

  async function handleToggle(input?: TastingPublishInput) {
    if (pending) return;
    if (!tasting && input === undefined) {
      setContextOpen(true);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      const result = await onToggleTasting(!tasting, input);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível atualizar a degustação.");
        return result;
      }
      setTruncated(Boolean(result.tasting && result.truncated));
      setContextOpen(false);
      return result;
    } finally {
      setPending(false);
    }
  }

  function handleDelete() {
    if (pending) return;
    setPending(true);
    setError(undefined);
    const result = onDelete();
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Não foi possível excluir a seção.");
      return;
    }
    onClose();
  }

  function handleActChange(value: string) {
    setActDraft(value);
    setError(undefined);
    if (!value) {
      onSetActLabel(null);
      return;
    }
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1) return;
    const label = `Ato ${n}`;
    if (isActTaken(label)) return;
    onSetActLabel(label);
  }

  return (
    <>
    {createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg"
      >
        {confirmingDelete ? (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Seção
            </p>
            <h2
              id={titleId}
              className="mt-2 text-xl font-medium tracking-tight text-ink"
            >
              Excluir esta seção?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              “{title}” e os capítulos dentro dela serão apagados de forma
              permanente. Essa ação não pode ser desfeita.
            </p>
            {error ? (
              <p className="mt-3 text-sm text-rose-700">{error}</p>
            ) : null}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={pending}
                className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
              >
                {pending ? "Excluindo…" : "Excluir"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
              Seção
            </p>
            <h2
              id={titleId}
              className="mt-2 text-xl font-medium tracking-tight text-ink"
            >
              {title}
            </h2>
            {showActLabel ? (
              <label className="mt-4 block">
                <span className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                  Número do ato
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  placeholder="Ex.: 1"
                  value={actDraft}
                  onChange={(event) => handleActChange(event.target.value)}
                  className="mt-2 h-11 w-full rounded-2xl border border-white/50 bg-white/70 px-3 text-sm text-ink outline-none"
                />
                {actConflict ? (
                  <p className="mt-2 text-sm text-rose-700">
                    O Ato {actDraft} já está em outra seção.
                  </p>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-ink/55">
                    No modo livre, numere os atos como quiser. Cada número só
                    pode aparecer uma vez.
                  </p>
                )}
              </label>
            ) : null}
            {showActLabel ? (
              <>
                <p className="mt-4 text-sm leading-relaxed text-ink/65">
                  {tasting
                    ? "Esta seção está em degustação. No público, vale o limite de 5.000 palavras. Para leitores beta, o texto vai inteiro."
                    : "Disponibilize a seção para degustação. No público, entram até 5.000 palavras. Para leitores beta, o texto vai inteiro."}
                </p>
                {truncated ? (
                  <p className="mt-2 text-sm leading-relaxed text-ink/55">
                    Só as primeiras 5.000 palavras foram publicadas.
                  </p>
                ) : null}
              </>
            ) : null}
            {error ? (
              <p className="mt-3 text-sm text-rose-700">{error}</p>
            ) : null}
            {showActLabel ? (
              <button
                type="button"
                onClick={() => void handleToggle()}
                disabled={pending}
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-50"
              >
                {pending
                  ? "Salvando…"
                  : tasting
                    ? "Remover da degustação"
                    : "Disponibilizar seção para degustação"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setError(undefined);
                setConfirmingDelete(true);
              }}
              disabled={pending}
              className={cn(
                "inline-flex h-12 w-full items-center justify-center rounded-2xl border border-rose-200/80 bg-white/50 px-5 text-sm font-medium text-rose-700 shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-rose-50 disabled:opacity-50",
                showActLabel ? "mt-3" : "mt-6",
              )}
            >
              Excluir seção
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
            >
              Fechar
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )}
      {contextOpen ? (
        <TastingContextDialog
          onClose={() => {
            if (pending) return;
            setContextOpen(false);
          }}
          onConfirm={handleToggle}
        />
      ) : null}
    </>
  );
}
