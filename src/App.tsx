import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  Flag,
  Heart,
  Leaf,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

type User = { name: string; email: string };
type Product = {
  id: string;
  title: string;
  price: number;
  category: string;
  size: string;
  condition: string;
  image: string;
  seller: string;
  sellerId: string;
  description: string;
  createdAt: number;
  status: "published" | "sold" | "pending";
};
type Order = {
  id: string;
  items: string[];
  total: number;
  date: number;
  status: "placed" | "processing" | "shipped" | "delivered";
};
type Offer = {
  id: string;
  productId: string;
  buyer: string;
  amount: number;
  date: number;
  status: "pending" | "accepted" | "declined";
};
type Message = { id: string; from: string; to: string; text: string; date: number };
type Report = {
  id: string;
  productId: string;
  reason: string;
  date: number;
  status: "open" | "resolved" | "removed";
};
type Panel = "auth" | "sell" | "account" | "cart" | "admin" | "messages" | null;

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const photo = (id: string, w = 800) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const sellers = [
  { id: "s1", name: "Mira's Closet", verified: true, rating: 4.9, completed: 128 },
  { id: "s2", name: "Rag & Rose", verified: true, rating: 4.8, completed: 76 },
  { id: "s3", name: "The Rewear Room", verified: false, rating: 4.6, completed: 31 },
  { id: "s4", name: "Anouk Vintage", verified: true, rating: 5.0, completed: 204 },
];

const seedProducts: Product[] = [
  {
    id: "p1", title: "Vintage denim tote", price: 890, category: "Bags", size: "One size",
    condition: "Good", image: photo("photo-1553062407-98eeb64c6a62"), seller: "Mira's Closet",
    sellerId: "s1", description: "A softly worn denim tote with room for everything. Reinforced straps, no tears, just the right amount of character.",
    createdAt: Date.now() - 1000 * 60 * 60 * 5, status: "published",
  },
  {
    id: "p2", title: "Oversized rugby shirt", price: 1240, category: "Tops", size: "M",
    condition: "Like new", image: photo("photo-1521572163474-6864f9cf17ab"), seller: "Rag & Rose",
    sellerId: "s2", description: "Heavyweight cotton rugby in a faded burgundy stripe. Worn twice, washed once, ready for its second life.",
    createdAt: Date.now() - 1000 * 60 * 60 * 26, status: "published",
  },
  {
    id: "p3", title: "90s leather bomber", price: 3450, category: "Outerwear", size: "L",
    condition: "Good", image: photo("photo-1551028719-00167b16eac5"), seller: "Anouk Vintage",
    sellerId: "s4", description: "A genuine vintage leather bomber with a lived-in finish. Zips smoothly, lining intact. A true statement layer.",
    createdAt: Date.now() - 1000 * 60 * 60 * 50, status: "published",
  },
  {
    id: "p4", title: "Classic white sneakers", price: 1890, category: "Shoes", size: "39",
    condition: "Like new", image: photo("photo-1549298916-b41d501d3772"), seller: "The Rewear Room",
    sellerId: "s3", description: "Minimal white leather sneakers, gently worn. Cleaned and ready to go. Comfortable for everyday errands.",
    createdAt: Date.now() - 1000 * 60 * 60 * 74, status: "published",
  },
  {
    id: "p5", title: "Linen summer dress", price: 1580, category: "Dresses", size: "S",
    condition: "New with tags", image: photo("photo-1595777457583-95e059d581b8"), seller: "Rag & Rose",
    sellerId: "s2", description: "Breezy linen midi dress in oat. Never worn, tags still attached. Perfect for warm afternoons.",
    createdAt: Date.now() - 1000 * 60 * 60 * 98, status: "published",
  },
  {
    id: "p6", title: "Corduroy field jacket", price: 2150, category: "Outerwear", size: "M",
    condition: "Good", image: photo("photo-1544923246-77307dd654cb"), seller: "Mira's Closet",
    sellerId: "s1", description: "Forest green corduroy with a worn-in softness. Four pockets, sturdy buttons, plenty of life left.",
    createdAt: Date.now() - 1000 * 60 * 60 * 122, status: "published",
  },
  {
    id: "p7", title: "Hand-knit wool cardigan", price: 1720, category: "Tops", size: "One size",
    condition: "Like new", image: photo("photo-1576566588028-4147f3842f27"), seller: "Anouk Vintage",
    sellerId: "s4", description: "A cozy, hand-knit cardigan in warm honey. Slight pilling on the sleeve, otherwise beautiful.",
    createdAt: Date.now() - 1000 * 60 * 60 * 150, status: "published",
  },
  {
    id: "p8", title: "High-waist straight jeans", price: 1350, category: "Bottoms", size: "28",
    condition: "Good", image: photo("photo-1541099649105-f69ad21f3246"), seller: "The Rewear Room",
    sellerId: "s3", description: "Classic mid-blue denim with a flattering high waist. No holes, light fading at the knees.",
    createdAt: Date.now() - 1000 * 60 * 60 * 176, status: "published",
  },
  {
    id: "p9", title: "Structured canvas tote", price: 760, category: "Bags", size: "One size",
    condition: "Like new", image: photo("photo-1548036328-c9fa89d128fa"), seller: "Mira's Closet",
    sellerId: "s1", description: "A sturdy everyday tote in natural canvas. Interior pocket, clean lining, barely used.",
    createdAt: Date.now() - 1000 * 60 * 60 * 210, status: "published",
  },
  {
    id: "p10", title: "Silk scarf, botanical print", price: 980, category: "Accessories", size: "One size",
    condition: "New with tags", image: photo("photo-1601924994987-69e26d50dc26"), seller: "Anouk Vintage",
    sellerId: "s4", description: "A vibrant botanical silk square. Never worn, original tag attached. Makes any outfit feel considered.",
    createdAt: Date.now() - 1000 * 60 * 60 * 244, status: "published",
  },
  {
    id: "p11", title: "Chunky knit beanie", price: 540, category: "Accessories", size: "One size",
    condition: "Good", image: photo("photo-1576871337622-98d48d1cf531"), seller: "Rag & Rose",
    sellerId: "s2", description: "A soft charcoal beanie with plenty of stretch. Great condition, no pilling.",
    createdAt: Date.now() - 1000 * 60 * 60 * 280, status: "published",
  },
  {
    id: "p12", title: "Pleated midi skirt", price: 1180, category: "Bottoms", size: "M",
    condition: "Like new", image: photo("photo-1583496661160-fb5886a13d68"), seller: "The Rewear Room",
    sellerId: "s3", description: "Flowy pleated skirt in sage. Elastic waist, full lining, worn only a handful of times.",
    createdAt: Date.now() - 1000 * 60 * 60 * 320, status: "published",
  },
];

