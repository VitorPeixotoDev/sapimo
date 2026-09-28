"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  ConnectionMode,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type EdgeTypes,
  type NodeChange,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowLeft, Loader2, PenLine, Sparkles } from "lucide-react";
import { EditorSectionTabs } from "@/components/editor/editor-section-tabs";
import { PlotActSidebar } from "@/components/plot/plot-act-sidebar";
import { PlotChapterHintButton } from "@/components/plot/plot-chapter-hint-button";
import { PlotLinkEdge } from "@/components/plot/plot-edge";
import { SapienteIntroDialog } from "@/components/plot/sapiente-intro-dialog";
import {
  chapterHasCompleteSapienteLinks,
  chapterPlotFingerprint,
  sapientePlotCards,
  sapientePlotLinks,
} from "@/lib/plot/sapiente";
import { ORIGINAIS_HREF } from "@/lib/dashboard/section";
import { SAPIENTE_LABEL } from "@/lib/sapiente/constants";
import {
  getSapienteRunFingerprint,
  markSapienteRun,
} from "@/lib/sapiente/prefs";
import { generateSapienteChapterBriefing } from "@/src/actions/ai";
import {
  PlotCardActionsContext,
  PlotCardNode,
} from "@/components/plot/plot-card-node";
import {
  chapterTitleMap,
  createLaneNodes,
  folderIdFromLaneId,
  getActDefinitions,
  nextCardPositionInChapter,
  SNAP_GRID,
} from "@/lib/plot/lanes";
import {
  addStructureChapter,
  renameStructureNode,
  type ManuscriptStructure,
} from "@/lib/manuscript";
import { PlotEditableTitle } from "@/components/plot/plot-editable-title";
import { updateManuscriptStructure } from "@/src/actions/documents";
import { saveUserPreferences } from "@/lib/db";
import {
  DEFAULT_DOCUMENT_WORKSPACE,
  type DocumentWorkspace,
} from "@/lib/documents/workspace";
import {
  getDocumentWorkspace,
  seedDocumentWorkspace,
  subscribeDocumentWorkspace,
} from "@/lib/documents/workspace-store";
import {
  flushPlotSnapshot,
  getPlotSnapshot,
  getServerPlotSnapshot,
  migratePlotFromLocal,
  seedPlotSnapshot,
  setPlotSnapshot,
  subscribePlot,
} from "@/lib/plot/storage";
import {
  isPlotCardNode,
  isPlotLaneNode,
  type PlotCardKind,
  type PlotCardNode as PlotCardNodeType,
  type PlotEdge,
  type PlotFlowNode,
  type PlotLaneNode,
  type PlotSnapshot,
} from "@/lib/plot/types";

const nodeTypes = {
  plotCard: PlotCardNode,
} satisfies NodeTypes;

const edgeTypes = {
  plotLink: PlotLinkEdge,
} satisfies EdgeTypes;

const defaultEdgeOptions = {
  animated: true,
  style: { stroke: "#232421", strokeWidth: 2 },
};

function asFreeCard(card: PlotCardNodeType): PlotCardNodeType {
  return {
    id: card.id,
    type: "plotCard",
    position: card.position,
    data: card.data,
    selected: card.selected,
    dragging: card.dragging,
    measured: card.measured,
    draggable: true,
    selectable: true,
    deletable: true,
    connectable: true,
  };
}

