import { Routes, Route, useNavigate } from "react-router-dom";

import RegisterPage from "../pages/RegisterPage";
import LoginPage from "../pages/LoginPage";
import HomePage from "../pages/HomePage";
import MainLayout from "../layouts/MainLayout";
import { useAuth } from "../context/AuthContext";

function DashboardPage({ role }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div>
      <h1>{role === "ADMIN" ? "Admin Dashboard" : "User Dashboard"}</h1>

      <button type="button" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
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
      </Route>

      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route path="/admin/dashboard" element={<DashboardPage role="ADMIN" />} />
    </Routes>
  );
}

export default AppRoutes;
