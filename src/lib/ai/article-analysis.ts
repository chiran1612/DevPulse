import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// This Zod schema defines which article fields and learning preferences the server accepts.
const preview = z.object({
  title: z.string().trim().min(1).max(1000),
  description: z.string().max(8000),
  tags: z.array(z.string().max(120)).max(50),
  topics: z.array(z.string().max(120)).max(100),
  experience: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

// Derive the TypeScript type from the same rules the server checks at runtime.
export type ArticlePreview = z.infer<typeof preview>;

// React calls analyseArticle({ data: preview, signal }) to send a POST request.
export const analyseArticle = createServerFn({ method: "POST" })
  // Check the incoming data against the Zod schema before running the handler.
  .validator(preview)
  .handler(async ({ data }) => {
    // Load the AI code on the server so the prompt and gateway key stay private.
    const { generateArticleAnalysis } = await import("./article-analysis.server");
    // Pass the validated preview to the AI and return the analysis or error to React.
    return generateArticleAnalysis(data);
  });
