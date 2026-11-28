import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { api, type User } from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";

function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="container auth-page">
      <div className="auth-card">
        <div className="eyebrow"><span /> Welcome to Genthrift</div>
        <h1>{title}</h1>
        <p className="page-sub">{subtitle}</p>
        {children}
        <div className="auth-trust">
          <span><ShieldCheck size={14} /> Secure, HTTP-only sessions</span>
          <span><Lock size={14} /> Passwords hashed with scrypt</span>
        </div>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside-img">
          <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80" alt="Clothing rail" />
        </div>
        <div className="auth-quote">
          <p>“The best wardrobe is the one that already exists.”</p>
          <span>— Genthrift</span>
        </div>
      </aside>
    </div>
  );
}

export function LoginPage() {
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/account";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api<{ user: User }>("/auth/login", { method: "POST", body: { email, password } });
      setUser(data.user);
      toast(`Welcome back, ${data.user.name.split(" ")[0]}.`);
      navigate(next, { replace: true });
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Sign in." subtitle="Your closets, orders and conversations in one place.">
      <form onSubmit={submit}>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /></div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <ArrowRight size={16} /></button>
      </form>
      <p className="auth-switch">New here? <Link to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
      <div className="demo-creds">
        <strong>Demo accounts</strong>
        <span>Buyer: buyer@genthrift.local / demo1234</span>
        <span>Seller: mira@genthrift.local / demo1234</span>
        <span>Admin: admin@genthrift.local / admin1234</span>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/account";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api<{ user: User }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      setUser(data.user);
      toast("Welcome to Genthrift!");
      navigate(next, { replace: true });
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Join the circle." subtitle="Buy well, sell simply, and keep good clothes moving.">
      <form onSubmit={submit}>
        <div className="field"><label>Your name</label><input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" /></div>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required autoComplete="new-password" /><small className="muted">At least 6 characters.</small></div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"} <ArrowRight size={16} /></button>
      </form>
      <p className="auth-switch">Already a member? <Link to={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
    </AuthShell>
  );
}
