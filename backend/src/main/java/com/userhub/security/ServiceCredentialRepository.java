package com.userhub.security;
import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
public interface ServiceCredentialRepository extends JpaRepository<ServiceCredential,UUID> {
 Optional<ServiceCredential> findByClientId(String clientId);
}