function PlotCanvas({
  documentId,
  templateId,
  structure,
  initialPlot,
  selectedLaneId,
  selectedChapterId,
  chapterTitles,
}: {
  documentId: string;
  templateId: string;
  structure: ManuscriptStructure;
  initialPlot: PlotSnapshot | null;
  selectedLaneId: string;
  selectedChapterId: string | null;
  chapterTitles: Record<string, string>;
}) {
  const rf = useReactFlow<PlotFlowNode, PlotEdge>();
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const snapshot = useSyncExternalStore(
    (onStoreChange) => subscribePlot(documentId, onStoreChange),
    () => getPlotSnapshot(documentId, templateId, structure, initialPlot),
    () => getServerPlotSnapshot(templateId, structure, initialPlot),
  );
  const { nodes, edges } = snapshot;

  const displayNodes = useMemo(
    () =>
      nodes
        .filter(
          (node): node is PlotCardNodeType =>
            isPlotCardNode(node) &&
            node.parentId === selectedLaneId &&
            Boolean(selectedChapterId) &&
            node.data.chapterId === selectedChapterId,
        )
        .map(asFreeCard),
    [nodes, selectedChapterId, selectedLaneId],
  );

  const visibleIds = useMemo(
    () => new Set(displayNodes.map((node) => node.id)),
    [displayNodes],
  );

  const displayEdges = useMemo(
    () =>
      edges
        .filter(
          (edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target),
        )
        .map((edge) => ({ ...edge, type: "plotLink" as const })),
    [edges, visibleIds],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<PlotFlowNode>[]) => {
      const current = getPlotSnapshot(documentId, templateId, structure);
      const visible = current.nodes.filter(
        (node): node is PlotCardNodeType =>
          isPlotCardNode(node) &&
          node.parentId === selectedLaneId &&
          Boolean(selectedChapterId) &&
          node.data.chapterId === selectedChapterId,
      );
      const visibleIds = new Set(visible.map((node) => node.id));
      const allowed = changes.filter((change) => {
        if (change.type === "add") return false;
        if (change.type === "remove") return visibleIds.has(change.id);
        if ("id" in change) return visibleIds.has(change.id);
        return true;
      });
      if (allowed.length === 0) return;

      const nextVisible = applyNodeChanges(allowed, visible.map(asFreeCard));
      const nextById = new Map(nextVisible.map((node) => [node.id, node]));
      const removed = new Set(
        allowed
          .filter((change) => change.type === "remove")
          .map((change) => change.id),
      );

      setPlotSnapshot(documentId, {
        nodes: current.nodes.flatMap((node): PlotFlowNode[] => {
          if (removed.has(node.id)) return [];
          if (!isPlotCardNode(node)) return [node];
          const updated = nextById.get(node.id);
          if (!updated || !isPlotCardNode(updated)) return [node];
          return [
            {
              ...node,
              position: updated.position,
              selected: updated.selected,
              dragging: updated.dragging,
              measured: updated.measured ?? node.measured,
              parentId: selectedLaneId,
              extent: undefined,
              expandParent: false,
              width: undefined,
              height: undefined,
              data: {
                ...updated.data,
                chapterId: selectedChapterId ?? updated.data.chapterId,
              },
            },
          ];
        }),
        edges: current.edges.filter(
          (edge) => !removed.has(edge.source) && !removed.has(edge.target),
        ),
      });
    },
    [documentId, selectedChapterId, selectedLaneId, structure, templateId],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<PlotEdge>[]) => {
      const allowed = changes.filter((change) => change.type !== "add");
      if (allowed.length === 0) return;
      const current = getPlotSnapshot(documentId, templateId, structure);
      setPlotSnapshot(documentId, {
        nodes: current.nodes,
        edges: applyEdgeChanges(allowed, current.edges),
      });
    },
    [documentId, structure, templateId],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      const current = getPlotSnapshot(documentId, templateId, structure);
      const alreadyLinked = current.edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target,
      );
      if (alreadyLinked) return;

      setPlotSnapshot(documentId, {
        nodes: current.nodes,
        edges: addEdge(
          {
            ...connection,
            id: crypto.randomUUID(),
            type: "plotLink",
            animated: true,
            style: { stroke: "#232421", strokeWidth: 2 },
          },
          current.edges,
        ),
      });
    },
    [documentId, structure, templateId],
  );

  const requestDelete = useCallback((id: string, label: string) => {
    setPendingDelete({ id, label });
  }, []);

  const updateCardData = useCallback(
    (id: string, patch: Partial<PlotCardNodeType["data"]>) => {
      const current = getPlotSnapshot(documentId, templateId, structure);
      setPlotSnapshot(documentId, {
        nodes: current.nodes.map((node) => {
          if (!isPlotCardNode(node) || node.id !== id) return node;
          return {
            ...node,
            data: {
              ...node.data,
              ...patch,
              chapterId: node.data.chapterId,
              type: node.data.type,
            },
          };
        }),
        edges: current.edges,
      });
    },
    [documentId, structure, templateId],
  );

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    const current = getPlotSnapshot(documentId, templateId, structure);
    setPlotSnapshot(documentId, {
      nodes: current.nodes.filter((node) => node.id !== pendingDelete.id),
      edges: current.edges.filter(
        (edge) =>
          edge.source !== pendingDelete.id && edge.target !== pendingDelete.id,
      ),
    });
    setPendingDelete(null);
  }, [documentId, pendingDelete, structure, templateId]);

  useEffect(() => {
    if (displayNodes.length === 0) {
      rf.setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }
    const timeout = window.setTimeout(() => {
      void rf.fitView({ padding: 0.24, duration: 200 });
    }, 40);
    return () => window.clearTimeout(timeout);
  }, [displayNodes.length, rf, selectedChapterId, selectedLaneId]);

  return (
    <PlotCardActionsContext.Provider
      value={{ requestDelete, chapterTitles, updateCardData }}
    >
      <div className="relative h-full w-full">
        <ReactFlow<PlotFlowNode, PlotEdge>
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          deleteKeyCode={["Backspace", "Delete"]}
          onBeforeDelete={async ({ edges: nextEdges }) => ({
            nodes: [],
            edges: nextEdges,
          })}
          disableKeyboardA11y
          nodesConnectable
          elementsSelectable
          edgesReconnectable={false}
          connectOnClick
          connectionMode={ConnectionMode.Loose}
          connectionRadius={48}
          connectionDragThreshold={0}
          nodeDragThreshold={8}
          isValidConnection={() => true}
          defaultEdgeOptions={defaultEdgeOptions}
          connectionLineStyle={defaultEdgeOptions.style}
          defaultViewport={{ x: 0, y: 0, zoom: 1 }}
          snapToGrid
          snapGrid={SNAP_GRID}
          minZoom={0.2}
          maxZoom={1.8}
          className="h-full bg-transparent"
        >
          <Background color="#23242126" gap={20} size={1} />
          <Controls className="overflow-hidden! rounded-2xl! border-white/50! bg-white/70! shadow-sm! shadow-black/5!" />
        </ReactFlow>

        {displayNodes.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
            <p className="max-w-sm text-center text-sm leading-relaxed text-ink/50">
              {selectedChapterId
                ? "Este capítulo está vazio. Adicione um personagem, uma cena ou um cenário na barra ao lado."
                : "Selecione um capítulo na barra ao lado para ver os cartões."}
            </p>
          </div>
        ) : null}

        {pendingDelete ? (
          <DeleteCardDialog
            label={pendingDelete.label}
            onCancel={() => setPendingDelete(null)}
            onConfirm={confirmDelete}
          />
        ) : null}
      </div>
    </PlotCardActionsContext.Provider>
  );
}

