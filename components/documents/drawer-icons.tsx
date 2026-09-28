import { Lightbulb, Pin, Trophy, Wrench, type LucideIcon } from "lucide-react";
import type { DocumentStatus } from "@/lib/documents/status";

export const DRAWER_ICONS: Record<DocumentStatus, LucideIcon> = {
  mesa_de_trabalho: Pin,
  oficina: Wrench,
  gaveta_funda: Lightbulb,
  arquivo_vivo: Trophy,
};
