package com.devpulse;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface ContentTechnologyTagRepository
        extends JpaRepository<ContentTechnologyTagEntity, ContentTechnologyTagEntity.Id> {

    interface TagRow {
        UUID getContentId();

        String getName();
    }

    // Ranking needs the tags for the whole candidate set, including items beyond
    // the first page.
    @Query("""
            SELECT ct.id.contentId AS contentId, t.name AS name
            FROM TechnologyEntity t
            JOIN ContentTechnologyTagEntity ct ON ct.id.technologyId = t.id
            WHERE ct.id.contentId IN :contentIds
            """)
    List<TagRow> findTagsByContentIds(@Param("contentIds") List<UUID> contentIds);

    @Transactional
    @Modifying
    @Query(value = """
            INSERT INTO content_technology_tags(content_id, technology_id)
            SELECT :contentId, id FROM technologies WHERE name = :technologyName
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    void insertIgnoreConflict(
            @Param("contentId") UUID contentId, @Param("technologyName") String technologyName);
}
