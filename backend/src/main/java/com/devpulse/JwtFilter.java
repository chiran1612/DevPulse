// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.servlet.* for use in this class.
import jakarta.servlet.*;
// Import jakarta.servlet.http.* for use in this class.
import jakarta.servlet.http.*;
// Import java.io.IOException for use in this class.
import java.io.IOException;
// Import org.springframework.security.authentication.UsernamePasswordAuthenticationToken for use in this class.
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
// Import org.springframework.security.core.authority.SimpleGrantedAuthority for use in this class.
import org.springframework.security.core.authority.SimpleGrantedAuthority;
// Import org.springframework.security.core.context.SecurityContextHolder for use in this class.
import org.springframework.security.core.context.SecurityContextHolder;
// Import org.springframework.web.filter.OncePerRequestFilter for use in this class.
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Runs once per servlet request before controller access checks. A valid cookie creates
 * a Spring Authentication whose principal is the user UUID and authorities come from
 * the database. Invalid cookies leave the request anonymous; public routes can still run.
 */
// Define JwtFilter and its dependencies and operations.
public class JwtFilter extends OncePerRequestFilter {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JwtService jwt;

  // Define this method and its inputs for the following operation.
  public JwtFilter(JwtService jwt) {
    // Store the injected jwt dependency or setting on this instance.
    this.jwt = jwt;
  // Close the preceding block or object.
  }

  // Implement the method declared by the parent class.
  @Override
  // Define this method and its inputs for the following operation.
  protected void doFilterInternal(
    // Evaluate this part of the surrounding expression using the values shown here.
    HttpServletRequest req,
    // Evaluate this part of the surrounding expression using the values shown here.
    HttpServletResponse res,
    // Evaluate this part of the surrounding expression using the values shown here.
    FilterChain chain
  // Evaluate this part of the surrounding expression using the values shown here.
  ) throws ServletException, IOException {
    // Check the following condition before continuing.
    if (req.getCookies() != null) for (var cookie : req.getCookies())
      // Check the following condition before continuing.
      if (cookie.getName().equals("devpulse_session")) {
        // Start work whose failures are handled by the following catch block.
        try {
          // Unique identifier used to address this record.
          var id = jwt.validate(cookie.getValue());
          // Calculate or store auth for the following steps.
          var auth = new UsernamePasswordAuthenticationToken(
            // Pass id to the surrounding call or object.
            id,
            // Pass null to the surrounding call or object.
            null,
            // Pass jwt to the surrounding call or object.
            jwt
              // Evaluate this part of the surrounding expression using the values shown here.
              .roles(id)
              // Apply stream to the preceding result to build the next value.
              .stream()
              // Apply map to the preceding result to build the next value.
              .map(r -> new SimpleGrantedAuthority("ROLE_" + r))
              // Apply toList to the preceding result to build the next value.
              .toList()
          // Close the preceding argument list.
          );
          // Make the verified user available to Spring access checks and controllers.
          SecurityContextHolder.getContext().setAuthentication(auth);
        // Handle a failure from the preceding operation without pretending it succeeded.
        } catch (Exception ignored) {
          // Remove authentication after an invalid cookie; later security rules decide access.
          SecurityContextHolder.clearContext();
        // Close the preceding block or object.
        }
      // Close the preceding block or object.
      }
    // Continue through Spring Security, which decides whether an anonymous request is allowed.
    // Continue the servlet filter chain toward access checks and the controller.
    chain.doFilter(req, res);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
