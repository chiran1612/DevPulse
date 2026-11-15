// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.servlet.http.* for use in this class.
import jakarta.servlet.http.*;
// Import jakarta.validation.Valid for use in this class.
import jakarta.validation.Valid;
// Import jakarta.validation.constraints.* for use in this class.
import jakarta.validation.constraints.*;
// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.http.ResponseCookie for use in this class.
import org.springframework.http.ResponseCookie;
// Import org.springframework.security.core.Authentication for use in this class.
import org.springframework.security.core.Authentication;
// Import org.springframework.security.web.csrf.CsrfToken for use in this class.
import org.springframework.security.web.csrf.CsrfToken;
// Import org.springframework.web.bind.annotation.* for use in this class.
import org.springframework.web.bind.annotation.*;

/**
 * Authentication HTTP boundary: validate JSON, rate-limit attempts, delegate account work,
 * and set or clear the browser session cookie. The cookie is HttpOnly, so browser JavaScript
 * cannot read the signed JWT. Auth endpoints are public but mutations still require CSRF.
 */
// Expose method results as JSON HTTP responses.
@RestController
// Set the shared URL prefix /api/v1.
@RequestMapping("/api/v1")
// Define AuthController and its dependencies and operations.
public class AuthController {

  // Define an immutable Credentials value that carries data between layers.
  record Credentials(@Email @NotBlank String email, @Size(min = 12, max = 72) String password) {}

  // Define an immutable EmailRequest value that carries data between layers.
  record EmailRequest(@Email @NotBlank String email) {}

  // Define an immutable ResetRequest value that carries data between layers.
  record ResetRequest(@NotBlank String token, @Size(min = 12, max = 72) String password) {}

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final AuthService auth;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JwtService jwt;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final PasswordResetService reset;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final RateLimitService limits;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final boolean secure;

