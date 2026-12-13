import { Routes, Route, useNavigate } from "react-router-dom";

import RegisterPage from "../pages/RegisterPage";
import LoginPage from "../pages/LoginPage";
import HomePage from "../pages/HomePage";
import MainLayout from "../layouts/MainLayout";
import MyBookingsPage from "../pages/MyBookingsPage";
import { useAuth } from "../context/AuthContext";
import AdminDashboardPage from "../pages/AdminDashboardPage";

function DashboardPage({ role }) {
  const { user } = useAuth();

  if (role === "ADMIN" && user?.role !== "ADMIN") {
    return <p>Access denied</p>;
  }

  return <AdminDashboardPage />;
}

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return <p>Checking authentication...</p>;
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<HomePage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
      <Route
        path="/admin/dashboard"
        element={<DashboardPage role="ADMIN" />}
      />
      </Route>

      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />

    </Routes>
  );
}

export default AppRoutes;