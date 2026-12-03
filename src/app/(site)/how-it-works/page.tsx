import { HashRedirect } from "@/components/HashRedirect";

// Moved to the homepage (DESIGN.md #5): this address now jumps to /#how-it-works.
export default function Page() {
  return <HashRedirect id="how-it-works" label="How it works" />;
}
