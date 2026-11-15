import { createFileRoute } from "@tanstack/react-router";
import { AccountForm } from "@/components/devpulse-auth";
// Dedicated recovery URL: AccountForm reads the email-link token only when submitting a new password.
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Password — DevPulse" },
      { name: "description", content: "Securely reset your DevPulse account password." },
      { property: "og:title", content: "Reset Password — DevPulse" },
      { property: "og:description", content: "Securely reset your DevPulse account password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <AccountForm reset />,
});
