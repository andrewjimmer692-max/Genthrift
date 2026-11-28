import express from "express";
import multer from "multer";
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const dataDir = process.env.DATA_DIR || path.join(root, "data");
const uploadsDir = path.join(dataDir, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

/* ------------------------------ house owner ------------------------------ */
const SUPER_ADMIN_EMAIL = String(
  process.env.SUPER_ADMIN_EMAIL || "andrewjimmer692@gmail.com",
).toLowerCase();
const isProduction = process.env.NODE_ENV === "production";
const SUPER_ADMIN_PASSWORD =
  process.env.SUPER_ADMIN_PASSWORD || (isProduction ? "" : "admin1234");
if (isProduction && !SUPER_ADMIN_PASSWORD) {
  console.error("SUPER_ADMIN_PASSWORD must be set when NODE_ENV=production.");
  process.exit(1);
}

const db = new DatabaseSync(path.join(dataDir, "genthrift.db"));
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  avatar_url TEXT,
  bio TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  category TEXT NOT NULL,
  size TEXT NOT NULL,
  condition TEXT NOT NULL,
  image_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cart_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, listing_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES users(id),
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'placed',
  shipping_name TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  shipping_phone TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL,
  seller_id TEXT NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  price INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS wishlist (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, listing_id)
);
CREATE TABLE IF NOT EXISTS follows (
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (follower_id, seller_id)
);
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  listing_id TEXT NOT NULL,
  reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  comment TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (order_id, reviewer_id, seller_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id TEXT,
  body TEXT NOT NULL,
  read_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
`);

const now = () => Date.now();
const uid = () => crypto.randomUUID();
const orderId = () => `GT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(candidate, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const str = (value, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const int = (value) => {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) ? n : NaN;
};
const publicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  superAdmin: String(row.email).toLowerCase() === SUPER_ADMIN_EMAIL,
  avatarUrl: row.avatar_url || null,
  bio: row.bio || null,
});

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = now() + 1000 * 60 * 60 * 24 * 30;
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    expiresAt,
  );
  return token;
}
function parseCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
function setSessionCookie(res, token, maxAgeSeconds) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `gh_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

function listingDto(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    category: row.category,
    size: row.size,
    condition: row.condition,
    imageUrl: row.image_url,
    status: row.status,
    createdAt: row.created_at,
    seller: {
      id: row.seller_id,
      name: row.sellerName || row.seller_name || "",
      avatarUrl: row.sellerAvatar || row.seller_avatar || null,
      rating: row.sellerRating != null ? Number(Number(row.sellerRating).toFixed(1)) : null,
      reviewCount: Number(row.reviewCount ?? 0),
      completedSales: Number(row.completedSales ?? 0),
    },
  };
}

const listingSelect = `
  SELECT l.*, u.name AS sellerName, u.avatar_url AS sellerAvatar,
    (SELECT AVG(rating) FROM reviews r WHERE r.seller_id = l.seller_id) AS sellerRating,
    (SELECT COUNT(*) FROM reviews r WHERE r.seller_id = l.seller_id) AS reviewCount,
    (SELECT COUNT(*) FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE oi.seller_id = l.seller_id AND o.status = 'completed') AS completedSales
  FROM listings l JOIN users u ON u.id = l.seller_id
