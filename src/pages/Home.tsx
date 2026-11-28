import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { api, categories, type Listing } from "../lib/api";
import { ProductCard, Spinner } from "../components/ui";

const photo = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const heroImage = photo("photo-1445205170230-053b83016050", 1900);

const categoryImages: Record<string, string> = {
  Tops: photo("photo-1521572163474-6864f9cf17ab", 500),
  Bottoms: photo("photo-1541099649105-f69ad21f3246", 500),
  Dresses: photo("photo-1595777457583-95e059d581b8", 500),
  Outerwear: photo("photo-1551028719-00167b16eac5", 500),
  Shoes: photo("photo-1549298916-b41d501d3772", 500),
  Bags: photo("photo-1548036328-c9fa89d128fa", 500),
  Accessories: photo("photo-1601924994987-69e26d50dc26", 500),
};

const promises = [
  {
    icon: Sparkles,
    title: "One of one",
    copy: "Every piece is singular — sourced from real wardrobes, never re-produced.",
  },
  {
    icon: ShieldCheck,
    title: "The house promise",
    copy: "Described with honesty, protected by moderation, delivered with care.",
  },
  {
    icon: Leaf,
    title: "Quietly conscious",
    copy: "A longer life for beautiful clothes, and a lighter footprint for all of us.",
  },
];

export function HomePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ listings: Listing[] }>("/listings?sort=newest")
      .then((data) => setListings(data.listings))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, []);

  const sellers = new Set(listings.map((listing) => listing.seller.id)).size;
  const featured = listings.slice(0, 8);
  const categoryList = categories.filter((category) => category.name !== "All");

  return (
    <>
      <section className="luxe-hero">
        <img className="luxe-hero-image" src={heroImage} alt="A considered rail of pre-loved clothing" />
        <div className="luxe-hero-shade" />
        <div className="container luxe-hero-inner">
          <div className="luxe-hero-copy">
            <div className="eyebrow eyebrow-light"><span /> The curated marketplace · Est. 2026</div>
            <h1>Good things,<br /><em>again.</em></h1>
            <p className="luxe-hero-sub">
              Rare, considered pieces from real closets. Discover fashion with a past —
              and give your own favourites a second, beautiful life.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-gold" to="/shop">Explore the collection <ArrowRight size={16} /></Link>
              <Link className="btn btn-outline-light" to="/sell"><Plus size={16} /> Sell with us</Link>
            </div>
            <div className="hero-meta">
              <div><strong>{listings.length || "—"}</strong><span>Pieces in the edit</span></div>
              <div><strong>{sellers || "—"}</strong><span>Private closets</span></div>
              <div><strong>COD</strong><span>Paid on delivery</span></div>
            </div>
          </div>
          <div className="hero-side-note">
            <span>Curated pre-loved</span>
            <i />
            <span>Jaipur · India</span>
          </div>
        </div>
      </section>

      <div className="luxe-ticker">
        <div className="luxe-ticker-track">
          {[0, 1].map((copy) => (
            <div className="luxe-ticker-set" key={copy} aria-hidden={copy === 1}>
              <span>One-of-a-kind finds</span><b>✦</b>
              <span>Verified closets</span><b>✦</b>
              <span>Fair prices</span><b>✦</b>
              <span>Lower footprint</span><b>✦</b>
              <span>Real clothes, real stories</span><b>✦</b>
            </div>
          ))}
        </div>
      </div>

      <section className="section category-section" id="categories">
        <div className="container">
          <div className="section-head section-head-luxe">
            <div>
              <div className="eyebrow"><span /> The wardrobe</div>
              <h2>Shop the <em>edit</em></h2>
            </div>
            <p>Small categories. Rare pieces. Endless personality.</p>
          </div>
          <div className="cat-tiles">
            {categoryList.map((category) => (
              <Link
                key={category.name}
                className="cat-tile"
                to={`/shop?category=${encodeURIComponent(category.name)}`}
              >
                <img src={categoryImages[category.name]} alt="" loading="lazy" />
                <span className="cat-tile-shade" />
                <span className="cat-tile-number">{category.name === "Outerwear" ? "04" : "✦"}</span>
                <span className="cat-tile-label">{category.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section latest-section">
        <div className="container">
          <div className="section-head section-head-luxe">
            <div>
              <div className="eyebrow"><span /> Just arrived</div>
              <h2>The latest <em>finds</em></h2>
              <p>Newly listed, never repeated. Once it’s gone, it’s gone.</p>
            </div>
            <Link className="link-arrow" to="/shop">View the collection <ArrowRight size={14} /></Link>
          </div>
          {loading ? (
            <Spinner label="Gathering the edit…" />
          ) : featured.length === 0 ? (
            <div className="empty"><span>✦</span><strong>The first pieces are on their way.</strong><p>Be the first to list something beautiful.</p></div>
          ) : (
            <div className="grid grid-4">
              {featured.map((listing) => <ProductCard key={listing.id} listing={listing} />)}
            </div>
          )}
        </div>
      </section>

      <section className="luxe-standard" id="how">
        <div className="container standard-grid">
          <div className="standard-intro">
            <div className="eyebrow eyebrow-light"><span /> The Genthrift standard</div>
            <h2>Quietly<br /><em>extraordinary.</em></h2>
            <p>
              We believe the most beautiful wardrobe is the one that already exists.
              Genthrift brings together considered pieces and the people ready to love them next.
            </p>
            <Link className="btn btn-gold" to="/how">Our philosophy <ArrowRight size={16} /></Link>
          </div>
          <div className="standard-steps">
            <div className="standard-step">
              <span>01</span>
              <div><h3>Find your piece</h3><p>Browse private closets by category, size and condition.</p></div>
            </div>
            <div className="standard-step">
              <span>02</span>
              <div><h3>Make it yours</h3><p>Buy outright or make an offer. Pay only when it arrives.</p></div>
            </div>
            <div className="standard-step">
              <span>03</span>
              <div><h3>Pass it on</h3><p>When you’re done, list it again and keep the story moving.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="luxe-cta">
            <div className="luxe-cta-image">
              <img src={photo("photo-1483985988355-763728e1935b", 1000)} alt="A considered wardrobe" loading="lazy" />
            </div>
            <div className="luxe-cta-copy">
              <div className="eyebrow eyebrow-light"><span /> The atelier</div>
              <h2>Your closet has<br /><em>stories left.</em></h2>
              <p>List a piece today and let someone else write its next chapter.</p>
              <Link className="btn btn-gold" to="/sell">Start selling <ArrowRight size={16} /></Link>
              <small>No seller fees · Guided listing · Cash on delivery</small>
            </div>
          </div>
        </div>
      </section>

      <section className="section house-promises">
        <div className="container promises-grid">
          {promises.map(({ icon: Icon, title, copy }) => (
            <div className="promise" key={title}>
              <Icon size={20} />
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
