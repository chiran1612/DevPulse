// Place this class in the DevPulse package so Spring can discover it.
package com.devpulse;

// Import jakarta.persistence.* for use in this class.
import jakarta.persistence.*;
// Import java.time.Instant for use in this class.
import java.time.Instant;
// Import java.util.UUID for use in this class.
import java.util.UUID;

/**
 * JPA mapping for a normalized content_items row. Column annotations connect Java names
 * to SQL names. This is storage state, not the API response; ContentService.Item adds
 * source names, tags, personalized relevance, and optional repository/release metadata.
 */
// Map this class to a database entity through JPA.
@Entity
// Use the content_items table for this entity.
@Table(name = "content_items")
// Define ContentEntity and its dependencies and operations.
public class ContentEntity {

  // Mark the following field as the database primary key.
  @Id
  // Unique identifier used to address this record.
  public UUID id;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(nullable = false, length = 1000)
  // Human-readable title shown in the reading list.
  public String title;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(nullable = false, columnDefinition = "text")
  // Short source description shown beneath the title.
  public String description;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "canonical_url", nullable = false, columnDefinition = "text")
  // Normalized source URL used to prevent duplicate content.
  public String canonicalUrl;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(nullable = false, length = 64)
  // SHA-256 content fingerprint used for deduplication.
  public String fingerprint;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "source_id", nullable = false)
  // Evaluate this part of the surrounding expression using the values shown here.
  public Long sourceId;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "published_at", nullable = false)
  // Publication time supplied by the original source.
  public Instant publishedAt;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(nullable = false, length = 30)
  // Content type used by the feed filters.
  public String category;

  // Author supplied by the original source.
  public String author;
  // Whether the source item deserves priority attention.
  public boolean important;

  // Configure the following field’s SQL column name, nullability, or storage size.
  @Column(name = "created_at", nullable = false)
  // Time this record was created.
  public Instant createdAt;
// Close the preceding block or object.
}
