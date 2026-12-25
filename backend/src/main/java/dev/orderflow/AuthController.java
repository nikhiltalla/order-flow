package dev.orderflow;

import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class AuthController {

  private final Identity accounts;
  private final HttpSessionSecurityContextRepository sessions;

  AuthController(Identity a, HttpSessionSecurityContextRepository sessions) {
    accounts = a;
    this.sessions = sessions;
  }

  @GetMapping("/session")
  Map<String, Object> session(CsrfToken token, Principal p) {
    return Map.of(
      "authenticated",
      p != null,
      "csrf",
      token.getToken(),
      "demo",
      accounts.demoEnabled()
    );
  }

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  void register(
    @RequestBody @Valid Api.Signup body,
    HttpServletRequest req,
    HttpServletResponse res
  ) {
    signIn(accounts.signup(body, "CUSTOMER"), req, res);
  }

  @PostMapping("/admin/staff")
  @ResponseStatus(HttpStatus.CREATED)
  void staff(@RequestBody @Valid Api.Signup body, Principal p) {
    if (!accounts.isPublic(UUID.fromString(p.getName()))) throw new Problem(
      403,
      "Staff invitations are disabled for demo accounts."
    );
    accounts.signup(body, "STAFF");
  }

  @PostMapping("/login")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void login(
    @RequestBody @Valid Api.Login body,
    HttpServletRequest req,
    HttpServletResponse res
  ) {
    signIn(accounts.login(body), req, res);
  }

  @PostMapping("/demo")
  @ResponseStatus(HttpStatus.CREATED)
  void demo(
    @RequestBody @Valid Api.Demo body,
    Principal p,
    HttpServletRequest req,
    HttpServletResponse res
  ) {
    signIn(
      accounts.demo(
        p == null ? null : UUID.fromString(p.getName()),
        body.role()
      ),
      req,
      res
    );
  }

  private void signIn(
    Member m,
    HttpServletRequest req,
    HttpServletResponse res
  ) {
    if (req.getSession(false) != null) req.getSession().invalidate();
    var context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(
      UsernamePasswordAuthenticationToken.authenticated(
        m.id.toString(),
        null,
        List.of(new SimpleGrantedAuthority("ROLE_" + m.role))
      )
    );
    SecurityContextHolder.setContext(context);
    sessions.saveContext(context, req, res);
  }
}
