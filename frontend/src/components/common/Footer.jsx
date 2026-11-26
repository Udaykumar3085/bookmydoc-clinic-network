import { Link } from "react-router-dom";
import { HeartPulse, Heart } from "lucide-react";
import "./Footer.css";

const quickLinks = [
  { label: "Home", path: "/" },
  { label: "Find doctors", path: "/doctors" },
  { label: "Our clinics", path: "/clinics" },
  { label: "About us", path: "/about" },
];

const patientLinks = [
  { label: "Book appointment", path: "/appointments/book" },
  { label: "Patient login", path: "/login" },
  { label: "Patient registration", path: "/register" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">

        <div className="footer__grid">
          <div className="footer__about">
            <Link
              to="/"
              className="footer__brand"
              aria-label="BookMyDoc home"
            >
              <span className="footer__logo">
                <HeartPulse size={25} aria-hidden="true" />
              </span>
              <span>Book<span className="footer__accent">MyDoc</span></span>
            </Link>

            <p>
              Connecting patients, doctors and clinics through
              a simpler healthcare experience.
            </p>
          </div>

          <nav aria-label="Footer quick links">
            <h2>Quick links</h2>
            <ul className="footer__links">
              {quickLinks.map(({ label, path }) => (
                <li key={path}>
                  <Link to={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Patient services">
            <h2>Patient services</h2>
            <ul className="footer__links">
              {patientLinks.map(({ label, path }) => (
                <li key={path}>
                  <Link to={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer__bottom">
          <p>
            &copy; {year} BookMyDoc Clinic Network.
            All rights reserved.
          </p>

          <p className="footer__tagline">
            Healthcare, simplified.
            <Heart size={15} aria-hidden="true" />
          </p>
        </div>

      </div>
    </footer>
  );
}
