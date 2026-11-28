package com.userhub.security;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface CredentialRepository extends JpaRepository<UserCredential, UUID> { Optional<UserCredential> findByUserId(UUID userId); }

