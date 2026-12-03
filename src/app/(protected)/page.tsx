import { listProjects } from "@/server/services/project.service";
import { DashboardClient } from "@/features/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialProjects = await listProjects();
  return <DashboardClient initialProjects={initialProjects} />;
}
