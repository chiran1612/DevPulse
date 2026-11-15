package com.devpulse;

import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;

/**
 * Pure deterministic ranking: no network or database calls. Discovery eligibility
 * is checked before weights are added. A return value of -1 excludes an item from
 * ordinary feeds; saved/history lists deliberately retain previously chosen items.
 */
@Service
public class RelevanceService {

  public double score(
    List<String> tags,
    String text,
    Instant date,
    boolean important,
    PreferenceService.Preferences p,
    Set<String> related,
    Instant now
  ) {
    long matched = tags.stream().filter(p.technologies()::contains).count();
    boolean keyword = p
      .keywords()
      .stream()
      .anyMatch(k -> text.toLowerCase(Locale.ROOT).contains(k.toLowerCase(Locale.ROOT)));
    boolean nearby = tags.stream().anyMatch(related::contains);
    // Strict accepts direct or keyword matches; related additionally accepts one-hop topic matches.
    if (p.discovery().equals("strict") && matched == 0 && !keyword) return -1;
    if (p.discovery().equals("related") && matched == 0 && !keyword && !nearby) return -1;
    // Freshness decreases one point per whole day from 20, floored at zero.
    double freshness = Math.max(0, 20 - Duration.between(date, now).toDays());
    // Weights: 50/direct topic, 30/priority, 25/keyword, 10/related, 15/important, plus freshness.
    return (
      matched * 50 +
      tags.stream().filter(p.priorityTechnologies()::contains).count() * 30 +
      (keyword ? 25 : 0) +
      (nearby ? 10 : 0) +
      (important ? 15 : 0) +
      freshness
    );
  }
}
