package com.devpulse;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import java.io.IOException;
public class JwtFilter extends OncePerRequestFilter {
 private final JwtService jwt;public JwtFilter(JwtService jwt){this.jwt=jwt;}
 @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws ServletException,IOException {
  if(req.getCookies()!=null)for(var cookie:req.getCookies())if(cookie.getName().equals("devpulse_session")){try{var id=jwt.validate(cookie.getValue());var auth=new UsernamePasswordAuthenticationToken(id,null,jwt.roles(id).stream().map(r->new SimpleGrantedAuthority("ROLE_"+r)).toList());SecurityContextHolder.getContext().setAuthentication(auth);}catch(Exception ignored){SecurityContextHolder.clearContext();}}
  chain.doFilter(req,res);
 }
}
