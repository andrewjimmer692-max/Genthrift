import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Trash2, Truck } from "lucide-react";
import { api, money, type Order } from "../lib/api";
import { useAuth, useCart, useToast } from "../context/AppContext";
import { EmptyState, Modal } from "../components/ui";

export function CartPage() {
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  const total = cart.items.reduce((sum, item) => sum + item.price, 0);

  async function remove(id: string) {
    try {
      await cart.remove(id);
      toast("Removed from your bag.");
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function checkout(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api<{ order: Order }>("/orders", {
        method: "POST",
        body: { shippingName: name, shippingAddress: address, shippingPhone: phone },
      });
      await cart.refresh();
      setPlaced(data.order);
      setCheckoutOpen(false);
      toast("Order placed. Pay on delivery.");
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> Your bag</div>
        <h1>{cart.items.length ? `${cart.items.length} piece${cart.items.length === 1 ? "" : "s"} ready for a new home.` : "Your bag"}</h1>
      </div>

      {cart.items.length === 0 ? (
        <EmptyState
          icon="🛍️"
          title="Your bag is empty."
          action={<Link className="btn btn-primary btn-sm" to="/shop">Find something worth keeping</Link>}
        >
          Saved pieces you add will show up here.
        </EmptyState>
      ) : (
        <div className="cart-layout">
          <div className="panel">
            {cart.items.map((item) => (
              <div className="cart-item" key={item.id}>
                <img src={item.imageUrl} alt={item.title} />
                <div style={{ flex: 1 }}>
                  <Link to={`/listing/${item.id}`}><h4>{item.title}</h4></Link>
                  <small>{item.size} · {item.condition} · {item.seller.name}</small>
                  <div className="row">
                    <span className="price">{money(item.price)}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => remove(item.id)}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <aside className="panel cart-summary">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Subtotal</span><span>{money(total)}</span></div>
            <div className="summary-row"><span>Shipping</span><span>{total >= 2000 ? "Free" : money(99)}</span></div>
            <div className="summary-row total"><span>Total</span><span>{money(total >= 2000 ? total : total + 99)}</span></div>
            <div className="notice"><Truck size={15} /> Pay on delivery. No card details collected.</div>
            <button className="btn btn-primary btn-block" onClick={() => setCheckoutOpen(true)}>
              Checkout <ArrowRight size={16} />
            </button>
            <p className="secure-note"><ShieldCheck size={14} /> Your order is stored securely and shared only with the seller.</p>
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <Modal title="Delivery details" onClose={() => setCheckoutOpen(false)} narrow>
          <form onSubmit={checkout}>
            <div className="field"><label>Full name</label><input value={name} onChange={(event) => setName(event.target.value)} required /></div>
            <div className="field"><label>Delivery address</label><textarea value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, city, state, PIN code" required /></div>
            <div className="field"><label>Phone number</label><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91…" required /></div>
            <div className="notice">Payment is collected on delivery. This demo does not process cards.</div>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? "Placing order…" : "Place order"}</button>
          </form>
        </Modal>
      )}

      {placed && (
        <Modal title="Order placed" onClose={() => { setPlaced(null); navigate("/account?tab=orders"); }} narrow>
          <div className="empty" style={{ padding: "20px 0" }}>
            <span>🎉</span>
            <strong>Thank you.</strong>
            <p>Order <b>{placed.id}</b> is with the seller. Pay {money(placed.total)} on delivery.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={() => { setPlaced(null); navigate("/account?tab=orders"); }}>
              View my orders
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
