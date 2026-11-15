// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.Map for use in this class.
import java.util.Map;
// Import org.springframework.dao.DataIntegrityViolationException for use in this class.
import org.springframework.dao.DataIntegrityViolationException;
// Import org.springframework.http.* for use in this class.
import org.springframework.http.*;
// Import org.springframework.web.bind.MethodArgumentNotValidException for use in this class.
import org.springframework.web.bind.MethodArgumentNotValidException;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Controller-level exception translation: services throw failures, and this advice turns
 * them into HTTP status codes and safe JSON messages. Security-filter failures are handled
 * separately in SecurityConfig, before a controller is entered.
 */
// Apply these exception handlers across REST controllers.
@RestControllerAdvice
// Define ApiError and its dependencies and operations.
public class ApiError {

  // Define Failure and its dependencies and operations.
  public static class Failure extends RuntimeException {

    // Evaluate this part of the surrounding expression using the values shown here.
    public final HttpStatus status;

    // Define this method and its inputs for the following operation.
    public Failure(HttpStatus status, String message) {
      // Evaluate this part of the surrounding expression using the values shown here.
      super(message);
      // Store the injected status dependency or setting on this instance.
      this.status = status;
    // Close the preceding block or object.
    }
  // Close the preceding block or object.
  }

  // Convert the specified exception into a safe HTTP response.
  @ExceptionHandler(Failure.class)
  // Evaluate this part of the surrounding expression using the values shown here.
  ResponseEntity<?> failure(Failure e) {
    // Return the computed result to the caller.
    return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
  // Close the preceding block or object.
  }

  // Convert the specified exception into a safe HTTP response.
  @ExceptionHandler(MethodArgumentNotValidException.class)
  // Evaluate this part of the surrounding expression using the values shown here.
  ResponseEntity<?> validation(MethodArgumentNotValidException e) {
    // Return the computed result to the caller.
    return ResponseEntity.badRequest().body(
      // Evaluate this part of the surrounding expression using the values shown here.
      Map.of(
        // Supply this literal value to the surrounding call or catalogue entry.
        "message",
        // Supply this literal value to the surrounding call or catalogue entry.
        "Please check your inputs.",
        // Supply this literal value to the surrounding call or catalogue entry.
        "fieldErrors",
        // Pass e to the surrounding call or object.
        e
          // Evaluate this part of the surrounding expression using the values shown here.
          .getBindingResult()
          // Evaluate this part of the surrounding expression using the values shown here.
          .getFieldErrors()
          // Apply stream to the preceding result to build the next value.
          .stream()
          // Apply map to the preceding result to build the next value.
          .map(f -> Map.of("field", f.getField(), "message", String.valueOf(f.getDefaultMessage())))
          // Apply toList to the preceding result to build the next value.
          .toList()
      // Close the preceding argument list.
      )
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Convert the specified exception into a safe HTTP response.
  @ExceptionHandler(DataIntegrityViolationException.class)
  // Evaluate this part of the surrounding expression using the values shown here.
  ResponseEntity<?> duplicate() {
    // Return the computed result to the caller.
    return ResponseEntity.status(409).body(
      // Define an immutable already value that carries data between layers.
      Map.of("message", "This record already exists or references invalid data.")
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }

  // Convert the specified exception into a safe HTTP response.
  @ExceptionHandler(IllegalArgumentException.class)
  // Evaluate this part of the surrounding expression using the values shown here.
  ResponseEntity<?> invalid() {
    // Return the computed result to the caller.
    return ResponseEntity.badRequest().body(Map.of("message", "Invalid request."));
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