`;

function getListingRow(id) {
  return db.prepare(`${listingSelect} WHERE l.id = ?`).get(id);
}

/* ------------------------------- seed data ------------------------------- */

function seed() {
  const count = db.prepare("SELECT COUNT(*) AS c FROM users").get().c;
  if (count > 0) return;

  const demoUsers = [
    { name: "Mira's Closet", email: "mira@genthrift.local", password: "demo1234", bio: "Curating soft, lived-in pieces from Jaipur." },
    { name: "Rag & Rose", email: "rag@genthrift.local", password: "demo1234", bio: "Vintage with a romantic streak." },
    { name: "The Rewear Room", email: "rewear@genthrift.local", password: "demo1234", bio: "Everyday staples, ready for round two." },
    { name: "Anouk Vintage", email: "anouk@genthrift.local", password: "demo1234", bio: "Collector of 90s leather, silk and stories." },
    { name: "Demo Buyer", email: "buyer@genthrift.local", password: "demo1234", bio: "Here for good clothes and better stories." },
    { name: "Aarav Mehta", email: "aarav@genthrift.local", password: "demo1234", bio: "Collector of denim and quiet classics." },
    { name: "Noor Kapoor", email: "noor@genthrift.local", password: "demo1234", bio: "Searching for pieces with a past." },
    {
      name: "Genthrift Admin",
      email: process.env.ADMIN_EMAIL || "admin@genthrift.local",
      password: process.env.ADMIN_PASSWORD || "admin1234",
      role: "admin",
      bio: "Keeping the marketplace kind.",
    },
  ];
  const ids = {};
  const insertUser = db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, bio, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  for (const u of demoUsers) {
    const id = uid();
    ids[u.email] = id;
    insertUser.run(id, u.name, u.email, hashPassword(u.password), u.role || "user", u.bio, now());
  }

  const photo = (id, w = 900) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
  const listings = [
    ["Vintage denim tote", 890, "Bags", "One size", "Good", photo("photo-1553062407-98eeb64c6a62"), "mira@genthrift.local", "A softly worn denim tote with room for everything. Reinforced straps, no tears, just the right amount of character."],
    ["Oversized rugby shirt", 1240, "Tops", "M", "Like new", photo("photo-1521572163474-6864f9cf17ab"), "rag@genthrift.local", "Heavyweight cotton rugby in a faded burgundy stripe. Worn twice, washed once, ready for its second life."],
    ["90s leather bomber", 3450, "Outerwear", "L", "Good", photo("photo-1551028719-00167b16eac5"), "anouk@genthrift.local", "A genuine vintage leather bomber with a lived-in finish. Zips smoothly, lining intact. A true statement layer."],
    ["Classic white sneakers", 1890, "Shoes", "39", "Like new", photo("photo-1549298916-b41d501d3772"), "rewear@genthrift.local", "Minimal white leather sneakers, gently worn. Cleaned and ready to go. Comfortable for everyday errands."],
    ["Linen summer dress", 1580, "Dresses", "S", "New with tags", photo("photo-1595777457583-95e059d581b8"), "rag@genthrift.local", "Breezy linen midi dress in oat. Never worn, tags still attached. Perfect for warm afternoons."],
    ["Corduroy field jacket", 2150, "Outerwear", "M", "Good", photo("photo-1544923246-77307dd654cb"), "mira@genthrift.local", "Forest green corduroy with a worn-in softness. Four pockets, sturdy buttons, plenty of life left."],
    ["Hand-knit wool cardigan", 1720, "Tops", "One size", "Like new", photo("photo-1576566588028-4147f3842f27"), "anouk@genthrift.local", "A cozy, hand-knit cardigan in warm honey. Slight pilling on the sleeve, otherwise beautiful."],
    ["High-waist straight jeans", 1350, "Bottoms", "28", "Good", photo("photo-1541099649105-f69ad21f3246"), "rewear@genthrift.local", "Classic mid-blue denim with a flattering high waist. No holes, light fading at the knees."],
    ["Structured canvas tote", 760, "Bags", "One size", "Like new", photo("photo-1548036328-c9fa89d128fa"), "mira@genthrift.local", "A sturdy everyday tote in natural canvas. Interior pocket, clean lining, barely used."],
    ["Silk scarf, botanical print", 980, "Accessories", "One size", "New with tags", photo("photo-1601924994987-69e26d50dc26"), "anouk@genthrift.local", "A vibrant botanical silk square. Never worn, original tag attached. Makes any outfit feel considered."],
    ["Chunky knit beanie", 540, "Accessories", "One size", "Good", photo("photo-1576871337622-98d48d1cf531"), "rag@genthrift.local", "A soft charcoal beanie with plenty of stretch. Great condition, no pilling."],
    ["Pleated midi skirt", 1180, "Bottoms", "M", "Like new", photo("photo-1583496661160-fb5886a13d68"), "rewear@genthrift.local", "Flowy pleated skirt in sage. Elastic waist, full lining, worn only a handful of times."],
  ];
  const insertListing = db.prepare(
    "INSERT INTO listings (id, seller_id, title, description, price, category, size, condition, image_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)",
  );
  const listingIds = [];
  listings.forEach((row, index) => {
    const id = uid();
    listingIds.push(id);
    insertListing.run(
      id,
      ids[row[6]],
      row[0],
      row[7],
      row[1],
      row[2],
      row[3],
      row[4],
      row[5],
      now() - index * 1000 * 60 * 60 * 7,
    );
  });

  const insertReview = db.prepare(
    "INSERT OR IGNORE INTO reviews (id, order_id, listing_id, reviewer_id, seller_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const sellerIds = [
    ["mira@genthrift.local", 5, "Beautifully packed and exactly as described."],
    ["rag@genthrift.local", 5, "The rugby shirt is even better in person."],
    ["anouk@genthrift.local", 4, "Gorgeous jacket, quick replies, smooth handoff."],
    ["rewear@genthrift.local", 5, "Great quality and a really kind seller."],
  ];
  sellerIds.forEach(([email, rating, comment], index) => {
    insertReview.run(
      uid(),
      `seed-${index}`,
      listingIds[index],
      ids["buyer@genthrift.local"],
      ids[email],
      rating,
      comment,
      now() - 1000 * 60 * 60 * 24 * (4 + index),
    );
  });

  /* ------------------------- house ledger history ------------------------- */
  const DAY = 1000 * 60 * 60 * 24;
  const archived = [
    ["Silk slip dress", 2400, "Dresses", "S", "Like new", photo("photo-1566174053879-31528523f8ae"), "rag@genthrift.local", 12],
    ["Vintage Levi’s 501", 1950, "Bottoms", "28", "Good", photo("photo-1542272604-787c3835535d"), "rewear@genthrift.local", 11],
    ["Cashmere crewneck", 3200, "Tops", "M", "Like new", photo("photo-1576566588028-4147f3842f27"), "anouk@genthrift.local", 9],
    ["Leather shoulder bag", 2800, "Bags", "One size", "Good", photo("photo-1584917865442-de89df76afd3"), "mira@genthrift.local", 8],
    ["Wool tailored coat", 4200, "Outerwear", "L", "Like new", photo("photo-1539533018447-63fcce2678e3"), "anouk@genthrift.local", 5],
    ["Pleated silk skirt", 1750, "Bottoms", "M", "Good", photo("photo-1583496661160-fb5886a13d68"), "rewear@genthrift.local", 3],
    ["Pearl-drop earrings", 950, "Accessories", "One size", "New with tags", photo("photo-1535632066927-ab7c9ab60908"), "mira@genthrift.local", 1],
    ["Canvas weekender", 1600, "Bags", "One size", "Good", photo("photo-1553062407-98eeb64c6a62"), "mira@genthrift.local", 6],
  ];
  const insertArchived = db.prepare(
    "INSERT INTO listings (id, seller_id, title, description, price, category, size, condition, image_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'sold', ?)",
  );
  const archivedIds = archived.map((row, index) => {
    const id = uid();
    insertArchived.run(
      id,
      ids[row[6]],
      row[0],
      `A much-loved ${row[0].toLowerCase()}, sold through Genthrift and now in its next chapter.`,
      row[1],
      row[2],
      row[3],
      row[4],
      row[5],
      now() - (row[7] + 1) * DAY,
    );
    return id;
  });

  const seedOrders = [
    { id: "GT-A19C4E72", buyer: "buyer@genthrift.local", daysAgo: 12, status: "completed", items: [0, 2] },
    { id: "GT-B83D1F05", buyer: "aarav@genthrift.local", daysAgo: 11, status: "completed", items: [1] },
    { id: "GT-C57E9A31", buyer: "noor@genthrift.local", daysAgo: 9, status: "shipped", items: [3] },
    { id: "GT-D20B6C88", buyer: "buyer@genthrift.local", daysAgo: 8, status: "completed", items: [4] },
    { id: "GT-E61F3D49", buyer: "aarav@genthrift.local", daysAgo: 6, status: "cancelled", items: [7] },
    { id: "GT-F94A2B17", buyer: "noor@genthrift.local", daysAgo: 5, status: "confirmed", items: [5] },
    { id: "GT-07C8E5D3", buyer: "buyer@genthrift.local", daysAgo: 2, status: "placed", items: [6] },
  ];
  const insertOrder = db.prepare(
    "INSERT INTO orders (id, buyer_id, total, status, shipping_name, shipping_address, shipping_phone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertOrderItem = db.prepare(
    "INSERT INTO order_items (id, order_id, listing_id, seller_id, title, image_url, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  for (const order of seedOrders) {
    const items = order.items.map((index) => archived[index]);
    const subtotal = items.reduce((sum, item) => sum + item[1], 0);
    const total = subtotal >= 2000 ? subtotal : subtotal + 99;
    const createdAt = now() - order.daysAgo * DAY - 1000 * 60 * 60 * 4;
    insertOrder.run(
      order.id,
      ids[order.buyer],
      total,
      order.status,
      order.buyer === "buyer@genthrift.local" ? "Demo Buyer" : order.buyer === "aarav@genthrift.local" ? "Aarav Mehta" : "Noor Kapoor",
      "12 Test Lane, Jaipur, Rajasthan 302001",
      "+91 90000 00000",
      createdAt,
    );
    for (const index of order.items) {
      const item = archived[index];
      insertOrderItem.run(
        uid(),
        order.id,
        archivedIds[index],
        ids[item[6]],
        item[0],
        item[5],
        item[1],
      );
    }
  }

  const insertOffer = db.prepare(
    "INSERT INTO offers (id, listing_id, buyer_id, amount, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)",
  );
  insertOffer.run(uid(), listingIds[6], ids["aarav@genthrift.local"], 1400, now() - 1000 * 60 * 60 * 20);
  insertOffer.run(uid(), listingIds[2], ids["noor@genthrift.local"], 3000, now() - 1000 * 60 * 60 * 32);

  const insertWish = db.prepare("INSERT OR IGNORE INTO wishlist (user_id, listing_id, created_at) VALUES (?, ?, ?)");
  insertWish.run(ids["aarav@genthrift.local"], listingIds[6], now() - 1000 * 60 * 60 * 18);
  insertWish.run(ids["noor@genthrift.local"], listingIds[2], now() - 1000 * 60 * 60 * 30);

  const insertFollow = db.prepare("INSERT OR IGNORE INTO follows (follower_id, seller_id, created_at) VALUES (?, ?, ?)");
  insertFollow.run(ids["aarav@genthrift.local"], ids["anouk@genthrift.local"], now() - DAY * 7);
  insertFollow.run(ids["noor@genthrift.local"], ids["mira@genthrift.local"], now() - DAY * 5);

  const insertMessage = db.prepare(
    "INSERT INTO messages (id, sender_id, receiver_id, listing_id, body, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  insertMessage.run(
    uid(),
    ids["aarav@genthrift.local"],
    ids["mira@genthrift.local"],
    listingIds[0],
    "Hi! Is the denim tote still available?",
    now() - DAY * 2,
    now() - DAY * 2 - 1000 * 60 * 30,
  );
  insertMessage.run(
    uid(),
    ids["mira@genthrift.local"],
    ids["aarav@genthrift.local"],
    listingIds[0],
    "It is — happy to ship it tomorrow.",
    null,
    now() - DAY * 2,
  );
  insertMessage.run(
    uid(),
    ids["noor@genthrift.local"],
    ids["anouk@genthrift.local"],
    listingIds[2],
    "Could you share the shoulder measurement on the bomber?",
    null,
    now() - 1000 * 60 * 60 * 26,
  );
}

seed();

function ensureSuperAdmin() {
  const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(SUPER_ADMIN_EMAIL);
  if (existing) {
    if (existing.role !== "admin") {
      db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
    }
    return;
  }
  db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, bio, created_at) VALUES (?, ?, ?, ?, 'admin', ?, ?)",
  ).run(
    uid(),
    "Andrew J.",
    SUPER_ADMIN_EMAIL,
    hashPassword(SUPER_ADMIN_PASSWORD),
    "Founder & owner of Genthrift.",
    now(),
  );
  console.log(`Owner account ready: ${SUPER_ADMIN_EMAIL}`);
}

ensureSuperAdmin();

/* --------------------------------- app ---------------------------------- */

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use((req, _res, next) => {
  req.user = null;
  const token = parseCookie(req.headers.cookie, "gh_session");
  if (token) {
    const row = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.avatar_url, u.bio, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
      )
      .get(token);
    if (row && row.expires_at > now()) {
      req.user = publicUser(row);
      req.sessionToken = token;
    }
  }
  next();
});

const requireAuth = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Please sign in to continue." });
  next();
};
const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Please sign in to continue." });
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admin access required." });
  next();
};
const requireSuperAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Please sign in to continue." });
  if (!req.user.superAdmin) {
    return res.status(403).json({ error: "The owner's ledger is private." });
  }
  next();
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(
        path.extname(file.originalname).toLowerCase(),
      )
        ? path.extname(file.originalname).toLowerCase()
        : ".jpg";
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) return cb(new Error("Only image files are allowed."));
    cb(null, true);
  },
});

const authAttempts = new Map();
function authLimiter(req, res, next) {
  const key = req.ip || "local";
  const entry = authAttempts.get(key) || { count: 0, reset: now() + 10 * 60 * 1000 };
  if (entry.reset < now()) {
    entry.count = 0;
    entry.reset = now() + 10 * 60 * 1000;
  }
  entry.count += 1;
  authAttempts.set(key, entry);
  if (entry.count > 40) return res.status(429).json({ error: "Too many attempts. Try again later." });
  next();
}

/* --------------------------------- auth --------------------------------- */

app.post("/api/auth/register", authLimiter, (req, res) => {
  const name = str(req.body?.name, 80);
  const email = str(req.body?.email, 200).toLowerCase();
  const password = String(req.body?.password || "");
  if (!name) return res.status(400).json({ error: "Please enter your name." });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) return res.status(409).json({ error: "An account with this email already exists." });

  const id = uid();
  db.prepare(
    "INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'user', ?)",
  ).run(id, name, email, hashPassword(password), now());
  const token = createSession(id);
  setSessionCookie(res, token, 60 * 60 * 24 * 30);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.status(201).json({ user: publicUser(user) });
});

app.post("/api/auth/login", authLimiter, (req, res) => {
  const email = str(req.body?.email, 200).toLowerCase();
  const password = String(req.body?.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }
  const token = createSession(user.id);
  setSessionCookie(res, token, 60 * 60 * 24 * 30);
  res.json({ user: publicUser(user) });
});

app.post("/api/auth/logout", (req, res) => {
  if (req.sessionToken) db.prepare("DELETE FROM sessions WHERE token = ?").run(req.sessionToken);
  setSessionCookie(res, "", 0);
  res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  res.json({ user: req.user });
});

app.patch("/api/auth/me", requireAuth, (req, res) => {
  const name = str(req.body?.name, 80);
  const bio = str(req.body?.bio, 400);
  const avatarUrl = str(req.body?.avatarUrl, 500);
  if (name) db.prepare("UPDATE users SET name = ? WHERE id = ?").run(name, req.user.id);
  db.prepare("UPDATE users SET bio = ? WHERE id = ?").run(bio, req.user.id);
  db.prepare("UPDATE users SET avatar_url = ? WHERE id = ?").run(avatarUrl || null, req.user.id);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  res.json({ user: publicUser(user) });
});

/* ------------------------------- listings -------------------------------- */

app.get("/api/listings", (req, res) => {
  const query = str(req.query.query, 100);
  const category = str(req.query.category, 60);
  const size = str(req.query.size, 20);
  const condition = str(req.query.condition, 40);
  const maxPrice = int(req.query.maxPrice);
  const sort = str(req.query.sort, 20) || "newest";
  const sellerId = str(req.query.sellerId, 100);
  const includeSold = req.query.includeSold === "1";

  const where = [includeSold ? "l.status IN ('active','sold')" : "l.status = 'active'"];
  const params = [];
  if (query) {
    where.push("(l.title LIKE ? OR l.description LIKE ? OR l.category LIKE ? OR u.name LIKE ?)");
    const q = `%${query}%`;
    params.push(q, q, q, q);
  }
  if (category && category !== "All") {
    where.push("l.category = ?");
    params.push(category);
  }
  if (size) {
    where.push("l.size = ?");
    params.push(size);
  }
  if (condition && condition !== "all") {
    where.push("l.condition = ?");
    params.push(condition);
  }
  if (Number.isFinite(maxPrice)) {
    where.push("l.price <= ?");
    params.push(maxPrice);
  }
  if (sellerId) {
    where.push("l.seller_id = ?");
    params.push(sellerId);
  }
  const order =
    sort === "price-low"
      ? "l.price ASC"
      : sort === "price-high"
        ? "l.price DESC"
        : sort === "oldest"
          ? "l.created_at ASC"
          : "l.created_at DESC";
  const rows = db
    .prepare(`${listingSelect} WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT 200`)
    .all(...params);
  res.json({ listings: rows.map(listingDto) });
});

app.get("/api/listings/:id", (req, res) => {
  const row = getListingRow(req.params.id);
  if (!row || row.status === "removed") return res.status(404).json({ error: "Listing not found." });
  let wished = false;
  let following = false;
  if (req.user) {
    wished = !!db
      .prepare("SELECT 1 FROM wishlist WHERE user_id = ? AND listing_id = ?")
      .get(req.user.id, row.id);
    following = !!db
      .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND seller_id = ?")
      .get(req.user.id, row.seller_id);
  }
  const reviews = db
    .prepare(
      `SELECT r.rating, r.comment, r.created_at, u.name AS reviewerName
       FROM reviews r JOIN users u ON u.id = r.reviewer_id
       WHERE r.seller_id = ? ORDER BY r.created_at DESC LIMIT 6`,
    )
    .all(row.seller_id);
  res.json({
    listing: { ...listingDto(row), wished, following },
    sellerReviews: reviews.map((review) => ({
      rating: review.rating,
      comment: review.comment,
      createdAt: review.created_at,
      reviewerName: review.reviewerName,
    })),
  });
});

app.post("/api/listings", requireAuth, upload.single("image"), (req, res) => {
  const title = str(req.body?.title, 120);
  const description = str(req.body?.description, 2000);
  const price = int(req.body?.price);
  const category = str(req.body?.category, 60);
  const size = str(req.body?.size, 30);
  const condition = str(req.body?.condition, 40);
  const imageUrl = req.file
    ? `/uploads/${req.file.filename}`
    : str(req.body?.imageUrl, 1000) ||
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80";
  if (!title || !description) return res.status(400).json({ error: "Title and description are required." });
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: "Enter a valid price." });
  if (!category || !size || !condition) return res.status(400).json({ error: "Category, size and condition are required." });
  const id = uid();
  db.prepare(
    `INSERT INTO listings (id, seller_id, title, description, price, category, size, condition, image_url, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
  ).run(id, req.user.id, title, description, price, category, size, condition, imageUrl, now());
  res.status(201).json({ listing: listingDto(getListingRow(id)) });
});

