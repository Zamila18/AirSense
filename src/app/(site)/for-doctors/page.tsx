import { HashRedirect } from "@/components/HashRedirect";

// Moved to the homepage (DESIGN.md #5): this address now jumps to /#for-doctors.
export default function Page() {
  return <HashRedirect id="for-doctors" label="For doctors" />;
}
