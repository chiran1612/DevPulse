// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import org.springframework.ai.chat.client.ChatClient for use in this class.
import org.springframework.ai.chat.client.ChatClient;
// Import org.springframework.context.annotation.Bean for use in this class.
import org.springframework.context.annotation.Bean;
// Import org.springframework.context.annotation.Configuration for use in this class.
import org.springframework.context.annotation.Configuration;

/**
 * Exposes the shared {@link ChatClient} bean for backend services. Spring AI's
 * auto-configuration supplies the builder, backed by the Ollama chat model configured
 * under {@code spring.ai.ollama} in application.yml (model and temperature from
 * {@code OLLAMA_MODEL}). Creating the bean does not contact Ollama; the connection
 * happens on the first prompt. No default system prompt, tools, or advisors are set
 * here, so callers apply those per request through the prompt specification.
 */
// Register this class as a source of Spring configuration.
@Configuration
// Define ChatClientConfig and its dependencies and operations.
public class ChatClientConfig {

  // Build the singleton ChatClient from the auto-configured (Ollama-backed) builder.
  // Expose the following method result as a reusable Spring dependency.
  @Bean
  // Continue the surrounding expression with `ChatClient chatClient(ChatClient.Builder builder) {`.
  ChatClient chatClient(ChatClient.Builder builder) {
    // Return the newly constructed ChatClient to the caller.
    return builder.build();
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
