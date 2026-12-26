import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { CartDrawer } from './components/CartDrawer';
import { RatingModal } from './components/RatingModal';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { CraveIQPage } from './pages/CraveIQPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { FoodLensPage } from './pages/FoodLensPage';
import { ReturnConnectPage } from './pages/ReturnConnectPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboard } from './pages/AdminDashboard';
import { RestaurantDashboard } from './pages/RestaurantDashboard';
import { DeliveryDashboard } from './pages/DeliveryDashboard';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-xs font-medium shadow-xl border ${
            t.tone === 'success'
              ? 'bg-[#141923] text-[#F5F2EB] border-[#4FB286]/50'
              : t.tone === 'warning'
              ? 'bg-[#141923] text-[#F5F2EB] border-[#E5A93C]/50'
              : 'bg-[#1C1C20] text-[#F5F2EB] border-[#F5F2EB]/15'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-65 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

const Footer: React.FC = () => {
  const { navigate, setRole } = useApp();
  return (
    <footer className="border-t border-[#EAE5DC] dark:border-[#F5F2EB]/10 bg-[#FFFFFF] dark:bg-[#121214]">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
        <div className="space-y-2">
          <p className="font-display text-xl font-bold text-[#1A1A1D] dark:text-[#F5F2EB]">TRUFFISTA</p>
          <p className="text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
            Find the buzz. Taste the proof.
          </p>
          <p className="text-[#1A1A1D]/50 dark:text-[#F5F2EB]/50">
            Real Food. Real People. Real-time local intelligence.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-semibold">Ecosystem</p>
          <div className="flex flex-col items-start gap-1.5 text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
            <button type="button" onClick={() => navigate('craveiq')} className="hover:text-[#E86A50] cursor-pointer">
              CraveIQ Local Map
            </button>
            <button type="button" onClick={() => navigate('foodlens')} className="hover:text-[#E86A50] cursor-pointer">
              FoodLens Media Reviews
            </button>
            <button type="button" onClick={() => navigate('return-connect')} className="hover:text-[#E86A50] cursor-pointer">
              Trackvora Return Connect
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-semibold">Workspaces</p>
          <div className="flex flex-col items-start gap-1.5 text-[#1A1A1D]/65 dark:text-[#F5F2EB]/65">
            <button type="button" onClick={() => setRole('customer')} className="hover:text-[#E86A50] cursor-pointer">
              Customer Storefront
            </button>
            <button type="button" onClick={() => setRole('restaurant')} className="hover:text-[#E86A50] cursor-pointer">
              Restaurant Dashboard
            </button>
            <button type="button" onClick={() => setRole('delivery')} className="hover:text-[#E86A50] cursor-pointer">
              Delivery Partner Dashboard
            </button>
            <button type="button" onClick={() => setRole('admin')} className="hover:text-[#E86A50] cursor-pointer">
              Admin Operations
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-semibold">Data Transparency</p>
          <p className="text-[#1A1A1D]/60 dark:text-[#F5F2EB]/60 leading-relaxed">
            GPS coordinates, Haversine distances, and map centering use live browser location data. Pre-seeded order counts, ratings, and reviews are labeled Demo Data and persisted locally in your browser.
          </p>
        </div>
      </div>
    </footer>
  );
};

const Shell: React.FC = () => {
  const { page } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'explore':
        return <ExplorePage />;
      case 'craveiq':
        return <CraveIQPage />;
      case 'restaurants':
        return <RestaurantsPage />;
      case 'restaurant-detail':
        return <RestaurantDetailPage />;
      case 'dish-detail':
        return <DishDetailPage />;
      case 'orders':
        return <OrdersPage />;
      case 'foodlens':
        return <FoodLensPage />;
      case 'return-connect':
        return <ReturnConnectPage />;
      case 'profile':
        return <ProfilePage />;
      case 'admin':
        return <AdminDashboard />;
      case 'restaurant-dashboard':
        return <RestaurantDashboard />;
      case 'delivery-dashboard':
        return <DeliveryDashboard />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A1A1D] dark:bg-[#121214] dark:text-[#F5F2EB] transition-colors duration-200">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <RatingModal />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
