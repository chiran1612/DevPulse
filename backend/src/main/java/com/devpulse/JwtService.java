package com.devpulse;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.*;
@Service
public class JwtService {
 private final SecretKey key;private final JdbcTemplate db;
 public JwtService(@Value("${app.jwt-secret}") String secret,JdbcTemplate db){if(secret.length()<64)throw new IllegalStateException("JWT_SECRET must have at least 64 characters supplied by your deployment secret manager.");key=Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));this.db=db;}
 public String issue(UUID user){var id=UUID.randomUUID();var end=Instant.now().plusSeconds(3600);db.update("INSERT INTO auth_sessions(id,user_id,expires_at) VALUES (?,?,?)",id,user,java.sql.Timestamp.from(end));return Jwts.builder().issuer("devpulse").subject(user.toString()).id(id.toString()).issuedAt(new Date()).expiration(Date.from(end)).signWith(key).compact();}
 public UUID validate(String token){var c=Jwts.parser().verifyWith(key).requireIssuer("devpulse").build().parseSignedClaims(token).getPayload();UUID user=UUID.fromString(c.getSubject());int count=db.queryForObject("SELECT count(*) FROM auth_sessions WHERE id=? AND user_id=? AND expires_at>now()",Integer.class,UUID.fromString(c.getId()),user);if(count!=1)throw new IllegalArgumentException("Expired session");return user;}
 public void revoke(String token){try{var c=Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();db.update("DELETE FROM auth_sessions WHERE id=?",UUID.fromString(c.getId()));}catch(Exception ignored){}}
 public List<String> roles(UUID id){return db.queryForList("SELECT role FROM user_roles WHERE user_id=?",String.class,id);}
}
