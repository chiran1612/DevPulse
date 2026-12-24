import { createFileRoute } from "@tanstack/react-router";
import { handleCodeFlowChat } from "@/lib/ai/code-flow.server";

export const Route = createFileRoute("/api/code-flow-chat")({
  // Pass the original request to the server so the AI call can use its body and cancellation signal.
  server: { handlers: { POST: ({ request }) => handleCodeFlowChat(request) } },
});
