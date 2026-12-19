import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Login() {
  const { login, useDemoMode, backendStatus } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Login failed.");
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
          <span>Jury</span>
        </div>

        <h1>Welcome back</h1>
        <p className="subtitle">
          {backendStatus.available
            ? "Sign in to sync your conversations with the backend."
            : "No backend connected — signing in sets your local demo profile."}
        </p>

        {error && (
          <div className="banner error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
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
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="form-input"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Log in"}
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
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
