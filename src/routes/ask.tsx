import { createFileRoute, Link } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { ArrowLeft, GitBranch, Send, Square } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export const Route = createFileRoute("/ask")({
  head: () => ({
    meta: [
      { title: "Ask the Code Flow — DevPulse" },
      {
        name: "description",
        content: "Ask AI how DevPulse requests travel from React to Spring Boot and back.",
      },
      { property: "og:title", content: "Ask the Code Flow — DevPulse" },
      {
        property: "og:description",
        content: "AI explanations of DevPulse's frontend and Spring Boot code paths.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AskPage,
});

const suggestions = [
  "What happens when I log in?",
  "How is the personalized feed ranked?",
  "How does saving an article work end to end?",
  "How does content ingestion avoid duplicates?",
];

function AskPage() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/code-flow-chat" }),
  });
  const busy = status === "submitted" || status === "streaming";

  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    sendMessage({ text: text.trim() });
    setInput("");
  };

  return (
    <div className="min-h-dvh bg-card text-foreground">
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-6 py-6">
        <header className="mb-8 flex items-center gap-3 pb-4 border-b border-border">
          <Link
            to="/"
            className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-anchor text-anchor-accent">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h1 className="font-serif text-xl font-semibold text-foreground">Ask the Code Flow</h1>
            <p className="text-sm text-muted-foreground">
              Grounded answers from DevPulse’s frontend and Spring Boot architecture docs.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <main className="flex-1 space-y-5 pb-6">
          {messages.length === 0 && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => submit(s)}
                  className="rounded-lg border border-border bg-background p-3.5 text-left text-sm font-medium text-foreground hover:border-primary hover:bg-secondary"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m) => {
            const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
            return m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-lg bg-anchor px-4 py-2.5 text-sm text-anchor-foreground">
                  {text}
                </div>
              </div>
            ) : (
              <div
                key={m.id}
                className="max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-foreground pb-4 border-b border-border"
              >
                {text || <span className="text-muted-foreground">Tracing the code path…</span>}
              </div>
            );
          })}
          {status === "submitted" && (
            <p className="text-sm text-muted-foreground">Tracing the code path…</p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error.message || "The answer could not be generated."}
            </p>
          )}
        </main>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="sticky bottom-4 flex items-end gap-2 rounded-lg border border-input bg-card p-2 shadow-sm"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(input);
              }
            }}
            rows={2}
            placeholder="e.g. Which classes run when I save an article?"
            aria-label="Your question"
            className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {busy ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop"
              className="rounded-md bg-secondary p-2.5 text-secondary-foreground hover:bg-accent"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Ask"
              disabled={!input.trim()}
              className="rounded-md bg-primary p-2.5 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
