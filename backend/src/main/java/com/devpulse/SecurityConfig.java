// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import java.util.* for use in this class.
import java.util.*;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.context.annotation.* for use in this class.
import org.springframework.context.annotation.*;
// Import org.springframework.security.config.annotation.web.builders.HttpSecurity for use in this class.
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
// Import org.springframework.security.config.http.SessionCreationPolicy for use in this class.
import org.springframework.security.config.http.SessionCreationPolicy;
// Import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder for use in this class.
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
// Import org.springframework.security.crypto.password.PasswordEncoder for use in this class.
import org.springframework.security.crypto.password.PasswordEncoder;
// Import org.springframework.security.web.SecurityFilterChain for use in this class.
import org.springframework.security.web.SecurityFilterChain;
// Import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter for use in this class.
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
// Import org.springframework.security.web.csrf.* for use in this class.
import org.springframework.security.web.csrf.*;
// Import org.springframework.web.cors.* for use in this class.
import org.springframework.web.cors.*;

/**
 * Servlet security boundary for the separately hosted Spring MVC API. CORS permits
 * configured browser origins with credentials, CSRF protects cookie-authenticated writes,
 * and authorization separates public auth, ADMIN endpoints, and signed-in API reads.
 * STATELESS disables servlet login sessions, not DevPulse's revocable JWT session table.
 */
// Register this class as a source of Spring configuration.
@Configuration
// Define SecurityConfig and its dependencies and operations.
public class SecurityConfig {

  // BCrypt strength 12 controls hashing cost; the stored result includes its salt.
  // Expose the following method result as a reusable Spring dependency.
  @Bean
  // Continue the surrounding expression with `PasswordEncoder encoder() {`.
  PasswordEncoder encoder() {
    // Return the newly constructed response or object to the caller.
    return new BCryptPasswordEncoder(12);
  // Close the preceding block or object.
  }

  // Expose the following method result as a reusable Spring dependency.
  @Bean
  // Continue the surrounding expression with `SecurityFilterChain security(`.
  SecurityFilterChain security(
    // Continue the surrounding expression with `HttpSecurity http,`.
    HttpSecurity http,
    // Continue the surrounding expression with `JwtService jwt,`.
    JwtService jwt,
    // Inject the deployment setting shown below, instead of hardcoding its value.
    @Value("${app.allowed-origins}") String origins
  // Continue the surrounding expression with `) throws Exception {`.
  ) throws Exception {
    // Only explicit configured origins may send cookies; a wildcard is incompatible with credentials.
    // Calculate or store cors for the following steps.
    var cors = new CorsConfiguration();
    // Update allowed origins so React refreshes the affected view.
    cors.setAllowedOrigins(Arrays.asList(origins.split(",")));
    // Update allowed methods so React refreshes the affected view.
    cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    // Update allowed headers so React refreshes the affected view.
    // The X-PostHog-* headers are added by PostHog's patched browser fetch
    // (tracing_headers matches by hostname, port included in the origin check).
    // Without them the CORS preflight approves only the other headers and Chrome
    // blocks the actual cross-origin request to this API.
    cors.setAllowedHeaders(List.of(
      "Content-Type",
      "X-XSRF-TOKEN",
      "X-Lovable-AIG-Run-ID",
      "X-PostHog-Session-Id",
      "X-PostHog-Window-Id",
      "X-PostHog-Distinct-Id"));
    cors.setExposedHeaders(List.of("X-Lovable-AIG-Run-ID"));
    // Update allow credentials so React refreshes the affected view.
    cors.setAllowCredentials(true);
    // Name of the original content provider.
    var source = new UrlBasedCorsConfigurationSource();
    // Continue the operation on source using the shown method or property.
    source.registerCorsConfiguration("/**", cors);
    // Expose the CSRF value through the JSON endpoint, not the HttpOnly authentication cookie.
    // Calculate or store csrf for the following steps.
    var csrf = new CookieCsrfTokenRepository();
    // Update cookie path so React refreshes the affected view.
    csrf.setCookiePath("/");
    // Calculate or store request handler for the following steps.
    var requestHandler = new CsrfTokenRequestAttributeHandler();
    // Return the computed result to the caller.
    return http
      // Continue the operation on  using the shown method or property.
      .cors(c -> c.configurationSource(source))
      // Validate cookie-authenticated writes using the echoed CSRF token; exempt the chat SSE
      // endpoint because SSE is same-origin only and the JWT cookie already authenticates it.
      .csrf(c ->
        c
          // Store the CSRF token in a cookie so the browser can read and echo it.
          .csrfTokenRepository(csrf)
          // Use the attribute-based handler to resolve the token from the request.
          .csrfTokenRequestHandler(requestHandler)
          // Exempt the chat endpoint: SSE is same-origin only, so CSRF adds no value here.
          .ignoringRequestMatchers("/api/v1/chat")
      )
      // Disable servlet login sessions because DevPulse uses revocable JWT cookies.
      .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      // Rule order matters: public auth paths first, ADMIN paths next, authenticated everything else.
      // Continue the operation on  using the shown method or property.
      .authorizeHttpRequests(a ->
        // Pass a to the surrounding call or object.
        a
          // Continue the operation on  using the shown method or property.
          .requestMatchers(
            // Supply this literal value to the surrounding call or catalogue entry.
            "/api/v1/auth/**",
            // Supply this literal value to the surrounding call or catalogue entry.
            "/api/v1/health",
            // Supply this literal value to the surrounding call or catalogue entry.
            "/v3/api-docs/**",
            // Supply this literal value to the surrounding call or catalogue entry.
            "/swagger-ui/**",
            // Supply this literal value to the surrounding call or catalogue entry.
            "/swagger-ui.html"
          // Close the preceding argument list.
          )
          // Allow these listed endpoints without a signed-in account; CSRF still protects writes.
          .permitAll()
          // Continue the operation on  using the shown method or property.
          .requestMatchers("/api/v1/admin/**")
          // Require the administrator role; ordinary accounts cannot call these endpoints.
          .hasRole("ADMIN")
          // Continue the operation on  using the shown method or property.
          .anyRequest()
          // Require a successfully verified session for all remaining requests.
          .authenticated()
      // Close the preceding argument list.
      )
      // Return predictable JSON for security errors; controller advice cannot handle these filter failures.
      // Continue the operation on  using the shown method or property.
      .exceptionHandling(e ->
        // Pass e to the surrounding call or object.
        e
          // Continue the operation on  using the shown method or property.
          .authenticationEntryPoint((req, res, ex) -> {
            // Update status so React refreshes the affected view.
            res.setStatus(401);
            // Update content type so React refreshes the affected view.
            res.setContentType("application/json");
            // Continue the operation on res using the shown method or property.
            res.getWriter().write("{\"message\":\"Sign in to continue.\"}");
          // Close the preceding block or object.
          })
          // Continue the operation on  using the shown method or property.
          .accessDeniedHandler((req, res, ex) -> {
            // Update status so React refreshes the affected view.
            res.setStatus(403);
            // Update content type so React refreshes the affected view.
            res.setContentType("application/json");
            // Continue the operation on res using the shown method or property.
            res.getWriter().write("{\"message\":\"Request not authorized.\"}");
          // Close the preceding block or object.
          })
      // Close the preceding argument list.
      )
      // Populate authentication before Spring evaluates access to the requested endpoint.
      // Continue the operation on  using the shown method or property.
      .addFilterBefore(new JwtFilter(jwt), UsernamePasswordAuthenticationFilter.class)
      // Continue the operation on  using the shown method or property.
      .build();
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
