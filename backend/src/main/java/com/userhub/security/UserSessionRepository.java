package com.userhub.security;
import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface UserSessionRepository extends JpaRepository<UserSession,UUID>{
 Optional<UserSession> findByRefreshTokenHash(String hash);
 List<UserSession> findAllByUserIdAndRevokedAtIsNull(UUID userId);
 List<UserSession> findAllByApplicationIdAndRevokedAtIsNull(UUID applicationId);
}
