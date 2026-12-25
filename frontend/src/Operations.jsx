import React, { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Users,
  ClipboardList,
  Activity,
  ArrowUpRight,
  RefreshCw,
  ArrowDownRight,
  ChevronRight,
  LogOut,
  Store,
  Plus,
  PenLine,
  Boxes,
  ArrowRightLeft,
  Menu,
  X,
  ShoppingBag,
  ChartNoAxesCombined,
  TriangleAlert,
} from "lucide-react";
import {
  useShop,
  Brand,
  Icon,
  Photo,
  SeeAll,
  SearchField,
  Dialog,
  Field,
  Empty,
  Orders,
} from "./UI";
import { money, stats, day, stamp, title } from "./domain";
const sections = {
  Overview: LayoutDashboard,
  Orders: ShoppingBag,
  Inventory: Boxes,
  Customers: Users,
  "Event log": Activity,
};
export function Operations() {
  const {
    user,
    authenticate,
    go,
    page,
    busy,
    refresh,
    run,
    products,
    orders,
    open,
  } = useShop();
  const [menu, expand] = useState(false);
  const low = products.filter((p) => p.listed && p.units <= p.threshold);
  function switchTo(role) {
    authenticate("demo", { role });
    expand(false);
  }
  return (
    <div className={"ops " + (menu ? "expanded" : "")}>
      <aside>
        <div className="line">
          <Brand />
          <Icon label="Close menu" onClick={() => expand(false)}>
            <X />
          </Icon>
        </div>
        <small>Workspace</small>
        {Object.entries(sections).map(([label, Symbol]) => (
          <button
            className={page === label ? "current" : ""}
            key={label}
            onClick={() => {
              go(label);
              expand(false);
            }}
          >
            <Symbol />
            {label}
            {label === "Inventory" && low.length > 0 && (
              <span>{low.length}</span>
            )}
          </button>
        ))}
        {!user.demo && user.role === "ADMIN" && (
          <button onClick={() => open({ type: "staff" })}>
            <Plus />
            Create staff login
          </button>
        )}
        <div className="sideBottom">
          {user.demo && (
            <>
              <small>Demo roles</small>
              <button onClick={() => switchTo("CUSTOMER")}>
                <Store />
                View storefront
              </button>
              <button
                onClick={() =>
                  switchTo(user.role === "ADMIN" ? "STAFF" : "ADMIN")
                }
              >
                <ArrowRightLeft />
                {user.role === "ADMIN" ? "Staff demo" : "Admin demo"}
              </button>
            </>
          )}
          <button disabled={busy} onClick={() => authenticate("logout", {})}>
            <LogOut />
            Sign out
          </button>
        </div>
      </aside>
      {menu && (
        <button
          className="shade"
          aria-label="Dismiss menu"
          onClick={() => expand(false)}
        />
      )}
      <main>
        <header className="line">
          <Icon label="Open menu" onClick={() => expand(true)}>
            <Menu />
          </Icon>
          <span className="crumb">
            Studio shop <ChevronRight /> <b>{page}</b>
          </span>
          <div className="line">
            <Icon
              label="Refresh store"
              disabled={busy}
              onClick={() => run(refresh)}
            >
              <RefreshCw />
            </Icon>
            <span className="initials">
              {user.name
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <b>{user.name}</b>
              <small>
                {title(user.role)}
                {user.demo ? " · Demo" : ""}
              </small>
            </div>
          </div>
        </header>
        <div className="desk">
          {page === "Overview" ? (
            <Overview low={low} />
          ) : page === "Inventory" ? (
            <Inventory />
          ) : page === "Customers" ? (
            <Customers />
          ) : page === "Orders" ? (
            <OrderBook orders={orders} />
          ) : (
            <Feed />
          )}
        </div>
      </main>
    </div>
  );
}
function Overview({ low }) {
  const { orders, go, open } = useShop();
  const [days, range] = useState(30);
  const s = stats(orders, days);
  return (
    <>
      <div className="line deskTitle">
        <h1>Overview</h1>
        <select
          aria-label="Sales period"
          value={days}
          onChange={(e) => range(Number(e.target.value))}
        >
          {[7, 14, 30].map((n) => (
            <option value={n} key={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="metrics">
        {[
          [ChartNoAxesCombined, "Net sales", money(s.total)],
          [ShoppingBag, "Paid orders", s.count],
          [Package, "Units sold", s.units],
          [ClipboardList, "Average order", money(s.average)],
        ].map(([I, k, v]) => (
          <section key={k}>
            <span>
              <I />
              {k}
            </span>
            <strong>{v}</strong>
          </section>
        ))}
      </div>
      <div className="overview">
        <div className="stack">
          <section>
            <div className="line">
              <h3>Sales trend</h3>
              <small>USD · Daily</small>
            </div>
            <Chart points={s.dates} />
          </section>
          <section>
            <div className="line">
              <h3>Recent orders</h3>
              <SeeAll page="Orders" />
            </div>
            <Orders ops list={orders.slice(0, 5)} />
          </section>
        </div>
        <div className="stack">
          <section>
            <div className="line">
              <h3>Top products</h3>
              <SeeAll page="Inventory" />
            </div>
            {!s.best.length && <Empty>No sales in this period.</Empty>}
            {s.best.slice(0, 4).map((i, index) => (
              <div key={index} className="summaryLine">
                <Photo p={i} />
                <div>
                  <b>{i.name}</b>
                  <small>{i.qty} sold</small>
                </div>
                <b>{money(i.cents / 100)}</b>
              </div>
            ))}
          </section>
          <section>
            <div className="line">
              <h3>Low stock</h3>
              <span className="badge">{low.length} items</span>
            </div>
            {low.length ? (
              low.map((p) => (
                <button
                  key={p.id}
                  className="summaryLine"
                  onClick={() => open({ type: "stock", p })}
                >
                  <Photo p={p} />
                  <div>
                    <b>{p.name}</b>
                    <small className="danger">{p.units} remaining</small>
                  </div>
                  <ChevronRight />
                </button>
              ))
            ) : (
              <Empty>All listed items are above threshold.</Empty>
            )}
          </section>
          <button className="secondary" onClick={() => go("Event log")}>
            Review event log <ArrowUpRight />
          </button>
        </div>
      </div>
    </>
  );
}
function Chart({ points }) {
  const [hover, pick] = useState(null);
  const max =
    Math.ceil(Math.max(100, ...points.map((p) => p.cents)) / 40000) * 400;
  const x = (i) => (i * 600) / (points.length - 1),
    y = (i) => 180 - (points[i].cents * 1.8) / max;
  let path = "M0 " + y(0);
  for (let i = 1; i < points.length; i++) {
    const mid = (x(i - 1) + x(i)) / 2;
    path +=
      " C " +
      mid +
      " " +
      y(i - 1) +
      " " +
      mid +
      " " +
      y(i) +
      " " +
      x(i) +
      " " +
      y(i);
  }
  const current = points[hover];
  return (
    <div className="chart" onMouseLeave={() => pick(null)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div className="gridline" key={i} style={{ top: i * 25 + "%" }}>
          <small>{money((max * (4 - i)) / 4)}</small>
        </div>
      ))}
      <svg
        aria-label="Daily sales"
        viewBox="0 0 600 180"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="sales" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fe7435" stopOpacity=".32" />
            <stop offset="100%" stopColor="#fe7435" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <path d={path + " L600 180H0Z"} fill="url(#sales)" />
        <path
          d={path}
          stroke="#e75522"
          strokeWidth="3"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {points.map((p, i) => (
        <button
          key={i}
          aria-label={day(p.date) + " " + money(p.cents / 100)}
          onFocus={() => pick(i)}
          onClick={() => pick(i)}
          onBlur={() => pick(null)}
          onMouseEnter={() => pick(i)}
          style={{ left: x(i) / 6 + "%", width: 100 / points.length + "%" }}
        />
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((k) => (
        <small key={k} style={{ left: k * 100 + "%" }}>
          {day(points[Math.round(k * (points.length - 1))].date)}
        </small>
      ))}
      {current && (
        <span style={{ left: Math.max(15, Math.min(85, x(hover) / 6)) + "%" }}>
          {day(current.date)} · {money(current.cents / 100)}
        </span>
      )}
    </div>
  );
}
function OrderBook({ orders }) {
  const [q, set] = useState(""),
    [filter, choose] = useState("");
  const rows = orders.filter(
    (o) =>
      (!filter || o.status === filter) &&
      ("#" + o.ref + " " + o.buyer + " " + o.email)
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="line deskTitle">
        <h1>Orders</h1>
        <select
          aria-label="Order status"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All statuses</option>
          {["PAID", "PACKING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
            <option value={s} key={s}>
              {title(s)}
            </option>
          ))}
        </select>
      </div>
      <section>
        <SearchField placeholder="Search orders" q={q} set={set} />
        <Orders list={rows} ops />
      </section>
    </>
  );
}
function Inventory() {
  const { products, user, open } = useShop();
  const [q, set] = useState(""),
    [mode, filter] = useState("All");
  const admin = user.role === "ADMIN";
  const list = products.filter(
    (p) =>
      (mode === "All" ||
        (mode === "Low stock" ? p.units <= p.threshold : !p.listed)) &&
      [p.name, p.sku, p.category]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="line deskTitle">
        <h1>Inventory</h1>
        {admin && (
          <button className="primary" onClick={() => open({ type: "item" })}>
            <Plus />
            New product
          </button>
        )}
      </div>
      <section>
        <div className="toolrow">
          <SearchField q={q} set={set} placeholder="Search inventory" />
          <select
            value={mode}
            aria-label="Inventory filter"
            onChange={(e) => filter(e.target.value)}
          >
            {["All", "Low stock", "Hidden"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {!list.length && <Empty>No matching products.</Empty>}
        {list.map((p) => (
          <div key={p.id} className="stockline">
            <Photo p={p} />
            <div>
              <b>{p.name}</b>
              <small>
                {p.sku} · {p.category}
                {!p.listed && " · Hidden"}
              </small>
            </div>
            <b>{money(p.price)}</b>
            <span className={p.units <= p.threshold ? "danger" : ""}>
              {p.units} in stock<small>Alert at {p.threshold}</small>
            </span>
            <div className="buttons">
              <button
                className="secondary"
                onClick={() => open({ type: "stock", p })}
              >
                Adjust
              </button>
              {admin && (
                <Icon
                  label={"Edit " + p.name}
                  onClick={() => open({ type: "item", p })}
                >
                  <PenLine />
                </Icon>
              )}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
function Customers() {
  const { customers, orders, open } = useShop();
  const [q, set] = useState("");
  const list = customers.filter((c) =>
    (c.name + " " + c.email).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="line deskTitle">
        <h1>Customers</h1>
        <button className="primary" onClick={() => open({ type: "customer" })}>
          <Plus />
          Add customer
        </button>
      </div>
      <section>
        <SearchField q={q} set={set} placeholder="Search customers" />
        {!list.length && <Empty>No matching customers.</Empty>}
        {list.map((c) => {
          let rows = orders.filter((o) => o.customerId === c.id);
          return (
            <button
              className="person"
              key={c.id}
              onClick={() => open({ type: "customer", c })}
            >
              <span className="initials">{c.name[0]}</span>
              <div>
                <b>{c.name}</b>
                <small>{c.email}</small>
              </div>
              <div>
                <b>
                  {money(
                    rows.reduce(
                      (n, o) => n + (o.payment === "CAPTURED" ? o.total : 0),
                      0,
                    ),
                  )}
                </b>
                <small>{rows.length} orders</small>
              </div>
              <ChevronRight />
            </button>
          );
        })}
      </section>
    </>
  );
}
function Feed() {
  const { events } = useShop();
  return (
    <>
      <div className="deskTitle">
        <h1>Event log</h1>
        <p>Latest 150 order, product and customer updates</p>
      </div>
      <section>
        {events.length ? (
          events.map((e) => (
            <div key={e.id} className="entry">
              <span>{title(e.kind)}</span>
              <div>
                {e.detail}
                <small>
                  {stamp(e.time)} · Actor {e.actor.slice(0, 8)}
                </small>
              </div>
              <b>{e.delta > 0 ? "+" + e.delta : e.delta || ""}</b>
            </div>
          ))
        ) : (
          <Empty>No activity yet.</Empty>
        )}
      </section>
    </>
  );
}
export function OpsDialog() {
  const { modal, update, busy, orders } = useShop();
  const { p, c, type } = modal;
  const [photo, pick] = useState(p?.photo ?? 0);
  function send(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    if (type === "item")
      update(
        "admin/products" + (p ? "/" + p.id : ""),
        { ...body, photo, listed: !!body.listed, revision: p?.revision },
        p ? "PUT" : "POST",
        "Product saved",
      );
    if (type === "stock")
      update(
        "ops/products/" + p.id + "/adjust",
        { ...body, revision: p.revision },
        "POST",
        "Inventory updated",
      );
    if (type === "customer")
      update(
        "ops/customers" + (c ? "/" + c.id : ""),
        { ...body, revision: c?.revision },
        c ? "PUT" : "POST",
        "Customer saved",
      );
    if (type === "staff")
      update("admin/staff", body, "POST", "Staff account created");
  }
  return (
    <Dialog
      heading={
        {
          item: p ? "Edit product" : "New product",
          stock: "Adjust stock",
          customer: c ? "Customer details" : "Add customer",
          staff: "Create staff login",
        }[type]
      }
    >
      <form onSubmit={send}>
        {type === "item" && (
          <>
            <div className="line">
              <Field
                label="Name"
                name="name"
                maxLength={80}
                defaultValue={p?.name}
              />
              <Field
                label="SKU"
                name="sku"
                pattern={"[a-zA-Z0-9\\-]{2,24}"}
                defaultValue={p?.sku}
              />
            </div>
            <Field
              label="Category"
              name="category"
              maxLength={40}
              defaultValue={p?.category}
            />
            <label>
              Description
              <textarea
                required
                name="description"
                maxLength={350}
                defaultValue={p?.description}
              />
            </label>
            <div className="line">
              <Field
                label="Price (USD)"
                type="number"
                min=".01"
                max="99999999.99"
                step=".01"
                name="price"
                defaultValue={p?.price}
              />
              <Field
                label="Stock alert at"
                type="number"
                min="0"
                max="99999"
                name="threshold"
                defaultValue={p?.threshold ?? 5}
              />
            </div>
            <p className="hint">Select product photo</p>
            <div className="photos">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === photo}
                  onClick={() => pick(i)}
                >
                  <Photo p={{ photo: i }} />
                </button>
              ))}
            </div>
            <label className="check">
              <input
                type="checkbox"
                name="listed"
                defaultChecked={p?.listed ?? true}
              />
              List on storefront
            </label>
            {!p && (
              <small>
                New products start with zero units. Adjust stock after saving.
              </small>
            )}
          </>
        )}
        {type === "stock" && (
          <>
            <div className="summaryLine">
              <Photo p={p} />
              <span>{p.name}</span>
              <b>{p.units} units</b>
            </div>
            <Field
              label="Quantity change"
              type="number"
              name="delta"
              min={Math.max(-p.units, -100000)}
              max={100000}
              placeholder="Use 5 to add or -5 to remove"
            />
            <Field
              label="Reason"
              name="reason"
              maxLength={120}
              placeholder="Delivery, count correction…"
            />
          </>
        )}
        {["customer", "staff"].includes(type) && (
          <>
            <Field
              label="Name"
              name="name"
              maxLength={80}
              defaultValue={c?.name}
            />
            <Field
              label="Email"
              name="email"
              type="email"
              maxLength={180}
              defaultValue={c?.email}
            />
            {type === "customer" ? (
              <Field
                label="Address"
                name="address"
                maxLength={240}
                defaultValue={c?.address}
              />
            ) : (
              <Field
                label="Password"
                type="password"
                name="password"
                minLength={12}
                maxLength={72}
              />
            )}
          </>
        )}
        <button disabled={busy} className="primary wide">
          Save changes
        </button>
      </form>
      {c && (
        <>
          <h3 className="historyTitle">Order history</h3>
          <Orders list={orders.filter((o) => o.customerId === c.id)} />
        </>
      )}
    </Dialog>
  );
}
