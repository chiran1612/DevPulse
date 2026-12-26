import { createFileRoute } from "@tanstack/react-router";
import { handleOllamaChat } from "@/lib/ai/ollama-chat.server";
import { captureServerEvent } from "@/lib/posthog.server";

export const Route = createFileRoute("/api/ollama-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const response = await handleOllamaChat(request);
        // Link to the browser session via tracing headers and await a bounded flush:
        // edge handlers are torn down after responding, so unflushed events are lost.
        await captureServerEvent(
          "ollama_chat_completed",
          { route: "/api/ollama-chat", status: response.status },
          request.headers.get("x-posthog-distinct-id"),
          request.headers.get("x-posthog-session-id"),
        );
        return response;
      },
    },
  },
});
