package com.userhub.application;
import jakarta.validation.Valid; import lombok.RequiredArgsConstructor; import org.springframework.http.*; import org.springframework.web.bind.annotation.*; import java.util.*;
@RestController @RequestMapping("/api/v1/admin/applications") @RequiredArgsConstructor public class ApplicationAdminController {
 private final ApplicationAdminService service;
 @GetMapping List<ApplicationAdminService.Response> list(){return service.list();}
 @PostMapping ResponseEntity<ApplicationAdminService.CredentialResponse> create(@Valid @RequestBody ApplicationAdminService.CreateRequest r){return ResponseEntity.status(201).body(service.create(r));}
 @PatchMapping("/{id}") ApplicationAdminService.Response update(@PathVariable UUID id,@Valid @RequestBody ApplicationAdminService.UpdateRequest r){return service.update(id,r);}
 @PostMapping("/{id}/credentials/rotate") ApplicationAdminService.CredentialResponse rotate(@PathVariable UUID id){return service.rotate(id);}
 @PostMapping("/{id}/revoke") ApplicationAdminService.Response revoke(@PathVariable UUID id){return service.revoke(id);}
 @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(@PathVariable UUID id,@RequestHeader(value="X-Actor",defaultValue="admin")String actor){service.delete(id,actor);}
}
