import { Outlet, useLocation, useSearchParams } from "react-router-dom";
import { useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import AdminTopbar from "./AdminTopbar.jsx";

export default function AdminLayout() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAspiration =
    location.pathname.startsWith("/admin/aspirasi") ||
    searchParams.get("report_type") === "aspirasi";
  const active = isAspiration
    ? "Aspirasi & Usulan Warga"
    : location.pathname.startsWith("/admin/reports")
      ? "Pengaduan Masalah"
      : undefined;

  return (
    <div className="admin-page reports-page">
      <AdminSidebar
        active={active}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />
      <div className="admin-content">
        <AdminTopbar setOpen={setSidebarOpen} />
        <Outlet />
      </div>
    </div>
  );
}
