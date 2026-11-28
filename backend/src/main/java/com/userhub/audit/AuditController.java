package com.userhub.audit;
import lombok.RequiredArgsConstructor; import org.springframework.data.domain.*; import org.springframework.data.web.PageableDefault; import org.springframework.format.annotation.DateTimeFormat; import org.springframework.web.bind.annotation.*; import java.time.Instant;
@RestController @RequestMapping("/api/v1/admin/audit-events") @RequiredArgsConstructor public class AuditController {
 private final AuditService audit;
 @GetMapping Page<AuditService.Response> list(@RequestParam(required=false)String query,@RequestParam(required=false)String actionType,@RequestParam(required=false)@DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME)Instant from,@RequestParam(required=false)@DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME)Instant to,@PageableDefault(size=50)Pageable pageable){return audit.search(query,actionType,from,to,pageable);}
}
