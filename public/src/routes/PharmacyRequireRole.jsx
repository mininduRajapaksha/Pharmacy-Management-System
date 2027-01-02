import { Navigate } from "react-router-dom";
import { useAuth } from "../context/PharmacyAuthContext";

export default function PharmacyRequireRole({ allowedRoles, children }) {
  const { user } = useAuth();
  const assignedRoles = (user?.roleCodes || (user?.role ? [user.role] : []))
    .map((role) => role.toUpperCase());
  const requiredRoles = allowedRoles.map((role) => role.toUpperCase());
  const hasAllowedRole = requiredRoles.some((role) => assignedRoles.includes(role));

  if (!user || !hasAllowedRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