  // Define this method and its inputs for the following operation.
  public AuthController(
    // Continue the surrounding expression with `AuthService auth,`.
    AuthService auth,
    // Continue the surrounding expression with `JwtService jwt,`.
    JwtService jwt,
    // Continue the surrounding expression with `PasswordResetService reset,`.
    PasswordResetService reset,
    // Continue the surrounding expression with `RateLimitService limits,`.
    RateLimitService limits,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.cookie-secure}") boolean secure
  // Continue the surrounding expression with `) {`.
  ) {
    // Store the injected auth dependency or setting on this instance.
    this.auth = auth;
    // Store the injected jwt dependency or setting on this instance.
    this.jwt = jwt;
    // Store the injected reset dependency or setting on this instance.
    this.reset = reset;
    // Store the injected limits dependency or setting on this instance.
    this.limits = limits;
    // Store the injected secure dependency or setting on this instance.
    this.secure = secure;
  // Close the preceding block or object.
  }

  // Map GET requests /health.
  @GetMapping("/health")
  // Continue the surrounding expression with `Map<String, String> health() {`.
  Map<String, String> health() {
    // Return the computed result to the caller.
    return Map.of("status", "ok");
  // Close the preceding block or object.
  }

  // Reading the deferred token creates/returns the token the browser echoes for mutations.
  // Map GET requests /auth/csrf.
  @GetMapping("/auth/csrf")
  // Continue the surrounding expression with `Map<String, String> csrf(CsrfToken token) {`.
  Map<String, String> csrf(CsrfToken token) {
    // Return the computed result to the caller.
    return Map.of("token", token.getToken());
  // Close the preceding block or object.
  }

  // Create the account first, then issue the one-hour cookie and return safe account fields.
  // Map POST requests /auth/register.
  @PostMapping("/auth/register")
  // Continue the surrounding expression with `Map<String, Object> register(`.
  Map<String, Object> register(
    // Validate or bind the following value using Valid.
    @Valid @RequestBody Credentials data,
    // Continue the surrounding expression with `HttpServletRequest req,`.
    HttpServletRequest req,
    // Continue the surrounding expression with `HttpServletResponse res`.
    HttpServletResponse res
  // Continue the surrounding expression with `) {`.
  ) {
    // Continue the operation on limits using the shown method or property.
    limits.check(req.getRemoteAddr());
    // Unique identifier used to address this record.
    UUID id = auth.register(data.email(), data.password());
    // Update cookie so React refreshes the affected view.
    setCookie(res, jwt.issue(id), 3600);
    // Return the computed result to the caller.
    return auth.me(id);
  // Close the preceding block or object.
  }

  // Map POST requests /auth/login.
  @PostMapping("/auth/login")
  // Continue the surrounding expression with `Map<String, Object> login(`.
  Map<String, Object> login(
    // Validate or bind the following value using Valid.
    @Valid @RequestBody Credentials data,
    // Continue the surrounding expression with `HttpServletRequest req,`.
    HttpServletRequest req,
    // Continue the surrounding expression with `HttpServletResponse res`.
    HttpServletResponse res
  // Continue the surrounding expression with `) {`.
  ) {
    // Continue the operation on limits using the shown method or property.
    limits.check(req.getRemoteAddr());
    // Unique identifier used to address this record.
    UUID id = auth.login(data.email(), data.password());
    // Update cookie so React refreshes the affected view.
    setCookie(res, jwt.issue(id), 3600);
    // Return the computed result to the caller.
    return auth.me(id);
  // Close the preceding block or object.
  }

  // Delete the server-side session as well as expiring the browser cookie.
  // Map POST requests /auth/logout.
  @PostMapping("/auth/logout")
  // Continue the surrounding expression with `void logout(HttpServletRequest req, HttpServletResponse res) {`.
  void logout(HttpServletRequest req, HttpServletResponse res) {
    // Check the following condition before continuing.
    if (req.getCookies() != null) for (var c : req.getCookies())
      // Check the following condition before continuing.
      if (c.getName().equals("devpulse_session")) jwt.revoke(c.getValue());
    // Update cookie so React refreshes the affected view.
    setCookie(res, "", 0);
  // Close the preceding block or object.
  }

  // Map GET requests /users/me.
  @GetMapping("/users/me")
  // Continue the surrounding expression with `Map<String, Object> me(Authentication authentication) {`.
  Map<String, Object> me(Authentication authentication) {
    // Return the computed result to the caller.
    return auth.me((UUID) authentication.getPrincipal());
  // Close the preceding block or object.
  }

  // Map POST requests /auth/forgot-password.
  @PostMapping("/auth/forgot-password")
  // Continue the surrounding expression with `Map<String, String> forgot(@Valid @RequestBody EmailRequest data, HttpServletRequest req) {`.
  Map<String, String> forgot(@Valid @RequestBody EmailRequest data, HttpServletRequest req) {
    // Continue the operation on limits using the shown method or property.
    limits.check(req.getRemoteAddr());
    // Continue the operation on reset using the shown method or property.
    reset.request(data.email());
    // Return the computed result to the caller.
    return Map.of("message", "If this account exists, a reset link has been sent.");
  // Close the preceding block or object.
  }

  // Map POST requests /auth/reset-password.
  @PostMapping("/auth/reset-password")
  // Continue the surrounding expression with `Map<String, String> reset(@Valid @RequestBody ResetRequest data, HttpServletRequest req) {`.
  Map<String, String> reset(@Valid @RequestBody ResetRequest data, HttpServletRequest req) {
    // Continue the operation on limits using the shown method or property.
    limits.check(req.getRemoteAddr());
    // Continue the operation on reset using the shown method or property.
    reset.reset(data.token(), data.password());
    // Return the computed result to the caller.
    return Map.of("message", "Password updated. Sign in again.");
  // Close the preceding block or object.
  }

  // Secure production cookies allow cross-site API origins; local HTTP uses SameSite=Lax.
  // Update cookie so React refreshes the affected view.
  private void setCookie(HttpServletResponse response, String token, int age) {
    // Continue the operation on response using the shown method or property.
    response.addHeader(
      // Supply this literal value to the surrounding call or catalogue entry.
      "Set-Cookie",
      // Continue the operation on ResponseCookie using the shown method or property.
      ResponseCookie.from("devpulse_session", token)
        // Prevent browser scripts from reading the authentication cookie.
        .httpOnly(true)
        // Continue the operation on  using the shown method or property.
        .secure(secure)
        // Use None for secure cross-site deployments and Lax for local HTTP.
        .sameSite(secure ? "None" : "Lax")
        // Continue the operation on  using the shown method or property.
        .path("/")
        // Continue the operation on  using the shown method or property.
        .maxAge(age)
        // Continue the operation on  using the shown method or property.
        .build()
        // Continue the operation on  using the shown method or property.
        .toString()
    // Close the preceding argument list.
    );
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
