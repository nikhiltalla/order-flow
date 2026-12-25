package dev.orderflow;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
  properties = { "spring.datasource.url=${TEST_DB_URL}", "store.demo=true" }
)
@AutoConfigureMockMvc
class ShopTest {

  @Autowired
  StoreService service;

  @Autowired
  Identity identity;

  @Autowired
  MockMvc mvc;

  @Autowired
  Products products;

  @Autowired
  Members members;

  @Autowired
  Customers customers;

  Member buyer, admin;
  Api.Stock lamp, chair;

  @BeforeEach
  void init() {
    buyer = identity.demo(null, "CUSTOMER");
    admin = identity.demo(buyer.id, "ADMIN");
    var snap = service.snapshot(buyer.id);
    lamp = snap.products().get(0);
    chair = snap.products().get(1);
  }

  Api.Line line(Api.Stock p, int q) {
    return new Api.Line(p.id(), q, p.price());
  }

  Api.Checkout checkout(String payment, Api.Line... lines) {
    return new Api.Checkout(
      UUID.randomUUID(),
      "Avery",
      "101 Main St",
      payment,
      List.of(lines)
    );
  }

  int stock(Api.Stock p) {
    return products.findById(p.id()).orElseThrow().units;
  }

  @Test
  void priceAndCartValidation() {
    assertThrows(Problem.class, () ->
      service.checkout(
        buyer.id,
        checkout("APPROVE", new Api.Line(lamp.id(), 1, BigDecimal.ONE))
      )
    );
    assertThrows(Problem.class, () ->
      service.checkout(
        buyer.id,
        checkout("APPROVE", line(lamp, 1), line(lamp, 2))
      )
    );
    assertThrows(Problem.class, () ->
      service.checkout(
        buyer.id,
        checkout("APPROVE", line(lamp, 1), line(chair, 30))
      )
    );
    assertEquals(lamp.units(), stock(lamp));
  }

  @Test
  void declineRollsBackCustomerAndProducts() {
    var count = service.snapshot(buyer.id).orders().size();
    assertThrows(Problem.class, () ->
      service.checkout(
        buyer.id,
        checkout("DECLINE", line(lamp, 2), line(chair, 1))
      )
    );
    assertEquals(lamp.units(), stock(lamp));
    assertEquals(chair.units(), stock(chair));
    assertNotEquals(
      "101 Main St",
      customers
        .findBySpaceAndEmail(buyer.space, buyer.email)
        .orElseThrow()
        .address
    );
    assertEquals(count, service.snapshot(buyer.id).orders().size());
  }

  @Test
  void retryAndReturnExactlyOnce() {
    var req = checkout("APPROVE", line(lamp, 2), line(chair, 1));
    var sale = service.checkout(buyer.id, req);
    assertEquals(0, new BigDecimal("641").compareTo(sale.total()));
    assertEquals(sale.id(), service.checkout(buyer.id, req).id());
    assertEquals(lamp.units() - 2, stock(lamp));
    assertThrows(Problem.class, () ->
      service.checkout(
        buyer.id,
        new Api.Checkout(
          req.requestId(),
          "Other",
          req.address(),
          req.payment(),
          req.items()
        )
      )
    );
    assertEquals(
      "REFUNDED",
      service.transition(buyer.id, sale.id(), "CANCELLED").payment()
    );
    assertThrows(Problem.class, () ->
      service.transition(admin.id, sale.id(), "CANCELLED")
    );
    assertEquals(lamp.units(), stock(lamp));
    assertEquals(chair.units(), stock(chair));
    assertEquals(
      List.of("PAID", "CANCELLED"),
      service.history(buyer.id, sale.id()).stream().map(Api.Log::kind).toList()
    );
  }

