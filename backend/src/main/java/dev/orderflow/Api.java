package dev.orderflow;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

final class Api {

  record Signup(
    @NotBlank @Size(max = 80) String name,
    @NotBlank @Email @Size(max = 180) String email,
    @NotBlank @Size(min = 12, max = 72) String password
  ) {}

  record Login(
    @NotBlank @Email @Size(max = 180) String email,
    @NotBlank @Size(max = 72) String password
  ) {}

  record Demo(@NotNull @Pattern(regexp = "CUSTOMER|STAFF|ADMIN") String role) {}

  record Item(
    @NotBlank @Pattern(regexp = "[a-zA-Z0-9-]{2,24}") String sku,
    @NotBlank @Size(max = 80) String name,
    @NotBlank @Size(max = 40) String category,
    @NotBlank @Size(max = 350) String description,
    @NotNull
    @DecimalMin("0.01")
    @Digits(integer = 8, fraction = 2)
    BigDecimal price,
    @NotNull @Min(0) @Max(99999) Integer threshold,
    @NotNull @Min(0) @Max(8) Integer photo,
    @NotNull Boolean listed,
    Long revision
  ) {}

  record Adjustment(
    @NotNull @Min(-100000) @Max(100000) Integer delta,
    @NotBlank @Size(max = 120) String reason,
    @NotNull Long revision
  ) {}

  record Buyer(
    @NotBlank @Size(max = 80) String name,
    @NotBlank @Email @Size(max = 180) String email,
    @NotBlank @Size(max = 240) String address,
    Long revision
  ) {}

  record Line(
    @NotNull UUID productId,
    @NotNull @Min(1) @Max(30) Integer quantity,
    @NotNull @Positive @Digits(integer = 8, fraction = 2) BigDecimal price
  ) {}

  record Checkout(
    @NotNull UUID requestId,
    @NotBlank @Size(max = 80) String name,
    @NotBlank @Size(max = 240) String address,
    @NotNull @Pattern(regexp = "APPROVE|DECLINE") String payment,
    @NotEmpty @Size(max = 30) List<@Valid @NotNull Line> items
  ) {}

  record Step(
    @NotNull
    @Pattern(regexp = "PACKING|SHIPPED|DELIVERED|CANCELLED")
    String status
  ) {}

  record User(UUID id, String name, String email, String role, boolean demo) {
    static User of(Member u) {
      return new User(
        u.id,
        u.name,
        u.email,
        u.role,
        !u.space.equals(Identity.PUBLIC)
      );
    }
  }

  record Stock(
    UUID id,
    String sku,
    String name,
    String category,
    String description,
    BigDecimal price,
    int units,
    int threshold,
    int photo,
    boolean listed,
    Long revision
  ) {
    static Stock of(Product p) {
      return new Stock(
        p.id,
        p.sku,
        p.name,
        p.category,
        p.description,
        p.price,
        p.units,
        p.threshold,
        p.photo,
        p.listed,
        p.revision
      );
    }
  }

  record Person(
    UUID id,
    String name,
    String email,
    String address,
    Long revision
  ) {
    static Person of(Customer c) {
      return new Person(c.id, c.name, c.email, c.address, c.revision);
    }
  }

  record Detail(
    UUID productId,
    String name,
    int photo,
    BigDecimal price,
    int quantity
  ) {}

  record Order(
    UUID id,
    long ref,
    UUID customerId,
    String buyer,
    String email,
    String address,
    BigDecimal total,
    String status,
    String payment,
    Instant placed,
    List<Detail> items
  ) {
    static Order of(Sale s) {
      return new Order(
        s.id,
        s.ref,
        s.customerId,
        s.buyer,
        s.email,
        s.address,
        s.total,
        s.status,
        s.payment,
        s.placed,
        s.items
          .stream()
          .map(i ->
            new Detail(i.productId, i.name, i.photo, i.price, i.quantity)
          )
          .toList()
      );
    }
  }

  record Log(
    UUID id,
    UUID saleId,
    UUID productId,
    String kind,
    String detail,
    int delta,
    Instant time,
    UUID actor
  ) {
    static Log of(ShopEvent e) {
      return new Log(
        e.id,
        e.saleId,
        e.productId,
        e.kind,
        e.detail,
        e.delta,
        e.happened,
        e.actor
      );
    }
  }

  record Snapshot(
    User user,
    List<Stock> products,
    List<Order> orders,
    List<Person> customers,
    List<Log> events
  ) {}
}
