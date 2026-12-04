import { PersonProfile } from "@/components/profiles";
import { PEOPLE } from "@/lib/people";

// Static export: one page per sample person (owner, 5 Dec 2026: doctors and organizations see general users' profiles).
export function generateStaticParams() {
  return PEOPLE.map((p) => ({ id: p.id }));
}

export const dynamicParams = false;

export default async function Page({ params }: PageProps<"/institution/people/[id]">) {
  const { id } = await params;
  return <PersonProfile id={id} base="/institution" />;
}
