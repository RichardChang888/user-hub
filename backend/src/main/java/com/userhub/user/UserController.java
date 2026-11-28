package com.userhub.user;
import jakarta.validation.Valid; import lombok.RequiredArgsConstructor; import org.springframework.data.domain.*; import org.springframework.data.web.PageableDefault; import org.springframework.http.*; import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.security.oauth2.jwt.Jwt; import org.springframework.web.bind.annotation.*; import java.util.UUID; import static com.userhub.user.UserDtos.*;
@RestController @RequestMapping("/api/v1/users") @RequiredArgsConstructor
public class UserController {
  private final UserService service;
  @PostMapping ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest r,@RequestHeader(value="X-Actor",defaultValue="admin")String actor){return ResponseEntity.status(201).body(service.create(r,actor));}
  @GetMapping("/{id}") UserResponse get(@PathVariable UUID id){return service.get(id);}
  @GetMapping Page<UserResponse> list(@RequestParam(required=false)String query,@PageableDefault(size=20,sort="createdAt",direction=Sort.Direction.DESC)Pageable p){return service.list(query,p);}
  @PatchMapping("/{id}") UserResponse update(@PathVariable UUID id,@Valid @RequestBody UpdateUserRequest r,@RequestHeader(value="X-Actor",defaultValue="admin")String actor){return service.update(id,r,actor);}
  @GetMapping("/{id}/photo") ResponseEntity<byte[]> photo(@PathVariable UUID id){var photo=service.photo(id);return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.contentType())).cacheControl(CacheControl.noCache()).body(photo.data());}
  @PutMapping(value="/{id}/photo",consumes={MediaType.IMAGE_PNG_VALUE,MediaType.IMAGE_JPEG_VALUE,"image/webp"}) @ResponseStatus(HttpStatus.NO_CONTENT) void photo(@PathVariable UUID id,@RequestBody byte[] data,@RequestHeader(HttpHeaders.CONTENT_TYPE)String contentType,@RequestHeader(value="X-Actor",defaultValue="admin")String actor){service.updatePhoto(id,data,contentType,actor);}
  @DeleteMapping("/{id}/photo") @ResponseStatus(HttpStatus.NO_CONTENT) void removePhoto(@PathVariable UUID id,@RequestHeader(value="X-Actor",defaultValue="admin")String actor){service.removePhoto(id,actor);}
  @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(@PathVariable UUID id,@AuthenticationPrincipal Jwt caller){var source=caller.getClaimAsString("application_code");service.delete(id,caller.getSubject(),source==null?"userHub":source);}
}
