package com.userhub.common;
import jakarta.servlet.*; import jakarta.servlet.http.*; import org.slf4j.MDC; import org.springframework.stereotype.Component;
import java.io.IOException; import java.util.UUID;
@Component public class CorrelationIdFilter implements Filter {
  public static final String HEADER="X-Correlation-ID";
  public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain) throws IOException, ServletException {
    var req=(HttpServletRequest)request; var res=(HttpServletResponse)response;
    String id=req.getHeader(HEADER); if(id==null || id.isBlank()) id=UUID.randomUUID().toString();
    MDC.put("correlationId",id); res.setHeader(HEADER,id); try { chain.doFilter(request,response); } finally { MDC.remove("correlationId"); }
  }
}

