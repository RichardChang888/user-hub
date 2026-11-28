package com.userhub.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.userhub.application.ApplicationRepository;
import com.userhub.application.MembershipRepository;
import com.userhub.audit.AuditService;
import com.userhub.common.ApiException;
import com.userhub.user.UserEntity;
import com.userhub.user.UserRepository;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthServiceAuditTest {
  @Mock UserRepository users;
  @Mock CredentialRepository credentials;
  @Mock ApplicationRepository applications;
  @Mock MembershipRepository memberships;
  @Mock UserSessionRepository sessions;
  @Mock AuditService audit;
  @Mock PasswordEncoder encoder;
  @Mock JwtEncoder jwtEncoder;

  private AuthService service;
  private UserEntity user;
  private UserCredential credential;
  private AuthService.Request request;

  @BeforeEach
  void setUp() {
    service = new AuthService(users, credentials, applications, memberships, sessions, audit, encoder, jwtEncoder);
    ReflectionTestUtils.setField(service, "maxAttempts", 5);
    ReflectionTestUtils.setField(service, "lockMinutes", 15L);
    user = new UserEntity();
    user.setId(UUID.randomUUID());
    user.setUsername("person@example.com");
    user.setEmail("person@example.com");
    credential = new UserCredential();
    credential.setUser(user);
    credential.setPasswordHash("stored-hash");
    credential.setFailedLoginAttempts(0);
    request = new AuthService.Request("person@example.com", "wrong-password", "invoiceZen", "InvoiceZen web");
    lenient().when(users.findByUsernameIgnoreCaseOrEmailIgnoreCase(request.login(), request.login())).thenReturn(Optional.of(user));
    lenient().when(credentials.findByUserId(user.getId())).thenReturn(Optional.of(credential));
  }

  @Test
  void auditsUnknownUserButReturnsTheGenericCredentialError() {
    request = new AuthService.Request("  nobody@example.com  ", "attacker-password", "invoiceZen", "InvoiceZen web");
    when(users.findByUsernameIgnoreCaseOrEmailIgnoreCase(request.login(), request.login())).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.authenticate(request, "invoiceZen", "127.0.0.1"))
        .isInstanceOf(ApiException.class)
        .hasMessage("Invalid username or password.");

    var context = contextCaptor();
    verify(audit).record(eq("USER_LOGIN_FAILED_UNKNOWN_USER"), isNull(), eq("anonymous"),
        eq("invoiceZen"), eq("127.0.0.1"), context.capture());
    assertThat(context.getValue())
        .containsEntry("reason", "USER_NOT_FOUND")
        .containsEntry("attemptedLogin", "nobody@example.com")
        .doesNotContainKey("password")
        .doesNotContainValue(request.password());
  }

  @Test
  void auditsWrongPasswordWithoutRecordingPassword() {
    when(encoder.matches(request.password(), credential.getPasswordHash())).thenReturn(false);

    assertThatThrownBy(() -> service.authenticate(request, "invoiceZen", "127.0.0.1"))
        .isInstanceOf(ApiException.class);

    var context = contextCaptor();
    verify(audit).record(eq("USER_LOGIN_FAILED"), eq(user.getId()), eq(user.getUsername()),
        eq("invoiceZen"), eq("127.0.0.1"), context.capture());
    assertThat(context.getValue())
        .containsEntry("reason", "WRONG_PASSWORD")
        .containsEntry("failedLoginAttempts", 1)
        .containsEntry("remainingAttempts", 4)
        .containsEntry("coolOffStarted", false)
        .doesNotContainKey("password")
        .doesNotContainValue(request.password());
  }

  @Test
  void auditsWhenFailedAttemptStartsCoolOff() {
    credential.setFailedLoginAttempts(4);
    when(encoder.matches(request.password(), credential.getPasswordHash())).thenReturn(false);

    assertThatThrownBy(() -> service.authenticate(request, "invoiceZen", "127.0.0.1"))
        .isInstanceOf(ApiException.class);

    verify(audit).record(eq("USER_LOGIN_FAILED"), eq(user.getId()), eq(user.getUsername()),
        eq("invoiceZen"), eq("127.0.0.1"), org.mockito.ArgumentMatchers.anyMap());
    var context = contextCaptor();
    verify(audit).record(eq("USER_LOGIN_COOL_OFF_STARTED"), eq(user.getId()), eq(user.getUsername()),
        eq("invoiceZen"), eq("127.0.0.1"), context.capture());
    assertThat(context.getValue())
        .containsEntry("reason", "FAILED_LOGIN_LIMIT_REACHED")
        .containsEntry("failedLoginAttempts", 5)
        .containsEntry("coolOffStarted", true)
        .containsKey("coolOffUntil");
    assertThat(credential.getLockedUntil()).isAfter(Instant.now());
  }

  @Test
  void auditsAttemptBlockedDuringCoolOff() {
    credential.setFailedLoginAttempts(5);
    credential.setLockedUntil(Instant.now().plusSeconds(600));

    assertThatThrownBy(() -> service.authenticate(request, "invoiceZen", "127.0.0.1"))
        .isInstanceOf(ApiException.class);

    var context = contextCaptor();
    verify(audit).record(eq("USER_LOGIN_COOL_OFF_BLOCKED"), eq(user.getId()), eq(user.getUsername()),
        eq("invoiceZen"), eq("127.0.0.1"), context.capture());
    assertThat(context.getValue())
        .containsEntry("reason", "COOL_OFF_ACTIVE")
        .containsEntry("failedLoginAttempts", 5)
        .containsKeys("coolOffUntil", "remainingCoolOffSeconds")
        .doesNotContainKey("password");
    verify(encoder, never()).matches(request.password(), credential.getPasswordHash());
  }

  @SuppressWarnings({"unchecked", "rawtypes"})
  private ArgumentCaptor<Map<String, Object>> contextCaptor() {
    return ArgumentCaptor.forClass((Class) Map.class);
  }
}
