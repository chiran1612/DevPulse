package com.devpulse;
import org.springframework.stereotype.Component;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.Pattern;
@Component
public class ContentNormalizer {
 public String canonical(String url){URI uri=URI.create(url);if(!List.of("http","https").contains(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null)throw new IllegalArgumentException("Invalid original URL");String query=uri.getRawQuery();if(query!=null)query=Arrays.stream(query.split("&")).filter(p->!p.toLowerCase(Locale.ROOT).matches("^(utm_.*|fbclid|gclid)=.*")).sorted().reduce((a,b)->a+"&"+b).orElse(null);try{return new URI(uri.getScheme().toLowerCase(Locale.ROOT),null,uri.getHost().toLowerCase(Locale.ROOT),uri.getPort(),uri.getPath(),query,null).normalize().toString();}catch(Exception e){throw new IllegalArgumentException("Invalid URL");}}
 public String fingerprint(String title,String description){return hash(clean(title).toLowerCase(Locale.ROOT)+"|"+clean(description).toLowerCase(Locale.ROOT));}
 public String clean(String value){return value==null?"":value.replaceAll("<[^>]*>"," ").replaceAll("\\s+"," ").strip();}
 public String hash(String value){try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));}catch(Exception e){throw new IllegalStateException(e);}}
 public List<String> tags(String text,List<String> technologies,String sourceTag){var result=new ArrayList<String>();for(String tag:technologies){String pattern="(?i)(?<![\\p{L}\\p{N}])"+Pattern.quote(tag)+"(?![\\p{L}\\p{N}])";if(tag.equals(sourceTag)||Pattern.compile(pattern).matcher(text).find())result.add(tag);}return result;}
}
