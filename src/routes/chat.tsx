import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Bot, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiOrigin } from "@/lib/spring-api";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chat — DevPulse" },
      { name: "description", content: "Chat with your local Ollama LLM" },
      { property: "og:title", content: "Chat — DevPulse" },
      { property: "og:description", content: "Chat with your local Ollama LLM" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const suggestions = [
  "What is a React hook?",
  "Explain Docker networking",
  "How does JWT auth work?",
  "What is Spring Boot?",
];

function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const sendMutation = useMutation({
    mutationFn: async ({
      text,
      history,
      assistantId,
    }: {
      text: string;
      history: { role: ChatMessage["role"]; content: string }[];
      assistantId: string;
    }) => {
      console.log("[chat] apiOrigin:", apiOrigin);
      console.log("[chat] sending to:", `${apiOrigin}/api/v1/chat`);

      const response = await fetch(`${apiOrigin}/api/v1/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });

      console.log("[chat] response status:", response.status);

      if (!response.ok) {
        let message = "The request could not be completed.";
        try {
          const error = (await response.json()) as { error?: string; message?: string };
          if (error.error) message = error.error;
          else if (error.message) message = error.message;
        } catch {
          // Use the generic message when the response body is not valid JSON.
        }
        throw new Error(message);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body received.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("event:") || !line.startsWith("data:")) continue;

          const token = line.slice(5);
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? { ...message, content: message.content + token }
                : message,
            ),
          );
        }
      }
    },
    onError: (_error, { assistantId }) => {
      setMessages((prev) => prev.filter((message) => message.id !== assistantId));
    },
  });
  const isPending = sendMutation.isPending;

  // Auto-scroll to the bottom whenever messages update or the mutation is pending.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPending]);

  function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isPending) return;

    // Snapshot the current messages as history before appending the new user turn.
    const history = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    // Append the user message immediately so the UI feels responsive.
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    // Reserve a slot for the assistant reply; content will grow as tokens arrive.
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: "" }]);
    sendMutation.mutate({ text: trimmed, history, assistantId });
  }

  const error =
    sendMutation.error instanceof Error
      ? sendMutation.error.message
      : sendMutation.error
        ? "An unexpected error occurred."
        : null;
  const isLastMessageStreaming =
    isPending && messages.length > 0 && messages[messages.length - 1]?.role === "assistant";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-6">
        {/* Header */}
        <header className="mb-6 flex items-center gap-3">
          <Link
            to="/"
            className="rounded-md p-2 text-muted-foreground hover:bg-accent"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">DevPulse AI Chat</h1>
            <p className="text-xs text-muted-foreground">
              Powered by Ollama (llama3.2:3b) running locally
            </p>
          </div>
        </header>

        {/* Message area */}
        <main className="flex-1 space-y-5 pb-4">
          {/* Suggestion chips shown when no conversation has started */}
          {messages.length === 0 && !isPending && (
            <div className="grid gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="rounded-lg border border-border bg-card p-3 text-left text-sm text-card-foreground hover:bg-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Conversation messages */}
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="whitespace-pre-wrap text-sm leading-relaxed">
                {m.content === "" &&
                isLastMessageStreaming &&
                m.id === messages[messages.length - 1]?.id ? (
                  <span className="animate-pulse text-muted-foreground">...</span>
                ) : (
                  m.content || <span className="text-muted-foreground">Thinking…</span>
                )}
              </div>
            ),
          )}

          {/* Error display */}
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/50 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          {/* Scroll anchor */}
          <div ref={bottomRef} />
        </main>

        {/* Sticky input form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="sticky bottom-4 flex items-end gap-2 rounded-lg border border-border bg-card p-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            rows={2}
            placeholder="Ask anything about software development…"
            aria-label="Your message"
            disabled={isPending}
            className="flex-1 resize-none bg-transparent px-2 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <Button
            type="submit"
            aria-label="Send"
            disabled={!input.trim() || isPending}
            size="icon"
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
