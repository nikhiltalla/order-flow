import React, { createContext, useContext, useEffect, useRef } from "react";
import {
  X,
  Minus,
  Plus,
  Search,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import { day, money, title } from "./domain";
export const Context = createContext(null);
export const useShop = () => useContext(Context);
export function Brand() {
  return (
    <div className="brand">
      <img src="/images/mark.svg" alt="" />
      OrderFlow
    </div>
  );
}
export function Photo({ p, className = "" }) {
  const n = Number(p.photo);
  return (
    <span
      className={"photo " + className}
      role="img"
      aria-label={p.name || "Product " + (n + 1)}
    >
      <span
        style={{
          backgroundPosition:
            (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%",
        }}
      />
    </span>
  );
}
export function Icon({ label, children, ...props }) {
  return (
    <button
      title={label}
      type="button"
      className="icon"
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  );
}
export function Qty({ value, change, max = 30 }) {
  return (
    <span className="qty">
      <Icon
        label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => change(value - 1)}
      >
        <Minus />
      </Icon>
      {value}
      <Icon
        label="Increase quantity"
        disabled={value >= Math.min(30, max)}
        onClick={() => change(value + 1)}
      >
        <Plus />
      </Icon>
    </span>
  );
}
export function Field({ label, ...rest }) {
  return (
    <label>
      {label}
      <input autoComplete="off" required {...rest} />
    </label>
  );
}
export function SearchField({ q, set, placeholder }) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
export function Status({ value }) {
  return (
    <span className={"status " + value}>
      <i />
      {title(value)}
    </span>
  );
}
export function Dialog({ children, heading, style = "" }) {
  const { close, busy, error } = useShop();
  const ref = useRef(null);
  useEffect(() => {
    const n = ref.current;
    n.showModal();
    return () => n.close();
  }, []);
  return (
    <dialog
      className={style}
      aria-label={heading}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="line dialogTitle">
          <h2>{heading}</h2>
          <Icon label="Close" disabled={busy} onClick={close}>
            <X />
          </Icon>
        </div>
        {error && <p role="alert">{error}</p>}
        {children}
      </div>
    </dialog>
  );
}
export function Orders({ list, ops = false }) {
  const { open } = useShop();
  if (!list.length) return <Empty>No orders to display.</Empty>;
  return (
    <div className="orders">
      {list.map((o) => (
        <button
          key={o.id}
          className="orderline"
          onClick={() => open({ type: "receipt", id: o.id })}
        >
          <Photo p={o.items[0]} />
          <span>
            <b>#{o.ref}</b>
            <small>
              {day(o.placed)} · {o.items.reduce((a, i) => a + i.quantity, 0)}{" "}
              pcs
            </small>
          </span>
          <span className="who">{ops ? o.buyer : o.items[0].name}</span>
          <Status value={o.status} />
          <b>{money(o.total)}</b>
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}
export function SeeAll({ page }) {
  const { go } = useShop();
  return (
    <button className="link" onClick={() => go(page)}>
      View all <ArrowUpRight />
    </button>
  );
}
