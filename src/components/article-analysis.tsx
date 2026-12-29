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

  const {
    data: answer,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["article-analysis", account?.id, article.id],
    queryFn: ({ signal }) => springApi.analyseArticle(article.id, signal),
    enabled: requested && live && !!account,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (!live) {
    return (
      <p className="text-sm text-muted-foreground mt-4">AI analysis requires a live backend.</p>
    );
  }

  return (
    <section className="mt-5" aria-label="AI Analysis">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {answer ? (
          <h3 className="flex items-center gap-2 font-serif text-base font-semibold text-foreground">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            AI Analysis
          </h3>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="min-h-10 border-primary/40 text-primary hover:bg-primary/5"
            disabled={isFetching}
            onClick={() => (error ? void refetch() : setRequested(true))}
          >
            {isFetching ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            <span>{isFetching ? "Analysing…" : error ? "Try again" : "Analyse with AI"}</span>
          </Button>
        )}
        <span className="text-xs text-muted-foreground">Based on the article preview</span>
      </div>
      <div role="status" className="visually-hidden">
        {isFetching ? "Analysing article" : answer ? "AI analysis ready" : ""}
      </div>
      {error && !isFetching && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error instanceof ApiFailure
            ? error.message
            : "Could not analyse this article. Please try again."}
        </p>
      )}
      {answer && (
        <div className="mt-3 space-y-4 rounded-lg border border-primary/25 bg-primary/5 p-4 text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
          <div>
            <h4 className="mb-1 font-semibold">Summary</h4>
            <p className="text-muted-foreground">{answer.summary}</p>
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Key concepts</h4>
            <ul className="flex flex-wrap gap-2">
              {answer.keyConcepts.map((concept) => (
                <li
                  key={concept}
                  className="rounded border border-border bg-card px-2 py-1 font-mono text-xs text-foreground"
                >
                  {concept}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-1 font-semibold">Why it matters to you</h4>
            <p className="text-muted-foreground">{answer.whyItMatters}</p>
          </div>
          <div className="border-t border-border pt-3">
            <h4 className="mb-1 flex items-center gap-2 font-semibold text-primary">
              <ArrowRight size={15} aria-hidden="true" />
              What to learn next
            </h4>
            <p className="text-muted-foreground">{answer.whatToLearnNext}</p>
          </div>
        </div>
      )}
    </section>
  );
}
