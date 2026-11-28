package com.userhub.security;

import com.nimbusds.jose.jwk.*; import com.nimbusds.jose.jwk.source.JWKSource; import com.nimbusds.jose.proc.SecurityContext; import jakarta.servlet.http.Cookie;
import org.springframework.context.annotation.*; import org.springframework.http.HttpMethod; import org.springframework.security.config.annotation.web.builders.HttpSecurity; import org.springframework.security.config.http.SessionCreationPolicy; import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder; import org.springframework.security.crypto.password.PasswordEncoder; import org.springframework.security.oauth2.core.*; import org.springframework.security.oauth2.jwt.*; import org.springframework.security.oauth2.server.resource.web.*; import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter; import org.springframework.security.web.SecurityFilterChain;
import java.security.*; import java.security.interfaces.RSAPrivateKey; import java.security.interfaces.RSAPublicKey; import java.security.spec.*; import java.nio.file.*; import java.util.*;

@Configuration public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder(12);}
 @Bean KeyPair serviceTokenKeyPair(@org.springframework.beans.factory.annotation.Value("${userhub.tokens.private-key-path:}")String privatePath,@org.springframework.beans.factory.annotation.Value("${userhub.tokens.public-key-path:}")String publicPath){try{if(!privatePath.isBlank()&&!publicPath.isBlank()){var factory=KeyFactory.getInstance("RSA");var privateKey=(RSAPrivateKey)factory.generatePrivate(new PKCS8EncodedKeySpec(pem(privatePath,"PRIVATE KEY")));var publicKey=(RSAPublicKey)factory.generatePublic(new X509EncodedKeySpec(pem(publicPath,"PUBLIC KEY")));return new KeyPair(publicKey,privateKey);}var generator=KeyPairGenerator.getInstance("RSA");generator.initialize(2048);return generator.generateKeyPair();}catch(Exception e){throw new IllegalStateException("Unable to load the configured JWT signing key pair",e);}}
 @Bean JwtEncoder jwtEncoder(KeyPair pair){var key=new RSAKey.Builder((RSAPublicKey)pair.getPublic()).privateKey((RSAPrivateKey)pair.getPrivate()).keyID(keyId(pair.getPublic())).build();JWKSource<SecurityContext> source=(selector,context)->selector.select(new JWKSet(key));return new NimbusJwtEncoder(source);}
 @Bean JwtDecoder jwtDecoder(KeyPair pair){var decoder=NimbusJwtDecoder.withPublicKey((RSAPublicKey)pair.getPublic()).build();var issuer=JwtValidators.createDefaultWithIssuer("userHub");OAuth2TokenValidator<Jwt> audience=jwt->jwt.getAudience().contains("userhub-api")?OAuth2TokenValidatorResult.success():OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Required audience is missing.",null));decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(issuer,audience));return decoder;}
 @Bean BearerTokenResolver bearerTokenResolver(){var standard=new DefaultBearerTokenResolver();return request->{var header=standard.resolve(request);if(header!=null)return header;if(request.getRequestURI().equals("/api/v1/admin/auth/login"))return null;var cookies=request.getCookies();if(cookies!=null)for(Cookie cookie:cookies)if(AdminAuthController.ADMIN_COOKIE.equals(cookie.getName()))return cookie.getValue();return null;};}
 @Bean SecurityFilterChain security(HttpSecurity http,BearerTokenResolver tokens,AdminCookieCsrfFilter csrf) throws Exception{return http.csrf(c->c.disable()).addFilterBefore(csrf,BearerTokenAuthenticationFilter.class).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS)).authorizeHttpRequests(a->a
  .requestMatchers("/oauth2/token","/.well-known/jwks.json","/api/v1/admin/auth/login","/api/v1/admin/auth/csrf","/actuator/health/**","/v3/api-docs/**","/swagger-ui/**","/swagger-ui.html").permitAll()
  .requestMatchers("/api/v1/admin/**").hasAuthority("SCOPE_admin")
  .requestMatchers(HttpMethod.POST,"/api/v1/registrations").hasAnyAuthority("SCOPE_users:create","SCOPE_admin")
  .requestMatchers(HttpMethod.POST,"/api/v1/auth/authenticate").hasAnyAuthority("SCOPE_users:authenticate","SCOPE_admin")
  .requestMatchers(HttpMethod.POST,"/api/v1/auth/refresh","/api/v1/auth/logout","/api/v1/auth/change-password").hasAnyAuthority("SCOPE_users:authenticate","SCOPE_admin")
  .requestMatchers(HttpMethod.POST,"/api/v1/auth/users/*/sessions/revoke").hasAuthority("SCOPE_admin")
  .requestMatchers(HttpMethod.GET,"/api/v1/users/**").hasAnyAuthority("SCOPE_users:read","SCOPE_admin")
  .requestMatchers(HttpMethod.POST,"/api/v1/users/**").hasAnyAuthority("SCOPE_users:create","SCOPE_admin")
  .requestMatchers(HttpMethod.PATCH,"/api/v1/users/**").hasAnyAuthority("SCOPE_users:update","SCOPE_admin")
  .requestMatchers(HttpMethod.PUT,"/api/v1/users/*/photo").hasAnyAuthority("SCOPE_users:update","SCOPE_admin")
  .requestMatchers(HttpMethod.DELETE,"/api/v1/users/*/photo").hasAnyAuthority("SCOPE_users:update","SCOPE_admin")
  .requestMatchers(HttpMethod.DELETE,"/api/v1/users/**").hasAnyAuthority("SCOPE_users:delete","SCOPE_admin")
  .anyRequest().authenticated()).oauth2ResourceServer(o->o.bearerTokenResolver(tokens).jwt(j->{})).build();}
 private static byte[] pem(String path,String type)throws java.io.IOException{var value=Files.readString(Path.of(path)).replace("-----BEGIN "+type+"-----","").replace("-----END "+type+"-----","").replaceAll("\\s","");return Base64.getDecoder().decode(value);}
 static String keyId(PublicKey key){try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(key.getEncoded())).substring(0,24);}catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}}
}
