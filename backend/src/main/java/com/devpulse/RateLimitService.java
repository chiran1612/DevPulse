// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.concurrent.ConcurrentHashMap for use in this class.
import java.util.concurrent.ConcurrentHashMap;
// Import java.util.concurrent.atomic.AtomicInteger for use in this class.
import java.util.concurrent.atomic.AtomicInteger;
// Import org.springframework.http.HttpStatus for use in this class.
import org.springframework.http.HttpStatus;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;

/**
 * Per-process, per-IP fixed-minute limiter for authentication and recovery attempts.
 * Concurrent counters avoid lost increments; expired windows are discarded on checks.
 * This is not a shared/distributed limiter across multiple deployed Java instances.
 */
// Register this class as a Spring-managed business service.
@Service
// Define RateLimitService and its dependencies and operations.
public class RateLimitService {

  // Define an immutable Window value that carries data between layers.
  private record Window(long minute, AtomicInteger count) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

  // Define this method and its inputs for the following operation.
  public void check(String address) {
    // Calculate or store minute for the following steps.
    long minute = System.currentTimeMillis() / 60000;
    // Evaluate this part of the surrounding expression using the values shown here.
    windows.entrySet().removeIf(e -> e.getValue().minute() < minute - 1);
    // Calculate or store w for the following steps.
    var w = windows.compute(address, (k, v) ->
      // Allow either this condition or the preceding alternative.
      v == null || v.minute() != minute ? new Window(minute, new AtomicInteger()) : v
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (w.count().incrementAndGet() > 20) throw new ApiError.Failure(
      // Pass HttpStatus.TOO_MANY_REQUESTS to the surrounding call or object.
      HttpStatus.TOO_MANY_REQUESTS,
      // Supply this literal value to the surrounding call or catalogue entry.
      "Too many attempts. Try again in a minute."
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