const categories = [
  { name: "All", icon: "✦" }, { name: "Tops", icon: "👕" }, { name: "Bottoms", icon: "👖" },
  { name: "Dresses", icon: "👗" }, { name: "Outerwear", icon: "🧥" }, { name: "Shoes", icon: "👟" },
  { name: "Bags", icon: "👜" }, { name: "Accessories", icon: "🧣" },
];
const sizes = ["XS", "S", "M", "L", "XL", "One size", "28", "39"];
const conditions = ["New with tags", "Like new", "Good", "Fair"];

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`genthrift:${key}`);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(`genthrift:${key}`, JSON.stringify(value)); } catch { /* storage full */ }
  }, [key, value]);
  return [value, setValue] as const;
}

function Modal({ title, onClose, children, narrow = false }: {
  title: string; onClose: () => void; children: React.ReactNode; narrow?: boolean;
}) {
  return (
    <div className="overlay center" onMouseDown={onClose}>
      <div className={`modal ${narrow ? "narrow" : ""}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useStored<Product[]>("products", seedProducts);
  const [user, setUser] = useStored<User | null>("user", null);
  const [cart, setCart] = useStored<string[]>("cart", []);
  const [wishlist, setWishlist] = useStored<string[]>("wishlist", []);
  const [following, setFollowing] = useStored<string[]>("following", []);
  const [orders, setOrders] = useStored<Order[]>("orders", []);
  const [offers, setOffers] = useStored<Offer[]>("offers", []);
  const [messages, setMessages] = useStored<Message[]>("messages", []);
  const [reports, setReports] = useStored<Report[]>("reports", []);

  const [panel, setPanel] = useState<Panel>(null);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [selected, setSelected] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);
  const [mobileNav, setMobileNav] = useState(false);
  const [accountTab, setAccountTab] = useState("Overview");
  const [chatWith, setChatWith] = useState("s1");
  const [chatText, setChatText] = useState("");

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [size, setSize] = useState("");
  const [condition, setCondition] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [offerAmount, setOfferAmount] = useState("");

  const [sellTitle, setSellTitle] = useState("");
  const [sellPrice, setSellPrice] = useState("");
  const [sellCategory, setSellCategory] = useState("Tops");
  const [sellSize, setSellSize] = useState("M");
  const [sellCondition, setSellCondition] = useState("Like new");
  const [sellImage, setSellImage] = useState("");
  const [sellDescription, setSellDescription] = useState("");

  function toast(message: string) {
    setToasts((current) => [...current, message]);
    window.setTimeout(() => setToasts((current) => current.filter((m) => m !== message)), 2800);
  }

  const published = useMemo(
    () => products.filter((p) => p.status === "published"),
    [products],
  );

  const filtered = useMemo(() => {
    let list = published.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || `${p.title} ${p.category} ${p.seller} ${p.description}`.toLowerCase().includes(q);
      const matchesCat = category === "All" || p.category === category;
      const matchesSize = !size || p.size === size;
      const matchesCondition = condition === "all" || p.condition === condition;
      const matchesPrice = !maxPrice || p.price <= Number(maxPrice);
      return matchesQuery && matchesCat && matchesSize && matchesCondition && matchesPrice;
    });
    if (sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "oldest") list = [...list].sort((a, b) => a.createdAt - b.createdAt);
    if (sort === "newest") list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    return list;
  }, [published, query, category, size, condition, maxPrice, sort]);

  const cartProducts = cart.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[];
  const cartTotal = cartProducts.reduce((sum, p) => sum + p.price, 0);
  const isAdmin = !!user && (user.email.toLowerCase().includes("admin") || user.name.toLowerCase().includes("admin"));
  const chatSeller = sellers.find((s) => s.id === chatWith) ?? sellers[0];
  const thread = messages.filter(
    (m) =>
      (m.from === user?.email && m.to === chatSeller.id) ||
      (m.from === chatSeller.id && m.to === user?.email),
  );

  function requireAuth(): boolean {
    if (user) return true;
    setPanel("auth");
    setAuthMode("sign-up");
    toast("Create a free account to continue");
    return false;
  }

  function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    if (!authEmail.includes("@") || authPassword.length < 4) {
      toast("Enter a valid email and 4+ character password");
      return;
    }
    const next = { name: authName || authEmail.split("@")[0], email: authEmail };
    setUser(next);
    setPanel(null);
    setAuthPassword("");
    toast(authMode === "sign-up" ? "Welcome to Genthrift!" : "Welcome back!");
  }

  function toggleCart(id: string) {
    if (cart.includes(id)) {
      setCart(cart.filter((item) => item !== id));
      toast("Removed from bag");
    } else {
      setCart([...cart, id]);
      toast("Added to your bag");
    }
  }

  function toggleWishlist(id: string) {
    if (!requireAuth()) return;
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter((item) => item !== id));
      toast("Removed from wishlist");
    } else {
      setWishlist([...wishlist, id]);
      toast("Saved to wishlist");
    }
  }

  function toggleFollow(sellerId: string) {
    if (!requireAuth()) return;
    if (following.includes(sellerId)) {
      setFollowing(following.filter((id) => id !== sellerId));
      toast("Unfollowed seller");
    } else {
      setFollowing([...following, sellerId]);
      toast("Following seller");
    }
  }

  function checkout() {
    if (!requireAuth()) return;
    if (!cartProducts.length) return;
    setOrders([
      {
        id: `GT-${uid().toUpperCase()}`,
        items: cart,
        total: cartTotal,
        date: Date.now(),
        status: "placed",
      },
      ...orders,
    ]);
    setCart([]);
    setPanel("account");
    setAccountTab("Orders");
    toast("Order placed — demo checkout, no payment taken");
  }

  function submitOffer(event: React.FormEvent) {
    event.preventDefault();
    if (!requireAuth() || !selected) return;
    const amount = Number(offerAmount);
    if (!amount || amount <= 0) { toast("Enter a valid offer amount"); return; }
    setOffers([{ id: uid(), productId: selected.id, buyer: user!.email, amount, date: Date.now(), status: "pending" }, ...offers]);
    setOfferAmount("");
    setSelected(null);
    toast("Offer sent to the seller");
  }

  function submitListing(event: React.FormEvent) {
    event.preventDefault();
    if (!requireAuth()) return;
    const price = Number(sellPrice);
    if (!sellTitle.trim() || !price || price <= 0) { toast("Add a title and a valid price"); return; }
    const product: Product = {
      id: uid(), title: sellTitle.trim(), price, category: sellCategory, size: sellSize,
      condition: sellCondition,
      image: sellImage.trim() || photo("photo-1489987707025-afc232f7ea0f"),
      seller: user!.name, sellerId: user!.email, description: sellDescription || "A lovely pre-loved piece looking for a new home.",
      createdAt: Date.now(), status: "published",
    };
    setProducts([product, ...products]);
    setSellTitle(""); setSellPrice(""); setSellImage(""); setSellDescription("");
    setPanel(null);
    setCategory("All"); setQuery("");
    toast("Your listing is live!");
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
  }

  function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    if (!requireAuth() || !chatText.trim()) return;
    setMessages([...messages, { id: uid(), from: user!.email, to: chatSeller.id, text: chatText.trim(), date: Date.now() }]);
    setChatText("");
    toast("Message sent");
  }

  function reportProduct(product: Product) {
    if (!requireAuth()) return;
    setReports([{ id: uid(), productId: product.id, reason: "Inappropriate or misleading listing", date: Date.now(), status: "open" }, ...reports]);
    toast("Report submitted for review");
  }

  function moderate(report: Report, action: "resolved" | "removed") {
    setReports(reports.map((r) => (r.id === report.id ? { ...r, status: action } : r)));
    if (action === "removed") setProducts(products.map((p) => (p.id === report.productId ? { ...p, status: "sold" } : p)));
    toast(action === "removed" ? "Listing removed" : "Report resolved");
  }

  function resetDemo() {
    const keys = ["products", "user", "cart", "wishlist", "following", "orders", "offers", "messages", "reports"];
    keys.forEach((key) => localStorage.removeItem(`genthrift:${key}`));
    window.location.reload();
  }

  return (
    <div>
      <div className="announce">Free shipping on orders over ₹2,000 · Every piece is pre-loved</div>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" onClick={() => setMobileNav(false)}>
            <span className="brand-mark">G</span> genthrift
          </a>
          <nav className="nav">
            <a href="#shop">Shop</a>
            <a href="#categories">Categories</a>
            <a href="#how">How it works</a>
            <button className="link-arrow" style={{ background: "none", border: 0 }} onClick={() => setPanel("sell")}>
              <Store size={15} /> Sell
            </button>
          </nav>
          <div className="header-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}
              placeholder="Search for something one-of-a-kind…"
              aria-label="Search products"
            />
          </div>
          <button className="icon-btn" onClick={() => setPanel("messages")} aria-label="Messages"><MessageCircle size={18} /></button>
          <button className="icon-btn" onClick={() => setPanel("account")} aria-label="Account"><UserRound size={18} /></button>
          <button className="icon-btn" onClick={() => setPanel("cart")} aria-label="Shopping bag">
            <ShoppingBag size={18} />
            {cart.length > 0 && <span className="badge">{cart.length}</span>}
          </button>
          <button className="icon-btn menu-btn" onClick={() => setMobileNav(!mobileNav)} aria-label="Menu">
            {mobileNav ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        {mobileNav && (
          <div className="mobile-nav">
            <a href="#shop" onClick={() => setMobileNav(false)}>Shop</a>
            <a href="#categories" onClick={() => setMobileNav(false)}>Categories</a>
            <a href="#how" onClick={() => setMobileNav(false)}>How it works</a>
            <button className="btn btn-primary btn-sm" onClick={() => { setPanel("sell"); setMobileNav(false); }}>Start selling</button>
          </div>
        )}
      </header>

      <main id="top">
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <div className="eyebrow"><span /> Secondhand, first choice</div>
              <h1>Good things,<br /><em>again.</em></h1>
              <p className="hero-copy">
                A thoughtful marketplace for pre-loved clothes. Discover one-of-a-kind pieces from real closets —
                and give your own favourites a second story.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#shop">Explore the shop <ArrowRight size={17} /></a>
                <button className="btn btn-outline" onClick={() => setPanel("sell")}><Plus size={17} /> List an item</button>
              </div>
              <div className="hero-stats">
                <div className="stat"><strong>{published.length}+</strong><span>Live listings</span></div>
                <div className="stat"><strong>{sellers.length}</strong><span>Verified sellers</span></div>
                <div className="stat"><strong>4.8★</strong><span>Community rating</span></div>
              </div>
            </div>
            <div className="hero-visual">
              <img src={photo("photo-1483985988355-763728e1935b", 1000)} alt="A curated rail of pre-loved clothing" />
              <div className="float-card one"><span className="float-icon"><Leaf size={16} /></span> Kept in rotation</div>
              <div className="float-card two"><span className="float-icon"><ShieldCheck size={16} /></span> Buyer protection</div>
            </div>
          </div>
        </section>

        <div className="marquee">
          <div className="marquee-track">
            <span>✦ One-of-a-kind finds</span><span>✦ Verified sellers</span><span>✦ Fair prices</span>
            <span>✦ Lower footprint</span><span>✦ Real closets, real stories</span>
          </div>
        </div>

        <section className="section" id="categories">
          <div className="container">
            <div className="section-head">
              <div><h2>Shop by category</h2><p>Find your next favourite, whatever your style.</p></div>
              <a className="link-arrow" href="#shop">View all <ArrowRight size={15} /></a>
            </div>
            <div className="cats">
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  className={`cat ${category === cat.name ? "active" : ""}`}
                  onClick={() => { setCategory(cat.name); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}
                >
                  <span className="cat-icon">{cat.icon}</span><span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="shop" style={{ paddingTop: 0 }}>
          <div className="container shop-layout">
            <aside className="filters">
              <h3>Filters</h3>
              <div className="filter-group">
                <label className="title">Category</label>
                <div className="chips">
                  {categories.map((cat) => (
                    <button key={cat.name} className={`chip ${category === cat.name ? "active" : ""}`} onClick={() => setCategory(cat.name)}>{cat.name}</button>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <label className="title">Size</label>
                <div className="chips">
                  <button className={`chip ${!size ? "active" : ""}`} onClick={() => setSize("")}>Any</button>
                  {sizes.map((s) => <button key={s} className={`chip ${size === s ? "active" : ""}`} onClick={() => setSize(s)}>{s}</button>)}
                </div>
              </div>
              <div className="filter-group">
                <label className="title">Condition</label>
                <div className="chips">
                  <button className={`chip ${condition === "all" ? "active" : ""}`} onClick={() => setCondition("all")}>Any</button>
                  {conditions.map((c) => <button key={c} className={`chip ${condition === c ? "active" : ""}`} onClick={() => setCondition(c)}>{c}</button>)}
                </div>
              </div>
              <div className="filter-group">
                <label className="title">Max price</label>
                <div className="field">
                  <input type="number" min="0" placeholder="Any price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
                </div>
              </div>
              <button className="btn btn-ghost btn-block btn-sm" onClick={() => { setCategory("All"); setSize(""); setCondition("all"); setMaxPrice(""); setQuery(""); }}>
                Clear all filters
              </button>
            </aside>

            <div>
              <div className="toolbar">
                <div>
                  <h3>{query ? `Results for “${query}”` : category === "All" ? "Fresh finds" : `${category} finds`}</h3>
                  <p style={{ color: "var(--muted)", fontSize: 13 }}>{filtered.length} pieces available</p>
                </div>
                <div className="toolbar-right">
                  <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                  </select>
                  <button className="btn btn-ghost btn-sm" onClick={() => setPanel("admin")}><ShieldCheck size={15} /> Admin</button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="empty"><span>🧺</span><strong>Nothing here yet.</strong><p>Try clearing a filter or check back soon.</p></div>
              ) : (
                <div className="grid">
                  {filtered.map((product) => {
                    const seller = sellers.find((s) => s.id === product.sellerId);
                    return (
                      <article className="card" key={product.id} onClick={() => setSelected(product)}>
                        <div className="card-img">
                          <img src={product.image} alt={product.title} loading="lazy" />
                          <span className="card-tag">{product.condition}</span>
                          <button
                            className={`card-heart ${wishlist.includes(product.id) ? "on" : ""}`}
                            onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                            aria-label="Save to wishlist"
                          >
                            <Heart size={16} fill={wishlist.includes(product.id) ? "currentColor" : "none"} />
                          </button>
                        </div>
                        <div className="card-body">
                          <div className="card-cat">{product.category} · {product.size}</div>
                          <h3 className="card-title">{product.title}</h3>
                          <div className="card-meta">
                            <span className="price">{money(product.price)}</span>
                            <span className="seller-line">
                              {seller?.verified && <BadgeCheck className="verified" size={14} />}
                              {product.seller}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="section" id="how" style={{ background: "var(--paper)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
          <div className="container">
            <div className="section-head">
              <div><h2>Simple, circular, human</h2><p>Buying and selling shouldn’t be complicated.</p></div>
            </div>
            <div className="steps">
              <div className="step"><div className="step-num">01</div><h3>Find your piece</h3><p>Browse curated closets, filter by size and style, and find something nobody else has.</p></div>
              <div className="step"><div className="step-num">02</div><h3>List your own</h3><p>Snap a photo, set a fair price, and put your pre-loved favourites back into circulation.</p></div>
              <div className="step"><div className="step-num">03</div><h3>Keep it in rotation</h3><p>Connect with real sellers, make an offer, and give good clothes a longer life.</p></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta">
              <div>
                <h2>Your closet has stories left.</h2>
                <p>List an item today and let someone else love it next.</p>
              </div>
              <button className="btn btn-primary" onClick={() => setPanel("sell")}>Start selling <ArrowRight size={17} /></button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <a className="brand" href="#top"><span className="brand-mark">G</span> genthrift</a>
              <p style={{ marginTop: 14, maxWidth: 260 }}>A gentler way to shop. Good things, again — one closet at a time.</p>
              <p style={{ marginTop: 10 }}><Leaf size={14} style={{ verticalAlign: "middle" }} /> Made for a lighter footprint.</p>
            </div>
            <div><h4>Shop</h4><a href="#shop">New arrivals</a><a href="#categories">Categories</a><a href="#shop">Under ₹1,000</a></div>
            <div><h4>Sell</h4><button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setPanel("sell")}>List an item</button><a href="#how">How it works</a><button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setPanel("account")}>Seller dashboard</button></div>
            <div><h4>Account</h4><button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setPanel("account")}>My account</button><button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setPanel("messages")}>Messages</button><button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setPanel("admin")}>Moderation</button></div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Genthrift. Demo marketplace — no real payments are processed.</span>
            <button className="link-arrow" style={{ background: "none", border: 0, padding: 0 }} onClick={resetDemo}>Reset demo data</button>
          </div>
        </div>
      </footer>

      {selected && (
        <Modal title="Item details" onClose={() => setSelected(null)}>
          <div className="product-detail">
            <img src={selected.image} alt={selected.title} />
            <div>
              <div className="card-cat">{selected.category} · {selected.size} · {selected.condition}</div>
              <h2 className="detail-title">{selected.title}</h2>
              <div className="detail-price">{money(selected.price)}</div>
              <p className="detail-desc">{selected.description}</p>
              <div className="detail-tags">
                <span className="tag"><Sparkles size={12} /> One of a kind</span>
                <span className="tag"><ShieldCheck size={12} /> Buyer protection</span>
                <span className="tag"><Leaf size={12} /> Pre-loved</span>
              </div>
              {(sellers.find((s) => s.id === selected.sellerId) || { name: selected.seller, verified: false, rating: 4.8, completed: 0 }) && (
                <div className="seller-box">
                  <div className="avatar">{selected.seller.charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <strong>{selected.seller} {sellers.find((s) => s.id === selected.sellerId)?.verified && <BadgeCheck className="verified" size={14} />}</strong>
                    <small><Star size={11} fill="currentColor" /> {sellers.find((s) => s.id === selected.sellerId)?.rating ?? "New"} · {sellers.find((s) => s.id === selected.sellerId)?.completed ?? 0} sales</small>
                  </div>
                  <button className={`btn btn-sm ${following.includes(selected.sellerId) ? "btn-ghost" : "btn-primary"}`} onClick={() => toggleFollow(selected.sellerId)}>
                    {following.includes(selected.sellerId) ? "Following" : "Follow"}
                  </button>
                </div>
              )}
              <div className="detail-actions">
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { toggleCart(selected.id); setSelected(null); }}>
                  <ShoppingBag size={16} /> {cart.includes(selected.id) ? "In your bag" : "Add to bag"}
                </button>
                <button className="btn btn-ghost" onClick={() => toggleWishlist(selected.id)} aria-label="Wishlist">
                  <Heart size={17} fill={wishlist.includes(selected.id) ? "currentColor" : "none"} />
                </button>
                <button className="btn btn-ghost" onClick={() => { setChatWith(selected.sellerId); setSelected(null); setPanel("messages"); }} aria-label="Message seller">
                  <MessageCircle size={17} />
                </button>
                <button className="btn btn-ghost" onClick={() => reportProduct(selected)} aria-label="Report listing"><Flag size={17} /></button>
              </div>
              <div className="offer-box">
                <label className="title" style={{ fontSize: 12, fontWeight: 700 }}>Make an offer</label>
                <form className="inline-form" onSubmit={submitOffer} style={{ marginTop: 8 }}>
                  <input type="number" min="1" placeholder={`e.g. ${Math.round(selected.price * 0.85)}`} value={offerAmount} onChange={(e) => setOfferAmount(e.target.value)} />
                  <button className="btn btn-outline btn-sm" type="submit">Send</button>
                </form>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {panel === "auth" && (
        <Modal title={authMode === "sign-in" ? "Welcome back" : "Join Genthrift"} onClose={() => setPanel(null)} narrow>
          <div className="tabs">
            <button className={`tab ${authMode === "sign-in" ? "active" : ""}`} onClick={() => setAuthMode("sign-in")}>Sign in</button>
            <button className={`tab ${authMode === "sign-up" ? "active" : ""}`} onClick={() => setAuthMode("sign-up")}>Create account</button>
          </div>
          <form onSubmit={submitAuth}>
            {authMode === "sign-up" && (
              <div className="field"><label>Your name</label><input value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="e.g. Aisha" /></div>
            )}
            <div className="field"><label>Email address</label><input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" required /></div>
            <div className="field"><label>Password</label><input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 4 characters" required /></div>
            <button className="btn btn-primary btn-block" type="submit">{authMode === "sign-in" ? "Sign in" : "Create account"}</button>
          </form>
          <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, textAlign: "center" }}>
            Demo auth only — stored in this browser. No real account or payment is created.
          </p>
        </Modal>
      )}

      {panel === "sell" && (
        <Modal title="List an item" onClose={() => setPanel(null)}>
          <div className="notice"><Camera size={14} /> Add an image URL for best results. A placeholder is used if you skip it.</div>
          <form onSubmit={submitListing}>
            <div className="field"><label>Item title</label><input value={sellTitle} onChange={(e) => setSellTitle(e.target.value)} placeholder="e.g. Vintage denim jacket" /></div>
            <div className="field"><label>Price (₹)</label><input type="number" min="1" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} placeholder="e.g. 1200" /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div className="field"><label>Category</label><select value={sellCategory} onChange={(e) => setSellCategory(e.target.value)}>{categories.filter((c) => c.name !== "All").map((c) => <option key={c.name}>{c.name}</option>)}</select></div>
              <div className="field"><label>Size</label><select value={sellSize} onChange={(e) => setSellSize(e.target.value)}>{sizes.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div className="field"><label>Condition</label><select value={sellCondition} onChange={(e) => setSellCondition(e.target.value)}>{conditions.map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="field"><label>Image URL</label><input value={sellImage} onChange={(e) => setSellImage(e.target.value)} placeholder="https://…" /></div>
            <div className="field"><label>Description</label><textarea value={sellDescription} onChange={(e) => setSellDescription(e.target.value)} placeholder="Tell the story of this piece…" /></div>
            <button className="btn btn-primary btn-block" type="submit"><Plus size={17} /> Publish listing</button>
          </form>
        </Modal>
      )}

      {panel === "cart" && (
        <div className="overlay right" onMouseDown={() => setPanel(null)}>
          <div className="drawer" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head"><h2>Your bag ({cart.length})</h2><button className="icon-btn" onClick={() => setPanel(null)}><X size={18} /></button></div>
            <div className="modal-body">
              {cartProducts.length === 0 ? (
                <div className="empty"><span>🛍️</span><strong>Your bag is empty.</strong><p>Find something worth keeping.</p></div>
              ) : cartProducts.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img src={item.image} alt={item.title} />
                  <div style={{ flex: 1 }}>
                    <h4>{item.title}</h4>
                    <small>{item.size} · {item.condition} · {item.seller}</small>
                    <div className="row"><span className="price">{money(item.price)}</span><button className="btn btn-ghost btn-sm" onClick={() => toggleCart(item.id)}><Trash2 size={14} /></button></div>
                  </div>
                </div>
              ))}
            </div>
            {cartProducts.length > 0 && (
              <div className="drawer-foot">
                <div className="notice">Checkout is a demo. No payment is collected and no real order is fulfilled.</div>
                <div className="total-row"><span>Total</span><span>{money(cartTotal)}</span></div>
                <button className="btn btn-primary btn-block" onClick={checkout}>Place demo order <ArrowRight size={16} /></button>
              </div>
            )}
          </div>
        </div>
      )}

      {panel === "account" && (
        <Modal title={user ? `Hi, ${user.name}` : "Your account"} onClose={() => setPanel(null)}>
          {!user ? (
            <div className="empty"><span>👋</span><strong>Sign in to see your account.</strong><p>Track orders, offers, wishlist and listings in one place.</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => { setPanel("auth"); setAuthMode("sign-in"); }}>Sign in</button>
            </div>
          ) : (
            <>
              <div className="tabs">
                {["Overview", "Listings", "Orders", "Offers", "Wishlist", "Following"].map((tab) => (
                  <button key={tab} className={`tab ${accountTab === tab ? "active" : ""}`} onClick={() => setAccountTab(tab)}>{tab}</button>
                ))}
              </div>
              {accountTab === "Overview" && (
                <div>
                  <div className="seller-box"><div className="avatar">{user.name.charAt(0)}</div><div style={{ flex: 1 }}><strong>{user.name}</strong><small>{user.email}</small></div><span className="status">Member</span></div>
                  <div className="grid" style={{ gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
                    <div className="step" style={{ padding: 16 }}><div className="stat"><strong>{orders.length}</strong><span>Orders</span></div></div>
                    <div className="step" style={{ padding: 16 }}><div className="stat"><strong>{wishlist.length}</strong><span>Saved</span></div></div>
                    <div className="step" style={{ padding: 16 }}><div className="stat"><strong>{offers.length}</strong><span>Offers</span></div></div>
                  </div>
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 18 }} onClick={() => { setUser(null); setPanel(null); toast("Signed out"); }}><UserRound size={14} /> Sign out</button>
                </div>
              )}
              {accountTab === "Listings" && (
                <div>
                  {products.filter((p) => p.sellerId === user.email).length === 0 ? (
                    <div className="empty"><span>📸</span><strong>No listings yet.</strong><button className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => setPanel("sell")}>List an item</button></div>
                  ) : products.filter((p) => p.sellerId === user.email).map((p) => (
                    <div className="list-row" key={p.id}><img src={p.image} alt="" /><div className="list-row-main"><strong>{p.title}</strong><small>{money(p.price)} · {p.status}</small></div><button className="btn btn-ghost btn-sm" onClick={() => { setProducts(products.filter((x) => x.id !== p.id)); toast("Listing removed"); }}><Trash2 size={14} /></button></div>
                  ))}
                </div>
              )}
              {accountTab === "Orders" && (
                <div>{orders.length === 0 ? <div className="empty"><span>📦</span><strong>No orders yet.</strong></div> : orders.map((o) => (
                  <div className="list-row" key={o.id}><div className="list-row-main"><strong>{o.id}</strong><small>{o.items.length} item(s) · {new Date(o.date).toLocaleDateString()}</small></div><span className="status">{o.status}</span><strong>{money(o.total)}</strong></div>
                ))}</div>
              )}
              {accountTab === "Offers" && (
                <div>{offers.length === 0 ? <div className="empty"><span>🏷️</span><strong>No offers yet.</strong></div> : offers.map((o) => {
                  const p = products.find((x) => x.id === o.productId);
                  return <div className="list-row" key={o.id}>{p && <img src={p.image} alt="" />}<div className="list-row-main"><strong>{p?.title ?? "Item"}</strong><small>Your offer: {money(o.amount)}</small></div><span className={`status ${o.status === "pending" ? "pending" : ""}`}>{o.status}</span></div>;
                })}</div>
              )}
              {accountTab === "Wishlist" && (
                <div>{wishlist.length === 0 ? <div className="empty"><span>❤️</span><strong>Nothing saved yet.</strong></div> : wishlist.map((id) => {
                  const p = products.find((x) => x.id === id);
                  return p ? <div className="list-row" key={id}><img src={p.image} alt="" /><div className="list-row-main"><strong>{p.title}</strong><small>{money(p.price)}</small></div><button className="btn btn-ghost btn-sm" onClick={() => toggleWishlist(id)}><X size={14} /></button></div> : null;
                })}</div>
              )}
              {accountTab === "Following" && (
                <div>{following.length === 0 ? <div className="empty"><span>🤝</span><strong>You’re not following anyone yet.</strong></div> : following.map((id) => {
                  const s = sellers.find((x) => x.id === id);
                  return s ? <div className="list-row" key={id}><div className="avatar">{s.name.charAt(0)}</div><div className="list-row-main"><strong>{s.name}</strong><small>{s.completed} sales · ★ {s.rating}</small></div><button className="btn btn-ghost btn-sm" onClick={() => toggleFollow(id)}>Unfollow</button></div> : null;
                })}</div>
              )}
            </>
          )}
        </Modal>
      )}

      {panel === "messages" && (
        <Modal title="Messages" onClose={() => setPanel(null)}>
          {!user ? (
            <div className="empty"><span>💬</span><strong>Sign in to chat with sellers.</strong><button className="btn btn-primary btn-sm" style={{ marginTop: 14 }} onClick={() => setPanel("auth")}>Sign in</button></div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 18 }}>
              <div>
                <label className="title" style={{ fontSize: 12, fontWeight: 700 }}>Conversations</label>
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                  {sellers.map((s) => <button key={s.id} className={`btn ${chatWith === s.id ? "btn-primary" : "btn-ghost"} btn-sm`} onClick={() => setChatWith(s.id)}>{s.name}</button>)}
                </div>
              </div>
              <div>
                <div style={{ minHeight: 220, maxHeight: 300, overflow: "auto", border: "1px solid var(--line)", borderRadius: 12, padding: 12, background: "var(--cream)" }}>
                  {thread.length === 0 ? <p style={{ color: "var(--muted)", fontSize: 13 }}>Say hello to {chatSeller.name} about a piece you love.</p> : thread.map((m) => (
                    <div key={m.id} style={{ textAlign: m.from === user.email ? "right" : "left", marginBottom: 10 }}>
                      <span style={{ display: "inline-block", background: m.from === user.email ? "var(--terra)" : "#fff", color: m.from === user.email ? "#fff" : "var(--ink)", padding: "8px 12px", borderRadius: 12, fontSize: 13, maxWidth: "85%" }}>{m.text}</span>
                    </div>
                  ))}
                </div>
                <form className="inline-form" style={{ marginTop: 10 }} onSubmit={sendMessage}>
                  <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder={`Message ${chatSeller.name}…`} />
                  <button className="btn btn-primary btn-sm" type="submit"><Send size={15} /></button>
                </form>
              </div>
            </div>
          )}
        </Modal>
      )}

      {panel === "admin" && (
        <Modal title="Moderation" onClose={() => setPanel(null)}>
          {!isAdmin ? (
            <div className="empty"><span>🔒</span><strong>Verified admins only.</strong><p>Sign in with an admin account to review reports.</p>
              <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={() => { setUser({ name: "Admin", email: "admin@genthrift.demo" }); toast("Demo admin enabled"); }}>Use demo admin view</button>
            </div>
          ) : (
            <div>
              <div className="tabs"><button className="tab active">Open reports ({reports.filter((r) => r.status === "open").length})</button></div>
              {reports.filter((r) => r.status === "open").length === 0 ? (
                <div className="empty"><span>✅</span><strong>All clear.</strong><p>No open reports right now.</p></div>
              ) : reports.filter((r) => r.status === "open").map((report) => {
                const p = products.find((x) => x.id === report.productId);
                return (
                  <div className="list-row" key={report.id}>
                    {p && <img src={p.image} alt="" />}
                    <div className="list-row-main"><strong>{p?.title ?? "Removed item"}</strong><small>{report.reason}</small></div>
                    <button className="btn btn-ghost btn-sm" onClick={() => moderate(report, "resolved")}><Check size={14} /> Keep</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => moderate(report, "removed")}><Trash2 size={14} /> Remove</button>
                  </div>
                );
              })}
              <div style={{ marginTop: 20, borderTop: "1px solid var(--line)", paddingTop: 16 }}>
                <label className="title" style={{ fontSize: 12, fontWeight: 700 }}>Listing inventory ({products.length})</label>
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{products.filter((p) => p.status === "published").length} published, {products.filter((p) => p.status === "sold").length} removed/sold.</p>
              </div>
            </div>
          )}
        </Modal>
      )}

      <div className="toast-stack">
        {toasts.map((message) => <div className="toast" key={message}>{message}</div>)}
      </div>
    </div>
  );
}
