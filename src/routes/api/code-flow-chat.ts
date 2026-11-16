import { createFileRoute } from "@tanstack/react-router";
import { handleCodeFlowChat } from "@/lib/ai/code-flow.server";

export const Route = createFileRoute("/api/code-flow-chat")({
  server: { handlers: { POST: ({ request }) => handleCodeFlowChat(request) } },
});
