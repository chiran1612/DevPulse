package com.devpulse;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TechnologyRepository extends JpaRepository<TechnologyEntity, Long> {

  interface TechnologyView {
    Long getId();

    String getName();

    String getCategory();
  }

  Optional<TechnologyEntity> findByName(String name);

  @Query("SELECT t.name FROM TechnologyEntity t")
  List<String> findAllNames();

  @Query("""
      SELECT t.id AS id, t.name AS name, c.name AS category
      FROM TechnologyEntity t
      JOIN TechnologyCategoryEntity c ON c.id = t.categoryId
      ORDER BY c.id, t.name
      """)
  List<TechnologyView> findAllWithCategory();

  @Query("""
      SELECT DISTINCT b.name
      FROM RelatedTechnologyEntity r
      JOIN TechnologyEntity a ON a.id = r.id.technologyId
      JOIN TechnologyEntity b ON b.id = r.id.relatedId
      WHERE a.name IN :topics
      """)
  List<String> findRelatedNames(@Param("topics") List<String> topics);
}
