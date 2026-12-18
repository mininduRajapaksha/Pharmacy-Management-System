import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, Check } from "lucide-react";

import HealthCross from "../assets/icons/HealthCross.svg";
import PharmacyBackground from "../assets/images/pharmacy-login.jpg";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const validateEmail = () => {
    if (!email.trim()) {
      setError("Email address is required.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return false;
    }

    setError("");
    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateEmail()) return;

    // Frontend demonstration only.
    setSubmitted(true);
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    setError("");
    setSubmitted(false);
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

        {/* Gradient Overlay */}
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
            <h2 className="text-[30px] font-bold leading-10 text-slate-800">
              Forgot Password?
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              No worries! Enter your registered email address and we'll help
              you recover your account.
            </p>
          </div>

          {/* Success Message */}
          {submitted ? (
            <div className="mt-10 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
                <Mail size={27} className="text-success" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-800">
                Request Submitted
              </h3>

              <p className="mt-2 text-sm leading-6 text-muted">
                If an account exists with{" "}
                <span className="font-medium text-body-text">{email}</span>,
                password recovery instructions will be sent to that address.
              </p>

              <Link
                to="/login"
                className="mt-8 flex h-[46px] w-full items-center justify-center rounded-md bg-primary text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (

            /* Forgot Password Form */
            <form onSubmit={handleSubmit} noValidate className="mt-12">

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-body-text"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="Enter your registered email"
                    aria-invalid={!!error}
                    className={`h-[46px] w-full rounded-md border bg-white pl-11 pr-4 text-sm text-body-text outline-none transition focus:ring-2 focus:ring-primary/15 ${
                      error
                        ? "border-danger focus:border-danger"
                        : "border-input-border focus:border-primary"
                    }`}
                  />
                </div>

                {error && (
                  <p className="mt-1.5 text-xs text-danger">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="mt-8 h-[46px] w-full rounded-md bg-primary text-sm font-semibold text-white transition hover:bg-primary-dark active:scale-[0.99]"
              >
                Send Recovery Instructions
              </button>

              <Link
                to="/login"
                className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-muted transition hover:text-primary"
              >
                <ArrowLeft size={17} />
                Back to Sign In
              </Link>

            </form>
          )}
        </div>
      </section>
    </div>
  );
}

export default ForgotPassword;
