package com.devpulse;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Runs once per servlet request before controller access checks. A valid cookie creates
 * a Spring Authentication whose principal is the user UUID and authorities come from
 * the database. Invalid cookies leave the request anonymous; public routes can still run.
 */
public class JwtFilter extends OncePerRequestFilter {

  private final JwtService jwt;

  public JwtFilter(JwtService jwt) {
    this.jwt = jwt;
  }

  @Override
  protected void doFilterInternal(
    HttpServletRequest req,
    HttpServletResponse res,
    FilterChain chain
  ) throws ServletException, IOException {
    if (req.getCookies() != null) for (var cookie : req.getCookies())
      if (cookie.getName().equals("devpulse_session")) {
        try {
          var id = jwt.validate(cookie.getValue());
          var auth = new UsernamePasswordAuthenticationToken(
            id,
            null,
            jwt
              .roles(id)
              .stream()
              .map(r -> new SimpleGrantedAuthority("ROLE_" + r))
              .toList()
          );
          SecurityContextHolder.getContext().setAuthentication(auth);
        } catch (Exception ignored) {
          SecurityContextHolder.clearContext();
        }
      }
    // Continue through Spring Security, which decides whether an anonymous request is allowed.
    chain.doFilter(req, res);
  }
}
