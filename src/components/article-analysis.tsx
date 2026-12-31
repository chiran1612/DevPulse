import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDevPulse } from "@/components/devpulse-context";
import { Button } from "@/components/ui/button";
import { ApiFailure, springApi } from "@/lib/spring-api";
import type { ContentItem } from "@/lib/devpulse";

function isAbortError(error: unknown) {
  return (
    typeof error === "object" && error !== null && "name" in error && error.name === "AbortError"
  );
}

function formatSavedDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function ArticleAnalysis({ article }: { article: ContentItem }) {
  const { live, account } = useDevPulse();
  const queryClient = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // Readers can have different analyses of the same article, so cache by both IDs.
  const queryKey = ["article-analysis", account?.id, article.id] as const;

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const savedQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => springApi.getArticleAnalysis(article.id, signal),
    // Check for a saved analysis only when the reader is signed in and the backend is live.
    enabled: live && !!account,
    // A failed lookup leaves us unsure whether an analysis exists. "Try again" repeats the GET.
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  const generateMutation = useMutation({
    mutationFn: (regenerate: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      return springApi.analyseArticle(article.id, controller.signal, regenerate);
    },
    onMutate: () => {
      setAnnouncement("");
    },
    onSuccess: (saved, regenerate) => {
      if (abortRef.current?.signal.aborted) return;
      queryClient.setQueryData(queryKey, saved);
      setAnnouncement(regenerate ? "AI analysis updated" : "AI analysis ready");
    },
  });

  if (!live) {
    return (
      <p className="text-sm text-muted-foreground mt-4">AI analysis requires a live backend.</p>
    );
  }

  if (!account) {
    return (
      <p className="text-sm text-muted-foreground mt-4">Sign in to view or generate AI analysis.</p>
    );
  }

  const answer = savedQuery.data ?? null;
  const savedDate = answer ? formatSavedDate(answer.generatedAt) : null;
  const isGenerating = generateMutation.isPending;
  const mutationError =
    generateMutation.error && !isAbortError(generateMutation.error) ? generateMutation.error : null;

  return (
    <section className="mt-5" aria-label="AI Analysis">
      {answer ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="flex items-center gap-2 font-serif text-base font-semibold text-foreground">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              AI Analysis
            </h3>
            <span className="text-xs text-muted-foreground">
              Saved
              {savedDate && (
                <>
                  {" "}
                  · <time dateTime={answer.generatedAt}>{savedDate}</time>
                </>
              )}{" "}
              · Based on the article preview
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 border-primary/40 text-primary hover:bg-primary/5"
            disabled={isGenerating}
            onClick={() => generateMutation.mutate(true)}
          >
            {isGenerating ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            <span>{isGenerating ? "Regenerating…" : "Regenerate"}</span>
          </Button>
        </div>
      ) : savedQuery.isPending || (savedQuery.isFetching && savedQuery.isError) ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          <span>Checking saved analysis…</span>
        </div>
      ) : savedQuery.isError ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-10 border-primary/40 text-primary hover:bg-primary/5"
            disabled={savedQuery.isFetching}
            onClick={() => void savedQuery.refetch()}
          >
            <Sparkles aria-hidden="true" />
            <span>Try again</span>
          </Button>
          <span className="text-xs text-muted-foreground">Based on the article preview</span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-10 border-primary/40 text-primary hover:bg-primary/5"
            disabled={isGenerating}
            onClick={() => generateMutation.mutate(false)}
          >
            {isGenerating ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            <span>
              {isGenerating ? "Analysing…" : mutationError ? "Try again" : "Analyse with AI"}
            </span>
          </Button>
          <span className="text-xs text-muted-foreground">Based on the article preview</span>
        </div>
      )}
      <div role="status" className="visually-hidden">
        {announcement}
      </div>
      {savedQuery.isError && !savedQuery.isFetching && !answer && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {savedQuery.error instanceof ApiFailure
            ? savedQuery.error.message
            : "Could not load the saved analysis. Please try again."}
        </p>
      )}
      {mutationError && !isGenerating && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {mutationError instanceof ApiFailure
            ? mutationError.message
            : answer
              ? "Could not regenerate this analysis. Please try again."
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
