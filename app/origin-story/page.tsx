import type { Metadata } from "next";
import OriginStoryClient from "./OriginStoryClient";

export const metadata: Metadata = {
  title: "Origin Story | From the Z Process to The Flow Circuit",
  description:
    "25 years in the making. The timeline from Tony Greenberg's RampRate days and the Al Fahden Team Dimensions discovery through Harvard, Davos, and the 2025 launch of The Flow Circuit.",
  alternates: { canonical: "https://flow.tonygreenberg.com/origin-story" },
};

// Rendered on the server (no ClientOnly) so crawlers and link checkers get the
// full text: the page only touches window/document inside click handlers.
export default function Page() {
  return (
    <OriginStoryClient />
  );
}
