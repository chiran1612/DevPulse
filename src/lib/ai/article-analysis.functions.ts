// Server function the browser calls for an AI analysis when no Spring Boot API is configured.
// (With a live Spring API, the browser calls POST /content/{id}/analysis on Spring instead.)
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// The only fields the model sees: the article preview plus the reader's topics and level.
const preview = z.object({
  title: z.string().trim().min(1).max(1000),
  description: z.string().max(8000),
  tags: z.array(z.string().max(120)).max(50),
  topics: z.array(z.string().max(120)).max(100),
  experience: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

export type ArticlePreview = z.infer<typeof preview>;

// React calls analyseArticle({ data: preview }); the validator rejects malformed input first.
export const analyseArticle = createServerFn({ method: "POST" })
  .inputValidator((data) => preview.parse(data))
  .handler(async ({ data }) => {
    // Loaded inside the handler so the gateway code never reaches the browser bundle.
    const { generateArticleAnalysis } = await import("./article-analysis.server");
    return generateArticleAnalysis(data);
  });
