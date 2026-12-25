import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import { api } from "./api";
import { Context, Brand } from "./UI";
import { Storefront, ShopDialog } from "./Storefront";
import { Operations, OpsDialog } from "./Operations";
import { Receipt } from "./Receipt";
import "./styles.css";
function App() {
  const [data, setData] = useState(null),
    [demo, enable] = useState(false),
    [page, setPage] = useState("Shop"),
    [modal, setModal] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [message, say] = useState("");
  const [cart, changeCart] = useState({}),
    [saved, save] = useState(() => {
      try {
        const list = JSON.parse(localStorage.ofSaved || "[]");
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    });
  const working = useRef(false);
  const u = data?.user,
    ops = u && u.role !== "CUSTOMER";
  const bag =
    data?.products
      .filter((p) => cart[p.sku] && p.listed)
      .map((p) => ({ ...p, quantity: cart[p.sku] })) || [];
  function go(to) {
    say("");
    setPage(to);
    setModal(null);
    fail("");
    window.scrollTo(0, 0);
  }
  function open(which) {
    say("");
    fail("");
    setModal(which);
  }
  function close() {
    if (!working.current) open(null);
  }
  function notify(text) {
    say(text);
  }
  useEffect(() => {
    const id = setTimeout(() => say(""), 3300);
    return () => clearTimeout(id);
  }, [message]);
  async function run(action) {
    if (working.current) return;
    working.current = true;
    wait(true);
    fail("");
    try {
      await action();
    } catch (e) {
      fail(e.message);
    } finally {
      working.current = false;
      wait(false);
    }
  }
  async function refresh() {
    const d = await api("shop");
    setData(d);
    return d;
  }
  async function start() {
    const s = await api("session");
    enable(s.demo);
    let d = await refresh();
    go(d.user && d.user.role !== "CUSTOMER" ? "Overview" : "Shop");
  }
  useEffect(() => {
    run(start);
    function expired() {
      setModal(null);
      setData(null);
      changeCart({});
      setTimeout(() => run(start), 50);
    }
    window.addEventListener("expired", expired);
    return () => window.removeEventListener("expired", expired);
  }, []);
  useEffect(() => {
    document.title = page + " · OrderFlow";
  }, [page]);
  function authenticate(path, body, destination) {
    run(async () => {
      await api(path, body);
      await start();
      if (path === "logout") {
        changeCart({});
        notify("Signed out");
      } else if (destination === "checkout") open({ type: "checkout" });
      else if (destination) go(destination);
    });
  }
  function update(path, body, method, success, after) {
    run(async () => {
      const r = await api(path, body, method);
      await refresh();
      open(null);
      if (success) notify(success);
      after?.(r);
    });
  }
  function quantity(p, count) {
    changeCart((c) => ({ ...c, [p.sku]: Math.min(count, 30, p.units) }));
  }
  function add(p, count = 1) {
    quantity(p, (cart[p.sku] || 0) + count);
    open({ type: "bag" });
  }
  function favorite(p) {
    const a = saved.includes(p.sku)
      ? saved.filter((v) => v !== p.sku)
      : [...saved, p.sku];
    save(a);
    try {
      localStorage.ofSaved = JSON.stringify(a);
    } catch {
      notify("Saved in this tab only");
    }
  }
  if (!data)
    return (
      <div className="loading">
        <Brand />
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => run(start)}>Retry</button>
          </>
        ) : (
          <p>Opening the studio…</p>
        )}
      </div>
    );
  const value = {
    ...data,
    demo,
    ops,
    page,
    go,
    open,
    close,
    modal,
    busy,
    error,
    notify,
    run,
    refresh,
    authenticate,
    update,
    bag,
    quantity,
    add,
    clear: () => changeCart({}),
    saved,
    favorite,
  };
  return (
    <Context.Provider value={value}>
      {error && !modal && (
        <div role="alert">
          {error} <button onClick={() => run(start)}>Reload</button>
        </div>
      )}
      {ops ? <Operations /> : <Storefront />}
      {message && (
        <div role="status" className="notice">
          {message}
        </div>
      )}
      {modal &&
        (modal.type === "receipt" ? (
          <Receipt key={modal.id} />
        ) : ops ? (
          <OpsDialog key={modal.type} />
        ) : (
          <ShopDialog key={modal.type} />
        ))}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")).render(<App />);
