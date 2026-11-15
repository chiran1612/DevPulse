package com.devpulse;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import java.util.*;
import java.io.IOException;
public class IngestionFailureTest {
 @Test void unavailableSourceRecordsFailureWithoutContent() throws Exception {
  var db=mock(JdbcTemplate.class);var external=mock(ExternalClient.class);
  var source=new HashMap<String,Object>();source.put("id",1L);source.put("type","DEVTO");source.put("url","https://dev.to/api/articles");source.put("technology","Java");
  when(db.queryForList("SELECT * FROM content_sources WHERE enabled ORDER BY id")).thenReturn(List.of(source));
  when(db.queryForObject("INSERT INTO source_sync_history(source_id,status) VALUES (?,'RUNNING') RETURNING id",Long.class,1L)).thenReturn(2L);
  when(external.json("https://dev.to/api/articles")).thenThrow(new IOException("SOURCE_UNAVAILABLE"));
  var service=new IngestionService(db,external,new ContentNormalizer(),mock(PlatformTransactionManager.class),false);
  service.sync(null);
  verify(db).update("UPDATE source_sync_history SET finished_at=now(),status='FAILED',fetched=?,inserted=?,error_code=? WHERE id=?",0,0,"SOURCE_UNAVAILABLE",2L);
 }
}