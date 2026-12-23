// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.validation.Valid for use in this class.
import jakarta.validation.Valid;
// Import jakarta.validation.constraints.NotBlank for use in this class.
import jakarta.validation.constraints.NotBlank;
// Import jakarta.validation.constraints.Size for use in this class.
import jakarta.validation.constraints.Size;
// Import java.util.List for use in this class.
import java.util.List;
// Import java.util.ArrayList for use in this class.
import java.util.ArrayList;
// Import org.springframework.ai.chat.client.ChatClient for use in this class.
import org.springframework.ai.chat.client.ChatClient;
// Import org.springframework.ai.chat.messages.Message for use in this class.
import org.springframework.ai.chat.messages.Message;
// Import org.springframework.ai.chat.messages.UserMessage for use in this class.
import org.springframework.ai.chat.messages.UserMessage;
// Import org.springframework.ai.chat.messages.AssistantMessage for use in this class.
import org.springframework.ai.chat.messages.AssistantMessage;
// Import org.springframework.http.HttpStatus for use in this class.
import org.springframework.http.HttpStatus;
// Import org.springframework.http.MediaType for use in this class.
import org.springframework.http.MediaType;
// Import org.springframework.web.bind.annotation.PostMapping for use in this class.
import org.springframework.web.bind.annotation.PostMapping;
// Import org.springframework.web.bind.annotation.RequestBody for use in this class.
import org.springframework.web.bind.annotation.RequestBody;
// Import org.springframework.web.bind.annotation.RequestMapping for use in this class.
import org.springframework.web.bind.annotation.RequestMapping;
// Import org.springframework.web.bind.annotation.RestController for use in this class.
import org.springframework.web.bind.annotation.RestController;
// Import org.springframework.web.servlet.mvc.method.annotation.SseEmitter for use in this class.
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Streams Ollama LLM tokens to the browser over SSE. The JWT cookie authenticates the
 * request (JwtFilter runs before this controller); CSRF is exempted for this endpoint in
 * SecurityConfig because SSE is same-origin only and the browser cannot add custom headers
 * to an EventSource. Each POST opens an SseEmitter with a 3-minute timeout, subscribes to
 * the ChatClient Flux on a virtual thread, and forwards tokens as they arrive.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1/chat.
@RequestMapping("/api/v1/chat")
// Define ChatController and its dependencies and operations.
public class ChatController {

  // System prompt shown to the model on every request; kept here so it is easy to update.
  private static final String SYSTEM_PROMPT =
    "You are a helpful developer assistant for DevPulse, a developer intelligence hub. " +
    "Answer questions about software development clearly and concisely.";

  // Maximum history entries accepted per request; a larger value risks context-window overflows.
  private static final int MAX_HISTORY = 20;

  // SSE timeout in milliseconds: 3 minutes gives enough headroom for slow model responses.
  private static final long TIMEOUT_MS = 3L * 60 * 1000;

  // Keep the chat client fixed for the lifetime of the controller.
  private final ChatClient chatClient;

  // Define this constructor and its inputs for the following operation.
  public ChatController(ChatClient chatClient) {
    // Store the injected chatClient dependency on this instance.
    this.chatClient = chatClient;
  // Close the preceding block or object.
  }

  // Request body record carrying the user's new message and optional prior conversation history.
  public record HistoryMessage(
    // Role of this turn: "user" maps to UserMessage; anything else maps to AssistantMessage.
    String role,
    // Textual content for this history turn.
    String content
  ) {}

  // Validated request body: message is mandatory and capped, history may be empty but not oversized.
  public record ChatRequest(
    // The user's new question; must not be blank and must not exceed 2 000 characters.
    @NotBlank @Size(max = 2000) String message,
    // Prior conversation turns prepended to the prompt so the model has context.
    List<HistoryMessage> history
  ) {}

  // Map POST requests to / (resolved as /api/v1/chat) and stream the response as SSE.
  @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  // Continue the surrounding expression with `SseEmitter chat(@Valid @RequestBody ChatRequest req) {`.
  SseEmitter chat(@Valid @RequestBody ChatRequest req) {
    // Reject oversized history before touching the model; the client must trim old turns itself.
    List<HistoryMessage> history = req.history() != null ? req.history() : List.of();
    // Check the following condition before continuing.
    if (history.size() > MAX_HISTORY) {
      // Stop this operation with the specified validation error.
      throw new ApiError.Failure(HttpStatus.BAD_REQUEST,
        "History must not exceed " + MAX_HISTORY + " messages.");
    // Close the preceding block or object.
    }

    // Build the message list that will be sent to the model: history first, then the new turn.
    List<Message> messages = new ArrayList<>();
    // Convert each history entry to the appropriate Spring AI message type.
    for (HistoryMessage h : history) {
      // "user" turns become UserMessage; every other role (e.g. "assistant") becomes AssistantMessage.
      if ("user".equalsIgnoreCase(h.role())) {
        // Add a UserMessage for this history turn.
        messages.add(new UserMessage(h.content() != null ? h.content() : ""));
      // Close the preceding block or object.
      } else {
        // Add an AssistantMessage for this history turn.
        messages.add(new AssistantMessage(h.content() != null ? h.content() : ""));
      // Close the preceding block or object.
      }
    // Close the preceding block or object.
    }
    // Append the new user turn at the end of the message list.
    messages.add(new UserMessage(req.message()));

    // Open an SSE channel with a 3-minute timeout; the client closes the connection when done.
    var emitter = new SseEmitter(TIMEOUT_MS);

    // Subscribe to the token Flux on a virtual thread so the servlet thread is not blocked.
    var flux = chatClient
      // Begin building the prompt specification.
      .prompt()
      // Set the system instruction that frames the assistant's behaviour.
      .system(SYSTEM_PROMPT)
      // Supply the full conversation, including history turns and the new user message.
      .messages(messages)
      // Request streaming; Spring AI returns a Flux<String> of raw token strings.
      .stream()
      // Extract only the textual content from each streamed chunk.
      .content();

    // Start a virtual thread so this handler returns immediately and the servlet thread is freed.
    Thread.ofVirtual().start(() ->
      flux.subscribe(
        // On each token: forward it to the browser as a plain SSE data event.
        token -> {
          // Start work whose failures are handled by the following catch block.
          try {
            // Send the token to the browser as an SSE data event.
            emitter.send(SseEmitter.event().data(token));
          // Continue the surrounding expression with `} catch (Exception e) {`.
          } catch (Exception e) {
            // Complete the emitter with the error so the browser knows the stream ended.
            emitter.completeWithError(e);
          // Close the preceding block or object.
          }
        // Close the preceding argument list.
        },
        // On error: propagate the failure through the SSE channel.
        emitter::completeWithError,
        // On complete: send a named "done" event so the browser can detect stream end, then close.
        () -> {
          // Start work whose failures are handled by the following catch block.
          try {
            // Send the terminal done event so the client knows all tokens have arrived.
            emitter.send(SseEmitter.event().name("done").data(""));
            // Close the SSE connection cleanly.
            emitter.complete();
          // Continue the surrounding expression with `} catch (Exception e) {`.
          } catch (Exception e) {
            // Complete the emitter with the error if the final send fails.
            emitter.completeWithError(e);
          // Close the preceding block or object.
          }
        // Close the preceding argument list.
        }
      // Close the preceding argument list.
      )
    // Close the preceding argument list.
    );

    // Return the emitter immediately; token delivery happens on the virtual thread above.
    return emitter;
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