app.patch("/api/listings/:id", requireAuth, upload.single("image"), (req, res) => {
  const row = db.prepare("SELECT * FROM listings WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Listing not found." });
  if (row.seller_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "You can only edit your own listings." });
  }
  const title = str(req.body?.title, 120) || row.title;
  const description = str(req.body?.description, 2000) || row.description;
  const price = Number.isFinite(int(req.body?.price)) ? int(req.body?.price) : row.price;
  const category = str(req.body?.category, 60) || row.category;
  const size = str(req.body?.size, 30) || row.size;
  const condition = str(req.body?.condition, 40) || row.condition;
  const status = ["active", "sold", "removed", "pending"].includes(req.body?.status)
    ? req.body.status
    : row.status;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : str(req.body?.imageUrl, 1000) || row.image_url;
  if (price <= 0) return res.status(400).json({ error: "Enter a valid price." });
  db.prepare(
    `UPDATE listings SET title=?, description=?, price=?, category=?, size=?, condition=?, image_url=?, status=? WHERE id=?`,
  ).run(title, description, price, category, size, condition, imageUrl, status, row.id);
  res.json({ listing: listingDto(getListingRow(row.id)) });
});

app.delete("/api/listings/:id", requireAuth, (req, res) => {
  const row = db.prepare("SELECT * FROM listings WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Listing not found." });
  if (row.seller_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "You can only remove your own listings." });
  }
  db.prepare("UPDATE listings SET status = 'removed' WHERE id = ?").run(row.id);
  res.json({ ok: true });
});

