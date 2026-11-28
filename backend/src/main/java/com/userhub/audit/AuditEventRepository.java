package com.userhub.audit;
import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.time.Instant; import java.util.UUID;
public interface AuditEventRepository extends JpaRepository<AuditEvent,UUID>{
 Page<AuditEvent> findAllByOrderByOccurredAtDesc(Pageable pageable);
 @Query(value="""
  SELECT * FROM audit_events e
  WHERE (:query IS NULL OR lower(e.event_type) LIKE lower(concat('%',:query,'%')) OR lower(e.actor) LIKE lower(concat('%',:query,'%')) OR lower(coalesce(e.source_application,'')) LIKE lower(concat('%',:query,'%')) OR lower(CAST(e.context AS text)) LIKE lower(concat('%',:query,'%')))
    AND (:actionType IS NULL OR e.event_type LIKE concat('%',:actionType,'%'))
    AND (CAST(:fromTime AS timestamptz) IS NULL OR e.occurred_at >= CAST(:fromTime AS timestamptz))
    AND (CAST(:toTime AS timestamptz) IS NULL OR e.occurred_at <= CAST(:toTime AS timestamptz))
  ORDER BY e.occurred_at DESC
  """,countQuery="""
  SELECT count(*) FROM audit_events e
  WHERE (:query IS NULL OR lower(e.event_type) LIKE lower(concat('%',:query,'%')) OR lower(e.actor) LIKE lower(concat('%',:query,'%')) OR lower(coalesce(e.source_application,'')) LIKE lower(concat('%',:query,'%')) OR lower(CAST(e.context AS text)) LIKE lower(concat('%',:query,'%')))
    AND (:actionType IS NULL OR e.event_type LIKE concat('%',:actionType,'%'))
    AND (CAST(:fromTime AS timestamptz) IS NULL OR e.occurred_at >= CAST(:fromTime AS timestamptz))
    AND (CAST(:toTime AS timestamptz) IS NULL OR e.occurred_at <= CAST(:toTime AS timestamptz))
  """,nativeQuery=true)
 Page<AuditEvent> search(@Param("query")String query,@Param("actionType")String actionType,@Param("fromTime")Instant from,@Param("toTime")Instant to,Pageable pageable);
}
