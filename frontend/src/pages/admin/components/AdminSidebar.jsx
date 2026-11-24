import {
  AlertCircle,
  Building2,
  ClipboardCheck,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  X,
  UserGroup,
  UserRoundCog,
  Folder,
  Map,
  Building,
  FolderOpen,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

const menu = [
  ["Ringkasan", LayoutDashboard, "/admin/dashboard"],
  ["Pengaduan Masalah", AlertCircle, "/admin/reports"],
  ["Aspirasi & Usulan Warga", MessageSquare, "/admin/aspirasi"],
];

const masterDataMenu = [
  ["Manajemen Pengguna", UserGroup, "/admin/pengguna"],
  ["Manajemen Petugas", UserRoundCog, "/admin/wilayah"],
  ["Manajemen Kategori", Folder, "/admin/jabatan"],
  ["Manajemen Wilayah", Map, "/admin/unit-bidang"],
  ["Manajemen Jabatan", Building, "/admin/prioritas"],
];

export default function AdminSidebar({ open, setOpen, active: activeMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [masterDataOpen, setMasterDataOpen] = useState(
    location.pathname.startsWith("/admin/kategori") ||
      location.pathname.startsWith("/admin/wilayah") ||
      location.pathname.startsWith("/admin/jabatan") ||
      location.pathname.startsWith("/admin/unit-bidang") ||
      location.pathname.startsWith("/admin/prioritas") ||
      location.pathname.startsWith("/admin/status-laporan"),
  );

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
        <span>
          <Building2 size={20} />
        </span>
        <div>
          <b>Pavo</b>
          <small>Portal Desa Sukamaju</small>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Tutup menu">
          <X size={18} />
        </button>
      </div>

      <div className="admin-menu-label">MENU UTAMA</div>

      <nav>
        {menu.map(([label, MenuIcon, path], index) => {
          const isActive = activeMenu
            ? activeMenu === label
            : location.pathname === path ||
              (path !== "/admin" && location.pathname.startsWith(path + "/"));

          return (
            <button
              key={label}
              className={isActive ? "active" : ""}
              onClick={() => handleNavigate(path)}
            >
              <MenuIcon size={15} />
              <span>{label}</span>
            </button>
          );
        })}

        <div className="admin-config-label">KONFIGURASI SISTEM</div>
        <div
          className={`admin-master-data ${masterDataMenu.some(([, , path]) => location.pathname === path || location.pathname.startsWith(`${path}/`)) ? "active" : ""}`}
        >
          <button
            type="button"
            className="admin-master-toggle"
            onClick={() => setMasterDataOpen((value) => !value)}
          >
            <FolderOpen size={15} />
            <span>Master Data</span>
            <ChevronDown
              className={masterDataOpen ? "rotated" : ""}
              size={14}
            />
          </button>
          {masterDataOpen && (
            <div className="admin-master-submenu">
              {masterDataMenu.map(([label, MenuIcon, path]) => {
                const isActive =
                  location.pathname === path ||
                  location.pathname.startsWith(path + "/");
                return (
                  <button
                    key={path}
                    className={isActive ? "active" : ""}
                    onClick={() => handleNavigate(path)}
                  >
                    <MenuIcon size={13} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      <div className="admin-sidebar-bottom">
        <button onClick={() => handleNavigate("/admin/pengaturan")}>
          <Settings size={15} />
          Pengaturan Sistem
        </button>

        <button className="logout" type="button" onClick={handleLogout}>
          <LogOut size={15} />
          Keluar / Logout
        </button>
      </div>
    </aside>
  );
}
