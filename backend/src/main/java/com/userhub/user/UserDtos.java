package com.userhub.user;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;

public final class UserDtos {
    private UserDtos() {}
    public record CreateUserRequest(@NotBlank @Size(max=100) String username, @NotBlank @Email String email,
      @NotBlank @Size(min=12,max=128) String password, @Size(max=100) String firstName, @Size(max=100) String lastName,
      String mobileNumber, String applicationCode, Boolean temporaryPassword) {}
    public record UpdateUserRequest(@Email @Size(max=180) String email, @Size(max=100) String firstName, @Size(max=100) String middleName,
      @Size(max=100) String lastName, String mobileNumber, UserStatus status, Boolean enabled) {}
    public record UserResponse(UUID id, String username, String email, String firstName, String middleName,
      String lastName, String mobileNumber, UserStatus status, boolean enabled, boolean emailVerified,
      boolean mobileVerified, String originApplication, Instant lastLoginAt, Instant createdAt, long version) {
        public static UserResponse from(UserEntity u) { return new UserResponse(u.getId(),u.getUsername(),u.getEmail(),u.getFirstName(),u.getMiddleName(),u.getLastName(),u.getMobileNumber(),u.getStatus(),u.isEnabled(),u.isEmailVerified(),u.isMobileVerified(),u.getOriginApplication().getCode(),u.getLastLoginAt(),u.getCreatedAt(),u.getVersion()); }
    }
}
