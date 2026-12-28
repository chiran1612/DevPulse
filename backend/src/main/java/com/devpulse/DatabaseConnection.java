package com.devpulse;

import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import javax.sql.DataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Centralized database connection and JDBC access point shared by all JDBC repositories
 * and programmatic transactions. Wraps Spring's managed DataSource (HikariCP pool),
 * JdbcTemplate, and PlatformTransactionManager so connection pooling and @Transactional
 * boundaries stay intact without injecting JdbcTemplate directly into services.
 */
@Component
public class DatabaseConnection {

  private final DataSource dataSource;
  private final JdbcTemplate jdbcTemplate;
  private final TransactionTemplate transactionTemplate;

  public DatabaseConnection(DataSource dataSource, PlatformTransactionManager transactionManager) {
    this.dataSource = dataSource;
    this.jdbcTemplate = new JdbcTemplate(dataSource);
    this.transactionTemplate = new TransactionTemplate(transactionManager);
  }

  public DataSource dataSource() {
    return dataSource;
  }

  public JdbcTemplate jdbc() {
    return jdbcTemplate;
  }

  public List<Map<String, Object>> queryForList(String sql, Object... args) {
    return args.length == 0
        ? jdbcTemplate.queryForList(sql)
        : jdbcTemplate.queryForList(sql, args);
  }

  public <T> List<T> queryForList(String sql, Class<T> elementType, Object... args) {
    return args.length == 0
        ? jdbcTemplate.queryForList(sql, elementType)
        : jdbcTemplate.queryForList(sql, elementType, args);
  }

  public Map<String, Object> queryForMap(String sql, Object... args) {
    return args.length == 0
        ? jdbcTemplate.queryForMap(sql)
        : jdbcTemplate.queryForMap(sql, args);
  }

  public <T> T queryForObject(String sql, Class<T> requiredType, Object... args) {
    return args.length == 0
        ? jdbcTemplate.queryForObject(sql, requiredType)
        : jdbcTemplate.queryForObject(sql, requiredType, args);
  }

  public int update(String sql, Object... args) {
    return args.length == 0
        ? jdbcTemplate.update(sql)
        : jdbcTemplate.update(sql, args);
  }

  public <T> T inTransaction(Supplier<T> action) {
    return transactionTemplate.execute(status -> action.get());
  }
}
