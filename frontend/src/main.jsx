import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import App from "./App.jsx";
import ReportFormPage from "./pages/ReportFormPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PublicReportsPage from "./pages/PublicReportsPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import PublicReportDetailPage from "./pages/PublicReportDetailPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import AdminReportPage from "./pages/admin/reports/Index.jsx";
import AdminReportFormPage from "./pages/admin/reports/form.jsx";
import AdminVerificationPage from "./pages/admin/reports/verification.jsx";
import AdminReportStatusPage from "./pages/admin/reports/status.jsx";
import AdminReportDetailPage from "./pages/admin/reports/detail.jsx";
import AdminAspirationPage from "./pages/admin/aspiration/Index.jsx";
import AdminUserPage from "./pages/admin/user/Index.jsx";
import AdminUserFormPage from "./pages/admin/user/form.jsx";
import AdminOfficersPage from "./pages/admin/officers/Index.jsx";
import AdminCategoriesPage from "./pages/admin/categories/Index.jsx";
import AdminReportsSummaryPage from "./pages/admin/reports-summary/Index.jsx";
import AdminAreasPage from "./pages/admin/areas/Index.jsx";
import AdminSettingsPage from "./pages/admin/settings/Index.jsx";
import AdminLayout from "./pages/admin/components/AdminLayout.jsx";
import UserDashboard from "./pages/user/Dashboard.jsx";
import UserProfile from "./pages/user/Profile.jsx";
import UserReports from "./pages/user/Reports.jsx";
import UserReportDetail from "./pages/user/ReportDetail.jsx";
import { readSession } from "./session.js";
import { ToastProvider } from "./components/Toast.jsx";
import PublicLayout from "./components/PublicLayout.jsx";
import "./styles.css";

const formerResidentPaths = new Map([
  ["/admin/reports", "/warga/pengaduan"],
  ["/admin/aspirasi", "/warga/aspirasi"],
  ["/admin/profil", "/warga/profil"],
]);

function AdminRoute({ children }) {
  const session = readSession();
  const { pathname } = useLocation();
  if (!session) return <Navigate to="/login" replace />;
  if (session.user.role !== "admin") {
    const residentPath = formerResidentPaths.get(pathname.toLowerCase().replace(/\/+$/, ""));
    return <Navigate to={residentPath ?? "/warga"} replace />;
  }

  return children;
}

function DashboardRoute({ resident = false }) {
  const session = readSession();
  if (!session) return <Navigate to="/login" replace />;
  if (resident && session.user.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <AdminLayout session={session} />;
}

function CitizenRoute({ children }) {
  const token = localStorage.getItem("suara_desa_token") || sessionStorage.getItem("suara_desa_token");
  return token ? children : <Navigate to="/login" replace />;
}

createRoot(document.getElementById("root")).render(
  <ToastProvider>
    <BrowserRouter>
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/lapor" element={<CitizenRoute><ReportFormPage /></CitizenRoute>} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/pantau-laporan" element={<PublicReportsPage />} />
        <Route path="/pantau-laporan/:id" element={<PublicReportDetailPage />} />
        <Route path="/pantau-aspirasi" element={<PublicReportsPage type="aspirasi" />} />
        <Route path="/pantau-aspirasi/:id" element={<PublicReportDetailPage type="aspirasi" />} />
        <Route path="/tentang-kami" element={<AboutPage />} />
        <Route path="*" element={<App />} />
      </Route>
      <Route path="/user/dashboard" element={<Navigate to="/warga" replace />} />
      <Route path="/user/profile" element={<Navigate to="/warga/profil" replace />} />
      <Route path="/user/reports" element={<Navigate to="/warga/pengaduan" replace />} />
      <Route path="/warga" element={<DashboardRoute resident />}>
        <Route index element={<UserDashboard />} />
        <Route path="pengaduan" element={<UserReports key="pengaduan" type="pengaduan" />} />
        <Route path="pengaduan/tambah" element={<ReportFormPage key="pengaduan" reportType="pengaduan" />} />
        <Route path="pengaduan/:id/edit" element={<ReportFormPage key="edit-pengaduan" reportType="pengaduan" editing />} />
        <Route path="pengaduan/:id" element={<UserReportDetail type="pengaduan" />} />
        <Route path="aspirasi" element={<UserReports key="aspirasi" type="aspirasi" />} />
        <Route path="aspirasi/tambah" element={<ReportFormPage key="aspirasi" reportType="aspirasi" />} />
        <Route path="aspirasi/:id/edit" element={<ReportFormPage key="edit-aspirasi" reportType="aspirasi" editing />} />
        <Route path="aspirasi/:id" element={<UserReportDetail type="aspirasi" />} />
        <Route path="profil" element={<UserProfile />} />
        <Route path="*" element={<Navigate to="/warga" replace />} />
      </Route>
      <Route path="/admin" element={<AdminRoute><DashboardRoute /></AdminRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="reports" element={<AdminReportPage />} />
        <Route path="reports/form" element={<AdminReportFormPage />} />
        <Route path="reports/verification" element={<AdminVerificationPage />} />
        <Route path="reports/status/:id" element={<AdminReportStatusPage />} />
        <Route path="reports/detail/:id" element={<AdminReportDetailPage />} />
        <Route path="pengaturan" element={<AdminSettingsPage />} />
        <Route path="aspirasi" element={<AdminAspirationPage />} />
        <Route path="profil" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>
      <Route path="/admin/pengguna" element={<AdminRoute><AdminUserPage /></AdminRoute>} />
      <Route path="/admin/pengguna/tambah" element={<AdminRoute><AdminUserFormPage /></AdminRoute>} />
      <Route path="/admin/pengguna/edit/:id" element={<AdminRoute><AdminUserFormPage /></AdminRoute>} />
      <Route path="/admin/petugas" element={<AdminRoute><AdminOfficersPage /></AdminRoute>} />
      <Route path="/admin/petugas/tambah" element={<AdminRoute><AdminUserFormPage /></AdminRoute>} />
      <Route path="/admin/kategori" element={<AdminRoute><AdminCategoriesPage /></AdminRoute>} />
      <Route path="/admin/laporan" element={<AdminRoute><AdminReportsSummaryPage /></AdminRoute>} />
      <Route path="/admin/wilayah" element={<AdminRoute><AdminAreasPage /></AdminRoute>} />
      <Route path="/admin/*" element={<AdminRoute><Navigate to="/admin/dashboard" replace /></AdminRoute>} />
      </Routes>
    </BrowserRouter>
  </ToastProvider>,
);

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href="#lapor"]');
  if (link) {
    event.preventDefault();
    window.location.assign("/lapor");
  }
});
