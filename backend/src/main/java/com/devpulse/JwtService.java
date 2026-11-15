// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import io.jsonwebtoken.* for use in this class.
import io.jsonwebtoken.*;
// Import io.jsonwebtoken.security.Keys for use in this class.
import io.jsonwebtoken.security.Keys;
// Import java.time.Instant for use in this class.
import java.time.Instant;
// Import java.util.* for use in this class.
import java.util.*;
// Import javax.crypto.SecretKey for use in this class.
import javax.crypto.SecretKey;
// Import org.springframework.beans.factory.annotation.Value for use in this class.
import org.springframework.beans.factory.annotation.Value;
// Import org.springframework.jdbc.core.JdbcTemplate for use in this class.
import org.springframework.jdbc.core.JdbcTemplate;
// Import org.springframework.stereotype.Service for use in this class.
import org.springframework.stereotype.Service;

/**
 * Signs and verifies JWTs while retaining revocable server-side session records.
 * A valid signature alone is insufficient: the referenced database session must exist
 * and remain unexpired. Roles are read fresh from user_roles rather than trusted token data.
 */
// Register this class as a Spring-managed business service.
@Service
// Define JwtService and its dependencies and operations.
public class JwtService {

  // Keep this dependency or setting fixed for the lifetime of the service.
  private final SecretKey key;
  // Keep this dependency or setting fixed for the lifetime of the service.
  private final JdbcTemplate db;

  // Fail startup without a sufficiently long deployment signing secret; never embed a real key.
  // Define this method and its inputs for the following operation.
  public JwtService(@Value("${app.jwt-secret}") String secret, JdbcTemplate db) {
    // Check the following condition before continuing.
    if (secret.length() < 64) throw new IllegalStateException(
      // Supply this literal value to the surrounding call or catalogue entry.
      "JWT_SECRET must have at least 64 characters supplied by your deployment secret manager."
    // Close the preceding argument list.
    );
    // Assign the computed value to key for use in the following steps.
    key = Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    // Store the injected db dependency or setting on this instance.
    this.db = db;
  // Close the preceding block or object.
  }

  // JWT jti references the session row; both token and row expire after 3,600 seconds.
  // Define this method and its inputs for the following operation.
  public String issue(UUID user) {
    // Unique identifier used to address this record.
    var id = UUID.randomUUID();
    // Calculate or store end for the following steps.
    var end = Instant.now().plusSeconds(3600);
    // Continue the operation on db using the shown method or property.
    db.update(
      // Insert auth sessions using bound parameters rather than concatenating user input.
      "INSERT INTO auth_sessions(id,user_id,expires_at) VALUES (?,?,?)",
      // Pass id to the surrounding call or object.
      id,
      // Pass user to the surrounding call or object.
      user,
      // Continue the operation on java using the shown method or property.
      java.sql.Timestamp.from(end)
    // Close the preceding argument list.
    );
    // Return the computed result to the caller.
    return Jwts.builder()
      // Continue the operation on  using the shown method or property.
      .issuer("devpulse")
      // Continue the operation on  using the shown method or property.
      .subject(user.toString())
      // Continue the operation on  using the shown method or property.
      .id(id.toString())
      // Continue the operation on  using the shown method or property.
      .issuedAt(new Date())
      // Continue the operation on  using the shown method or property.
      .expiration(Date.from(end))
      // Continue the operation on  using the shown method or property.
      .signWith(key)
      // Continue the operation on  using the shown method or property.
      .compact();
  // Close the preceding block or object.
  }

  // Verify signed claims/issuer/expiry, then reject revoked or expired database sessions.
  // Define this method and its inputs for the following operation.
  public UUID validate(String token) {
    // Calculate or store c for the following steps.
    var c = Jwts.parser()
      // Continue the operation on  using the shown method or property.
      .verifyWith(key)
      // Continue the operation on  using the shown method or property.
      .requireIssuer("devpulse")
      // Continue the operation on  using the shown method or property.
      .build()
      // Continue the operation on  using the shown method or property.
      .parseSignedClaims(token)
      // Continue the operation on  using the shown method or property.
      .getPayload();
    // Calculate or store user for the following steps.
    UUID user = UUID.fromString(c.getSubject());
    // Calculate or store count for the following steps.
    int count = db.queryForObject(
      // Read auth sessions using bound parameters rather than concatenating user input.
      "SELECT count(*) FROM auth_sessions WHERE id=? AND user_id=? AND expires_at>now()",
      // Pass Integer.class to the surrounding call or object.
      Integer.class,
      // Continue the operation on UUID using the shown method or property.
      UUID.fromString(c.getId()),
      // Pass user to the surrounding call or object.
      user
    // Close the preceding argument list.
    );
    // Check the following condition before continuing.
    if (count != 1) throw new IllegalArgumentException("Expired session");
    // Return the verified account identifier to the caller.
    return user;
  // Close the preceding block or object.
  }

  // Logout is tolerant of malformed/already-expired cookies; a valid session ID is deleted.
  // Define this method and its inputs for the following operation.
  public void revoke(String token) {
    // Start work whose failures are handled by the following catch block.
    try {
      // Calculate or store c for the following steps.
      var c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      // Delete auth sessions using bound parameters rather than concatenating user input.
      db.update("DELETE FROM auth_sessions WHERE id=?", UUID.fromString(c.getId()));
    // Handle a failure from the preceding operation without pretending it succeeded.
    } catch (Exception ignored) {}
  // Close the preceding block or object.
  }

  // Define this method and its inputs for the following operation.
  public List<String> roles(UUID id) {
    // Read user roles using bound parameters rather than concatenating user input.
    return db.queryForList("SELECT role FROM user_roles WHERE user_id=?", String.class, id);
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
