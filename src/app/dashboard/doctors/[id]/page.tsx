import { DoctorProfile } from "@/components/profiles";
import doctors from "@/data/doctors.json";

// Static export: one profile per demo doctor (owner, 5 Dec 2026: general users see doctors' profiles).
export function generateStaticParams() {
  return doctors.doctors.map((d) => ({ id: d.id }));
}

export const dynamicParams = false;

export default async function Page({ params }: PageProps<"/dashboard/doctors/[id]">) {
  const { id } = await params;
  return <DoctorProfile id={id} />;
}
