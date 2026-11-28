package com.userhub.security;
import lombok.RequiredArgsConstructor; import org.springframework.web.bind.annotation.*; import java.security.KeyPair; import java.security.interfaces.RSAPublicKey; import java.util.*;
@RestController @RequiredArgsConstructor public class JwksController {
 private final KeyPair keyPair;
 @GetMapping("/.well-known/jwks.json") Map<String,Object> jwks(){var key=(RSAPublicKey)keyPair.getPublic();return Map.of("keys",List.of(Map.of("kty","RSA","use","sig","alg","RS256","kid",SecurityConfig.keyId(key),"n",encoded(key.getModulus().toByteArray()),"e",encoded(key.getPublicExponent().toByteArray()))));}
 private String encoded(byte[] value){if(value.length>1&&value[0]==0)value=Arrays.copyOfRange(value,1,value.length);return Base64.getUrlEncoder().withoutPadding().encodeToString(value);}
}
