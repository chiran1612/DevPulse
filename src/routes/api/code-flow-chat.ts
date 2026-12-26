import { createFileRoute } from "@tanstack/react-router";
import { handleCodeFlowChat } from "@/lib/ai/code-flow.server";
import { captureServerEvent } from "@/lib/posthog.server";

export const Route = createFileRoute("/api/code-flow-chat")({
  // Pass the original request to the server so the AI call can use its body and cancellation signal.
  server: {
    handlers: {
      POST: async ({ request }) => {
        const response = await handleCodeFlowChat(request);
        // Link to the browser session via tracing headers and await a bounded flush:
        // edge handlers are torn down after responding, so unflushed events are lost.
        await captureServerEvent(
          "code_flow_chat_completed",
          { route: "/api/code-flow-chat", status: response.status },
          request.headers.get("x-posthog-distinct-id"),
          request.headers.get("x-posthog-session-id"),
        );
        return response;
      },
    },
  },
});
