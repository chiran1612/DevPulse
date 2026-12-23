import { createFileRoute } from "@tanstack/react-router";
import { handleOllamaChat } from "@/lib/ai/ollama-chat.server";

export const Route = createFileRoute("/api/ollama-chat")({
  server: { handlers: { POST: ({ request }) => handleOllamaChat(request) } },
});
