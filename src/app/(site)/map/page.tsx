import { HashRedirect } from "@/components/HashRedirect";

// Moved to the homepage (DESIGN.md #5): this address now jumps to /#map.
export default function Page() {
  return <HashRedirect id="map" label="Map" />;
}
