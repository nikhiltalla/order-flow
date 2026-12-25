package dev.orderflow;

import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class Identity {

  static final UUID PUBLIC = new UUID(0, 0);
  private final Members members;
  private final PasswordEncoder encoder;
  private final Fixtures fixtures;
  private final String admin, hash, dummy;
  private final boolean demo;

  Identity(
    Members m,
    PasswordEncoder e,
    Fixtures f,
    @Value("${store.admin}") String email,
    @Value("${store.admin-hash}") String hash,
    @Value("${store.demo}") boolean demo
  ) {
    members = m;
    encoder = e;
    fixtures = f;
    this.admin = normalize(email);
    this.hash = hash;
    this.demo = demo;
    dummy = e.encode(UUID.randomUUID().toString());
  }

  boolean isPublic(UUID id) {
    return members.findById(id).orElseThrow().space.equals(PUBLIC);
  }

  boolean demoEnabled() {
    return demo;
  }

  static String normalize(String value) {
    return value.strip().toLowerCase(Locale.ROOT);
  }

  Member signup(Api.Signup s, String role) {
    String address = normalize(s.email());
    if (
      address.endsWith(".invalid") ||
      address.equals(admin) ||
      members.findByEmail(address).isPresent()
    ) throw new Problem(409, "This email is unavailable.");
    if (
      s.password().getBytes(StandardCharsets.UTF_8).length > 72
    ) throw new Problem(400, "Password exceeds 72 bytes.");
    return members.save(
      new Member(
        PUBLIC,
        s.name().strip(),
        address,
        encoder.encode(s.password()),
        role
      )
    );
  }

  Member login(Api.Login login) {
    String email = normalize(login.email());
    Member user = members.findByEmail(email).orElse(null);
    boolean owner =
      !hash.isBlank() && email.equals(admin) && !email.endsWith(".invalid");
    String encoded = owner
      ? hash
      : user != null && user.hash != null
        ? user.hash
        : dummy;
    if (
      login.password().getBytes(StandardCharsets.UTF_8).length <= 72 &&
      encoder.matches(login.password(), encoded)
    ) {
      if (owner && user == null) return members.save(
        new Member(PUBLIC, "Store owner", email, null, "ADMIN")
      );
      if (
        user != null &&
        user.space.equals(PUBLIC) &&
        (owner ? "ADMIN".equals(user.role) : user.hash != null)
      ) return user;
    }
    throw new Problem(401, "Check your email and password.");
  }

  Member demo(UUID active, String role) {
    if (!demo) throw new Problem(403, "Demo access disabled.");
    UUID space =
      active == null ? PUBLIC : members.findById(active).orElseThrow().space;
    if (space.equals(PUBLIC)) space = fixtures.demo();
    return members.findBySpaceAndRole(space, role).orElseThrow();
  }
}
