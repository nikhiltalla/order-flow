package dev.orderflow;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class Fixtures {

  final Members members;
  final Products products;
  final Customers customers;
  final Sales sales;
  final Events events;

  Fixtures(Members m, Products p, Customers c, Sales s, Events e) {
    members = m;
    products = p;
    customers = c;
    sales = s;
    events = e;
  }

  void initial() {
    if (!products.existsBySpace(Identity.PUBLIC)) catalog(Identity.PUBLIC);
  }

  private List<Product> catalog(UUID space) {
    String[][] source = {
      {
        "Luma Table Lamp",
        "Lighting",
        "148",
        "18",
        "A glossy poppy dome casts a warm pool of light. Powder-coated steel with a braided cord. 13 in tall.",
      },
      {
        "Cove Dining Chair",
        "Seating",
        "345",
        "4",
        "A curved oak back wraps around a handwoven paper cord seat. 30 in tall.",
      },
      {
        "Orbit Vase",
        "Objects",
        "86",
        "24",
        "A single continuous curve in ivory glazed stoneware. Made for a stem or two. 11 in tall.",
      },
      {
        "Mesa Coffee Table",
        "Tables",
        "580",
        "7",
        "A round walnut top balanced on three sculptural legs. 36 in across.",
      },
      {
        "Halo Floor Light",
        "Lighting",
        "196",
        "12",
        "Pleated paper filters light over a slender black steel tripod. 42 in tall.",
      },
      {
        "Moss Lounge Chair",
        "Seating",
        "890",
        "3",
        "A low, rounded silhouette in olive bouclé. Deep cushions and a solid hardwood frame. 34 in wide.",
      },
      {
        "Flute Footed Bowl",
        "Objects",
        "92",
        "15",
        "A scalloped pedestal bowl in a deep green satin glaze. 12 in across.",
      },
      {
        "Fold Side Table",
        "Tables",
        "265",
        "9",
        "Brushed aluminum bends in a single continuous line. 18 in tall.",
      },
      {
        "Sienna Cushion",
        "Textiles",
        "64",
        "21",
        "A soft corduroy cushion in warm ochre. Removable cotton cover and insert. 20 × 14 in.",
      },
    };
    var list = new ArrayList<Product>();
    for (int i = 0; i < source.length; i++) {
      var r = source[i];
      var p = new Product(
        space,
        new Api.Item(
          "OF-10" + (i + 1),
          r[0],
          r[1],
          r[4],
          new BigDecimal(r[2]),
          5,
          i,
          true,
          null
        )
      );
      p.units = Integer.parseInt(r[3]);
      list.add(products.save(p));
    }
    return list;
  }

  UUID demo() {
    UUID space = UUID.randomUUID();
    var shop = catalog(space);
    Member buyer = null,
      staff = null;
    for (String role : List.of("ADMIN", "STAFF", "CUSTOMER")) {
      var actor = members.save(
        new Member(
          space,
          switch (role) {
            case "ADMIN" -> "Morgan Lee";
            case "STAFF" -> "Sam Hall";
            default -> "Avery Chen";
          },
          role.toLowerCase(Locale.ROOT) +
            space.toString().substring(0, 12) +
            "@demo.invalid",
          null,
          role
        )
      );
      if (actor.customer()) buyer = actor;
      else if (role.equals("STAFF")) staff = actor;
    }
    var book = new ArrayList<Customer>();
    for (String name : List.of(
      "Avery Chen",
      "Noah Stone",
      "Imani Reed",
      "Sofia Cruz",
      "Elliot Kim",
      "Lena Hart",
      "Jamie Fox",
      "Aria Moss"
    )) {
      int i = book.size();
      String email =
        i == 0
          ? buyer.email
          : name.split(" ")[0].toLowerCase(Locale.ROOT) + "@example.com";
      book.add(
        customers.save(
          new Customer(
            space,
            name,
            email,
            121 + i * 7 + " Cedar Lane, Portland, OR 97205"
          )
        )
      );
    }
    Instant now = Instant.now();
    for (int i = 0; i < 36; i++) {
      var c = book.get((i * 3 + 1) % book.size());
      var order = new Sale(
        sales.nextRef(),
        c.email.equals(buyer.email) ? buyer : staff,
        c,
        UUID.randomUUID(),
        "fixture",
        c.name,
        c.address,
        now.minus(Duration.ofHours((35 - i) * 19L + 1))
      );
      order.add(shop.get(i % 9), 1 + (i % 2));
      if (i % 3 == 0) order.add(shop.get((i + 2) % 9), 1);
      int phase = i >= 34 ? 0 : i >= 31 ? 1 : i >= 28 ? 2 : 3;
      boolean cancel = i % 11 == 3;
      order.status = cancel
        ? "CANCELLED"
        : List.of("PAID", "PACKING", "SHIPPED", "DELIVERED").get(phase);
      if (cancel) order.payment = "REFUNDED";
      order = sales.save(order);
      List<String> timeline = cancel
        ? List.of("PAID", "CANCELLED")
        : List.of("PAID", "PACKING", "SHIPPED", "DELIVERED").subList(
            0,
            phase + 1
          );
      for (int k = 0; k < timeline.size(); k++) events.save(
        new ShopEvent(
          staff,
          order.id,
          null,
          timeline.get(k),
          "Imported order #" + order.ref,
          0,
          order.placed.plus(Duration.ofHours(4L * k))
        )
      );
    }
    return space;
  }
}
