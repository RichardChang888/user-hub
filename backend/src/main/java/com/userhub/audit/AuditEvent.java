package com.userhub.audit;

import jakarta.persistence.*; import lombok.*; import org.hibernate.annotations.JdbcTypeCode; import org.hibernate.type.SqlTypes; import java.time.Instant; import java.util.*;
@Entity @Table(name="audit_events") @Getter @Setter @NoArgsConstructor public class AuditEvent {
 @Id private UUID id;
 @Column(name="event_type",nullable=false) private String eventType;
 @Column(name="target_user_id") private UUID targetUserId;
 @Column(nullable=false) private String actor;
 @Column(name="source_application") private String sourceApplication;
 @Column(name="occurred_at",nullable=false) private Instant occurredAt;
 @Column(name="correlation_id",nullable=false) private String correlationId;
 @Column(name="source_ip") private String sourceIp;
 @JdbcTypeCode(SqlTypes.JSON) @Column(nullable=false,columnDefinition="jsonb") private Map<String,Object> context=new HashMap<>();
}
