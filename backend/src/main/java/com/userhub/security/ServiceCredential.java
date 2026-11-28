package com.userhub.security;
import com.userhub.application.ApplicationEntity; import jakarta.persistence.*; import lombok.*; import java.time.Instant; import java.util.UUID;
@Entity @Table(name="service_credentials") @Getter @Setter @NoArgsConstructor
public class ServiceCredential {
 @Id private UUID id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id") private ApplicationEntity application;
 @Column(name="client_id",nullable=false,unique=true) private String clientId;
 @Column(name="client_secret_hash",nullable=false) private String clientSecretHash;
 @Column(nullable=false) private String status;
 @Column(name="secret_expires_at") private Instant secretExpiresAt;
 @Column(name="last_used_at") private Instant lastUsedAt;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 @Version private long version;
}

