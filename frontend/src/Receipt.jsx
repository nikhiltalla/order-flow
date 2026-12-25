import React, { useEffect, useState } from "react";
import { useShop, Brand, Photo, Dialog, Status } from "./UI";
import { money, stamp, cancelable, nextStep, title } from "./domain";
import { api } from "./api";
import { Printer, Check, ArrowRight } from "lucide-react";
export function Receipt() {
  const { modal, orders, ops, update, busy, open, go } = useShop();
  const o = orders.find((x) => x.id === modal.id);
  const [history, events] = useState([]),
    [failed, fail] = useState(false),
    [confirm, ask] = useState(false);
  useEffect(() => {
    api("orders/" + modal.id + "/events")
      .then(events)
      .catch(() => fail(true));
  }, [modal.id, o?.status]);
  if (!o)
    return (
      <Dialog heading="Order unavailable">
        <p>Refresh your order list to continue.</p>
      </Dialog>
    );
  function move(status) {
    ask(false);
    update(
      "orders/" + o.id,
      { status },
      "PATCH",
      status === "CANCELLED" ? "Refunded and restocked" : "Status updated",
      () => open({ type: "receipt", id: o.id }),
    );
  }
  const next = nextStep[o.status];
  return (
    <Dialog
      heading={modal.newOrder ? "Order confirmed" : "Order #" + o.ref}
      style="drawer receipt"
    >
      <div className="invoice">
        <Brand />
        <h2>Invoice · #{o.ref}</h2>
      </div>
      <div className="line">
        <b>
          {modal.newOrder ? "#" + o.ref + " · " : ""}
          {stamp(o.placed)}
        </b>
        <Status value={o.status} />
      </div>
      <p className="destination">
        {o.buyer}
        <br />
        {o.address}
      </p>
      {o.items.map((i) => (
        <div key={i.productId} className="summaryLine">
          <Photo p={i} />
          <div>
            {i.name}
            <small>
              {i.quantity} × {money(i.price)}
            </small>
          </div>
          <b>{money(i.price * i.quantity)}</b>
        </div>
      ))}
      <div className="line subtotal">
        <b>{title(o.payment)} · USD</b>
        <b>{money(o.total)}</b>
      </div>
      <small>Simulated transaction · No real charges</small>
      <section className="timeline">
        <h3>Order tracking</h3>
        {failed && <p>Could not load the timeline.</p>}
        {history.map((e) => (
          <div key={e.id}>
            <Check />
            <b>
              {e.kind === "CANCELLED" ? "Cancelled & refunded" : title(e.kind)}
            </b>
            <small>{stamp(e.time)}</small>
          </div>
        ))}
      </section>
      <div className="noPrint">
        {ops && next && (
          <button
            className="primary wide"
            disabled={busy}
            onClick={() => move(next)}
          >
            Mark as {next.toLowerCase()} <ArrowRight />
          </button>
        )}
        {modal.newOrder && (
          <button className="primary wide" onClick={() => go("Orders")}>
            View my orders <ArrowRight />
          </button>
        )}
        <button className="secondary wide" onClick={() => window.print()}>
          <Printer />
          Print invoice
        </button>
        {cancelable(o) && (
          <button
            className="link danger wide"
            disabled={busy}
            onClick={() => (confirm ? move("CANCELLED") : ask(true))}
          >
            {confirm ? "Confirm cancellation and refund" : "Cancel order"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
