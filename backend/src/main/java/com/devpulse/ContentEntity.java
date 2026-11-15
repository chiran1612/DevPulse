package com.devpulse;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="content_items")
public class ContentEntity {
 @Id public UUID id;
 @Column(nullable=false,length=1000) public String title;
 @Column(nullable=false,columnDefinition="text") public String description;
 @Column(name="canonical_url",nullable=false,columnDefinition="text") public String canonicalUrl;
 @Column(nullable=false,length=64) public String fingerprint;
 @Column(name="source_id",nullable=false) public Long sourceId;
 @Column(name="published_at",nullable=false) public Instant publishedAt;
 @Column(nullable=false,length=30) public String category;
 public String author;
 public boolean important;
 @Column(name="created_at",nullable=false) public Instant createdAt;
}
