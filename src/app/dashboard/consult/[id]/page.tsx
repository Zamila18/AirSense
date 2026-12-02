import doctors from "@/data/doctors.json";
import { ConsultView } from "./view";

// Static export: one booking page per demo doctor.
export function generateStaticParams() {
  return doctors.doctors.map((d) => ({ id: d.id }));
}

export const dynamicParams = false;

export default async function ConsultPage({ params }: PageProps<"/dashboard/consult/[id]">) {
  const { id } = await params;
  return <ConsultView id={id} />;
}
