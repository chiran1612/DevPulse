// Server-only: proxies chat requests to the Spring Boot /api/v1/chat SSE endpoint and
// pipes the token stream back to the browser. The Spring JWT cookie authenticates the
// request; a fresh CSRF token is obtained from /api/v1/auth/csrf and forwarded so Spring
// accepts the POST (chat itself is CSRF-exempt, but we keep the pattern consistent).
// Never import this module from browser code; the .server.ts suffix prevents it.

// Shape of a single history turn accepted by both this handler and the Spring controller.
interface HistoryMessage {
  role: string;
  content: string;
}

// Shape of the JSON body this handler expects from the browser.
interface ChatRequestBody {
  message: string;
  history: HistoryMessage[];
}

// Maximum history items accepted; mirrors the Spring controller limit.
const MAX_HISTORY = 20;

/**
 * Accepts a POST with `{message, history}`, obtains a CSRF token from Spring,
 * forwards the request to `/api/v1/chat`, and pipes the SSE body straight back
 * to the browser so the browser receives a continuous token stream.
 */
export async function handleOllamaChat(request: Request): Promise<Response> {
  // Read the Spring origin from the environment; fail fast if it is not configured.
  const origin = process.env["VITE_API_BASE_URL"]?.replace(/\/$/, "");
  if (!origin) {
    return Response.json(
      { error: "API origin is not configured. Set VITE_API_BASE_URL." },
      { status: 503 },
    );
  }

  // Parse and validate the request body before touching the upstream service.
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Validate message: must be a non-empty string.
  if (typeof body.message !== "string" || body.message.trim().length === 0) {
    return Response.json({ error: "message must be a non-empty string." }, { status: 400 });
  }

  // Validate history: must be an array within the size limit.
  const history: HistoryMessage[] = Array.isArray(body.history) ? body.history : [];
  if (history.length > MAX_HISTORY) {
    return Response.json(
      { error: `history must not exceed ${MAX_HISTORY} messages.` },
      { status: 400 },
    );
  }

  // Forward the browser's Cookie header so Spring can verify the JWT session.
  // No CSRF token is needed: /api/v1/chat is exempt via ignoringRequestMatchers in SecurityConfig.
  const cookieHeader = request.headers.get("cookie") ?? "";
  console.log("[ollama-chat] cookie header received:", cookieHeader || "(empty)");

  // Forward the chat request to Spring Boot and stream the SSE response back.
  let springResponse: Response;
  try {
    springResponse = await fetch(`${origin}/api/v1/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: cookieHeader,
      },
      body: JSON.stringify({ message: body.message.trim(), history }),
    });
  } catch {
    return Response.json(
      { error: "Cannot reach the DevPulse service. Please try again." },
      { status: 503 },
    );
  }

  // Surface 401 with a user-friendly message so the UI can redirect to login.
  if (springResponse.status === 401) {
    return Response.json({ error: "Sign in to continue." }, { status: 401 });
  }

  // Propagate other non-2xx responses with a JSON error body.
  if (!springResponse.ok) {
    let message = "The request could not be completed.";
    try {
      const err = (await springResponse.json()) as { message?: string };
      if (err.message) message = err.message;
    } catch {
      // Ignore parse failure; use the default message above.
    }
    return Response.json({ error: message }, { status: springResponse.status });
  }

  // Pipe the Spring SSE body directly to the browser with the required streaming headers.
  // X-Accel-Buffering: no prevents nginx from buffering the stream.
  return new Response(springResponse.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
