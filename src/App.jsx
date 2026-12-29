import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ActiveOrderBanner from './components/ActiveOrderBanner';
import BottomNav from './components/BottomNav';
import BucketLoader from './components/BucketLoader';
import Header from './components/Header';
import PoweredBy from './components/PoweredBy';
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
        <BucketLoader size={88} label="Loading Oishii Cloud Box" />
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
      <footer className="border-t border-line/60 pb-24 pt-5 sm:pb-8">
        <PoweredBy />
      </footer>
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
