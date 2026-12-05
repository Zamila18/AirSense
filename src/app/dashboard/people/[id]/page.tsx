import { PersonProfile } from "@/components/profiles";
import { PEOPLE } from "@/lib/people";

// Static export: one page per sample person (owner, 5 Dec 2026: general users see each other's profiles).
export function generateStaticParams() {
  return PEOPLE.map((p) => ({ id: p.id }));
}

export const dynamicParams = false;

export default async function Page({ params }: PageProps<"/dashboard/people/[id]">) {
  const { id } = await params;
  return <PersonProfile id={id} base="/dashboard" />;
}
