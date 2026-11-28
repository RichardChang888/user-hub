package com.userhub.security;
import com.userhub.application.ApplicationEntity; import com.userhub.user.UserEntity; import jakarta.persistence.*; import lombok.*; import java.time.Instant; import java.util.UUID;
@Entity @Table(name="user_sessions") @Getter @Setter @NoArgsConstructor public class UserSession {
 @Id private UUID id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id") private UserEntity user;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="application_id") private ApplicationEntity application;
 @Column(name="refresh_token_hash",nullable=false,unique=true,length=64) private String refreshTokenHash;
 @Column(name="device_information") private String deviceInformation;
 @Column(name="ip_address") private String ipAddress;
 @Column(name="created_at",nullable=false) private Instant createdAt;
 @Column(name="last_used_at",nullable=false) private Instant lastUsedAt;
 @Column(name="expires_at",nullable=false) private Instant expiresAt;
 @Column(name="revoked_at") private Instant revokedAt;
 @Version private long version;
}

