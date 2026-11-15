import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/devpulse-dashboard";

// This leaf owns its URL and page metadata; the shared Dashboard handles the chosen view.
export const Route = createFileRoute("/technologies")({
  head: () => ({
    meta: [
      { title: "My Technologies — DevPulse" },
      {
        name: "description",
        content: "My Technologies for your developer technology stack in DevPulse.",
      },
      { property: "og:title", content: "My Technologies — DevPulse" },
      {
        property: "og:description",
        content: "My Technologies for your developer technology stack in DevPulse.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Dashboard view="My Technologies" />,
});
