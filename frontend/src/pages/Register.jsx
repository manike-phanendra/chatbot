import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Register() {
  const { register, useDemoMode, backendStatus } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-card">
        <Link
          to="/"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 16, fontSize: "0.86rem" }}
        >
          <ArrowLeft size={15} /> Back to chat
        </Link>

        <div className="brand" style={{ marginBottom: 10 }}>
          <span className="brand-icon">
            <Sparkles size={18} />
          </span>
          <span>MyAI</span>
        </div>

        <h1>Create your account</h1>
        <p className="subtitle">
          {backendStatus.available
            ? "Create an account backed by bcrypt + HTTP-only JWT sessions."
            : "Running in standalone demo mode — no password is sent anywhere."}
        </p>

        {error && (
          <div className="banner error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              className="form-input"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              className="form-input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              className="form-input"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <div className="auth-divider">or</div>

        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => {
            useDemoMode();
            navigate("/");
          }}
        >
          Continue in Demo Mode
        </button>

        <p style={{ textAlign: "center", fontSize: "0.86rem", marginTop: 18, color: "var(--text-secondary)" }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
