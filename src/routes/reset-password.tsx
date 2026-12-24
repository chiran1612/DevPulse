// Import the helpers from @tanstack/react-router.
import { createFileRoute } from "@tanstack/react-router";
// Import the helpers from @/components/devpulse-auth.
import { AccountForm } from "@/components/devpulse-auth";
// Dedicated recovery URL: AccountForm reads the email-link token only when submitting a new password.
// Continue the surrounding expression with `export const Route = createFileRoute("/reset-password")({`.
export const Route = createFileRoute("/reset-password")({
  // Define the head field, callback, or option in this contract.
  head: () => ({
    // Define the meta field, callback, or option in this contract.
    meta: [
      // Set the meta option in this object.
      { title: "Reset Password — DevPulse" },
      // Set the meta option in this object.
      { name: "description", content: "Securely reset your DevPulse account password." },
      // Set the meta option in this object.
      { property: "og:title", content: "Reset Password — DevPulse" },
      // Set the meta option in this object.
      { property: "og:description", content: "Securely reset your DevPulse account password." },
      // Set the meta option in this object.
      { property: "og:type", content: "website" },
      // Set the meta option in this object.
      { name: "twitter:card", content: "summary_large_image" },
      // Close the preceding list.
    ],
    // Close the preceding block or object.
  }),
  // Define the component field, callback, or option in this contract.
  component: () => <AccountForm reset />,
  // Close the preceding block or object.
});
