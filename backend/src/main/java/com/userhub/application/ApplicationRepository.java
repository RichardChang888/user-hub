package com.userhub.application;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ApplicationRepository extends JpaRepository<ApplicationEntity, UUID> {
 Optional<ApplicationEntity> findByCode(String code);
 Optional<ApplicationEntity> findByCodeAndDeletedAtIsNull(String code);
 List<ApplicationEntity> findAllByDeletedAtIsNull();
}
