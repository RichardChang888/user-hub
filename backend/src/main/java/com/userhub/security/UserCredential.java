package com.userhub.security;

import com.userhub.user.UserEntity;
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="user_credentials") @Getter @Setter @NoArgsConstructor
public class UserCredential {
    @Id private UUID id;
    @OneToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="user_id", nullable=false, unique=true) private UserEntity user;
    @Column(name="password_hash", nullable=false) private String passwordHash;
    @Column(name="password_algorithm", nullable=false) private String passwordAlgorithm;
    @Column(name="password_changed_at", nullable=false) private Instant passwordChangedAt;
    @Column(name="must_change_password", nullable=false) private boolean mustChangePassword;
    @Column(name="failed_login_attempts", nullable=false) private int failedLoginAttempts;
    @Column(name="locked_until") private Instant lockedUntil;
    @Column(name="created_at", nullable=false) private Instant createdAt;
    @Column(name="updated_at", nullable=false) private Instant updatedAt;
    @Version private long version;
}

