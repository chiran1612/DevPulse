import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ArticleAnalysis } from "@/components/article-analysis";
import { analyseArticle } from "@/lib/ai/article-analysis";
import { sampleContent } from "@/lib/devpulse";

vi.mock("@/lib/ai/article-analysis", () => ({ analyseArticle: vi.fn() }));
vi.mock("@/components/devpulse-context", () => ({
  useDevPulse: () => ({ topics: ["Java"], preferences: { experience: "Beginner" } }),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function openArticle() {
  const article = sampleContent[0]!;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ArticleAnalysis article={article} />
    </QueryClientProvider>,
  );
  expect(analyseArticle).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Analyse with AI" }));
  return article;
}

it("analyses only the preview and learning preferences on demand and renders all four sections", async () => {
  vi.mocked(analyseArticle).mockResolvedValue({
    analysis: {
      summary: "Review the upgrade.",
      keyConcepts: ["Compatibility"],
      whyItMatters: "Your Java dependencies may need updates.",
      whatToLearnNext: "Run the tests before and after upgrading.",
    },
  });
  const { title, description, tags } = openArticle();
  expect(await screen.findByText("Review the upgrade.")).toBeVisible();
  expect(screen.getByText("Compatibility")).toBeVisible();
  expect(screen.getByText("Your Java dependencies may need updates.")).toBeVisible();
  expect(screen.getByText("Run the tests before and after upgrading.")).toBeVisible();
  expect(vi.mocked(analyseArticle).mock.calls[0]?.[0]?.data).toEqual({
    title,
    description,
    tags,
    topics: ["Java"],
    experience: "Beginner",
  });
});

it("allows a manual retry after an AI failure", async () => {
  vi.mocked(analyseArticle).mockResolvedValueOnce({ error: "Gateway busy" }).mockResolvedValueOnce({
    error: "Please wait",
  });
  openArticle();
  expect(await screen.findByRole("alert")).toHaveTextContent("Gateway busy");
  expect(analyseArticle).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Please wait")).toBeVisible();
});
