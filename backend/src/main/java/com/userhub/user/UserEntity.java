package com.userhub.user;

import com.userhub.application.ApplicationEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.*;

@Entity @Table(name="users") @Getter @Setter @NoArgsConstructor
public class UserEntity {
    @Id private UUID id;
    @Column(nullable=false, unique=true) private String username;
    @Column(nullable=false, unique=true) private String email;
    @Column(name="first_name") private String firstName;
    @Column(name="middle_name") private String middleName;
    @Column(name="last_name") private String lastName;
    @Column(name="mobile_number") private String mobileNumber;
    @Column(name="profile_photo") private byte[] profilePhoto;
    @Column(name="profile_photo_content_type", length=80) private String profilePhotoContentType;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private UserStatus status;
    @Column(nullable=false) private boolean enabled;
    @Column(name="email_verified", nullable=false) private boolean emailVerified;
    @Column(name="mobile_verified", nullable=false) private boolean mobileVerified;
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="origin_application_id", updatable=false) private ApplicationEntity originApplication;
    @Column(name="last_login_at") private Instant lastLoginAt;
    @Column(name="created_at", nullable=false, updatable=false) private Instant createdAt;
    @Column(name="created_by", nullable=false, updatable=false) private String createdBy;
    @Column(name="updated_at", nullable=false) private Instant updatedAt;
    @Column(name="updated_by", nullable=false) private String updatedBy;
    @Column(name="deleted_at") private Instant deletedAt;
    @Column(name="deleted_by") private String deletedBy;
    @Version private long version;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name="metadata_extensions", columnDefinition="jsonb") private Map<String,Object> metadataExtensions = new HashMap<>();
}

