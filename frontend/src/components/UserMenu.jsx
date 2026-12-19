import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Settings, LogOut, LogIn, UserPlus, Sun, Moon, MoreHorizontal } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function UserMenu() {
  const { user, isBackendAuth, backendStatus, theme, toggleTheme, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="user-menu" ref={menuRef}>
      {open && (
        <div className="user-popover" role="menu">
          <Link className="popover-item" to="/settings" onClick={() => setOpen(false)}>
            <Settings size={16} />
            Settings &amp; Usage
          </Link>
          <button
            type="button"
            className="popover-item"
            onClick={() => {
              toggleTheme();
              setOpen(false);
            }}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            Switch to {theme === "dark" ? "Light" : "Dark"} Theme
          </button>

          {!isBackendAuth ? (
            <>
              <Link className="popover-item" to="/login" onClick={() => setOpen(false)}>
                <LogIn size={16} />
                Log in
              </Link>
              <Link className="popover-item" to="/register" onClick={() => setOpen(false)}>
                <UserPlus size={16} />
                Create account
              </Link>
            </>
          ) : (
            <button
              type="button"
              className="popover-item danger"
              onClick={async () => {
                setOpen(false);
                await logout();
              }}
            >
              <LogOut size={16} />
              Sign out
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <div className="avatar">{initials}</div>
        <div className="user-info">
          <div className="user-name">{user?.name || "Demo User"}</div>
          <div className="user-sub">
            {backendStatus.available
              ? isBackendAuth
                ? user?.email
                : "Guest (Backend Ready)"
              : "Standalone Demo Mode"}
          </div>
        </div>
        <MoreHorizontal size={16} style={{ color: "var(--text-muted)" }} />
      </button>
    </div>
  );
}
