import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Icon from "./Icon.jsx";
import { readSession } from "../session.js";

export default function SiteNavbar({ dashboard = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const session = readSession();
  const isAdmin = session?.user.role === "admin";
  const actionPath = session ? (isAdmin ? "/admin/dashboard" : "/warga") : "/login";
  const actionLabel = session
    ? `Kembali ke Dashboard ${isAdmin ? "Admin" : "Warga"}`
    : "Buat Pengaduanmu";
  return (
    <header className="navbar">
      <Link className="brand" to="/">
        <img className="brand-logo" src="/logo/logo-pavo.png" alt="Pavo" />
      </Link>
      <nav className={`nav-links ${menuOpen ? "is-open" : ""}`}>
        <Link className={!dashboard && pathname === "/" ? "active" : ""} to="/">
          Beranda
        </Link>
        <a href="/#cara">Cara Melapor</a>
        <NavLink to="/pantau-laporan" onClick={() => setMenuOpen(false)}>
          Pantau Laporan
        </NavLink>
        <NavLink to="/pantau-aspirasi" onClick={() => setMenuOpen(false)}>
          Pantau Aspirasi
        </NavLink>
        <NavLink to="/tentang-kami" onClick={() => setMenuOpen(false)}>
          Tentang Kami
        </NavLink>
        <Link className="mobile-complaint-link" to={actionPath}>
          {actionLabel}
        </Link>
      </nav>
      <div className="nav-actions">
        <Link className="button button-dark" to={actionPath}>{actionLabel}</Link>
      </div>
      <button
        className="menu-button"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Buka menu"
      >
        {menuOpen ? <Icon icon={X} /> : <Icon icon={Menu} />}
      </button>
    </header>
  );
}
