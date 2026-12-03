import { HashRedirect } from "@/components/HashRedirect";

// Moved to the homepage (DESIGN.md #5): this address now jumps to /#live.
export default function Page() {
  return <HashRedirect id="live" label="Live air" />;
}
