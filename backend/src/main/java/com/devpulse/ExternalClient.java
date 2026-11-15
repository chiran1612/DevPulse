package com.devpulse;

import com.fasterxml.jackson.databind.*;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Bounded HTTP transport for ingestion only, not browser API calls. Every initial or
 * redirected URL must use HTTPS and pass resolved-address checks. Timeouts, redirect limits,
 * response caps, and explicit source errors keep failures visible to sync history.
 */
@Component
public class ExternalClient {

  private final HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(10))
    .followRedirects(HttpClient.Redirect.NEVER)
    .build();
  private final ObjectMapper mapper;
  private final String githubToken;

  public ExternalClient(ObjectMapper mapper, @Value("${app.github-token}") String token) {
    this.mapper = mapper;
    githubToken = token;
  }

  public String text(String url, String body) throws Exception {
    return text(url, body, 0);
  }

  // Revalidate redirects recursively; do not let a public source redirect to a private address.
  private String text(String url, String body, int redirects) throws Exception {
    if (redirects > 3) throw new IOException("SOURCE_REDIRECT_LIMIT");
    URI uri = URI.create(url);
    if (!"https".equals(uri.getScheme())) throw new IllegalArgumentException(
      "External sources must use HTTPS"
    );
    String host = uri.getHost();
    if (host == null || host.equals("localhost")) throw new IllegalArgumentException(
      "Invalid source"
    );
    for (var address : InetAddress.getAllByName(host))
      if (
        address.isLoopbackAddress() ||
        address.isSiteLocalAddress() ||
        address.isLinkLocalAddress() ||
        address.isAnyLocalAddress()
      ) throw new IllegalArgumentException("Private source addresses are not allowed");
    // At most three attempts, with short backoff only for selected server errors or timeouts.
    for (int attempt = 0; attempt < 3; attempt++) {
      var builder = HttpRequest.newBuilder(uri)
        .timeout(Duration.ofSeconds(20))
        .header("User-Agent", "DevPulse/1.0")
        .header(
          "Accept",
          body == null
            ? "application/json, application/atom+xml, application/rss+xml"
            : "application/json"
        );
      // Never attach the GitHub token to another provider's host.
      if (host.equals("api.github.com") && !githubToken.isBlank()) builder.header(
        "Authorization",
        "Bearer " + githubToken
      );
      if (body == null) builder.GET();
      else builder
        .header("Content-Type", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString(body));
      try {
        var response = client.send(builder.build(), HttpResponse.BodyHandlers.ofInputStream());
        try (var stream = response.body()) {
          if (List.of(301, 302, 307, 308).contains(response.statusCode())) {
            String location = response
              .headers()
              .firstValue("Location")
              .orElseThrow(() -> new IOException("SOURCE_INVALID_REDIRECT"));
            return text(uri.resolve(location).toString(), body, redirects + 1);
          }
          // Do not retry provider rate-limit/forbidden responses here; sync history records the failure.
          if (response.statusCode() == 429 || response.statusCode() == 403) throw new IOException(
            "SOURCE_RATE_LIMITED"
          );
          if (response.statusCode() >= 500) {
            if (attempt < 2) {
              Thread.sleep(500L * (attempt + 1));
              continue;
            }
            throw new IOException("SOURCE_UNAVAILABLE");
          }
          if (response.statusCode() != 200) throw new IOException(
            "SOURCE_HTTP_" + response.statusCode()
          );
          // Read one byte beyond the limit to detect oversized responses; always close the stream.
          byte[] bytes = stream.readNBytes(2_000_001);
          if (bytes.length > 2_000_000) throw new IOException("SOURCE_TOO_LARGE");
          return new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
        }
      } catch (java.net.http.HttpTimeoutException e) {
        if (attempt == 2) throw e;
        Thread.sleep(500L * (attempt + 1));
      }
    }
    throw new IOException("SOURCE_FAILED");
  }

  public JsonNode json(String url) throws Exception {
    return mapper.readTree(text(url, null));
  }

  public JsonNode post(String url, Object body) throws Exception {
    return mapper.readTree(text(url, mapper.writeValueAsString(body)));
  }
}
