import type { JSONContent } from "@tiptap/react";

export type ManuscriptDocumentNode = {
  id: string;
  type: "document";
  title: string;
  content: JSONContent;
};

export type ManuscriptLayout = "prestructured" | "free";

export type ManuscriptFolderNode = {
  id: string;
  type: "folder";
  title: string;
  actLabel?: string;
  children: ManuscriptNode[];
};

export type ManuscriptNode = ManuscriptDocumentNode | ManuscriptFolderNode;

export type ManuscriptContent = {
  kind: "manuscript";
  templateId: string;
  layout: ManuscriptLayout;
  activeNodeId: string;
  nodes: ManuscriptNode[];
};

export type ManuscriptStructureDocumentNode = {
  id: string;
  type: "document";
  title: string;
};

export type ManuscriptStructureFolderNode = {
  id: string;
  type: "folder";
  title: string;
  actLabel?: string;
  children: ManuscriptStructureNode[];
};

export type ManuscriptStructureNode =
  | ManuscriptStructureDocumentNode
  | ManuscriptStructureFolderNode;

export type ManuscriptStructure = {
  kind: "manuscript";
  templateId: string;
  layout: ManuscriptLayout;
  activeNodeId: string;
  nodes: ManuscriptStructureNode[];
};

export type TemplateDocumentNode = {
  id: string;
  type: "document";
  title: string;
  content: string;
};

export type TemplateFolderNode = {
  id: string;
  type: "folder";
  title: string;
  children: TemplateNode[];
};

export type TemplateNode = TemplateDocumentNode | TemplateFolderNode;

export type ProjectTemplate = {
  template_id: string;
  name: string;
  description: string;
  nodes: TemplateNode[];
};
