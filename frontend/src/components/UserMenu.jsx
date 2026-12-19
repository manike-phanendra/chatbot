import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Settings, LogOut, LogIn, UserPlus, Sun, Moon } from "lucide-react";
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
      <button
        type="button"
        className="avatar-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={user?.name || "Account menu"}
      >
        {initials}
      </button>

      {open && (
        <div className="user-popover" role="menu">
          <div className="user-popover-header">
            <div className="user-name">{user?.name || "Demo User"}</div>
            <div className="user-sub">
              {backendStatus.available
                ? isBackendAuth
                  ? user?.email
                  : "Guest (Backend Ready)"
                : "Standalone Demo Mode"}
            </div>
          </div>

          <Link className="popover-item" to="/settings" onClick={() => setOpen(false)}>
            <Settings size={15} />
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
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            Switch to {theme === "dark" ? "Light" : "Dark"} Theme
          </button>

          {!isBackendAuth ? (
            <>
              <Link className="popover-item" to="/login" onClick={() => setOpen(false)}>
                <LogIn size={15} />
                Log in
              </Link>
              <Link className="popover-item" to="/register" onClick={() => setOpen(false)}>
                <UserPlus size={15} />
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
              <LogOut size={15} />
              Sign out
            </button>
          )}
        </div>
      )}
    </div>
  );
}
