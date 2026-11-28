import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Heart,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  api,
  money,
  timeAgo,
  type FollowingSeller,
  type Listing,
  type Offer,
  type Order,
  type User,
} from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";
import { Avatar, EmptyState, Modal, ProductCard, Spinner, StatusPill } from "../components/ui";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "listings", label: "My listings" },
  { id: "orders", label: "Orders" },
  { id: "sales", label: "Sales" },
  { id: "offers", label: "Offers" },
  { id: "wishlist", label: "Wishlist" },
  { id: "following", label: "Following" },
  { id: "settings", label: "Settings" },
];

type Data = {
  listings: Listing[];
  orders: Order[];
  sales: Order[];
  offers: Offer[];
  received: Offer[];
  wishlist: Listing[];
  following: FollowingSeller[];
};

const emptyData: Data = {
  listings: [],
  orders: [],
  sales: [],
  offers: [],
  received: [],
  wishlist: [],
  following: [],
};

export function AccountPage() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "overview";
  const [data, setData] = useState<Data>(emptyData);
  const [loading, setLoading] = useState(true);
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");

  async function load() {
    setLoading(true);
    try {
      const [listings, orders, sales, offers, received, wishlist, following] = await Promise.all([
        api<{ listings: Listing[] }>("/my/listings"),
        api<{ orders: Order[] }>("/orders"),
        api<{ orders: Order[] }>("/sales"),
        api<{ offers: Offer[] }>("/offers"),
        api<{ offers: Offer[] }>("/offers/received"),
        api<{ listings: Listing[] }>("/wishlist"),
        api<{ sellers: FollowingSeller[] }>("/following"),
      ]);
      setData({
        listings: listings.listings,
        orders: orders.orders,
        sales: sales.orders,
        offers: offers.offers,
        received: received.offers,
        wishlist: wishlist.listings,
        following: following.sellers,
      });
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setBio(user.bio || "");
      setAvatarUrl(user.avatarUrl || "");
    }
  }, [user]);

  const counts = useMemo(
    () => ({
      listings: data.listings.length,
      orders: data.orders.length,
      sales: data.sales.length,
      offers: data.offers.length + data.received.filter((offer) => offer.status === "pending").length,
      wishlist: data.wishlist.length,
      following: data.following.length,
    }),
    [data],
  );

  function selectTab(next: string) {
    const updated = new URLSearchParams(params);
    updated.set("tab", next);
    setParams(updated);
  }

  async function removeListing(id: string) {
    if (!window.confirm("Remove this listing from the shop?")) return;
    try {
      await api(`/listings/${id}`, { method: "DELETE" });
      toast("Listing removed.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function markSold(id: string, status: "active" | "sold") {
    try {
      await api(`/listings/${id}`, { method: "PATCH", body: { status } });
      toast(status === "sold" ? "Marked as sold." : "Listing is live again.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function updateOrder(id: string, status: string) {
    try {
      await api(`/orders/${id}/status`, { method: "PATCH", body: { status } });
      toast(`Order marked ${status}.`);
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function respondOffer(id: string, status: "accepted" | "declined") {
    try {
      await api(`/offers/${id}`, { method: "PATCH", body: { status } });
      toast(status === "accepted" ? "Offer accepted." : "Offer declined.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    if (!reviewOrder) return;
    try {
      await api(`/orders/${reviewOrder.id}/reviews`, {
        method: "POST",
        body: { rating: Number(rating), comment },
      });
      setReviewOrder(null);
      setComment("");
      toast("Thanks for the review.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await api<{ user: User }>("/auth/me", {
        method: "PATCH",
        body: { name, bio, avatarUrl },
      });
      setUser(result.user);
      toast("Profile updated.");
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  async function unfollow(id: string) {
    try {
      await api(`/sellers/${id}/follow`, { method: "DELETE" });
      toast("Unfollowed seller.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  if (!user) return null;

  return (
    <div className="container page">
      <div className="account-head">
        <Avatar name={user.name} size={64} />
        <div style={{ flex: 1 }}>
          <div className="eyebrow"><span /> Your account</div>
          <h1>Hi, {user.name}.</h1>
          <p className="muted">{user.email} {user.role === "admin" && <span className="status">Admin</span>}</p>
        </div>
        <Link className="btn btn-primary btn-sm" to="/sell"><Store size={15} /> List an item</Link>
        <button className="btn btn-ghost btn-sm" onClick={() => { void logout(); toast("Signed out."); }}>Sign out</button>
      </div>

      <div className="account-layout">
        <aside className="account-nav">
          {tabs.map((item) => (
            <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => selectTab(item.id)}>
              {item.label}
              {item.id === "offers" && data.received.filter((offer) => offer.status === "pending").length > 0 && (
                <span className="nav-count">{data.received.filter((offer) => offer.status === "pending").length}</span>
              )}
            </button>
          ))}
        </aside>

        <div className="account-body">
          {loading ? (
            <Spinner label="Loading your account…" />
          ) : (
            <>
              {tab === "overview" && (
                <>
                  <div className="stat-grid">
                    <button className="stat-card" onClick={() => selectTab("orders")}><ShoppingBag size={20} /><strong>{counts.orders}</strong><span>Orders placed</span></button>
                    <button className="stat-card" onClick={() => selectTab("sales")}><Package size={20} /><strong>{counts.sales}</strong><span>Sales</span></button>
                    <button className="stat-card" onClick={() => selectTab("listings")}><Store size={20} /><strong>{counts.listings}</strong><span>Listings</span></button>
                    <button className="stat-card" onClick={() => selectTab("wishlist")}><Heart size={20} /><strong>{counts.wishlist}</strong><span>Wishlist</span></button>
                    <button className="stat-card" onClick={() => selectTab("offers")}><Tag size={20} /><strong>{counts.offers}</strong><span>Offers</span></button>
                    <button className="stat-card" onClick={() => selectTab("following")}><Users size={20} /><strong>{counts.following}</strong><span>Following</span></button>
                  </div>
                  <div className="panel" style={{ marginTop: 22 }}>
                    <div className="panel-head"><h2>Recent activity</h2></div>
                    {data.orders.length === 0 && data.sales.length === 0 && data.listings.length === 0 ? (
                      <EmptyState icon="🌱" title="You’re all set up." action={<Link className="btn btn-primary btn-sm" to="/shop">Start shopping</Link>}>
                        Buy something you love or list your first piece.
                      </EmptyState>
                    ) : (
                      <div className="activity-list">
                        {data.orders.slice(0, 3).map((order) => (
                          <button key={order.id} className="activity-row" onClick={() => selectTab("orders")}>
                            <ShoppingBag size={16} />
                            <span>Order {order.id}</span>
                            <StatusPill status={order.status} />
                            <strong>{money(order.total)}</strong>
                          </button>
                        ))}
                        {data.sales.slice(0, 3).map((order) => (
                          <button key={order.id} className="activity-row" onClick={() => selectTab("sales")}>
                            <Package size={16} />
                            <span>Sale {order.id}</span>
                            <StatusPill status={order.status} />
                            <strong>{money(order.total)}</strong>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {tab === "listings" && (
                <div className="panel">
                  <div className="panel-head">
                    <h2>My listings</h2>
                    <Link className="link-arrow" to="/sell">New listing <ArrowRight size={14} /></Link>
                  </div>
                  {data.listings.length === 0 ? (
                    <EmptyState icon="📸" title="No listings yet." action={<Link className="btn btn-primary btn-sm" to="/sell">List an item</Link>}>
                      Turn your closet into someone else’s favourite.
                    </EmptyState>
                  ) : data.listings.map((listing) => (
                    <div className="list-row" key={listing.id}>
                      <img src={listing.imageUrl} alt="" />
                      <div className="list-row-main">
                        <Link to={`/listing/${listing.id}`}><strong>{listing.title}</strong></Link>
                        <small>{money(listing.price)} · {listing.category} · {listing.size} · <StatusPill status={listing.status} /></small>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => markSold(listing.id, listing.status === "active" ? "sold" : "active")}>
                        {listing.status === "active" ? "Mark sold" : "Relist"}
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => removeListing(listing.id)}><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              )}

              {tab === "orders" && (
                <div className="panel">
                  <div className="panel-head"><h2>Orders I’ve placed</h2></div>
                  {data.orders.length === 0 ? (
                    <EmptyState icon="📦" title="No orders yet." action={<Link className="btn btn-primary btn-sm" to="/shop">Browse the shop</Link>}>Your purchases will appear here.</EmptyState>
                  ) : data.orders.map((order) => (
                    <div className="order-card" key={order.id}>
                      <div className="order-head">
                        <div><strong>{order.id}</strong><small>{timeAgo(order.createdAt)} · {order.items.length} {order.items.length === 1 ? "item" : "items"}</small></div>
                        <StatusPill status={order.status} />
                        <strong>{money(order.total)}</strong>
                      </div>
                      <div className="order-items">
                        {order.items.map((item) => (
                          <Link key={item.id} className="order-item" to={`/listing/${item.listingId}`}>
                            <img src={item.imageUrl} alt="" />
                            <span>{item.title}</span>
                            <strong>{money(item.price)}</strong>
                          </Link>
                        ))}
                      </div>
                      <div className="order-foot">
                        <span className="muted">Deliver to {order.shippingName} · {order.shippingAddress}</span>
                        {order.status === "completed" && (
                          <button className="btn btn-outline btn-sm" onClick={() => setReviewOrder(order)}>
                            <Star size={14} /> Leave a review
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === "sales" && (
                <div className="panel">
                  <div className="panel-head"><h2>Sales</h2></div>
                  {data.sales.length === 0 ? (
                    <EmptyState icon="🏷️" title="No sales yet.">When someone buys one of your listings, it will show up here.</EmptyState>
                  ) : data.sales.map((order) => (
                    <div className="order-card" key={order.id}>
                      <div className="order-head">
                        <div><strong>{order.id}</strong><small>{timeAgo(order.createdAt)} · {order.shippingName}</small></div>
                        <StatusPill status={order.status} />
                        <strong>{money(order.total)}</strong>
                      </div>
                      <div className="order-items">
                        {order.items.map((item) => (
                          <div key={item.id} className="order-item">
                            <img src={item.imageUrl} alt="" />
                            <span>{item.title}</span>
                            <strong>{money(item.price)}</strong>
                          </div>
                        ))}
                      </div>
                      <div className="order-foot">
                        <span className="muted">{order.shippingAddress} · {order.shippingPhone}</span>
                        <div className="action-row">
                          {order.status === "placed" && <button className="btn btn-primary btn-sm" onClick={() => updateOrder(order.id, "confirmed")}><Check size={14} /> Confirm</button>}
                          {order.status === "confirmed" && <button className="btn btn-primary btn-sm" onClick={() => updateOrder(order.id, "shipped")}>Mark shipped</button>}
                          {order.status === "shipped" && <button className="btn btn-primary btn-sm" onClick={() => updateOrder(order.id, "completed")}>Mark completed</button>}
                          {order.status !== "completed" && order.status !== "cancelled" && <button className="btn btn-ghost btn-sm" onClick={() => updateOrder(order.id, "cancelled")}><X size={14} /> Cancel</button>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === "offers" && (
                <div className="panel">
                  <div className="panel-head"><h2>Offers received</h2></div>
                  {data.received.length === 0 ? (
                    <EmptyState icon="🏷️" title="No offers yet.">Offers on your listings will appear here.</EmptyState>
                  ) : data.received.map((offer) => (
                    <div className="list-row" key={offer.id}>
                      <img src={offer.imageUrl} alt="" />
                      <div className="list-row-main">
                        <strong>{offer.title}</strong>
                        <small>{offer.buyerName} offered {money(offer.amount)} · listed at {money(offer.listingPrice)} · {timeAgo(offer.createdAt)}</small>
                      </div>
                      <StatusPill status={offer.status} />
                      {offer.status === "pending" && (
                        <div className="action-row">
                          <button className="btn btn-primary btn-sm" onClick={() => respondOffer(offer.id, "accepted")}><Check size={14} /> Accept</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => respondOffer(offer.id, "declined")}><X size={14} /> Decline</button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="panel-head" style={{ marginTop: 30 }}><h2>Offers I sent</h2></div>
                  {data.offers.length === 0 ? (
                    <EmptyState icon="✉️" title="No offers sent.">Find something you love and make an offer.</EmptyState>
                  ) : data.offers.map((offer) => (
                    <div className="list-row" key={offer.id}>
                      <img src={offer.imageUrl} alt="" />
                      <div className="list-row-main">
                        <Link to={`/listing/${offer.listingId}`}><strong>{offer.title}</strong></Link>
                        <small>{offer.sellerName} · you offered {money(offer.amount)} · listed at {money(offer.listingPrice)}</small>
                      </div>
                      <StatusPill status={offer.status} />
                    </div>
                  ))}
                </div>
              )}

              {tab === "wishlist" && (
                <div className="panel">
                  <div className="panel-head"><h2>Saved pieces</h2></div>
                  {data.wishlist.length === 0 ? (
                    <EmptyState icon="❤️" title="Nothing saved yet." action={<Link className="btn btn-primary btn-sm" to="/shop">Find something</Link>}>Tap the heart on any listing to save it.</EmptyState>
                  ) : (
                    <div className="grid">
                      {data.wishlist.map((listing) => <ProductCard key={listing.id} listing={listing} />)}
                    </div>
                  )}
                </div>
              )}

              {tab === "following" && (
                <div className="panel">
                  <div className="panel-head"><h2>Sellers you follow</h2></div>
                  {data.following.length === 0 ? (
                    <EmptyState icon="🤝" title="You’re not following anyone yet.">Follow a seller from their closet page.</EmptyState>
                  ) : data.following.map((seller) => (
                    <div className="list-row" key={seller.id}>
                      <Avatar name={seller.name} />
                      <div className="list-row-main">
                        <Link to={`/seller/${seller.id}`}><strong>{seller.name}</strong></Link>
                        <small>{seller.rating ? `★ ${seller.rating} · ${seller.reviewCount} reviews` : "New seller"}</small>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => unfollow(seller.id)}>Unfollow</button>
                    </div>
                  ))}
                </div>
              )}

              {tab === "settings" && (
                <div className="panel">
                  <div className="panel-head"><h2>Profile settings</h2></div>
                  <form onSubmit={saveProfile}>
                    <div className="form-grid two">
                      <div className="field"><label>Display name</label><input value={name} onChange={(event) => setName(event.target.value)} required /></div>
                      <div className="field"><label>Avatar image URL</label><input value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://…" /></div>
                    </div>
                    <div className="field"><label>Bio</label><textarea value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Tell buyers about your closet…" /></div>
                    <div className="field"><label>Email</label><input value={user.email} disabled /></div>
                    <button className="btn btn-primary" type="submit"><Settings size={15} /> Save changes</button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {reviewOrder && (
        <Modal title={`Review order ${reviewOrder.id}`} onClose={() => setReviewOrder(null)} narrow>
          <form onSubmit={submitReview}>
            <div className="field">
              <label>Rating</label>
              <select value={rating} onChange={(event) => setRating(event.target.value)}>
                <option value="5">★★★★★ — Excellent</option>
                <option value="4">★★★★☆ — Good</option>
                <option value="3">★★★☆☆ — Okay</option>
                <option value="2">★★☆☆☆ — Poor</option>
                <option value="1">★☆☆☆☆ — Bad</option>
              </select>
            </div>
            <div className="field">
              <label>Comment</label>
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="How was the item and the seller?" />
            </div>
            <button className="btn btn-primary btn-block" type="submit">Publish review</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
