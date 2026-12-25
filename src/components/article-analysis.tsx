import { useQuery } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { useDevPulse } from "@/components/devpulse-context";
import { Button } from "@/components/ui/button";
import { analyseArticle, type ArticlePreview } from "@/lib/ai/article-analysis";
import type { ContentItem } from "@/lib/devpulse";

export function ArticleAnalysis({ article }: { article: ContentItem }) {
  const { topics, preferences } = useDevPulse();
  const [requested, setRequested] = useState(false);
  const preview: ArticlePreview = {
    title: article.title,
    description: article.description,
    tags: article.tags,
    topics,
    experience: preferences.experience,
  };

  // Generate only on demand. Keep the result for this open article and cancel on close.
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["article-analysis", article.id, preview],
    queryFn: ({ signal }) => analyseArticle({ data: preview, signal }),
    enabled: requested,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const answer = data?.analysis;
  const error = isError ? "Could not analyse this article. Please try again." : data?.error;

  return (
    <section className="mt-5" aria-label="AI Analysis">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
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
      {error && !isFetching && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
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
