import type { JSONContent } from "@tiptap/react";
import type { DocumentStatus } from "@/lib/documents/status";
import type { DocumentWorkspace } from "@/lib/documents/workspace";
import type {
  ManuscriptContent,
  ManuscriptStructure,
} from "@/lib/manuscript/types";
import type { PlotSnapshot } from "@/lib/plot/types";

export type DocumentContent = JSONContent | ManuscriptContent | string;

export const EMPTY_DOCUMENT_CONTENT: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export type DocumentListItem = {
  id: string;
  title: string;
  status: DocumentStatus;
  updatedAt: string;
};

export type OwnedDocument = {
  id: string;
  title: string;
  status: DocumentStatus;
  structure: ManuscriptStructure;
  plot: PlotSnapshot | null;
  workspace: DocumentWorkspace;
  chapters: Record<string, JSONContent>;
  tastingChapterIds: string[];
  updatedAt: string;
};

export type LocalDocumentImport = {
  id: string;
  title: string;
  content: DocumentContent;
  updatedAt?: string;
};
