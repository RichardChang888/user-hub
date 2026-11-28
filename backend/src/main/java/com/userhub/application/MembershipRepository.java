package com.userhub.application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface MembershipRepository extends JpaRepository<UserApplication, UUID> {
    Optional<UserApplication> findByUserIdAndApplicationId(UUID userId, UUID applicationId);
    List<UserApplication> findAllByUserId(UUID userId);
}

