import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute, { RoleRedirect } from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import CustomerLayout from "./components/CustomerLayout.jsx";
import AdminLayout from "./components/AdminLayout.jsx";
import AuthDashboard from "./pages/AuthDashboard.jsx";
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
import Register from "./pages/Register.jsx";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/become-provider" element={<BecomeProvider />} />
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
                <AuthDashboard />
              </ErrorBoundary>
            </ProtectedRoute>
          )}
        />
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
    </AuthProvider>
  );
}
