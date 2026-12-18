import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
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
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom whenever messages update or streaming state changes.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    // Snapshot the current messages as history before appending the new user turn.
    const historySnapshot = messages.map((m) => ({ role: m.role, content: m.content }));

    // Append the user message immediately so the UI feels responsive.
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setStreaming(true);
    setError(null);

    // Reserve a slot for the assistant reply; content will grow as tokens arrive.
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: "" }]);

    try {
      console.log("[chat] apiOrigin:", apiOrigin);
      console.log("[chat] sending to:", `${apiOrigin}/api/v1/chat`);

      const response = await fetch(`${apiOrigin}/api/v1/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history: historySnapshot }),
      });

      console.log("[chat] response status:", response.status);

      if (!response.ok) {
        let msg = "The request could not be completed.";
        try {
          const err = (await response.json()) as { error?: string; message?: string };
          if (err.error) msg = err.error;
          else if (err.message) msg = err.message;
        } catch {
          // Ignore parse failure.
        }
        setError(msg);
        // Remove the empty assistant placeholder on failure.
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }

      // Read the SSE stream and append tokens to the assistant message.
      const reader = response.body?.getReader();
      if (!reader) {
        setError("No response body received.");
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE lines are separated by "\n". Process all complete lines in the buffer.
        const lines = buffer.split("\n");
        // The last element may be an incomplete line; keep it in the buffer.
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          // Skip blank lines (SSE event separators) and "event:" lines.
          if (line.startsWith("event:")) continue;
          if (!line.startsWith("data:")) continue;

          const token = line.slice(5); // Strip the "data:" prefix.

          // Append the token to the assistant message content.
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + token } : m,
            ),
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setStreaming(false);
    }
  }

  const isLastMessageStreaming =
    streaming && messages.length > 0 && messages[messages.length - 1]?.role === "assistant";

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
          {messages.length === 0 && !streaming && (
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
                {m.content === "" && isLastMessageStreaming && m.id === messages[messages.length - 1]?.id ? (
                  <span className="animate-pulse text-muted-foreground">...</span>
                ) : (
                  m.content || (
                    <span className="text-muted-foreground">Thinking…</span>
                  )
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
            disabled={streaming}
            className="flex-1 resize-none bg-transparent px-2 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <Button
            type="submit"
            aria-label="Send"
            disabled={!input.trim() || streaming}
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
