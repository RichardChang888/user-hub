package com.userhub.application;

import com.userhub.user.UserEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="user_applications", uniqueConstraints=@UniqueConstraint(columnNames={"user_id","application_id"}))
@Getter @Setter @NoArgsConstructor
public class UserApplication {
    @Id private UUID id;
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="user_id") private UserEntity user;
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="application_id") private ApplicationEntity application;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private MembershipStatus status;
    @Column(name="registered_at", nullable=false) private Instant registeredAt;
    @Column(name="last_accessed_at") private Instant lastAccessedAt;
    @Column(name="created_at", nullable=false) private Instant createdAt;
    @Column(name="created_by", nullable=false) private String createdBy;
    @Column(name="updated_at", nullable=false) private Instant updatedAt;
    @Column(name="updated_by", nullable=false) private String updatedBy;
    @Version private long version;
}
