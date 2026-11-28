import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Heart, Star, X } from "lucide-react";
import { api, initials, money, type Listing } from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return <div className="loading"><span className="spinner" /> {label}</div>;
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span>{icon}</span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  return (
    <span className="stars" title={rating ? `${rating} out of 5` : "No reviews yet"}>
      <Star size={13} fill={rating ? "currentColor" : "none"} />
      {rating ? <strong>{rating}</strong> : <span>New</span>}
      {typeof count === "number" && <span className="muted">({count})</span>}
    </span>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials(name)}
    </span>
  );
}

export function VerifiedName({ name, verified }: { name: string; verified?: boolean }) {
  return (
    <span className="verified-name">
      {name}
      {verified && <BadgeCheck size={14} className="verified" />}
    </span>
  );
}

export function ProductCard({ listing }: { listing: Listing }) {
  const { user } = useAuth();
  const toast = useToast();
  const [wished, setWished] = useState(!!listing.wished);
  const [busy, setBusy] = useState(false);

  async function toggleWishlist(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast("Sign in to save items to your wishlist.", "error");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      if (wished) {
        await api(`/wishlist/${listing.id}`, { method: "DELETE" });
        setWished(false);
      } else {
        await api(`/wishlist/${listing.id}`, { method: "POST" });
        setWished(true);
      }
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Link className="card" to={`/listing/${listing.id}`}>
      <div className="card-img">
        <img src={listing.imageUrl} alt={listing.title} loading="lazy" />
        <span className="card-tag">{listing.condition}</span>
        <button
          type="button"
          className={`card-heart ${wished ? "on" : ""}`}
          onClick={toggleWishlist}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart size={16} fill={wished ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="card-body">
        <div className="card-cat">
          {listing.category} · {listing.size}
        </div>
        <h3 className="card-title">{listing.title}</h3>
        <div className="card-meta">
          <span className="price">{money(listing.price)}</span>
          <span className="seller-line">
            {listing.seller.reviewCount > 0 && <Stars rating={listing.seller.rating} />}
            {listing.seller.name}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function Modal({
  title,
  onClose,
  children,
  narrow = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <div className="overlay center" onMouseDown={onClose}>
      <div className={`modal ${narrow ? "narrow" : ""}`} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "open" || status === "placed" || status === "pending"
      ? "pending"
      : status === "removed" || status === "cancelled" || status === "declined"
        ? "danger"
        : "";
  return <span className={`status ${tone}`}>{status}</span>;
}
