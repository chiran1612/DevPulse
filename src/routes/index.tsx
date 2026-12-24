// Import the helpers from @tanstack/react-router.
import { createFileRoute } from "@tanstack/react-router";
// Import the helpers from @/components/devpulse-dashboard.
import { Dashboard } from "@/components/devpulse-dashboard";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
// Continue the surrounding expression with `export const Route = createFileRoute("/")({`.
export const Route = createFileRoute("/")({
  // Define the head field, callback, or option in this contract.
  head: () => ({
    // Define the meta field, callback, or option in this contract.
    meta: [
      // Set the meta option in this object.
      { title: "For You — DevPulse" },
      // Begin the next record or block.
      {
        // Define the name field, callback, or option in this contract.
        name: "description",
        // Define the content field, callback, or option in this contract.
        content: "A focused developer intelligence feed for your technology stack.",
        // Close the preceding block or object.
      },
      // Set the meta option in this object.
      { property: "og:title", content: "For You — DevPulse" },
      // Begin the next record or block.
      {
        // Define the property field, callback, or option in this contract.
        property: "og:description",
        // Define the content field, callback, or option in this contract.
        content: "A focused developer intelligence feed for your technology stack.",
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
  component: Index,
  // Close the preceding block or object.
});

// The home leaf selects the default personalized view; __root supplies its shared workspace state.
// Define Index and the inputs used by this part of the application.
function Index() {
  // Return the computed result to the caller.
  return <Dashboard />;
  // Close the preceding block or object.
}
