import { useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Heart,
  Leaf,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { useAuth, useCart } from "../context/AppContext";
import { Spinner } from "./ui";

export function Logo() {
  return (
    <Link className="brand" to="/" aria-label="Genthrift home">
      <span className="brand-mark">G</span>
      <span className="brand-word">Genthrift</span>
    </Link>
  );
}

function Header() {
  const { user } = useAuth();
  const { count } = useCart();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/shop?query=${encodeURIComponent(value)}` : "/shop");
    setOpen(false);
    setSearchOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner container">
        <nav className="nav nav-left">
          <NavLink to="/shop">Collection</NavLink>
          <NavLink to="/shop?category=Outerwear">Outerwear</NavLink>
          <NavLink to="/sell">Sell</NavLink>
          <NavLink to="/how">The House</NavLink>
        </nav>
        <Logo />
        <div className="header-actions">
          <button
            className={`icon-btn ${searchOpen ? "is-active" : ""}`}
            onClick={() => setSearchOpen((value) => !value)}
            aria-label="Search"
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X size={17} /> : <Search size={17} />}
          </button>
          <Link className="icon-btn" to="/messages" aria-label="Messages">
            <MessageCircle size={17} />
          </Link>
          <Link className="icon-btn" to={user ? "/account" : "/login"} aria-label="Account">
            <UserRound size={17} />
          </Link>
          <Link className="icon-btn" to="/cart" aria-label="Shopping bag">
            <ShoppingBag size={17} />
            {count > 0 && <span className="badge">{count}</span>}
          </Link>
          <button className="icon-btn menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>
      {searchOpen && (
        <div className="search-drawer">
          <form className="container search-form" onSubmit={submit}>
            <Search size={19} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the collection — try “leather”, “silk”, or “size M”…"
              aria-label="Search listings"
              autoFocus
            />
            <button className="btn btn-primary btn-sm" type="submit">Search</button>
          </form>
        </div>
      )}
      {open && (
        <div className="mobile-nav">
          <Link to="/shop" onClick={() => setOpen(false)}>The Collection</Link>
          <Link to="/shop?category=Outerwear" onClick={() => setOpen(false)}>Outerwear</Link>
          <Link to="/sell" onClick={() => setOpen(false)}>Sell an item</Link>
          <Link to="/how" onClick={() => setOpen(false)}>The House</Link>
          <Link to="/messages" onClick={() => setOpen(false)}>Messages</Link>
          <Link to={user ? "/account" : "/login"} onClick={() => setOpen(false)}>
            {user ? "My account" : "Sign in"}
          </Link>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { user } = useAuth();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p style={{ marginTop: 16, maxWidth: 300 }}>
              A quiet marketplace for extraordinary pre-loved pieces. Good things, again — one
              closet at a time.
            </p>
            <p className="footer-note">
              <Leaf size={14} style={{ verticalAlign: "middle" }} /> Made for a lighter footprint.
            </p>
          </div>
          <div>
            <h4>The Collection</h4>
            <Link to="/shop">All pieces</Link>
            <Link to="/shop?category=Outerwear">Outerwear</Link>
            <Link to="/shop?category=Bags">Bags</Link>
            <Link to="/shop?sort=price-low">Under ₹2,000</Link>
          </div>
          <div>
            <h4>The Atelier</h4>
            <Link to="/sell">Sell with us</Link>
            <Link to="/how">Our standard</Link>
            <Link to="/account?tab=listings">Seller dashboard</Link>
            <Link to="/account?tab=sales">Manage sales</Link>
          </div>
          <div>
            <h4>Your Account</h4>
            <Link to={user ? "/account" : "/login"}>{user ? "My account" : "Sign in"}</Link>
            <Link to="/messages">Messages</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/admin">House admin</Link>
          </div>
        </div>
        <div className="footer-word" aria-hidden="true">Genthrift</div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Genthrift. Curated pre-loved fashion.</span>
          <span>Secure sessions · Cash on delivery · No card details collected</span>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div>
      <div className="announce">
        Complimentary delivery over ₹2,000 · Curated pre-loved fashion
      </div>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="container page">
        <Spinner label="Checking your session…" />
      </div>
    );
  }
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="container page">
        <Spinner label="Checking your session…" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login?next=%2Fadmin" replace />;
  if (user.role !== "admin") {
    return (
      <div className="container page">
        <div className="empty">
          <span>🔒</span>
          <strong>Admin access required</strong>
          <p>Sign in with the admin account to moderate listings.</p>
          <p className="muted">Demo admin: admin@genthrift.local / admin1234</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-head">
      {eyebrow && <div className="eyebrow"><span /> {eyebrow}</div>}
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export function QuickLinks() {
  return (
    <div className="quick-links">
      <Link to="/wishlist"><Heart size={15} /> Wishlist</Link>
      <Link to="/messages"><MessageCircle size={15} /> Messages</Link>
      <Link to="/sell"><Store size={15} /> Sell</Link>
      <Link to="/admin"><ShieldCheck size={15} /> Admin</Link>
    </div>
  );
}
