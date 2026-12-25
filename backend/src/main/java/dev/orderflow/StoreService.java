package dev.orderflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@Transactional
class StoreService {

  final Products products;
  final Customers customers;
  final Sales sales;
  final Members members;
  final Events events;
  final ObjectMapper json;

  StoreService(
    Products p,
    Customers c,
    Sales s,
    Members m,
    Events e,
    ObjectMapper json
  ) {
    products = p;
    customers = c;
    sales = s;
    members = m;
    events = e;
    this.json = json;
  }

  private Member user(UUID id) {
    return members
      .findById(id)
      .orElseThrow(() -> new Problem(401, "Sign in again."));
  }

  private Problem missing() {
    return new Problem(404, "Record not found.");
  }

  private void log(
    Member actor,
    Sale sale,
    Product product,
    String kind,
    String detail,
    int delta
  ) {
    events.save(
      new ShopEvent(
        actor,
        sale == null ? null : sale.id,
        product == null ? null : product.id,
        kind,
        detail,
        delta,
        Instant.now()
      )
    );
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  Api.Snapshot snapshot(UUID id) {
    Member u = id == null ? null : user(id);
    UUID space = u == null ? Identity.PUBLIC : u.space;
    boolean ops = u != null && !u.customer();
    var shop = products
      .findBySpaceOrderBySku(space)
      .stream()
      .filter(p -> ops || p.listed)
      .map(Api.Stock::of)
      .toList();
    var orders =
      u == null
        ? List.<Sale>of()
        : ops
          ? sales.findBySpaceOrderByPlacedDesc(space)
          : sales.findByOwnerIdOrderByPlacedDesc(id);
    return new Api.Snapshot(
      u == null ? null : Api.User.of(u),
      shop,
      orders.stream().map(Api.Order::of).toList(),
      ops
        ? customers
            .findBySpaceOrderByName(space)
            .stream()
            .map(Api.Person::of)
            .toList()
        : List.of(),
      ops
        ? events
            .findTop150BySpaceOrderByHappenedDesc(space)
            .stream()
            .map(Api.Log::of)
            .toList()
        : List.of()
    );
  }

  private void checkVersion(Long actual, Long given) {
    if (!Objects.equals(actual, given)) throw new Problem(
      409,
      "This record changed. Refresh and try again."
    );
  }

  private Product locked(Member actor, UUID id) {
    return products
      .lock(actor.space, List.of(id))
      .stream()
      .findFirst()
      .orElseThrow(this::missing);
  }

  Api.Stock item(UUID uid, UUID id, Api.Item input) {
    var actor = user(uid);
    Product p;
    if (id == null) p = new Product(actor.space, input);
    else {
      p = locked(actor, id);
      checkVersion(p.revision, input.revision());
      p.update(input);
    }
    p = products.saveAndFlush(p);
    log(
      actor,
      null,
      p,
      id == null ? "CREATED" : "EDITED",
      p.name + " · " + p.sku,
      0
    );
    return Api.Stock.of(p);
  }

  Api.Stock adjust(UUID uid, UUID id, Api.Adjustment a) {
    var actor = user(uid);
    Product p = locked(actor, id);
    checkVersion(p.revision, a.revision());
    if (
      a.delta() == 0 || p.units + a.delta() < 0 || p.units + a.delta() > 1000000
    ) throw new Problem(
      422,
      "Enter a nonzero change leaving between 0 and 1,000,000 units."
    );
    p.units += a.delta();
    products.flush();
    log(actor, null, p, "ADJUSTED", p.name + " · " + a.reason(), a.delta());
    return Api.Stock.of(p);
  }

  Api.Person customer(UUID uid, UUID id, Api.Buyer c) {
    var actor = user(uid);
    var email = Identity.normalize(c.email());
    var customer =
      id == null
        ? new Customer(actor.space, c.name(), email, c.address())
        : customers
            .findById(id)
            .filter(x -> x.space.equals(actor.space))
            .orElseThrow(this::missing);
    if (id != null) {
      checkVersion(customer.revision, c.revision());
      customer.name = c.name();
      customer.address = c.address();
      customer.email = email;
    }
    customer = customers.saveAndFlush(customer);
    log(actor, null, null, "CUSTOMER", customer.name + " · contact saved", 0);
    return Api.Person.of(customer);
  }

  private String encode(Api.Checkout request) {
    try {
      return json.writeValueAsString(request);
    } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
      throw new Problem(400, "Invalid request.");
    }
  }

