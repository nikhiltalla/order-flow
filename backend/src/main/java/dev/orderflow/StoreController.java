package dev.orderflow;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class StoreController {

  final StoreService store;

  StoreController(StoreService s) {
    store = s;
  }

  UUID user(Principal p) {
    return UUID.fromString(p.getName());
  }

  @GetMapping("/shop")
  Api.Snapshot shop(Principal p) {
    return store.snapshot(p == null ? null : user(p));
  }

  @PostMapping("/checkout")
  Api.Order checkout(Principal p, @RequestBody @Valid Api.Checkout request) {
    return store.checkout(user(p), request);
  }

  @GetMapping("/orders/{id}/events")
  List<Api.Log> history(Principal p, @PathVariable UUID id) {
    return store.history(user(p), id);
  }

  @PatchMapping("/orders/{id}")
  Api.Order status(
    Principal p,
    @PathVariable UUID id,
    @Valid @RequestBody Api.Step step
  ) {
    return store.transition(user(p), id, step.status());
  }

  @PostMapping("/admin/products")
  @ResponseStatus(HttpStatus.CREATED)
  Api.Stock create(Principal p, @Valid @RequestBody Api.Item item) {
    return store.item(user(p), null, item);
  }

  @PutMapping("/admin/products/{id}")
  Api.Stock edit(
    Principal p,
    @PathVariable UUID id,
    @Valid @RequestBody Api.Item item
  ) {
    return store.item(user(p), id, item);
  }

  @PostMapping("/ops/products/{id}/adjust")
  Api.Stock adjust(
    Principal p,
    @PathVariable UUID id,
    @Valid @RequestBody Api.Adjustment body
  ) {
    return store.adjust(user(p), id, body);
  }

  @PostMapping("/ops/customers")
  @ResponseStatus(HttpStatus.CREATED)
  Api.Person add(Principal p, @Valid @RequestBody Api.Buyer body) {
    return store.customer(user(p), null, body);
  }

  @PutMapping("/ops/customers/{id}")
  Api.Person edit(
    Principal p,
    @PathVariable UUID id,
    @Valid @RequestBody Api.Buyer body
  ) {
    return store.customer(user(p), id, body);
  }
}
