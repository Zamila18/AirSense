import { DashboardShell } from "@/components/DashboardShell";

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="org">{children}</DashboardShell>;
}
