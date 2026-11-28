package com.userhub.security;
import com.fasterxml.jackson.annotation.JsonProperty; import lombok.RequiredArgsConstructor; import org.springframework.http.MediaType; import org.springframework.web.bind.annotation.*;
@RestController @RequiredArgsConstructor public class ServiceTokenController {
 private final ServiceTokenService tokens;
 public record TokenResponse(@JsonProperty("access_token")String accessToken,@JsonProperty("token_type")String tokenType,@JsonProperty("expires_in")long expiresIn,String scope){}
 @PostMapping(value="/oauth2/token",consumes=MediaType.APPLICATION_FORM_URLENCODED_VALUE) TokenResponse token(@RequestParam("grant_type")String grant,@RequestParam("client_id")String clientId,@RequestParam("client_secret")String secret){var t=tokens.issue(clientId,secret,grant);return new TokenResponse(t.accessToken(),t.tokenType(),t.expiresIn(),t.scope());}
}
