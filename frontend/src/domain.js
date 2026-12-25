export const money = (n) =>
  Number(n).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2,
  });
export const stamp = (n) =>
  new Date(n).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const day = (n) =>
  new Date(n).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const title = (s) => s[0] + s.slice(1).toLowerCase();
export const nextStep = {
  PAID: "PACKING",
  PACKING: "SHIPPED",
  SHIPPED: "DELIVERED",
};
export const cancelable = (o) => ["PAID", "PACKING"].includes(o.status);
export const sum = (lines) =>
  lines.reduce(
    (total, i) => total + Math.round(i.price * 100) * i.quantity,
    0,
  ) / 100;
export function selection(products, q, cat, sort) {
  const result = products.filter(
    (p) =>
      p.listed &&
      (!cat || p.category === cat) &&
      [p.name, p.category, p.sku, p.description]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  if (sort === "low") result.sort((a, b) => a.price - b.price);
  if (sort === "high") result.sort((a, b) => b.price - a.price);
  if (sort === "stock") return result.filter((p) => p.units);
  return result;
}
export function stats(orders, days, now = new Date()) {
  const dates = Array.from({ length: days }, (_, i) => {
    let d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - days + 1 + i);
    return { date: d, cents: 0 };
  });
  let count = 0,
    cents = 0,
    units = 0;
  const items = {};
  for (const order of orders) {
    const when = new Date(order.placed);
    if (when < dates[0].date || when > now || order.payment !== "CAPTURED")
      continue;
    const value = Math.round(order.total * 100);
    count++;
    cents += value;
    dates.findLast((d) => d.date <= when).cents += value;
    for (const i of order.items) {
      units += i.quantity;
      const row = (items[i.productId] ??= {
        name: i.name,
        photo: i.photo,
        qty: 0,
        cents: 0,
      });
      row.qty += i.quantity;
      row.cents += Math.round(i.price * 100) * i.quantity;
    }
  }
  return {
    dates,
    count,
    units,
    total: cents / 100,
    average: count ? cents / count / 100 : 0,
    best: Object.values(items).sort((a, b) => b.cents - a.cents),
  };
}