app.get("/api/my/listings", requireAuth, (req, res) => {
  const rows = db
    .prepare(`${listingSelect} WHERE l.seller_id = ? ORDER BY l.created_at DESC`)
    .all(req.user.id);
  res.json({ listings: rows.map(listingDto) });
});

/* --------------------------------- cart ---------------------------------- */

app.get("/api/cart", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `${listingSelect} JOIN cart_items c ON c.listing_id = l.id WHERE c.user_id = ? ORDER BY c.added_at DESC`,
    )
    .all(req.user.id);
  res.json({ items: rows.map(listingDto) });
});

app.post("/api/cart/:listingId", requireAuth, (req, res) => {
  const row = getListingRow(req.params.listingId);
  if (!row || row.status !== "active") return res.status(404).json({ error: "Listing is not available." });
  if (row.seller_id === req.user.id) return res.status(400).json({ error: "You cannot buy your own listing." });
  db.prepare("INSERT OR IGNORE INTO cart_items (user_id, listing_id, added_at) VALUES (?, ?, ?)").run(
    req.user.id,
    row.id,
    now(),
  );
  res.json({ ok: true });
});

app.delete("/api/cart/:listingId", requireAuth, (req, res) => {
  db.prepare("DELETE FROM cart_items WHERE user_id = ? AND listing_id = ?").run(
    req.user.id,
    req.params.listingId,
  );
  res.json({ ok: true });
});

