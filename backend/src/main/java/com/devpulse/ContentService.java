package com.devpulse;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import java.time.*;
import java.util.*;
@Service
public class ContentService {
 public record Item(UUID id,String title,String description,String source,String url,Instant publishedAt,List<String> tags,String category,boolean important,boolean demo,double relevance,String why,Map<String,Object> repository,Map<String,Object> release){}
 public record Page(List<Item> items,int page,int size,int total){}
 private final JdbcTemplate db;private final PreferenceService preferences;private final RelevanceService relevance;
 public ContentService(JdbcTemplate db,PreferenceService preferences,RelevanceService relevance){this.db=db;this.preferences=preferences;this.relevance=relevance;}
 public Page feed(UUID user,String search,String category,String source,boolean importantOnly,String sort,int page,int size,boolean saved,boolean history,Instant since){
  if(page<0||size<1||size>100||!List.of("relevant","latest","important").contains(sort))throw new IllegalArgumentException("Invalid pagination or sorting");
  var p=preferences.get(user);var related=preferences.related(p.technologies());
  var params=new ArrayList<Object>();var sql=new StringBuilder("SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE TRUE");
  if(saved){sql.append(" AND EXISTS(SELECT 1 FROM user_saved_content b WHERE b.content_id=c.id AND b.user_id=?)");params.add(user);}
  if(history){sql.append(" AND EXISTS(SELECT 1 FROM user_read_history h WHERE h.content_id=c.id AND h.user_id=?)");params.add(user);}
  if(category!=null&&!category.isBlank()){sql.append(" AND c.category=?");params.add(category);}
  if(source!=null&&!source.isBlank()){sql.append(" AND s.name=?");params.add(source);}
  if(importantOnly)sql.append(" AND c.important");
  if(since!=null){sql.append(" AND c.published_at>=?");params.add(java.sql.Timestamp.from(since));}
  if(search!=null)for(String word:search.strip().split("\\s+")){if(!word.isBlank()){sql.append(" AND (c.title ILIKE ? OR c.description ILIKE ? OR s.name ILIKE ? OR EXISTS(SELECT 1 FROM content_technology_tags ct JOIN technologies t ON t.id=ct.technology_id WHERE ct.content_id=c.id AND t.name ILIKE ?))");String pattern="%"+word.replace("\\","\\\\").replace("%","\\%").replace("_","\\_")+"%";for(int i=0;i<4;i++)params.add(pattern);}}
  // Candidate window is bounded to avoid unbounded external-source growth. SQL filters precede scoring.
  sql.append(" ORDER BY c.published_at DESC LIMIT 1000");
  var candidates=db.queryForList(sql.toString(),params.toArray());
  var scored=new ArrayList<Item>();
  for(var row:candidates){var item=map(row,p,related);if(saved||history||item.relevance()>=0)scored.add(item);}
  Comparator<Item> cmp=switch(sort){case "latest"->Comparator.comparing(Item::publishedAt).reversed();case "important"->Comparator.comparing(Item::important).reversed().thenComparing(Comparator.comparing(Item::relevance).reversed());default->Comparator.comparing(Item::relevance).reversed().thenComparing(Comparator.comparing(Item::publishedAt).reversed());};scored.sort(cmp);
  int start=(int)Math.min((long)page*size,scored.size());return new Page(scored.subList(start,Math.min(start+size,scored.size())),page,size,scored.size());
 }
 private Item map(Map<String,Object> row,PreferenceService.Preferences p,Set<String> related){var id=(UUID)row.get("id");var tags=db.queryForList("SELECT t.name FROM technologies t JOIN content_technology_tags ct ON ct.technology_id=t.id WHERE ct.content_id=?",String.class,id);Instant date=((java.sql.Timestamp)row.get("published_at")).toInstant();double score=relevance.score(tags,row.get("title")+" "+row.get("description"),date,(boolean)row.get("important"),p,related,Instant.now());var matched=tags.stream().filter(p.technologies()::contains).toList();String why=matched.isEmpty()?"Related discovery or your keywords matched this item.":"You follow "+String.join(", ",matched)+".";return new Item(id,(String)row.get("title"),(String)row.get("description"),(String)row.get("source_name"),(String)row.get("canonical_url"),date,tags,(String)row.get("category"),(boolean)row.get("important"),false,score,why,first("SELECT full_name,language,stars,forks,updated_at FROM github_repositories WHERE content_id=?",id),first("SELECT technology,version FROM technology_releases WHERE content_id=?",id));}
 private Map<String,Object> first(String sql,UUID id){var rows=db.queryForList(sql,id);return rows.isEmpty()?Map.of():rows.getFirst();}
 public Item detail(UUID user,UUID id){var rows=db.queryForList("SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE c.id=?",id);if(rows.isEmpty())throw new ApiError.Failure(HttpStatus.NOT_FOUND,"Article not found.");var p=preferences.get(user);return map(rows.getFirst(),p,preferences.related(p.technologies()));}
 @Transactional public void save(UUID user,UUID id){detail(user,id);db.update("INSERT INTO user_saved_content(user_id,content_id) VALUES (?,?) ON CONFLICT DO NOTHING",user,id);}
 public void unsave(UUID user,UUID id){db.update("DELETE FROM user_saved_content WHERE user_id=? AND content_id=?",user,id);}
 public List<UUID> savedIds(UUID user){return db.queryForList("SELECT content_id FROM user_saved_content WHERE user_id=? ORDER BY created_at DESC",UUID.class,user);}
 public List<UUID> historyIds(UUID user){return db.queryForList("SELECT content_id FROM user_read_history WHERE user_id=? ORDER BY viewed_at DESC LIMIT 100",UUID.class,user);}
 public void viewed(UUID user,UUID id){detail(user,id);db.update("INSERT INTO user_read_history(user_id,content_id) VALUES (?,?) ON CONFLICT(user_id,content_id) DO UPDATE SET viewed_at=now()",user,id);}
}
