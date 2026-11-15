package com.devpulse;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import java.time.Instant;
import java.util.*;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Signs and verifies JWTs while retaining revocable server-side session records.
 * A valid signature alone is insufficient: the referenced database session must exist
 * and remain unexpired. Roles are read fresh from user_roles rather than trusted token data.
 */
@Service
public class JwtService {

  private final SecretKey key;
  private final JdbcTemplate db;

  // Fail startup without a sufficiently long deployment signing secret; never embed a real key.
  public JwtService(@Value("${app.jwt-secret}") String secret, JdbcTemplate db) {
    if (secret.length() < 64) throw new IllegalStateException(
      "JWT_SECRET must have at least 64 characters supplied by your deployment secret manager."
    );
    key = Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    this.db = db;
  }

  // JWT jti references the session row; both token and row expire after 3,600 seconds.
  public String issue(UUID user) {
    var id = UUID.randomUUID();
    var end = Instant.now().plusSeconds(3600);
    db.update(
      "INSERT INTO auth_sessions(id,user_id,expires_at) VALUES (?,?,?)",
      id,
      user,
      java.sql.Timestamp.from(end)
    );
    return Jwts.builder()
      .issuer("devpulse")
      .subject(user.toString())
      .id(id.toString())
      .issuedAt(new Date())
      .expiration(Date.from(end))
      .signWith(key)
      .compact();
  }

  // Verify signed claims/issuer/expiry, then reject revoked or expired database sessions.
  public UUID validate(String token) {
    var c = Jwts.parser()
      .verifyWith(key)
      .requireIssuer("devpulse")
      .build()
      .parseSignedClaims(token)
      .getPayload();
    UUID user = UUID.fromString(c.getSubject());
    int count = db.queryForObject(
      "SELECT count(*) FROM auth_sessions WHERE id=? AND user_id=? AND expires_at>now()",
      Integer.class,
      UUID.fromString(c.getId()),
      user
    );
    if (count != 1) throw new IllegalArgumentException("Expired session");
    return user;
  }

  // Logout is tolerant of malformed/already-expired cookies; a valid session ID is deleted.
  public void revoke(String token) {
    try {
      var c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      db.update("DELETE FROM auth_sessions WHERE id=?", UUID.fromString(c.getId()));
    } catch (Exception ignored) {}
  }

  public List<String> roles(UUID id) {
    return db.queryForList("SELECT role FROM user_roles WHERE user_id=?", String.class, id);
  }
}
