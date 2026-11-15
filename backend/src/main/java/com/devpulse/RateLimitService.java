package com.devpulse;
import org.springframework.stereotype.Service;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.http.HttpStatus;
@Service
public class RateLimitService {
 private record Window(long minute,AtomicInteger count){}
 private final ConcurrentHashMap<String,Window> windows=new ConcurrentHashMap<>();
 public void check(String address){long minute=System.currentTimeMillis()/60000;windows.entrySet().removeIf(e->e.getValue().minute()<minute-1);var w=windows.compute(address,(k,v)->v==null||v.minute()!=minute?new Window(minute,new AtomicInteger()):v);if(w.count().incrementAndGet()>20)throw new ApiError.Failure(HttpStatus.TOO_MANY_REQUESTS,"Too many attempts. Try again in a minute.");}
}