app.delete("/api/cart", requireAuth, (req, res) => {
  db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(req.user.id);
  res.json({ ok: true });
});

/* -------------------------------- orders --------------------------------- */

function orderItems(orderIdValue, sellerId = null) {
  const sql = sellerId
    ? "SELECT * FROM order_items WHERE order_id = ? AND seller_id = ?"
    : "SELECT * FROM order_items WHERE order_id = ?";
  const rows = sellerId
    ? db.prepare(sql).all(orderIdValue, sellerId)
    : db.prepare(sql).all(orderIdValue);
  return rows.map((r) => ({
    id: r.id,
    listingId: r.listing_id,
    sellerId: r.seller_id,
    title: r.title,
    imageUrl: r.image_url,
    price: r.price,
  }));
}

function orderDto(row, sellerId = null) {
  const items = orderItems(row.id, sellerId);
  return {
    id: row.id,
    total: sellerId ? items.reduce((sum, item) => sum + item.price, 0) : row.total,
    status: row.status,
    createdAt: row.created_at,
    shippingName: row.shipping_name,
    shippingAddress: row.shipping_address,
    shippingPhone: row.shipping_phone,
    items,
  };
}

app.post("/api/orders", requireAuth, (req, res) => {
  const shippingName = str(req.body?.shippingName, 120);
  const shippingAddress = str(req.body?.shippingAddress, 500);
  const shippingPhone = str(req.body?.shippingPhone, 40);
  if (!shippingName || !shippingAddress || !shippingPhone) {
    return res.status(400).json({ error: "Name, address and phone are required." });
  }
  const rows = db
    .prepare(
      `${listingSelect} JOIN cart_items c ON c.listing_id = l.id WHERE c.user_id = ? AND l.status = 'active'`,
    )
    .all(req.user.id);
  if (!rows.length) return res.status(400).json({ error: "Your bag is empty." });
  if (rows.some((row) => row.seller_id === req.user.id)) {
    return res.status(400).json({ error: "Remove your own listings before checking out." });
  }
  const subtotal = rows.reduce((sum, row) => sum + row.price, 0);
  const total = subtotal >= 2000 ? subtotal : subtotal + 99;
  const id = orderId();
  db.exec("BEGIN");
  try {
    db.prepare(
      "INSERT INTO orders (id, buyer_id, total, status, shipping_name, shipping_address, shipping_phone, created_at) VALUES (?, ?, ?, 'placed', ?, ?, ?, ?)",
    ).run(id, req.user.id, total, shippingName, shippingAddress, shippingPhone, now());
    const insertItem = db.prepare(
      "INSERT INTO order_items (id, order_id, listing_id, seller_id, title, image_url, price) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    for (const row of rows) {
      insertItem.run(uid(), id, row.id, row.seller_id, row.title, row.image_url, row.price);
      db.prepare("UPDATE listings SET status = 'sold' WHERE id = ?").run(row.id);
    }
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(req.user.id);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
  res.status(201).json({ order: orderDto(order) });
});

app.get("/api/orders", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC").all(req.user.id);
  res.json({ orders: rows.map((row) => orderDto(row)) });
});

app.get("/api/sales", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT DISTINCT o.* FROM orders o JOIN order_items oi ON oi.order_id = o.id
       WHERE oi.seller_id = ? ORDER BY o.created_at DESC`,
    )
    .all(req.user.id);
  res.json({ orders: rows.map((row) => orderDto(row, req.user.id)) });
});

app.patch("/api/orders/:id/status", requireAuth, (req, res) => {
  const status = str(req.body?.status, 20);
  if (!["confirmed", "shipped", "completed", "cancelled"].includes(status)) {
    return res.status(400).json({ error: "Invalid order status." });
  }
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  const isSeller = !!db
    .prepare("SELECT 1 FROM order_items WHERE order_id = ? AND seller_id = ?")
    .get(order.id, req.user.id);
  const isBuyer = order.buyer_id === req.user.id;
  if (!isSeller && req.user.role !== "admin" && !(isBuyer && status === "cancelled")) {
    return res.status(403).json({ error: "You cannot update this order." });
  }
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, order.id);
  res.json({ order: orderDto(db.prepare("SELECT * FROM orders WHERE id = ?").get(order.id)) });
});

app.post("/api/orders/:id/reviews", requireAuth, (req, res) => {
  const rating = int(req.body?.rating);
  const comment = str(req.body?.comment, 800);
  if (rating < 1 || rating > 5) return res.status(400).json({ error: "Rating must be between 1 and 5." });
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (order.buyer_id !== req.user.id) return res.status(403).json({ error: "Only the buyer can review this order." });
  if (order.status !== "completed") return res.status(400).json({ error: "You can review after the order is completed." });
  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").get(order.id);
  const sellerIds = db
    .prepare("SELECT DISTINCT seller_id FROM order_items WHERE order_id = ?")
    .all(order.id)
    .map((row) => row.seller_id);
  if (!sellerIds.length) return res.status(400).json({ error: "This order has no items." });
  const insert = db.prepare(
    "INSERT OR IGNORE INTO reviews (id, order_id, listing_id, reviewer_id, seller_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const sellerId of sellerIds) {
    insert.run(uid(), order.id, items.listing_id, req.user.id, sellerId, rating, comment, now());
  }
  res.status(201).json({ ok: true });
});

/* -------------------------------- offers --------------------------------- */

app.post("/api/listings/:id/offers", requireAuth, (req, res) => {
  const amount = int(req.body?.amount);
  const row = db.prepare("SELECT * FROM listings WHERE id = ?").get(req.params.id);
  if (!row || row.status !== "active") return res.status(404).json({ error: "Listing is not available." });
  if (row.seller_id === req.user.id) return res.status(400).json({ error: "You cannot offer on your own listing." });
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: "Enter a valid offer amount." });
  const id = uid();
  db.prepare("INSERT INTO offers (id, listing_id, buyer_id, amount, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)").run(
    id,
    row.id,
    req.user.id,
    amount,
    now(),
  );
  res.status(201).json({ ok: true, id });
});

app.get("/api/offers", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT o.*, l.title, l.image_url, l.price AS listingPrice, u.name AS sellerName
       FROM offers o JOIN listings l ON l.id = o.listing_id JOIN users u ON u.id = l.seller_id
       WHERE o.buyer_id = ? ORDER BY o.created_at DESC`,
    )
    .all(req.user.id);
  res.json({
    offers: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      title: row.title,
      imageUrl: row.image_url,
      listingPrice: row.listingPrice,
      sellerName: row.sellerName,
      amount: row.amount,
      status: row.status,
      createdAt: row.created_at,
    })),
  });
});

