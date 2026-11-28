export type User = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  superAdmin?: boolean;
  avatarUrl: string | null;
  bio: string | null;
};

export type SellerInfo = {
  id: string;
  name: string;
  avatarUrl: string | null;
  rating: number | null;
  reviewCount: number;
  completedSales: number;
};

export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  size: string;
  condition: string;
  imageUrl: string;
  status: "active" | "sold" | "removed" | "pending";
  createdAt: number;
  seller: SellerInfo;
  wished?: boolean;
  following?: boolean;
};

export type Review = {
  rating: number;
  comment: string | null;
  createdAt: number;
  reviewerName: string;
};

export type SellerProfile = User & {
  rating: number | null;
  reviewCount: number;
  activeListings: number;
  completedSales: number;
  followerCount: number;
  following: boolean;
};

export type CartResponse = { items: Listing[] };

export type OrderItem = {
  id: string;
  listingId: string;
  sellerId: string;
  title: string;
  imageUrl: string;
  price: number;
};

export type Order = {
  id: string;
  total: number;
  status: "placed" | "confirmed" | "shipped" | "completed" | "cancelled";
  createdAt: number;
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
  items: OrderItem[];
};

export type Offer = {
  id: string;
  listingId: string;
  title: string;
  imageUrl: string;
  listingPrice: number;
  sellerName?: string;
  buyerName?: string;
  amount: number;
  status: "pending" | "accepted" | "declined";
  createdAt: number;
};

export type Thread = {
  user: { id: string; name: string; avatarUrl: string | null };
  lastBody: string;
  lastAt: number;
  unread: number;
};

export type Message = {
  id: string;
  senderId: string;
  receiverId: string;
  body: string;
  listingId: string | null;
  createdAt: number;
  mine: boolean;
};

export type AdminReport = {
  id: string;
  listingId: string;
  title: string;
  imageUrl: string;
  listingStatus: string;
  reporterName: string;
  reason: string;
  createdAt: number;
};

export type AdminStats = {
  users: number;
  activeListings: number;
  orders: number;
  openReports: number;
  gmv: number;
};

export type AnalyticsTotals = {
  users: number;
  members: number;
  activeListings: number;
  totalListings: number;
  orders: number;
  completedOrders: number;
  cancelledOrders: number;
  gmv: number;
  itemsSold: number;
  itemRevenue: number;
  avgOrderValue: number;
  avgSalePrice: number;
  buyers: number;
  sellers: number;
  sellersWithSales: number;
  openOffers: number;
  openReports: number;
  wishlistItems: number;
  cartItems: number;
  messages: number;
};

export type AdminAnalytics = {
  generatedAt: number;
  totals: AnalyticsTotals;
  buying: {
    buyers: number;
    repeatBuyers: number;
    itemsBought: number;
    avgItemsPerOrder: number;
    avgSpendPerBuyer: number;
    wishlistSaves: number;
    openCarts: number;
  };
  selling: {
    sellers: number;
    sellersWithSales: number;
    repeatSellers: number;
    activeListings: number;
    totalListings: number;
    unitsSold: number;
    itemRevenue: number;
    openOffers: number;
  };
  revenueByDay: { date: string; label: string; revenue: number; orders: number }[];
  statusBreakdown: { status: string; count: number; value: number }[];
  topSellers: { id: string; name: string; units: number; revenue: number }[];
  topCategories: { category: string; units: number; revenue: number }[];
  topBuyers: { id: string; name: string; orders: number; spend: number }[];
  recentOrders: (Order & { buyerName: string })[];
};

export type FollowingSeller = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  rating: number | null;
  reviewCount: number;
};

export const categories = [
  { name: "All", icon: "✦" },
  { name: "Tops", icon: "👕" },
  { name: "Bottoms", icon: "👖" },
  { name: "Dresses", icon: "👗" },
  { name: "Outerwear", icon: "🧥" },
  { name: "Shoes", icon: "👟" },
  { name: "Bags", icon: "👜" },
  { name: "Accessories", icon: "🧣" },
] as const;

export const sizes = ["XS", "S", "M", "L", "XL", "One size", "28", "39"];
export const conditions = ["New with tags", "Like new", "Good", "Fair"];

export const money = (value: number) => `₹${Number(value).toLocaleString("en-IN")}`;

export const timeAgo = (value: number) => {
  const seconds = Math.max(1, Math.floor((Date.now() - value) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown };

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const isForm = options.body instanceof FormData;
  const headers = new Headers(options.headers);
  if (!isForm && options.body !== undefined) headers.set("Content-Type", "application/json");
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    headers,
    body:
      options.body === undefined
        ? undefined
        : isForm
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "Something went wrong.");
  }
  return data as T;
}
