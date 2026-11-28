import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, CartProvider, ToastProvider } from "./context/AppContext";
import { Layout, RequireAdmin, RequireAuth } from "./components/Layout";
import { HomePage } from "./pages/Home";
import { ShopPage } from "./pages/Shop";
import { ListingDetailPage } from "./pages/ListingDetail";
import { SellerPage } from "./pages/Seller";
import { SellPage } from "./pages/Sell";
import { CartPage } from "./pages/Cart";
import { AccountPage } from "./pages/Account";
import { MessagesPage } from "./pages/Messages";
import { AdminPage } from "./pages/Admin";
import { WishlistPage } from "./pages/Wishlist";
import { LoginPage, RegisterPage } from "./pages/Auth";
import { HowPage, NotFoundPage } from "./pages/Static";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <ScrollToTop />
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="shop" element={<ShopPage />} />
                <Route path="listing/:id" element={<ListingDetailPage />} />
                <Route path="seller/:id" element={<SellerPage />} />
                <Route path="how" element={<HowPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="sell" element={<RequireAuth><SellPage /></RequireAuth>} />
                <Route path="cart" element={<RequireAuth><CartPage /></RequireAuth>} />
                <Route path="wishlist" element={<RequireAuth><WishlistPage /></RequireAuth>} />
                <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
                <Route path="messages" element={<RequireAuth><MessagesPage /></RequireAuth>} />
                <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
