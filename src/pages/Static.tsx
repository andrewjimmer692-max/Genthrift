import { Link } from "react-router-dom";
import { ArrowRight, Leaf, ShieldCheck, Truck, Wallet } from "lucide-react";

export function HowPage() {
  return (
    <div className="container page">
      <div className="page-head compact">
        <div className="eyebrow"><span /> How it works</div>
        <h1>Buy well. Sell simply.</h1>
        <p className="page-sub">A real marketplace with accounts, listings and orders — built to keep good clothes in rotation.</p>
      </div>

      <div className="steps" style={{ marginBottom: 46 }}>
        <div className="step"><div className="step-num">01</div><h3>Create an account</h3><p>Sign up with your email. Your password is hashed with scrypt and your session is HTTP-only.</p></div>
        <div className="step"><div className="step-num">02</div><h3>List or shop</h3><p>Upload a photo and publish a listing in under a minute, or browse real pieces from real closets.</p></div>
        <div className="step"><div className="step-num">03</div><h3>Order and deliver</h3><p>Checkout with your delivery details. Sellers confirm, ship and complete the order. Pay on delivery.</p></div>
      </div>

      <div className="features">
        <div className="feature"><ShieldCheck size={22} /><h3>Report and review</h3><p>Every listing can be reported. Admin moderation can resolve or remove it.</p></div>
        <div className="feature"><Wallet size={22} /><h3>No card details</h3><p>Orders use cash on delivery. No payment credentials are collected by this app.</p></div>
        <div className="feature"><Truck size={22} /><h3>Order tracking</h3><p>Buyers see placed, confirmed, shipped and completed states in their account.</p></div>
        <div className="feature"><Leaf size={22} /><h3>Circular by default</h3><p>Every purchase keeps a wearable piece out of landfill and in circulation.</p></div>
      </div>

      <div className="cta" style={{ marginTop: 46 }}>
        <div><h2>Ready to start?</h2><p>Browse the shop or list something from your closet.</p></div>
        <div className="action-row">
          <Link className="btn btn-primary" to="/shop">Shop <ArrowRight size={16} /></Link>
          <Link className="btn btn-outline" to="/sell" style={{ borderColor: "#fff", color: "#fff" }}>Sell</Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="container page">
      <div className="empty" style={{ padding: "100px 20px" }}>
        <span>🧭</span>
        <strong>Page not found</strong>
        <p>The link may be old, or the listing may have sold.</p>
        <Link className="btn btn-primary btn-sm" style={{ marginTop: 16 }} to="/">Back home</Link>
      </div>
    </div>
  );
}
