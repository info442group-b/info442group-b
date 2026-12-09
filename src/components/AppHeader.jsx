import { Link, NavLink, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/home", label: "Home" },
  { to: "/check-in", label: "Check-in" },
  { to: "/insights", label: "Insights" },
  { to: "/settings", label: "Settings" },
  { to: "/support", label: "Support" },
];

// Pages that are part of onboarding and shouldn't show the main navigation.
const HIDE_NAV_ON = ["/"];

export function Brand({ to = "/home" }) {
  const mark = (
    <svg className="brand-mark" width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="13" cy="16" r="11" fill="var(--color-primary)" />
      <circle cx="22" cy="12" r="7" fill="var(--color-accent)" opacity="0.95" />
    </svg>
  );

  if (!to) {
    return (
      <span className="brand">
        {mark}
        Kindly
      </span>
    );
  }

  return (
    <Link to={to} className="brand">
      {mark}
      Kindly
    </Link>
  );
}

function initialsFor(name) {
  const parts = String(name || "").trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function AppHeader({ user, onSignOut }) {
  const { pathname } = useLocation();
  const showNav = !HIDE_NAV_ON.includes(pathname);
  const name = user.displayName || user.email;

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Brand />

        {showNav && (
          <nav className="main-navigation" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="account">
          <span className="account-avatar" aria-hidden="true">
            {initialsFor(user.displayName || user.email)}
          </span>
          <span className="account-name">
            <span className="visually-hidden">Signed in as </span>
            {name}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
