import { HashRedirect } from "@/components/HashRedirect";

// Moved to the homepage (DESIGN.md #5): this address now jumps to /#forecast.
export default function Page() {
  return <HashRedirect id="forecast" label="Forecast" />;
}
