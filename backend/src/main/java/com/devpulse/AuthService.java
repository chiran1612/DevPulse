package com.devpulse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import java.util.*;
@Service
public class AuthService {
 private final UserRepository users; private final PasswordEncoder encoder;private final JdbcTemplate db;
 public AuthService(UserRepository users,PasswordEncoder encoder,JdbcTemplate db){this.users=users;this.encoder=encoder;this.db=db;}
 @Transactional public UUID register(String email,String password){email=email.strip().toLowerCase(Locale.ROOT);if(users.findByEmail(email).isPresent())throw new ApiError.Failure(HttpStatus.CONFLICT,"Email is already registered.");var u=users.saveAndFlush(new UserEntity(email,encoder.encode(password)));db.update("INSERT INTO user_roles(user_id,role) VALUES (?,'USER')",u.id);db.update("INSERT INTO user_settings(user_id) VALUES (?)",u.id);return u.id;}
 public UUID login(String email,String password){var u=users.findByEmail(email.strip().toLowerCase(Locale.ROOT));if(u.isEmpty()||!encoder.matches(password,u.get().passwordHash))throw new ApiError.Failure(HttpStatus.UNAUTHORIZED,"Invalid email or password.");return u.get().id;}
 public Map<String,Object> me(UUID id){var u=users.findById(id).orElseThrow(()->new ApiError.Failure(HttpStatus.UNAUTHORIZED,"Invalid session."));return Map.of("id",id,"email",u.email,"roles",db.queryForList("SELECT role FROM user_roles WHERE user_id=?",String.class,id));}
}
