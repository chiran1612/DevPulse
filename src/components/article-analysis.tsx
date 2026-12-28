import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { useDevPulse } from "@/components/devpulse-context";
import { Button } from "@/components/ui/button";
import { analyseArticle } from "@/lib/ai/article-analysis.functions";
import { ApiFailure, springApi } from "@/lib/spring-api";
import type { ContentItem } from "@/lib/devpulse";

export function ArticleAnalysis({ article }: { article: ContentItem }) {
  const { live, account, topics, preferences } = useDevPulse();
  // The reader's first click sets this; no AI call is made before it.
  const [requested, setRequested] = useState(false);
  // Preview mode has no Spring service, so the app's own server function asks the model.
  const analyseInPreview = useServerFn(analyseArticle);

  const {
    data: answer,
    isFetching,
    error,
    refetch,
  } = useQuery({
    // One cached answer per mode, reader and article.
    queryKey: ["article-analysis", live ? account?.id : "preview", article.id],
    queryFn: async ({ signal }) => {
      // Live mode: Spring builds the preview itself from the stored article and preferences.
      if (live) return springApi.analyseArticle(article.id, signal);
      // Preview mode: send only the visible preview fields and the reader's chosen topics.
      const result = await analyseInPreview({
        data: {
          title: article.title,
          description: article.description,
          tags: article.tags,
          topics,
          experience: preferences.experience,
        },
      });
      if ("error" in result) throw new ApiFailure(502, result.error);
      return result.analysis;
    },
    // Live mode also needs a signed-in reader; preview mode needs only the click.
    enabled: requested && (!live || !!account),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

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
