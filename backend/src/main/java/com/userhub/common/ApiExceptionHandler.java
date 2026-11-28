package com.userhub.common;
import jakarta.servlet.http.HttpServletRequest; import org.slf4j.MDC; import org.springframework.http.*; import org.springframework.web.bind.MethodArgumentNotValidException; import org.springframework.web.bind.annotation.*;
import java.time.Instant;
@RestControllerAdvice public class ApiExceptionHandler {
  public record ErrorResponse(Instant timestamp,int status,String errorCode,String message,String correlationId){}
  @ExceptionHandler(ApiException.class) ResponseEntity<ErrorResponse> api(ApiException e){ return ResponseEntity.status(e.status()).body(new ErrorResponse(Instant.now(),e.status().value(),e.errorCode(),e.getMessage(),MDC.get("correlationId"))); }
  @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<ErrorResponse> validation(){ return ResponseEntity.badRequest().body(new ErrorResponse(Instant.now(),400,"USER_VALIDATION_FAILED","The supplied information is invalid.",MDC.get("correlationId"))); }
}
