import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Flag,
  Heart,
  Leaf,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import { api, money, timeAgo, type Listing, type Review } from "../lib/api";
import { useAuth, useCart, useToast } from "../context/AppContext";
import { Avatar, EmptyState, Modal, Spinner } from "../components/ui";

export function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const [listing, setListing] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offer, setOffer] = useState("");
  const [offerBusy, setOfferBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [wished, setWished] = useState(false);

  useEffect(() => {
    setLoading(true);
    api<{ listing: Listing; sellerReviews: Review[] }>(`/listings/${id}`)
      .then((data) => {
        setListing(data.listing);
        setReviews(data.sellerReviews);
        setWished(!!data.listing.wished);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  function requireUser() {
    if (user) return true;
    navigate(`/login?next=${encodeURIComponent(`/listing/${id}`)}`);
    return false;
  }

  async function addToCart() {
    if (!listing || !requireUser()) return;
    try {
      await cart.add(listing.id);
      toast("Added to your bag.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function toggleWishlist() {
    if (!listing || !requireUser()) return;
    try {
      if (wished) {
        await api(`/wishlist/${listing.id}`, { method: "DELETE" });
        setWished(false);
        toast("Removed from wishlist.");
      } else {
        await api(`/wishlist/${listing.id}`, { method: "POST" });
        setWished(true);
        toast("Saved to wishlist.");
      }
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function submitOffer(event: FormEvent) {
    event.preventDefault();
    if (!listing || !requireUser()) return;
    const amount = Number(offer);
    if (!amount || amount <= 0) {
      toast("Enter a valid offer amount.", "error");
      return;
    }
    setOfferBusy(true);
    try {
      await api(`/listings/${listing.id}/offers`, { method: "POST", body: { amount } });
      setOffer("");
      toast("Offer sent to the seller.");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setOfferBusy(false);
    }
  }

  async function submitReport(event: FormEvent) {
    event.preventDefault();
    if (!listing || !requireUser()) return;
    try {
      await api("/reports", { method: "POST", body: { listingId: listing.id, reason: reportReason } });
      setReportOpen(false);
      setReportReason("");
      toast("Report submitted for review.");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  if (loading) return <div className="container page"><Spinner label="Opening this piece…" /></div>;
  if (error || !listing) {
    return (
      <div className="container page">
        <EmptyState icon="🔍" title="Listing not found" action={<Link className="btn btn-primary btn-sm" to="/shop">Back to shop</Link>}>
          {error || "This piece may have been removed."}
        </EmptyState>
      </div>
    );
  }

  const isOwn = user?.id === listing.seller.id;

  return (
    <div className="container page">
      <button className="back-link" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Back</button>
      <div className="product-detail-page">
        <div className="detail-image">
          <img src={listing.imageUrl} alt={listing.title} />
          <span className="card-tag">{listing.condition}</span>
        </div>
        <div className="detail-info">
          <div className="card-cat">{listing.category} · {listing.size} · {timeAgo(listing.createdAt)}</div>
          <h1 className="detail-title">{listing.title}</h1>
          <div className="detail-price">{money(listing.price)}</div>
          <p className="detail-desc">{listing.description}</p>
          <div className="detail-tags">
            <span className="tag"><Sparkles size={12} /> One of a kind</span>
            <span className="tag"><ShieldCheck size={12} /> Buyer protection</span>
            <span className="tag"><Leaf size={12} /> Pre-loved</span>
          </div>

          <Link className="seller-box" to={`/seller/${listing.seller.id}`}>
            <Avatar name={listing.seller.name} />
            <div style={{ flex: 1 }}>
              <strong>
                {listing.seller.name}
                {listing.seller.reviewCount > 0 && <BadgeCheck className="verified" size={15} />}
              </strong>
              <small>
                {listing.seller.rating ? <><Star size={12} fill="currentColor" /> {listing.seller.rating} · {listing.seller.reviewCount} reviews · </> : "New seller · "}
                {listing.seller.completedSales} completed sales
              </small>
            </div>
            <span className="link-arrow">View closet</span>
          </Link>

          {isOwn ? (
            <div className="notice">This is your listing. Manage it from your <Link to="/account?tab=listings">seller dashboard</Link>.</div>
          ) : (
            <div className="detail-actions">
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={addToCart} disabled={listing.status !== "active"}>
                <ShoppingBag size={17} /> {listing.status === "active" ? "Add to bag" : "Sold"}
              </button>
              <button className="btn btn-ghost" onClick={toggleWishlist} aria-label="Wishlist">
                <Heart size={18} fill={wished ? "currentColor" : "none"} />
              </button>
              <button className="btn btn-ghost" onClick={() => requireUser() && navigate(`/messages?to=${listing.seller.id}`)} aria-label="Message seller">
                <MessageCircle size={18} />
              </button>
              <button className="btn btn-ghost" onClick={() => requireUser() && setReportOpen(true)} aria-label="Report listing">
                <Flag size={18} />
              </button>
            </div>
          )}

          {!isOwn && listing.status === "active" && (
            <div className="offer-box">
              <div className="offer-head">
                <div>
                  <strong>Make an offer</strong>
                  <p>Send a fair price. The seller can accept or decline.</p>
                </div>
                <span className="muted">Listed {money(listing.price)}</span>
              </div>
              <form className="inline-form" onSubmit={submitOffer}>
                <input
                  type="number"
                  min="1"
                  placeholder={`e.g. ${Math.round(listing.price * 0.85)}`}
                  value={offer}
                  onChange={(event) => setOffer(event.target.value)}
                />
                <button className="btn btn-outline btn-sm" type="submit" disabled={offerBusy}>
                  {offerBusy ? "Sending…" : "Send offer"}
                </button>
              </form>
            </div>
          )}

          <div className="trust-row">
            <span><ShieldCheck size={16} /> Report a problem</span>
            <span><MessageCircle size={16} /> Message the seller</span>
            <span><Leaf size={16} /> Keep it in rotation</span>
          </div>
        </div>
      </div>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <div><h2>Seller reviews</h2><p>What buyers say about {listing.seller.name}.</p></div>
        </div>
        {reviews.length === 0 ? (
          <EmptyState icon="⭐" title="No reviews yet">This seller is new. Be the first to buy and review.</EmptyState>
        ) : (
          <div className="review-grid">
            {reviews.map((review, index) => (
              <div className="review-card" key={`${review.reviewerName}-${index}`}>
                <div className="review-head">
                  <Avatar name={review.reviewerName} size={34} />
                  <div><strong>{review.reviewerName}</strong><small>{timeAgo(review.createdAt)}</small></div>
                  <span className="review-stars">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {reportOpen && (
        <Modal title="Report this listing" onClose={() => setReportOpen(false)} narrow>
          <form onSubmit={submitReport}>
            <div className="field">
              <label>What’s wrong with this listing?</label>
              <textarea
                value={reportReason}
                onChange={(event) => setReportReason(event.target.value)}
                placeholder="Describe the issue…"
                required
              />
            </div>
            <button className="btn btn-primary btn-block" type="submit">Submit report</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
