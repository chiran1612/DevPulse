package com.devpulse;

import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.*;
import org.springframework.web.cors.*;

/**
 * Servlet security boundary for the separately hosted Spring MVC API. CORS permits
 * configured browser origins with credentials, CSRF protects cookie-authenticated writes,
 * and authorization separates public auth, ADMIN endpoints, and signed-in API reads.
 * STATELESS disables servlet login sessions, not DevPulse's revocable JWT session table.
 */
@Configuration
public class SecurityConfig {

  // BCrypt strength 12 controls hashing cost; the stored result includes its salt.
  @Bean
  PasswordEncoder encoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  SecurityFilterChain security(
    HttpSecurity http,
    JwtService jwt,
    @Value("${app.allowed-origins}") String origins
  ) throws Exception {
    // Only explicit configured origins may send cookies; a wildcard is incompatible with credentials.
    var cors = new CorsConfiguration();
    cors.setAllowedOrigins(Arrays.asList(origins.split(",")));
    cors.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
    cors.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
    cors.setAllowCredentials(true);
    var source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", cors);
    // Expose the CSRF value through the JSON endpoint, not the HttpOnly authentication cookie.
    var csrf = new CookieCsrfTokenRepository();
    csrf.setCookiePath("/");
    var requestHandler = new CsrfTokenRequestAttributeHandler();
    return http
      .cors(c -> c.configurationSource(source))
      .csrf(c -> c.csrfTokenRepository(csrf).csrfTokenRequestHandler(requestHandler))
      .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      // Rule order matters: public auth paths first, ADMIN paths next, authenticated everything else.
      .authorizeHttpRequests(a ->
        a
          .requestMatchers(
            "/api/v1/auth/**",
            "/api/v1/health",
            "/v3/api-docs/**",
            "/swagger-ui/**",
            "/swagger-ui.html"
          )
          .permitAll()
          .requestMatchers("/api/v1/admin/**")
          .hasRole("ADMIN")
          .anyRequest()
          .authenticated()
      )
      // Return predictable JSON for security errors; controller advice cannot handle these filter failures.
      .exceptionHandling(e ->
        e
          .authenticationEntryPoint((req, res, ex) -> {
            res.setStatus(401);
            res.setContentType("application/json");
            res.getWriter().write("{\"message\":\"Sign in to continue.\"}");
          })
          .accessDeniedHandler((req, res, ex) -> {
            res.setStatus(403);
            res.setContentType("application/json");
            res.getWriter().write("{\"message\":\"Request not authorized.\"}");
          })
      )
      // Populate authentication before Spring evaluates access to the requested endpoint.
      .addFilterBefore(new JwtFilter(jwt), UsernamePasswordAuthenticationFilter.class)
      .build();
  }
}
