// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import com.fasterxml.jackson.databind.* for use in this class.
import com.fasterxml.jackson.databind.*;
// Import java.io.IOException for use in this class.
import java.io.IOException;
// Import java.net.* for use in this class.
import java.net.*;
// Import java.net.http.* for use in this class.
import java.net.http.*;
// Import java.time.Duration for use in this class.
import java.time.Duration;
// Import java.util.List for use in this class.
import java.util.List;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.stereotype.Component for use in this class.
import org.springframework.stereotype.Component;

/**
 * Bounded HTTP transport for ingestion only, not browser API calls. Every initial or
 * redirected URL must use HTTPS and pass resolved-address checks. Timeouts, redirect limits,
 * response caps, and explicit source errors keep failures visible to sync history.
 */
// Validate or bind the following value using Component.
@Component
// Define ExternalClient and its dependencies and operations.
public class ExternalClient {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final HttpClient client = HttpClient.newBuilder()
    // Evaluate this part of the surrounding expression using the values shown here.
    .connectTimeout(Duration.ofSeconds(10))
    // Evaluate this part of the surrounding expression using the values shown here.
    .followRedirects(HttpClient.Redirect.NEVER)
    // Evaluate this part of the surrounding expression using the values shown here.
    .build();
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ObjectMapper mapper;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final String githubToken;

