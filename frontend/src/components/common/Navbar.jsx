import useAuth from '../../hooks/useAuth';
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { HeartPulse, CalendarDays, Menu, X } from "lucide-react";
import "./Navbar.css";

const navigation = [
  { label: "Home", path: "/" },
  { label: "Doctors", path: "/doctors" },
  { label: "Clinics", path: "/clinics" },
  { label: "About us", path: "/about" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, role } = useAuth();

  const dashboardPaths = {
    patient: "/patient/dashboard",
    doctor: "/doctor/dashboard",
    admin: "/admin/dashboard",
  };

  const dashboardPath = dashboardPaths[role] || "/";

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar__inner">

        <Link
          to="/"
          className="navbar__brand"
          onClick={closeMenu}
          aria-label="BookMyDoc home"
        >
          <span className="navbar__logo">
            <HeartPulse size={25} aria-hidden="true" />
          </span>

          <span className="navbar__brand-name">
            Book<span>MyDoc</span>
          </span>
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>

        <nav
          id="main-navigation"
          aria-label="Main navigation"
          className={`navbar__menu ${menuOpen ? "navbar__menu--open" : ""}`}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeMenu();
          }}
        >
          <div className="navbar__links">
            {navigation.map(({ label, path }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `navbar__link ${isActive ? "navbar__link--active" : ""}`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>

          <div className="navbar__actions">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="btn btn--primary btn--md"
                onClick={closeMenu}
              >
                My Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="btn btn--outline btn--md"
                onClick={closeMenu}
              >
                Login
              </Link>
            )}

            {(!isAuthenticated || role === "patient") && (
              <Link
                to="/appointments/book"
                className="btn btn--primary btn--md"
                onClick={closeMenu}
              >
                <CalendarDays size={18} aria-hidden="true" />
                Book appointment
              </Link>
            )}
          </div>
        </nav>

      </div>
    </header>
  );
}