  @Test
  void concurrentCheckout() throws Exception {
    service.adjust(
      admin.id,
      chair.id(),
      new Api.Adjustment(1 - chair.units(), "Final unit", chair.revision())
    );
    var other = members.save(
      new Member(
        buyer.space,
        "Tester",
        UUID.randomUUID() + "@example.com",
        null,
        "CUSTOMER"
      )
    );
    var gate = new CyclicBarrier(2);
    try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
      List<Future<Boolean>> results = new ArrayList<>();
      for (var actor : List.of(buyer, other))
        results.add(
          pool.submit(() -> {
            gate.await(5, TimeUnit.SECONDS);
            try {
              service.checkout(actor.id, checkout("APPROVE", line(chair, 1)));
              return true;
            } catch (Problem e) {
              assertEquals(409, e.status);
              return false;
            }
          })
        );
      assertNotEquals(
        results.get(0).get(10, TimeUnit.SECONDS),
        results.get(1).get(10, TimeUnit.SECONDS)
      );
    }
    assertEquals(0, stock(chair));
  }

  @Test
  void fulfillment() {
    var sale = service.checkout(buyer.id, checkout("APPROVE", line(lamp, 1)));
    assertThrows(Problem.class, () ->
      service.transition(buyer.id, sale.id(), "PACKING")
    );
    assertThrows(Problem.class, () ->
      service.transition(admin.id, sale.id(), "SHIPPED")
    );
    for (String state : List.of("PACKING", "SHIPPED", "DELIVERED"))
      assertEquals(
        state,
        service.transition(admin.id, sale.id(), state).status()
      );
    assertThrows(Problem.class, () ->
      service.transition(buyer.id, sale.id(), "CANCELLED")
    );
  }

  @Test
  void isolation() {
    var outsider = identity.demo(null, "ADMIN");
    var sale = service.checkout(buyer.id, checkout("APPROVE", line(lamp, 1)));
    assertThrows(Problem.class, () -> service.history(outsider.id, sale.id()));
    assertThrows(Problem.class, () ->
      service.transition(outsider.id, sale.id(), "PACKING")
    );
    assertThrows(Problem.class, () ->
      service.adjust(
        outsider.id,
        lamp.id(),
        new Api.Adjustment(1, "stock", lamp.revision())
      )
    );
    assertTrue(service.snapshot(buyer.id).customers().isEmpty());
    assertTrue(service.snapshot(null).orders().isEmpty());
  }

  @Test
  void changeProtection() {
    var a = new Api.Adjustment(2, "Restock", lamp.revision());
    service.adjust(admin.id, lamp.id(), a);
    assertThrows(Problem.class, () -> service.adjust(admin.id, lamp.id(), a));
    assertEquals(lamp.units() + 2, stock(lamp));
  }

  @Test
  void catalogEditPreservesOrder() {
    var o = service.checkout(buyer.id, checkout("APPROVE", line(lamp, 1)));
    var p = service.snapshot(admin.id).products().getFirst();
    service.item(
      admin.id,
      lamp.id(),
      new Api.Item(
        p.sku(),
        "Revised",
        "Lighting",
        "Updated",
        BigDecimal.TEN,
        5,
        0,
        false,
        p.revision()
      )
    );
    var before = service.snapshot(buyer.id);
    assertEquals(
      o.items().getFirst().name(),
      before.orders().getFirst().items().getFirst().name()
    );
    assertEquals(8, before.products().size());
  }

  private static final String adminMail = UUID.randomUUID() + "@example.com",
    password = UUID.randomUUID().toString();
  private static final String adminHash =
    new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode(
      password
    );

  @org.springframework.test.context.DynamicPropertySource
  static void config(
    org.springframework.test.context.DynamicPropertyRegistry properties
  ) {
    properties.add("store.admin", () -> adminMail);
    properties.add("store.admin-hash", () -> adminHash);
  }

  @Test
  void demoRolesCannotReachLiveStore() {
    var owner = identity.login(new Api.Login(adminMail, password));
    assertEquals("ADMIN", owner.role);
    assertTrue(identity.isPublic(owner.id));
    assertFalse(identity.isPublic(admin.id));
    assertThrows(Problem.class, () ->
      identity.signup(
        new Api.Signup("Attacker", adminMail, password),
        "CUSTOMER"
      )
    );
    assertThrows(Problem.class, () ->
      service.item(
        admin.id,
        service.snapshot(owner.id).products().getFirst().id(),
        new Api.Item("XX", "X", "Home", "Test", BigDecimal.ONE, 1, 1, true, 0L)
      )
    );
  }

  @Test
  void registeredShopperAndStaffWorkflow() {
    String email = UUID.randomUUID() + "@example.com";
    var m = identity.signup(new Api.Signup("Rae", email, password), "CUSTOMER");
    var other = identity.signup(
      new Api.Signup("Jay", UUID.randomUUID() + "@example.com", password),
      "CUSTOMER"
    );
    var staff = identity.signup(
      new Api.Signup("Sam", UUID.randomUUID() + "@example.com", password),
      "STAFF"
    );
    var stock = service.snapshot(m.id).products().getFirst();
    var o = service.checkout(m.id, checkout("APPROVE", line(stock, 1)));
    assertThrows(Problem.class, () -> service.history(other.id, o.id()));
    assertThrows(Problem.class, () ->
      service.transition(other.id, o.id(), "CANCELLED")
    );
    assertEquals(
      "PACKING",
      service.transition(staff.id, o.id(), "PACKING").status()
    );
    service.transition(m.id, o.id(), "CANCELLED");
    assertEquals(stock.units(), stock(stock));
  }

  @Test
  void publicRoutes() throws Exception {
    mvc
      .perform(get("/api/shop"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.products.length()").value(9));
    mvc.perform(post("/api/demo")).andExpect(status().isForbidden());
    mvc
      .perform(get("/api/orders/" + UUID.randomUUID() + "/events"))
      .andExpect(status().isUnauthorized());
  }
}
