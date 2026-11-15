package com.devpulse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import java.util.*;
@RestController @RequestMapping("/api/v1")
public class AuthController {
 record Credentials(@Email @NotBlank String email,@Size(min=12,max=72) String password){}
 record EmailRequest(@Email @NotBlank String email){}
 record ResetRequest(@NotBlank String token,@Size(min=12,max=72) String password){}
 private final AuthService auth;private final JwtService jwt;private final PasswordResetService reset;private final RateLimitService limits;private final boolean secure;
 public AuthController(AuthService auth,JwtService jwt,PasswordResetService reset,RateLimitService limits,@Value("${app.cookie-secure}") boolean secure){this.auth=auth;this.jwt=jwt;this.reset=reset;this.limits=limits;this.secure=secure;}
 @GetMapping("/health") Map<String,String> health(){return Map.of("status","ok");}
 @GetMapping("/auth/csrf") Map<String,String> csrf(CsrfToken token){return Map.of("token",token.getToken());}
 @PostMapping("/auth/register") Map<String,Object> register(@Valid @RequestBody Credentials data,HttpServletRequest req,HttpServletResponse res){limits.check(req.getRemoteAddr());UUID id=auth.register(data.email(),data.password());setCookie(res,jwt.issue(id),3600);return auth.me(id);}
 @PostMapping("/auth/login") Map<String,Object> login(@Valid @RequestBody Credentials data,HttpServletRequest req,HttpServletResponse res){limits.check(req.getRemoteAddr());UUID id=auth.login(data.email(),data.password());setCookie(res,jwt.issue(id),3600);return auth.me(id);}
 @PostMapping("/auth/logout") void logout(HttpServletRequest req,HttpServletResponse res){if(req.getCookies()!=null)for(var c:req.getCookies())if(c.getName().equals("devpulse_session"))jwt.revoke(c.getValue());setCookie(res,"",0);}
 @GetMapping("/users/me") Map<String,Object> me(Authentication authentication){return auth.me((UUID)authentication.getPrincipal());}
 @PostMapping("/auth/forgot-password") Map<String,String> forgot(@Valid @RequestBody EmailRequest data,HttpServletRequest req){limits.check(req.getRemoteAddr());reset.request(data.email());return Map.of("message","If this account exists, a reset link has been sent.");}
 @PostMapping("/auth/reset-password") Map<String,String> reset(@Valid @RequestBody ResetRequest data,HttpServletRequest req){limits.check(req.getRemoteAddr());reset.reset(data.token(),data.password());return Map.of("message","Password updated. Sign in again.");}
 private void setCookie(HttpServletResponse response,String token,int age){response.addHeader("Set-Cookie",ResponseCookie.from("devpulse_session",token).httpOnly(true).secure(secure).sameSite(secure?"None":"Lax").path("/").maxAge(age).build().toString());}
}
