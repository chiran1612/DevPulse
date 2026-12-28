package com.devpulse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ContentFeedTest {
  @Test
  void ranksAllCandidatesButBatchesMetadataOnlyForTheRequestedPage() {
    var repo = mock(ContentJdbcRepository.class);
    var preferences = mock(PreferenceService.class);
    var user = UUID.randomUUID();
    var reader = new PreferenceService.Preferences(
        List.of("Java"), List.of(), "Beginner", "strict", List.of());
    when(preferences.get(user)).thenReturn(reader);
    when(preferences.related(reader.technologies())).thenReturn(Set.of());

    var candidates = java.util.stream.IntStream.range(0, 1000).mapToObj(i -> {
      var article = new ContentEntity();
      article.id = UUID.randomUUID();
      article.sourceId = 1L;
      article.title = "Article " + i;
      article.publishedAt = Instant.EPOCH.plusSeconds(i);
      return article;
    }).toList();
    when(repo.findFeedCandidates(user, "", null, null, false, false, false, null))
        .thenReturn(candidates);
    var first = candidates.getFirst().id;
    var last = candidates.getLast().id;
    var ids = candidates.stream().map(c -> c.id).toList();
    when(repo.findTagsByContentIds(ids)).thenReturn(Map.of(first, List.of("Java"), last, List.of("Java")));
    when(repo.findSourceNames()).thenReturn(Map.of(1L, "Spring"));
    when(repo.findReleaseMetadata(List.of(first))).thenReturn(Map.of(first, Map.of("version", "1.0")));

    var service = new ContentService(repo, preferences, new RelevanceService());
    var page = service.feed(user, "", null, null, false, "relevant", 1, 1, false, false, null);
    assertEquals(2, page.total());
    assertEquals(first, page.items().getFirst().id());
    assertEquals("1.0", page.items().getFirst().release().get("version"));
    assertEquals(Map.of(), page.items().getFirst().repository());
    verify(repo).findFeedCandidates(user, "", null, null, false, false, false, null);
    verify(repo).findTagsByContentIds(ids);
    verify(repo).findSourceNames();
    verify(repo).findRepositoryMetadata(List.of(first));
    verify(repo).findReleaseMetadata(List.of(first));
    verifyNoMoreInteractions(repo);
  }
}
