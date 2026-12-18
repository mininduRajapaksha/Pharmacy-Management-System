import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/PharmacyAuthContext";

export default function PharmacyProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary-light border-t-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}
