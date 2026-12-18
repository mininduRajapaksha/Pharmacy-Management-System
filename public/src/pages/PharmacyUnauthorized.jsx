import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/PharmacyAuthContext";

export default function PharmacyUnauthorized() {

    const navigate = useNavigate();
  const { user } = useAuth();

  const dashboardPath = "/dashboard";

  return (
    <div className="flex min-h-screen items-center justify-center bg-app-background px-5">
      <div className="w-full max-w-md rounded-xl border border-divider bg-white p-8 text-center shadow-sm">

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger-light">
          <ShieldAlert size={34} className="text-danger" />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-body-text">
          Access Denied
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted">
          You don't have permission to access this page.
          Please contact your administrator if you believe this is a mistake.
        </p>

        {user && (
          <p className="mt-4 text-sm text-body-text">
            Signed in as: <span className="font-semibold">{user.designation}</span>
          </p>
        )}

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to={dashboardPath}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white transition hover:bg-primary-dark"
          >
            <LayoutDashboard size={17} />
            Go to Dashboard
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-divider px-5 text-sm font-medium text-body-text transition hover:bg-app-background"
          >
            <ArrowLeft size={17} />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