  // Define this method and its inputs for the following operation.
  public ExternalClient(ObjectMapper mapper, @Value("${app.github-token}") String token) {
    // Store the injected mapper dependency or setting on this instance.
    this.mapper = mapper;
    // Evaluate this part of the surrounding expression using the values shown here.
    githubToken = token;
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public String text(String url, String body) throws Exception {
    // Return the computed result to the caller.
    return text(url, body, 0);
  // Close the preceding block or object.
  }

  // Revalidate redirects recursively; do not let a public source redirect to a private address.
  // Define this method and its inputs for the following operation.
  private String text(String url, String body, int redirects) throws Exception {
    // Check the following condition before continuing.
    if (redirects > 3) throw new IOException("SOURCE_REDIRECT_LIMIT");
    // Evaluate this part of the surrounding expression using the values shown here.
    URI uri = URI.create(url);
    // Check the following condition before continuing.
    if (!"https".equals(uri.getScheme())) throw new IllegalArgumentException(
      // Supply this literal value to the surrounding call or catalogue entry.
      "External sources must use HTTPS"
    // Close the preceding argument list.
    );
    // Calculate or store host for the following steps.
    String host = uri.getHost();
    // Check the following condition before continuing.
    if (host == null || host.equals("localhost")) throw new IllegalArgumentException(
      // Supply this literal value to the surrounding call or catalogue entry.
      "Invalid source"
    // Close the preceding argument list.
    );
    // Process each entry in the following bounded collection or loop.
    for (var address : InetAddress.getAllByName(host))
      // Check the following condition before continuing.
      if (
        // Allow either this condition or the preceding alternative.
        address.isLoopbackAddress() ||
        // Allow either this condition or the preceding alternative.
        address.isSiteLocalAddress() ||
        // Allow either this condition or the preceding alternative.
        address.isLinkLocalAddress() ||
        // Evaluate this part of the surrounding expression using the values shown here.
        address.isAnyLocalAddress()
      // Evaluate this part of the surrounding expression using the values shown here.
      ) throw new IllegalArgumentException("Private source addresses are not allowed");
    // At most three attempts, with short backoff only for selected server errors or timeouts.
    // Process each entry in the following bounded collection or loop.
    for (int attempt = 0; attempt < 3; attempt++) {
      // Calculate or store builder for the following steps.
      var builder = HttpRequest.newBuilder(uri)
        // Evaluate this part of the surrounding expression using the values shown here.
        .timeout(Duration.ofSeconds(20))
        // Evaluate this part of the surrounding expression using the values shown here.
        .header("User-Agent", "DevPulse/1.0")
        // Evaluate this part of the surrounding expression using the values shown here.
        .header(
          // Supply this literal value to the surrounding call or catalogue entry.
          "Accept",
          // Evaluate this part of the surrounding expression using the values shown here.
          body == null
            // Use this value when the preceding condition is true.
            ? "application/json, application/atom+xml, application/rss+xml"
            // Use this value when the preceding condition is false.
            : "application/json"
        // Close the preceding argument list.
        );
      // Never attach the GitHub token to another provider's host.
      // Check the following condition before continuing.
      if (host.equals("api.github.com") && !githubToken.isBlank()) builder.header(
        // Supply this literal value to the surrounding call or catalogue entry.
        "Authorization",
        // Supply this literal value to the surrounding call or catalogue entry.
        "Bearer " + githubToken
      // Close the preceding argument list.
      );
      // Check the following condition before continuing.
      if (body == null) builder.GET();
      // Use this alternative when the previous condition does not hold.
      else builder
        // Evaluate this part of the surrounding expression using the values shown here.
        .header("Content-Type", "application/json")
        // Evaluate this part of the surrounding expression using the values shown here.
        .POST(HttpRequest.BodyPublishers.ofString(body));
      // Start work whose failures are handled by the following catch block.
      try {
        // Calculate or store response for the following steps.
        var response = client.send(builder.build(), HttpResponse.BodyHandlers.ofInputStream());
        // Evaluate this part of the surrounding expression using the values shown here.
        try (var stream = response.body()) {
          // Check the following condition before continuing.
          if (List.of(301, 302, 307, 308).contains(response.statusCode())) {
            // Calculate or store location for the following steps.
            String location = response
              // Evaluate this part of the surrounding expression using the values shown here.
              .headers()
              // Evaluate this part of the surrounding expression using the values shown here.
              .firstValue("Location")
              // Evaluate this part of the surrounding expression using the values shown here.
              .orElseThrow(() -> new IOException("SOURCE_INVALID_REDIRECT"));
            // Return the computed result to the caller.
            return text(uri.resolve(location).toString(), body, redirects + 1);
          // Close the preceding block or object.
          }
          // Do not retry provider rate-limit/forbidden responses here; sync history records the failure.
          // Check the following condition before continuing.
          if (response.statusCode() == 429 || response.statusCode() == 403) throw new IOException(
            // Supply this literal value to the surrounding call or catalogue entry.
            "SOURCE_RATE_LIMITED"
          // Close the preceding argument list.
          );
          // Check the following condition before continuing.
          if (response.statusCode() >= 500) {
            // Check the following condition before continuing.
            if (attempt < 2) {
              // Evaluate this part of the surrounding expression using the values shown here.
              Thread.sleep(500L * (attempt + 1));
              // Evaluate this part of the surrounding expression using the values shown here.
              continue;
            // Close the preceding block or object.
            }
            // Stop this operation with the specified validation or service error.
            throw new IOException("SOURCE_UNAVAILABLE");
          // Close the preceding block or object.
          }
          // Check the following condition before continuing.
          if (response.statusCode() != 200) throw new IOException(
            // Supply this literal value to the surrounding call or catalogue entry.
            "SOURCE_HTTP_" + response.statusCode()
          // Close the preceding argument list.
          );
          // Read one byte beyond the limit to detect oversized responses; always close the stream.
          // Evaluate this part of the surrounding expression using the values shown here.
          byte[] bytes = stream.readNBytes(2_000_001);
          // Check the following condition before continuing.
          if (bytes.length > 2_000_000) throw new IOException("SOURCE_TOO_LARGE");
          // Return the newly constructed response or object to the caller.
          return new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
        // Close the preceding block or object.
        }
      // Handle a failure from the preceding operation without pretending it succeeded.
      } catch (java.net.http.HttpTimeoutException e) {
        // Check the following condition before continuing.
        if (attempt == 2) throw e;
        // Evaluate this part of the surrounding expression using the values shown here.
        Thread.sleep(500L * (attempt + 1));
      // Close the preceding block or object.
      }
    // Close the preceding block or object.
    }
    // Stop this operation with the specified validation or service error.
    throw new IOException("SOURCE_FAILED");
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public JsonNode json(String url) throws Exception {
    // Return the computed result to the caller.
    return mapper.readTree(text(url, null));
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public JsonNode post(String url, Object body) throws Exception {
    // Return the computed result to the caller.
    return mapper.readTree(text(url, mapper.writeValueAsString(body)));
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
