package com.devpulse;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;
import java.util.*;
@RestController @RequestMapping("/api/v1")
public class PreferenceController {
 private final PreferenceService service;public PreferenceController(PreferenceService service){this.service=service;}
 @GetMapping("/technologies") List<Map<String,Object>> technologies(){return service.technologies();}
 @GetMapping("/preferences") PreferenceService.Preferences get(Authentication a){return service.get((UUID)a.getPrincipal());}
 @PutMapping("/preferences") PreferenceService.Preferences put(Authentication a,@Valid @RequestBody PreferenceService.Preferences p){service.put((UUID)a.getPrincipal(),p);return service.get((UUID)a.getPrincipal());}
}
