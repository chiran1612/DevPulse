// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.persistence.* for use in this class.
import jakarta.persistence.*;
// Import java.time.Instant for use in this class.
import java.time.Instant;
// Import java.util.UUID for use in this class.
import java.util.UUID;

/**
 * JPA mapping for account identity and the stored password hash. Roles/preferences live
 * in separate tables, not this entity. Do not expose this object directly as JSON:
 * AuthService.me explicitly selects safe fields and omits passwordHash.
 */
// Map this class to a database entity through JPA.
@Entity
// Use the users table for this entity.
@Table(name = "users")
// Define UserEntity and its dependencies and operations.
public class UserEntity {

  // Mark the following field as the database primary key.
  @Id
  // Unique identifier used to address this record.
  public UUID id;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(nullable = false, unique = true)
  // Define the email field, callback, or option in this contract.
  public String email;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "password_hash", nullable = false)
  // One-way password hash for storage only; never return it to the browser.
  public String passwordHash;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "created_at", nullable = false)
  // Time this record was created.
  public Instant createdAt;

  // Define this method and its inputs for the following operation.
  protected UserEntity() {}

  // Define this method and its inputs for the following operation.
  public UserEntity(String email, String hash) {
    // Assign the computed value to id for use in the following steps.
    id = UUID.randomUUID();
    // Store the injected email dependency or setting on this instance.
    this.email = email;
    // Assign the computed value to passwordHash for use in the following steps.
    passwordHash = hash;
    // Assign the computed value to createdAt for use in the following steps.
    createdAt = Instant.now();
  // Close the preceding block or object.
  }
// Close the preceding block or object.
}
