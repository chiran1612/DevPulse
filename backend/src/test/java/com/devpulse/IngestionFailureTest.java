package com.devpulse;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import org.junit.jupiter.api.Test;

public class IngestionFailureTest {
  @Test
  void unavailableSourceRecordsFailureWithoutContent() throws Exception {
    var db = mock(DatabaseConnection.class);
    var sourceSync = mock(SourceSyncRepository.class);
    var contentRepo = mock(ContentJdbcRepository.class);
    var preferences = mock(PreferenceRepository.class);
    var external = mock(ExternalClient.class);

    var source = new HashMap<String, Object>();
    source.put("id", 1L);
    source.put("type", "DEVTO");
    source.put("url", "https://dev.to/api/articles");
    source.put("technology", "Java");

    when(sourceSync.findEnabledSources()).thenReturn(List.of(source));
    when(sourceSync.createSyncRun(1L)).thenReturn(2L);
    when(external.json("https://dev.to/api/articles"))
        .thenThrow(new IOException("SOURCE_UNAVAILABLE"));

    var service = new IngestionService(
        db, sourceSync, contentRepo, preferences, external, new ContentNormalizer(), false);
    service.sync(null);

    verify(sourceSync).failSyncRun(2L, 0, 0, "SOURCE_UNAVAILABLE");
  }
}
