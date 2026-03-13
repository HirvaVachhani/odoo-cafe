import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POSTerminal from './pages/POSTerminal';
import KitchenDisplay from './pages/KitchenDisplay';
import OrderDisplay from './pages/OrderDisplay';
import CustomerView from './pages/CustomerView';
import FloorPlanManager from './pages/FloorPlanManager';
import ProductManager from './pages/ProductManager';
import CategoryManager from './pages/CategoryManager';
import CustomerManager from './pages/CustomerManager';
import OrdersManager from './pages/OrdersManager';
import PaymentsManager from './pages/PaymentsManager';
import ReportingAnalytics from './pages/ReportingAnalytics';
import MobileSettings from './pages/MobileSettings';
import MobileOrdering from './pages/MobileOrdering';
import MainLayout from './layouts/MainLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RefreshProvider } from './context/RefreshContext';
import { CartProvider } from './context/CartContext';

const PrivateRoute = ({ children }) => {
  const { token, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen bg-[#121212] text-white">Loading...</div>;
  if (!token) return <Navigate to="/login" />;
  return children;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <RefreshProvider>
          <CartProvider>
            <Routes>
              <Route path="/login" element={<Login />} />

              {/* Authenticated Routes wrapped in MainLayout */}
              <Route element={<PrivateRoute><MainLayout /></PrivateRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/orders" element={<OrdersManager />} />
                <Route path="/payments" element={<PaymentsManager />} />
                <Route path="/products" element={<ProductManager />} />
                <Route path="/categories" element={<CategoryManager />} />
                <Route path="/reporting" element={<ReportingAnalytics />} />
                <Route path="/floor-plan" element={<FloorPlanManager />} />
                <Route path="/customers" element={<CustomerManager />} />
                <Route path="/settings/mobile" element={<MobileSettings />} />
              </Route>

              {/* Standalone / Fullscreen Views */}
              <Route path="/pos" element={<PrivateRoute><POSTerminal /></PrivateRoute>} />
              <Route path="/kitchen" element={<KitchenDisplay />} />
              <Route path="/order-display" element={<OrderDisplay />} />
              <Route path="/customer-view" element={<CustomerView />} />
              <Route path="/mobile" element={<MobileOrdering />} />

              {/* Redirects */}
              <Route path="/customer" element={<Navigate to="/customer-display" />} />
              <Route path="/customer-display" element={<CustomerView />} />

              <Route path="/" element={<Navigate to="/dashboard" />} />
            </Routes>
          </CartProvider>
        </RefreshProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
