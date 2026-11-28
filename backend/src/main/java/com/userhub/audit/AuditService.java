package com.userhub.audit;
import lombok.RequiredArgsConstructor; import org.slf4j.MDC; import org.springframework.data.domain.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional; import java.time.Instant; import java.util.*;
@Service @RequiredArgsConstructor public class AuditService {
 private final AuditEventRepository events;
 public record Response(UUID id,String eventType,UUID targetUserId,String actor,String sourceApplication,Instant occurredAt,String correlationId,String sourceIp,Map<String,Object> context){static Response from(AuditEvent e){return new Response(e.getId(),e.getEventType(),e.getTargetUserId(),e.getActor(),e.getSourceApplication(),e.getOccurredAt(),e.getCorrelationId(),e.getSourceIp(),e.getContext());}}
 @Transactional public void record(String type,UUID target,String actor,String source,Map<String,Object> context){record(type,target,actor,source,null,context);}
 @Transactional public void record(String type,UUID target,String actor,String source,String sourceIp,Map<String,Object> context){var e=new AuditEvent();e.setId(UUID.randomUUID());e.setEventType(type);e.setTargetUserId(target);e.setActor(actor==null?"system":actor);e.setSourceApplication(source);e.setSourceIp(sourceIp);e.setOccurredAt(Instant.now());e.setCorrelationId(Optional.ofNullable(MDC.get("correlationId")).orElseGet(()->UUID.randomUUID().toString()));e.setContext(context==null?Map.of():context);events.save(e);}
 @Transactional(readOnly=true) public Page<Response> list(Pageable pageable){return events.findAllByOrderByOccurredAtDesc(pageable).map(Response::from);}
 @Transactional(readOnly=true) public Page<Response> search(String query,String actionType,Instant from,Instant to,Pageable pageable){var q=blank(query);var action=blank(actionType);return events.search(q,action==null?null:action.toUpperCase(Locale.ROOT),from,to,pageable).map(Response::from);}
 private String blank(String value){return value==null||value.isBlank()?null:value.trim();}
}
