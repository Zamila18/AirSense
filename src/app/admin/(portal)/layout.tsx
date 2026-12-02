import { DashboardShell } from "@/components/DashboardShell";

// /admin/login sits outside this group, so it gets no admin shell.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="admin">{children}</DashboardShell>;
}
