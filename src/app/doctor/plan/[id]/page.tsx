import { DoctorPatientView } from "./view";

// Static export: one page per sample patient.
export function generateStaticParams() {
  return [{ id: "nadia" }, { id: "rafiq" }];
}

export const dynamicParams = false;

export default async function DoctorPatientPage({ params }: PageProps<"/doctor/plan/[id]">) {
  const { id } = await params;
  return <DoctorPatientView id={id} />;
}
