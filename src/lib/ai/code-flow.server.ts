// Server-only: answers questions about DevPulse's documented request flow via Lovable AI Gateway.
import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import codeFlowGuide from "../../../docs/CODE_FLOW.md?raw";
import integrationGuide from "../../../docs/INTEGRATION.md?raw";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.server";

const INSTRUCTIONS = `You are the DevPulse code-flow guide. Answer questions about how the React/TanStack Start frontend and the Spring Boot MVC backend handle requests.
Ground every answer ONLY in the documentation below. Name the concrete files, classes, and methods along the path, in order (e.g. AccountForm -> spring-api.ts -> SecurityConfig -> AuthController -> AuthService).
If the documentation does not cover something, say so plainly instead of guessing. Keep answers concise, use short numbered steps and inline code for identifiers.

=== docs/CODE_FLOW.md ===
${codeFlowGuide}

=== docs/INTEGRATION.md ===
${integrationGuide}`;

export async function handleCodeFlowChat(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "AI is not configured." }, { status: 500 });
  let messages: UIMessage[];
  try {
    ({ messages } = (await request.json()) as { messages: UIMessage[] });
    if (!Array.isArray(messages) || messages.length > 40) throw new Error();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  const result = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    system: INSTRUCTIONS,
    messages: await convertToModelMessages(messages),
    abortSignal: request.signal,
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });
  return withLovableAiGatewayRunIdHeader(
    result.toUIMessageStreamResponse({
      onError: (error) => {
        const status = (error as { statusCode?: number })?.statusCode;
        if (status === 402)
          return "AI credits are used up. Add credits in Settings → Plans & credits.";
        if (status === 429)
          return "Too many requests right now. Please wait a moment and ask again.";
        if (status === 403) return "AI access is blocked for this workspace.";
        return "The answer could not be generated. Please try again.";
      },
    }),
    runIdFetch,
  );
}
