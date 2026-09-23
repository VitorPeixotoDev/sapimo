import { DirectoryScreen } from "@/components/dashboard/directory-screen";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { listCommunityDirectory } from "@/lib/directories/dal";
import { requireDashboardViewer } from "@/lib/dashboard/viewer";

export const metadata = {
  title: "Comunidades · SAPIMO",
};

export default async function ComunidadesPage() {
  const viewer = await requireDashboardViewer();
  const entries = await listCommunityDirectory();

  return (
    <DashboardShell
      user={viewer.user}
      preferences={viewer.preferences}
      section="comunidades"
    >
      <DirectoryScreen
        kicker="Ler"
        title="Comunidades"
        subtitle="As comunidades criadas pelos autores."
        empty="Nenhuma comunidade foi criada ainda."
        entries={entries}
      />
    </DashboardShell>
  );
}
