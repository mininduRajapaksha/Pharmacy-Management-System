
import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";

import { useAuth } from "../context/PharmacyAuthContext";

import HealthCross from "../assets/icons/HealthCross.svg";
import PharmacyBackground from "../assets/images/pharmacy-login.jpg";

// Determine the default destination based on the user's role.
const getDefaultRoute = (role) => {
  return role === "customer" ? "/customer" : "/dashboard";
};

// Prevent users from being redirected to routes belonging to another role.
const getSafeDestination = (requestedPath, role) => {
  const defaultRoute = getDefaultRoute(role);

  if (!requestedPath || requestedPath === "/login") {
    return defaultRoute;
  }

  if (role === "customer") {
    return requestedPath.startsWith("/customer")
      ? requestedPath
      : defaultRoute;
  }

  // Internal staff users must not enter the customer portal.
  if (requestedPath.startsWith("/customer")) {
    return defaultRoute;
  }

  return requestedPath;
};

function PharmacyLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login, isAuthenticated, loading, user } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [authError, setAuthError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});

  // Wait until the existing session has been checked.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary-light border-t-primary" />
      </div>
    );
  }

  // Redirect already authenticated users based on their role.
  if (isAuthenticated) {
    const destination = getSafeDestination(
      location.state?.from?.pathname,
      user?.role
    );

    return <Navigate to={destination} replace />;
  }

  // Handle input changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));

    setAuthError("");
  };

  // Validate form.
  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission.
  const handleSubmit = (e) => {
    e.preventDefault();
    setAuthError("");

    if (!validateForm()) {
      return;
    }

    // Authenticate using PharmacyAuthContext.
    const result = login(
      formData.email,
      formData.password,
      rememberMe
    );

    if (!result.success) {
      setAuthError(result.message);
      return;
    }

    // Identify the authenticated user's role.
    const matchedEmail = formData.email.trim().toLowerCase();

    const customerAccount = matchedEmail === "customer@ex.lk";

    const defaultDestination = customerAccount
      ? "/customer"
      : "/dashboard";

    // Retrieve the originally requested route.
    const requestedPath = location.state?.from?.pathname;

    // Only redirect to a route appropriate for the user's role.
    const destination = getSafeDestination(
      requestedPath,
      customerAccount ? "customer" : "staff"
    );

    navigate(
      destination || defaultDestination,
      { replace: true }
    );
  };

  return (
    <div className="flex min-h-screen bg-white">

      {/* Left Section */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-slate-800 md:flex md:w-[51.4%]">

        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${PharmacyBackground})`,
          }}
        />

        {/* Linear Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-blue-950/20" />

        {/* Logo */}
        <div className="relative z-10 px-10 pt-12">
          <div className="flex items-center gap-1">
            <h1 className="text-5xl font-bold tracking-tight">
              <span className="text-primary">Medi</span>
              <span className="text-black">Pharm</span>
            </h1>

            <img
              src={HealthCross}
              alt="Medical cross"
              className="-mt-10 -ml-2 h-10 w-10"
            />
          </div>

          <p className="text-sm tracking-wide text-slate-700">
            PHARMACY MANAGEMENT SYSTEM
          </p>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 px-10 pb-16 text-white">
          <h2 className="max-w-lg text-4xl font-bold leading-tight">
            Run your pharmacy
            <br />
            with confidence
          </h2>

          <p className="mt-5 max-w-lg text-sm leading-relaxed">
            Simplify your daily pharmacy operations with one reliable platform
            for managing medicines, inventory, sales and more.
          </p>

          <div className="mt-12 space-y-6">
            {[
              "Real-time stock and expiry tracking",
              "Prescription-checked sales and billing",
              "Reports and alerts at a glance",
            ].map((item) => (
              <div key={item} className="flex items-center gap-8">
                <Check size={23} strokeWidth={2.5} />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Right Section */}
      <section className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] px-6 py-10 md:w-[48.6%]">

        <div className="w-full max-w-[460px] rounded-2xl bg-white px-8 py-10 shadow-[0_8px_35px_rgba(15,23,42,0.10)] sm:px-12 sm:py-12">

          {/* Mobile Logo */}
          <div className="mb-8 flex justify-center md:hidden">
            <div className="flex items-center gap-1">
              <h1 className="text-3xl font-bold">
                <span className="text-primary">Medi</span>
                <span className="text-black">Pharm</span>
              </h1>

              <img
                src={HealthCross}
                alt="Medical cross"
                className="-mt-6 h-7 w-7"
              />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center">
            <h2 className="text-[32px] font-bold leading-10 text-slate-800">
              Sign In
            </h2>

            <p className="mt-2 text-sm text-muted">
              Sign in to your{" "}
              <span className="font-semibold text-primary">Medi</span>
              <span className="font-semibold text-slate-700">Pharm</span>{" "}
              account
            </p>
          </div>

          {/* Login Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-14 space-y-6"
          >

            {/* Authentication Error */}
            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-danger/20 bg-danger-light px-4 py-3 text-sm text-danger"
              >
                {authError}
              </div>
            )}

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-body-text"
              >
                Email
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                  autoComplete="username"
                  aria-invalid={!!errors.email}
                  aria-describedby={
                    errors.email ? "email-error" : undefined
                  }
                  className={`h-[46px] w-full rounded-md border bg-white pl-11 pr-4 text-sm text-body-text outline-none transition focus:ring-2 focus:ring-primary/15 ${
                    errors.email
                      ? "border-danger focus:border-danger"
                      : "border-input-border focus:border-primary"
                  }`}
                />
              </div>

              {errors.email && (
                <p id="email-error" className="mt-1.5 text-xs text-danger">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-body-text"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  className={`h-[46px] w-full rounded-md border bg-white pl-11 pr-12 text-sm text-body-text outline-none transition focus:ring-2 focus:ring-primary/15 ${
                    errors.password
                      ? "border-danger focus:border-danger"
                      : "border-input-border focus:border-primary"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-body-text"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {errors.password && (
                <p id="password-error" className="mt-1.5 text-xs text-danger">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me / Forgot Password */}
            <div className="-mt-3 flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-body-text">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="text-sm font-medium text-primary hover:text-primary-dark"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              className="mt-9 h-[46px] w-full rounded-md bg-primary text-sm font-semibold text-white transition hover:bg-primary-dark active:scale-[0.99]"
            >
              Sign In
            </button>

          </form>
        </div>
      </section>
    </div>
  );
}

export default PharmacyLogin;
