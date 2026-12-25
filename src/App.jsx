import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ActiveOrderBanner from './components/ActiveOrderBanner';
import BottomNav from './components/BottomNav';
import BrandLogo from './components/BrandLogo';
import Header from './components/Header';
import { StoreProvider, useStore } from './context/StoreContext';
import AccountPage from './pages/AccountPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import MenuPage from './pages/MenuPage';
import OrdersPage from './pages/OrdersPage';
import OrderTrackPage from './pages/OrderTrackPage';

function AppShell() {
  const { isAuthenticated, authLoading, user } = useStore();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper text-ink">
        <BrandLogo className="h-14 w-14 animate-pulse" rounded="rounded-2xl" />
        <p className="mt-3 text-sm font-medium text-muted">Loading Oishii Cloud Box...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user?.name?.trim() || !user?.deliveryPhone?.trim()) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Header />
      <ActiveOrderBanner />
      <Routes>
        <Route path="/" element={<MenuPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order/:id" element={<OrderTrackPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </StoreProvider>
  );
}
