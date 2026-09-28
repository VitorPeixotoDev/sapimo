export const documentStatuses = [
  "mesa_de_trabalho",
  "oficina",
  "gaveta_funda",
  "arquivo_vivo",
] as const;

export type DocumentStatus = (typeof documentStatuses)[number];

export const DOCUMENT_STATUS_OPTIONS: readonly {
  id: DocumentStatus;
  label: string;
}[] = [
  { id: "mesa_de_trabalho", label: "Mesa de Trabalho" },
  { id: "oficina", label: "A Oficina (Em revisão)" },
  { id: "gaveta_funda", label: "Gaveta Funda (Ideias/Incubadora)" },
  { id: "arquivo_vivo", label: "Arquivo Vivo (Concluído/Publicado)" },
];

export function isDocumentStatus(value: unknown): value is DocumentStatus {
  return (
    typeof value === "string" &&
    (documentStatuses as readonly string[]).includes(value)
  );
}
