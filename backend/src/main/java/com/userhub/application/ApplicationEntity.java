package com.userhub.application;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.*;

@Entity @Table(name="applications") @Getter @Setter @NoArgsConstructor
public class ApplicationEntity {
    @Id private UUID id;
    @Column(nullable=false, unique=true) private String code;
    @Column(nullable=false) private String name;
    @Column(name="client_id", nullable=false, unique=true) private String clientId;
    private String description;
    @Column(nullable=false) private String status;
    @Column(name="created_at", nullable=false) private Instant createdAt;
    @Column(name="updated_at", nullable=false) private Instant updatedAt;
    @Column(name="deleted_at") private Instant deletedAt;
    @Column(name="deleted_by") private String deletedBy;
    @ElementCollection(fetch=FetchType.LAZY) @CollectionTable(name="application_permissions",joinColumns=@JoinColumn(name="application_id")) @Column(name="permission") private Set<String> permissions = new HashSet<>();
}
