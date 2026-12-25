package dev.orderflow;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Entity
class Member {

  @Id
  UUID id;

  UUID space;
  String name, email, hash, role;

  protected Member() {}

  Member(UUID space, String name, String email, String hash, String role) {
    id = UUID.randomUUID();
    this.space = space;
    this.name = name;
    this.email = email;
    this.hash = hash;
    this.role = role;
  }

  boolean customer() {
    return role.equals("CUSTOMER");
  }
}

@Entity
class Product {

  @Id
  UUID id;

  UUID space;
  String sku, name, category, description;
  BigDecimal price;
  int units, threshold, photo;
  boolean listed;

  @Version
  Long revision;

  protected Product() {}

  Product(UUID space, Api.Item item) {
    id = UUID.randomUUID();
    this.space = space;
    update(item);
  }

  void update(Api.Item item) {
    sku = item.sku().toUpperCase(Locale.ROOT);
    name = item.name().strip();
    category = item.category().strip();
    description = item.description().strip();
    price = item.price();
    threshold = item.threshold();
    photo = item.photo();
    listed = item.listed();
  }
}

@Entity
class Customer {

  @Id
  UUID id;

  UUID space;
  String name, email, address;

  @Version
  Long revision;

  protected Customer() {}

  Customer(UUID space, String name, String email, String address) {
    id = UUID.randomUUID();
    this.space = space;
    this.name = name;
    this.email = email;
    this.address = address;
  }
}

@Entity
class Sale {

  @Id
  UUID id;

  UUID space, ownerId, customerId, requestId;
  long ref;
  String requestBody, buyer, address, email, status, payment;
  BigDecimal total;
  Instant placed;

  @ElementCollection
  @CollectionTable(
    name = "sale_item",
    joinColumns = @JoinColumn(name = "sale_id")
  )
  List<SaleItem> items = new ArrayList<>();

  protected Sale() {}

  Sale(
    long ref,
    Member actor,
    Customer c,
    UUID requestId,
    String payload,
    String buyer,
    String address,
    Instant now
  ) {
    id = UUID.randomUUID();
    space = actor.space;
    ownerId = actor.id;
    customerId = c.id;
    this.ref = ref;
    this.requestId = requestId;
    requestBody = payload;
    this.buyer = buyer;
    this.address = address;
    email = c.email;
    status = "PAID";
    payment = "CAPTURED";
    placed = now;
    total = BigDecimal.ZERO;
  }

  void add(Product product, int quantity) {
    items.add(new SaleItem(product, quantity));
    total = total.add(product.price.multiply(BigDecimal.valueOf(quantity)));
  }
}

@Embeddable
class SaleItem {

  UUID productId;
  String name;
  int photo, quantity;
  BigDecimal price;

  protected SaleItem() {}

  SaleItem(Product p, int quantity) {
    productId = p.id;
    name = p.name;
    price = p.price;
    photo = p.photo;
    this.quantity = quantity;
  }
}

@Entity
class ShopEvent {

  @Id
  UUID id;

  UUID space, actor, saleId, productId;
  String kind, detail;
  int delta;
  Instant happened;

  protected ShopEvent() {}

  ShopEvent(
    Member who,
    UUID sale,
    UUID product,
    String kind,
    String detail,
    int delta,
    Instant time
  ) {
    id = UUID.randomUUID();
    space = who.space;
    actor = who.id;
    saleId = sale;
    productId = product;
    this.kind = kind;
    this.detail = detail;
    this.delta = delta;
    happened = time;
  }
}
