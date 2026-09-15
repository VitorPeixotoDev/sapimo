"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  EllipsisVertical,
  FileText,
  Folder,
  Plus,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { EditorSectionTabs } from "@/components/editor/editor-section-tabs";
import { useManuscript } from "@/components/editor/manuscript-provider";
import { collectFolderIds, type ManuscriptNode } from "@/lib/manuscript";
import { cn } from "@/lib/utils";

export function OutlineNav({ docId }: { docId: string }) {
  const {
    nodes,
    templateName,
    activeNodeId,
    tastingChapterIds,
    selectNode,
    addChapter,
    renameNode,
    setChapterAvailableForTasting,
  } =
    useManuscript();
  const [expanded, setExpanded] = useState(() => new Set(collectFolderIds(nodes)));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuChapter, setMenuChapter] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const hasRootFolder = nodes.some((node) => node.type === "folder");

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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <EditorSectionTabs
        docId={docId}
        active="estrutura"
        className="mt-4"
      />
      {templateName ? (
        <p className="mt-1 truncate text-xs text-muted-foreground">{templateName}</p>
      ) : null}
      <Separator className="my-3" />
      <nav
        aria-label="Estrutura do original"
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-1"
      >
        {nodes.map((node) => (
          <OutlineItem
            key={node.id}
            node={node}
            depth={0}
            expanded={expanded}
            activeNodeId={activeNodeId}
            editingId={editingId}
            onToggle={toggleFolder}
            onSelect={selectNode}
            onRename={renameNode}
            onStartEdit={setEditingId}
            onAddChapter={handleAddChapter}
            onOpenMenu={setMenuChapter}
            tastingChapterIds={tastingChapterIds}
          />
        ))}
        {!hasRootFolder ? (
          <NewChapterButton depth={0} onClick={() => handleAddChapter(null)} />
        ) : null}
      </nav>
      {menuChapter ? (
        <ChapterMenuDialog
          title={menuChapter.title}
          tasting={tastingChapterIds.has(menuChapter.id)}
          onClose={() => setMenuChapter(null)}
          onToggleTasting={async (available) => {
            const result = await setChapterAvailableForTasting(
              menuChapter.id,
              available,
            );
            return result;
          }}
        />
      ) : null}
    </div>
  );
}

function OutlineItem({
  node,
  depth,
  expanded,
  activeNodeId,
  editingId,
  onToggle,
  onSelect,
  onRename,
  onStartEdit,
  onAddChapter,
  onOpenMenu,
  tastingChapterIds,
}: {
  node: ManuscriptNode;
  depth: number;
  expanded: Set<string>;
  activeNodeId: string;
  editingId: string | null;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onStartEdit: (id: string | null) => void;
  onAddChapter: (folderId: string | null) => void;
  onOpenMenu: (chapter: { id: string; title: string }) => void;
  tastingChapterIds: Set<string>;
}) {
  const paddingLeft = 8 + depth * 12;

  if (node.type === "folder") {
    const open = expanded.has(node.id);

    return (
      <div>
        <button
          type="button"
          onClick={() => onToggle(node.id)}
          aria-expanded={open}
          className="text-sidebar-foreground/80 hover:bg-sidebar-accent flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition"
          style={{ paddingLeft }}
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
        {open ? (
          <>
            {node.children.map((child) => (
              <OutlineItem
                key={child.id}
                node={child}
                depth={depth + 1}
                expanded={expanded}
                activeNodeId={activeNodeId}
                editingId={editingId}
                onToggle={onToggle}
                onSelect={onSelect}
                onRename={onRename}
                onStartEdit={onStartEdit}
                onAddChapter={onAddChapter}
                onOpenMenu={onOpenMenu}
                tastingChapterIds={tastingChapterIds}
              />
            ))}
            <NewChapterButton
              depth={depth + 1}
              onClick={() => onAddChapter(node.id)}
            />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <ChapterRow
      title={node.title}
      active={node.id === activeNodeId}
      editing={editingId === node.id}
      paddingLeft={paddingLeft}
      onSelect={() => onSelect(node.id)}
      onRename={(title) => onRename(node.id, title)}
      onStartEdit={() => onStartEdit(node.id)}
      onStopEdit={() => onStartEdit(null)}
      onOpenMenu={() => onOpenMenu({ id: node.id, title: node.title })}
      tasting={tastingChapterIds.has(node.id)}
    />
  );
}

function ChapterRow({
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
      className={cn(
        "group/chapter flex w-full items-center gap-0.5 rounded-md py-0.5 pr-0.5 text-sm transition",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground",
      )}
      style={{ paddingLeft }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "page" : undefined}
        aria-label={`Abrir ${title}`}
        className="flex size-6 shrink-0 items-center justify-center"
      >
        <FileText className="size-3.5 opacity-70" strokeWidth={1.6} />
      </button>

      {editing ? (
        <input
          autoFocus
          value={draft}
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
          className="min-w-0 flex-1 bg-transparent py-1 font-medium outline-none"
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
            "min-w-0 flex-1 truncate py-1 text-left",
            active && "font-medium",
          )}
        >
          {title}
        </button>
      )}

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
        aria-label={`Ações de ${title}`}
        onClick={onOpenMenu}
        className="text-muted-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
      >
        <EllipsisVertical className="size-3.5" strokeWidth={1.6} />
      </button>
    </div>
  );
}

function NewChapterButton({
  depth,
  onClick,
}: {
  depth: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground mt-0.5 flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-sm transition"
      style={{ paddingLeft: 8 + depth * 12 }}
    >
      <Plus className="size-3.5 shrink-0" strokeWidth={1.6} />
      Novo capítulo
    </button>
  );
}

function ChapterMenuDialog({
  title,
  tasting,
  onClose,
  onToggleTasting,
}: {
  title: string;
  tasting: boolean;
  onClose: () => void;
  onToggleTasting: (available: boolean) => Promise<{
    ok: boolean;
    tasting: boolean;
    error?: string;
    truncated?: boolean;
  }>;
}) {
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, pending]);

  async function handleToggle() {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      const result = await onToggleTasting(!tasting);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível atualizar a degustação.");
        return;
      }
      setTruncated(Boolean(result.tasting && result.truncated));
    } finally {
      setPending(false);
    }
  }

  return createPortal(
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
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Capítulo
        </p>
        <h2
          id={titleId}
          className="mt-2 text-xl font-medium tracking-tight text-ink"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          {tasting
            ? "Este capítulo está visível na Biblioteca para qualquer pessoa da SAPIMO, até o limite de 5.000 palavras."
            : "Disponibilize o capítulo inteiro para degustação. Fica à vista de qualquer pessoa na Biblioteca, até o limite de 5.000 palavras."}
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
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70 disabled:opacity-50"
        >
          Fechar
        </button>
      </div>
    </div>,
    document.body,
  );
}