export function PlotBoard({
  documentId,
  templateId,
  structure: initialStructure,
  plot: initialPlot,
  workspace: initialWorkspace,
  hideSapienteIntro = false,
  title,
  userMenu,
}: {
  documentId: string;
  templateId: string;
  structure: ManuscriptStructure;
  plot: PlotSnapshot | null;
  workspace?: DocumentWorkspace;
  hideSapienteIntro?: boolean;
  title: string;
  userMenu?: ReactNode;
}) {
  seedPlotSnapshot(documentId, initialPlot);
  seedDocumentWorkspace(documentId, initialWorkspace);
  const [structure, setStructure] = useState(initialStructure);
  const snapshot = useSyncExternalStore(
    (onStoreChange) => subscribePlot(documentId, onStoreChange),
    () => getPlotSnapshot(documentId, templateId, structure, initialPlot),
    () => getServerPlotSnapshot(templateId, structure, initialPlot),
  );
  const workspace = useSyncExternalStore(
    (onStoreChange) => subscribeDocumentWorkspace(documentId, onStoreChange),
    () => getDocumentWorkspace(documentId, initialWorkspace),
    () => initialWorkspace ?? DEFAULT_DOCUMENT_WORKSPACE,
  );
  const [hideIntro, setHideIntro] = useState(hideSapienteIntro);
  const [selectedLaneId, setSelectedLaneId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(
    null,
  );
  const [openLaneIds, setOpenLaneIds] = useState<Set<string>>(() => new Set());
  const [openChapterIds, setOpenChapterIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [sapienteBusyId, setSapienteBusyId] = useState<string | null>(null);
  const sapienteBusyRef = useRef(false);
  const [sapienteIntroChapterId, setSapienteIntroChapterId] = useState<
    string | null
  >(null);
  const [sapienteStatus, setSapienteStatus] = useState<{
    chapterId: string;
    kind: "ok" | "error";
    message: string;
  } | null>(null);

  const persistStructure = useCallback(
    (next: ManuscriptStructure) => {
      setStructure(next);
      void updateManuscriptStructure(documentId, next);
    },
    [documentId],
  );

  useEffect(() => {
    migratePlotFromLocal(documentId, initialPlot, templateId, initialStructure);
    return () => {
      flushPlotSnapshot(documentId);
    };
  }, [documentId, initialPlot, initialStructure, templateId]);

  const acts = useMemo(
    () => getActDefinitions(structure, templateId),
    [structure, templateId],
  );
  const chapterTitles = useMemo(() => chapterTitleMap(acts), [acts]);
  const sapienteReadyIds = useMemo(() => {
    const ids = new Set<string>();
    for (const act of acts) {
      for (const chapter of act.chapters) {
        if (chapterHasCompleteSapienteLinks(snapshot, chapter.id)) {
          ids.add(chapter.id);
        }
      }
    }
    return ids;
  }, [acts, snapshot]);

  const lanes = useMemo(() => {
    const current = snapshot.nodes.filter(isPlotLaneNode);
    return current.length > 0
      ? current
      : createLaneNodes(templateId, structure);
  }, [snapshot.nodes, structure, templateId]);

  const selectedLane: PlotLaneNode | null =
    lanes.find((lane) => lane.id === selectedLaneId) ?? lanes[0] ?? null;
  const activeLaneId = selectedLane?.id ?? null;
  const selectedAct =
    acts.find((act) => act.id === activeLaneId) ?? acts[0] ?? null;
  const selectedChapter =
    selectedAct?.chapters.find((chapter) => chapter.id === selectedChapterId) ??
    null;

  useEffect(() => {
    if (selectedLaneId || acts.length === 0) return;
    const first = acts[0];
    setSelectedLaneId(first.id);
    setOpenLaneIds(new Set([first.id]));
    const firstChapterId = first.chapters[0]?.id ?? null;
    setSelectedChapterId(firstChapterId);
    setOpenChapterIds(new Set(firstChapterId ? [firstChapterId] : []));
  }, [acts, selectedLaneId]);

  const addCard = useCallback(
    (laneId: string, chapterId: string, kind: PlotCardKind) => {
      const current = getPlotSnapshot(documentId, templateId, structure);
      const currentLanes =
        current.nodes.filter(isPlotLaneNode).length > 0
          ? current.nodes.filter(isPlotLaneNode)
          : createLaneNodes(templateId, structure);
      const lane =
        currentLanes.find((item) => item.id === laneId) ?? currentLanes[0];
      if (!lane) return;

      const act =
        acts.find((item) => item.id === lane.id) ??
        acts.find((item) => item.chapters.some((chapter) => chapter.id === chapterId));
      const chapterIndex = Math.max(
        0,
        act?.chapters.findIndex((chapter) => chapter.id === chapterId) ?? 0,
      );

      const newNode: PlotCardNodeType = {
        id: crypto.randomUUID(),
        type: "plotCard",
        parentId: lane.id,
        expandParent: false,
        position: nextCardPositionInChapter(
          current.nodes,
          lane.id,
          chapterId,
          chapterIndex,
        ),
        data: { type: kind, title: "", description: "", chapterId },
      };

      const withoutLanes = current.nodes.filter((node) => !isPlotLaneNode(node));
      setPlotSnapshot(documentId, {
        nodes: [...currentLanes, ...withoutLanes, newNode],
        edges: current.edges,
      });
      setSelectedLaneId(lane.id);
      setSelectedChapterId(chapterId);
      setOpenLaneIds((currentOpen) => new Set(currentOpen).add(lane.id));
      setOpenChapterIds((currentOpen) => new Set(currentOpen).add(chapterId));
    },
    [acts, documentId, structure, templateId],
  );

  function handleToggleAct(laneId: string) {
    setSelectedLaneId(laneId);
    setOpenLaneIds((current) => {
      const next = new Set(current);
      if (next.has(laneId)) next.delete(laneId);
      else next.add(laneId);
      return next;
    });
  }

  function handleSelectChapter(laneId: string, chapterId: string) {
    setSelectedLaneId(laneId);
    setSelectedChapterId(chapterId);
    setOpenLaneIds((current) => new Set(current).add(laneId));
    setOpenChapterIds((current) => new Set(current).add(chapterId));
  }

  function handleToggleChapter(laneId: string, chapterId: string) {
    setSelectedLaneId(laneId);
    setOpenLaneIds((current) => new Set(current).add(laneId));
    setOpenChapterIds((current) => {
      const next = new Set(current);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }

  function handleRenameChapter(chapterId: string, nextTitle: string) {
    persistStructure(renameStructureNode(structure, chapterId, nextTitle));
  }

  function handleAddChapter(laneId: string) {
    const folderId = folderIdFromLaneId(laneId);
    const result = addStructureChapter(structure, folderId);
    if (!result) return;
    persistStructure(result.structure);
    setSelectedLaneId(laneId);
    setSelectedChapterId(result.node.id);
    setOpenLaneIds((current) => new Set(current).add(laneId));
    setOpenChapterIds((current) => new Set(current).add(result.node.id));
  }

  const askSapiente = useCallback(
    (chapterId: string) => {
      if (sapienteBusyRef.current) return;
      if (!chapterHasCompleteSapienteLinks(snapshot, chapterId)) return;

      const fingerprint = chapterPlotFingerprint(snapshot, chapterId);
      if (getSapienteRunFingerprint(documentId, chapterId) === fingerprint) {
        return;
      }

      const chapterTitle =
        chapterTitles[chapterId] ??
        acts
          .flatMap((act) => act.chapters)
          .find((chapter) => chapter.id === chapterId)?.title ??
        "Capítulo";

      sapienteBusyRef.current = true;
      setSapienteBusyId(chapterId);
      setSapienteStatus(null);

      void generateSapienteChapterBriefing({
        documentId,
        chapterId,
        chapterTitle,
        cards: sapientePlotCards(snapshot, chapterId),
        links: sapientePlotLinks(snapshot, chapterId),
      })
        .then((result) => {
          if (result.success) {
            markSapienteRun(documentId, chapterId, fingerprint);
          }
          setSapienteStatus(
            result.success
              ? {
                chapterId,
                kind: "ok",
                message: "O briefing está no capítulo, em Estrutura.",
              }
              : {
                chapterId,
                kind: "error",
                message: result.error,
              },
          );
        })
        .catch(() => {
          setSapienteStatus({
            chapterId,
            kind: "error",
            message: "O Sapiente não conseguiu analisar este capítulo agora.",
          });
        })
        .finally(() => {
          sapienteBusyRef.current = false;
          setSapienteBusyId(null);
        });
    },
    [acts, chapterTitles, documentId, snapshot],
  );

  function handleSapienteClick(chapterId: string) {
    if (hideIntro) {
      askSapiente(chapterId);
      return;
    }
    setSapienteIntroChapterId(chapterId);
  }

  const sapienteReady = selectedChapter
    ? sapienteReadyIds.has(selectedChapter.id)
    : false;
  const sapienteUnchanged = selectedChapter
    ? (workspace.sapienteRuns[selectedChapter.id] ?? null) ===
      chapterPlotFingerprint(snapshot, selectedChapter.id)
    : false;
  const sapienteDisabled =
    !selectedChapter ||
    !sapienteReady ||
    sapienteUnchanged ||
    Boolean(sapienteBusyId);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-linear-to-br from-paper via-paper to-ink/20">
      <aside className="flex w-72 shrink-0 flex-col border-r border-white/40 bg-white/50 p-6 shadow-sm shadow-black/5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Link
            href={ORIGINAIS_HREF}
            aria-label="Voltar aos originais"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl text-ink/55 transition hover:bg-white/70 hover:text-ink"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <Link
            href={ORIGINAIS_HREF}
            className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase transition hover:text-ink/70"
          >
            SAPIMO
          </Link>
        </div>
        <EditorSectionTabs
          docId={documentId}
          active="trama"
          tone="paper"
          className="mt-4"
        />
        <h1 className="mt-5 text-xl font-medium tracking-tight text-ink">
          Atos
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          Os cartões ficam no capítulo em que nascem. O quadro mostra só aquele
          capítulo.
        </p>

        <PlotActSidebar
          acts={acts}
          selectedLaneId={activeLaneId}
          selectedChapterId={selectedChapterId}
          openLaneIds={openLaneIds}
          openChapterIds={openChapterIds}
          onToggleAct={handleToggleAct}
          onSelectChapter={handleSelectChapter}
          onToggleChapter={handleToggleChapter}
          onRenameChapter={handleRenameChapter}
          onAddChapter={handleAddChapter}
          onAddCard={addCard}
        />

        <div className="pt-6">
          {/* <button
            type="button"
            disabled
            title="Em breve"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper opacity-50 shadow-lg shadow-black/10"
          >
            <Sparkles className="size-4" strokeWidth={1.6} />
            Gerar esqueleto
          </button>
          <p className="mt-2 text-center text-[11px] text-ink/45">Em breve</p> */}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/40 bg-white/40 px-3 backdrop-blur-md">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
              Trama
            </p>
            <p className="truncate text-sm font-medium tracking-tight text-ink">
              {title}
            </p>
          </div>
          <Link
            href={`/editor/${documentId}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-ink px-4 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            <PenLine className="size-4" strokeWidth={1.6} />
            Começar a escrever
          </Link>
          {userMenu}
        </header>

        {selectedLane && activeLaneId ? (
          <div className="relative min-h-0 flex-1">
            <div className="pointer-events-none absolute top-3 left-4 z-10 w-fit max-w-[min(100%-2rem,28rem)]">
              <div className="pointer-events-auto rounded-2xl border border-white/50 bg-white/75 px-3 py-2 shadow-sm shadow-black/5 backdrop-blur-md">
                <p className="text-[11px] font-medium tracking-[0.18em] text-ink/45 uppercase">
                  {selectedLane.data.kicker}
                  <span className="mx-1.5 text-ink/25">·</span>
                  {selectedLane.data.title}
                </p>
                {selectedChapter ? (
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <PlotEditableTitle
                      value={selectedChapter.title}
                      ariaLabel="Título do capítulo"
                      onCommit={(nextTitle) =>
                        handleRenameChapter(selectedChapter.id, nextTitle)
                      }
                      className="block min-w-0 flex-1 text-base font-medium tracking-tight text-ink"
                    />
                    {selectedChapter.hint ? (
                      <PlotChapterHintButton
                        hint={selectedChapter.hint}
                        label={selectedChapter.title.trim() || "capítulo sem nome"}
                        className="size-7 text-ink/45 hover:text-[#c4843c]"
                      />
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-0.5 text-sm text-ink/50">
                    Selecione um capítulo
                  </p>
                )}
              </div>
            </div>
            <div className="h-full min-h-0">
              <ReactFlowProvider>
                <PlotCanvas
                  key={`${activeLaneId}:${selectedChapterId ?? ""}`}
                  documentId={documentId}
                  templateId={templateId}
                  structure={structure}
                  initialPlot={initialPlot}
                  selectedLaneId={activeLaneId}
                  selectedChapterId={selectedChapterId}
                  chapterTitles={chapterTitles}
                />
              </ReactFlowProvider>
            </div>
            {selectedChapter ? (
              <div className="pointer-events-none absolute right-4 bottom-4 z-10 flex w-[min(100%-2rem,20rem)] flex-col items-end gap-2">
                {sapienteStatus &&
                  sapienteStatus.chapterId === selectedChapter.id ? (
                  <p
                    aria-live="polite"
                    className={
                      sapienteStatus.kind === "ok"
                        ? "pointer-events-auto max-w-full rounded-2xl border border-white/50 bg-white/85 px-3 py-2 text-right text-[11px] leading-relaxed text-ink/70 shadow-sm shadow-black/5 backdrop-blur-md"
                        : "pointer-events-auto max-w-full rounded-2xl border border-white/50 bg-white/85 px-3 py-2 text-right text-[11px] leading-relaxed text-[#8a3b32] shadow-sm shadow-black/5 backdrop-blur-md"
                    }
                  >
                    {sapienteStatus.message}{" "}
                    {sapienteStatus.kind === "ok" ? (
                      <Link
                        href={`/editor/${documentId}`}
                        className="underline decoration-ink/30 underline-offset-2 hover:text-ink"
                      >
                        Abrir Estrutura
                      </Link>
                    ) : null}
                  </p>
                ) : null}
                <button
                  type="button"
                  disabled={sapienteDisabled}
                  title={
                    sapienteBusyId
                      ? "O Sapiente está a pensar…"
                      : sapienteUnchanged
                        ? "A trama não mudou desde o último briefing."
                        : sapienteReady
                          ? `Pedir briefing ao ${SAPIENTE_LABEL}`
                          : "Ligue ao menos um personagem, uma cena e um cenário neste capítulo."
                  }
                  aria-label={`Pedir briefing ao ${SAPIENTE_LABEL} para ${selectedChapter.title}`}
                  onClick={() => handleSapienteClick(selectedChapter.id)}
                  className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90 disabled:opacity-40"
                >
                  {sapienteBusyId === selectedChapter.id ? (
                    <Loader2 className="size-4 animate-spin" strokeWidth={1.6} />
                  ) : (
                    <Sparkles className="size-4" strokeWidth={1.6} />
                  )}
                  <span className="flex flex-col items-start leading-tight">
                    <span>
                      {sapienteBusyId === selectedChapter.id
                        ? "Sapiente a pensar…"
                        : "Sapiente"}
                    </span>
                    {sapienteBusyId === selectedChapter.id ? null : (
                      <span className="text-[10px] font-normal text-paper/70">
                        auxiliar de escrita
                      </span>
                    )}
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center p-8">
            <p className="max-w-sm text-center text-sm leading-relaxed text-ink/50">
              Selecione um ato na barra ao lado para abrir o quadro.
            </p>
          </div>
        )}
      </div>
      {sapienteIntroChapterId ? (
        <SapienteIntroDialog
          onCancel={(hideNextTime) => {
            if (hideNextTime) {
              setHideIntro(true);
              void saveUserPreferences({ hideSapienteIntro: true });
            }
            setSapienteIntroChapterId(null);
          }}
          onConfirm={(hideNextTime) => {
            const chapterId = sapienteIntroChapterId;
            if (hideNextTime) {
              setHideIntro(true);
              void saveUserPreferences({ hideSapienteIntro: true });
            }
            setSapienteIntroChapterId(null);
            askSapiente(chapterId);
          }}
        />
      ) : null}
    </div>
  );
}

function DeleteCardDialog({
  label,
  onCancel,
  onConfirm,
}: {
  label: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-white/50 bg-white/80 p-6 shadow-xl shadow-black/10 backdrop-blur-lg sm:p-7"
      >
        <p className="text-[11px] font-medium tracking-[0.22em] text-ink/45 uppercase">
          Trama
        </p>
        <h2
          id={titleId}
          className="mt-2 text-2xl font-medium tracking-tight text-ink"
        >
          Descartar este cartão?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          “{label}” sai deste ato e as ligações dele também. Essa ação não pode
          ser desfeita.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/50 bg-white/50 px-5 text-sm font-medium text-ink shadow-sm shadow-black/5 backdrop-blur-md transition hover:bg-white/70"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-ink px-5 text-sm font-medium text-paper shadow-lg shadow-black/10 transition hover:opacity-90"
          >
            Descartar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