app.get("/api/offers/received", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT o.*, l.title, l.image_url, l.price AS listingPrice, u.name AS buyerName
       FROM offers o JOIN listings l ON l.id = o.listing_id JOIN users u ON u.id = o.buyer_id
       WHERE l.seller_id = ? ORDER BY o.created_at DESC`,
    )
    .all(req.user.id);
  res.json({
    offers: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      title: row.title,
      imageUrl: row.image_url,
      listingPrice: row.listingPrice,
      buyerName: row.buyerName,
      amount: row.amount,
      status: row.status,
      createdAt: row.created_at,
    })),
  });
});

app.patch("/api/offers/:id", requireAuth, (req, res) => {
  const status = str(req.body?.status, 20);
  if (!["accepted", "declined"].includes(status)) return res.status(400).json({ error: "Invalid offer status." });
  const row = db
    .prepare(
      `SELECT o.*, l.seller_id FROM offers o JOIN listings l ON l.id = o.listing_id WHERE o.id = ?`,
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Offer not found." });
  if (row.seller_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only the seller can respond to this offer." });
  }
  db.prepare("UPDATE offers SET status = ? WHERE id = ?").run(status, row.id);
  if (status === "accepted") {
    db.prepare(
      "UPDATE offers SET status = 'declined' WHERE listing_id = ? AND id != ? AND status = 'pending'",
    ).run(row.listing_id, row.id);
  }
  res.json({ ok: true });
});

/* ------------------------------- wishlist -------------------------------- */

app.get("/api/wishlist", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `${listingSelect} JOIN wishlist w ON w.listing_id = l.id WHERE w.user_id = ? ORDER BY w.created_at DESC`,
    )
    .all(req.user.id);
  res.json({ listings: rows.map(listingDto) });
});

app.post("/api/wishlist/:listingId", requireAuth, (req, res) => {
  const row = db.prepare("SELECT id FROM listings WHERE id = ?").get(req.params.listingId);
  if (!row) return res.status(404).json({ error: "Listing not found." });
  db.prepare("INSERT OR IGNORE INTO wishlist (user_id, listing_id, created_at) VALUES (?, ?, ?)").run(
    req.user.id,
    row.id,
    now(),
  );
  res.json({ ok: true });
});

app.delete("/api/wishlist/:listingId", requireAuth, (req, res) => {
  db.prepare("DELETE FROM wishlist WHERE user_id = ? AND listing_id = ?").run(
    req.user.id,
    req.params.listingId,
  );
  res.json({ ok: true });
});

/* -------------------------- sellers and follows -------------------------- */

app.get("/api/sellers/:id", (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
  if (!user) return res.status(404).json({ error: "Seller not found." });
  const stats = db
    .prepare(
      `SELECT
        (SELECT AVG(rating) FROM reviews WHERE seller_id = ?) AS rating,
        (SELECT COUNT(*) FROM reviews WHERE seller_id = ?) AS reviewCount,
        (SELECT COUNT(*) FROM listings WHERE seller_id = ? AND status = 'active') AS activeListings,
        (SELECT COUNT(*) FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE oi.seller_id = ? AND o.status = 'completed') AS completedSales,
        (SELECT COUNT(*) FROM follows WHERE seller_id = ?) AS followerCount`,
    )
    .get(user.id, user.id, user.id, user.id, user.id);
  const listings = db
    .prepare(`${listingSelect} WHERE l.seller_id = ? AND l.status = 'active' ORDER BY l.created_at DESC`)
    .all(user.id)
    .map(listingDto);
  const reviews = db
    .prepare(
      `SELECT r.rating, r.comment, r.created_at, u.name AS reviewerName
       FROM reviews r JOIN users u ON u.id = r.reviewer_id WHERE r.seller_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
    )
    .all(user.id);
  const following = req.user
    ? !!db.prepare("SELECT 1 FROM follows WHERE follower_id = ? AND seller_id = ?").get(req.user.id, user.id)
    : false;
  res.json({
    seller: {
      ...publicUser(user),
      rating: stats.rating != null ? Number(Number(stats.rating).toFixed(1)) : null,
      reviewCount: stats.reviewCount,
      activeListings: stats.activeListings,
      completedSales: stats.completedSales,
      followerCount: stats.followerCount,
      following,
    },
    listings,
    reviews: reviews.map((review) => ({
      rating: review.rating,
      comment: review.comment,
      createdAt: review.created_at,
      reviewerName: review.reviewerName,
    })),
  });
});

app.post("/api/sellers/:id/follow", requireAuth, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: "You cannot follow yourself." });
  const seller = db.prepare("SELECT id FROM users WHERE id = ?").get(req.params.id);
  if (!seller) return res.status(404).json({ error: "Seller not found." });
  db.prepare("INSERT OR IGNORE INTO follows (follower_id, seller_id, created_at) VALUES (?, ?, ?)").run(
    req.user.id,
    seller.id,
    now(),
  );
  res.json({ ok: true });
});

app.delete("/api/sellers/:id/follow", requireAuth, (req, res) => {
  db.prepare("DELETE FROM follows WHERE follower_id = ? AND seller_id = ?").run(
    req.user.id,
    req.params.id,
  );
  res.json({ ok: true });
});

