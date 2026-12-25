import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Only the preview and learning preferences cross the browser/server boundary.
const preview = z.object({
  title: z.string().trim().min(1).max(1000),
  description: z.string().max(8000),
  tags: z.array(z.string().max(120)).max(50),
  topics: z.array(z.string().max(120)).max(100),
  experience: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

export type ArticlePreview = z.infer<typeof preview>;

export const analyseArticle = createServerFn({ method: "POST" })
  .validator(preview)
  .handler(async ({ data }) => {
    const { generateArticleAnalysis } = await import("./article-analysis.server");
    return generateArticleAnalysis(data);
  });
