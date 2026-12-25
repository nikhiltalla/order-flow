import React, { useState, useRef } from "react";
import {
  Heart,
  ShoppingBag,
  UserRound,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Truck,
  Trash2,
  ChevronRight,
  Package,
  Lock,
  LogOut,
  LayoutDashboard,
  ArrowRight,
  ScanSearch,
  RotateCcw,
} from "lucide-react";
import {
  useShop,
  Brand,
  Photo,
  Qty,
  Dialog,
  Empty,
  Orders,
  Field,
  SearchField,
  Icon,
} from "./UI";
import { selection, money, sum } from "./domain";
export function Storefront() {
  const {
    user,
    open,
    go,
    page,
    bag,
    saved,
    demo,
    authenticate,
    busy,
    refresh,
    run,
    products,
  } = useShop();
  const [cat, category] = useState(""),
    [sort, order] = useState("featured"),
    [q, search] = useState("");
  const ref = useRef();
  const results = selection(
    page === "Saved" ? products.filter((p) => saved.includes(p.sku)) : products,
    q,
    cat,
    sort,
  );
  const categories = ["", ...new Set(products.map((p) => p.category))];
  const admin = () =>
    user && !user.demo
      ? open({ type: "account" })
      : demo
        ? authenticate("demo", { role: "ADMIN" })
        : open({ type: "auth" });
  function nav(to) {
    category("");
    search("");
    order("featured");
    go(to);
  }
  return (
    <div className="store">
      <header className="head">
        <div className="space line">
          <button onClick={() => nav("Shop")}>
            <Brand />
          </button>
          <nav>
            <button
              className={page === "Shop" ? "active" : ""}
              onClick={() => nav("Shop")}
            >
              Shop
            </button>
            <button
              className={page === "Orders" ? "active" : ""}
              onClick={() =>
                user ? go("Orders") : open({ type: "auth", to: "Orders" })
              }
            >
              My orders
            </button>
            {demo && (!user || user.demo) && (
              <button disabled={busy} onClick={admin}>
                Admin demo <ArrowUpRight />
              </button>
            )}
          </nav>
          <div className="utils">
            <Icon label="Saved items" onClick={() => nav("Saved")}>
              <Heart fill={saved.length ? "currentColor" : "none"} />
            </Icon>
            <Icon
              label={user ? "Account" : "Sign in"}
              onClick={() => open({ type: user ? "account" : "auth" })}
            >
              <UserRound />
            </Icon>
            <button className="bag" onClick={() => open({ type: "bag" })}>
              <ShoppingBag /> Bag ({bag.reduce((s, i) => s + i.quantity, 0)})
            </button>
          </div>
        </div>
      </header>
      <main className="space">
        {page === "Shop" && (
          <section className="hero">
            <div>
              <span className="kicker">
                <i /> The studio collection
              </span>
              <h1>
                Objects for
                <br />
                <em>slow living.</em>
              </h1>
              <button
                className="light"
                onClick={() =>
                  ref.current.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  })
                }
              >
                Shop collection <ArrowDownRight />
              </button>
            </div>
            {[
              [0, 52, 38],
              [3, 57, 66],
              [5, 82, 52],
            ].map(([photo, x, y]) => {
              const p = products.find((p) => p.photo === photo);
              return (
                p && (
                  <button
                    key={photo}
                    style={{ left: x + "%", top: y + "%" }}
                    className="spot"
                    aria-label={"Explore " + p.name}
                    onClick={() => open({ type: "product", p })}
                  >
                    <Plus />
                    <span>
                      {p.name} · {money(p.price)}
                    </span>
                  </button>
                )
              );
            })}
          </section>
        )}
        {page === "Orders" ? (
          <CustomerOrders />
        ) : (
          <section ref={ref} className="collection">
            <div className="line">
              <h2>
                {page === "Saved" ? "Saved pieces" : "The collection"}
                <sup>{String(results.length).padStart(2, "0")}</sup>
              </h2>
              <select
                aria-label="Sort collection"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="low">Price low to high</option>
                <option value="high">Price high to low</option>
                <option value="stock">In stock only</option>
              </select>
            </div>
            <div className="filters">
              <div className="categories">
                {categories.map((c) => (
                  <button
                    key={c}
                    className={cat === c ? "on" : ""}
                    onClick={() => category(c)}
                  >
                    {c || "All pieces"}
                  </button>
                ))}
              </div>
              <SearchField q={q} set={search} placeholder="Search pieces" />
            </div>
            <div className="catalog">
              {results.map((p) => (
                <Tile key={p.id} p={p} />
              ))}
            </div>
            {!results.length && (
              <Empty>
                {page === "Saved" && !saved.length
                  ? "Use the heart on a piece to save it here."
                  : "No pieces match these filters."}
                <button className="link" onClick={() => nav("Shop")}>
                  Show all pieces <ArrowRight />
                </button>
              </Empty>
            )}
          </section>
        )}
      </main>
      <footer className="space line">
        <Brand />
        <small>Demo store · Simulated payments and delivery</small>
        <button className="link" disabled={busy} onClick={() => run(refresh)}>
          <RotateCcw /> Refresh stock
        </button>
      </footer>
    </div>
  );
}
function CustomerOrders() {
  const { orders, go, user, run, refresh } = useShop();
  return (
    <section className="personal">
      <span className="kicker">Personal account</span>
      <div className="line">
        <h2>My orders</h2>
        <button className="secondary" onClick={() => run(refresh)}>
          <RotateCcw />
          Refresh
        </button>
      </div>
      <p>
        {user.name} · {user.demo ? "Demo shopper" : user.email}
      </p>
      <Orders list={orders} />
      <button className="primary" onClick={() => go("Shop")}>
        Continue shopping <ArrowRight />
      </button>
    </section>
  );
}
function Tile({ p }) {
  const { open, saved, favorite, add } = useShop();
  const liked = saved.includes(p.sku);
  return (
    <article className="tile">
      <button className="piece" onClick={() => open({ type: "product", p })}>
        <Photo p={p} />
        <span className="line">
          <b>{p.name}</b>
          <span>{money(p.price)}</span>
        </span>
        <small>{p.category}</small>
      </button>
      <Icon
        label={(liked ? "Unsave " : "Save ") + p.name}
        onClick={() => favorite(p)}
      >
        <Heart fill={liked ? "#e55728" : "none"} />
      </Icon>
      {p.units <= p.threshold && (
        <span className="scarce">
          {p.units ? "Only " + p.units + " left" : "Sold out"}
        </span>
      )}
      {!!p.units && (
        <button
          className="quickAdd"
          aria-label={"Add " + p.name}
          onClick={() => add(p)}
        >
          <Plus />
        </button>
      )}
    </article>
  );
}
function ProductDetail({ p }) {
  const { add, favorite, saved, bag } = useShop();
  const [n, set] = useState(1),
    [detail, zoom] = useState(false);
  const left =
    Math.min(p.units, 30) - (bag.find((i) => i.id === p.id)?.quantity || 0);
  return (
    <Dialog heading={p.category} style="detail">
      <div className="split">
        <button
          className={"zoom " + (detail ? "magnify" : "")}
          aria-label="Toggle detail view"
          onClick={() => zoom(!detail)}
        >
          <Photo p={p} />
          <ScanSearch />
        </button>
        <div className="copy">
          <span className="kicker">{p.sku}</span>
          <h2>{p.name}</h2>
          <strong>{money(p.price)}</strong>
          <p>{p.description}</p>
          <div className="line">
            <Qty value={n} change={set} max={left} />
            <small>{p.units ? p.units + " in stock" : "Sold out"}</small>
          </div>
          <div className="buttons">
            <button
              className="primary"
              disabled={left < 1}
              onClick={() => add(p, n)}
            >
              {left < 1 ? "Unavailable" : "Add to bag"} <Plus />
            </button>
            <Icon label="Save piece" onClick={() => favorite(p)}>
              <Heart fill={saved.includes(p.sku) ? "currentColor" : "none"} />
            </Icon>
          </div>
          <small>
            <Truck /> Complimentary standard delivery
          </small>
        </div>
      </div>
    </Dialog>
  );
}
function Bag() {
  const { bag, user, open, quantity, close } = useShop();
  return (
    <Dialog heading="Shopping bag" style="drawer">
      {bag.length ? (
        <>
          {bag.map((p) => (
            <div className="bagline" key={p.id}>
              <Photo p={p} />
              <div>
                <b>{p.name}</b>
                <small>{money(p.price)} each</small>
                <Qty
                  value={p.quantity}
                  max={p.units}
                  change={(n) => quantity(p, n)}
                />
              </div>
              <div>
                <b>{money(p.price * p.quantity)}</b>
                <Icon label={"Remove " + p.name} onClick={() => quantity(p, 0)}>
                  <Trash2 />
                </Icon>
              </div>
            </div>
          ))}
          <div className="line subtotal">
            <b>Subtotal</b>
            <b>{money(sum(bag))}</b>
          </div>
          <p>Free delivery · No real charges</p>
          <button
            className="primary wide"
            onClick={() =>
              open(
                user ? { type: "checkout" } : { type: "auth", to: "checkout" },
              )
            }
          >
            Checkout <ArrowRight />
          </button>
        </>
      ) : (
        <Empty>Your bag is empty.</Empty>
      )}
      <button className="wide link" onClick={close}>
        Continue shopping
      </button>
    </Dialog>
  );
}
function Checkout() {
  const { user, bag, update, open, clear, busy } = useShop();
  const [requestId] = useState(() => crypto.randomUUID());
  function submit(e) {
    e.preventDefault();
    const order = {
      ...Object.fromEntries(new FormData(e.target)),
      requestId,
      items: bag.map((p) => ({
        productId: p.id,
        quantity: p.quantity,
        price: p.price,
      })),
    };
    update("checkout", order, "POST", "", (result) => {
      clear();
      open({ type: "receipt", id: result.id, newOrder: true });
    });
  }
  return (
    <Dialog heading="Checkout" style="drawer">
      <form onSubmit={submit}>
        <Field
          label="Full name"
          name="name"
          maxLength={80}
          defaultValue={user.name}
        />
        <Field
          label="Delivery address"
          name="address"
          maxLength={240}
          defaultValue={user.demo ? "121 Cedar Lane, Portland, OR 97205" : ""}
          placeholder="Street, city, state and ZIP"
        />
        <label>
          Payment simulation
          <select name="payment">
            <option value="APPROVE">Approve test payment</option>
            <option value="DECLINE">Decline test payment</option>
          </select>
        </label>
        <p className="hint">
          Use fictional details. No real payments or deliveries.
        </p>
        {bag.map((p) => (
          <div key={p.id} className="summaryLine">
            <Photo p={p} />
            <span>
              {p.name} × {p.quantity}
            </span>
            <b>{money(p.quantity * p.price)}</b>
          </div>
        ))}
        <div className="line subtotal">
          <b>Total · USD</b>
          <b>{money(sum(bag))}</b>
        </div>
        <button className="primary wide" disabled={busy || !bag.length}>
          <Lock />
          Place order
        </button>
        <button
          type="button"
          className="link wide"
          onClick={() => open({ type: "bag" })}
        >
          Back to bag
        </button>
      </form>
    </Dialog>
  );
}
function Auth() {
  const { busy, demo, authenticate, modal } = useShop();
  const [register, toggle] = useState(false);
  return (
    <Dialog heading={register ? "Create an account" : "Sign in"}>
      {demo && (
        <>
          <button
            className="primary wide"
            disabled={busy}
            onClick={() => authenticate("demo", { role: "CUSTOMER" }, modal.to)}
          >
            Try demo shopper <ArrowRight />
          </button>
          <p className="hint">
            Explore the shop with sample orders and a private inventory.
          </p>
        </>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          authenticate(
            register ? "register" : "login",
            Object.fromEntries(new FormData(e.target)),
            modal.to,
          );
        }}
      >
        {register && <Field label="Full name" maxLength={80} name="name" />}
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          maxLength={180}
        />
        <Field
          label="Password"
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          placeholder="At least 12 characters"
          name="password"
          minLength={12}
          maxLength={72}
        />
        <button className="secondary wide" disabled={busy}>
          {register ? "Create account" : "Sign in"}
        </button>
      </form>
      <button className="link wide" onClick={() => toggle(!register)}>
        {register ? "Already registered? Sign in" : "Create an account"}
      </button>
    </Dialog>
  );
}
export function ShopDialog() {
  const { modal, user, authenticate, go, busy } = useShop();
  if (modal.type === "product") return <ProductDetail p={modal.p} />;
  if (modal.type === "bag") return <Bag />;
  if (modal.type === "checkout") return <Checkout />;
  if (modal.type === "auth") return <Auth />;
  return (
    <Dialog heading={user.name}>
      <p>{user.demo ? "Private demo shop" : user.email}</p>
      <button className="secondary wide" onClick={() => go("Orders")}>
        <Package />
        My orders
      </button>
      {user.demo && (
        <button
          className="secondary wide"
          disabled={busy}
          onClick={() => authenticate("demo", { role: "ADMIN" })}
        >
          <LayoutDashboard />
          Admin demo
        </button>
      )}
      <button
        className="link wide"
        disabled={busy}
        onClick={() => authenticate("logout", {})}
      >
        <LogOut />
        Sign out
      </button>
    </Dialog>
  );
}