app.get("/api/following", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.avatar_url, u.bio,
        (SELECT AVG(rating) FROM reviews WHERE seller_id = u.id) AS rating,
        (SELECT COUNT(*) FROM reviews WHERE seller_id = u.id) AS reviewCount
       FROM follows f JOIN users u ON u.id = f.seller_id
       WHERE f.follower_id = ? ORDER BY f.created_at DESC`,
    )
    .all(req.user.id);
  res.json({
    sellers: rows.map((row) => ({
      id: row.id,
      name: row.name,
      avatarUrl: row.avatar_url,
      bio: row.bio,
      rating: row.rating != null ? Number(Number(row.rating).toFixed(1)) : null,
      reviewCount: row.reviewCount,
    })),
  });
});

/* ------------------------------- messages -------------------------------- */

app.get("/api/messages/threads", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.avatar_url, MAX(m.created_at) AS lastAt,
        (SELECT body FROM messages m2
          WHERE (m2.sender_id = u.id AND m2.receiver_id = ?) OR (m2.sender_id = ? AND m2.receiver_id = u.id)
          ORDER BY m2.created_at DESC LIMIT 1) AS lastBody,
        (SELECT COUNT(*) FROM messages m3
          WHERE m3.sender_id = u.id AND m3.receiver_id = ? AND m3.read_at IS NULL) AS unread
       FROM messages m JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END
       WHERE m.sender_id = ? OR m.receiver_id = ?
       GROUP BY u.id ORDER BY lastAt DESC`,
    )
    .all(req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id);
  res.json({
    threads: rows.map((row) => ({
      user: { id: row.id, name: row.name, avatarUrl: row.avatar_url },
      lastBody: row.lastBody,
      lastAt: row.lastAt,
      unread: row.unread,
    })),
  });
});

app.get("/api/messages/:userId", requireAuth, (req, res) => {
  const other = db.prepare("SELECT id, name, avatar_url FROM users WHERE id = ?").get(req.params.userId);
  if (!other) return res.status(404).json({ error: "User not found." });
  const rows = db
    .prepare(
      `SELECT * FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC LIMIT 500`,
    )
    .all(req.user.id, other.id, other.id, req.user.id);
  db.prepare("UPDATE messages SET read_at = ? WHERE sender_id = ? AND receiver_id = ? AND read_at IS NULL").run(
    now(),
    other.id,
    req.user.id,
  );
  res.json({
    user: { id: other.id, name: other.name, avatarUrl: other.avatar_url },
    messages: rows.map((row) => ({
      id: row.id,
      senderId: row.sender_id,
      receiverId: row.receiver_id,
      body: row.body,
      listingId: row.listing_id,
      createdAt: row.created_at,
      mine: row.sender_id === req.user.id,
    })),
  });
});

app.post("/api/messages", requireAuth, (req, res) => {
  const toUserId = str(req.body?.toUserId, 100);
  const body = str(req.body?.body, 2000);
  const listingId = str(req.body?.listingId, 100);
  if (!body) return res.status(400).json({ error: "Write a message first." });
  if (!toUserId || toUserId === req.user.id) return res.status(400).json({ error: "Choose someone to message." });
  const other = db.prepare("SELECT id FROM users WHERE id = ?").get(toUserId);
  if (!other) return res.status(404).json({ error: "User not found." });
  db.prepare(
    "INSERT INTO messages (id, sender_id, receiver_id, listing_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(uid(), req.user.id, other.id, listingId || null, body, now());
  res.status(201).json({ ok: true });
});

/* -------------------------------- reports -------------------------------- */

app.post("/api/reports", requireAuth, (req, res) => {
  const listingId = str(req.body?.listingId, 100);
  const reason = str(req.body?.reason, 500);
  const listing = db.prepare("SELECT id FROM listings WHERE id = ?").get(listingId);
  if (!listing) return res.status(404).json({ error: "Listing not found." });
  if (!reason) return res.status(400).json({ error: "Tell us what is wrong." });
  db.prepare("INSERT INTO reports (id, listing_id, reporter_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)").run(
    uid(),
    listing.id,
    req.user.id,
    reason,
    now(),
  );
  res.status(201).json({ ok: true });
});

app.get("/api/admin/reports", requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, l.title, l.image_url, l.status AS listingStatus, u.name AS reporterName
       FROM reports r JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = r.reporter_id
       WHERE r.status = 'open' ORDER BY r.created_at DESC`,
    )
    .all();
  res.json({
    reports: rows.map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      title: row.title,
      imageUrl: row.image_url,
      listingStatus: row.listingStatus,
      reporterName: row.reporterName,
      reason: row.reason,
      createdAt: row.created_at,
    })),
  });
});

app.patch("/api/admin/reports/:id", requireAdmin, (req, res) => {
  const action = str(req.body?.action, 20);
  if (!["resolve", "remove"].includes(action)) return res.status(400).json({ error: "Invalid action." });
  const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(req.params.id);
  if (!report) return res.status(404).json({ error: "Report not found." });
  if (action === "resolve") {
    db.prepare("UPDATE reports SET status = 'resolved' WHERE id = ?").run(report.id);
  } else {
    db.exec("BEGIN");
    try {
      db.prepare("UPDATE reports SET status = 'removed' WHERE id = ?").run(report.id);
      db.prepare("UPDATE listings SET status = 'removed' WHERE id = ?").run(report.listing_id);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  res.json({ ok: true });
});

app.get("/api/admin/stats", requireAdmin, (_req, res) => {
  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM listings WHERE status = 'active') AS activeListings,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS openReports,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'cancelled') AS gmv`,
    )
    .get();
  const recentOrders = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 8")
    .all()
    .map((row) => orderDto(row));
  res.json({
    stats: {
      users: stats.users,
      activeListings: stats.activeListings,
      orders: stats.orders,
      openReports: stats.openReports,
      gmv: stats.gmv,
    },
    recentOrders,
  });
});

