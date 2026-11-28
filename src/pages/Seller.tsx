import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BadgeCheck, MessageCircle, Star, UserPlus, UserMinus } from "lucide-react";
import { api, timeAgo, type Listing, type Review, type SellerProfile } from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";
import { Avatar, EmptyState, ProductCard, Spinner } from "../components/ui";

export function SellerPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    setLoading(true);
    api<{ seller: SellerProfile; listings: Listing[]; reviews: Review[] }>(`/sellers/${id}`)
      .then((data) => {
        setSeller(data.seller);
        setListings(data.listings);
        setReviews(data.reviews);
        setFollowing(data.seller.following);
      })
      .catch((error: Error) => toast(error.message, "error"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function toggleFollow() {
    if (!seller) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/seller/${seller.id}`)}`);
      return;
    }
    try {
      if (following) {
        await api(`/sellers/${seller.id}/follow`, { method: "DELETE" });
        setFollowing(false);
        toast("Unfollowed seller.");
      } else {
        await api(`/sellers/${seller.id}/follow`, { method: "POST" });
        setFollowing(true);
        toast("Following seller.");
      }
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  if (loading) return <div className="container page"><Spinner label="Opening this closet…" /></div>;
  if (!seller) return <div className="container page"><EmptyState icon="🔍" title="Seller not found" /></div>;
  const listingNoun = seller.activeListings === 1 ? "listing" : "listings";

  return (
    <div className="container page">
      <button className="back-link" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Back</button>
      <div className="seller-hero">
        <Avatar name={seller.name} size={82} />
        <div style={{ flex: 1 }}>
          <div className="eyebrow"><span /> Seller closet</div>
          <h1>{seller.name} {seller.reviewCount > 0 && <BadgeCheck className="verified" size={24} />}</h1>
          <p className="muted">{seller.bio || "A closet of good things looking for their next chapter."}</p>
          <div className="seller-stats">
            <span><strong>{seller.rating ?? "—"}</strong><small>Rating</small></span>
            <span><strong>{seller.reviewCount}</strong><small>Reviews</small></span>
            <span><strong>{seller.completedSales}</strong><small>Sales</small></span>
            <span><strong>{seller.followerCount}</strong><small>Followers</small></span>
          </div>
        </div>
        <div className="action-row">
          <button className={`btn ${following ? "btn-ghost" : "btn-primary"} btn-sm`} onClick={toggleFollow}>
            {following ? <UserMinus size={15} /> : <UserPlus size={15} />} {following ? "Following" : "Follow"}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => user ? navigate(`/messages?to=${seller.id}`) : navigate(`/login?next=${encodeURIComponent(`/messages?to=${seller.id}`)}`)}>
            <MessageCircle size={15} /> Message
          </button>
        </div>
      </div>

      <section className="section" style={{ paddingTop: 30 }}>
        <div className="section-head"><div><h2>Inside {seller.name}</h2><p>{seller.activeListings} active {listingNoun}.</p></div></div>
        {listings.length === 0 ? (
          <EmptyState icon="🧺" title="Nothing listed right now.">Check back soon.</EmptyState>
        ) : (
          <div className="grid grid-4">{listings.map((listing) => <ProductCard key={listing.id} listing={listing} />)}</div>
        )}
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-head"><div><h2>Reviews</h2><p>From buyers who shopped this closet.</p></div></div>
        {reviews.length === 0 ? (
          <EmptyState icon="⭐" title="No reviews yet.">This seller is new. Be the first to buy and review.</EmptyState>
        ) : (
          <div className="review-grid">
            {reviews.map((review, index) => (
              <div className="review-card" key={`${review.reviewerName}-${index}`}>
                <div className="review-head">
                  <Avatar name={review.reviewerName} size={34} />
                  <div><strong>{review.reviewerName}</strong><small>{timeAgo(review.createdAt)}</small></div>
                  <span className="review-stars"><Star size={12} fill="currentColor" /> {review.rating}</span>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
