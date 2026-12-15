import {
  AlertCircle,
  House,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  X,
  UserGroup,
  UserRoundCog,
  UserRound,
  Folder,
  Map,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const menu = [
  ["Ringkasan", LayoutDashboard, "/admin/dashboard"],
  ["Pengaduan Masalah", AlertCircle, "/admin/reports"],
  ["Aspirasi & Usulan Warga", MessageSquare, "/admin/aspirasi"],
];

const configurationMenu = [
  ["Manajemen Pengguna", UserGroup, "/admin/pengguna"],
  ["Manajemen Petugas", UserRoundCog, "/admin/petugas"],
  ["Manajemen Kategori", Folder, "/admin/kategori"],
  ["Manajemen Wilayah", Map, "/admin/wilayah"],
];

const residentMenu = [
  ["Beranda", LayoutDashboard, "/warga"],
  ["Laporan Pengaduan", AlertCircle, "/warga/pengaduan"],
  ["Usulan Aspirasi", MessageSquare, "/warga/aspirasi"],
  ["Profil", UserRound, "/warga/profil"],
];

export default function AdminSidebar({ open, setOpen, active: activeMenu, role = "admin" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = role === "admin";
  const pathname = location.pathname.toLowerCase().replace(/\/+$/, "");

  const handleNavigate = (path) => {
    navigate(path);
    setOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("suara_desa_token");
    localStorage.removeItem("suara_desa_user");
    sessionStorage.removeItem("suara_desa_token");
    sessionStorage.removeItem("suara_desa_user");
    navigate("/login", { replace: true });
  };

  return (
    <aside className={`admin-sidebar ${open ? "open" : ""}`}>
      <div className="admin-brand">
        <img className="admin-brand-logo" src="/logo/logo-pavo.png" alt="Pavo" />
        <div>
          <b>Pavo</b>
          <small>Portal Aspirasi Desa</small>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Tutup menu">
          <X size={18} />
        </button>
      </div>

      <div className="admin-menu-label">MENU UTAMA</div>

      <nav>
        {(isAdmin ? menu : residentMenu).map(([label, MenuIcon, path]) => {
          const isActive = activeMenu
            ? activeMenu === label
            : pathname === path || (path !== "/warga" && pathname.startsWith(path + "/"));

          return (
            <button key={label} className={isActive ? "active" : ""} onClick={() => handleNavigate(path)}>
              <MenuIcon size={15} />
              <span>{label}</span>
            </button>
          );
        })}

        {isAdmin && <div className="admin-config-label">KONFIGURASI SISTEM</div>}
        {isAdmin && configurationMenu.map(([label, MenuIcon, path]) => {
          const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`);
          return (
            <button key={path} type="button" className={isActive ? "active" : ""} onClick={() => handleNavigate(path)}>
              <MenuIcon size={15} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="admin-sidebar-bottom">
        {isAdmin && <button onClick={() => handleNavigate("/admin/pengaturan")}>
          <Settings size={15} />
          Pengaturan Sistem
        </button>}

        <button type="button" onClick={() => handleNavigate("/")}>
          <House size={15} />
          Kembali ke Halaman Utama
        </button>

        <button className="logout" type="button" onClick={handleLogout}>
          <LogOut size={15} />
          Keluar / Logout
        </button>
      </div>
    </aside>
  );
}
