import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Listing } from "../lib/api";
import { EmptyState, ProductCard, Spinner } from "../components/ui";

export function WishlistPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ listings: Listing[] }>("/wishlist")
      .then((data) => setListings(data.listings))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> Saved for later</div>
        <h1>Your wishlist.</h1>
        <p className="page-sub">Pieces you’re thinking about, kept in one place.</p>
      </div>
      {loading ? (
        <Spinner label="Opening your wishlist…" />
      ) : listings.length === 0 ? (
        <EmptyState icon="❤️" title="Nothing saved yet." action={<Link className="btn btn-primary btn-sm" to="/shop">Find something you love</Link>}>
          Tap the heart on any listing to keep it here.
        </EmptyState>
      ) : (
        <div className="grid grid-4">{listings.map((listing) => <ProductCard key={listing.id} listing={listing} />)}</div>
      )}
    </div>
  );
}
