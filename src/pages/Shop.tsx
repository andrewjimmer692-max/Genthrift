import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { api, categories, conditions, sizes, type Listing } from "../lib/api";
import { ProductCard, Spinner } from "../components/ui";

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = params.get("query") || "";
  const category = params.get("category") || "All";
  const size = params.get("size") || "";
  const condition = params.get("condition") || "all";
  const maxPrice = params.get("maxPrice") || "";
  const sort = params.get("sort") || "newest";

  useEffect(() => {
    setLoading(true);
    setError("");
    api<{ listings: Listing[] }>(`/listings?${params.toString()}`)
      .then((data) => setListings(data.listings))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  function clear() {
    setParams(new URLSearchParams());
  }

  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> The collection</div>
        <h1>{query ? `Results for “${query}”` : category === "All" ? "The collection" : `The ${category} edit`}</h1>
        <p className="page-sub">A considered edit of one-of-a-kind pieces from real closets. Filter by size, condition and budget.</p>
      </div>

      <div className="shop-layout">
        <aside className="filters">
          <h3><SlidersHorizontal size={17} /> Filters</h3>
          <div className="filter-group">
            <label className="title">Category</label>
            <div className="chips">
              {categories.map((item) => (
                <button
                  key={item.name}
                  className={`chip ${category === item.name ? "active" : ""}`}
                  onClick={() => update("category", item.name === "All" ? "" : item.name)}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="title">Size</label>
            <div className="chips">
              <button className={`chip ${!size ? "active" : ""}`} onClick={() => update("size", "")}>Any</button>
              {sizes.map((item) => (
                <button key={item} className={`chip ${size === item ? "active" : ""}`} onClick={() => update("size", item)}>{item}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="title">Condition</label>
            <div className="chips">
              <button className={`chip ${condition === "all" ? "active" : ""}`} onClick={() => update("condition", "")}>Any</button>
              {conditions.map((item) => (
                <button key={item} className={`chip ${condition === item ? "active" : ""}`} onClick={() => update("condition", item)}>{item}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="title">Max price</label>
            <input
              type="number"
              min="0"
              placeholder="Any price"
              value={maxPrice}
              onChange={(event) => update("maxPrice", event.target.value)}
            />
          </div>
          <button className="btn btn-ghost btn-block btn-sm" onClick={clear}>Clear all filters</button>
        </aside>

        <div>
          <div className="toolbar">
            <div>
              <h3>{listings.length} {listings.length === 1 ? "piece" : "pieces"} available</h3>
              {query && <p className="muted">Search: “{query}”</p>}
            </div>
            <div className="toolbar-right">
              <select value={sort} onChange={(event) => update("sort", event.target.value)} aria-label="Sort listings">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <Spinner label="Finding pieces…" />
          ) : error ? (
            <div className="empty"><span>⚠️</span><strong>Could not load listings</strong><p>{error}</p></div>
          ) : listings.length === 0 ? (
            <div className="empty">
              <span>🧺</span><strong>Nothing here yet.</strong>
              <p>Try clearing a filter or check back soon.</p>
              <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={clear}>Clear filters</button>
            </div>
          ) : (
            <div className="grid">
              {listings.map((listing) => <ProductCard key={listing.id} listing={listing} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
