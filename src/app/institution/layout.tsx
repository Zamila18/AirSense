import { DashboardShell } from "@/components/DashboardShell";

export default function InstitutionLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="institution">{children}</DashboardShell>;
}
