import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { NotificationProvider, useNotifications } from "./context/NotificationContext.jsx";
import ProtectedRoute, { RoleRedirect } from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import CustomerLayout from "./components/CustomerLayout.jsx";
import AdminLayout from "./components/AdminLayout.jsx";
import ProviderLayout from "./components/ProviderLayout.jsx";
import Toast from "./components/Toast.jsx";
import AdminProviders from "./pages/AdminProviders.jsx";
import AdminBookings from "./pages/AdminBookings.jsx";
import AdminBookingDetail from "./pages/AdminBookingDetail.jsx";
import BookingDetail from "./pages/BookingDetail.jsx";
import BookingReceipt from "./pages/BookingReceipt.jsx";
import BecomeProvider from "./pages/BecomeProvider.jsx";
import CustomerDashboard from "./pages/CustomerDashboard.jsx";
import CustomerWallet from "./pages/CustomerWallet.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import NewBooking from "./pages/NewBooking.jsx";
import ProviderDashboard from "./pages/ProviderDashboard.jsx";
import ProviderJobs from "./pages/ProviderJobs.jsx";
import ProviderJobDetail from "./pages/ProviderJobDetail.jsx";
import Register from "./pages/Register.jsx";
import { translations } from "./lib/i18n.js";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

function AppRoutes() {
  const { toast, dismissToast } = useNotifications();
  const language = document.documentElement.lang === "ur" ? "ur" : "en";
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/become-provider"
          element={(
            <ProtectedRoute allowedRoles={["Provider"]}>
              <ProviderLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<BecomeProvider />} />
        </Route>
        <Route path="/auth/redirect" element={<RoleRedirect />} />
        <Route
          path="/customer"
          element={(
            <ProtectedRoute allowedRoles={["Customer"]}>
              <CustomerLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<CustomerDashboard />} />
          <Route path="new" element={<NewBooking />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="wallet" element={<CustomerWallet />} />
          <Route path="bookings/:id/receipt" element={<BookingReceipt />} />
          <Route path="bookings/:id" element={<BookingDetail />} />
        </Route>
        <Route
          path="/provider"
          element={(
            <ProtectedRoute allowedRoles={["Provider"]}>
              <ErrorBoundary>
                <ProviderLayout />
              </ErrorBoundary>
            </ProtectedRoute>
          )}
        >
          <Route index element={<ProviderDashboard />} />
          <Route path="jobs" element={<ProviderJobs />} />
          <Route path="jobs/:id" element={<ProviderJobDetail />} />
        </Route>
        <Route
          path="/admin"
          element={(
            <ProtectedRoute allowedRoles={["Admin"]}>
              <AdminLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<Suspense fallback={<p className="p-8 text-cream">Loading analytics…</p>}><AdminDashboard /></Suspense>} />
          <Route path="providers" element={<AdminProviders />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="bookings/:id" element={<AdminBookingDetail />} />
        </Route>
      </Routes>
      <Toast message={toast?.message} dismissLabel={translations[language].realtime.dismiss} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppRoutes />
      </NotificationProvider>
    </AuthProvider>
  );
}
