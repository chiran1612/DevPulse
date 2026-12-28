import { useQuery } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { useDevPulse } from "@/components/devpulse-context";
import { Button } from "@/components/ui/button";
import { ApiFailure, springApi } from "@/lib/spring-api";
import type { ContentItem } from "@/lib/devpulse";

export function ArticleAnalysis({ article }: { article: ContentItem }) {
  const { live, account } = useDevPulse();
  const [requested, setRequested] = useState(false);

  // Opening the article leaves the query idle. The first click sets requested to true.
  const {
    data: answer,
    isFetching,
    error,
    refetch,
  } = useQuery({
    // Readers can get different answers for the same article, so both IDs belong in the cache key.
    queryKey: ["article-analysis", account?.id, article.id],
    // Closing the panel lets TanStack Query abort the browser's CSRF or analysis request.
    queryFn: ({ signal }) => springApi.analyseArticle(article.id, signal),
    enabled: requested && live && !!account,
    // Each generation can cost credits. Only the reader can start a retry.
    retry: false,
    // Keep the answer fresh while the panel is open and discard it when the panel closes.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (!live) {
    return <p className="page-subtitle mt-5">AI analysis requires a live backend.</p>;
  }

  return (
    <section className="mt-5" aria-label="AI Analysis">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {/* The first click enables the query. After a failure, Try again runs it explicitly. */}
        {answer ? (
          <h3 className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            AI Analysis
          </h3>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 border-primary/40 text-primary"
            disabled={isFetching}
            onClick={() => (error ? void refetch() : setRequested(true))}
          >
            {isFetching ? <LoaderCircle className="motion-safe:animate-spin" /> : <Sparkles />}
            {isFetching ? "Analysing…" : error ? "Try again" : "Analyse with AI"}
          </Button>
        )}
        <span className="text-xs text-muted-foreground">Based on the article preview</span>
      </div>
      <div role="status" className="sr-only">
        {isFetching ? "Analysing article" : answer ? "AI analysis ready" : ""}
      </div>
      {/* Hide the previous failure while the reader waits for a retry. */}
      {error && !isFetching && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error instanceof ApiFailure
            ? error.message
            : "Could not analyse this article. Please try again."}
        </p>
      )}
      {/* Spring returns one validated answer, so all four sections appear together. */}
      {answer && (
        <div className="mt-3 space-y-4 rounded-md border border-primary/25 bg-primary/5 p-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
          <div>
            <h4 className="mb-1 font-semibold">Summary</h4>
            <p>{answer.summary}</p>
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Key concepts</h4>
            <ul className="flex flex-wrap gap-2">
              {answer.keyConcepts.map((concept) => (
                <li key={concept} className="rounded border bg-card px-2 py-1 font-mono text-xs">
                  {concept}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 font-semibold">Why it matters to you</h4>
            <p>{answer.whyItMatters}</p>
          </div>
          <div className="border-t pt-3">
            <h4 className="mb-1 flex items-center gap-2 font-semibold text-primary">
              <ArrowRight size={15} aria-hidden="true" />
              What to learn next
            </h4>
            <p>{answer.whatToLearnNext}</p>
          </div>
        </div>
      )}
    </section>
  );
}
