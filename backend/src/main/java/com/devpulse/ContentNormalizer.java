// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.net.* for use in this class.
import java.net.*;
// Import java.nio.charset.StandardCharsets for use in this class.
import java.nio.charset.StandardCharsets;
// Import java.security.MessageDigest for use in this class.
import java.security.MessageDigest;
// Import java.util.* for use in this class.
import java.util.*;
// Import java.util.regex.Pattern for use in this class.
import java.util.regex.Pattern;
// Import org.springframework.stereotype.Component for use in this class.
import org.springframework.stereotype.Component;

/**
 * Shared normalization before persistence: clean markup, canonicalize original URLs,
 * compute a stable SHA-256 content fingerprint, and find whole technology names.
 * Database uniqueness uses the canonical URL and fingerprint to reject duplicate content.
 */
// Validate or bind the following value using Component.
@Component
// Define ContentNormalizer and its dependencies and operations.
public class ContentNormalizer {

  // Reject non-web/user-info URLs; remove tracking parameters and fragments, then normalize.
  // Define this method and its inputs for the following operation.
  public String canonical(String url) {
    // Evaluate this part of the surrounding expression using the values shown here.
    URI uri = URI.create(url);
    // Check the following condition before continuing.
    if (
      // Allow either this condition or the preceding alternative.
      !List.of("http", "https").contains(uri.getScheme()) ||
      // Allow either this condition or the preceding alternative.
      uri.getHost() == null ||
      // Evaluate this part of the surrounding expression using the values shown here.
      uri.getUserInfo() != null
    // Evaluate this part of the surrounding expression using the values shown here.
    ) throw new IllegalArgumentException("Invalid original URL");
    // Calculate or store query for the following steps.
    String query = uri.getRawQuery();
    // Check the following condition before continuing.
    if (query != null) query = Arrays.stream(query.split("&"))
      // Apply filter to the preceding result to build the next value.
      .filter(p -> !p.toLowerCase(Locale.ROOT).matches("^(utm_.*|fbclid|gclid)=.*"))
      // Apply sorted to the preceding result to build the next value.
      .sorted()
      // Evaluate this part of the surrounding expression using the values shown here.
      .reduce((a, b) -> a + "&" + b)
      // Evaluate this part of the surrounding expression using the values shown here.
      .orElse(null);
    // Start work whose failures are handled by the following catch block.
    try {
      // Return the newly constructed response or object to the caller.
      return new URI(
        // Evaluate this part of the surrounding expression using the values shown here.
        uri.getScheme().toLowerCase(Locale.ROOT),
        // Pass null to the surrounding call or object.
        null,
        // Evaluate this part of the surrounding expression using the values shown here.
        uri.getHost().toLowerCase(Locale.ROOT),
        // Evaluate this part of the surrounding expression using the values shown here.
        uri.getPort(),
        // Evaluate this part of the surrounding expression using the values shown here.
        uri.getPath(),
        // Pass query to the surrounding call or object.
        query,
        // Pass null to the surrounding call or object.
        null
      // Close the preceding argument list.
      )
        // Evaluate this part of the surrounding expression using the values shown here.
        .normalize()
        // Evaluate this part of the surrounding expression using the values shown here.
        .toString();
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception e) {
      // Stop this operation with the specified validation or service error.
      throw new IllegalArgumentException("Invalid URL");
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public String fingerprint(String title, String description) {
    // Return the computed result to the caller.
    return hash(
      // Evaluate this part of the surrounding expression using the values shown here.
      clean(title).toLowerCase(Locale.ROOT) + "|" + clean(description).toLowerCase(Locale.ROOT)
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public String clean(String value) {
    // Return the computed result to the caller.
    return value == null ? "" : value.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").strip();
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public String hash(String value) {
    // Start work whose failures are handled by the following catch block.
    try {
      // Return the computed result to the caller.
      return HexFormat.of().formatHex(
        // Evaluate this part of the surrounding expression using the values shown here.
        MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))
      // Close the preceding argument list.
      );
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception e) {
      // Stop this operation with the specified validation or service error.
      throw new IllegalStateException(e);
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }

  // Quote technology names as literals and use Unicode word boundaries: Java must not match JavaScript.
  // Define this method and its inputs for the following operation.
  public List<String> tags(String text, List<String> technologies, String sourceTag) {
    // Calculate or store result for the following steps.
    var result = new ArrayList<String>();
    // Process each entry in the following bounded collection or loop.
    for (String tag : technologies) {
      // Calculate or store pattern for the following steps.
      String pattern = "(?i)(?<![\\p{L}\\p{N}])" + Pattern.quote(tag) + "(?![\\p{L}\\p{N}])";
      // Check the following condition before continuing.
      if (tag.equals(sourceTag) || Pattern.compile(pattern).matcher(text).find()) result.add(tag);
    // Close the preceding block or object.
    }
    // Return the computed result to the caller.
    return result;
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
