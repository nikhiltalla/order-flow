import { test } from "node:test";
import assert from "node:assert/strict";
import { stats, selection, cancelable, sum } from "../src/domain.js";
test("category, query, stock and publication work together", () => {
  const rows = [
    {
      listed: true,
      name: "Side table",
      price: 30,
      category: "Tables",
      units: 1,
    },
    { listed: false, name: "Table", category: "Tables", price: 44, units: 1 },
    {
      listed: true,
      name: "Side table",
      category: "Tables",
      price: 35,
      units: 0,
    },
  ];
  assert.deepEqual(selection(rows, "SIDE", "Tables", "stock"), [rows[0]]);
  assert.deepEqual(selection(rows, "", "Tables", "high"), [rows[2], rows[0]]);
});
test("totals keep cents", () =>
  assert.equal(
    sum([
      { price: 0.1, quantity: 2 },
      { price: 0.2, quantity: 1 },
    ]),
    0.4,
  ));
test("only pre-dispatch orders allow cancellations", () => {
  for (const status of ["CANCELLED", "SHIPPED", "DELIVERED"])
    assert.equal(cancelable({ status }), false);
  assert.ok(cancelable({ status: "PACKING" }));
});
test("sales ignore refunded and out of range orders", () => {
  const now = new Date(2026, 8, 10, 15);
  const order = {
    placed: now,
    total: 130,
    payment: "CAPTURED",
    items: [{ name: "Desk", productId: 5, price: 65, quantity: 2 }],
  };
  const data = stats(
    [
      order,
      { ...order, payment: "REFUNDED" },
      { ...order, placed: new Date(2026, 8, 3) },
    ],
    7,
    now,
  );
  assert.equal(data.total, 130);
  assert.equal(data.count, 1);
  assert.equal(data.best[0].qty, 2);
  assert.equal(data.dates[6].cents, 13000);
});
