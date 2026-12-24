// Ask the code-flow guide: questions about the documented frontend -> Spring Boot request flow.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { ArrowLeft, GitBranch, Send, Square } from "lucide-react";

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
  // useChat sends the conversation to the TanStack Start route and updates messages as the reply streams in.
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/code-flow-chat" }),
  });
  const busy = status === "submitted" || status === "streaming";
  // Suggested questions, Enter and the Ask button all use this handler.
  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    sendMessage({ text: text.trim() });
    setInput("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-6">
        <header className="mb-6 flex items-center gap-3">
          <Link
            to="/"
            className="rounded-md p-2 text-muted-foreground hover:bg-accent"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Ask the Code Flow</h1>
            <p className="text-xs text-muted-foreground">
              AI-powered answers grounded in DevPulse's documented frontend and Spring Boot flow.
            </p>
          </div>
        </header>

        <main className="flex-1 space-y-5 pb-4">
          {messages.length === 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => submit(s)}
                  className="rounded-lg border border-border bg-card p-3 text-left text-sm text-card-foreground hover:bg-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m) => {
            // Join the text received so far so each reply grows in place as new parts arrive.
            const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
            return m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                  {text}
                </div>
              </div>
            ) : (
              <div key={m.id} className="whitespace-pre-wrap text-sm leading-relaxed">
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
              className="rounded-md border border-destructive/50 p-3 text-sm text-destructive"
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
          className="sticky bottom-4 flex items-end gap-2 rounded-lg border border-border bg-card p-2"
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
            className="flex-1 resize-none bg-transparent px-2 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {busy ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop"
              className="rounded-md bg-secondary p-2 text-secondary-foreground"
            >
              <Square className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Ask"
              disabled={!input.trim()}
              className="rounded-md bg-primary p-2 text-primary-foreground disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
