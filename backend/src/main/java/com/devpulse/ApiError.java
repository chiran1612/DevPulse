package com.devpulse;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

/**
 * Controller-level exception translation: services throw failures, and this advice turns
 * them into HTTP status codes and safe JSON messages. Security-filter failures are handled
 * separately in SecurityConfig, before a controller is entered.
 */
@RestControllerAdvice
public class ApiError {

  public static class Failure extends RuntimeException {

    public final HttpStatus status;

    public Failure(HttpStatus status, String message) {
      super(message);
      this.status = status;
    }
  }

  @ExceptionHandler(Failure.class)
  ResponseEntity<?> failure(Failure e) {
    return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<?> validation(MethodArgumentNotValidException e) {
    return ResponseEntity.badRequest().body(
      Map.of(
        "message",
        "Please check your inputs.",
        "fieldErrors",
        e
          .getBindingResult()
          .getFieldErrors()
          .stream()
          .map(f -> Map.of("field", f.getField(), "message", String.valueOf(f.getDefaultMessage())))
          .toList()
      )
    );
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> duplicate() {
    return ResponseEntity.status(409).body(
      Map.of("message", "This record already exists or references invalid data.")
    );
  }

  @ExceptionHandler(IllegalArgumentException.class)
  ResponseEntity<?> invalid() {
    return ResponseEntity.badRequest().body(Map.of("message", "Invalid request."));
  }
}
