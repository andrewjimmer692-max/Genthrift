import { useEffect, useState } from "react";
import {
  BarChart3,
  Check,
  Crown,
  Flag,
  IndianRupee,
  Lock,
  Package,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  api,
  money,
  timeAgo,
  type AdminAnalytics,
  type AdminReport,
  type AdminStats,
  type Order,
} from "../lib/api";
import { useAuth, useToast } from "../context/AppContext";
import { EmptyState, Spinner, StatusPill } from "../components/ui";

type AdminTab = "analytics" | "moderation";

export function AdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isOwner = !!user?.superAdmin;
  const [tab, setTab] = useState<AdminTab>(isOwner ? "analytics" : "moderation");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [statsData, reportData] = await Promise.all([
        api<{ stats: AdminStats; recentOrders: Order[] }>("/admin/stats"),
        api<{ reports: AdminReport[] }>("/admin/reports"),
      ]);
      setStats(statsData.stats);
      setOrders(statsData.recentOrders);
      setReports(reportData.reports);
      if (isOwner) {
        const analyticsData = await api<{ analytics: AdminAnalytics }>("/admin/analytics");
        setAnalytics(analyticsData.analytics);
      }
    } catch (error) {
      toast((error as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function act(report: AdminReport, action: "resolve" | "remove") {
    try {
      await api(`/admin/reports/${report.id}`, { method: "PATCH", body: { action } });
      toast(action === "remove" ? "Listing removed." : "Report resolved.");
      await load();
    } catch (error) {
      toast((error as Error).message, "error");
    }
  }

  if (loading) return <div className="container page"><Spinner label="Opening the house ledger…" /></div>;

  return (
    <div className="container page admin-page">
      <div className="page-head compact admin-head">
        <div>
          <div className="eyebrow"><span /> {isOwner ? "The owner’s ledger" : "House moderation"}</div>
          <h1>{isOwner ? "The house numbers." : "Keep the marketplace kind."}</h1>
          <p className="page-sub">
            {isOwner
              ? "A private view of everything bought, sold and loved across Genthrift."
              : "Review reports, manage listings and keep an eye on orders."}
          </p>
        </div>
        {isOwner && (
          <div className="owner-badge">
            <Crown size={15} />
            <div><strong>Private access</strong><small>{user?.email}</small></div>
            <Lock size={13} />
          </div>
        )}
      </div>

      {isOwner && (
        <div className="admin-tabs">
          <button className={tab === "analytics" ? "active" : ""} onClick={() => setTab("analytics")}>
            <BarChart3 size={15} /> Analytics
          </button>
          <button className={tab === "moderation" ? "active" : ""} onClick={() => setTab("moderation")}>
            <Flag size={15} /> Moderation
            {reports.length > 0 && <span className="admin-tab-count">{reports.length}</span>}
          </button>
        </div>
      )}

      {isOwner && tab === "analytics" && analytics && <OwnerAnalytics data={analytics} email={user?.email || ""} />}

      {(tab === "moderation" || !isOwner) && (
        <>
          <div className="stat-grid admin-stats">
            <div className="stat-card"><Users size={20} /><strong>{stats?.users ?? 0}</strong><span>Members</span></div>
            <div className="stat-card"><Package size={20} /><strong>{stats?.activeListings ?? 0}</strong><span>Live listings</span></div>
            <div className="stat-card"><ShoppingBag size={20} /><strong>{stats?.orders ?? 0}</strong><span>Orders</span></div>
            <div className="stat-card"><Flag size={20} /><strong>{stats?.openReports ?? 0}</strong><span>Open reports</span></div>
            <div className="stat-card"><IndianRupee size={20} /><strong>{money(stats?.gmv ?? 0)}</strong><span>Order value</span></div>
          </div>

          <div className="admin-grid">
            <div className="panel">
              <div className="panel-head"><h2>Open reports</h2><span className="status pending">{reports.length}</span></div>
              {reports.length === 0 ? (
                <EmptyState icon="✦" title="All clear.">No open reports right now.</EmptyState>
              ) : reports.map((report) => (
                <div className="report-row" key={report.id}>
                  <img src={report.imageUrl} alt="" />
                  <div className="list-row-main">
                    <strong>{report.title}</strong>
                    <small>Reported by {report.reporterName} · {timeAgo(report.createdAt)}</small>
                    <p>{report.reason}</p>
                  </div>
                  <div className="action-row">
                    <button className="btn btn-ghost btn-sm" onClick={() => act(report, "resolve")}><Check size={14} /> Keep</button>
                    <button className="btn btn-ghost btn-sm danger" onClick={() => act(report, "remove")}><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="panel">
              <div className="panel-head"><h2>Recent orders</h2></div>
              {orders.length === 0 ? (
                <EmptyState icon="✦" title="No orders yet." />
              ) : orders.map((order) => (
                <div className="list-row" key={order.id}>
                  <div className="list-row-main">
                    <strong>{order.id}</strong>
                    <small>{order.shippingName} · {order.items.length} {order.items.length === 1 ? "item" : "items"} · {timeAgo(order.createdAt)}</small>
                  </div>
                  <StatusPill status={order.status} />
                  <strong>{money(order.total)}</strong>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function OwnerAnalytics({ data, email }: { data: AdminAnalytics; email: string }) {
  const { totals } = data;
  const maxDay = Math.max(...data.revenueByDay.map((day) => day.revenue), 1);
  const totalCategory = data.topCategories.reduce((sum, row) => sum + row.revenue, 0) || 1;
  const periodRevenue = data.revenueByDay.reduce((sum, day) => sum + day.revenue, 0);
  const soldVerb = totals.sellersWithSales === 1 ? "has" : "have";
  const buyerNoun = totals.buyers === 1 ? "buyer" : "buyers";

  return (
    <div className="owner-analytics">
      <div className="ledger-banner">
        <div>
          <span className="ledger-eyebrow"><Lock size={12} /> Owner only · {email}</span>
          <h2>The full picture.</h2>
          <p>Buying, selling and everything in between — visible only to you.</p>
        </div>
        <div className="ledger-stamp">
          <Crown size={20} />
          <span>Private<br />ledger</span>
        </div>
      </div>

      <div className="ledger-kpis">
        <div className="ledger-kpi">
          <span>Gross merchandise value</span>
          <strong>{money(totals.gmv)}</strong>
          <small><TrendingUp size={12} /> All non-cancelled orders</small>
        </div>
        <div className="ledger-kpi">
          <span>Orders placed</span>
          <strong>{totals.orders}</strong>
          <small>{totals.completedOrders} completed · {totals.cancelledOrders} cancelled</small>
        </div>
        <div className="ledger-kpi">
          <span>Pieces sold</span>
          <strong>{totals.itemsSold}</strong>
          <small>{money(totals.itemRevenue)} in item value</small>
        </div>
        <div className="ledger-kpi">
          <span>Average order</span>
          <strong>{money(totals.avgOrderValue)}</strong>
          <small>Avg piece {money(totals.avgSalePrice)}</small>
        </div>
        <div className="ledger-kpi">
          <span>Live listings</span>
          <strong>{totals.activeListings}</strong>
          <small>{totals.sellers} closets · {totals.sellersWithSales} {soldVerb} sold</small>
        </div>
        <div className="ledger-kpi">
          <span>Members</span>
          <strong>{totals.members}</strong>
          <small>{totals.buyers} {buyerNoun} · {totals.openReports} open reports</small>
        </div>
      </div>

      <div className="analytics-grid analytics-grid-chart">
        <div className="panel analytics-chart">
          <div className="panel-head">
            <div>
              <h2>Revenue · last 14 days</h2>
              <p className="muted">Paid on delivery, net of cancellations.</p>
            </div>
            <div className="chart-total">
              <span>Period</span>
              <strong>{money(periodRevenue)}</strong>
            </div>
          </div>
          <div className="bar-chart">
            {data.revenueByDay.map((day) => (
              <div className="bar-col" key={day.date} title={`${day.label}: ${money(day.revenue)} · ${day.orders} order(s)`}>
                <span className="bar-value">{day.revenue ? money(day.revenue) : ""}</span>
                <div className="bar-track">
                  <span
                    className={`bar ${day.revenue ? "filled" : ""}`}
                    style={{ height: `${Math.max(3, (day.revenue / maxDay) * 100)}%` }}
                  />
                </div>
                <small>{day.label}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="panel analytics-snapshot">
          <div className="panel-head"><h2>At a glance</h2></div>
          <div className="metric-list">
            <div><span>Items per order</span><strong>{data.buying.avgItemsPerOrder}</strong></div>
            <div><span>Repeat buyers</span><strong>{data.buying.repeatBuyers}</strong></div>
            <div><span>Avg buyer spend</span><strong>{money(data.buying.avgSpendPerBuyer)}</strong></div>
            <div><span>Repeat sellers</span><strong>{data.selling.repeatSellers}</strong></div>
            <div><span>Open offers</span><strong>{data.selling.openOffers}</strong></div>
            <div><span>Wishlist saves</span><strong>{data.buying.wishlistSaves}</strong></div>
          </div>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="panel analytics-panel">
          <div className="panel-head">
            <div><div className="eyebrow"><span /> Buying</div><h2>How the house is shopping.</h2></div>
            <ShoppingBag size={20} />
          </div>
          <div className="metric-list metric-list-roomy">
            <div><span>Unique buyers</span><strong>{data.buying.buyers}</strong></div>
            <div><span>Pieces bought</span><strong>{data.buying.itemsBought}</strong></div>
            <div><span>Average spend per buyer</span><strong>{money(data.buying.avgSpendPerBuyer)}</strong></div>
            <div><span>Repeat buyers</span><strong>{data.buying.repeatBuyers}</strong></div>
            <div><span>Items waiting in bags</span><strong>{data.buying.openCarts}</strong></div>
            <div><span>Wishlist saves</span><strong>{data.buying.wishlistSaves}</strong></div>
          </div>
          <h3 className="mini-head">Top buyers</h3>
          {data.topBuyers.length === 0 ? (
            <p className="muted small-copy">No purchases yet.</p>
          ) : data.topBuyers.map((buyer, index) => (
            <div className="rank-row" key={buyer.id}>
              <span className="rank">{String(index + 1).padStart(2, "0")}</span>
              <strong>{buyer.name}</strong>
              <small>{buyer.orders} order(s)</small>
              <b>{money(buyer.spend)}</b>
            </div>
          ))}
        </div>

        <div className="panel analytics-panel">
          <div className="panel-head">
            <div><div className="eyebrow"><span /> Selling</div><h2>How the closets are performing.</h2></div>
            <TrendingUp size={20} />
          </div>
          <div className="metric-list metric-list-roomy">
            <div><span>Total closets</span><strong>{data.selling.sellers}</strong></div>
            <div><span>Closets with sales</span><strong>{data.selling.sellersWithSales}</strong></div>
            <div><span>Pieces sold</span><strong>{data.selling.unitsSold}</strong></div>
            <div><span>Item revenue</span><strong>{money(data.selling.itemRevenue)}</strong></div>
            <div><span>Average piece price</span><strong>{money(totals.avgSalePrice)}</strong></div>
            <div><span>Open offers</span><strong>{data.selling.openOffers}</strong></div>
          </div>
          <h3 className="mini-head">Top sellers</h3>
          {data.topSellers.length === 0 ? (
            <p className="muted small-copy">No sales yet.</p>
          ) : data.topSellers.map((seller, index) => (
            <div className="rank-row" key={seller.id}>
              <span className="rank">{String(index + 1).padStart(2, "0")}</span>
              <strong>{seller.name}</strong>
              <small>{seller.units} piece(s)</small>
              <b>{money(seller.revenue)}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="analytics-grid">
        <div className="panel analytics-panel">
          <div className="panel-head"><h2>Top categories</h2><span className="muted small-copy">By item revenue</span></div>
          {data.topCategories.length === 0 ? (
            <p className="muted small-copy">No category sales yet.</p>
          ) : data.topCategories.map((row) => (
            <div className="category-bar-row" key={row.category}>
              <div className="category-bar-head">
                <strong>{row.category}</strong>
                <span>{money(row.revenue)} · {row.units} piece(s)</span>
              </div>
              <div className="category-bar-track">
                <span style={{ width: `${Math.max(4, (row.revenue / totalCategory) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="panel analytics-panel">
          <div className="panel-head"><h2>Order pipeline</h2><span className="muted small-copy">{data.statusBreakdown.reduce((sum, row) => sum + row.count, 0)} total</span></div>
          {data.statusBreakdown.length === 0 ? (
            <p className="muted small-copy">No orders yet.</p>
          ) : (
            <div className="pipeline">
              {data.statusBreakdown.map((row) => (
                <div className="pipeline-row" key={row.status}>
                  <StatusPill status={row.status} />
                  <strong>{row.count}</strong>
                  <span>{money(row.value)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="ledger-note">
            <Lock size={13} />
            Analytics are restricted to {email}. Other admins see moderation only.
          </div>
        </div>
      </div>

      <div className="panel analytics-panel">
        <div className="panel-head">
          <h2>Recent orders</h2>
          <span className="muted small-copy">Latest 10</span>
        </div>
        {data.recentOrders.length === 0 ? (
          <EmptyState icon="✦" title="No orders yet.">The first sale will appear here.</EmptyState>
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr><th>Order</th><th>Buyer</th><th>Pieces</th><th>Placed</th><th>Status</th><th>Total</th></tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.id}</strong></td>
                    <td>{order.buyerName}</td>
                    <td>{order.items.length}</td>
                    <td>{timeAgo(order.createdAt)}</td>
                    <td><StatusPill status={order.status} /></td>
                    <td><strong>{money(order.total)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