app.get("/api/admin/analytics", requireSuperAdmin, (_req, res) => {
  const totals = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'user') AS members,
        (SELECT COUNT(*) FROM listings WHERE status = 'active') AS activeListings,
        (SELECT COUNT(*) FROM listings) AS totalListings,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'completed') AS completedOrders,
        (SELECT COUNT(*) FROM orders WHERE status = 'cancelled') AS cancelledOrders,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'cancelled') AS gmv,
        (SELECT COUNT(*) FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status != 'cancelled') AS itemsSold,
        (SELECT COALESCE(SUM(oi.price), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status != 'cancelled') AS itemRevenue,
        (SELECT COALESCE(AVG(total), 0) FROM orders WHERE status != 'cancelled') AS avgOrderValue,
        (SELECT COUNT(DISTINCT buyer_id) FROM orders) AS buyers,
        (SELECT COUNT(DISTINCT seller_id) FROM listings) AS sellers,
        (SELECT COUNT(DISTINCT oi.seller_id) FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status != 'cancelled') AS sellersWithSales,
        (SELECT COUNT(*) FROM offers WHERE status = 'pending') AS openOffers,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS openReports,
        (SELECT COUNT(*) FROM wishlist) AS wishlistItems,
        (SELECT COUNT(*) FROM cart_items) AS cartItems,
        (SELECT COUNT(*) FROM messages) AS messages`,
    )
    .get();

  const repeatBuyers = db
    .prepare(
      `SELECT COUNT(*) AS c FROM (
        SELECT buyer_id FROM orders WHERE status != 'cancelled'
        GROUP BY buyer_id HAVING COUNT(*) > 1
      )`,
    )
    .get().c;
  const repeatSellers = db
    .prepare(
      `SELECT COUNT(*) AS c FROM (
        SELECT oi.seller_id FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.status != 'cancelled' GROUP BY oi.seller_id HAVING COUNT(*) > 1
      )`,
    )
    .get().c;

  const statusBreakdown = db
    .prepare("SELECT status, COUNT(*) AS count, COALESCE(SUM(total), 0) AS value FROM orders GROUP BY status")
    .all()
    .map((row) => ({ status: row.status, count: row.count, value: row.value }));

  const topSellers = db
    .prepare(
      `SELECT oi.seller_id AS id, u.name, COUNT(*) AS units, COALESCE(SUM(oi.price), 0) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
       JOIN users u ON u.id = oi.seller_id
       GROUP BY oi.seller_id ORDER BY revenue DESC LIMIT 6`,
    )
    .all();

  const topCategories = db
    .prepare(
      `SELECT l.category AS category, COUNT(*) AS units, COALESCE(SUM(oi.price), 0) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
       JOIN listings l ON l.id = oi.listing_id
       GROUP BY l.category ORDER BY revenue DESC`,
    )
    .all();

  const topBuyers = db
    .prepare(
      `SELECT o.buyer_id AS id, u.name, COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS spend
       FROM orders o JOIN users u ON u.id = o.buyer_id
       WHERE o.status != 'cancelled'
       GROUP BY o.buyer_id ORDER BY spend DESC LIMIT 6`,
    )
    .all();

  const DAY = 1000 * 60 * 60 * 24;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const revenueByDay = [];
  const byDay = new Map();
  for (let index = 13; index >= 0; index -= 1) {
    const date = new Date(today.getTime() - index * DAY);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    const point = {
      date: key,
      label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      revenue: 0,
      orders: 0,
    };
    revenueByDay.push(point);
    byDay.set(key, point);
  }
  const recentRows = db
    .prepare("SELECT created_at, total, status FROM orders WHERE created_at >= ?")
    .all(today.getTime() - 13 * DAY);
  for (const row of recentRows) {
    if (row.status === "cancelled") continue;
    const date = new Date(row.created_at);
    const point = byDay.get(`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`);
    if (!point) continue;
    point.revenue += row.total;
    point.orders += 1;
  }

  const recentOrders = db
    .prepare(
      `SELECT o.*, u.name AS buyerName FROM orders o JOIN users u ON u.id = o.buyer_id
       ORDER BY o.created_at DESC LIMIT 10`,
    )
    .all()
    .map((row) => ({ ...orderDto(row), buyerName: row.buyerName }));

  res.json({
    analytics: {
      generatedAt: now(),
      totals: {
        ...totals,
        avgOrderValue: Math.round(Number(totals.avgOrderValue) || 0),
        avgSalePrice: totals.itemsSold ? Math.round(totals.itemRevenue / totals.itemsSold) : 0,
      },
      buying: {
        buyers: totals.buyers,
        repeatBuyers,
        itemsBought: totals.itemsSold,
        avgItemsPerOrder: totals.orders
          ? Number((totals.itemsSold / Math.max(1, totals.orders - totals.cancelledOrders)).toFixed(1))
          : 0,
        avgSpendPerBuyer: totals.buyers ? Math.round(totals.gmv / totals.buyers) : 0,
        wishlistSaves: totals.wishlistItems,
        openCarts: totals.cartItems,
      },
      selling: {
        sellers: totals.sellers,
        sellersWithSales: totals.sellersWithSales,
        repeatSellers,
        activeListings: totals.activeListings,
        totalListings: totals.totalListings,
        unitsSold: totals.itemsSold,
        itemRevenue: totals.itemRevenue,
        openOffers: totals.openOffers,
      },
      revenueByDay,
      statusBreakdown,
      topSellers,
      topCategories,
      topBuyers,
      recentOrders,
    },
  });
});

app.patch("/api/admin/listings/:id", requireAdmin, (req, res) => {
  const status = str(req.body?.status, 20);
  if (!["active", "sold", "removed", "pending"].includes(status)) {
    return res.status(400).json({ error: "Invalid listing status." });
  }
  const listing = db.prepare("SELECT id FROM listings WHERE id = ?").get(req.params.id);
  if (!listing) return res.status(404).json({ error: "Listing not found." });
  db.prepare("UPDATE listings SET status = ? WHERE id = ?").run(status, listing.id);
  res.json({ ok: true });
});

/* -------------------------------- uploads -------------------------------- */

app.use("/uploads", express.static(uploadsDir, { maxAge: "7d", immutable: true }));

/* ----------------------------- production web ---------------------------- */

const distDir = path.join(root, "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.use("/api", (_req, res) => res.status(404).json({ error: "API route not found." }));

app.use((error, _req, res, _next) => {
  console.error(error);
  const message = error?.message || "Something went wrong.";
  res.status(error?.status || 400).json({ error: message });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => {
  console.log(`Genthrift API running on http://localhost:${port}`);
  console.log(`SQLite database: ${path.join(dataDir, "genthrift.db")}`);
});
