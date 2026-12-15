import { ArrowRight, CheckCircle2, Clock3, FileText, MapPin, UserRound } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { useOwnReports } from "./useOwnReports.js";
import "./Dashboard.css";

const statuses = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Diproses",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

export default function UserDashboard() {
  const { user } = useOutletContext();
  const { reports, loading, error } = useOwnReports();

  const summary = {
    total: reports.length,
    process: reports.filter((report) => report.status === "diproses").length,
    done: reports.filter((report) => report.status === "selesai").length,
  };

  return (
      <main className="admin-main user-dashboard-main">
        <section className="user-dashboard-heading">
          <div>
            <small>PORTAL WARGA PAVO</small>
            <h1>Selamat datang, {user?.name || "Warga"}</h1>
            <p>Pantau pengaduan dan aspirasi yang sudah Anda sampaikan kepada desa.</p>
          </div>
        </section>
        <section className="user-stat-grid">
          <article>
            <FileText />
            <small>Total Laporan</small>
            <b>{summary.total}</b>
            <span>Semua laporan Anda</span>
          </article>
          <article>
            <Clock3 />
            <small>Sedang Diproses</small>
            <b>{summary.process}</b>
            <span>Dalam penanganan petugas</span>
          </article>
          <article>
            <CheckCircle2 />
            <small>Selesai</small>
            <b>{summary.done}</b>
            <span>Sudah ditindaklanjuti</span>
          </article>
        </section>
        <section className="user-reports-panel">
          <div className="user-panel-heading">
            <div>
              <h2>Aktivitas Terbaru</h2>
              <p>Ringkasan perkembangan pengaduan dan aspirasi Anda.</p>
            </div>
          </div>
          {error ? (
            <p className="user-dashboard-message error" role="alert">{error}</p>
          ) : loading ? (
            <p className="user-dashboard-message">Memuat laporan...</p>
          ) : reports.length ? (
            <div className="user-report-list">
              {reports.slice(0, 5).map((report) => (
                <article key={report.id}>
                  <div className="user-report-icon">
                    <FileText size={18} />
                  </div>
                  <div className="user-report-copy">
                    <small>
                      #{String(report.id).padStart(4, "0")} · {report.category || "Umum"}
                    </small>
                    <h3>{report.title}</h3>
                    <p>
                      <MapPin size={12} /> {report.location}
                    </p>
                  </div>
                  <span className={`user-report-status ${report.status}`}>
                    <i /> {statuses[report.status] || report.status}
                  </span>
                  <Link to={`/warga/${report.report_type}/${report.id}`} aria-label={`Lihat ${report.title}`}>
                    <ArrowRight size={16} />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="user-empty-state">
              <UserRound size={25} />
              <b>Belum ada laporan</b>
              <span>Mulai sampaikan pengaduan atau aspirasi Anda.</span>
              <Link className="user-primary-action" to="/warga/pengaduan/tambah">
                Buat Pengaduan
              </Link>
            </div>
          )}
        </section>
      </main>
  );
}