  Api.Order checkout(UUID uid, Api.Checkout body) {
    // Serializing requests per shopper also closes the double-submit race.
    Member buyer = members.lock(uid).orElseThrow(this::missing);
    if (!buyer.customer()) throw new Problem(
      403,
      "A customer account is required."
    );
    String payload = encode(body);
    var existing = sales.findByOwnerIdAndRequestId(uid, body.requestId());
    if (existing.isPresent()) {
      if (!payload.equals(existing.get().requestBody)) throw new Problem(
        409,
        "Payment reference reused for a different order."
      );
      return Api.Order.of(existing.get());
    }
    var lines = new HashMap<UUID, Api.Line>();
    for (var line : body.items())
      if (lines.put(line.productId(), line) != null) throw new Problem(
        400,
        "Combine duplicate items."
      );
    var stock = products.lock(buyer.space, lines.keySet());
    if (stock.size() != lines.size()) throw missing();
    var c = customers
      .findBySpaceAndEmail(buyer.space, buyer.email)
      .orElseGet(() ->
        new Customer(buyer.space, body.name(), buyer.email, body.address())
      );
    c.name = body.name();
    c.address = body.address();
    c = customers.save(c);
    var sale = new Sale(
      sales.nextRef(),
      buyer,
      c,
      body.requestId(),
      payload,
      body.name(),
      body.address(),
      Instant.now()
    );
    for (Product p : stock) {
      var line = lines.get(p.id);
      if (!p.listed || p.units < line.quantity()) throw new Problem(
        409,
        p.name + " is unavailable in that quantity. Refresh your bag."
      );
      if (p.price.compareTo(line.price()) != 0) throw new Problem(
        409,
        "Price changed for " + p.name + ". Refresh and review the new total."
      );
      p.units -= line.quantity();
      sale.add(p, line.quantity());
    }
    // A decline after stock mutation must roll back every item and the customer update.
    if (body.payment().equals("DECLINE")) throw new Problem(
      422,
      "Simulated card declined. No stock or funds were taken."
    );
    sale = sales.saveAndFlush(sale);
    for (Product p : stock)
      log(
        buyer,
        sale,
        p,
        "SOLD",
        p.name + " · #" + sale.ref,
        -lines.get(p.id).quantity()
      );
    log(buyer, sale, null, "PAID", "Payment approved · #" + sale.ref, 0);
    return Api.Order.of(sale);
  }

  private Sale accessible(Member actor, Sale sale) {
    if (
      !actor.space.equals(sale.space) ||
      (actor.customer() && !actor.id.equals(sale.ownerId))
    ) throw missing();
    return sale;
  }

  List<Api.Log> history(UUID uid, UUID id) {
    accessible(user(uid), sales.findById(id).orElseThrow(this::missing));
    return events
      .findBySaleIdOrderByHappened(id)
      .stream()
      .filter(e -> e.productId == null)
      .map(Api.Log::of)
      .toList();
  }

  Api.Order transition(UUID uid, UUID id, String target) {
    var actor = user(uid);
    var sale = accessible(
      actor,
      sales.lock(actor.space, id).orElseThrow(this::missing)
    );
    if (actor.customer() && !target.equals("CANCELLED")) throw new Problem(
      403,
      "Staff access required."
    );
    if (target.equals("CANCELLED")) {
      if (!Set.of("PAID", "PACKING").contains(sale.status)) throw new Problem(
        409,
        "Only paid or packing orders can be cancelled."
      );
      var quantities = new HashMap<UUID, Integer>();
      for (var i : sale.items) quantities.put(i.productId, i.quantity);
      var stock = products.lock(actor.space, quantities.keySet());
      if (stock.size() != quantities.size()) throw missing();
      for (var p : stock) {
        int q = quantities.get(p.id);
        p.units += q;
        log(actor, sale, p, "RESTORED", p.name + " · #" + sale.ref, q);
      }
      sale.payment = "REFUNDED";
    } else {
      var steps = Map.of(
        "PAID",
        "PACKING",
        "PACKING",
        "SHIPPED",
        "SHIPPED",
        "DELIVERED"
      );
      if (!target.equals(steps.get(sale.status))) throw new Problem(
        409,
        "Order status has changed or the transition is invalid."
      );
    }
    sale.status = target;
    log(
      actor,
      sale,
      null,
      target,
      (target.equals("CANCELLED") ? "Refund issued" : "Status updated") +
        " · #" +
        sale.ref,
      0
    );
    return Api.Order.of(sale);
  }
}
