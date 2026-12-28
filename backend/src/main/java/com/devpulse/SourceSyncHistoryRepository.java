package com.devpulse;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SourceSyncHistoryRepository extends JpaRepository<SourceSyncHistoryEntity, Long> {

  interface SyncSummaryView {
    String getName();

    String getStatus();

    int getFetched();

    int getInserted();

    String getErrorCode();
  }

  List<SourceSyncHistoryEntity> findAllByOrderByIdDesc(Pageable pageable);

  @Query("""
      SELECT s.name AS name,
             h.status AS status,
             h.fetched AS fetched,
             h.inserted AS inserted,
             h.errorCode AS errorCode
      FROM SourceSyncHistoryEntity h
      JOIN ContentSourceEntity s ON s.id = h.sourceId
      ORDER BY h.id DESC
      """)
  List<SyncSummaryView> findRecentWithSourceName(Pageable pageable);
}
