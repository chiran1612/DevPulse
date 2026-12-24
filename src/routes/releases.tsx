// Import the helpers from @tanstack/react-router.
import { createFileRoute } from "@tanstack/react-router";
// Import the helpers from @/components/devpulse-dashboard.
import { Dashboard } from "@/components/devpulse-dashboard";

// This leaf owns its URL and page metadata; the shared Dashboard handles the chosen view.
// Continue the surrounding expression with `export const Route = createFileRoute("/releases")({`.
export const Route = createFileRoute("/releases")({
  // Define the head field, callback, or option in this contract.
  head: () => ({
    // Define the meta field, callback, or option in this contract.
    meta: [
      // Set the meta option in this object.
      { title: "Releases — DevPulse" },
      // Set the meta option in this object.
      { name: "description", content: "Releases for your developer technology stack in DevPulse." },
      // Set the meta option in this object.
      { property: "og:title", content: "Releases — DevPulse" },
      // Begin the next record or block.
      {
        // Define the property field, callback, or option in this contract.
        property: "og:description",
        // Define the content field, callback, or option in this contract.
        content: "Releases for your developer technology stack in DevPulse.",
        // Close the preceding block or object.
      },
      // Set the meta option in this object.
      { property: "og:type", content: "website" },
      // Set the meta option in this object.
      { name: "twitter:card", content: "summary_large_image" },
      // Close the preceding list.
    ],
    // Close the preceding block or object.
  }),
  // Define the component field, callback, or option in this contract.
  component: () => <Dashboard view="Releases" />,
  // Close the preceding block or object.
});
