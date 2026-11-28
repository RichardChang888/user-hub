package com.userhub.security;
import jakarta.servlet.http.HttpServletRequest; import jakarta.validation.Valid; import lombok.RequiredArgsConstructor; import org.springframework.http.HttpStatus; import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.security.oauth2.jwt.Jwt; import org.springframework.web.bind.annotation.*; import java.util.UUID;
@RestController @RequestMapping("/api/v1/auth") @RequiredArgsConstructor public class AuthController {
 private final AuthService service;
 @PostMapping("/authenticate") AuthService.Response authenticate(@Valid @RequestBody AuthService.Request request,@AuthenticationPrincipal Jwt caller,HttpServletRequest http){return service.authenticate(request,caller.getClaimAsString("application_code"),http.getRemoteAddr());}
 @PostMapping("/refresh") AuthService.Response refresh(@Valid @RequestBody AuthService.RefreshRequest request,@AuthenticationPrincipal Jwt caller){return service.refresh(request,caller.getClaimAsString("application_code"));}
 @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT) void logout(@Valid @RequestBody AuthService.LogoutRequest request,@AuthenticationPrincipal Jwt caller,HttpServletRequest http){service.logout(request,caller.getClaimAsString("application_code"),http.getRemoteAddr());}
 @PostMapping("/change-password") AuthService.ChangePasswordResponse changePassword(@Valid @RequestBody AuthService.ChangePasswordRequest request,@AuthenticationPrincipal Jwt caller){return service.changePassword(request,caller.getClaimAsString("application_code"));}
 @PostMapping("/users/{userId}/sessions/revoke") AuthService.RevokeResponse revokeAll(@PathVariable UUID userId){return new AuthService.RevokeResponse(service.revokeAll(userId));}
}
