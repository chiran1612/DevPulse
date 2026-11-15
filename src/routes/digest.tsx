import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/devpulse-dashboard";

// This leaf owns its URL and page metadata; the shared Dashboard handles the chosen view.
export const Route = createFileRoute("/digest")({
  head: () => ({
    meta: [
      { title: "Weekly Digest — DevPulse" },
      {
        name: "description",
        content: "Weekly Digest for your developer technology stack in DevPulse.",
      },
      { property: "og:title", content: "Weekly Digest — DevPulse" },
      {
        property: "og:description",
        content: "Weekly Digest for your developer technology stack in DevPulse.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Dashboard view="Weekly Digest" />,
});
