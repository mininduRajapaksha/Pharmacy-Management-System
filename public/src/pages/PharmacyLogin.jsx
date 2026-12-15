import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Check,
  Plus,
} from "lucide-react";

function PharmacyLogin() {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    // Authentication will be connected to the backend later.
    console.log("Login submitted");
  };

  return (
    <div className="min-h-screen flex bg-white">

      {/* Left Section */}
      <section className="relative hidden md:flex md:w-[51.4%] min-h-screen flex-col justify-between overflow-hidden bg-slate-800">

        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/src/assets/images/pharmacy-login.jpg')",
          }}
        />

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-slate-950/50" />

        {/* Logo */}
        <div className="relative z-10 px-10 pt-12">
          <div className="flex items-center gap-1">
            <h1 className="text-5xl font-bold tracking-tight">
              <span className="text-primary">Medi</span>
              <span className="text-black">Pharm</span>
            </h1>
            <Plus size={38} strokeWidth={2.5} className="text-primary -mt-8" />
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
            <h1 className="text-3xl font-bold">
              <span className="text-primary">Medi</span>
              <span className="text-black">Pharm</span>
            </h1>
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
          <form onSubmit={handleSubmit} className="mt-14 space-y-6">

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
                  type="email"
                  placeholder="Enter your email address"
                  required
                  className="h-[46px] w-full rounded-md border border-input-border bg-white pl-11 pr-4 text-sm text-body-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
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
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                  className="h-[46px] w-full rounded-md border border-input-border bg-white pl-11 pr-12 text-sm text-body-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-body-text"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Remember Me / Forgot Password */}
            <div className="flex items-center justify-between -mt-3">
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