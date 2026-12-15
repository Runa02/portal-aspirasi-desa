import { Outlet, useLocation, useSearchParams } from "react-router-dom";
import { useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import AdminTopbar from "./AdminTopbar.jsx";
import { syncSessionProfile } from "../../../session.js";

export default function AdminLayout({ session }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileUpdate, setProfileUpdate] = useState(null);
  const user = profileUpdate?.token === session.token ? profileUpdate.user : session.user;
  const isAdmin = session.user.role === "admin";
  const isHome = ["/admin/dashboard", "/warga"].includes(location.pathname.replace(/\/+$/, "").toLowerCase());
  const isAspiration =
    location.pathname.startsWith("/admin/aspirasi") ||
    searchParams.get("report_type") === "aspirasi";
  const active = isAspiration
    ? "Aspirasi & Usulan Warga"
    : location.pathname.startsWith("/admin/reports")
      ? "Pengaduan Masalah"
      : undefined;

  function syncProfile(profile) {
    const updatedUser = syncSessionProfile(session.token, user, profile);
    setProfileUpdate({ token: session.token, user: updatedUser });
  }

  return (
    <div className={isHome ? "admin-page" : "admin-page reports-page"}>
      <AdminSidebar
        active={isAdmin ? active : undefined}
        role={session.user.role}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />
      <div className="admin-content">
        <AdminTopbar setOpen={setSidebarOpen} user={user} />
        <Outlet context={{ ...session, user, syncProfile }} />
      </div>
    </div>
  );
}
